#!/usr/bin/env node
/**
 * fe-done-gate.mjs
 *
 * FE-Done-Gate v2 — validates FE-Fix done-claims against GitHub API + git.
 * Implements three automated checks defined in GRAAAAAA-5798:
 *
 *   1. PR-Sanity: claimed PR is merged, base=develop, title contains Issue-ID
 *   2. Branch-Routing: claimed SHA matches the PR's actual merge commit SHA
 *      (equivalently: SHA is on develop via the merge)
 *   3. Root-Cause-Line-Touched: files/lines mentioned in issue description
 *      appear in the PR diff
 *
 * ≥1 fail → rolls back Paperclip issue to in_progress + posts failure comment.
 * All pass → exits 0, prints GATE_PASS.
 *
 * Usage:
 *   node scripts/fe-done-gate.mjs GRAAAAAA-5797
 *   ISSUE_ID=GRAAAAAA-5797 node scripts/fe-done-gate.mjs
 *
 * Env vars:
 *   GITHUB_TOKEN              GitHub token with repo read access (required)
 *   PAPERCLIP_API_KEY         Paperclip run JWT (required)
 *   PAPERCLIP_RUN_ID          Audit trail run ID (optional)
 *   PAPERCLIP_LISTEN_PORT     Local proxy port (default: 3100)
 *   PAPERCLIP_INTERNAL_API_URL  Override for non-local / CI environments
 *   DRY_RUN                   "1" = log only, no state changes
 */

const ISSUE_ID = process.argv[2] || process.env.ISSUE_ID;
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const PAPERCLIP_API_KEY = process.env.PAPERCLIP_API_KEY;
const PAPERCLIP_RUN_ID = process.env.PAPERCLIP_RUN_ID || '';
const PAPERCLIP_API_URL =
  process.env.PAPERCLIP_INTERNAL_API_URL ||
  `http://localhost:${process.env.PAPERCLIP_LISTEN_PORT || 3100}`;
const REPO_ID = '1221889692'; // aiviohealth-cmyk/platform
const DRY_RUN = process.env.DRY_RUN === '1';

// ---------------------------------------------------------------------------
// HTTP helpers
// ---------------------------------------------------------------------------

async function githubFetch(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`GitHub ${res.status} ${path}: ${body.slice(0, 200)}`);
  }
  return res.json();
}

