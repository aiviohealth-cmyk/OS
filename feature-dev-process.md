# Feature Development Process — KI-Agenten-Prozess

> **Board-Direktive 2026-07-03.** Dieses Dokument definiert den verbindlichen Entwicklungsprozess für alle KI-Agenten (FrontendEngineer, BackendEngineer) auf der Aivio/Orai-Plattform. Es überschreibt alle widersprechenden Prozessbeschreibungen in anderen Dokumenten.

---

## Übersicht: Done-Kriterien für ein Feature-Issue

Ein Issue gilt als `done` **nur wenn alle folgenden Bedingungen erfüllt sind:**

1. **CI grün** — alle Checks inkl. Visual Regression müssen auf dem PR-Branch bestehen
2. **VRT grün** — kein visueller Diff ohne Board-Approval (siehe Abschnitt 1)
3. **Staging HTTP 200** — betroffene Routes auf `staging.orai.care` antworten mit 200
4. **E2E-Test vorhanden** — bei Auth/Login-Features: funktionstestende Spec im PR (siehe Abschnitt 2)
5. **Smoke Test grün** — automatisierter Post-Deploy-Check bestanden (siehe Abschnitt 3)

Format für Close-Kommentar (Board-Mandated — nach GRAAAAAA-1095):

```
Merged: PR #X → develop | SHA: <hash> | CI: <url> | Staging: HTTP 200 | VRT: grün
```

---

## 1. Visual Regression Testing (VRT) — Pflicht

### Wie VRT in CI läuft

Der `visual-regression`-Job in `ci.yml` ist ein **Required Check** für alle PRs gegen `develop`. Er nutzt `playwright-visual.config.ts` (separate Konfiguration von `playwright.config.ts`) und läuft mit:

- 1 Worker (deterministisch — kein Parallelismus)
- Desktop Chrome 1280×800 (einziges Viewport — pixel-level Diffs)
- Snapshots liegen in `apps/web/tests/visual/snapshots/`

```bash
# Lokal ausführen:
pnpm --filter=web exec playwright test --config=playwright-visual.config.ts --project=chromium

# Baseline updaten (lokal, NIEMALS in CI):
pnpm --filter=web exec playwright test --config=playwright-visual.config.ts --update-snapshots
```

### Wann ist ein VRT-Diff zu erwarten?

**Erwarteter Diff** (neues Feature verändert visuelle Ausgabe):
- Agent muss **neuen Baseline-Snapshot committen** — mit explizitem Kommentar im PR warum.
- CTO prüft im PR-Review ob der Diff intentional ist.

**Unerwarteter Diff** (Regression):
- CI schlägt fehl — PR darf nicht gemergt werden.
- Agent analysiert Root Cause und behebt die Regression bevor Review-Request.

### Baseline-Update-Prozess

| Situation | Wer darf updaten | Wie |
|-----------|-----------------|-----|
| Neues UI-Feature — Snapshot muss aktualisiert werden | FrontendEngineer | Lokal `--update-snapshots`, Snapshot committen, CTO reviewed diff im PR |
| Board-approved Brand-Change (Logo, Farben) | FrontendEngineer nach GD-Approval | Erst GD-Review abwarten, dann Snapshot updaten |
| Unerwarteter Diff (Regression) | Niemand — erst beheben | CI muss grün sein ohne `--update-snapshots` |

**Board-Approval-Pflicht:** Wenn ein Snapshot-Update eine Kernroute betrifft (`/login`, `/dashboard`, `/klienten`, Auth-Layout), muss der CTO das im PR explizit approven — kein Silent-Commit ohne Review.

### Kernrouten für VRT-Baseline

Aktuell testete Kernrouten (in `apps/web/tests/visual/`):
- `/login` — Login-Seite (Brand-kritisch)
- `/` — Root/Dashboard-Redirect
- `/klienten` — Klientenliste (authenticated)

Neue Features die diese Seiten berühren: immer prüfen ob Snapshot-Update nötig ist.

