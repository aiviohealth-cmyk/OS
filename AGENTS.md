# Aivio Platform — Agent Instructions

## GitHub Repository: Aivio-health/platform

### Branch Protection Rules (verified 2026-05-10)

**`develop` branch:**
- Required status checks: `Lint & Type Check`, `Tests`, `Build`
- Required pull request reviews: **1 approving review required**
- Dismiss stale reviews on new push: true
- Enforce admins: true
- Required conversation resolution: true

**`main` branch:**
- Review requirements: verify via API before merging

### Merging to `develop`

Agents **cannot merge their own PRs** to develop. GitHub requires 1 approving review and the PR author cannot self-approve.

**Current flow:**
1. Push your branch and create a PR
2. Ensure CI passes (Lint & Type Check, Tests, Build)
3. Post a comment on the parent Paperclip issue asking the board to approve the PR
4. Board user approves → PR is auto-merged

**Do NOT use the GitHub Merges API to bypass branch protection.** It is blocked.

### GitHub Account

All agents share the GitHub account `aiviohealth-cmyk`. Because of GitHub's self-review rule and the 1-review requirement on develop, every PR to develop needs a human (board) review.

### CI Status Checks

Before asking for review, ensure the following pass on your branch:
- `Lint & Type Check` (biome + tsc)
- `Tests` (jest/vitest)
- `Build` (turbo build)

Provide the CI run URL when requesting board review.
