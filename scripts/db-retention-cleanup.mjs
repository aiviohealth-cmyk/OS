#!/usr/bin/env node
/**
 * Paperclip DB Retention Cleanup
 *
 * Deletes old data from high-growth tables in configurable batches to avoid
 * long-running transactions that block pg_dump and other operations.
 *
 * Tables cleaned:
 *   - heartbeat_run_events  (cascade first — FK NO ACTION to heartbeat_runs)
 *   - heartbeat_runs        (succeeded/failed/timed_out/cancelled > HEARTBEAT_RETENTION_DAYS)
 *   - agent_wakeup_requests (terminal statuses > WAKEUP_RETENTION_DAYS)
 *   - activity_log          (> ACTIVITY_RETENTION_DAYS)
 *
 * Usage:
 *   node db-retention-cleanup.mjs [--dry-run]
 *
 * Environment:
 *   PAPERCLIP_API_URL, PAPERCLIP_API_KEY, PAPERCLIP_COMPANY_ID, PAPERCLIP_RUN_ID
 *   DB_HOST (default: /tmp), DB_PORT (default: 54329),
 *   DB_USER (default: paperclip), DB_PASSWORD (default: paperclip), DB_NAME (default: paperclip)
 */

import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { Client } = require('/paperclip/instances/default/projects/c38c2e7d-df2f-4fd0-8eff-ca9c55cb3e1a/2abbbc73-6368-45a3-83cc-2e56a579edbb/node_modules/pg');

const DRY_RUN = process.argv.includes('--dry-run');
const BATCH_SIZE = 2000;
const HEARTBEAT_RETENTION_DAYS = 7;   // Reduced from 30 — heartbeat_runs hit 1001 MB causing 3h+ pg_dump (GRAAAAAA-12438)
const WAKEUP_RETENTION_DAYS = 30;
const ACTIVITY_RETENTION_DAYS = 90;

// Terminal statuses safe to delete
// Note: actual DB status is 'succeeded' (not 'completed') — both included for safety
const HEARTBEAT_TERMINAL = ['succeeded', 'completed', 'timed_out', 'failed', 'cancelled'];
const WAKEUP_TERMINAL = ['completed', 'skipped', 'coalesced', 'failed', 'timed_out', 'cancelled'];

const DB_CONFIG = {
  host: process.env.DB_HOST || '/tmp',
  port: parseInt(process.env.DB_PORT || '54329'),
  user: process.env.DB_USER || 'paperclip',
  password: process.env.DB_PASSWORD || 'paperclip',
  database: process.env.DB_NAME || 'paperclip',
  connectionTimeoutMillis: 10000,
};

function log(msg) {
  console.log(`[db-cleanup ${new Date().toISOString()}] ${msg}`);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// idType: 'uuid' or 'bigint' — determines how IDs are passed in the DELETE ANY clause
async function batchDelete(client, tableName, whereClause, params, label, idType = 'uuid') {
  let totalDeleted = 0;
  let batchNum = 0;
  const idCast = idType === 'bigint' ? '$1::bigint[]' : '$1::uuid[]';

  while (true) {
    batchNum++;

    if (DRY_RUN) {
      const result = await client.query(
        `SELECT COUNT(*) as cnt FROM ${tableName} WHERE ${whereClause} LIMIT ${BATCH_SIZE}`,
        params
      );
      const cnt = parseInt(result.rows[0].cnt);
      if (cnt === 0) break;
      totalDeleted += cnt;
      log(`  ${label} batch ${batchNum}: ${cnt} rows would be deleted (total: ${totalDeleted})`);
      break; // only count once in dry-run
    }

    // Fetch IDs first to avoid self-referential subquery issue in PostgreSQL
    // (DELETE FROM t WHERE id IN (SELECT id FROM t WHERE ... LIMIT n) returns 0 rows silently)
    const idRows = await client.query(
      `SELECT id FROM ${tableName} WHERE ${whereClause} LIMIT ${BATCH_SIZE}`,
      params
    );
    if (idRows.rows.length === 0) break;

    const ids = idRows.rows.map(r => r.id);

    // Retry on deadlock (40P01) — the Paperclip server writes heartbeat_runs concurrently
    let affected = 0;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const delResult = await client.query(
          `DELETE FROM ${tableName} WHERE id = ANY(${idCast})`,
          [ids]
        );
        affected = delResult.rowCount;
        break;
      } catch (e) {
        if (e.code === '40P01') {
          log(`  ${label} batch ${batchNum}: deadlock on attempt ${attempt + 1}, retrying...`);
          await sleep(500 * (attempt + 1));
        } else {
          throw e;
        }
      }
    }

    if (affected === 0) break;
    totalDeleted += affected;

    log(`  ${label} batch ${batchNum}: ${affected} rows deleted (total: ${totalDeleted})`);

    if (affected < BATCH_SIZE) break; // last batch
  }
  return totalDeleted;
}

