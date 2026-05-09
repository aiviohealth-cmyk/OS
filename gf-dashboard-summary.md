# GF Dashboard: Change Suggestions for v1

From synthesis of all spec docs in workspace.

## Quick Wins (for GF Dashboard)

1. **Multi-tenant switcher** placed at top right + tenant abbreviation
2. **KPI tiles swipeable horizontally** (mobile 1-up, desktop in row)
3. **Grid resize** – each KPI card’s grid can collapse/expand (subsume UI).
4. **Two‑grid layout on desktop**:
   - LHS: scheduled tasks + overview
   - RHS: large data table (tour scheduling) with draggable split
5. **Persist user controls** – UI should “remember” a layout's 2‑col split.

<br>

## Design inconsistencies

- _0_. Resizing using browser resizing? use CSS `grid-template-columns: 1fr 1fr` for desktop.
- Touch-friendly zone (grid items) .

## OKR: `dashboard-gf-v1`

- KPI metrics: defintions not finalized. Will test with GF in research interviews (target 2 GF).<br/>
- Mobile breakpoint threshold: < 640px<br/>
- Grid fails gracefully between 2fx 1col.

---
