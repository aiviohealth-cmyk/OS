#!/usr/bin/env node
/**
 * Large-Deletion-Warning CI Check (GRAAAAAA-9233)
 *
 * Flags PRs that delete >50 net lines from critical auth/route files.
 * Posts a PR comment + check annotation as a warning (not a hard failure),
 * so legitimate deletions are still possible but require explicit attention.
 *
 * Env vars (set by GitHub Actions):
 *   GITHUB_TOKEN, PR_NUMBER, BASE_REF, HEAD_SHA
 */
import { execSync } from "node:child_process";

const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const PR_NUMBER = process.env.PR_NUMBER;
const BASE_REF = process.env.BASE_REF;
const HEAD_SHA = process.env.HEAD_SHA;
const REPO = process.env.GITHUB_REPOSITORY || "Aivio-health/platform";
const THRESHOLD = 50;

const CRITICAL_PATHS = [
  "apps/api/src/modules/auth",
  "apps/api/src/modules/*/routes",
];

function run(cmd) {
  return execSync(cmd, { encoding: "utf8", stdio: ["pipe", "pipe", "pipe"] }).trim();
}

function getDeletionStats() {
  // Fetch base branch to ensure it's available
  try {
    run(`git fetch origin ${BASE_REF} --depth=1 2>/dev/null`);
  } catch {
    // already present
  }

  const pathArgs = [
    "apps/api/src/modules/auth/**/*.ts",
    "apps/api/src/modules/*/routes/*.ts",
  ].join(" ");

  let diffOutput;
  try {
    diffOutput = run(
      `git diff origin/${BASE_REF}...${HEAD_SHA} --numstat -- ${pathArgs}`
    );
  } catch {
    diffOutput = "";
  }

  if (!diffOutput) return [];

  const warnings = [];

  for (const line of diffOutput.split("\n")) {
    if (!line.trim()) continue;
    const parts = line.split("\t");
    if (parts.length < 3) continue;

    const added = parseInt(parts[0], 10);
    const deleted = parseInt(parts[1], 10);
    const file = parts[2];

    if (isNaN(deleted)) continue;
    const netDeletion = deleted - added;

    if (netDeletion > THRESHOLD) {
      warnings.push({ file, added, deleted, netDeletion });
    }
  }

  return warnings;
}

async function postPRComment(body) {
  if (!GITHUB_TOKEN || !PR_NUMBER) return;

  const url = `https://api.github.com/repos/${REPO}/issues/${PR_NUMBER}/comments`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      "Content-Type": "application/json",
      Accept: "application/vnd.github+json",
    },
    body: JSON.stringify({ body }),
  });

  if (!res.ok) {
    console.error(`Failed to post PR comment: ${res.status} ${await res.text()}`);
  }
}

async function main() {
  if (!BASE_REF || !HEAD_SHA) {
    console.log("Not a PR context or missing env vars — skipping large-deletion check.");
    process.exit(0);
  }

  const warnings = getDeletionStats();

  if (warnings.length === 0) {
    console.log(`✅ No large deletions (>${THRESHOLD} net lines) detected in critical files.`);
    process.exit(0);
  }

  // Emit GitHub Actions annotations
  for (const { file, added, deleted, netDeletion } of warnings) {
    console.log(
      `::warning file=${file}::Large deletion detected: +${added}/-${deleted} (net -${netDeletion} lines). ` +
        `Review carefully — this exceeds the ${THRESHOLD}-line threshold for auth/route files.`
    );
  }

  const tableRows = warnings
    .map((w) => `| \`${w.file}\` | +${w.added} | -${w.deleted} | **-${w.netDeletion}** |`)
    .join("\n");

  const commentBody = `## ⚠️ Large Deletion Warning

This PR deletes a significant number of lines from critical auth/route files.

| File | Added | Deleted | Net |
|------|-------|---------|-----|
${tableRows}

**Threshold:** ${THRESHOLD} net lines removed from \`apps/api/src/modules/auth/**\` or \`apps/api/src/modules/*/routes/**\`

**Why this check exists:** PR #1346 accidentally deleted 374 lines from \`auth.ts\`, removing all 4 WebAuthn endpoints (GRAAAAAA-9045). This warning ensures large deletions are reviewed explicitly before merging.

**Action required:** Verify that the deletions are intentional. If they are, this warning can be ignored — it is advisory only (not a blocking check).`;

  await postPRComment(commentBody);

  console.log("");
  console.log(
    `⚠️  ${warnings.length} critical file(s) have large net deletions (>${THRESHOLD} lines).`
  );
  console.log("PR comment posted. This is a WARNING — the CI check does not fail.");

  // Exit 0: warning only, not a hard failure
  process.exit(0);
}

main().catch((err) => {
  console.error("check-large-deletions.mjs error:", err);
  process.exit(1);
});
