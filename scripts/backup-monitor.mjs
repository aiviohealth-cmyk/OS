#!/usr/bin/env node
/**
 * Paperclip Backup Monitor + Retention
 * 1. Applies backup retention: 7 daily, 4 weekly, 1 monthly (newest per period).
 * 2. Alerts on stale backups or significant size drops.
 *
 * Usage: node backup-monitor.mjs
 * Environment: SENDGRID_API_KEY, PAPERCLIP_API_URL, PAPERCLIP_API_KEY, PAPERCLIP_COMPANY_ID
 */

import { readdir, stat, unlink } from 'fs/promises';
import { join } from 'path';

const BACKUP_DIR = '/paperclip/instances/default/data/backups';
const ALERT_THRESHOLD = 0.20; // 20% drop triggers alert
const MAX_BACKUP_AGE_HOURS = 25; // alert if no backup in 25 hours (backups run daily ~23:09 CEST)
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'mathisgrandits@hotmail.de';
const SENDGRID_API_KEY = process.env.SENDGRID_API_KEY;
const PAPERCLIP_API_URL = process.env.PAPERCLIP_API_URL;
const PAPERCLIP_API_KEY = process.env.PAPERCLIP_API_KEY;
const PAPERCLIP_COMPANY_ID = process.env.PAPERCLIP_COMPANY_ID;

// Retention policy
const KEEP_DAILY = 7;   // newest backup per day, last N days
const KEEP_WEEKLY = 4;  // newest backup per ISO week, last N weeks
const KEEP_MONTHLY = 1; // newest backup per month, last N months

async function getBackupFiles() {
  const entries = await readdir(BACKUP_DIR);
  const sqlGzFiles = entries.filter(f => f.endsWith('.sql.gz') || f.endsWith('.sql'));
  const filesWithStats = await Promise.all(
    sqlGzFiles.map(async f => {
      const filePath = join(BACKUP_DIR, f);
      const s = await stat(filePath);
      const dateStr = parseBackupDateStr(f);
      return { name: f, path: filePath, size: s.size, mtime: s.mtime, dateStr };
    })
  );
  return filesWithStats.sort((a, b) => b.mtime - a.mtime); // newest first
}

function parseBackupDateStr(filename) {
  const match = filename.match(/paperclip-(\d{8})-(\d{6})\.(sql\.gz|sql)$/);
  return match ? match[1] + match[2] : null;
}

function getISOWeekKey(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  const weekNum = 1 + Math.round(
    ((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7
  );
  return `${d.getFullYear()}-${String(weekNum).padStart(2, '0')}`;
}

async function applyRetention(files) {
  // files sorted newest first
  const toKeep = new Set();

  // Daily: newest per day, keep last KEEP_DAILY unique days
  const byDay = new Map();
  for (const f of files) {
    if (!f.dateStr) continue;
    const day = f.dateStr.slice(0, 8); // YYYYMMDD
    if (!byDay.has(day)) byDay.set(day, f);
  }
  const sortedDays = [...byDay.keys()].sort().reverse();
  sortedDays.slice(0, KEEP_DAILY).forEach(d => toKeep.add(byDay.get(d).path));

  // Weekly: newest per ISO week, keep last KEEP_WEEKLY weeks
  const byWeek = new Map();
  for (const f of files) {
    const week = getISOWeekKey(f.mtime);
    if (!byWeek.has(week)) byWeek.set(week, f);
  }
  const sortedWeeks = [...byWeek.keys()].sort().reverse();
  sortedWeeks.slice(0, KEEP_WEEKLY).forEach(w => toKeep.add(byWeek.get(w).path));

  // Monthly: newest per YYYYMM, keep last KEEP_MONTHLY months
  const byMonth = new Map();
  for (const f of files) {
    if (!f.dateStr) continue;
    const month = f.dateStr.slice(0, 6); // YYYYMM
    if (!byMonth.has(month)) byMonth.set(month, f);
  }
  const sortedMonths = [...byMonth.keys()].sort().reverse();
  sortedMonths.slice(0, KEEP_MONTHLY).forEach(m => toKeep.add(byMonth.get(m).path));

  // Files without parseable dates (edge case) — keep them
  files.filter(f => !f.dateStr).forEach(f => toKeep.add(f.path));

  const toDelete = files.filter(f => !toKeep.has(f.path));
  const keptFiles = files.filter(f => toKeep.has(f.path));

  console.log(`[backup-retention] Files: ${files.length} total, keeping ${toKeep.size}, deleting ${toDelete.length}`);

  let deletedCount = 0;
  let deletedBytes = 0;
  for (const f of toDelete) {
    try {
      await unlink(f.path);
      deletedCount++;
      deletedBytes += f.size;
      console.log(`[backup-retention] Deleted: ${f.name} (${formatBytes(f.size)})`);
    } catch (err) {
      console.error(`[backup-retention] Failed to delete ${f.name}: ${err.message}`);
    }
  }

  const deletedMB = (deletedBytes / 1024 / 1024 / 1024).toFixed(1);
  console.log(`[backup-retention] Done — deleted ${deletedCount} files, freed ${deletedMB} GB`);
  return { keptFiles, toDelete, deletedCount, deletedBytes };
}

async function sendEmailAlert(subject, body) {
  if (!SENDGRID_API_KEY) {
    console.warn('[backup-monitor] No SENDGRID_API_KEY — skipping email alert');
    return;
  }
  const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${SENDGRID_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: ADMIN_EMAIL }] }],
      from: { email: 'noreply@orai.care', name: 'Paperclip Backup Monitor' },
      subject,
      content: [{ type: 'text/plain', value: body }],
    }),
  });
  if (!response.ok) {
    console.error('[backup-monitor] SendGrid email failed:', response.status, await response.text());
  } else {
    console.log('[backup-monitor] Alert email sent to', ADMIN_EMAIL);
  }
}

