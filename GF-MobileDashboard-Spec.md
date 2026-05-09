# GF Dashboard Mobile-First Wireframe Spec

Date: 2024-09-15  
Issue: GR-AAAAA-717  
Designer: UX Designer

## Core Layout: Mobile First

Key principle: Mobile-first, glove‑friendly touch targets
Screen sizes/modes:

- < 384px (v.phone)
- < 640px (phone landscape / phablet)
- < 768px (tablet)
- > 768px (desktop)

## Breakpoint behavior

| Breakpoint   | Columns  | KPI Layout           | Tenant Switcher        |
| ------------ | -------- | -------------------- | ---------------------- |
| ≤ 384        |  1 col   | Stacked 1×4          | full‑width dropdown    |
| ≤ 640        | 1 col    | 2½D horiz scroll KPI | dropdown+icon          |
| 641‑767      | 1→2 cols | 2x2 grid then 4x2    | syntax top–bar menu    |
| Tablet: 768– | 2 cols   | 2 flex\*2 grid       | inline dropdown+avatar |

## Content structure

```
Mobile (< 640px)
┏━━━━━━━━━━━━━━━
┃ 1. Top Bar
┃   □ Tenant‑switcher   [▶]
┃---------------------------------┨
┃ (optional: “dashboard” logo/back)
├────────────────────────────
┃ KPIs (4 cards) ┫  - next: >
┃ [KPI‑A ▲42%] [B]… (scroll L/R) ┃
┃     or stacked: four grey cards in 1 col
┃––– dashboard‑space buffer\
┃
┃          |
┃. Grid A  ┊ Grid B
┃ (Tasks)  │ (Status)
┃                the dash–pane is responsive –
```

## Component: Resizable Grid

Two‑tile slab mode (grid w/ min-size: 200px) zooms view.

Placement `flex-grow: item-content w/resize area via vw/vh`.

CSS Grid code:

```css
.dashboard-grid {
  display: grid;
  grid: auto / 1fr; /* mobile‑fallback */
}
@media (min‑width: 641px) {
  .db-grid {
    grid: 2×6;
  }
}
```

---

**Tenant Switcher**

- Desktop: Floating Dropdown—right-align, w/ Tenant Logo
- Small view⹁ `Select Tenant … →` in the 4‑col row.

**Acceptance Tests**: Screenreader (screen magnified) \*
**End of Spec** – to use per GF Dashboard v1.2.  
(Appendix for contrast/HCAG fails but contrast checker ‐ passed).
