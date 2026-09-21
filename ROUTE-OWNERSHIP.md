# Route-Ownership-Mapping

> **Zweck:** Verhindert gegenseitiges Überschreiben von Entwicklungsfortschritt.  
> Jede UI-Route besitzt exklusiv ihre Dateien. Nur der zuständige Agent fasst die Dateien einer Route an.  
> **Referenz-Issue:** GRAAAAAA-9648 (Eltern: GRAAAAAA-8859)

---

## Schnellreferenz: Agenten-Checkliste beim Task-Start

Bevor du Code änderst:

1. **Finde deine Route** in Abschnitt A–D unten.
2. **Prüfe die Owned-Dateien/Verzeichnisse** — nur diese darfst du anfassen.
3. **Shared-Dateien?** → Koordiniere mit CTO **vor** dem Edit (nie parallel).
4. **Off-Limits** = alles andere in der Tabelle, das einer anderen Route gehört.

---

## A · Öffentliche Routen (kein Auth)

| Route | Owned Files / Dirs |
|-------|--------------------|
| `/login` | `apps/web/src/app/login/` |
| `/signup` | `apps/web/src/app/signup/` |
| `/onboarding` | `apps/web/src/app/onboarding/page.tsx`, `apps/web/src/app/onboarding/OnboardingWizard.tsx` |
| `/onboarding/stage1` | `apps/web/src/app/onboarding/stage1/` |
| `/onboarding/setup` | `apps/web/src/app/onboarding/setup/` |
| `/reset-password` | `apps/web/src/app/reset-password/page.tsx` |
| `/reset-password/confirm` | `apps/web/src/app/reset-password/confirm/` |
| `/invite/accept` | `apps/web/src/app/invite/` |

---

## B · Core-Routen (Auth-geschützt — AppShell-Layout)

Alle diese Routen teilen `apps/web/src/app/(core)/layout.tsx` — diese Datei ist **Shared** (→ Abschnitt E).

