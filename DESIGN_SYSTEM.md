# AIvio Design System

Complete design system for mobile-first ambulante Pflege app. All components follow WCAG 2.1 AA standards with accessible touch targets and dark mode support.

## Brand Identity

### Logo (updated 2026-05-09, GRAAAAAA-1140)

- **Current:** Pure AIvio wordmark — blue (#2563EB), three sparkle stars on the left
- **File:** `/public/logo.png` (74KB PNG)
- **Previous:** AIvio + "HEALTHCARE Pflegedienste" subline — removed per brand simplification
- **Alt text:** `"AIvio"` (no subline)
- **Usage:** `<Logo />` atom component — renders `/logo.png` via `<img>`
- **Don't:** Add "Healthcare" or "Pflegedienste" text alongside the wordmark logo

## Design Tokens

### Colors (from GRAAAAAA-92 specs)

- **Primary:** #2563EB (Trust, Medical)
- **Secondary:** #10B981 (Care, Wellness)
- **Accent:** #F59E0B (Alert, Attention)
- **Success:** #34D399 (Complete)
- **Error:** #EF4444 (Error)
- Full palette with light/dark variants (50-950)

### Typography

- **H1:** 20px, bold, 32px line-height
- **H2:** 18px, semibold, 28px line-height
- **H3:** 16px, semibold, 24px line-height
- **Body-LG:** 16px, regular, 24px line-height
- **Body:** 14px, regular, 20px line-height
- **Caption:** 12px, regular, 16px line-height

### Spacing System (4pt base unit)

- xs: 4px, sm: 8px, md: 12px, lg: 16px
- 6: 24px, 8: 32px, 12: 48px

### Touch Targets

- **Minimum:** 44×44pt (WCAG 2.5.5)
- **Cards/Tasks:** 60×80pt (optimized for gloved use)
- All interactive elements meet these minimums

### Border Radius

- xs: 4px, sm: 8px, md: 12px, lg: 16px, xl: 20px

## Components

### Atoms

```
Button.tsx
  - Variants: primary, secondary, danger, ghost
  - Sizes: sm (32px), md (44px), lg (48px)
  - States: normal, hover, active, disabled, loading

Badge.tsx
  - Variants: default, success, error, warning, info
  - Sizes: sm, md
  - Use for labels, tags, status

StatusBadge.tsx
  - Status: draft, pending, complete, sync-pending, error
  - With indicator dot
  - For document/task status

Input.tsx
  - With label, helper text, error states
  - Touch-friendly (44pt height)
  - Dark mode support
```

### Molecules

```
Card.tsx
  - Base card component
  - CardHeader, CardContent, CardFooter sub-components
  - Hoverable and interactive variants
  - Rounded borders, shadows
```

## Mobile-First Implementation

### Responsive Breakpoints

- xs: 320pt (mobile)
- sm: 375pt (larger phone)
- md: 768pt (tablet)
- lg: 1024pt (desktop)
- xl: 1280pt (large desktop)

### Performance Targets

- **LCP:** < 2.5s
- **FID:** < 100ms
- **CLS:** < 0.1
- **Check-in:** < 3s end-to-end
- **API response:** < 500ms

### Dark Mode

- System-aware with `class` strategy
- All colors have dark variants
- Applied via `dark:` Tailwind prefix

## Usage

### Import Components

```typescript
import { Button, Badge } from "@/components";
import { Card, CardContent, CardFooter } from "@/components";
```

### Example: Care Task Card

```tsx
<Card interactive hoverable>
  <CardContent className="py-6">
    <div className="flex items-center justify-between">
      <div>
        <h3 className="text-h3 font-semibold">Patient: Maria</h3>
        <p className="text-caption text-slate-500">Grade III</p>
      </div>
      <StatusBadge status="pending" />
    </div>
  </CardContent>
</Card>
```

## Tailwind Configuration

All design tokens configured in `tailwind.config.ts`:

- Extended color palette with Aivio brand
- Custom font sizes matching typography system
- Touch target minimums
- Dark mode colors
- Custom shadows and transitions

## Next Steps

1. **Base Components:** ✅ Complete (Button, Badge, Input, StatusBadge, Card)
2. **Screen Components:** Create Pflegekraft app screens
   - Daily schedule dashboard
   - Tour detail & check-in
   - Care documentation form
3. **Forms & Validation:** Input with validation states, form patterns
4. **Modals & Dialogs:** Confirmation dialogs, forms
5. **Navigation:** Top nav, bottom tab bar
6. **Offline UI:** Sync status, queue indicators, error recovery
7. **Tests:** Vitest units, Playwright E2E with network throttling

## Reference

- Design specs: [GRAAAAAA-92](/GRAAAAAA/issues/GRAAAAAA-92)
- Offline infrastructure: Commit e35ec93
- Frontend prep plan: [GRAAAAAA-104](/GRAAAAAA/issues/GRAAAAAA-104)
