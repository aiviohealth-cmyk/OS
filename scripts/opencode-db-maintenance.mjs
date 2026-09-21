#!/usr/bin/env node
/**
 * opencode.db WAL Checkpoint, Auto-Cleanup & Size Monitor
 *
 * 1. Runs PRAGMA wal_checkpoint(TRUNCATE) on opencode.db
 * 2. If DB exceeds ALERT_THRESHOLD_BYTES (8 GiB):
 *    a. Deletes sessions older than RETENTION_DAYS (7) + their cascaded data
 *    b. Runs VACUUM to compact the file
 *    c. Creates a Paperclip issue if DB still exceeds threshold after cleanup
 *
 * Always exits with code 0 — routine marks itself done regardless.
 */

import { DatabaseSync } from 'node:sqlite';
import { stat, rename, unlink, readdir, rm } from 'node:fs/promises';
import path from 'node:path';

const DB_PATH = '/paperclip/.local/share/opencode/opencode.db';
const ALERT_THRESHOLD_BYTES = 8 * 1024 * 1024 * 1024; // 8 GiB
const RETENTION_DAYS = 7;

const PAPERCLIP_API_URL = process.env.PAPERCLIP_API_URL;
const PAPERCLIP_API_KEY = process.env.PAPERCLIP_API_KEY;
const PAPERCLIP_COMPANY_ID = process.env.PAPERCLIP_COMPANY_ID;
const PAPERCLIP_RUN_ID = process.env.PAPERCLIP_RUN_ID || '';

const CTO_AGENT_ID = '824aa8a4-3c5a-4782-b611-00126b903002';

function formatGiB(bytes) {
  return (bytes / 1024 / 1024 / 1024).toFixed(2) + ' GiB';
}

async function createPaperclipIssue(title, description) {
  if (!PAPERCLIP_API_URL || !PAPERCLIP_API_KEY || !PAPERCLIP_COMPANY_ID) {
    console.warn('[opencode-db] Missing Paperclip env — skipping issue creation');
    return null;
  }
  const res = await fetch(`${PAPERCLIP_API_URL}/api/companies/${PAPERCLIP_COMPANY_ID}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${PAPERCLIP_API_KEY}`,
      'Content-Type': 'application/json',
      'X-Paperclip-Run-Id': PAPERCLIP_RUN_ID,
    },
    body: JSON.stringify({
      title,
      description,
      priority: 'high',
      status: 'todo',
      assigneeAgentId: CTO_AGENT_ID,
    }),
  });
  if (!res.ok) {
    console.error('[opencode-db] Issue creation failed:', res.status, await res.text());
    return null;
  }
  const issue = await res.json();
  console.log('[opencode-db] Created alert issue:', issue.identifier);
  return issue;
}

/**
 * Delete sessions older than RETENTION_DAYS and their cascaded data.
 * Returns counts of deleted rows.
 */
function runCleanup(db) {
  const cutoffMs = Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000;
  console.log(`[opencode-db] Cleanup: deleting sessions older than ${RETENTION_DAYS} days (before ${new Date(cutoffMs).toISOString()})`);

  db.exec('PRAGMA foreign_keys = ON');

  // Count before
  const sessionsBefore = db.prepare('SELECT COUNT(*) as cnt FROM session').get().cnt;
  const eventsBefore = db.prepare('SELECT COUNT(*) as cnt FROM event').get().cnt;

  // Delete event_sequences for old sessions (events cascade via FK)
  const r1 = db.prepare('DELETE FROM event_sequence WHERE aggregate_id IN (SELECT id FROM session WHERE time_created < ?)').run(cutoffMs);
  // Delete orphaned event_sequences (no matching session)
  const r2 = db.prepare('DELETE FROM event_sequence WHERE NOT EXISTS (SELECT 1 FROM session WHERE session.id = event_sequence.aggregate_id)').run();
  // Delete old sessions (cascades to message, part, session_message, todo, etc.)
  const r3 = db.prepare('DELETE FROM session WHERE time_created < ?').run(cutoffMs);

  const sessionsAfter = db.prepare('SELECT COUNT(*) as cnt FROM session').get().cnt;
  const eventsAfter = db.prepare('SELECT COUNT(*) as cnt FROM event').get().cnt;

  console.log(`[opencode-db] Deleted: ${r3.changes} sessions, ${r1.changes + r2.changes} event_sequences (events cascaded)`);
  console.log(`[opencode-db] Remaining: ${sessionsAfter} sessions, ${eventsAfter} events`);

  return {
    sessionsDeleted: sessionsBefore - sessionsAfter,
    eventsDeleted: eventsBefore - eventsAfter,
    sessionsRemaining: sessionsAfter,
    eventsRemaining: eventsAfter,
  };
}