| Route | Owned App-Dir | Owned Component-Dir |
|-------|---------------|---------------------|
| `/dashboard` | `apps/web/src/app/(core)/dashboard/` | `apps/web/src/components/dashboard/`, `apps/web/src/components/organisms/dashboard/` |
| `/dashboard/risiko-cockpit` | `apps/web/src/app/(core)/dashboard/risiko-cockpit/` | `apps/web/src/components/dashboard/risk-cockpit/` |
| `/dashboard/tours` | `apps/web/src/app/(core)/dashboard/tours/` | — |
| `/klienten` | `apps/web/src/app/(core)/klienten/` | `apps/web/src/components/organisms/klienten/` |
| `/klienten/neu` | `apps/web/src/app/(core)/klienten/neu/` | — |
| `/mitarbeitende` | `apps/web/src/app/(core)/mitarbeitende/` | `apps/web/src/components/mitarbeitende/` |
| `/mitarbeitende/import` | `apps/web/src/app/(core)/mitarbeitende/import/` | `apps/web/src/components/import/` |
| `/dienstplanung` | `apps/web/src/app/(core)/dienstplanung/` | `apps/web/src/components/dienstplanung/` |
| `/tours` | `apps/web/src/app/(core)/tours/` | `apps/web/src/components/tours/` |
| `/tours/today` | `apps/web/src/app/tours/today/` | — |
| `/abrechnung` | `apps/web/src/app/(core)/abrechnung/page.tsx` | `apps/web/src/components/billing/` |
| `/abrechnung/offene-posten` | `apps/web/src/app/(core)/abrechnung/offene-posten/` | — |
| `/abrechnung/mahnwesen` | `apps/web/src/app/(core)/abrechnung/mahnwesen/` | — |
| `/kv` | `apps/web/src/app/(core)/kv/page.tsx`, `apps/web/src/app/(core)/kv/neu/` | `apps/web/src/components/kv/` |
| `/kv/[id]` | `apps/web/src/app/(core)/kv/[id]/` | — |
| `/kv/[id]/vertrag` | `apps/web/src/app/(core)/kv/[id]/vertrag/` | — |
| `/leistungsnachweise` | `apps/web/src/app/(core)/leistungsnachweise/page.tsx` | — |
| `/leistungsnachweise/[id]` | `apps/web/src/app/(core)/leistungsnachweise/[id]/` | — |
| `/vertraege` | `apps/web/src/app/(core)/vertraege/page.tsx` | — |
| `/vertraege/[id]` | `apps/web/src/app/(core)/vertraege/[id]/` | — |
| `/fahrtenbuch` | `apps/web/src/app/(core)/fahrtenbuch/page.tsx` | `apps/web/src/components/fahrtenbuch/` |
| `/fahrtenbuch/[id]` | `apps/web/src/app/(core)/fahrtenbuch/[id]/` | — |
| `/fahrtenbuch/new` | `apps/web/src/app/(core)/fahrtenbuch/new/` | — |
| `/fahrtenbuch/export` | `apps/web/src/app/(core)/fahrtenbuch/export/` | — |
| `/fuhrpark` | `apps/web/src/app/(core)/fuhrpark/` | — |
| `/reporting` | `apps/web/src/app/(core)/reporting/page.tsx` | `apps/web/src/components/reporting/` |
| `/reporting/umsatzvorschau` | `apps/web/src/app/(core)/reporting/umsatzvorschau/` | — |
| `/planning` | `apps/web/src/app/(core)/planning/` | `apps/web/src/components/planning/`, `apps/web/src/components/leistungsplanung/` |
| `/aufgaben` | `apps/web/src/app/(core)/aufgaben/` | — |
| `/mdk-vorbereitung` | `apps/web/src/app/(core)/mdk-vorbereitung/` | — |
| `/standorte` | `apps/web/src/app/(core)/standorte/` | `apps/web/src/components/nutzerverwaltung/` |
| `/verwaltung` | `apps/web/src/app/(core)/verwaltung/` | — |
| `/mandanten` | `apps/web/src/app/(core)/mandanten/` | — |
| `/holding/[holdingId]/mandanten` | `apps/web/src/app/(core)/holding/[holdingId]/mandanten/` | — |
| `/holding/[holdingId]/mandanten/neu` | `apps/web/src/app/(core)/holding/[holdingId]/mandanten/neu/` | — |
| `/profil` | `apps/web/src/app/(core)/profil/` | — |
| `/patients` | `apps/web/src/app/(core)/patients/` | — |
| `/settings/mein-pflegedienst` | `apps/web/src/app/(core)/settings/mein-pflegedienst/` | — |
| `/docs` | `apps/web/src/app/(core)/docs/` | — |
| `/einstellungen` | `apps/web/src/app/einstellungen/` | — |
| `/telefonassistenz` | `apps/web/src/app/(core)/telefonassistenz/` | `apps/web/src/components/telefonassistenz/` |
| `/telefonassistenz/tickets` | `apps/web/src/app/(core)/telefonassistenz/tickets/` | `apps/web/src/components/tickets/` |
| `/kim` | `apps/web/src/app/(core)/kim/` | `apps/web/src/components/kim/` |
| `/telefonassistenz` | `apps/web/src/app/(core)/telefonassistenz/` | `apps/web/src/components/telefonassistenz/` |
| `/telefonassistenz/tickets` | `apps/web/src/app/(core)/telefonassistenz/tickets/` | `apps/web/src/components/tickets/` |
| `/abrechnung/einreichen` | `apps/web/src/app/(core)/abrechnung/einreichen/` | — |

---

## C · Doku-Routen (Auth-geschützt — eigenes Layout)

| Route | Owned Files / Dirs |
|-------|--------------------|
| `/doku` | `apps/web/src/app/doku/page.tsx` |
| `/doku/[patientId]` | `apps/web/src/app/doku/[patientId]/page.tsx` |
| `/doku/[patientId]/assessments/[type]` | `apps/web/src/app/doku/[patientId]/assessments/` |
| `/doku/[patientId]/care-plan` | `apps/web/src/app/doku/[patientId]/care-plan/` |
| `/doku/[patientId]/medication` | `apps/web/src/app/doku/[patientId]/medication/` |
| `/doku/[patientId]/vitals` | `apps/web/src/app/doku/[patientId]/vitals/` |
| `/doku/[patientId]/wounds` | `apps/web/src/app/doku/[patientId]/wounds/` |
| `/doku/[patientId]/btm` | `apps/web/src/app/doku/[patientId]/btm/` |
| `/doku/[patientId]/sis` | `apps/web/src/app/doku/[patientId]/sis/` |
| `/doku/[patientId]/dnqp` | `apps/web/src/app/doku/[patientId]/dnqp/` |
| `/doku/[patientId]/expert/[standard]` | `apps/web/src/app/doku/[patientId]/expert/` |
| `/doku/[patientId]/visit-notes/[entryId]` | `apps/web/src/app/doku/[patientId]/visit-notes/` |
| `/doku/voice` | `apps/web/src/app/doku/voice/` |

