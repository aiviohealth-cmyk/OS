# Brand Guide CSS Token Specification

Source of truth for CI brand compliance checks. Update this file when the Brand Guide
changes a token value; the CI `bg-compliance` job will catch any drift between this spec
and the deployed CSS.

Spec version: v1.0.17

---

## Kap.02 — Core Brand Colors

--brand-ink: #0a0a0f
--brand-slate: #1a1a2e
--brand-mist: #f5f7fa
--brand-blue: #0066cc
--color-blue-600: #0066cc
--color-success: #10b981
--status-success: #10b981
--color-danger: #dc2626
--color-warning: #f59e0b
--color-info: #2563eb

## Kap.02 — Dark Mode Surface Tokens

--surface-base-dark: #0a0a0f
--surface-raised-dark: #15151c
--surface-overlay-dark: #1f1f28
--surface-sunken-dark: #050508
--text-primary-dark: #f0f2f5

## Kap.02 — Surface Tokens

--surface-page: #f9fafb

## Kap.04 — Gray Scale

--white: #ffffff
--gray-50: #f9fafb
--gray-100: #f3f4f6
--gray-200: #e5e7eb
--gray-300: #d1d5db
--gray-400: #9ca3af
--gray-500: #6b7280
--gray-600: #4b5563
--gray-700: #374151
--gray-800: #1f2937
--gray-900: #111827

## Kap.09 — Border Radius Scale

--radius-sm: 4px
--radius-md: 6px
--radius-lg: 8px
--radius-xl: 10px
--radius-2xl: 16px
--radius-full: 9999px
--ai-border-radius: 10px

## Kap.13 — Elevation (rgba shadow values — frequently wrong in GD reviews)

--elev-0: none
--elev-1: 0 1px 2px rgba(10, 10, 15, 0.05)
--elev-2: 0 4px 12px rgba(10, 10, 15, 0.08)

## Kap.22H — Status Pill Colors (Statuspillen)

--status-active-bg: #10b981
--status-active-text: #ffffff
--status-active-border: #10b981
--status-inactive-bg: #e5e7eb
--status-inactive-text: #374151
--status-inactive-border: #e5e7eb
--status-live-bg: #10b981
--status-live-text: #ffffff
--status-live-border: #10b981
--status-conflict-bg: #ef4444
--status-conflict-text: #ffffff
--status-conflict-border: #ef4444

## Kap.27 — Density Mode Defaults (comfortable)

--row-height: 40px
--row-padding-y: 10px
--row-font-size: 14px
--row-gap: 8px
--density-row-height-compact: 32px
--density-row-height-default: 56px

## Kap.32 — Motion Tokens

--motion-fast: 120ms
--motion-base: 200ms
--motion-slow: 320ms
--motion-stage: 500ms
--motion-active: 1400ms
--motion-ambient: 2400ms
