## Beschreibung

<!-- Kurze Beschreibung der Änderungen und des zugehörigen GRAAAAAA-Issues -->

Fixes: <!-- GRAAAAAA-XXXX -->

## API-Response-Shape-Änderung (Pflichtfeld, GRAAAAAA-14851)

Ändert dieser PR die Response-Struktur eines bestehenden API-Endpoints (neue/entfernte/umbenannte Felder, Typ-Änderungen, Nesting-Änderungen)?

- [ ] Nein
- [ ] Ja — Details unten ausfüllen

<!-- Nur bei "Ja" ausfüllen: -->
- **Betroffener Endpoint(s):** <!-- z.B. GET /api/clients/:id -->
- **Shape-Änderung:** <!-- alt → neu, konkret -->
- **Co-geänderte Consumer:** <!-- alle FE-Komponenten / anderen BE-Module, die diesen Endpoint konsumieren und in diesem PR mit-angepasst wurden -->
- [ ] Alle bekannten Consumer sind im selben PR (oder einem verlinkten Companion-PR) mit-geändert
- [ ] OpenAPI-Spec aktualisiert, falls für diesen Endpoint vorhanden
- [ ] CTO ist im PR-Beschreibungstext oben explizit auf die Shape-Änderung hingewiesen — Shape-Changes durchlaufen unabhängig vom sonstigen Review-Flow immer einen expliziten CTO-Check vor Merge

## Checkliste (vor Merge)

### Pflicht für alle PRs

- [ ] Branch ist **rebased auf aktuelles `develop`** (`git fetch && git rebase origin/develop`)
- [ ] CI ist **grün** (Lint, TypeCheck, Tests)
- [ ] Keine `.env`-Dateien committed

### Für Frontend-Änderungen (UI/Visual)

- [ ] Staging verified via Screenshot oder persönliche Inspektion auf `staging.orai.care`
- [ ] Alle visuellen Bugs aus dem Issue-Ticket auf Staging **sichtbar behoben** (nicht nur "Code geändert")
- [ ] Keine Regressions in verwandten UI-Bereichen geprüft
- [ ] Nach Board-Staging-Abnahme: VRT-Baselines aktualisiert (`./scripts/update-vrt-baselines.sh`) und als separater PR gemergt **bevor** weitere Feature-PRs gemergt werden

### Für Backend-Änderungen

- [ ] Neue Datenbankmigrationen sind idempotent (`IF NOT EXISTS`, `IF EXISTS`)
- [ ] API-Response-Shape-Änderung oben deklariert (siehe Pflichtfeld) — auch wenn "Nein"
- [ ] RLS-Policies (Row Level Security) sind geprüft wenn Tenant-Daten betroffen

### Für Merge-kritische Komponenten

Falls dieser PR eine der folgenden Komponenten berührt → CTO vorab informieren:

- `Sidebar.tsx`, `TopBar.tsx`, `AuthLayout.tsx`
- `brand-assets.lock.json`
- Datenbankmigrationen (Schema-Änderungen)
- CI/CD Workflows

## Staging-Verifikation

<!-- Nach Staging-Deploy ausfüllen: -->
- SHA auf Staging: <!-- commit sha -->
- Staging-Route getestet: <!-- z.B. https://staging.orai.care/mandanten -->
- HTTP Status: <!-- 200 ✓ -->
