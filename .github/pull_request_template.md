## Beschreibung

<!-- Kurze Beschreibung der Änderungen und des zugehörigen GRAAAAAA-Issues -->

Fixes: <!-- GRAAAAAA-XXXX -->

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
- [ ] API-Contracts (Request/Response-Typen) sind abwärtskompatibel oder koordiniert mit FE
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