/**
 * Compact the DB by writing a clean copy with VACUUM INTO, then atomically replacing the original.
 */
async function vacuumCompact(db) {
  const tmpPath = `${DB_PATH}.compact-${Date.now()}`;
  console.log('[opencode-db] Running VACUUM INTO compact file...');
  const t0 = Date.now();
  db.exec(`VACUUM INTO '${tmpPath}'`);
  console.log(`[opencode-db] VACUUM INTO done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);

  const tmpStat = await stat(tmpPath);
  console.log(`[opencode-db] Compact file size: ${formatGiB(tmpStat.size)}`);

  // Close DB before replacing file
  db.close();

  // Remove stale WAL + SHM, then replace main file
  await unlink(`${DB_PATH}-wal`).catch(() => {});
  await unlink(`${DB_PATH}-shm`).catch(() => {});
  await rename(tmpPath, DB_PATH);

  console.log('[opencode-db] DB replaced with compact version');
  return tmpStat.size;
}

/**
 * Delete session_diff files from storage that have no corresponding session in the DB.
 * These accumulate when opencode purges sessions internally but leaves storage files behind.
 */
async function cleanOrphanedSessionDiffs(db) {
  const diffDir = path.join(path.dirname(DB_PATH), 'storage', 'session_diff');
  let files;
  try {
    files = await readdir(diffDir);
  } catch {
    console.log('[opencode-db] session_diff directory not found — skipping');
    return { deleted: 0, freedBytes: 0 };
  }

  const jsonFiles = files.filter(f => f.endsWith('.json'));
  if (jsonFiles.length === 0) {
    console.log('[opencode-db] No session_diff files to check');
    return { deleted: 0, freedBytes: 0 };
  }

  const sessionIds = new Set(db.prepare('SELECT id FROM session').all().map(s => s.id));
  const orphans = jsonFiles.filter(f => !sessionIds.has(f.replace('.json', '')));

  if (orphans.length === 0) {
    console.log(`[opencode-db] All ${jsonFiles.length} session_diff files are linked to active sessions`);
    return { deleted: 0, freedBytes: 0 };
  }

  console.log(`[opencode-db] Deleting ${orphans.length} orphaned session_diff files (of ${jsonFiles.length} total)...`);
  let deleted = 0;
  let freedBytes = 0;
  for (const file of orphans) {
    const filePath = path.join(diffDir, file);
    try {
      const s = await stat(filePath);
      freedBytes += s.size;
      await rm(filePath);
      deleted++;
    } catch (e) {
      console.warn(`[opencode-db] Could not delete ${file}:`, e.message);
    }
  }
  console.log(`[opencode-db] Deleted ${deleted} orphaned session_diff files, freed ${formatGiB(freedBytes)}`);
  return { deleted, freedBytes };
}

async function main() {
  console.log('[opencode-db] Starting at', new Date().toISOString());

  let dbStatBefore;
  try {
    dbStatBefore = await stat(DB_PATH);
  } catch (err) {
    console.warn('[opencode-db] DB not found — nothing to do:', err.message);
    return;
  }

  console.log(`[opencode-db] DB size before checkpoint: ${formatGiB(dbStatBefore.size)}`);

  // WAL checkpoint
  let checkpointResult = null;
  try {
    const db = new DatabaseSync(DB_PATH);
    checkpointResult = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get();
    db.close();
    console.log('[opencode-db] WAL checkpoint result:', JSON.stringify(checkpointResult));
  } catch (err) {
    console.warn('[opencode-db] WAL checkpoint skipped:', err.message);
  }

  const dbStatAfterCheckpoint = await stat(DB_PATH).catch(() => dbStatBefore);
  console.log(`[opencode-db] DB size after checkpoint: ${formatGiB(dbStatAfterCheckpoint.size)}`);

  // Always clean orphaned session_diff files (accumulate when opencode purges sessions)
  try {
    const dbForDiffClean = new DatabaseSync(DB_PATH, { readonly: true });
    const diffResult = await cleanOrphanedSessionDiffs(dbForDiffClean);
    dbForDiffClean.close();
    if (diffResult.deleted > 0) {
      console.log(`[opencode-db] Orphaned diff cleanup: removed ${diffResult.deleted} files, freed ${formatGiB(diffResult.freedBytes)}`);
    }
  } catch (err) {
    console.warn('[opencode-db] Orphaned diff cleanup failed:', err.message);
  }

  if (dbStatAfterCheckpoint.size <= ALERT_THRESHOLD_BYTES) {
    console.log(`[opencode-db] Size OK: ${formatGiB(dbStatAfterCheckpoint.size)} ≤ 8 GiB — no action needed`);
    console.log('[opencode-db] Done at', new Date().toISOString());
    return;
  }

  // DB is over threshold — auto-cleanup
  console.warn(`[opencode-db] DB exceeds 8 GiB (${formatGiB(dbStatAfterCheckpoint.size)}) — starting auto-cleanup`);

  let cleanupResult = null;
  let finalSizeBytes = dbStatAfterCheckpoint.size;

  try {
    const db = new DatabaseSync(DB_PATH);
    cleanupResult = runCleanup(db);
    // vacuumCompact closes the db internally
    finalSizeBytes = await vacuumCompact(db);
  } catch (err) {
    console.error('[opencode-db] Cleanup error:', err.message);
  }

  const reduction = dbStatBefore.size - finalSizeBytes;
  console.log(`[opencode-db] Cleanup complete: ${formatGiB(dbStatBefore.size)} → ${formatGiB(finalSizeBytes)} (freed ${formatGiB(reduction)})`);

  if (finalSizeBytes > ALERT_THRESHOLD_BYTES) {
    console.warn('[opencode-db] ALERT — DB still exceeds 8 GiB after cleanup!');
    await createPaperclipIssue(
      `[CTO] opencode.db Größen-Alert nach Auto-Cleanup: ${formatGiB(finalSizeBytes)} (Schwellwert: 8 GiB)`,
      `## opencode.db Auto-Cleanup unzureichend\n\n` +
      `**Zeit:** ${new Date().toISOString()}\n` +
      `**DB-Pfad:** \`${DB_PATH}\`\n` +
      `**Größe vor Cleanup:** ${formatGiB(dbStatBefore.size)}\n` +
      `**Größe nach Cleanup:** ${formatGiB(finalSizeBytes)}\n\n` +
      `## Cleanup-Ergebnis\n\n` +
      `- Sessions gelöscht: ${cleanupResult?.sessionsDeleted ?? 'n/a'}\n` +
      `- Events gelöscht: ${cleanupResult?.eventsDeleted ?? 'n/a'}\n` +
      `- Verbleibende Sessions: ${cleanupResult?.sessionsRemaining ?? 'n/a'}\n\n` +
      `## Empfohlene Maßnahmen\n\n` +
      `1. Retention-Periode verkürzen (aktuell: ${RETENTION_DAYS} Tage)\n` +
      `2. DB-Wachstum langfristig untersuchen (Referenz: [GRAAAAAA-11624](/GRAAAAAA/issues/GRAAAAAA-11624))\n` +
      `3. Archivierungs- oder Rotation-Strategie einführen\n\n` +
      `**Referenz:** GRAAAAAA-11650, GRAAAAAA-11624`
    );
  } else {
    console.log(`[opencode-db] Auto-cleanup successful — DB is now ${formatGiB(finalSizeBytes)} (below 8 GiB threshold)`);
  }

  console.log('[opencode-db] Done at', new Date().toISOString());
}

main().catch(err => {
  console.error('[opencode-db] Fatal error:', err);
  process.exit(0); // always exit 0
});
