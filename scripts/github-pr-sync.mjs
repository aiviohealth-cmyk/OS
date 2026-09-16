#!/usr/bin/env node
/**
 * github-pr-sync.mjs
 *
 * Polls aiviohealth-cmyk/platform for PRs matching GRAAAAAA-{N}/... branch patterns
 * and syncs state to Paperclip issues:
 *   - PR opened → post PR link comment on the matching issue
 *   - PR merged to main → mark issue done
 *   - PR merged to develop → post staging deploy note
 *
 * Env vars:
 *   GITHUB_TOKEN         GitHub personal access token (required)
 *   PAPERCLIP_API_KEY    Paperclip API key (required)
 *   PAPERCLIP_API_URL    Paperclip API base URL (default: http://localhost:3100)
 *   GITHUB_REPO          owner/repo to poll (default: aiviohealth-cmyk/platform)
 *   ISSUE_PREFIX         Paperclip identifier prefix (default: GRAAAAAA)
 *   DRY_RUN              Set to "1" to log actions without executing them
 */

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
// Run JWTs (PAPERCLIP_API_KEY) only work via the local proxy, not the external
// PAPERCLIP_API_URL. Use PAPERCLIP_LISTEN_PORT to build the local URL, falling
// back to the env-var only when explicitly overridden via PAPERCLIP_INTERNAL_API_URL.
const PAPERCLIP_API_URL =
  process.env.PAPERCLIP_INTERNAL_API_URL ||
  `http://localhost:${process.env.PAPERCLIP_LISTEN_PORT || 3100}`;
const PAPERCLIP_API_KEY = process.env.PAPERCLIP_API_KEY;
const GITHUB_REPO = process.env.GITHUB_REPO || "aiviohealth-cmyk/platform";
const ISSUE_PREFIX = process.env.ISSUE_PREFIX || "GRAAAAAA";
const DRY_RUN = process.env.DRY_RUN === "1";
// When set, process only this single PR instead of polling all PRs.
// Format: { pr_number, head_ref, base_ref, merged_at, html_url, state }
const WEBHOOK_PAYLOAD = process.env.WEBHOOK_PAYLOAD
  ? JSON.parse(process.env.WEBHOOK_PAYLOAD)
  : null;

function fetchWithTimeout(url, opts, timeoutMs = 30_000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(url, { ...opts, signal: controller.signal }).finally(() => clearTimeout(timer));
}