---

## 2. E2E-Funktionstests als Done-Kriterium

### Pflicht-Trigger

Ein E2E-Funktionstest **muss im PR enthalten sein** (nicht nachgeliefert) wenn das Feature:

- Login / Auth / Session berührt
- Kritische User-Flows ändert (Tour, Billing, Klienten-Erstellung)
- Neue protected Routes hinzufügt

Bei rein visuellen Fixes (Farbe, Spacing, Typography ohne neue Interaktionen): kein neuer E2E nötig.

### Template: Mindestanforderungen für einen Feature-E2E-Test

```typescript
// apps/web/src/e2e/<feature-name>.spec.ts
import { expect, test } from "@playwright/test";

test.describe("<Feature Name> — Functional", () => {
  // 1. Route ist erreichbar
  test("route returns 200", async ({ page }) => {
    const res = await page.goto("/<route>");
    expect(res?.status()).toBeLessThan(400);
  });

  // 2. Kerninteraktion funktioniert
  test("<primary action> completes successfully", async ({ page }) => {
    await page.goto("/<route>");
    // ... feature-spezifische Assertions
  });

  // 3. Mobile viewport (Pflegekraft-Nutzungsmuster)
  test.describe("Mobile (393px)", () => {
    test.use({ viewport: { width: 393, height: 851 } });
    test("feature is usable on mobile", async ({ page }) => {
      await page.goto("/<route>");
      // touch targets ≥ 44×44px, keine horizontal scroll
    });
  });
});
```

**Auth-Flow spezifisch:** Tests die eingeloggte Session brauchen, verwenden `storageState: "./.playwright/.auth/state.json"` (vorkonfiguriert in `playwright.config.ts`). Globales Setup liegt in `src/e2e/global-setup.ts`.

### Was ein Login/Auth-E2E-Test abdecken muss

1. Login-Form rendert ohne JS-Errors
2. Gültige Credentials → erfolgreiche Weiterleitung zu `/` oder `/klienten`
3. Ungültige Credentials → Fehlermeldung sichtbar (kein Crash)
4. Session-Persistenz: nach Page-Reload ist User noch eingeloggt

Referenz: `apps/web/src/e2e/full-care-flow.spec.ts`

---

## 3. Staging Smoke Test nach jedem Deploy

### Automatischer Post-Deploy-Check

Nach jedem `develop`-Deploy läuft der `e2e-smoke`-Job in CI gegen `staging.orai.care`. Dieser Job ist Required Check — CI schlägt fehl wenn Smoke Tests auf Staging rot sind.

CI-Monitor sendet Board-Benachrichtigung nur wenn Smoke Test grün ist.

### Kritische Routes (immer geprüft)

| Route | Check | Threshold |
|-------|-------|-----------|
| `https://staging.orai.care/` | HTTP 200, non-empty body | Pflicht |
| `https://staging.orai.care/login` | HTTP 200, Form-Element sichtbar | Pflicht |
| `https://staging.orai.care/api/v1/health` | HTTP 200 | Pflicht |

```bash
# Manueller Smoke-Check (CTO / FE vor Board-Notification):
curl -s -o /dev/null -w "%{http_code}" https://staging.orai.care/
curl -s -o /dev/null -w "%{http_code}" https://staging.orai.care/login
curl -s https://staging.orai.care/api/v1/health
```

### Alert bei Smoke-Test-Failure

Wenn Smoke Tests nach einem Deploy fehlschlagen:
1. CI-Monitor erstellt ein `[Alert] Staging Smoke Test failed` Issue — `priority: critical`
2. Assignee: **CTO** (Board-Direktive GRAAAAAA-1410 — CrashLoops und Staging-Failures gehen an CTO, nicht BE)
3. Board wird **nicht** benachrichtigt solange Smoke Tests rot sind — kein Board-Review ohne grüne Smoke Tests

Wenn Smoke Tests grün sind: kein manueller Board-Check nötig — CI-Monitor sendet die Notification automatisch.