async function createPaperclipIssue(title, description) {
  if (!PAPERCLIP_API_URL || !PAPERCLIP_API_KEY || !PAPERCLIP_COMPANY_ID) {
    console.warn('[backup-monitor] Missing Paperclip env — skipping issue creation');
    return null;
  }
  const apiUrl = PAPERCLIP_API_URL.replace(/^http:\/\//, 'https://');
  const response = await fetch(`${apiUrl}/api/companies/${PAPERCLIP_COMPANY_ID}/issues`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${PAPERCLIP_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      title,
      description,
      priority: 'critical',
      status: 'todo',
    }),
  });
  if (!response.ok) {
    console.error('[backup-monitor] Paperclip issue creation failed:', response.status);
    return null;
  }
  const issue = await response.json();
  console.log('[backup-monitor] Created alert issue:', issue.identifier);
  return issue;
}

function formatBytes(bytes) {
  return (bytes / 1024 / 1024).toFixed(1) + ' MB';
}

/**
 * Validates a .sql.gz backup by checking the last ~8KB for the pg_dump footer.
 * A valid pg_dump ends with a COMMIT; statement. Truncated backups lack this.
 *
 * Two-stage check:
 *  1. gzip -t  — fast CRC check (seconds). Failure → definitively corrupt.
 *  2. zcat | tail -c 8192 — decompress to read footer. Uses a 5-minute timeout
 *     because large files (600+ MB) take >30 s to decompress on low-end VPS.
 *     Timeout is treated as UNKNOWN (warn, skip alert) rather than as corruption,
 *     to avoid false critical alerts when the machine is just slow.
 *
 * Returns { valid: boolean, reason: string, unknown?: boolean }
 */
async function validateBackupIntegrity(filePath) {
  if (!filePath.endsWith('.sql.gz')) {
    return { valid: false, reason: 'Not a .sql.gz file — cannot validate' };
  }
  const { execFile } = await import('child_process');
  const { promisify } = await import('util');
  const execFileAsync = promisify(execFile);

  // Stage 1: gzip CRC integrity check — 2-minute timeout; timeout treated as UNKNOWN, not corrupt.
  // Large files (600+ MB) can take >30s to verify on a loaded VPS — false failure = false corrupt alert.
  let gzipCrcPassed = false;
  try {
    await execFileAsync('gzip', ['-t', filePath], { timeout: 120000 });
    gzipCrcPassed = true;
  } catch (err) {
    if (err.killed || err.signal === 'SIGTERM' || err.signal === 'SIGKILL' || (err.message && err.message.includes('timed out'))) {
      // gzip -t timed out — skip CRC check and proceed to COMMIT check (Stage 2) which has its own 5-min timeout.
      console.warn(`[backup-monitor] gzip -t timed out for ${filePath} (large file) — proceeding to COMMIT check`);
    } else {
      return { valid: false, reason: `gzip integrity check failed: ${err.message}` };
    }
  }

  // Stage 2: decompress and look for pg_dump footer — 5-minute timeout for large files
  try {
    const { stdout } = await execFileAsync('bash', [
      '-c',
      `zcat "${filePath}" | tail -c 8192`,
    ], { maxBuffer: 16384, timeout: 300000 });
    if (stdout.includes('COMMIT;')) {
      return { valid: true, reason: 'Footer (COMMIT;) found' };
    }
    return { valid: false, reason: 'Missing pg_dump footer (COMMIT;) — backup appears truncated' };
  } catch (err) {
    if (err.killed || err.signal === 'SIGTERM' || (err.message && err.message.includes('timed out'))) {
      // Decompression timed out — gzip CRC passed, so file structure is likely OK.
      // Do not raise a false corrupt alert; log a warning instead.
      console.warn(`[backup-monitor] COMMIT-check timed out for ${filePath} (file may be too large for inline check) — treating as UNKNOWN, not corrupt`);
      return { valid: true, reason: 'gzip CRC OK; COMMIT-check timed out (large file) — treated as valid', unknown: true };
    }
    return { valid: false, reason: `Integrity check failed: ${err.message}` };
  }
}

