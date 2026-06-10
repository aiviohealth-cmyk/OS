#!/usr/bin/env node
/**
 * check-fe-scope.mjs
 *
 * Soft-warns when a FE branch (GRAAAAAA-NNN/...) modifies files in BE-only paths.
 * Runs in CI on pull_request events. Never fails CI — posts a PR comment instead.
 *
 * WHY: FE agents occasionally modify apps/api/ or packages/db/ unintentionally,
 * causing out-of-scope changes that require extra review cycles (GRAAAAAA-5666).
 */

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const PR_NUMBER = process.env.PR_NUMBER;
const HEAD_BRANCH = process.env.HEAD_BRANCH || '';
const REPO_ID = '1221889692'; // aiviohealth-cmyk/platform

const FE_BRANCH_PATTERN = /^GRAAAAAA-\d+\//;

// Paths that are exclusively BE territory — FE branches should not touch these
const BE_ONLY_PATH_PREFIXES = [
  'apps/api/',
  'packages/db/',
  'migrations/',
];

async function githubGet(path) {
  const resp = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
    },
  });
  if (!resp.ok) {
    throw new Error(`GitHub API ${path} → ${resp.status}`);
  }
  return resp.json();
}

async function postPRComment(body) {
  const resp = await fetch(
    `https://api.github.com/repositories/${REPO_ID}/issues/${PR_NUMBER}/comments`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ body }),
    }
  );
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`Failed to post PR comment: ${resp.status} — ${text}`);
  }
  return resp.json();
}

async function getPRFiles() {
  const files = await githubGet(
    `/repositories/${REPO_ID}/pulls/${PR_NUMBER}/files?per_page=100`
  );
  return Array.isArray(files) ? files.map((f) => f.filename) : [];
}

function isBEOnlyPath(filename) {
  return BE_ONLY_PATH_PREFIXES.some((prefix) => filename.startsWith(prefix));
}

async function main() {
  if (!PR_NUMBER) {
    console.log('No PR_NUMBER set — skipping scope check');
    return;
  }

  if (!FE_BRANCH_PATTERN.test(HEAD_BRANCH)) {
    console.log(
      `Branch "${HEAD_BRANCH}" is not a GRAAAAAA-N/ FE branch — skipping`
    );
    return;
  }

  console.log(`PR scope check for branch: ${HEAD_BRANCH} (PR #${PR_NUMBER})`);

  let changedFiles;
  try {
    changedFiles = await getPRFiles();
  } catch (err) {
    console.error('Could not fetch PR files (non-blocking):', err.message);
    return;
  }

  if (changedFiles.length === 0) {
    console.log('No changed files detected — nothing to check');
    return;
  }

  const violations = changedFiles.filter(isBEOnlyPath);

  if (violations.length === 0) {
    console.log(
      `✅ No BE-path violations. ${changedFiles.length} file(s) changed, all in expected locations.`
    );
    return;
  }

  console.warn(
    `⚠️  ${violations.length} BE-path violation(s) in FE branch ${HEAD_BRANCH}:`
  );
  violations.forEach((f) => console.warn(`  - ${f}`));

  const comment = [
    '## ⚠️ PR Scope Warning — Automated Check',
    '',
    `This PR is from a FE branch (\`${HEAD_BRANCH}\`) but modifies **${violations.length}** file(s) in BE-only paths:`,
    '',
    violations.map((f) => `- \`${f}\``).join('\n'),
    '',
    '**FE branches should only modify:** `apps/web/`, `packages/shared/`, `packages/ui/`',
    '',
    '**Action required before merge:**',
    '1. Verify these changes are intentional and in-scope for this issue',
    '2. If unintentional: cherry-pick only the relevant frontend commits into a clean branch',
    '3. If legitimately cross-team: add a comment here explaining why BE files are needed',
    '',
    '_This is a soft warning — CI will not fail. CTO reviews scope violations during PR gating._',
    '_Reference: [GRAAAAAA-5666](/GRAAAAAA/issues/GRAAAAAA-5666)_',
  ].join('\n');

  try {
    await postPRComment(comment);
    console.log('⚠️  Scope warning comment posted on PR');
  } catch (err) {
    console.error('Could not post scope warning comment (non-blocking):', err.message);
  }

  // Exit 0 — soft warn only, never fail CI
  process.exit(0);
}

main().catch((err) => {
  console.error('Scope check error (non-blocking):', err.message);
  process.exit(0);
});