**Shared Doku-Komponenten** (alle Doku-Subrouten nutzen diese — serialisieren):
- `apps/web/src/components/doku/`
- `apps/web/src/components/pflegedoku/`
- `apps/web/src/components/pflegeplanung/`
- `apps/web/src/components/biographie/`
- `apps/web/src/components/dementia/`
- `apps/web/src/components/organisms/assessments/`

---

## D · Billing- und Admin-Routen

| Route | Owned Files / Dirs |
|-------|--------------------|
| `/billing/overview` | `apps/web/src/app/billing/overview/` |
| `/billing/checkout` | `apps/web/src/app/billing/checkout/` |
| `/settings/billing` | `apps/web/src/app/settings/billing/` |
| `/dashboards/pdl-dashboard` | `apps/web/src/app/dashboards/pdl-dashboard/` |
| `/dashboards/pflegekraft-dashboard` | `apps/web/src/app/dashboards/pflegekraft-dashboard/` |
| `/admin` | `apps/web/src/app/(admin)/admin/page.tsx` |
| `/admin/arzte` | `apps/web/src/app/(admin)/admin/arzte/` |
| `/admin/gkv` | `apps/web/src/app/(admin)/admin/gkv/` |
| `/admin/icd10` | `apps/web/src/app/(admin)/admin/icd10/` |

---

## E · SHARED — Serialisierter Zugriff (NIEMALS parallel)

Diese Bereiche gehören **allen Routen** und werden serialisiert bearbeitet. Nie von zwei Agenten gleichzeitig ändern.

### Navigation & Layout (Höchste Priorität — CTO koordiniert)

| Datei / Verzeichnis | Warum kritisch |
|---------------------|----------------|
| `apps/web/src/components/organisms/navigation/Sidebar.tsx` | Globale Navigation — jede Route nutzt sie |
| `apps/web/src/components/organisms/navigation/TopBar.tsx` | Globale Navigation — jede Route nutzt sie |
| `apps/web/src/components/organisms/AppShell.tsx` | Wrapper für alle Core-Routen |
| `apps/web/src/components/organisms/navigation/` | Sidebar, TopBar, BottomTabBar, MobileDrawer — alle Routen |
| `apps/web/src/components/organisms/MobileDrawer.tsx` | Mobile-Navigation |
| `apps/web/src/app/(core)/layout.tsx` | Core-Gruppen-Layout |
| `apps/web/src/app/(admin)/layout.tsx` | Admin-Gruppen-Layout |
| `apps/web/src/app/layout.tsx` | Root-Layout |
| `apps/web/src/middleware.ts` | Auth-Middleware |
| `apps/web/brand-assets.lock.json` | Brand-Assets (falls vorhanden) |

### Design-System & globale Stile

| Datei / Verzeichnis | Warum kritisch |
|---------------------|----------------|
| `apps/web/src/components/ui/` | shadcn/Radix Design-System |
| `apps/web/src/components/atoms/` | Atomare Basis-Komponenten |
| `apps/web/src/components/molecules/` | Molekulare Basis-Komponenten |
| `apps/web/src/components/icons/` | Icon-Set |
| `apps/web/src/styles/` | Globale CSS-Variablen |
| `apps/web/src/globals.css` | Tailwind-Basis |

### Contexts & Providers

| Datei / Verzeichnis | Warum kritisch |
|---------------------|----------------|
| `apps/web/src/contexts/TenantContext.tsx` | Mandanten-State — alle Core-Routen |
| `apps/web/src/contexts/SubTenantContext.tsx` | Sub-Tenant-State — alle Core-Routen |
| `apps/web/src/contexts/DensityContext.tsx` | UI-Dichte — alle Core-Routen |
| `apps/web/src/components/providers/` | Globale Provider |

