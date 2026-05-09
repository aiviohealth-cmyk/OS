# GF Dashboard - Concept Specification

## 1. Overview
GF Dashboard merges KPIs, Daily Plan, Team Management into personalized mobile-first grid.

### Grid Layout (Resizable Components)
Layout divides into 3 columns x2 rows:
- Top left: Primary metrics (Revenue growth, MF, Est MOM)
- Top Right: Yields/components
- Lower row: Schedule/Rotational Grid (Resizable with gutter panels)
  - Resizable components included: KPI mats with interactive fields
  - Visual grouping: percent/up/down

### 2. Components
- **1. Multi-Mandant Switching**: Upper-left needs combined navbar with:
  *Org Switch* (dropdown for organization swaps)
- KPI cluster - **on demand**. Screens: Dayclock/timezone parameters & dashboard
    - Month: execution =>
      * Monthsloc: sum(kpi_value)
      * Last avg: 40 hour(s in Year)
- dashboards/hour format:
    Monthly KPIs (# late orders of  fit-mentioned tasks)
    System Shelf Rating/Healthnote dashboard snapshot during current day
        > Required dash/grid components layout must adapt mobile-first