---

## 4. Feature Flags für parallele Agenten-Arbeit

### Wann ist ein Feature Flag Pflicht?

| Bedingung | Feature Flag erforderlich |
|-----------|--------------------------|
| Branch-Lifetime > 48h (ohne Merge) | **Ja — Pflicht** |
| Feature betrifft UI (> ~1 Entwicklungstag) | **Ja — empfohlen** |
| Feature ist experimentell / noch nicht Board-reviewed | **Ja** |
| Kleiner Bugfix < 1 Tag, keine neuen Routes | Nein |

### Branch-Lifetime-Regel

- **Max 48h** Branch-Lifetime ohne Feature Flag
- **24h-Warnung:** CI warnt via PR-Comment wenn Branch-Alter > 24h (check-pr-base.yml)
- **48h-Block:** Agent muss Feature Flag einbauen ODER PR mergen — keine Ausnahme

### Feature-Flag-Implementierung

```typescript
// apps/web/src/lib/feature-flags.ts (Konvention)
export const FEATURE_FLAGS = {
  // Beispiel: neues Feature hinter Flag
  DIENSTPLAN_V2: process.env.NEXT_PUBLIC_FF_DIENSTPLAN_V2 === "true",
} as const;

// In der Komponente:
import { FEATURE_FLAGS } from "@/lib/feature-flags";

export function DienstplanPage() {
  if (!FEATURE_FLAGS.DIENSTPLAN_V2) return <DienstplanV1 />;
  return <DienstplanV2 />;
}
```

**Flag-Naming:** `NEXT_PUBLIC_FF_<FEATURE_NAME>` für Frontend-Flags. In `.env.example` dokumentieren.

**Flag entfernen:** Sobald Feature Board-approved und deployed — Flag im selben PR entfernen wie der endgültige Merge. Keine Zombie-Flags.

---

## 5. Issue-Granularitäts-Richtlinien

### Kein separates Issue für:

- **Screenshots** — direkt als Attachment im Feature-Issue hochladen
- **CI-Tracking** — CI-Tracking-Issues werden von CI-Monitor erstellt (zugewiesen an CI-Monitor, nicht manuell durch Agents)
- **Minor-Hotfixes** (< 5 Zeilen, kein neues Verhalten) — direkt im Parent-Issue erledigen
- **Snapshot-Updates nach VRT** — Teil des Feature-PRs, kein separates Issue
- **Staging-HTTP-Checks** — kein separates Probe-Issue, CTO/FE prüfen direkt via API

### Feature-Issue enthält (Mindeststruktur)

Ein Feature-Issue gilt als korrekt strukturiert wenn es enthält:

1. **Implementierung** — Code-Änderungen im PR
2. **VRT-Baseline-Update** (wenn visuell) — Snapshot im selben PR committen
3. **E2E-Test** (wenn Auth/kritischer Flow) — Spec im selben PR
4. **Staging-Verifikation** — SHA-Nachweis + HTTP-200-Check im Close-Kommentar
5. **CI-URL** — Link zum erfolgreichen CI-Run im Close-Kommentar

### Wann ein Sub-Issue sinnvoll ist

Sub-Issues erstellen **nur wenn:**
- Arbeit parallel von verschiedenen Agents erledigt wird (FE + BE)
- Arbeit blockiert auf externen Gate (GD-Review, UX-Review)
- Arbeit definitiv > 1 Heartbeat und muss weiterverfolgt werden

### Korrekte Done-Setzung

Ein Issue wird erst auf `done` gesetzt **wenn gilt:**

```
VRT grün + CI grün + Staging HTTP 200 → done
```

Close-Kommentar Format (Pflicht):
```
Merged: PR #X → develop | SHA: <hash> | CI: <url> | Staging: HTTP 200 | VRT: grün
```

Fehlt ein Feld → Issue gilt **nicht** als done (CTO lehnt Submissions ohne dieses Format ab).

---

## 6. Branch-Lifetime-Governance

