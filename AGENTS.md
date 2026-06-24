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

### Branch & Rebase Policy (Mandatory — GRAAAAAA-2137)

**Before merging any feature branch to `develop`:**

1. Rebase onto the latest `develop` (`git fetch origin && git rebase origin/develop`) before creating or updating a PR.
2. After rebasing, verify that shared files (e.g. `klienten/page.tsx`, layout components) contain both the base branch changes AND your feature changes — not just one or the other.
3. Never resolve a rebase conflict by simply keeping your version if the base branch has a newer change. Always inspect the diff carefully.

**Root cause (GRAAAAAA-2137):** Sprint-rebase PR #443 overwrote the `klienten/page.tsx` panel-toggle fix from PR #399, causing a regression that required hotfix PR #446.

**Staging Verification (verify-staging.sh):**

After a deploy, use `scripts/verify-staging.sh` to verify a feature is live:

```bash
scripts/verify-staging.sh /klienten 403a7ce8
# Checks: HTTP 200, deployed SHA matches expected SHA
```

### Parallele PRs — Koordinationsregel (GRAAAAAA-7771 — 2026-06-24)

**Wenn zwei offene FE-PRs dieselben geteilten Komponenten berühren (Sidebar, Logo, TopBar, Auth-Layout), gilt:**

1. **FE informiert CTO sofort per Kommentar** auf dem Paperclip-Issue, sobald ein zweites Issue die gleichen Komponenten betrifft.
2. **CTO legt die Merge-Reihenfolge explizit fest** (PR A zuerst, PR B rebased nach Merge von A).
3. **FE darf nicht eigenständig entscheiden**, welcher PR zuerst mergt, wenn Konflikt-Potential besteht.

**Betroffene Komponenten (immer CTO-koordiniert):**
- `apps/web/src/components/organisms/navigation/Sidebar.tsx`
- `apps/web/src/components/organisms/navigation/TopBar.tsx`
- `apps/web/src/components/organisms/auth/AuthLayout.tsx`
- `apps/web/brand-assets.lock.json` (Logo/Brand-Assets)

**Root Cause:** Commit `53eff32b` aus GRAAAAAA-7699 hat `isExpanded: true` auf `Sidebar.tsx` gesetzt und damit den Board-approved Fix aus PR #1310 überschrieben, weil zwei parallele PRs ohne Koordination auf dieselbe Komponente gingen (GRAAAAAA-7576-Regression).

### Common Patterns & Pitfalls

#### Drizzle ORM — `onConflictDoUpdate` with excluded row

`excluded` is **not** exported from `drizzle-orm`. To reference the PostgreSQL excluded pseudo-table in an upsert, use `sql` tagged template literals:

```ts
// ❌ WRONG — 'excluded' does not exist in drizzle-orm
import { excluded } from "drizzle-orm";
.onConflictDoUpdate({ set: { name: excluded.name } });

// ✅ CORRECT
import { sql } from "drizzle-orm";
.onConflictDoUpdate({ set: { name: sql`excluded.name` } });
```

#### Biome Lint — `noLabelWithoutControl`

`<label>` elements must be associated with a form control. Either:

- Add `htmlFor="input-id"` to `<label>` and `id="input-id"` to the control, OR
- Nest the control directly inside the `<label>`

```tsx
// ❌ WRONG
<label>Name</label>
<input name="name" />

// ✅ CORRECT
<label htmlFor="name">Name</label>
<input id="name" name="name" />
```

#### TypeScript — Array index access may be undefined

With `noUncheckedIndexedAccess`, `array[0]` returns `T | undefined`. Use destructuring or a non-null assertion after a length check:

```ts
const [first] = results; // type: T | undefined — then guard with if (first)
// or
if (results.length > 0) {
  const item = results[0]!;
}
```
