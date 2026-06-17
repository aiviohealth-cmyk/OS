#!/usr/bin/env node
/**
 * fe-predone-webhook.mjs
 *
 * Pre-done validation webhook for FE-Fix issues.
 * FE calls this script BEFORE setting an issue to `done` to trigger
 * the FE-Done-Gate v2 routine which validates PR, branch, and diff
 * claims against GitHub API. Rolls back to in_progress on failure.
 *
 * Two delivery paths (tried in order):
 *   1. Direct webhook: fire the Paperclip routine trigger endpoint
 *      (requires PAPERCLIP_FE_DONE_GATE_SECRET env var)
 *   2. GitHub workflow_dispatch: trigger validate-fe-done-gate.yml
 *      (requires GITHUB_TOKEN env var)
 *
 * Usage:
 *   ISSUE_IDENTIFIER=GRAAAAAA-5797 PR_NUMBER=123 SHA=abc1234 \
 *     node scripts/fe-predone-webhook.mjs
 *
 * Env vars (all required):
 *   ISSUE_IDENTIFIER   Paperclip issue identifier, e.g. GRAAAAAA-5797
 *   PR_NUMBER          PR number that was merged
 *   SHA                Merge commit SHA (7-40 chars)
 *   BRANCH             Branch name (optional, default: ISSUE_IDENTIFIER/...)
 *
 *   PAPERCLIP_FE_DONE_GATE_SECRET  Webhook bearer secret (path 1)
 *   GITHUB_TOKEN                   GitHub token (path 2 fallback)
 *
 * Reference: GRAAAAAA-5942, GRAAAAAA-5799
 */

const ISSUE_IDENTIFIER = process.env.ISSUE_IDENTIFIER || process.argv[2];
const PR_NUMBER = process.env.PR_NUMBER ? parseInt(process.env.PR_NUMBER, 10) : null;
const SHA = process.env.SHA || process.env.CI_SHA || null;
const BRANCH = process.env.BRANCH || (ISSUE_IDENTIFIER ? `${ISSUE_IDENTIFIER}/fix` : '');
const PAPERCLIP_FE_DONE_GATE_SECRET = process.env.PAPERCLIP_FE_DONE_GATE_SECRET || '';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const PAPERCLIP_API_URL = 'https://paperclip-sqfb.srv1601158.hstgr.cloud';
const ROUTINE_TRIGGER_PUBLIC_ID = '6bf11df3f99acaeed34f4d97';
const GITHUB_REPO = 'aiviohealth-cmyk/platform';
const WORKFLOW_FILE = 'validate-fe-done-gate.yml';

async function fireDirectWebhook(payload) {
  console.log('→ Path 1: Direct Paperclip webhook...');
  const res = await fetch(
    `${PAPERCLIP_API_URL}/api/routine-triggers/public/${ROUTINE_TRIGGER_PUBLIC_ID}/fire`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${PAPERCLIP_FE_DONE_GATE_SECRET}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Webhook HTTP ${res.status}: ${body.slice(0, 200)}`);
  }
  const result = await res.json().catch(() => ({}));
  console.log('✅ Direct webhook fired:', JSON.stringify(result).slice(0, 100));
  return true;
}

async function fireViaWorkflowDispatch(payload) {
  console.log('→ Path 2: GitHub workflow_dispatch...');
  const res = await fetch(
    `https://api.github.com/repos/${GITHUB_REPO}/actions/workflows/${WORKFLOW_FILE}/dispatches`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ref: 'develop',
        inputs: {
          issue_identifier: payload.issueIdentifier,
          pr_number: String(payload.prNumber),
          sha: payload.sha,
          branch: payload.branch || '',
          source: payload.source || 'workflow_dispatch',
        },
      }),
    }
  );
  if (res.status === 204 || res.ok) {
    console.log('✅ workflow_dispatch triggered for', WORKFLOW_FILE);
    return true;
  }
  const body = await res.text().catch(() => '');
  throw new Error(`workflow_dispatch HTTP ${res.status}: ${body.slice(0, 200)}`);
}

async function main() {
  if (!ISSUE_IDENTIFIER) {
    console.error('❌ ISSUE_IDENTIFIER is required (e.g. GRAAAAAA-5797)');
    process.exit(1);
  }
  if (!PR_NUMBER) {
    console.error('❌ PR_NUMBER is required');
    process.exit(1);
  }
  if (!SHA) {
    console.error('❌ SHA is required (merge commit SHA)');
    process.exit(1);
  }

  const payload = {
    issueIdentifier: ISSUE_IDENTIFIER,
    prNumber: PR_NUMBER,
    sha: SHA,
    branch: BRANCH,
    source: 'fe_agent_predone',
  };

  console.log(`\n=== FE Pre-Done Webhook ===`);
  console.log(`Issue: ${ISSUE_IDENTIFIER} | PR: #${PR_NUMBER} | SHA: ${SHA.slice(0, 7)}`);

  let fired = false;
  const errors = [];

  // Path 1: direct webhook (fastest, no round-trip through GitHub)
  if (PAPERCLIP_FE_DONE_GATE_SECRET) {
    try {
      fired = await fireDirectWebhook(payload);
    } catch (e) {
      errors.push(`Path 1 failed: ${e.message}`);
      console.warn(`⚠️  ${errors[errors.length - 1]}`);
    }
  } else {
    console.log('⏭  PAPERCLIP_FE_DONE_GATE_SECRET not set — skipping path 1');
  }

  // Path 2: workflow_dispatch fallback
  if (!fired && GITHUB_TOKEN) {
    try {
      fired = await fireViaWorkflowDispatch(payload);
    } catch (e) {
      errors.push(`Path 2 failed: ${e.message}`);
      console.warn(`⚠️  ${errors[errors.length - 1]}`);
    }
  } else if (!fired) {
    console.log('⏭  GITHUB_TOKEN not set — skipping path 2');
  }

  if (!fired) {
    console.error('\n❌ Pre-done webhook could not be fired via any path.');
    console.error('   Errors:', errors.join(' | '));
    console.error(
      '   The CI webhook (fe-done-gate.yml) will still validate on PR merge.'
    );
    process.exit(2);
  }

  console.log('\n✅ Pre-done validation webhook fired.');
  console.log(
    '   CTO routine will validate PR-Sanity, Branch-Routing, Root-Cause-Line'
  );
  console.log('   and roll back to in_progress if any check fails.');
  process.exit(0);
}

main().catch((err) => {
  console.error('\n💥 Fatal:', err.message);
  process.exit(2);
});
