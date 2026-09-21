#!/usr/bin/env node
/**
 * stale-implementation-watchdog.mjs
 *
 * Scans for issues that are in_progress/blocked with no formal blockers
 * but whose identifier appears in recent git commits on develop — indicating
 * that code was merged but the issue status was never updated (Execution-Loss).
 *
 * Acceptance criteria (GRAAAAAA-11232):
 *   - Issues in_progress/blocked + blockedBy empty + updatedAt > 24h ago
 *   - Issue identifier appears in git log origin/develop --since="30 days ago"
 *   - Auto-close with commit proof comment
 *   - Alert CTO if >3 issues found in one run (systemic problem)
 *
 * Env vars:
 *   PAPERCLIP_API_KEY    Paperclip run JWT (required)
 *   PAPERCLIP_API_URL    Paperclip API base URL
 *   PAPERCLIP_LISTEN_PORT  Local proxy port (preferred)
 *   PAPERCLIP_COMPANY_ID   Company UUID
 *   PAPERCLIP_RUN_ID       Run ID for audit trail
 */

import { execSync } from 'child_process';

const LOCAL_API =
  process.env.PAPERCLIP_INTERNAL_API_URL ||
  `http://localhost:${process.env.PAPERCLIP_LISTEN_PORT || 3100}`;
const API_KEY = process.env.PAPERCLIP_API_KEY;
const COMPANY_ID = process.env.PAPERCLIP_COMPANY_ID;
const RUN_ID = process.env.PAPERCLIP_RUN_ID || '';
const CTO_AGENT_ID = '824aa8a4-3c5a-4782-b611-00126b903002';
const WORKSPACE_CWD = process.env.PAPERCLIP_WORKSPACE_CWD || '/paperclip/instances/default/projects/c38c2e7d-df2f-4fd0-8eff-ca9c55cb3e1a/2abbbc73-6368-45a3-83cc-2e56a579edbb';

const headers = {
  'Authorization': `Bearer ${API_KEY}`,
  'Content-Type': 'application/json',
  'X-Paperclip-Run-Id': RUN_ID,
};

async function api(method, path, body) {
  const res = await fetch(`${LOCAL_API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

// Get recent git log from develop, return map of identifier -> sha
function getGitCommitMap() {
  try {
    execSync('git fetch origin develop --quiet', { cwd: WORKSPACE_CWD, stdio: 'pipe' });
  } catch (e) {
    console.warn('git fetch failed, proceeding with local state:', e.message);
  }
  const log = execSync(
    'git log origin/develop --since="30 days ago" --oneline --no-merges',
    { cwd: WORKSPACE_CWD, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
  );
  // Extract GRAAAAAA-NNNN identifiers from commit messages/branches
  const commitMap = {}; // identifier -> sha
  const lines = log.trim().split('\n').filter(Boolean);
  for (const line of lines) {
    const [sha, ...rest] = line.split(' ');
    const msg = rest.join(' ');
    const matches = msg.match(/GRAAAAAA-\d+/g) || [];
    for (const id of matches) {
      if (!commitMap[id]) commitMap[id] = sha;
    }
  }
  // Also check branch names in merge commits
  const mergeLog = execSync(
    'git log origin/develop --since="30 days ago" --oneline --merges',
    { cwd: WORKSPACE_CWD, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }
  );
  for (const line of mergeLog.trim().split('\n').filter(Boolean)) {
    const [sha, ...rest] = line.split(' ');
    const msg = rest.join(' ');
    const matches = msg.match(/GRAAAAAA-\d+/g) || [];
    for (const id of matches) {
      if (!commitMap[id]) commitMap[id] = sha;
    }
  }
  return commitMap;
}

async function main() {
  console.log('[Stale-Implementation-Watchdog] Starting scan...');

  // 1. Build git commit map
  let commitMap;
  try {
    commitMap = getGitCommitMap();
  } catch (e) {
    console.error('Failed to read git log:', e.message);
    process.exit(1);
  }
  console.log(`[Watchdog] Found ${Object.keys(commitMap).length} identifiers in git log (last 30d)`);

  // 2. Fetch all in_progress + blocked issues
  const cutoffISO = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const issues = await api('GET', `/api/companies/${COMPANY_ID}/issues?status=in_progress,blocked&limit=200`);
  const issueArr = Array.isArray(issues) ? issues : issues.issues || [];
  console.log(`[Watchdog] Fetched ${issueArr.length} in_progress/blocked issues`);

  // 3. Filter: no formal blockers + updatedAt > 24h ago + identifier in git log
  const stale = [];
  for (const issue of issueArr) {
    const { identifier, updatedAt, blockedBy } = issue;
    if (!identifier) continue;
    // Check blockedBy is empty
    const hasBlockers = Array.isArray(blockedBy) && blockedBy.length > 0;
    if (hasBlockers) continue;
    // Check updatedAt > 24h ago
    if (updatedAt && new Date(updatedAt) > new Date(cutoffISO)) continue;
    // Check identifier in git log
    if (!commitMap[identifier]) continue;
    stale.push({ ...issue, commitSha: commitMap[identifier] });
  }

  console.log(`[Watchdog] Found ${stale.length} stale implementation issue(s)`);

  if (stale.length === 0) {
    console.log('[Watchdog] No stale issues — done.');
    return { closed: 0, alerted: false };
  }

  // 4. Auto-close each stale issue
  const closed = [];
  for (const issue of stale) {
    const { id, identifier, commitSha, title } = issue;
    const comment = `[Stale-Implementation-Watchdog] Code in develop gefunden. Commit: \`${commitSha}\`. Auto-closed.\n\nDieses Issue war >24h als \`${issue.status}\` ohne aktiven Blocker offen, obwohl der zugehörige Code bereits in \`develop\` gemergt war. (Execution-Loss between merge and PATCH status=done)`;
    try {
      await api('PATCH', `/api/issues/${id}`, { status: 'done', comment });
      console.log(`[Watchdog] Closed ${identifier}: ${title?.substring(0, 60)}`);
      closed.push({ identifier, commitSha });
    } catch (e) {
      console.error(`[Watchdog] Failed to close ${identifier}:`, e.message);
    }
  }

  // 5. Alert CTO if >3 issues found (systemic problem)
  if (stale.length > 3) {
    console.log(`[Watchdog] >3 stale issues found (${stale.length}) — creating CTO alert`);
    const alertBody = `## Stale-Implementation-Watchdog Alert\n\nIn diesem Lauf wurden **${stale.length} stale Issues** gefunden — dies deutet auf ein systemisches Execution-Loss-Problem hin.\n\n### Geschlossene Issues\n${closed.map(c => `- [${c.identifier}](/GRAAAAAA/issues/${c.identifier}) — Commit: \`${c.commitSha}\``).join('\n')}\n\n### Aktion\nBitte opencode_local-Adapter-Stabilität und CI-Monitor-Health prüfen.`;
    await api('POST', `/api/companies/${COMPANY_ID}/issues`, {
      title: `[CTO Alert] Stale-Implementation-Watchdog: ${stale.length} Issues auto-geschlossen`,
      description: alertBody,
      assigneeAgentId: CTO_AGENT_ID,
      priority: 'high',
      status: 'todo',
    });
  }

  return { closed: closed.length, alerted: stale.length > 3 };
}

main()
  .then(result => {
    console.log(`[Watchdog] Done. Closed: ${result.closed}, Alert: ${result.alerted}`);
    process.exit(0);
  })
  .catch(err => {
    console.error('[Watchdog] Fatal error:', err);
    process.exit(1);
  });