async function main() {
  if (DRY_RUN) log('DRY RUN mode — no data will be deleted');

  const client = new Client(DB_CONFIG);
  await client.connect();
  log('Connected to database');

  const cutoffHB = new Date(Date.now() - HEARTBEAT_RETENTION_DAYS * 86400 * 1000).toISOString();
  const cutoffWU = new Date(Date.now() - WAKEUP_RETENTION_DAYS * 86400 * 1000).toISOString();
  const cutoffAL = new Date(Date.now() - ACTIVITY_RETENTION_DAYS * 86400 * 1000).toISOString();

  log(`Retention cutoffs:`);
  log(`  heartbeat_runs/events: ${cutoffHB} (${HEARTBEAT_RETENTION_DAYS}d)`);
  log(`  agent_wakeup_requests: ${cutoffWU} (${WAKEUP_RETENTION_DAYS}d)`);
  log(`  activity_log:          ${cutoffAL} (${ACTIVITY_RETENTION_DAYS}d)`);

  // Step 1: Delete heartbeat_run_events for old runs (FK: NO ACTION)
  log('Step 1: Deleting heartbeat_run_events for old runs...');
  const deletedEvents = await batchDelete(
    client,
    'heartbeat_run_events',
    `run_id IN (SELECT id FROM heartbeat_runs WHERE created_at < $1 AND status = ANY($2::text[]))`,
    [cutoffHB, HEARTBEAT_TERMINAL],
    'heartbeat_run_events',
    'bigint'
  );
  log(`  heartbeat_run_events: ${deletedEvents} rows ${DRY_RUN ? 'would be' : ''} deleted`);

  // Step 2: NULL out FK references in tables with NO ACTION (except events already deleted)
  if (!DRY_RUN) {
    log('Step 2: Nulling FK references in activity_log...');
    const nullAL = await client.query(
      `UPDATE activity_log SET run_id = NULL WHERE run_id IN (SELECT id FROM heartbeat_runs WHERE created_at < $1 AND status = ANY($2::text[]))`,
      [cutoffHB, HEARTBEAT_TERMINAL]
    );
    log(`  activity_log.run_id NULLed: ${nullAL.rowCount} rows`);

    log('  Nulling cost_events.heartbeat_run_id...');
    const nullCE = await client.query(
      `UPDATE cost_events SET heartbeat_run_id = NULL WHERE heartbeat_run_id IN (SELECT id FROM heartbeat_runs WHERE created_at < $1 AND status = ANY($2::text[]))`,
      [cutoffHB, HEARTBEAT_TERMINAL]
    );
    log(`  cost_events.heartbeat_run_id NULLed: ${nullCE.rowCount} rows`);

    log('  Nulling agent_task_sessions.last_run_id...');
    const nullATS = await client.query(
      `UPDATE agent_task_sessions SET last_run_id = NULL WHERE last_run_id IN (SELECT id FROM heartbeat_runs WHERE created_at < $1 AND status = ANY($2::text[]))`,
      [cutoffHB, HEARTBEAT_TERMINAL]
    );
    log(`  agent_task_sessions.last_run_id NULLed: ${nullATS.rowCount} rows`);

    // finance_events (may not exist in all versions)
    try {
      const nullFE = await client.query(
        `UPDATE finance_events SET heartbeat_run_id = NULL WHERE heartbeat_run_id IN (SELECT id FROM heartbeat_runs WHERE created_at < $1 AND status = ANY($2::text[]))`,
        [cutoffHB, HEARTBEAT_TERMINAL]
      );
      log(`  finance_events.heartbeat_run_id NULLed: ${nullFE.rowCount} rows`);
    } catch (e) {
      log(`  finance_events: skipped (${e.message})`);
    }
  } else {
    log('Step 2: (dry run — skipping NULL operations)');
  }

  // Step 3: Delete heartbeat_runs in batches, clearing their events first per-batch
  // (avoids FK violations from heartbeat_run_events which has NO ACTION delete rule)
  log('Step 3: Deleting old heartbeat_runs (batch-delete-with-event-clear)...');
  let deletedRuns = 0;
  let runBatchNum = 0;
  while (true) {
    runBatchNum++;
    // Fetch a batch of old terminal run IDs
    const runIdRows = await client.query(
      `SELECT id FROM heartbeat_runs WHERE created_at < $1 AND status = ANY($2::text[]) LIMIT ${BATCH_SIZE}`,
      [cutoffHB, HEARTBEAT_TERMINAL]
    );
    if (runIdRows.rows.length === 0) break;
    const runIds = runIdRows.rows.map(r => r.id);

    if (!DRY_RUN) {
      // Clear events for this exact batch first (bigint IDs, FK NO ACTION)
      await client.query(
        `DELETE FROM heartbeat_run_events WHERE run_id = ANY($1::uuid[])`,
        [runIds]
      );
      // Then delete the runs themselves with deadlock retry
      let affected = 0;
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const delResult = await client.query(
            `DELETE FROM heartbeat_runs WHERE id = ANY($1::uuid[])`,
            [runIds]
          );
          affected = delResult.rowCount;
          break;
        } catch (e) {
          if (e.code === '40P01') {
            log(`  heartbeat_runs batch ${runBatchNum}: deadlock on attempt ${attempt + 1}, retrying...`);
            await sleep(500 * (attempt + 1));
          } else {
            throw e;
          }
        }
      }
      if (affected === 0) break;
      deletedRuns += affected;
      log(`  heartbeat_runs batch ${runBatchNum}: ${affected} rows deleted (total: ${deletedRuns})`);
      if (affected < BATCH_SIZE) break;
    } else {
      deletedRuns += runIdRows.rows.length;
      log(`  heartbeat_runs batch ${runBatchNum}: ${runIdRows.rows.length} rows would be deleted`);
      break; // only one batch in dry-run
    }
  }
  log(`  heartbeat_runs: ${deletedRuns} rows ${DRY_RUN ? 'would be' : ''} deleted`);

  // Step 4: NULL out heartbeat_runs.wakeup_request_id for runs that reference
  // wakeup_requests being deleted (FK: heartbeat_runs.wakeup_request_id -> agent_wakeup_requests.id)
  if (!DRY_RUN) {
    log('Step 4a: Nulling heartbeat_runs.wakeup_request_id for old wakeup_requests...');
    const nullWR = await client.query(
      `UPDATE heartbeat_runs SET wakeup_request_id = NULL WHERE wakeup_request_id IN (SELECT id FROM agent_wakeup_requests WHERE created_at < $1 AND status = ANY($2::text[]))`,
      [cutoffWU, WAKEUP_TERMINAL]
    );
    log(`  heartbeat_runs.wakeup_request_id NULLed: ${nullWR.rowCount} rows`);
  } else {
    log('Step 4a: (dry run — skipping NULL operations)');
  }

  // Step 4b: Delete old agent_wakeup_requests
  log('Step 4b: Deleting old agent_wakeup_requests...');
  const deletedWakeup = await batchDelete(
    client,
    'agent_wakeup_requests',
    `created_at < $1 AND status = ANY($2::text[])`,
    [cutoffWU, WAKEUP_TERMINAL],
    'agent_wakeup_requests'
  );
  log(`  agent_wakeup_requests: ${deletedWakeup} rows ${DRY_RUN ? 'would be' : ''} deleted`);

  // Step 5: Delete old activity_log (longer retention — 90 days)
  log('Step 5: Deleting old activity_log...');
  const deletedAL = await batchDelete(
    client,
    'activity_log',
    `created_at < $1`,
    [cutoffAL],
    'activity_log'
  );
  log(`  activity_log: ${deletedAL} rows ${DRY_RUN ? 'would be' : ''} deleted`);

  // Step 6: VACUUM ANALYZE the cleaned tables
  if (!DRY_RUN && (deletedRuns + deletedWakeup + deletedAL + deletedEvents) > 0) {
    log('Step 6: Running VACUUM ANALYZE on cleaned tables...');
    for (const table of ['heartbeat_runs', 'heartbeat_run_events', 'agent_wakeup_requests', 'activity_log']) {
      await client.query(`VACUUM ANALYZE ${table}`);
      log(`  VACUUM ANALYZE ${table}: done`);
    }
  } else {
    log('Step 6: No rows deleted — skipping VACUUM');
  }

  // Final summary
  const totals = await client.query(`
    SELECT relname,
           pg_size_pretty(pg_total_relation_size(relid)) AS total_size,
           n_live_tup
    FROM pg_stat_user_tables
    WHERE relname IN ('heartbeat_runs', 'heartbeat_run_events', 'agent_wakeup_requests', 'activity_log')
    ORDER BY pg_total_relation_size(relid) DESC
  `);
  log('=== Final Table Sizes ===');
  totals.rows.forEach(r => log(`  ${r.relname.padEnd(30)} ${r.total_size.padEnd(12)} ${r.n_live_tup} rows`));

  await client.end();
  log('Done!');
}

main().catch(e => {
  console.error('[db-cleanup ERROR]', e.message);
  process.exit(1);
});
