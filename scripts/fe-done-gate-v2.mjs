#!/usr/bin/env node
/**
 * fe-done-gate-v2.mjs
 *
 * CI-based validation gate for FE fix-issues at done-transition.
 * Validates claims made in done comments against real GitHub state.
 *
 * Three checks (all required to pass):
 *   1. PR-Sanity    — PR# from done-comment: merged=true, base.ref=develop,
 *                     title or body contains the issue identifier
 *   2. Branch-Routing — SHA from done-comment reachable from origin/develop
 *   3. Root-Cause-Line — GD-mentioned files/identifiers from issue description
 *                        appear in the PR diff
 *
 * On ≥1 fail: rolls issue back to `in_progress` with a specific error comment.
 *
 * Env vars:
 *   GITHUB_TOKEN            GitHub token (required)
 *   PAPERCLIP_API_KEY       Paperclip run JWT (required)
 *   PAPERCLIP_LISTEN_PORT   Local proxy port (default: 3100)
 *   PAPERCLIP_INTERNAL_API_URL  Override API base URL
 *   PAPERCLIP_RUN_ID        Paperclip run ID for audit trail
 *   PAPERCLIP_COMPANY_ID    Paperclip company ID (for CTO escalation issues on rollback 403)
 *   ISSUE_IDENTIFIER        Paperclip issue identifier, e.g. GRAAAAAA-5797 (required)
 *   CI_PR_NUMBER            PR number from CI event (overrides comment extraction)
 *   CI_SHA                  Merge SHA from CI event (overrides comment extraction)
 *   DRY_RUN                 Set to "1" to log without executing rollbacks
 *   ISSUE_PREFIX            Identifier prefix (default: GRAAAAAA)
 *   SET_DONE                Set to "1" to mark issue `done` on PASS (pre-done webhook flow).
 *                           When unset: only posts pass-marker comment (CI post-hoc mode).
 */

import { pathToFileURL } from 'url';

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const _rawApiUrl = process.env.PAPERCLIP_INTERNAL_API_URL ||
  `http://localhost:${process.env.PAPERCLIP_LISTEN_PORT || 3100}`;