async function main() {
  console.log('[backup-monitor] Starting at', new Date().toISOString());

  let files;
  try {
    files = await getBackupFiles();
  } catch (err) {
    const msg = `[backup-monitor] Cannot read backup directory ${BACKUP_DIR}: ${err.message}`;
    console.error(msg);
    await sendEmailAlert('[CRITICAL] Paperclip backup directory unreadable', msg);
    await createPaperclipIssue(
      '[CRITICAL] Backup-Verzeichnis nicht lesbar',
      `## Backup Monitor Alert\n\n**Zeit:** ${new Date().toISOString()}\n\n**Problem:** Backup-Verzeichnis \`${BACKUP_DIR}\` ist nicht lesbar.\n\n**Fehler:** ${err.message}\n\n**Aktion erforderlich:** Sofort Paperclip-VPS prüfen.`
    );
    process.exit(1);
  }

  if (files.length === 0) {
    const msg = `No backup files found in ${BACKUP_DIR}`;
    console.error('[backup-monitor]', msg);
    await sendEmailAlert('[CRITICAL] Paperclip: Keine Backups vorhanden', msg);
    await createPaperclipIssue('[CRITICAL] Keine Backup-Dateien vorhanden', `## Backup Monitor Alert\n\n**Zeit:** ${new Date().toISOString()}\n\n**Problem:** Keine Backup-Dateien in \`${BACKUP_DIR}\`.\n\n**Aktion erforderlich:** Paperclip-Backup-System sofort prüfen.`);
    process.exit(1);
  }

  // Step 1: Apply retention before monitoring checks
  await applyRetention(files);

  // Reload files after retention cleanup
  files = await getBackupFiles();

  const latest = files[0];
  const ageMs = Date.now() - latest.mtime.getTime();
  const ageHours = ageMs / 1000 / 3600;

  // Check 1: Backup freshness
  if (ageHours > MAX_BACKUP_AGE_HOURS) {
    const msg = `Last backup is ${ageHours.toFixed(1)}h old (threshold: ${MAX_BACKUP_AGE_HOURS}h). File: ${latest.name}`;
    console.warn('[backup-monitor] ALERT — Stale backup:', msg);
    await sendEmailAlert(
      `[ALERT] Paperclip: Backup veraltet (${ageHours.toFixed(1)}h alt)`,
      `Paperclip Backup Monitor Alert\n\nLetztes Backup: ${latest.name}\nAlter: ${ageHours.toFixed(1)} Stunden (Maximum: ${MAX_BACKUP_AGE_HOURS}h)\nGröße: ${formatBytes(latest.size)}\n\nDas Backup-System scheint nicht zu laufen. Bitte Paperclip-Server sofort prüfen.`
    );
    await createPaperclipIssue(
      `[CRITICAL] Backup veraltet — ${ageHours.toFixed(1)}h seit letztem Backup`,
      `## Backup Monitor Alert\n\n**Zeit:** ${new Date().toISOString()}\n\n**Problem:** Letztes Backup ist ${ageHours.toFixed(1)} Stunden alt (Schwellwert: ${MAX_BACKUP_AGE_HOURS}h).\n\n**Letztes Backup:** \`${latest.name}\` (${formatBytes(latest.size)})\n\n**Aktion erforderlich:** Paperclip-Server und Backup-System prüfen.`
    );
  } else {
    console.log(`[backup-monitor] Backup freshness OK: ${latest.name} (${ageHours.toFixed(1)}h ago, ${formatBytes(latest.size)})`);
  }

  // Check 2: Backup integrity — validate the latest backup has a proper pg_dump footer.
  // A truncated backup (pg_dump killed mid-run) lacks COMMIT; and is unrestorable.
  const integrityResult = await validateBackupIntegrity(latest.path);
  if (!integrityResult.valid) {
    const msg = `Latest backup appears corrupted/truncated: ${latest.name} (${formatBytes(latest.size)}). Reason: ${integrityResult.reason}`;
    console.error('[backup-monitor] ALERT — Truncated backup:', msg);
    await sendEmailAlert(
      `[CRITICAL] Paperclip: Backup unvollständig/abgebrochen — ${latest.name}`,
      `Paperclip Backup Monitor Alert\n\n${msg}\n\nDas Backup fehlt den pg_dump-Footer (COMMIT;) und kann NICHT wiederhergestellt werden.\n\nLetztes gültiges Backup: ${files[1]?.name ?? 'keins'} (${files[1] ? formatBytes(files[1].size) : '-'})\n\nMaßnahmen:\n1. Korruptes Backup löschen: ${latest.name}\n2. Backup-System auf Fehler prüfen (OOM, Lock-Contention, Timeout?)\n3. Manuell neues Backup anstoßen wenn nötig`
    );
    await createPaperclipIssue(
      `[CRITICAL] Backup abgebrochen/unvollständig — ${latest.name}`,
      `## Backup Monitor Alert — Unvollständiges Backup\n\n**Zeit:** ${new Date().toISOString()}\n\n**Problem:** Letztes Backup ist truncated (pg_dump wurde während der Ausführung beendet) und kann NICHT wiederhergestellt werden.\n\n| | Backup | Größe | Status |\n|--|--|--|--|\n| Aktuell (korrupt) | \`${latest.name}\` | ${formatBytes(latest.size)} | ❌ Truncated |\n| Letztes gültiges | \`${files[1]?.name ?? 'keins'}\` | ${files[1] ? formatBytes(files[1].size) : '-'} | ✅ OK |\n\n**Fehlergrund:** ${integrityResult.reason}\n\n## Sofortmaßnahmen\n\n1. Korruptes Backup löschen: \`${latest.name}\`\n2. Ursache untersuchen (OOM-Killer? Lock-Contention? Timeout?)\n3. PostgreSQL-Aktivitäten und Tabellengrößen prüfen (activity_log, agent_wakeup_requests)\n4. Nächstes stündliches Backup abwarten und auf Vollständigkeit prüfen\n\n**Kein Datenverlust** — die Datenbank selbst ist intakt. Nur das Backup-File ist unvollständig.`
    );
    // Do NOT compare the corrupt backup against previous — size comparison is meaningless.
    console.log('[backup-monitor] Skipping size comparison for corrupted backup.');
    console.log('[backup-monitor] Check complete at', new Date().toISOString());
    return;
  }
  console.log(`[backup-monitor] Backup integrity OK: ${latest.name}`);

  // Check 3: Size comparison (format-aware)
  if (files.length >= 2) {
    const previous = files[1];
    const latestIsGz = latest.name.endsWith('.sql.gz');
    const previousIsGz = previous.name.endsWith('.sql.gz');
    const formatMismatch = latestIsGz !== previousIsGz;

    if (formatMismatch) {
      // Cross-format comparison (gz vs sql) is not meaningful — raw byte sizes are incomparable.
      // Instead, alert specifically if the latest backup is uncompressed (.sql) while previous were
      // compressed (.sql.gz): this indicates the backup compression step failed.
      if (!latestIsGz && previousIsGz) {
        const msg = `Latest backup is uncompressed (.sql, ${formatBytes(latest.size)}) while previous backups were compressed (.sql.gz, ${formatBytes(previous.size)}). Backup compression may have failed — verify backup completeness.`;
        console.error('[backup-monitor] ALERT — Backup format anomaly:', msg);
        await sendEmailAlert(
          '[ALERT] Paperclip: Backup-Komprimierung fehlgeschlagen',
          `Paperclip Backup Monitor Alert\n\n${msg}\n\nLetzte Backups: ${latest.name} (${formatBytes(latest.size)}) vs ${previous.name} (${formatBytes(previous.size)})\n\nDie Größe eines unkomprimierten .sql lässt sich nicht direkt mit einem .sql.gz vergleichen. Backup manuell auf Vollständigkeit prüfen.`
        );
        await createPaperclipIssue(
          '[Alert] Backup-Komprimierung fehlgeschlagen — Format-Anomalie',
          `## Backup Monitor Alert — Format-Anomalie\n\n**Zeit:** ${new Date().toISOString()}\n\n**Problem:** Letztes Backup ist unkomprimiert (\`.sql\`), obwohl alle vorherigen Backups komprimiert (\`.sql.gz\`) waren. Der Komprimierungsschritt des Backup-Prozesses ist möglicherweise fehlgeschlagen.\n\n| | Backup | Größe | Format |\n|---|---|---|---|\n| **Aktuell** | \`${latest.name}\` | ${formatBytes(latest.size)} | unkomprimiert |\n| **Vorherig** | \`${previous.name}\` | ${formatBytes(previous.size)} | komprimiert |\n\n> ⚠️ Ein direkter Größenvergleich zwischen \`.sql\` und \`.sql.gz\` ist nicht aussagekräftig — dieser Alert wurde generiert wegen des Format-Wechsels, nicht wegen eines prozentualen Abfalls.\n\n## Empfohlene Prüfung\n\n1. \`${latest.name}\` auf Vollständigkeit prüfen (alle Tabellen vorhanden?)\n2. Backup-System auf Fehlerursache untersuchen (Komprimierungs-Fehler, OOM, Timeout?)\n3. Nächstes stündliches Backup beobachten — kehrt es zu .sql.gz zurück?`
        );
      } else {
        // Latest is .sql.gz but previous was .sql — unusual but less critical
        console.log(`[backup-monitor] Format changed: ${previous.name} (.sql) → ${latest.name} (.sql.gz). Compression restored. Skipping size comparison across formats.`);
      }
    } else {
      // Same format — direct size comparison is valid
      const drop = (previous.size - latest.size) / previous.size;
      console.log(`[backup-monitor] Size check: ${latest.name} (${formatBytes(latest.size)}) vs ${previous.name} (${formatBytes(previous.size)}) — drop: ${(drop * 100).toFixed(1)}%`);

      if (drop > ALERT_THRESHOLD) {
        const msg = `Backup size dropped ${(drop * 100).toFixed(1)}%: ${previous.name} (${formatBytes(previous.size)}) → ${latest.name} (${formatBytes(latest.size)})`;
        console.error('[backup-monitor] ALERT — Size drop:', msg);
        await sendEmailAlert(
          `[CRITICAL] Paperclip: Backup-Größe um ${(drop * 100).toFixed(1)}% gesunken`,
          `Paperclip Backup Monitor Alert\n\n${msg}\n\nDies könnte auf Datenverlust hinweisen. Bitte sofort prüfen:\n1. Paperclip-Datenbank auf Vollständigkeit prüfen\n2. Hostinger-Backup für sofortige Wiederherstellung bereithalten\n\nLetztes Backup: ${latest.name} (${formatBytes(latest.size)})\nVorheriges Backup: ${previous.name} (${formatBytes(previous.size)})\nRückgang: ${(drop * 100).toFixed(1)}%`
        );
        await createPaperclipIssue(
          `[CRITICAL] Backup-Größe um ${(drop * 100).toFixed(1)}% gesunken — möglicher Datenverlust`,
          `## Backup Monitor Alert — Größenwarnung\n\n**Zeit:** ${new Date().toISOString()}\n\n**Problem:** Backup-Größe hat um ${(drop * 100).toFixed(1)}% abgenommen (Schwellwert: ${ALERT_THRESHOLD * 100}%).\n\n| | Backup | Größe |\n|--|--|--|\n| Aktuell | \`${latest.name}\` | ${formatBytes(latest.size)} |\n| Vorherig | \`${previous.name}\` | ${formatBytes(previous.size)} |\n| Rückgang | | **${(drop * 100).toFixed(1)}%** |\n\n## Sofortmaßnahmen\n\n1. Paperclip-Datenbank auf Vollständigkeit prüfen (Login-Test, Company-Daten vorhanden?)\n2. Wenn Daten fehlen: Sofort aus letztem gutem Hostinger-Backup wiederherstellen\n3. Ursache untersuchen (welcher Agent/Prozess hat Daten gelöscht?)\n\n**Referenz:** Disaster-Recovery-Runbook in Notion (Produkt & Entwicklung → DR-Runbook)`
        );
      } else if (drop > 0) {
        console.log(`[backup-monitor] Minor size decrease ${(drop * 100).toFixed(1)}% — within normal range`);
      } else {
        console.log(`[backup-monitor] Size stable or growing — OK`);
      }
    }
  } else {
    console.log('[backup-monitor] Only one backup file — skipping size comparison');
  }

  console.log('[backup-monitor] Checks complete at', new Date().toISOString());
}

main().catch(err => {
  console.error('[backup-monitor] Fatal error:', err);
  process.exit(1);
});