async function githubFetch(path) {
  const res = await fetchWithTimeout(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: "application/vnd.github.v3+json",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
  if (!res.ok) throw new Error(`GitHub ${res.status} ${res.statusText}: ${await res.text()}`);
  return res.json();
}

async function paperclipFetch(method, path, body) {
  const res = await fetchWithTimeout(`${PAPERCLIP_API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${PAPERCLIP_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: body != null ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Paperclip ${res.status}: ${text}`);
  return text ? JSON.parse(text) : null;
}

function extractIdentifier(branch) {
  const m = branch.match(new RegExp(`^(${ISSUE_PREFIX}-\\d+)/`));
  return m ? m[1] : null;
}

async function listPRs(state) {
  const results = [];
  let page = 1;
  while (true) {
    const batch = await githubFetch(
      `/repos/${GITHUB_REPO}/pulls?state=${state}&per_page=100&page=${page}&sort=updated&direction=desc`
    );
    results.push(...batch);
    if (batch.length < 100) break;
    // For closed PRs cap at 3 pages (300 PRs) to avoid unbounded API calls
    if (state === "closed" && page >= 3) break;
    page++;
  }
  return results;
}

async function getPaperclipIssue(identifier) {
  try {
    return await paperclipFetch("GET", `/api/issues/${identifier}`);
  } catch (e) {
    if (e.message.includes("404")) return null;
    throw e;
  }
}

async function getComments(issueId) {
  // Limit to 200 most-recent comments — sync markers are always recent,
  // and fetching unbounded lists on active issues causes heartbeat timeouts.
  return paperclipFetch("GET", `/api/issues/${issueId}/comments?limit=200&order=desc`);
}

function hasMarker(comments, marker) {
  return comments.some((c) => c.body?.includes(marker));
}

async function postComment(issueId, body) {
  if (DRY_RUN) {
    console.log(`  [DRY RUN] post comment: ${body.slice(0, 80).replace(/\n/g, " ")}...`);
    return;
  }
  return paperclipFetch("POST", `/api/issues/${issueId}/comments`, { body });
}

async function updateIssue(issueId, fields) {
  if (DRY_RUN) {
    console.log(`  [DRY RUN] PATCH issue ${issueId}:`, JSON.stringify(fields).slice(0, 120));
    return;
  }
  return paperclipFetch("PATCH", `/api/issues/${issueId}`, fields);
}

async function tryPostComment(issueId, body) {
  try {
    await postComment(issueId, body);
  } catch (e) {
    if (e.message.includes("403")) {
      console.log(`  ⚠ Skipped (403 — permission denied for this issue)`);
    } else if (e.message.includes("409")) {
      console.log(`  ⚠ Skipped (409 — issue checked out by another run, will retry next sync)`);
    } else if (e.message.includes("422")) {
      console.log(`  ⚠ Skipped (422 — constraint violation on comment post, will retry next sync)`);
    } else {
      throw e;
    }
  }
}

async function tryUpdateIssue(issueId, fields) {
  try {
    await updateIssue(issueId, fields);
  } catch (e) {
    if (e.message.includes("403")) {
      console.log(`  ⚠ Skipped (403 — permission denied for this issue)`);
    } else if (e.message.includes("409")) {
      console.log(`  ⚠ Skipped (409 — issue checked out by another run, will retry next sync)`);
    } else if (e.message.includes("422")) {
      // 422: Unprocessable — interaction/fallback constraint.
      // Never retry a 422 for status/assignee transitions — server-side
      // fallback may corrupt the issue (set done + reassign to board user).
      // See GRAAAAAA-15001.
      console.log(`  ⚠ Skipped (422 — constraint violation on this issue). Status/assignee not modified.`);
    } else {
      throw e;
    }
  }
}

/**
 * Safety check: detect issues where a status PATCH would trigger server-side
 * false-done + board-user reassignment (GRAAAAAA-15001).
 *
 * Symptom: `responsibleUserId` is set to the board user ID on an agent-owned
 * issue. When the platform sees this field populated on PATCH, it may
 * auto-transition the issue to done and assign to the board user.
 *
 * Returns true if the issue is safe to PATCH with a new status.
 */
function isStatusPatchSafe(issue) {
  const BOARD_USER_ID = "ncVBPsmHqB098j0656eAWkh9zTX8vAc7";
  if (issue.responsibleUserId === BOARD_USER_ID) {
    console.log(`  ⚠ UNSAFE: Issue has responsibleUserId=${BOARD_USER_ID} (board user). Status PATCH would trigger false-done (GRAAAAAA-15001). Skipping.`);
    return false;
  }
  return true;
}

async function syncPR(pr, issue, comments) {
  const openMarker = `<!-- gh-pr-sync:open:${pr.number} -->`;
  const mergedMainMarker = `<!-- gh-pr-sync:merged-main:${pr.number} -->`;
  const mergedDevelopMarker = `<!-- gh-pr-sync:merged-develop:${pr.number} -->`;

  if (pr.state === "open" && !hasMarker(comments, openMarker)) {
    // Skip posting PR-open comments on terminal issues — they're already done
    if (["done", "cancelled"].includes(issue.status)) {
      console.log(`  → Skip PR-open comment (issue already ${issue.status})`);
      return;
    }
    console.log(`  → Post PR-open comment`);
    await tryPostComment(
      issue.id,
      `${openMarker}\n**Pull Request geöffnet:** [PR #${pr.number}: ${pr.title}](${pr.html_url})\n\nBranch: \`${pr.head.ref}\` → \`${pr.base.ref}\``
    );
    return; // avoid acting on open marker + merge on same run
  }

  if (pr.merged_at) {
    const target = pr.base.ref;

    if (target === "main" && !hasMarker(comments, mergedMainMarker)) {
      console.log(`  → Merged to main: mark done`);
      // Safety check: don't PATCH issues with responsibleUserId set (GRAAAAAA-15001)
      if (!isStatusPatchSafe(issue)) {
        await tryPostComment(
          issue.id,
          `${mergedMainMarker}\nPR [#${pr.number}](${pr.html_url}) wurde in \`main\` gemergt, aber Issue hat \`responsibleUserId\` auf Board-User gesetzt — Status-PATCH wegen GRAAAAAA-15001-Fallback-Risiko ausgesetzt. Bitte CTO prüfen.`
        );
        return;
      }
      const notTerminal = !["done", "cancelled"].includes(issue.status);
      if (notTerminal) {
        await tryUpdateIssue(issue.id, {
          status: "done",
          comment: `${mergedMainMarker}\nPR [#${pr.number}](${pr.html_url}) wurde in \`main\` gemergt. Issue abgeschlossen.`,
        });
      } else {
        await tryPostComment(
          issue.id,
          `${mergedMainMarker}\nPR [#${pr.number}](${pr.html_url}) wurde in \`main\` gemergt.`
        );
      }
    }

    if (target === "develop" && !hasMarker(comments, mergedDevelopMarker)) {
      console.log(`  → Merged to develop: post staging note`);
      await tryPostComment(
        issue.id,
        `${mergedDevelopMarker}\n**Staging Deploy:** PR [#${pr.number}](${pr.html_url}) wurde in \`develop\` gemergt. Änderungen sind in Kürze auf dem Staging-Server verfügbar.`
      );
    }
  }
}

async function getSinglePR(prNumber) {
  return githubFetch(`/repos/${GITHUB_REPO}/pulls/${prNumber}`);
}

async function main() {
  if (!GITHUB_TOKEN) throw new Error("GITHUB_TOKEN env var is required");
  if (!PAPERCLIP_API_KEY) throw new Error("PAPERCLIP_API_KEY env var is required");

  console.log(
    `GitHub PR Sync — ${GITHUB_REPO} / prefix: ${ISSUE_PREFIX}${DRY_RUN ? " [DRY RUN]" : ""}${WEBHOOK_PAYLOAD ? " [WEBHOOK]" : ""}`
  );

  let matched;

  if (WEBHOOK_PAYLOAD) {
    // Fast path: process only the single PR from the webhook payload
    const { pr_number, head_ref } = WEBHOOK_PAYLOAD;
    const identifier = extractIdentifier(head_ref);
    if (!identifier) {
      console.log(`Branch ${head_ref} does not match ${ISSUE_PREFIX}-{N}/... pattern — skipping`);
      console.log("\nSync complete.");
      return;
    }
    console.log(`Webhook mode: processing PR #${pr_number} (${head_ref})`);
    // Fetch the full PR object from GitHub for accurate state
    const pr = await getSinglePR(pr_number);
    matched = [pr];
  } else {
    // Polling fallback: fetch all open + recently closed PRs
    const [openPRs, closedPRs] = await Promise.all([listPRs("open"), listPRs("closed")]);
    const mergedPRs = closedPRs.filter((pr) => pr.merged_at);
    const allPRs = [...openPRs, ...mergedPRs];
    matched = allPRs.filter((pr) => extractIdentifier(pr.head.ref));
    console.log(
      `${openPRs.length} open PRs, ${mergedPRs.length} recently merged PRs — ${matched.length} match ${ISSUE_PREFIX}-{N}/... pattern`
    );
  }

  // Deduplicate: per identifier keep only the highest-numbered PR (most recent)
  const latestByIdentifier = new Map();
  for (const pr of matched) {
    const id = extractIdentifier(pr.head.ref);
    if (!latestByIdentifier.has(id) || pr.number > latestByIdentifier.get(id).number) {
      latestByIdentifier.set(id, pr);
    }
  }
  const deduped = [...latestByIdentifier.values()];
  if (deduped.length < matched.length) {
    console.log(`Deduplicated ${matched.length} → ${deduped.length} PRs (one per issue)`);
  }

  // Process PRs in parallel with a concurrency cap to avoid heartbeat timeout
  const CONCURRENCY = 15;
  async function processPR(pr) {
    const identifier = extractIdentifier(pr.head.ref);
    console.log(`\nPR #${pr.number} [${pr.state}] ${pr.head.ref} → ${identifier}`);

    const issue = await getPaperclipIssue(identifier);
    if (!issue) {
      console.log(`  Issue ${identifier} not found in Paperclip, skipping`);
      return;
    }
    console.log(`  Issue: ${issue.title} (${issue.status})`);

    // Skip comment fetch entirely for open PRs on terminal issues — syncPR would no-op anyway
    if (pr.state === "open" && ["done", "cancelled"].includes(issue.status)) {
      console.log(`  → Skip comment fetch (issue ${issue.status}, PR open — no action needed)`);
      return;
    }

    const comments = await getComments(issue.id);
    await syncPR(pr, issue, comments);
  }

  // Run in parallel batches of CONCURRENCY
  for (let i = 0; i < deduped.length; i += CONCURRENCY) {
    const batch = deduped.slice(i, i + CONCURRENCY);
    await Promise.all(batch.map(processPR));
  }

  console.log("\nSync complete.");
}

main().catch((err) => {
  console.error("Fatal:", err.message);
  process.exit(1);
});