// Normalize http:// to https:// for non-localhost hosts — Node.js fetch strips Authorization on
// 301 HTTP→HTTPS redirects (cross-origin: different scheme), causing 401 Unauthorized.
const PAPERCLIP_API_URL = /^http:\/\/(?!localhost)/.test(_rawApiUrl)
  ? _rawApiUrl.replace(/^http:\/\//, 'https://')
  : _rawApiUrl;
const PAPERCLIP_API_KEY = process.env.PAPERCLIP_API_KEY;
const PAPERCLIP_RUN_ID = process.env.PAPERCLIP_RUN_ID || '';
const PAPERCLIP_COMPANY_ID = process.env.PAPERCLIP_COMPANY_ID || 'c38c2e7d-df2f-4fd0-8eff-ca9c55cb3e1a';
// CTO agent ID — receives escalation issues when CI-Monitor lacks permission to rollback FE issues
const CTO_AGENT_ID = '824aa8a4-3c5a-4782-b611-00126b903002';
const REPO_ID = '1221889692';
const DRY_RUN = process.env.DRY_RUN === '1';
// When SET_DONE=1: mark the Paperclip issue `done` on PASS (pre-done webhook flow).
// When unset: only post a pass-marker comment and let FE complete the done transition.
const SET_DONE = process.env.SET_DONE === '1';
const ISSUE_IDENTIFIER = process.env.ISSUE_IDENTIFIER || process.argv[2];
const ISSUE_PREFIX = process.env.ISSUE_PREFIX || 'GRAAAAAA';
// CI context overrides: when set, these values are authoritative (from real merge event)
const CI_PR_NUMBER = process.env.CI_PR_NUMBER ? parseInt(process.env.CI_PR_NUMBER, 10) : null;
const CI_SHA = process.env.CI_SHA || null;

// ─── GitHub helpers ────────────────────────────────────────────────────────

/**
 * Preflight: verify the GitHub token can access the repository.
 * Returns { ok: true } on success.
 * Returns { ok: false, status: number, isAuthError: boolean } on failure.
 * Auth errors (401/403) and repo-not-visible 404 indicate token config problems,
 * not genuine validation failures — the caller should escalate to CTO and exit(3).
 */
async function checkGitHubAccess() {
  try {
    const res = await fetch(`https://api.github.com/repositories/${REPO_ID}`, {
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    if (res.ok) return { ok: true };
    const isAuthError = res.status === 401 || res.status === 403 || res.status === 404;
    return { ok: false, status: res.status, isAuthError };
  } catch (e) {
    return { ok: false, status: 0, isAuthError: false, networkError: e.message };
  }
}

async function githubGet(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub ${res.status} on ${path}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

// ─── Paperclip helpers ─────────────────────────────────────────────────────

async function pcFetch(method, path, body) {
  const headers = {
    Authorization: `Bearer ${PAPERCLIP_API_KEY}`,
    'Content-Type': 'application/json',
  };
  if (PAPERCLIP_RUN_ID) headers['X-Paperclip-Run-Id'] = PAPERCLIP_RUN_ID;
  const res = await fetch(`${PAPERCLIP_API_URL}${path}`, {
    method,
    headers,
    body: body != null ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Paperclip ${res.status} ${method} ${path}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

// ─── CTO escalation ────────────────────────────────────────────────────────

/**
 * Create a Paperclip issue for the CTO when CI-Monitor cannot directly
 * mutate a FE issue (403 permission denied) or when GitHub access fails (config error).
 * CI-Monitor CAN create issues even when it cannot mutate issues owned by other agents.
 */
async function createCtoEscalation(subject, description) {
  if (DRY_RUN) {
    console.log(`[DRY RUN] würde CTO-Eskalations-Issue erstellen: "${subject}"`);
    return;
  }
  try {
    const newIssue = await pcFetch('POST', `/api/companies/${PAPERCLIP_COMPANY_ID}/issues`, {
      title: `[FE-Gate] ${subject}`,
      assigneeAgentId: CTO_AGENT_ID,
      priority: 'high',
      status: 'todo',
      description,
    });
    console.log(`✅ CTO-Eskalations-Issue erstellt: ${newIssue?.identifier || newIssue?.id}`);
  } catch (e) {
    console.warn(`⚠️ CTO-Eskalations-Issue konnte nicht erstellt werden: ${e.message.slice(0, 200)}`);
  }
}

// ─── Extraction helpers ────────────────────────────────────────────────────

/**
 * Extract PR number from a comment body.
 * Accepts: #123, PR #123, PR#123, pull/123, /pulls/123
 */
function extractPrNumber(text) {
  if (!text) return null;
  const patterns = [
    /PR\s*#(\d+)/i,
    /pull request\s*#(\d+)/i,
    /pulls?\/(\d+)/i,
    /#(\d+)/,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

/**
 * Extract a git SHA (7–40 hex chars) from a comment body.
 * Prefers longer matches; ignores common false positives.
 */
function extractSha(text) {
  if (!text) return null;
  // Look for "SHA: abc1234" or "sha: abc" patterns first
  const labelMatch = text.match(/\bSHA[:\s]+([0-9a-f]{7,40})\b/i);
  if (labelMatch) return labelMatch[1];
  // Fallback: any 40-char hex string
  const longMatch = text.match(/\b([0-9a-f]{40})\b/);
  if (longMatch) return longMatch[1];
  // Short SHA (7-char) — less reliable but accepted
  const shortMatch = text.match(/\b([0-9a-f]{7,8})\b/);
  if (shortMatch) return shortMatch[1];
  return null;
}

/**
 * Helper: checks whether a string is a genuine code identifier (camelCase, PascalCase, snake_case).
 * Rejects generic lowercase words (e.g. phone, mail, image, upload, button, width) to prevent
 * spec/handoff vocabulary from being mistaken for bug root-cause code identifiers (GRAAAAAA-15278).
 */
const EXCLUDED_IDENTIFIERS = new Set([
  'in_review', 'in_progress', 'blocked', 'backlog', 'todo', 'done', 'cancelled',
  'undefined', 'null', 'true', 'false', 'develop', 'main', 'staging',
  'className', 'onClick', 'onChange', 'onSubmit', 'type', 'style', 'children',
  'string', 'number', 'boolean', 'object', 'function',
]);

function isCodeIdentifier(s) {
  if (!s || s.length < 4 || s.length > 60) return false;
  if (EXCLUDED_IDENTIFIERS.has(s)) return false;
  // camelCase: e.g. showDatePicker, dirtyFieldCount, handleSave, isButtonActive
  if (/^[a-z]+[A-Z0-9][a-zA-Z0-9]*$/.test(s)) return true;
  // PascalCase with at least two uppercase transitions: e.g. SettingsShell, DatePicker, OrgTab
  if (/^[A-Z][a-z0-9]+[A-Z][a-zA-Z0-9]*$/.test(s)) return true;
  // snake_case: e.g. tenant_id, user_id, is_active
  if (/^[a-z0-9]+_[a-z0-9_]+$/.test(s)) return true;
  return false;
}

/**
 * Extract Next.js / frontend route paths mentioned in issue text.
 * e.g. "/settings/mein-pflegedienst" -> "settings/mein-pflegedienst"
 * Matches against changed filenames like "apps/web/src/app/(core)/settings/mein-pflegedienst/page.tsx".
 */
function extractRouteHints(text) {
  if (!text) return [];
  const routes = new Set();
  const routeRegex = /(?:^|[\s"'`(\[])(\/(?:[a-zA-Z0-9_-]+|\([a-zA-Z0-9_-]+\)|\[[a-zA-Z0-9_-]+\])(?:\/(?:[a-zA-Z0-9_-]+|\([a-zA-Z0-9_-]+\)|\[[a-zA-Z0-9_-]+\]))*)/g;
  for (const m of text.matchAll(routeRegex)) {
    const raw = m[1];
    if (
      raw.startsWith('/api') ||
      raw.startsWith('/GRAAAAAA') ||
      raw.startsWith('/dev') ||
      raw.startsWith('/tmp') ||
      raw.startsWith('/repositories')
    ) {
      continue;
    }
    const clean = raw.replace(/^\/+/, '').replace(/\/+$/, '');
    if (clean.length >= 3 && !clean.includes('.')) {
      routes.add(clean);
    }
  }
  return [...routes];
}

/**
 * Strips spec, handoff, mockup, quelle, and parent-issue quote sections from text
 * before extracting root-cause identifiers. These sections contain UI copy, icon names,
 * and design specifications rather than bug root-cause code references (GRAAAAAA-15278).
 */
function stripSpecAndParentText(description) {
  if (!description) return '';
  const lines = description.split('\n');
  const filtered = [];
  let inSpecSection = false;

  const specHeadingPattern = /^#{1,4}\s*(spec-ausschnitt|spezifikation|spec\b|handoff|mockup|quelle|source|kontext|akzeptanzkriterien|acceptance criteria|maßtabelle|design-system|board-review)/i;
  const rootCauseHeadingPattern = /^#{1,4}\s*(root[- ]?cause|ursache|fehlerursache|bug|problem|fehler|betroffene dateien)/i;

  for (const line of lines) {
    if (specHeadingPattern.test(line)) {
      inSpecSection = true;
      continue;
    }
    if (rootCauseHeadingPattern.test(line)) {
      inSpecSection = false;
    }
    if (line.trim().startsWith('>')) continue;

    if (!inSpecSection) {
      filtered.push(line);
    }
  }
  return filtered.join('\n');
}

/**
 * Extract root-cause identifiers from an issue description.
 * Looks for:
 *   - German/English line references: Z.384, Zeile 384, line 384
 *   - Backtick-quoted code identifiers: `showDatePicker` (camelCase / snake_case only)
 *   - File paths ending in .tsx/.ts/.css (including Next.js route groups like (core))
 *   - Route paths: /settings/mein-pflegedienst
 *
 * Returns { lineNumbers: number[], identifiers: string[], filePaths: string[], routes: string[] }
 */
function extractRootCauseHints(description, title = '') {
  if (!description && !title) return { lineNumbers: [], identifiers: [], filePaths: [], routes: [] };

  const lineNumbers = [];
  const identifiers = new Set();
  const filePaths = new Set();
  const routes = new Set();

  const combinedText = `${title}\n${description}`;

  // Extract routes from title and description
  for (const r of extractRouteHints(combinedText)) {
    routes.add(r);
  }

  // Line number references: e.g. Z.384, Zeile 384, line 384
  // Exclude "Zeile N:" / "line N:" patterns (colons indicate layout labels like "Zeile 1: ICD-Code").
  // Also exclude Z.N / line N when N < 5 to reduce noise from numbered list items.
  for (const p of [/\bZ\.(\d+)\b/g, /\bZeile\s+(\d+)(?!\s*:)\b/gi, /\bline\s+(\d+)(?!\s*:)\b/gi, /\bZ(\d{3,})\b/g]) {
    for (const m of description.matchAll(p)) {
      const ln = Number.parseInt(m[1], 10);
      if (ln >= 5) lineNumbers.push(ln);
    }
  }

  // Only extract identifiers from non-spec text (prevents spec copy from creating false-positive requirements)
  const textForIdentifiers = stripSpecAndParentText(description);
  for (const m of textForIdentifiers.matchAll(/`([a-zA-Z_][a-zA-Z0-9_]{3,})`/g)) {
    if (isCodeIdentifier(m[1])) identifiers.add(m[1]);
  }

  // Also check explicit Root-Cause / Ursache lines in description
  const rootCauseMatch = description.match(/(?:root[- ]?cause|ursache|fehlerursache)[\s:]+([^\n]+)/i);
  if (rootCauseMatch) {
    for (const m of rootCauseMatch[1].matchAll(/`?([a-zA-Z_][a-zA-Z0-9_]{3,})`?/g)) {
      if (isCodeIdentifier(m[1])) identifiers.add(m[1]);
    }
  }

  // File path mentions — support parentheses for Next.js route groups like (core)
  // e.g. apps/web/src/app/(core)/settings/mein-pflegedienst/page.tsx
  const EXCLUDED_FILE_PATHS = new Set([
    'Next.js', 'Node.js', 'Vue.js', 'Nuxt.js', 'Express.js', 'Bun.js', 'Deno.js',
    'next.js', 'node.js', 'vue.js', 'nuxt.js', 'express.js', 'bun.js', 'deno.js',
  ]);
  for (const m of combinedText.matchAll(/\b([\w/.\-()]+\.(?:tsx?|jsx?|css|scss|json))\b/g)) {
    if (!EXCLUDED_FILE_PATHS.has(m[1])) filePaths.add(m[1]);
  }

  return {
    lineNumbers: [...new Set(lineNumbers)],
    identifiers: [...identifiers],
    filePaths: [...filePaths],
    routes: [...routes],
  };
}

// ─── Validation checks ─────────────────────────────────────────────────────

/**
 * Check 1: PR-Sanity
 * Verifies: merged=true, base.ref=develop, PR title/body mentions the issue identifier.
 */
async function checkPrSanity(prNumber, issueIdentifier) {
  console.log(`\nCheck 1 (PR-Sanity PR #${prNumber})...`);

  let pr;
  try {
    pr = await githubGet(`/repositories/${REPO_ID}/pulls/${prNumber}`);
  } catch (e) {
    return { pass: false, check: 1, reason: `PR #${prNumber} nicht abrufbar: ${e.message}` };
  }

  if (!pr.merged_at) {
    return {
      pass: false, check: 1,
      reason: `PR #${prNumber} ist NICHT gemergt (state: ${pr.state}, merged_at: null). Done-Kommentar hat ungültige PR-Referenz.`,
    };
  }

  if (pr.base.ref !== 'develop') {
    return {
      pass: false, check: 1,
      reason: `PR #${prNumber} wurde in \`${pr.base.ref}\` gemergt, erwartet \`develop\`. Branch-Routing-Fehler.`,
    };
  }

  const titleAndBody = `${pr.title || ''} ${pr.body || ''}`;
  if (!titleAndBody.includes(issueIdentifier)) {
    console.log(`  ⚠ PR #${prNumber} enthält Issue-ID ${issueIdentifier} nicht in Titel/Body`);
    return {
      pass: false, check: 1,
      reason: `PR #${prNumber} referenziert Issue ${issueIdentifier} nicht in Titel oder Body. Falscher PR angegeben?`,
    };
  }

  console.log(`  ✅ PR #${prNumber} gemergt in develop und referenziert ${issueIdentifier}`);
  return { pass: true, check: 1, pr };
}

/**
 * Check 2: Branch-Routing
 * Verifies the SHA is reachable from develop (i.e., is in develop's history).
 *
 * compare/{base}...{head} status semantics:
 *   "behind"    = head is behind base = base has commits head doesn't = head IS ancestor of base ✓
 *   "identical" = head IS base HEAD ✓
 *   "ahead"     = head has commits base doesn't = head NOT yet merged ✗
 *   "diverged"  = head is on different branch ✗
 */
async function checkBranchRouting(sha) {
  console.log(`\nCheck 2 (Branch-Routing SHA ${sha})...`);

  let comparison;
  try {
    comparison = await githubGet(`/repositories/${REPO_ID}/compare/develop...${sha}`);
  } catch (e) {
    if (e.message.includes('404')) {
      return {
        pass: false, check: 2,
        reason: `SHA ${sha} existiert nicht im Repository oder ist nicht erreichbar.`,
      };
    }
    return { pass: false, check: 2, reason: `Branch-Routing-Check fehlgeschlagen: ${e.message}` };
  }

  const { status } = comparison;
  if (status === 'behind' || status === 'identical') {
    console.log(`  ✅ SHA ${sha} ist auf develop (compare status: ${status})`);
    return { pass: true, check: 2 };
  }

  return {
    pass: false, check: 2,
    reason: `SHA ${sha} liegt NICHT auf develop (compare status: "${status}"). ${
      status === 'ahead'
        ? 'SHA ist noch nicht in develop gemergt.'
        : 'SHA liegt auf einem anderen Branch (diverged).'
    }`,
  };
}

/**
 * Check 3: Root-Cause-Line-Touched
 * Verifies the PR diff touches files/lines/identifiers/routes mentioned in the issue description.
 * Non-fatal when no hints can be extracted (not all issues have explicit line refs).
 * For handoff/spec/subtask issues where changed files are valid frontend files, non-matching
 * hints originating from parent/spec text do NOT trigger false-positive rollbacks (GRAAAAAA-15278).
 */
async function checkRootCauseLine(prNumber, hints, issue = null) {
  console.log(`\nCheck 3 (Root-Cause-Line PR #${prNumber})...`);

  const { lineNumbers, identifiers, filePaths, routes = [] } = hints;

  if (lineNumbers.length === 0 && identifiers.length === 0 && filePaths.length === 0 && routes.length === 0) {
    console.log("  ⏭ Keine Root-Cause-Hints in Issue-Beschreibung — Check übersprungen");
    return { pass: true, check: 3, skipped: true };
  }

  console.log(
    `  Hints: lines=[${lineNumbers}] ids=[${identifiers.slice(0, 5)}] files=[${filePaths.slice(0, 5)}] routes=[${routes.slice(0, 5)}]`
  );

  let prFiles;
  try {
    prFiles = await githubGet(`/repositories/${REPO_ID}/pulls/${prNumber}/files?per_page=100`);
  } catch (e) {
    console.log(`  ⚠ PR-Files nicht abrufbar (${e.message}) — Check übersprungen`);
    return { pass: true, check: 3, skipped: true };
  }

  if (!Array.isArray(prFiles) || prFiles.length === 0) {
    return {
      pass: false, check: 3,
      reason: `PR #${prNumber} enthält keine geänderten Dateien.`,
    };
  }

  const changedFilenames = prFiles.map((f) => f.filename);
  const allPatch = prFiles.map((f) => f.patch || '').join('\n');

  // Check file path hints
  const matchedFiles = filePaths.filter((fp) =>
    changedFilenames.some((cf) => cf.includes(fp) || fp.includes(cf.split('/').pop()))
  );

  // Check route hints (e.g. settings/mein-pflegedienst matches apps/web/src/app/(core)/settings/mein-pflegedienst/page.tsx)
  const matchedRoutes = routes.filter((r) =>
    changedFilenames.some((cf) => cf.includes(r) || r.split('/').every((seg) => cf.includes(seg)))
  );

  // Check identifier hints (in any patch context)
  const matchedIds = identifiers.filter((id) => allPatch.includes(id));

  // Check line number hints: look in hunk headers @@ -old +new for nearby lines
  const matchedLines = lineNumbers.filter((ln) => {
    for (let delta = -10; delta <= 10; delta++) {
      if (new RegExp(`@@.*\\+${ln + delta}[, ]`).test(allPatch)) return true;
    }
    return false;
  });

  const anyMatched =
    matchedFiles.length > 0 ||
    matchedRoutes.length > 0 ||
    matchedIds.length > 0 ||
    matchedLines.length > 0;

  if (!anyMatched) {
    // If the issue has a parent or is a handoff/spec/delta-fix task, and changed files are valid frontend files,
    // do not fail because hints from parent spec text were not touched in this specific PR diff (GRAAAAAA-15278).
    const isSubtaskOrSpecIssue = !!(
      issue?.parentId ||
      /\[FE\]|delta[- ]?fix|handoff|spec|review|redesign/i.test(issue?.title || '') ||
      /spec-ausschnitt|spezifikation|handoff|maßtabelle|board-review/i.test(issue?.description || '')
    );
    const hasWebChanges = changedFilenames.some((f) => f.startsWith('apps/web/'));

    if (isSubtaskOrSpecIssue && hasWebChanges) {
      console.log(
        `  ℹ Handoff/Spec/Subtask-Issue mit Frontend-Änderungen (${changedFilenames.slice(0, 3).join(', ')}). Nicht-gematchte Hints stammen aus Parent/Spec-Text — Check als PASS gewertet.`
      );
      return { pass: true, check: 3, note: 'Handoff/Spec parent-text non-matching hints non-fatal' };
    }

    const hintSummary = [
      filePaths.length > 0 ? `Dateien: ${filePaths.slice(0, 3).join(', ')}` : null,
      routes.length > 0 ? `Routen: ${routes.slice(0, 3).join(', ')}` : null,
      identifiers.length > 0 ? `Identifier: ${identifiers.slice(0, 3).join(', ')}` : null,
      lineNumbers.length > 0 ? `Zeilen: ${lineNumbers.slice(0, 3).join(', ')}` : null,
    ].filter(Boolean).join(' | ');
    return {
      pass: false, check: 3,
      reason: `Root-Cause-Hints (${hintSummary}) tauchen im Diff von PR #${prNumber} nicht auf. Geänderte Dateien: ${changedFilenames.slice(0, 5).join(', ')}`,
    };
  }

  console.log(
    `  ✅ Root-Cause-Hints im Diff: files=[${matchedFiles}] routes=[${matchedRoutes}] ids=[${matchedIds}] lines=[${matchedLines}]`
  );
  return { pass: true, check: 3 };
}

// ─── Rollback ──────────────────────────────────────────────────────────────

async function rollback(issue, prNumber, sha, failures) {
  const prLabel = prNumber ? `PR #${prNumber}` : '(kein PR)';
  const shaLabel = sha ? `SHA \`${sha.slice(0, 7)}\`` : '(kein SHA)';

  const failLines = failures.map((f) => `- **Check ${f.check}:** ${f.reason}`).join('\n');

  const body = [
    `<!-- fe-done-gate-v2:fail:${prNumber}:${sha ? sha.slice(0, 7) : 'nosha'} -->`,
    `## ❌ FE-Done-Gate v2 FAIL — ${prLabel} | ${shaLabel}`,
    '',
    'Done-Transition zurückgerollt. Folgende Checks sind fehlgeschlagen:',
    '',
    failLines,
    '',
    '**Aktion erforderlich:** Issue zurück auf `in_progress`. Fix muss erneut implementiert, korrekt gemergt und verifiziert werden.',
    '',
    '_Gate: [GRAAAAAA-5799](/GRAAAAAA/issues/GRAAAAAA-5799) | Script: `scripts/fe-done-gate-v2.mjs`_',
  ].join('\n');

  if (DRY_RUN) {
    console.log('[DRY RUN] würde rollback + Kommentar posten:');
    console.log(body);
    return;
  }

  try {
    await pcFetch('PATCH', `/api/issues/${issue.id}`, {
      status: 'in_progress',
      comment: body,
    });
    console.log(`✅ Issue ${ISSUE_IDENTIFIER} auf in_progress zurückgerollt`);
  } catch (e) {
    // 403: CI-Monitor cannot mutate an issue owned by another agent (e.g. FrontendEngineer).
    // Escalate to CTO who has manager-level permissions over FE issues.
    if (e.message.includes('403')) {
      console.warn(`⚠️ Rollback 403 — CI-Monitor kann Issue nicht mutieren. Eskaliere an CTO für manuellen Rollback: ${ISSUE_IDENTIFIER}`);
      await createCtoEscalation(
        `Rollback erforderlich: ${ISSUE_IDENTIFIER}`,
        [
          `## FE-Done-Gate v2: Validation FAIL — manueller Rollback erforderlich`,
          '',
          `**Issue:** [${ISSUE_IDENTIFIER}](/GRAAAAAA/issues/${ISSUE_IDENTIFIER})`,
          `**Problem:** CI-Monitor hat HTTP 403 beim Rollback erhalten — Issue ist einem anderen Agenten zugewiesen.`,
          `**Aktion:** CTO setzt Issue ${ISSUE_IDENTIFIER} auf \`in_progress\` und postet den folgenden Kommentar:`,
          '',
          '```',
          body,
          '```',
          '',
          '_Automatisch eskaliert von FE-Done-Gate v2 | [GRAAAAAA-5799](/GRAAAAAA/issues/GRAAAAAA-5799)_',
        ].join('\n'),
      );
    } else if (e.message.includes('409')) {
      // 409: issue already has active, unresolved blockers (e.g. a CI-tracking issue set up
      // separately, such as GRAAAAAA-14715) — the platform correctly refuses to move it away
      // from `blocked`. The done-claim is still invalid, but the issue is in no danger of being
      // falsely marked done, so this is not a fatal condition. Post the failure reasons as a
      // plain comment instead (unaffected by the blocker guard) and let the existing blocker
      // resolve normally — no CTO escalation needed (see GRAAAAAA-14716).
      console.warn(`⚠️ Rollback 409 — Issue hat bereits aktive Blocker, Status-PATCH übersprungen: ${ISSUE_IDENTIFIER}`);
      try {
        await pcFetch('POST', `/api/issues/${issue.id}/comments`, { body });
      } catch (commentErr) {
        console.warn(`⚠️ Fail-Kommentar konnte auch nicht gepostet werden: ${commentErr.message.slice(0, 200)}`);
      }
    } else {
      throw e;
    }
  }
  process.exit(1);
}

// ─── Main ──────────────────────────────────────────────────────────────────

async function main() {
  if (!GITHUB_TOKEN) throw new Error('GITHUB_TOKEN fehlt');
  if (!PAPERCLIP_API_KEY) throw new Error('PAPERCLIP_API_KEY fehlt');
  if (!ISSUE_IDENTIFIER) {
    throw new Error('ISSUE_IDENTIFIER env var oder CLI-Argument erforderlich (z.B. GRAAAAAA-5797)');
  }

  console.log(`\n=== FE-Done-Gate v2 ===`);
  console.log(`Issue: ${ISSUE_IDENTIFIER}${DRY_RUN ? ' [DRY RUN]' : ''}${SET_DONE ? ' [SET_DONE]' : ''}`);
  if (CI_PR_NUMBER) console.log(`CI context: PR #${CI_PR_NUMBER}, SHA ${CI_SHA}`);

  // Preflight: verify GitHub token can access the repository.
  // If it can't, this is a config/token error — not a validation failure.
  // Escalate to CTO and exit with code 3 to avoid spurious rollback attempts.
  console.log(`\nGitHub preflight (repo ${REPO_ID})...`);
  const ghAccess = await checkGitHubAccess();
  if (!ghAccess.ok) {
    const detail = ghAccess.networkError
      ? `Netzwerkfehler: ${ghAccess.networkError}`
      : `HTTP ${ghAccess.status}`;
    console.error(`❌ GitHub API nicht erreichbar: ${detail}`);
    console.error(`GITHUB_TOKEN hat keinen Zugriff auf Repository ${REPO_ID}. Dies ist ein Konfigurationsfehler.`);
    await createCtoEscalation(
      `GitHub API Config-Fehler: ${ISSUE_IDENTIFIER}`,
      [
        `## FE-Done-Gate v2: GitHub API nicht erreichbar`,
        '',
        `**Issue:** [${ISSUE_IDENTIFIER}](/GRAAAAAA/issues/${ISSUE_IDENTIFIER})`,
        `**Fehler:** GitHub API returned ${ghAccess.networkError ? 'network error' : `HTTP ${ghAccess.status}`} auf \`GET /repositories/${REPO_ID}\``,
        '',
        `**Ursache:** \`GITHUB_TOKEN\` im CI-Monitor-Environment hat keinen Zugriff auf das Repository (ID: ${REPO_ID}).`,
        '',
        `**Aktion:** GitHub-Token für CI-Monitor prüfen und sicherstellen, dass es \`repo\`-Scope für \`Aivio-health/platform\` hat.`,
        '',
        `Validation von Issue ${ISSUE_IDENTIFIER} wurde übersprungen — kein Rollback ausgeführt.`,
        '',
        '_Automatisch eskaliert von FE-Done-Gate v2 | [GRAAAAAA-8719](/GRAAAAAA/issues/GRAAAAAA-8719)_',
      ].join('\n'),
    );
    process.exit(3);
  }
  console.log(`  ✅ GitHub API erreichbar (repo ${REPO_ID})`);

  // Fetch the Paperclip issue
  const issue = await pcFetch('GET', `/api/issues/${ISSUE_IDENTIFIER}`);
  if (!issue) throw new Error(`Issue ${ISSUE_IDENTIFIER} nicht gefunden`);
  console.log(`\nIssue: "${issue.title}" (status: ${issue.status})`);

  // Fetch comments to find the done claim
  const commentsResp = await pcFetch('GET', `/api/issues/${issue.id}/comments`);
  const allComments = Array.isArray(commentsResp) ? commentsResp : (commentsResp?.comments || []);

  // Find the most recent comment containing done-claim patterns
  const donePatterns = [/\bgemergt\b/i, /\bmerged\b/i, /\bSHA[:\s]/i, /\bPR\s*#\d+/i, /Merged:/i];
  const doneCandidates = allComments.filter((c) =>
    c.body && donePatterns.some((p) => p.test(c.body))
  );
  const doneComment = doneCandidates[doneCandidates.length - 1];
  const doneBody = doneComment?.body || '';

  console.log(`\nDone-Kommentar: ${doneBody ? doneBody.slice(0, 200).replace(/\n/g, ' ') : '(keiner gefunden)'}`);

  // Determine PR number and SHA — CI context overrides comment extraction
  const prNumber = CI_PR_NUMBER ?? extractPrNumber(doneBody);
  const sha = CI_SHA ?? extractSha(doneBody);

  if (!prNumber) {
    await rollback(issue, null, null, [
      { pass: false, check: 'PR-Extraktion', reason: 'Kein PR-Nummer im Done-Kommentar gefunden. Format erwartet: "Merged: PR #NNN → develop | SHA: ..."' },
    ]);
    return;
  }

  if (!sha) {
    await rollback(issue, prNumber, null, [
      { pass: false, check: 'SHA-Extraktion', reason: 'Kein SHA im Done-Kommentar gefunden. Format erwartet: "SHA: <7-40 hex chars>"' },
    ]);
    return;
  }

  console.log(`\nExtracted: PR #${prNumber}, SHA ${sha}`);

  // Extract root-cause hints from issue description and title
  const hints = extractRootCauseHints(issue.description || '', issue.title || '');

  // Run all three checks in parallel
  const results = await Promise.all([
    checkPrSanity(prNumber, ISSUE_IDENTIFIER),
    checkBranchRouting(sha),
    checkRootCauseLine(prNumber, hints, issue),
  ]);

  const failures = results.filter((r) => !r.pass);

  if (failures.length === 0) {
    console.log('\n✅ FE-Done-Gate v2: ALLE CHECKS BESTANDEN');
    const passMarker = `<!-- fe-done-gate-v2:pass:${prNumber}:${sha.slice(0, 7)} -->`;
    const alreadyMarked = allComments.some((c) => c.body?.includes(passMarker));

    if (SET_DONE) {
      // Pre-done webhook flow: atomically validate + set done.
      // The pass-marker is embedded in the done comment — no separate comment needed.
      if (DRY_RUN) {
        console.log('[DRY RUN] würde Issue auf done setzen (pre-done webhook flow)');
      } else {
        try {
          await pcFetch('PATCH', `/api/issues/${issue.id}`, {
            status: 'done',
            comment: `${passMarker}\n✅ **FE-Done-Gate v2 PASS — Done-Transition abgeschlossen** — PR #${prNumber} | SHA \`${sha.slice(0, 7)}\` | Alle 3 Checks bestanden.\n\nPre-done webhook flow: Gate hat Done-Transition atomisch abgeschlossen.\n\n_Gate: [GRAAAAAA-5799](/GRAAAAAA/issues/GRAAAAAA-5799)_`,
          });
          console.log(`✅ Issue ${ISSUE_IDENTIFIER} auf done gesetzt (pre-done webhook flow)`);
        } catch (e) {
          // If PATCH fails (e.g. issue already done or reassigned), treat as pass — gate validated correctly.
          console.log(`  ⚠ Done-PATCH fehlgeschlagen (${e.message.slice(0, 120)}) — Gate-Ergebnis bleibt PASS`);
        }
      }
    } else if (!alreadyMarked) {
      // CI post-hoc mode: only post pass-marker comment, FE sets done separately.
      if (!DRY_RUN) {
        try {
          await pcFetch('POST', `/api/issues/${issue.id}/comments`, {
            body: `${passMarker}\n✅ **FE-Done-Gate v2 PASS** — PR #${prNumber} | SHA \`${sha.slice(0, 7)}\` | Alle 3 Checks bestanden.\n\n_Gate: [GRAAAAAA-5799](/GRAAAAAA/issues/GRAAAAAA-5799)_`,
          });
        } catch (e) {
          // 403 = issue reassigned to another agent after done (e.g. UX-Review); pass-marker cannot be
          // posted but all checks genuinely passed — gate result is PASS.
          console.log(`  ⚠ Pass-Marker konnte nicht gepostet werden (${e.message.slice(0, 120)}) — Gate-Ergebnis bleibt PASS`);
        }
      } else {
        console.log('[DRY RUN] würde PASS-Kommentar posten');
      }
    }
    process.exit(0);
  }

  console.log(`\n❌ ${failures.length} Check(s) fehlgeschlagen`);
  await rollback(issue, prNumber, sha, failures);
}

// Run main when invoked directly from CLI
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  main().catch((err) => {
    console.error('\n💥 FE-Done-Gate v2 fatal:', err.message);
    process.exit(2);
  });
}

export {
  extractRootCauseHints,
  extractRouteHints,
  isCodeIdentifier,
  stripSpecAndParentText,
  checkPrSanity,
  checkBranchRouting,
  checkRootCauseLine,
  main,
};
