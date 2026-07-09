#!/usr/bin/env node
// GRAAAAAA-10525: Advisory check — warn when a PR touches shared layout files
// also modified by other open PRs. Prevents parallel-merge regression waves.
//
// Advisory only — CODEOWNERS is the real enforcement gate.

// Derived from ROUTE-OWNERSHIP.md Section E and CODEOWNERS Section E.
const SHARED_FILE_PATTERNS = [
  // Navigation & Layout (highest risk — source of regression waves 1–4)
  'apps/web/src/components/organisms/Sidebar.tsx',
  'apps/web/src/components/organisms/TopBar.tsx',
  'apps/web/src/components/organisms/AppShell.tsx',
  'apps/web/src/components/organisms/MobileDrawer.tsx',
  'apps/web/src/components/organisms/SearchBar.tsx',
  'apps/web/src/components/organisms/UserMenu.tsx',
  'apps/web/src/components/organisms/navigation/',
  'apps/web/src/components/layout/',
  'apps/web/src/app/(core)/layout.tsx',
  'apps/web/src/app/(admin)/layout.tsx',
  'apps/web/src/app/layout.tsx',
  'apps/web/src/middleware.ts',
  'apps/web/brand-assets.lock.json',
  // Design system & global styles
  'apps/web/src/components/ui/',
  'apps/web/src/components/atoms/',
  'apps/web/src/components/molecules/',
  'apps/web/src/components/icons/',
  'apps/web/src/styles/',
  'apps/web/src/globals.css',
  // Contexts & Providers
  'apps/web/src/contexts/',
  'apps/web/src/components/providers/',
  'apps/web/src/components/support-chat/',
  // Shared utilities
  'apps/web/src/lib/',
  'apps/web/src/hooks/',
  'apps/web/src/types/',
  // Shared packages (all apps depend on these)
  'packages/',
];

function isSharedFile(filename) {
  return SHARED_FILE_PATTERNS.some(pattern =>
    pattern.endsWith('/')
      ? filename.startsWith(pattern)
      : filename === pattern
  );
}

async function githubApi(path, options = {}) {
  const token = process.env.GITHUB_TOKEN;
  const response = await fetch(`https://api.github.com${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    ...options,
  });
  if (response.status === 204) return null;
  if (!response.ok) {
    throw new Error(`GitHub API ${response.status}: ${await response.text()}`);
  }
  return response.json();
}

async function getPrFiles(repo, prNumber) {
  const files = [];
  let page = 1;
  while (true) {
    const batch = await githubApi(`/repos/${repo}/pulls/${prNumber}/files?per_page=100&page=${page}`);
    files.push(...batch.map(f => f.filename));
    if (batch.length < 100) break;
    page++;
  }
  return files;
}

async function getOpenPrs(repo, excludeNumber) {
  const prs = [];
  let page = 1;
  while (true) {
    const batch = await githubApi(`/repos/${repo}/pulls?state=open&per_page=100&page=${page}`);
    prs.push(...batch.filter(pr => pr.number !== excludeNumber));
    if (batch.length < 100) break;
    page++;
  }
  return prs;
}

async function findExistingComment(repo, prNumber) {
  const comments = await githubApi(`/repos/${repo}/issues/${prNumber}/comments?per_page=100`);
  return comments.find(c => c.body.includes('<!-- shared-file-conflict-check -->')) ?? null;
}

async function upsertComment(repo, prNumber, body) {
  const existing = await findExistingComment(repo, prNumber);
  if (existing) {
    await githubApi(`/repos/${repo}/issues/comments/${existing.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ body }),
    });
    console.log(`Updated conflict comment #${existing.id}`);
  } else {
    await githubApi(`/repos/${repo}/issues/${prNumber}/comments`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    });
    console.log('Posted new conflict comment');
  }
}

async function deleteComment(repo, prNumber) {
  const existing = await findExistingComment(repo, prNumber);
  if (existing) {
    await githubApi(`/repos/${repo}/issues/comments/${existing.id}`, { method: 'DELETE' });
    console.log('Deleted resolved conflict comment');
  }
}

async function main() {
  const repo = process.env.GITHUB_REPOSITORY;
  const prNumber = parseInt(process.env.PR_NUMBER, 10);

  if (!repo || !prNumber) {
    console.error('Missing env vars: GITHUB_REPOSITORY, PR_NUMBER');
    process.exit(1);
  }

  console.log(`Checking PR #${prNumber} in ${repo} for shared file conflicts...`);

  const thisPrFiles = await getPrFiles(repo, prNumber);
  const thisSharedFiles = thisPrFiles.filter(isSharedFile);

  if (thisSharedFiles.length === 0) {
    console.log('PR does not touch shared files — no conflict check needed.');
    await deleteComment(repo, prNumber);
    return;
  }

  console.log(`Shared files in this PR:\n  ${thisSharedFiles.join('\n  ')}`);

  const openPrs = await getOpenPrs(repo, prNumber);
  console.log(`Checking ${openPrs.length} other open PR(s)...`);

  const conflicts = [];
  for (const otherPr of openPrs) {
    const otherFiles = await getPrFiles(repo, otherPr.number);
    const overlap = thisSharedFiles.filter(f => otherFiles.includes(f));
    if (overlap.length > 0) {
      conflicts.push({ pr: otherPr, overlap });
    }
  }

  if (conflicts.length === 0) {
    console.log('No conflicts — cleaning up stale comment if any.');
    await deleteComment(repo, prNumber);
    return;
  }

  const conflictLines = conflicts
    .map(({ pr, overlap }) => {
      const names = overlap.map(f => `\`${f.split('/').pop()}\``).join(', ');
      return `- **PR #${pr.number}** — [${pr.title}](${pr.html_url})\n  Shared files: ${names}`;
    })
    .join('\n');

  const sharedFileLines = thisSharedFiles.map(f => `- \`${f}\``).join('\n');

  const body = `<!-- shared-file-conflict-check -->
## ⚠️ Shared-File Conflict Warning

This PR touches **shared layout files** that are also modified by other open PRs. Parallel merges to these files cause regression overwrites (documented in GRAAAAAA-10471, waves 1–4).

**Wait for CTO to serialize the merge order before self-merging.**

### Conflicting open PRs

${conflictLines}

### Shared files touched by this PR

${sharedFileLines}

---
_This is an advisory warning. CODEOWNERS is the real gate — CTO approves and sequences all merges touching shared files._`;

  await upsertComment(repo, prNumber, body);
  console.log(`Conflict warning posted for ${conflicts.length} conflicting PR(s).`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