### Weitere Shared Bereiche

| Datei / Verzeichnis | Warum kritisch |
|---------------------|----------------|
| `apps/web/src/lib/` | Utilities, API-Clients |
| `apps/web/src/hooks/` | Globale React-Hooks |
| `apps/web/src/types/` | Globale TypeScript-Typen |
| `apps/web/src/components/organisms/SearchBar.tsx` | Globale Suche |
| `apps/web/src/components/organisms/UserMenu.tsx` | User-Menü in TopBar |
| `apps/web/src/components/support-chat/` | Support-Widget überall |
| `packages/` | Geteilte Packages (DB-Schema, Validierung) |

---

## F · Regeln für Agenten

### Beim Empfang eines Tasks

```
1. Route identifizieren: Welche Route betrifft der Task? (/klienten, /dashboard, ...)
2. Owned prüfen: Welche Dirs/Dateien gehören dieser Route? (Abschnitt A–D)
3. Shared prüfen: Berührt der Task Dateien aus Abschnitt E?
   → JA: CTO vor dem Edit informieren. Warten auf Freigabe.
   → NEIN: Direkt implementieren.
4. Off-Limits: Alle anderen Route-Dirs aus A–D sind tabu.
```

### Konflikterkennung

- Wenn zwei Agenten dieselbe Shared-Datei zeitgleich bearbeiten sollen → CTO legt Merge-Reihenfolge fest
- Besonders kritisch: `Sidebar.tsx`, `TopBar.tsx`, `AppShell.tsx`, `(core)/layout.tsx`
- Pattern aus GRAAAAAA-7771: Commit `53eff32b` hat `isExpanded: true` auf Sidebar zurückgesetzt und einen Board-approved Fix überschrieben — Ursache war paralleles Arbeiten ohne Koordination

### Ownership-Entscheidung bei Unklarheit

Ist eine Komponente nicht in dieser Liste? → Regel: Besitzt sie die Komponente die Route exklusiv (nur dort importiert)? Wenn ja: Route-owned. Wenn nein: Shared → CTO fragen.

---

## G · Backend API-Routen (BackendEngineer)

| API-Route | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `GET /api/v1/ik-nummern/check?ik={9-stellig}` | `apps/api/src/modules/holdings/routes/holdings.ts` | `holding_admin` or `admin` |
| `POST /api/v1/holdings/:holdingId/mandanten` | `apps/api/src/modules/holdings/routes/holdings.ts` | `holding_admin` or `admin` |
| `GET /api/v1/holdings` | `apps/api/src/modules/holdings/routes/holdings.ts` | Authenticated |
| `POST /api/v1/holdings` | `apps/api/src/modules/holdings/routes/holdings.ts` | `admin` |
| `PATCH /api/v1/holdings/:id` | `apps/api/src/modules/holdings/routes/holdings.ts` | `holding_admin` or `admin` |
| `GET /api/v1/holdings/:id/tenants` | `apps/api/src/modules/holdings/routes/holdings.ts` | Holding member |
| `POST /api/v1/holdings/:id/tenants` | `apps/api/src/modules/holdings/routes/holdings.ts` | `admin` |
| `DELETE /api/v1/holdings/:id/tenants/:tenantId` | `apps/api/src/modules/holdings/routes/holdings.ts` | `admin` |

### KI-Agent-Status API (GRAAAAAA-14418)

| API-Route | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `GET /api/v1/settings/tenant/agents` | `apps/api/src/modules/stammdaten/routes/tenant-agents.ts` | Authenticated |
| `PATCH /api/v1/settings/tenant/agents` | `apps/api/src/modules/stammdaten/routes/tenant-agents.ts` | Authenticated |

**Schema:** `packages/db/src/schema/tenant_config.ts` (agentsEnabled column)

### Qualifikationskatalog (GRAAAAAA-14991)

| API-Route | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `GET /api/v1/qualifikationskatalog` | `apps/api/src/modules/stammdaten/routes/qualifikationskatalog.ts`, `apps/api/src/modules/stammdaten/services/qualifikationskatalog.ts` | Authenticated |

