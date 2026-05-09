# Billing Module Components (Abrechnungs-Modul)

Frontend components for SGB XI billing (NRW) — Part of Days 4-7 implementation.

## Component Hierarchy

```
screens/                    # Full-page screens (mobile-first, 1 screen per view)
├── service-recording.tsx    # Fast LK selection + 1-tap confirmation
├── billing-overview.tsx     # Month calendar with claim status + error badges
├── plausibility-cockpit.tsx # Error review + inline override workflow
└── dta-export-workflow.tsx  # Validate → Export → Download per Kostenträger

organisms/                  # Complex components (Form groups, data tables, etc.)
├── service-record-form.tsx  # LK picker + staff selector + date/time
├── billing-claim-table.tsx  # Sortable claims table with status filters
├── plausibility-table.tsx   # Error list with severity, LK, position links
└── dta-status-timeline.tsx  # Created → Validated → Submitted → Accepted/Rejected

molecules/                  # Reusable mid-level UI pieces
├── lk-select.tsx           # Leistungskomplex dropdown/search (frequently used LKs prioritized)
├── error-badge.tsx         # Error count badge (red/yellow/green based on severity)
├── claim-status-chip.tsx   # Color-coded claim status (draft/validated/submitted/etc.)
└── dta-export-button.tsx   # Download button + checksum verification

atoms/                      # Already defined in components/atoms/ (reuse existing)
└── (Button, Input, Card, etc. — no new atoms needed)
```

## Implementation Plan (Days 4-7)

### Day 4: Service Recording Screen

**Requirement:** Mobile-first, <3 seconds per service entry (per vision spec)

**Screen Layout:**

```
┌─────────────────────────┐
│ Quick LK Select         │  ← Most-used LKs (tap to expand)
├─────────────────────────┤
│ Staff: [Dropdown]       │  ← Auto-filled from context/session
├─────────────────────────┤
│ Date: [Today] [+/-]     │  ← Swipe/tap to change
├─────────────────────────┤
│ Time: [HH:MM] [Auto]    │  ← Auto-fill from geofencing
├─────────────────────────┤
│ [Confirm] [Cancel]      │  ← Biometric confirmation option
└─────────────────────────┘
```

**Components to implement:**

- `screens/service-recording.tsx` — Main screen logic + state mgmt
- `organisms/service-record-form.tsx` — Form structure
- `molecules/lk-select.tsx` — Fast LK picker
- API integration: `billingClient.createServiceRecord()` + confirmation

**API calls:**

- POST /v1/billing/service-records (create)
- PATCH /v1/billing/service-records/:id/confirm (staff confirmation)

---

### Day 5: Billing Overview Calendar

**Requirement:** Month view with claim status per patient, error counts

**Screen Layout:**

```
┌──────────────────────────────────┐
│ April 2026        [<] [>]        │
├──────────────────────────────────┤
│ Mo Tu We Th Fr Sa Su              │
│  1  2  3  4  5  6  7             │
│[1]A [2]B [3]- [4]A [5]- [6]B [7]-│  ← A=ok, B=pending, -=no claims, ⚠=errors
│  ...calendar grid with color-coded status...
├──────────────────────────────────┤
│ Patients with Errors (Filter)    │
│ [Patient 1: 3 errors]            │ ← Tap to view plausibility cockpit
│ [Patient 2: 1 error]             │
└──────────────────────────────────┘
```

**Components to implement:**

- `screens/billing-overview.tsx` — Calendar + period selector
- `organisms/billing-claim-table.tsx` — Patient list with error counts
- `molecules/claim-status-chip.tsx` — Status badge (✅, ⏳, ❌, ⚠)
- `molecules/error-badge.tsx` — Error count display

**API calls:**

- GET /v1/billing/claims (list all claims for period)
- GET /v1/billing/claims/:id/plausibility (error counts)
- GET /v1/billing/dashboard (KPI summary)

---

### Day 6: Plausibility Cockpit

**Requirement:** Error review + override workflow with audit trail

**Screen Layout:**