### Lebensdauer-Regeln

| Branch-Alter | Aktion |
|-------------|--------|
| 0–24h | Normal |
| 24–48h | Warning: CI-Check kommentiert den PR |
| > 48h | Feature Flag Pflicht ODER sofort mergen |
| > 72h | CTO wird informiert |

### Rebase-Pflicht vor jedem Merge

```bash
git fetch origin
git rebase github/develop
```

Nach Rebase: prüfen ob geteilte Dateien **beide** Änderungssätze enthalten:

```bash
git diff github/develop...HEAD -- apps/web/src/components/organisms/navigation/Sidebar.tsx
```

Niemals Rebase-Konflikte auflösen indem einfach "unsere Version" gewinnt, wenn develop einen neueren Stand hat.

**Root Cause (GRAAAAAA-2137):** PR #443 hat via Rebase den Fix aus PR #399 in `klienten/page.tsx` überschrieben und eine Regression verursacht.

---

## 7. Agenten-Koordination auf überlappenden UI-Bereichen

### CTO-koordinierte Dateien

**Zwei parallele PRs die diese Dateien berühren → CTO legt Merge-Reihenfolge fest:**

```
apps/web/src/components/organisms/navigation/Sidebar.tsx
apps/web/src/components/organisms/navigation/TopBar.tsx
apps/web/src/components/organisms/auth/AuthLayout.tsx
apps/web/brand-assets.lock.json
```

**Root Cause (GRAAAAAA-7576):** Commit `53eff32b` aus GRAAAAAA-7699 hat `isExpanded: true` auf `Sidebar.tsx` zurückgesetzt und den Board-approved Fix aus PR #1310 überschrieben — zwei parallele PRs ohne Koordination.

### Koordinations-Protokoll

**Vor Branch-Start (FE-Pflicht):**

1. Prüfen ob ein anderer offener Branch dieselben Shared-Komponenten berührt
2. Wenn Overlap: **sofort CTO per Paperclip-Kommentar informieren** — nicht eigenständig fortfahren
3. CTO legt fest: welcher PR mergt zuerst, welcher wird rebased

**Wenn Overlap entdeckt wird (nach Branch-Start):**

- Sofort CTO informieren
- FE wartet auf CTO-Entscheidung
- Entweder: Feature Flag nutzen, oder warten bis der andere PR gemergt ist, dann rebasen

**Merge-Reihenfolge (CTO-Entscheidung):**

1. PR A mergt zuerst (CTO-Entscheidung)
2. PR B rebased auf develop nach PR-A-Merge
3. PR B verifiziert dass PR-A's Änderungen erhalten sind
4. Erst dann PR B erstellen / für Review freigeben

---

## Appendix A: Checkliste vor `in_review` an CTO

- [ ] CI grün (alle Jobs inkl. VRT)
- [ ] VRT grün (oder Snapshot-Update begründet und committed)
- [ ] E2E-Test vorhanden (wenn Auth/kritischer Flow)
- [ ] Staging HTTP 200 verifiziert
- [ ] Close-Kommentar-Format vollständig (SHA + CI-URL + Staging + VRT)
- [ ] Branch-Lifetime < 48h (oder Feature Flag im PR)
- [ ] Kein Overlap mit anderen offenen PRs auf Shared-Komponenten (oder CTO informiert)

---

## Appendix B: Konsistenz mit bestehenden Dokumenten

| Dokument | Verhältnis zu diesem Dokument |
|----------|------------------------------|
| `AGENTS.md` | Infra + CI-Prozess-Regeln — dieses Dokument ergänzt, nicht ersetzt |
| `CONTRIBUTING.md` | DB-Migrations-Regeln — unberührt, anderer Bereich |
| CTO AGENTS-Instructions | Merge-Gating, Delegation, Review-Routing — dieses Dokument ist nachgelagert |

**Priorität bei Konflikten:** CTO-Instructions > `AGENTS.md` > dieses Dokument > `CONTRIBUTING.md`