**Schema:** `packages/db/src/schema/qualifikationskatalog.ts`

### Staff / Mitarbeitenden-API (GRAAAAAA-14421)

| API-Route | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `GET /api/v1/staff` | `apps/api/src/modules/stammdaten/routes/staff.ts` | Authenticated |
| `POST /api/v1/staff` | `apps/api/src/modules/stammdaten/routes/staff.ts` | Authenticated |
| `GET /api/v1/staff/:id` | `apps/api/src/modules/stammdaten/routes/staff.ts` | Authenticated |
| `PATCH /api/v1/staff/:id` | `apps/api/src/modules/stammdaten/routes/staff.ts` | Authenticated |
| `PUT /api/v1/staff/:id/availability` | `apps/api/src/modules/stammdaten/routes/staff.ts` | Authenticated |
| `DELETE /api/v1/staff/:id` | `apps/api/src/modules/stammdaten/routes/staff.ts` | Authenticated |

**Service:** `apps/api/src/modules/stammdaten/services/staff.ts`

**Schema:** `packages/db/src/schema/staff.ts`

### Users API / Role-Shortcode-Lib (GRAAAAAA-14995)

| API-Route / File | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `GET /api/v1/users` | `apps/api/src/modules/users/routes/list-users.ts` | Authenticated |
| `GET /api/v1/users/me` | `apps/api/src/modules/users/routes/me.ts` | Authenticated |
| `GET /api/v1/users/me/staff` | `apps/api/src/modules/users/routes/me.ts` | Authenticated |
| `PATCH /api/v1/users/:id/roles` | `apps/api/src/modules/users/routes/update-user-roles.ts` | `admin` |
| Role-Shortcode-Lib | `apps/api/src/lib/role-shortcode.ts` | Shared |

### Leistungsplanung API (GRAAAAAA-12249 / GRAAAAAA-12251 / GRAAAAAA-12841)

| API-Route | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `GET /v1/patients/:patientId/leistungsplanung` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `POST /v1/patients/:patientId/leistungsplanung` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `PATCH /v1/patients/:patientId/leistungsplanung/:planId` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `GET /v1/patients/:patientId/leistungsplanung/:planId/budget-summary` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `GET /v1/patients/:patientId/leistungsplanung/:planId/unverplante` | `apps/api/src/modules/leistungsplanung/routes/unverplante-leistungen.routes.ts` | Authenticated |
| `POST /v1/patients/:patientId/leistungsplanung/:planId/unverplante` | `apps/api/src/modules/leistungsplanung/routes/unverplante-leistungen.routes.ts` | Authenticated |
| `DELETE /v1/patients/:patientId/leistungsplanung/:planId/unverplante/:id` | `apps/api/src/modules/leistungsplanung/routes/unverplante-leistungen.routes.ts` | Authenticated |
| `PATCH /v1/patients/:patientId/leistungsplanung/:planId/unverplante/:id/reorder` | `apps/api/src/modules/leistungsplanung/routes/unverplante-leistungen.routes.ts` | Authenticated |
| `GET /v1/patients/:patientId/leistungsplanung/:planId/budget-live` | `apps/api/src/modules/leistungsplanung/routes/unverplante-leistungen.routes.ts` | Authenticated |
| `GET /v1/patients/:patientId/leistungsplanung/:planId/einsatz-assignments` | `apps/api/src/modules/leistungsplanung/routes/einsatz-assignments.routes.ts` | Authenticated |
| `PUT /v1/patients/:patientId/leistungsplanung/:planId/einsatz-assignments` | `apps/api/src/modules/leistungsplanung/routes/einsatz-assignments.routes.ts` | Authenticated |
| `POST /v1/patients/:patientId/leistungsplanung/:planId/kv` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `POST /v1/patients/:patientId/leistungsplanung/:planId/pflegevertrag` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `POST /v1/patients/:patientId/leistungsplanung/:planId/signature-upload` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `GET /api/sign/:token` | `apps/api/src/modules/leistungsplanung/` | Public |
| `POST /api/sign/:token/confirm` | `apps/api/src/modules/leistungsplanung/` | Public |
| `GET /v1/patients/:patientId/kostentraeger-eigenanteil` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `POST /v1/patients/:patientId/kostentraeger-eigenanteil` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `PATCH /v1/patients/:patientId/kostentraeger-eigenanteil/:id` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `DELETE /v1/patients/:patientId/kostentraeger-eigenanteil/:id` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `GET /v1/companies/:companyId/leistungsplanung-config` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `PUT /v1/companies/:companyId/leistungsplanung-config` | `apps/api/src/modules/leistungsplanung/` | Authenticated |
| `POST /v1/patients/:patientId/leistungsplanung/:planId/ai-optimize` | `apps/api/src/modules/leistungsplanung/` | Authenticated |