```
┌──────────────────────────────────┐
│ Claim Errors (X/Y resolved)      │
├──────────────────────────────────┤
│ Error | Severity | LK  | Patient │
├──────────────────────────────────┤
│ Double day | 🔴 error | LK01 | P1 │ ← Tap to expand
│  override reason: [__________]   │
│  [Approve Override] [Discard]    │
├──────────────────────────────────┤
│ LK incompatible | 🟡 warning| LK02| ← Dismissible warnings
│  [Auto-resolve] [Manual override]│
├──────────────────────────────────┤
│ [Close Period] [Validate Again]  │
└──────────────────────────────────┘
```

**Components to implement:**

- `screens/plausibility-cockpit.tsx` — Main cockpit logic
- `organisms/plausibility-table.tsx` — Error table with inline actions
- API integration: error resolution workflow

**API calls:**

- GET /v1/billing/claims/:id/plausibility (list errors)
- POST /v1/billing/claims/:id/plausibility/:resultId/resolve (override with reason)
- POST /v1/billing/claims/:id/validate (re-validate after overrides)

---

### Day 7: DTA Export Workflow + Testing

**Requirement:** Per-Kostenträger validation, export, download, status tracking

**Screen Layout:**

```
┌──────────────────────────────────┐
│ DTA Export (April 2026)          │
├──────────────────────────────────┤
│ [AOK Nordwest] (IK: 680111111)   │
│ Status: ✅ Validated             │
│ [Export] → DTA_680111111_202604  │
├──────────────────────────────────┤
│ [DAK] (IK: 680222222)            │
│ Status: ⏳ Pending validation    │
│ [Validate] [Export]              │
├──────────────────────────────────┤
│ Submission Timeline:             │
│ ✅ 2026-04-28 Exported           │
│ 📤 Sending...                    │
│ ⏳ Awaiting response              │
│ ✅ 2026-04-29 Accepted           │
└──────────────────────────────────┘
```

**Components to implement:**

- `screens/dta-export-workflow.tsx` — DTA workflow orchestration
- `organisms/dta-status-timeline.tsx` — Submission status tracker
- `molecules/dta-export-button.tsx` — Export + download
- Playwright E2E tests for full workflow

**API calls:**

- POST /v1/billing/claims/:id/validate (validate claim)
- POST /v1/billing/claims/:id/export-dta (generate DTA)
- GET /v1/billing/dta-files/:id/download (download file)

---

## Testing Strategy

### Unit Tests

- Component rendering (vitest + React Testing Library)
- Form validation logic
- Status badge color logic
- Date/time formatting

### E2E Tests (Playwright)

- Service recording flow (create + confirm)
- Billing period close (period selection → claim generation)
- Plausibility error resolution (error found → override → re-validate)
- DTA export (validate → generate → download)

### Manual Testing Checklist

- [ ] Service recording on mobile (Tap time <3s, handschuh-friendly buttons)
- [ ] Calendar loads without lag (1000+ patients OK?)
- [ ] Error badge auto-updates after override
- [ ] DTA file downloads with correct checksum
- [ ] Offline service records sync on reconnect

---

## Data Flow

```
Service Recording
  ↓
POST /v1/billing/service-records
  ↓
PATCH /v1/billing/service-records/:id/confirm (staff signs)
  ↓
Period Close
  ↓
POST /v1/billing/periods/:year/:month/close
  ↓
Auto-generate BillingClaims (grouped by patient + kostenträger)
  ↓
Run all 8 plausibility rules
  ↓
If errors: POST /v1/billing/claims/:id/plausibility/:id/resolve (override)
  ↓
POST /v1/billing/claims/:id/validate (re-check)
  ↓
If no errors: POST /v1/billing/claims/:id/export-dta
  ↓
Generate DTA §302 file
  ↓
Download + Submit to Kostenträger
```

---

## Compliance Notes

- **Mobile-first**: Tap targets ≥44px, works with gloves
- **Offline support**: Service records queue locally, sync on reconnect
- **Accessibility**: WCAG 2.2 AA (labels, keyboard nav, color contrast)
- **NRW Compliance**: All 8 plausibility rules enforced before export
- **Audit trail**: All overrides logged with user ID + reason

---

## References

- Backend plan: [GRAAAAAA-19 Plan](/GRAAAAAA/issues/GRAAAAAA-19#document-plan)
- API client: `lib/api/billing.ts` (fully typed)
- Database schema: `packages/db/src/schema/billing_*.ts`
- Existing components: `components/{atoms,molecules,organisms,screens}` (reuse patterns)
