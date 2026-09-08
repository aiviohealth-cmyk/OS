# Design System — Pointers

This file is intentionally thin. Design tokens and brand assets drift out of sync
with any doc that duplicates their values, so this repo has exactly one source of
truth per concern:

| Concern | Source of truth |
|---|---|
| CSS tokens (colors, radius, elevation, motion, density) — CI-enforced | [`apps/web/BRAND_RULES.md`](apps/web/BRAND_RULES.md) |
| Logo / favicon / app-icon files, allowed filename patterns | [`apps/web/brand-assets.lock.json`](apps/web/brand-assets.lock.json) |
| Component inventory | `apps/web/src/components/**` (atoms, molecules, organisms, screen-level folders — read the tree, don't trust a hand-maintained list here) |
| Route ownership / who may touch which file | [`ROUTE-OWNERSHIP.md`](ROUTE-OWNERSHIP.md) |
| Existing features / data models (avoid duplicate builds) | [`DOMAIN_MAP.md`](DOMAIN_MAP.md) |

## Fixed product facts

- Brand name: **Orai** (`orai.care`). Do not reintroduce "AIvio"/"Aivio" — it's a
  forbidden string in `brand-assets.lock.json` and fails CI brand-compliance checks.
- Mobile-first, WCAG 2.1 AA, minimum 44×44pt touch targets.
- Dark mode via Tailwind `dark:` class strategy, tokens in `BRAND_RULES.md`.

## Why this file used to be longer — and why that was a problem

An earlier version of this file hardcoded color hex values, a typography scale,
and a 5-component inventory as of the initial build. None of it stayed accurate:
the hardcoded colors and brand name diverged from `BRAND_RULES.md` (the CI-enforced
spec) after a rebrand, and the component list was off by nearly 50x once the app
grew. A doc that duplicates values from an enforced spec will always drift from
it, because updates only have to happen in one place to satisfy CI. Point at the
enforced source instead of copying it.

If you need the full historical version (typography scale, spacing scale, example
JSX), it's in git history — `git log -p -- DESIGN_SYSTEM.md`.