### Klienten-Detail Leistungsplanung API (GRAAAAAA-12841)

| API-Route | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `GET /api/klienten/:id/leistungsplanung` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `POST /api/klienten/:id/leistungsplanung` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `PATCH /api/klienten/:id/leistungsplanung/:einsatzId` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `DELETE /api/klienten/:id/leistungsplanung/:einsatzId` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `POST /api/klienten/:id/leistungsplanung/:einsatzId/clone` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `POST /api/klienten/:id/leistungsplanung/:einsatzId/positionen` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `PATCH /api/klienten/:id/leistungsplanung/:einsatzId/positionen/:posId` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `DELETE /api/klienten/:id/leistungsplanung/:einsatzId/positionen/:posId` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `GET /api/klienten/:id/budgets` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `POST /api/klienten/:id/kostenvoranschlag` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |
| `GET /api/klienten/:id/kostenvoranschlaege` | `apps/api/src/modules/leistungsplanung/routes/klienten-lp.routes.ts` | Authenticated |

**Service:** `apps/api/src/modules/leistungsplanung/services/KlientenLpService.ts`

**Service Layer:** `apps/api/src/modules/leistungsplanung/services/`

**Schema:** `packages/db/src/schema/leistungsplanungen.ts`, `packages/db/src/schema/einsaetze.ts`, `packages/db/src/schema/pflegedienst_block_config.ts`, `packages/db/src/schema/kostentraeger_eigenanteil.ts`

### eLNW & EDIFACT (Bundles)

| API-Route | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `POST /api/v1/billing/bundles/generate` | `apps/api/src/modules/billing/routes/elnw.ts` | Authenticated |
| `GET /api/v1/billing/bundles` | `apps/api/src/modules/billing/routes/elnw.ts` | Authenticated |
| `GET /api/v1/billing/bundles/:id` | `apps/api/src/modules/billing/routes/elnw.ts` | Authenticated |

**Service Layer:** `apps/api/src/modules/billing/services/edifact-encoder.ts`, `apps/api/src/modules/billing/services/elnw-bundle-builder.ts`

**Schema:** `packages/db/src/schema/elnw_bundles.ts`

### TI / KIM API (GRAAAAAA-9352 / GRAAAAAA-12295)

| API-Route | Owned Module / Files | RBAC |
|-----------|---------------------|------|
| `GET /api/v1/ti/kim/inbox` | `apps/api/src/modules/ti/routes/kim.ts` | Authenticated |
| `POST /api/v1/ti/kim/send` | `apps/api/src/modules/ti/routes/kim.ts` | Authenticated |
| `GET /api/v1/ti/kim/sent` | `apps/api/src/modules/ti/routes/kim.ts` | Authenticated |

**Service:** `apps/api/src/modules/ti/services/kim.service.ts`

**Gateway Adapters:** `apps/api/src/modules/ti/gateway/`:
- `ti-gateway.interface.ts` — Adapter interface
- `stub.adapter.ts` — Active default (503 until TI partner configured)
- `mock.adapter.ts` — PoC/test mock (simulates successful delivery)
- `smtp-kim.adapter.ts` — Real SMTP-over-TI adapter (active when `KIM_SMTP_HOST` set)

**Schema:** `packages/db/src/schema/ti_kim_nachrichten.ts`, `packages/db/src/schema/ti_einrichtungen.ts`

---

## H · Versionierung

Dieses Dokument muss aktualisiert werden wenn:
- Eine neue Route hinzugefügt wird
- Eine Route gelöscht oder umbenannt wird
- Neue geteilte Komponenten entstehen

**Owner:** CTO · **Letzte Aktualisierung:** 2026-07-11 (GRAAAAAA-11578)
