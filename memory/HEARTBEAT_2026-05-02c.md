---
name: Heartbeat 2026-05-02c — eLNW Modul done
description: GRAAAAAA-696 eLNW via KIM vollständig implementiert und gemerkt als done
type: project
---

GRAAAAAA-696 (eLNW – Elektronischer Leistungsnachweis via KIM) abgeschlossen.

**Why:** Gesetzliche Pflicht ab 1. Dezember 2026. Beta August 2026, Prod Oktober 2026.

**How to apply:** Modul unter `apps/api/src/modules/ti/` verfügbar. DB-Migration 0026 angewendet. Nächster Schritt: echte GKV-DTA §105 Spezifikation gegen den Generator prüfen, sobald TI-Gateway-Partner feststeht.

### Geliefert

- `packages/db/src/schema/elw_records.ts` + `elw_transmissions.ts` (bytea via customType)
- `migrations/0026_elw_module.sql` (direkt angewendet via raw SQL, nicht via Drizzle-Journal)
- `modules/ti/elw/dta-generator.ts` — GKV-DTA §105 Builder + Response-Parser
- `modules/ti/elw/kim-elw-processor.ts` — Inbound KIM Processor
- `modules/ti/services/elw.service.ts` — ElwService
- `modules/ti/routes/elw.ts` — 9 Endpunkte
- `modules/ti/__tests__/elw.test.ts` — 27/27 Tests grün

### Offene Punkte

- GKV-DTA §105 Spec beschaffen (GKV-Spitzenverband)
- TI-Gateway-Partner konfigurieren (GRAAAAAA-693 Voraussetzung)
- KIM-Inbox-Scheduler für 15-min-Polling aufsetzen