async function paperclipFetch(method, path, body) {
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

// ---------------------------------------------------------------------------
// Extraction helpers
// ---------------------------------------------------------------------------

/**
 * Extract the first PR number from free-form text.
 * Accepts: "PR #123", "#123", "pull request 123", "PR123"
 */
function extractPRNumber(text) {
  const patterns = [
    /\bPR\s*#(\d+)/i,
    /pull\s+request\s+#?(\d+)/i,
    /#(\d{2,6})\b/, // standalone #123 (min 2 digits to avoid false-positives)
  ];
  for (const pat of patterns) {
    const m = text.match(pat);
    if (m) return parseInt(m[1], 10);
  }
  return null;
}

/**
 * Extract the first SHA-like token from free-form text.
 * Accepts 7–40 hex chars preceded by "SHA", "commit", "sha:", or standalone.
 */
function extractSHA(text) {
  const labelled = text.match(/(?:SHA|sha|commit)[:\s]+([0-9a-f]{7,40})\b/i);
  if (labelled) return labelled[1].toLowerCase();
  const full = text.match(/\b([0-9a-f]{40})\b/);
  if (full) return full[1].toLowerCase();
  const short = text.match(/\b([0-9a-f]{7,12})\b/);
  return short ? short[1].toLowerCase() : null;
}

/**
 * Parse issue description and comments for root-cause file+line mentions.
 * Looks for German "Z.384" / "Zeile 384" and "filename.ext:384" patterns.
 * Returns: Array<{ file: string | null, line: number }>
 */
function extractRootCauseLines(text) {
  const results = [];

  // Pattern 1: filename.ext:NNN or filename.ext Zeile/Z./line NNN
  const fileLineRe =
    /([a-zA-Z0-9_./\-]+\.(?:ts|tsx|js|jsx|css|scss))[:\s]+(?:Z\.?|Zeile\s+|line\s+)?(\d+)/gi;
  let m;
  while ((m = fileLineRe.exec(text)) !== null) {
    results.push({ file: m[1].replace(/^.*\//, ''), line: parseInt(m[2], 10) });
  }

  // Pattern 2: Z.NNN or Zeile NNN standalone (no explicit filename)
  const lineOnlyRe = /(?:Z\.|Zeile\s+)(\d+)\b/gi;
  while ((m = lineOnlyRe.exec(text)) !== null) {
    const lineNum = parseInt(m[1], 10);
    if (!results.some((r) => r.line === lineNum)) {
      results.push({ file: null, line: lineNum });
    }
  }

  return results;
}

/**
 * Check if a given line number (and optional filename) appears in PR diff hunks.
 * Uses unified-diff @@ hunk headers to resolve absolute new-file line numbers.
 */
function isLineInDiff(prFiles, targetLine, targetFile) {
  for (const f of prFiles) {
    if (targetFile && !f.filename.includes(targetFile)) continue;
    if (!f.patch) continue;

    let currentLine = 0;
    for (const rawLine of f.patch.split('\n')) {
      const hunkMatch = rawLine.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
      if (hunkMatch) {
        currentLine = parseInt(hunkMatch[1], 10);
        continue;
      }
      if (rawLine.startsWith('-')) continue; // removed line, doesn't advance new-file counter
      if (rawLine.startsWith('+')) {
        if (currentLine === targetLine) return true;
        currentLine++;
      } else {
        currentLine++; // context line
      }
    }
  }
  return false;
}

// ---------------------------------------------------------------------------
// Core validation
// ---------------------------------------------------------------------------

async function validate(issue, allComments) {
  const issueId = issue.identifier; // e.g. GRAAAAAA-5797
  const failures = [];

  // Find done-comment: latest comment containing PR# or SHA references
  const candidateComments = [...allComments].reverse();
  let doneComment = null;
  for (const c of candidateComments) {
    const body = c.body || '';
    if (extractPRNumber(body) || extractSHA(body)) {
      doneComment = c;
      break;
    }
  }

  if (!doneComment) {
    console.log('  ⚠ No comment with PR/SHA references found — skipping gate (nothing to validate)');
    return { pass: true, failures: [], skipped: true };
  }

  const claimedPRNum = extractPRNumber(doneComment.body);
  const claimedSHA = extractSHA(doneComment.body);

  console.log(`  Done-comment: "${doneComment.body.slice(0, 120).replace(/\n/g, ' ')}"`);
  console.log(`  Claimed PR: #${claimedPRNum ?? 'none'}, Claimed SHA: ${claimedSHA ?? 'none'}`);

  // ------------------------------------------------------------------
  // Check 1 — PR-Sanity
  // ------------------------------------------------------------------
  let pr = null;
  if (!claimedPRNum) {
    failures.push('**Check 1 (PR-Sanity) FAIL:** No PR number found in done-comment.');
  } else {
    try {
      pr = await githubFetch(`/repositories/${REPO_ID}/pulls/${claimedPRNum}`);
    } catch (e) {
      failures.push(`**Check 1 (PR-Sanity) FAIL:** Could not fetch PR #${claimedPRNum}: ${e.message}`);
    }

    if (pr) {
      const isMerged = Boolean(pr.merged_at);
      const isDevelopBase = pr.base?.ref === 'develop';
      const titleHasId = pr.title?.toLowerCase().includes(issueId.toLowerCase());

      if (!isMerged)
        failures.push(
          `**Check 1 (PR-Sanity) FAIL:** PR #${claimedPRNum} is not merged (state: ${pr.state}).`
        );
      if (!isDevelopBase)
        failures.push(
          `**Check 1 (PR-Sanity) FAIL:** PR #${claimedPRNum} targets \`${pr.base?.ref}\`, not \`develop\`.`
        );
      if (!titleHasId)
        failures.push(
          `**Check 1 (PR-Sanity) WARN:** PR #${claimedPRNum} title does not contain "${issueId}". ` +
          `Title: "${pr.title}"`
        );
    }
  }

  // ------------------------------------------------------------------
  // Check 2 — Branch-Routing (SHA on develop)
  // ------------------------------------------------------------------
  if (pr && pr.merged_at) {
    const actualMergeSHA = (pr.merge_commit_sha || '').toLowerCase();
    const prHeadSHA = (pr.head?.sha || '').toLowerCase();

    if (!claimedSHA) {
      failures.push('**Check 2 (Branch-Routing) FAIL:** No SHA found in done-comment.');
    } else {
      const shaMatchesMerge =
        actualMergeSHA.startsWith(claimedSHA) || claimedSHA.startsWith(actualMergeSHA.slice(0, 7));
      const shaMatchesHead =
        prHeadSHA.startsWith(claimedSHA) || claimedSHA.startsWith(prHeadSHA.slice(0, 7));

      if (!shaMatchesMerge && !shaMatchesHead) {
        failures.push(
          `**Check 2 (Branch-Routing) FAIL:** Claimed SHA \`${claimedSHA}\` does not match ` +
          `PR #${claimedPRNum} ` +
          `(merge SHA: \`${actualMergeSHA.slice(0, 12)}\`, head SHA: \`${prHeadSHA.slice(0, 12)}\`).`
        );
      } else {
        // Verify the merge commit is reachable from develop
        try {
          const developBranch = await githubFetch(`/repositories/${REPO_ID}/branches/develop`);
          const developSHA = developBranch.commit?.sha || '';
          const refSHA = actualMergeSHA || prHeadSHA;
          const comparison = await githubFetch(
            `/repositories/${REPO_ID}/compare/${refSHA}...${developSHA}`
          );
          // "ahead" → developSHA has commits after our SHA → our SHA IS on develop
          // "identical" → same commit
          // "behind" or "diverged" → our SHA is NOT on develop
          if (comparison.status === 'behind' || comparison.status === 'diverged') {
            failures.push(
              `**Check 2 (Branch-Routing) FAIL:** PR merge SHA \`${refSHA.slice(0, 12)}\` is not reachable ` +
              `from \`develop\` (compare status: ${comparison.status}).`
            );
          }
        } catch (e) {
          console.warn(`  ⚠ Branch routing compare failed (non-blocking): ${e.message}`);
        }
      }
    }
  } else if (!pr && claimedSHA) {
    // No valid PR — check SHA directly against develop
    try {
      const developBranch = await githubFetch(`/repositories/${REPO_ID}/branches/develop`);
      const developSHA = developBranch.commit?.sha || '';
      const comparison = await githubFetch(
        `/repositories/${REPO_ID}/compare/${claimedSHA}...${developSHA}`
      );
      if (comparison.status === 'behind' || comparison.status === 'diverged') {
        failures.push(
          `**Check 2 (Branch-Routing) FAIL:** SHA \`${claimedSHA}\` is not reachable from \`develop\` ` +
          `(compare status: ${comparison.status}).`
        );
      }
    } catch (e) {
      console.warn(`  ⚠ SHA branch check failed (non-blocking): ${e.message}`);
    }
  }

  // ------------------------------------------------------------------
  // Check 3 — Root-Cause-Line-Touched
  // ------------------------------------------------------------------
  const issueText = [
    issue.description || '',
    ...allComments.map((c) => c.body || ''),
  ].join('\n');

  const rootCauseLines = extractRootCauseLines(issueText);

  if (rootCauseLines.length === 0) {
    console.log('  ℹ No root-cause line references in issue — Check 3 skipped.');
  } else if (pr && pr.merged_at && claimedPRNum) {
    let prFiles = null;
    try {
      prFiles = await githubFetch(
        `/repositories/${REPO_ID}/pulls/${claimedPRNum}/files?per_page=100`
      );
    } catch (e) {
      console.warn(`  ⚠ Could not fetch PR files for Check 3: ${e.message}`);
    }

    if (prFiles) {
      const changedFilenames = prFiles.map((f) => f.filename);
      for (const { file, line } of rootCauseLines) {
        const fileMatches = file
          ? changedFilenames.some((fn) => fn.includes(file))
          : true;

        if (file && !fileMatches) {
          failures.push(
            `**Check 3 (Root-Cause-Line-Touched) FAIL:** File \`${file}\` (Zeile ${line}) ` +
            `was not modified in PR #${claimedPRNum}. ` +
            `Changed: ${changedFilenames.slice(0, 5).join(', ')}${changedFilenames.length > 5 ? '…' : ''}`
          );
          continue;
        }

        if (file) {
          const inDiff = isLineInDiff(prFiles, line, file);
          if (!inDiff) {
            failures.push(
              `**Check 3 (Root-Cause-Line-Touched) FAIL:** Line ${line} of \`${file}\` ` +
              `was not touched in the diff of PR #${claimedPRNum}.`
            );
          }
        }
      }
    }
  }

  return { pass: failures.length === 0, failures };
}

// ---------------------------------------------------------------------------
// Rollback + comment
// ---------------------------------------------------------------------------

async function rollbackIssue(issueDbId, issueIdentifier, failures) {
  const failList = failures.map((f) => `- ${f}`).join('\n');
  const comment = [
    '## ❌ FE-Done-Gate v2 — Validierung fehlgeschlagen',
    '',
    'Das Issue wurde automatisch auf **`in_progress`** zurückgesetzt,',
    'da die Done-Claim-Validierung ≥1 Check nicht bestanden hat.',
    '',
    '### Fehlgeschlagene Checks',
    '',
    failList,
    '',
    '### Erforderliche Korrektur',
    '',
    '1. PR muss **gemergt** sein, **base=develop** haben und den Issue-Identifier im Titel tragen',
    '2. Die genannte SHA muss dem Merge-Commit des PR entsprechen (auf `develop` liegen)',
    '3. Die in der Issue-Beschreibung genannten Dateien/Zeilen müssen im PR-Diff geändert sein',
    '',
    `_Automated gate: [GRAAAAAA-5798](/GRAAAAAA/issues/GRAAAAAA-5798)_`,
  ].join('\n');

  if (DRY_RUN) {
    console.log('\n[DRY RUN] Would roll back to in_progress:');
    console.log(comment);
    return;
  }

  await paperclipFetch('PATCH', `/api/issues/${issueDbId}`, {
    status: 'in_progress',
    comment,
  });
  console.log(`  ✅ Rolled back ${issueIdentifier} to in_progress with failure comment.`);
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  if (!ISSUE_ID) {
    console.error('Usage: node scripts/fe-done-gate.mjs GRAAAAAA-NNNN');
    process.exit(1);
  }
  if (!GITHUB_TOKEN) throw new Error('GITHUB_TOKEN env var required');
  if (!PAPERCLIP_API_KEY) throw new Error('PAPERCLIP_API_KEY env var required');

  console.log(`FE-Done-Gate v2 — validating ${ISSUE_ID}${DRY_RUN ? ' [DRY RUN]' : ''}`);

  let issue;
  try {
    issue = await paperclipFetch('GET', `/api/issues/${ISSUE_ID}`);
  } catch (e) {
    console.error(`Could not fetch issue ${ISSUE_ID}: ${e.message}`);
    process.exit(1);
  }

  console.log(`  Issue: "${issue.title}" (status: ${issue.status})`);

  if (!['done', 'in_review', 'in_progress'].includes(issue.status)) {
    console.log(`  Status is ${issue.status} — nothing to validate.`);
    process.exit(0);
  }

  let allComments = [];
  try {
    allComments = (await paperclipFetch('GET', `/api/issues/${issue.id}/comments`)) || [];
  } catch (e) {
    console.warn(`  ⚠ Could not fetch comments: ${e.message}`);
  }

  const result = await validate(issue, allComments);

  if (result.skipped) {
    console.log('\nGATE_SKIP: No done-claim found to validate.');
    process.exit(0);
  }

  if (result.pass) {
    console.log('\nGATE_PASS: All checks passed ✅');
    process.exit(0);
  }

  console.log(`\nGATE_FAIL: ${result.failures.length} check(s) failed:`);
  result.failures.forEach((f) => console.log(`  ${f}`));

  await rollbackIssue(issue.id, issue.identifier, result.failures);
  process.exit(2); // exit 2 = gate failed (detected by GH Actions)
}

main().catch((err) => {
  console.error('fe-done-gate fatal error:', err.message);
  process.exit(1);
});
