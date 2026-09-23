# Domain Map — aivio Health Platform

> **Zweck:** Kanonische Referenz aller Module, Entitäten, API-Endpunkte und Cross-Modul-Datenflüsse.
> Bevor ein Agent eine neue Entität, einen neuen Endpunkt oder ein neues Datenbankschema implementiert,
> MUSS er dieses Dokument konsultieren. Siehe [Agent-Discovery-Protokoll](#agent-discovery-protokoll).
>
> **Letzte Aktualisierung:** 2026-09-21
> **Owner:** CTO

---

## Inhaltsverzeichnis

1. [Systemübersicht](#1-systemübersicht)
2. [Modul-Registry](#2-modul-registry)
3. [Entitäten-Ownership (Single Source of Truth)](#3-entitäten-ownership)
4. [Cross-Modul-Datenflüsse](#4-cross-modul-datenflüsse)
5. [API-Endpunkte je Modul](#5-api-endpunkte)
6. [Shared Reference Data](#6-shared-reference-data)
7. [Agent-Discovery-Protokoll](#7-agent-discovery-protokoll)
8. [Feature-Registry-Prozess](#8-feature-registry-prozess)
9. [Board-bestätigte Domänenentscheidungen](#9-board-bestätigte-domänenentscheidungen)
10. [Weitere Designprinzipien aus dem Prozess-Glossar](#10-weitere-designprinzipien-aus-dem-prozess-glossar)

---

## 1. Systemübersicht

```
aivio-platform/
├── apps/
│   ├── api/          Fastify 5 Backend (Port 3001) — 22 Module
│   └── web/          Next.js 15 Frontend (Port 3000) — Mobile-first
├── packages/
│   ├── db/           Drizzle ORM + PostgreSQL Schema (Single Source of Truth für Entities)
│   └── ui/           Shared UI Components
├── services/
│   └── audio-pipeline/ Voice/Audio Processing Service
└── k8s/ infra/       Infrastructure as Code
```

**Tech Stack:**

- Frontend: React 19, Next.js 15, TypeScript, Tailwind CSS
- Backend: Fastify 5, Node.js 22, TypeScript
- DB: PostgreSQL 16 mit Row-Level-Security (Multi-Tenancy), Drizzle ORM
- AI: Anthropic Claude API (Voice-to-Docs, Agent-Layer)

**Multi-Tenancy:** Alle Tabellen enthalten `tenant_id`. RLS-Policies erzwingen Isolation auf DB-Ebene. Ausnahme: Shared Reference Data (siehe [Abschnitt 6](#6-shared-reference-data)).

---

## 2. Modul-Registry

| Modul                | Owner                              | Schema-Package | API-Prefix              | Kernverantwortung                              |
| -------------------- | ---------------------------------- | -------------- | ----------------------- | ---------------------------------------------- |
| **stammdaten**       | BackendEngineer                    | `packages/db`  | `/api/v1/`              | Patienten, Mitarbeiter, Verträge, Kostenträger |
| **tours**            | BackendEngineer + FrontendEngineer | `packages/db`  | `/api/v1/tours/`        | Tourenplanung, Einsätze, Check-in/out          |
| **dienstplanung**    | BackendEngineer                    | `packages/db`  | `/api/v1/`              | Schichtplanung, Verfügbarkeit, Qualifikationen |
| **leistungsplanung** | BackendEngineer                    | `packages/db`  | `/api/v1/`              | Pflegepläne, Verordnungen, Budgets             |
| **billing**          | BackendEngineer                    | `packages/db`  | `/api/v1/`              | Abrechnungsansprüche, Rechnungen, Zahlungen    |
| **documentation**    | BackendEngineer + FrontendEngineer | `packages/db`  | `/api/v1/`              | Pflegedokumentation, SIS, Expertenbewertungen  |
| **voice**            | BackendEngineer                    | `packages/db`  | `/api/v1/`              | Spracheingabe → Transkription → Doku           |
| **ti**               | BackendEngineer                    | `packages/db`  | `/api/v1/ti/`           | Telematik-Infrastruktur (KIM, eVO, SMC-B)      |
| **auth**             | BackendEngineer                    | `packages/db`  | `/api/v1/`              | JWT Auth, Sessions, Refresh-Tokens             |
| **email**            | BackendEngineer                    | `packages/db`  | `/api/v1/email/`        | Transaktionale E-Mails, Sequences              |
| **reporting**        | BackendEngineer                    | `packages/db`  | `/api/v1/`              | Reports, Dashboards, Analytics                 |
| **onboarding**       | BackendEngineer                    | `packages/db`  | `/api/v1/`              | Tenant-Setup-Flow                              |
| **self-service**     | BackendEngineer + FrontendEngineer | `packages/db`  | `/api/v1/self-service/` | PIN-basierter Mitarbeiter-Zugang               |
| **import**           | BackendEngineer                    | `packages/db`  | `/api/v1/`              | Datenimport-Jobs                               |
| **stripe**           | BackendEngineer                    | `packages/db`  | `/api/v1/`              | SaaS-Abonnements, Webhooks                     |
| **telefonassistenz** | FrontendEngineer                   | —              | —                       | KI-Rezeption: Wallet, Mein Kalender, AiChatPanel |

---

## 3. Entitäten-Ownership

> **Regel:** Jede Entität hat genau **einen** Owner-Modul. Andere Module greifen via API oder Join auf fremde Entitäten zu — nie durch direkte Tabellenkopie oder Redundanz.

### 3.1 Mitarbeiter (`staff`)

**Owner:** `stammdaten`-Modul | **Schema:** `packages/db/src/schema/staff.ts`

| Entität                | Beschreibung                                                                           |
| ---------------------- | -------------------------------------------------------------------------------------- |
| `staff`                | Mitarbeiterprofil: Qualifikationen[], Beschäftigungstyp, Verfügbarkeit (JSONB), Status |
| `staff_qualifications` | Qualifikationsliste pro Mitarbeiter (Pflegefachkraft, HK, etc.)                        |
| `employee_documents`   | Dokumente eines Mitarbeiters                                                           |

**Referenzen von anderen Modulen:**

- `tours`/`tours`: `staffId` als Fremdschlüssel (Mitarbeiter wird einer **Tour** zugewiesen — nicht direkt dem Einsatz)
- `dienstplanung`/`shifts`: `staffId` als Fremdschlüssel (Mitarbeiter in einem Dienst)
- `billing`: Mitarbeiter-Identifikation in Leistungsnachweisen

### 3.2 Patient (`patients`)

**Owner:** `stammdaten`-Modul | **Schema:** `packages/db/src/schema/patients.ts`

| Entität                 | Beschreibung                                                                           |
| ----------------------- | -------------------------------------------------------------------------------------- |
| `patients`              | Pflegebedürftiger: Pflegegrad (0-5), Versichertennummer, GPS-Koordinaten, DSGVO-Felder |
| `kostentraeger`         | Kranken-/Pflegekasse (IK-Nummer, Vergütungsvereinbarungen)                             |
| `patient_documents`     | Patientendokumente                                                                     |
| `vital_signs`           | Vitalzeichen-Messwerte                                                                 |
| `vital_sign_thresholds` | Alert-Schwellenwerte pro Patient                                                       |

**Referenzen von anderen Modulen:**

- `tours`/`visits`: `patientId` als Fremdschlüssel
- `leistungsplanung`: Verordnungen und Pflegepläne referenzieren `patientId`
- `billing`: Abrechnungsansprüche referenzieren `patientId` und `kostentraegerId`

### 3.3 Einsatz / Tour (`tours` + `visits`)

**Owner:** `tours`-Modul | **Schema:** `packages/db/src/schema/tours.ts`, `visits.ts`

| Entität                   | Beschreibung                                                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `tours`                   | Tagestouren: staffId, Datum, Status (draft/scheduled/in_progress/completed)                                                            |
| `visits`                  | Einzelbesuche: patientId, **tourId**, geplante/tatsächliche Check-in/out-Zeiten, GPS — staffId auf Tour-Ebene, nicht auf Einsatz-Ebene |
| `tour_versions`           | Versionsverlauf für Änderungs-Tracking                                                                                                 |
| `tour_auto_assign_drafts` | Auto-Zuteilungsvorschläge                                                                                                              |
| `check_events`            | Check-in/out-Events (Zeitstempel, Standort)                                                                                            |
| `service_records`         | Erbrachte Leistungen während eines Besuchs                                                                                             |
| `vehicles`                | Firmenfahrzeuge für Tourenplanung                                                                                                      |

**WICHTIG: Semantik von "Einsatz" und Mitarbeiter-Zuordnung:**

> Im Pflegekontext bezeichnet "Einsatz" einen einzelnen Patientenbesuch (`visits`), nicht die gesamte Tour (`tours`). Die Tour ist die logistische Hülle; der Einsatz ist das, was beim Patienten stattfindet.
>
> **Board-bestätigtes Modell (2026-05-12):** Mitarbeiter werden **Touren** zugewiesen (`tours.staffId`), nicht direkt Einsätzen. Die Dienstplanung (`shifts`) hängt direkt an **Touren**, nicht an Einsätzen. Korrekte Kette: `Einsatz` → `Tour` ← `Dienst`; `Tour` → `Mitarbeiter`.

**Board-Antwort F1 (2026-05-11):** Mitarbeiter-Zuweisung erfolgt auf **Tour-Ebene**. `staffId` gehört auf `tours`, nicht auf einzelne `visits`. Datenfluss: `Dienstplan (Schicht → Mitarbeiter) → Tourenplan → Einsatz`. Wenn die aktuelle DB `visits.staffId` enthält, ist das redundant und muss aus `tours.staffId` abgeleitet werden.

**Board-Antwort F3 (2026-05-11):** 1 Tour → N Einsätze (bestätigt). Eine Stammtour enthält mehrere Klienten in Reihenfolge — jeder Klient = ein Einsatz. Die Tour fasst alle Einsätze einer Schicht eines Mitarbeiters zusammen.

**Cross-Modul-Verbindungen:**

- `tours.staffId` → `staff.id` (Mitarbeiter aus `stammdaten` — Zuteilung auf Tour-Ebene, **nicht** auf Einsatz-Ebene)
- `visits.patientId` → `patients.id` (Patient aus `stammdaten`)
- `service_records.leistungskomplexId` → `leistungskomplexe.id` (Katalog aus `stammdaten`)
- `service_records` → `leistungsnachweis_items` (Nachweise für `billing`)

### 3.4 Leistungsposition / Leistungskomplex

**Owner:** `stammdaten`-Modul (Katalog) + `leistungsplanung`-Modul (Planung) | **Schema:** `packages/db/src/schema/leistungskomplexe.ts`, `leistungsplanung_positionen.ts`

| Entität                       | Owner-Modul        | Beschreibung                                                                             |
| ----------------------------- | ------------------ | ---------------------------------------------------------------------------------------- |
| `leistungskomplexe`           | `stammdaten`       | Globaler Leistungskatalog (LK-Nummer, SGB XI/V, Preis, Zeitaufwand) — **kein tenant_id** |
| `leistungskomplex_preise`     | `stammdaten`       | Preisvarianten je Kostenträger                                                           |
| `leistungsplanung_positionen` | `leistungsplanung` | Geplante Leistungspositionen in einem Pflegeplan (patientenspezifisch)                   |
| `contract_leistungen`         | `stammdaten`       | Vertraglich vereinbarte Leistungen                                                       |
| `leistungsnachweise`          | `billing`          | Leistungsnachweis (erbracht, unterzeichnet, abgerechnet)                                 |
| `leistungsnachweis_items`     | `billing`          | Einzelposten im Nachweis → Referenz auf `leistungskomplexe`                              |

**Klärung Terminologie:**

- `Leistungskomplex` = Katalogeintrag (z.B. LK "01a" = Kleine Morgentoilette, 15 min, SGB XI)
- `Leistungsposition` = Geplante Anwendung eines LK für einen Patienten (patientenspezifisch, mit Häufigkeit)
- `Leistungsnachweis` = Nachweis über tatsächlich erbrachte Leistungen (Basis für Abrechnung)

### 3.5 Dienstplanung (`shifts`)

**Owner:** `dienstplanung`-Modul | **Schema:** `packages/db/src/schema/shifts.ts`

| Entität                     | Beschreibung                                                                       |
| --------------------------- | ---------------------------------------------------------------------------------- |
| `shifts`                    | Dienste: staffId, Datum, Start/Ende, Typ (morning/afternoon/evening/night), Status |
| `shift_templates`           | Dienst-Vorlagen mit Qualifikationsanforderungen                                    |
| `availability`              | Verfügbarkeit/Urlaub/Krankheit pro Mitarbeiter                                     |
| `qualification_constraints` | Min/Max-Besetzungsregeln je Diensttyp                                              |

**Board-Antwort F2 (2026-05-11):** Kein direkter `tourId` auf `shifts`. Die Verbindung Dienst→Tour ist **konzeptionell / über Tourenplanung vermittelt**: Dienstplan liefert Personalkapazität; Tourenplanung weist Touren den verfügbaren Mitarbeitern zu. Kein Schema-Erweiterungsbedarf für `shifts.tourId`.

**Board-Antwort F5 (2026-05-11):** Normalfall: 1 Mitarbeiter = 1 Tour pro Schicht. Das Schichtmodell "geteilter Dienst" erlaubt Früh- und Spät-Tour für denselben Mitarbeiter. Modellierung: Im Regelfall 1:1 (`shift` → `tour`), mit optionaler 1:N-Erweiterung für geteilte Dienste — **im Code prüfen und entsprechend modellieren**.

### 3.6 Verträge (`pflegevertraege`)

**Owner:** `stammdaten`-Modul | **Schema:** `packages/db/src/schema/pflegevertraege.ts`

| Entität                    | Beschreibung                                                     |
| -------------------------- | ---------------------------------------------------------------- |
| `pflegevertraege`          | Pflegeverträge: Vertragsnummer, Leistungsart, Status, Gültigkeit |
| `pflegevertrag_leistungen` | Vertraglich vereinbarte Leistungen                               |
| `estimates`                | Kostenvoranschläge                                               |
| `estimate_items`           | Posten im Kostenvoranschlag                                      |

### 3.7 Abrechnung (`billing_*`, `invoices`, `payments`)

**Owner:** `billing`-Modul | **Schema:** `packages/db/src/schema/billing_*.ts`

| Entität                 | Beschreibung                                                |
| ----------------------- | ----------------------------------------------------------- |
| `billing_periods`       | Abrechnungszeiträume                                        |
| `billing_claims`        | Kassenansprüche (Status: draft→submitted→accepted/rejected) |
| `billing_positions`     | Anspruchspositionen                                         |
| `invoices`              | Rechnungen (Status: open/partial/paid/overdue)              |
| `payments`              | Zahlungseingänge                                            |
| `payment_matches`       | Zahlungs-Rechnung-Zuordnung                                 |
| `dta_files`             | DTA §302 Export-Dateien                                     |
| `factoring_assignments` | Factoring-Abtretungen                                       |
| `dunning_cases`         | Mahnverfahren                                               |

---

## 4. Cross-Modul-Datenflüsse

### 4.1 Leistungsplanung → Tourenplanung

```
stammdaten:patients (Pflegegrad, GPS, Leistungsanspruch)
    +
stammdaten:leistungskomplexe (LK-Katalog)
    +
leistungsplanung:leistungsplanung_positionen (geplante LKs je Patient)
    ↓
tours:tour_auto_assign_drafts (Auto-Zuteilung)
    ↓
tours:tours + visits (konkrete Tagesrouten)
    ↓
tours:service_records (erbrachte Leistungen, Referenz auf leistungskomplexId)
```

**Was fließt:** Welche Leistungskomplexe für welchen Patienten geplant sind → bestimmt, welche Qualifikationen der zugeteilte Mitarbeiter benötigt und wie lange der Besuch dauert.

### 4.2 Dienstplanung → Tourenplanung

> ⚠️ **KORRIGIERT (Board-Direktive 2026-05-12):** Dienste hängen an **Touren**, nicht an Einsätzen. Mitarbeiter werden Touren zugewiesen — die Einsätze (visits) innerhalb einer Tour erben die Mitarbeiter-Zuordnung über die Tour.

```
[PHASE 1 — Stammtour-Templates aus Leistungsplanung]
leistungsplanung:leistungsplanung_positionen (Klienten + LKs + Zeitfenster)
    ↓
tours:tour_auto_assign_drafts (Stammtour-Templates — Reihenfolge der Klienten)

[PHASE 2 — Mitarbeiter-Zuteilung aus Dienstplanung]
dienstplanung:shifts (verfügbare Mitarbeiter — Schicht, Datum)
    +
stammdaten:staff + staff_qualifications (Qualifikationsprofil)
    +
dienstplanung:availability (Urlaub, Krankmeldungen)
    ↓
tours:tour_auto_assign_drafts (verfügbare Mitarbeiter werden Stammtouren zugeteilt)
    ↓
tours:tours (Tour erhält staffId — unter Berücksichtigung Qualifikation, Bezugspflege, Zeitfenster)
    ↓
tours:visits (1 Tour → N Einsätze; ein Einsatz pro Klient in der Tour-Reihenfolge)
```

**Was fließt (Board-bestätigt F4):** Stammtouren existieren als Templates aus der Leistungsplanung. Beim konkreten Tourenplan werden verfügbare Mitarbeiter (aus Dienstplan) den Stammtouren zugeteilt — **nicht umgekehrt**. Die Tour "führt"; der Dienstplan liefert das Personal. Die Tour ist die Einheit, die einem Mitarbeiter zugewiesen wird.

**WICHTIG (Board-bestätigt):** `tours:tours` ist der Integrationspunkt zwischen Dienstplanung und Leistungsplanung — **nicht** `visits`. Einsätze (`visits`) werden Touren zugeordnet; Mitarbeiter werden Touren zugeordnet. Die Dienstplanung steuert Tour-Zuteilungen, nicht Einsatz-Zuteilungen. Korrekte Kette: `Einsatz` → `Tour` ← `Dienst`; `Tour` → `Mitarbeiter`.

### 4.3 Tourenplanung → Abrechnung

```
tours:visits (abgeschlossene Besuche, check_events)
    +
tours:service_records (erbrachte LKs mit Zeitstempel)
    ↓
billing:leistungsnachweise (Monats-Nachweis pro Patient/Kostenträger)
    +
billing:leistungsnachweis_items (Einzelposten, Referenz auf leistungskomplexe)
    ↓
billing:billing_claims (Kassenanspruch, aggregiert)
    +
billing:billing_positions (Abrechnungspositionen)
    ↓
billing:invoices + dta_files (Rechnung + DTA §302 Export)
    ↓
billing:payments + payment_matches (Zahlungseingang + Zuordnung)
```

**Was fließt:** Tatsächlich erbrachte Leistungen (with timestamps) → Leistungsnachweis → Kassenanspruch → Rechnung.

### 4.4 Dienstplanung → Abrechnung

```
dienstplanung:shifts (Arbeitszeiten)
    ↓
billing: (Lohnkostengrundlage, indirekt via Mitarbeiter-Reports)
```

_Direkte DB-Verbindung existiert noch nicht — derzeit via Reports/Analytics-Ebene._

### 4.5 Gesamtüberblick (Integrationsdiagramm)

> ⚠️ **KORRIGIERT (Board-Direktive 2026-05-12):** Dienstplanung ist mit **Touren** verbunden (nicht mit Einsätzen). Einsätze (visits) sind Teil einer Tour.

```
┌─────────────────┐    Patienten+LKs    ┌──────────────────────────────┐
│  Leistungs-     │ ──────────────────► │  TOURS                       │
│  planung        │    (Einsätze →      │                              │
│  (LK-Planung)   │     werden Touren   │  tours (staffId, Datum)      │
└─────────────────┘     zugewiesen)     │    │                         │
                                        │    └─► visits (Einsätze,     │
┌─────────────────┐  Dienste + Mitarb.  │        patientId, tourId)    │
│  Dienst-        │ ──────────────────► │                              │
│  planung        │  (Dienste hängen    │  Integration:                │
│  (shifts)       │   an Touren, nicht  │  tours.staffId (Mitarbeiter) │
└─────────────────┘   an Einsätzen)     │  visits.patientId (Patient)  │
                                        │  service_records.lkId        │
                                        └────────────┬─────────────────┘
                                                     │
                                            service_records
                                                     │
                                                     ▼
                                            ┌──────────────────┐
                                            │    BILLING       │
                                            │  (Leistungs-     │
                                            │   nachweise →    │
                                            │   Claims →       │
                                            │   Invoices)      │
                                            └──────────────────┘
```

---

## 5. API-Endpunkte

Alle Endpunkte unter `/api/v1/`. Basis-URL: Backend-Port 3001.

### stammdaten

| Method           | Route                | Zweck                 |
| ---------------- | -------------------- | --------------------- |
| GET/POST         | `/patients`          | Patientenverwaltung   |
| GET/PATCH/DELETE | `/patients/:id`      | Einzelpatient         |
| GET/POST         | `/staff`             | Mitarbeiterverwaltung |
| GET/PATCH/DELETE | `/staff/:id`         | Einzelmitarbeiter     |
| GET/POST         | `/contracts`         | Pflegeverträge        |
| GET/POST         | `/kostentraeger`     | Kostenträger          |
| GET/POST         | `/leistungskomplexe` | LK-Katalog            |
| GET/POST         | `/estimates`         | Kostenvoranschläge    |
| GET/POST         | `/consent-gates`     | DSGVO-Einwilligungen  |
| GET              | `/gkv-directory`     | GKV-Verzeichnis       |
| GET              | `/address`           | Adresssuche           |
| GET              | `/qualifikationskatalog` | Qualifikations-Pill-Katalog (bundeslandabhängig) |

### tours

| Method    | Route                 | Zweck               |
| --------- | --------------------- | ------------------- |
| GET/POST  | `/tours`              | Tourverwaltung      |
| GET/PATCH | `/tours/:id`          | Einzeltour          |
| GET       | `/tours/:id/live`     | SSE Echtzeit-Status |
| GET/PATCH | `/tours/:id/versions` | Versionsverlauf     |
| POST      | `/tours/auto-assign`  | Auto-Zuteilung      |
| GET/PATCH | `/visits`             | Einsätze            |
| GET/PATCH | `/visits/:id`         | Einzeleinsatz       |
| GET/POST  | `/vehicles`           | Fahrzeuge           |

### dienstplanung

| Method   | Route              | Zweck                    |
| -------- | ------------------ | ------------------------ |
| GET/POST | `/shifts`          | Schichtverwaltung        |
| GET/POST | `/shift-templates` | Schichtvorlagen          |
| GET/POST | `/availability`    | Verfügbarkeit            |
| GET/POST | `/constraints`     | Qualifikationsregeln     |
| GET/POST | `/self-service/*`  | Mitarbeiter-Self-Service |

### leistungsplanung

| Method   | Route            | Zweck                 |
| -------- | ---------------- | --------------------- |
| GET/POST | `/care-plans`    | Pflegepläne           |
| GET/POST | `/verordnungen`  | Verordnungen          |
| GET/POST | `/pflegebudgets` | Pflegebudgets (SGB V) |

### billing

| Method   | Route              | Zweck                |
| -------- | ------------------ | -------------------- |
| GET/POST | `/billing-periods` | Abrechnungszeiträume |
| GET/POST | `/billing-claims`  | Kassenansprüche      |
| GET/POST | `/invoices`        | Rechnungen           |
| GET/POST | `/payments`        | Zahlungseingänge     |
| GET/POST | `/dta-files`       | DTA-Export           |
| GET/POST | `/factoring`       | Factoring            |

### ti (Telematik-Infrastruktur)

| Method | Route               | Zweck              |
| ------ | ------------------- | ------------------ |
| GET    | `/ti/einrichtungen` | Einrichtungssuche  |
| GET    | `/ti/vzd`           | Verzeichnisdienst  |
| GET    | `/ti/kim`           | Sicheres Messaging |
| GET    | `/ti/evo`           | E-Verordnung       |
| GET    | `/ti/smcb`          | SMC-B Karte        |
| GET    | `/ti/status`        | TI-Systemstatus    |

### telefonassistenz

| Method | Route                     | Zweck                                     |
| ------ | ------------------------- | ----------------------------------------- |
| GET    | `/mein-kalender`          | Mein Kalender Wochen-/Agenda-Ansicht      |
| POST   | `/mein-kalender/appointment/shift` | Termin verschieben-Auftrag im AiChatPanel |

---

## 6. Shared Reference Data

Diese Entitäten haben **kein** `tenant_id` — sie sind global oder Bundesland-übergreifend geteilt:

| Entität                   | Beschreibung                         | Zugriff durch         |
| ------------------------- | ------------------------------------ | --------------------- |
| `leistungskomplexe`       | LK-Katalog (SGB XI/V, je Bundesland) | Alle Mandanten lesend |
| `leistungskomplex_preise` | Preisvarianten je Kostenträger       | Alle Mandanten lesend |
| `gkvDirectory`            | GKV-Verzeichnis (IK-Nummern)         | Alle Mandanten lesend |
| `qualifikationskatalog`   | Qualifikations-Pill-Katalog (bundeslandabhängig, Handoff 7.5) | Alle Mandanten lesend |

**Konsequenz:** Diese Entitäten nie mit `tenant_id` anlegen oder duplizieren. Neue Bundesland-Kataloge werden als neue Einträge in `leistungskomplexe` angelegt, nicht als separate Tabellen.

---

## 7. Agent-Discovery-Protokoll

> **Pflicht für BackendEngineer und FrontendEngineer:** Dieses Protokoll MUSS vor jeder neuen Implementierung durchlaufen werden. Kein neues Datenbankschema, keine neue Entität, kein neuer Endpunkt ohne vorherigen Discovery-Check.

### Discovery-Checkliste (vor jeder Implementierung)

**Schritt 1 — Existiert die Entität bereits?**

```bash
# Suche in allen Schema-Dateien
grep -r "ENTITYNAME" /pfad/zum/workspace/packages/db/src/schema/ --include="*.ts" -l

# Suche nach ähnlichen Namen (Varianten prüfen)
ls /pfad/zum/workspace/packages/db/src/schema/ | grep -i "keyword"
```

Prüfliste:

- [ ] Gibt es eine `packages/db/src/schema/<entity>.ts` Datei?
- [ ] Ist die Entität in der Tabelle [Entitäten-Ownership](#3-entitäten-ownership) oben gelistet?
- [ ] Gibt es eine ähnlich benannte Entität (z.B. `Einsatz` vs. `visit`, `Mitarbeiter` vs. `staff`)?

**Schritt 2 — Gibt es einen bestehenden API-Endpunkt?**

```bash
# Suche in allen Route-Dateien
grep -r "routename\|entity-name" /pfad/zum/workspace/apps/api/src/modules/ --include="*.ts" -l

# Verfügbare Module prüfen
ls /pfad/zum/workspace/apps/api/src/modules/
```

Prüfliste:

- [ ] Gibt es ein Modul in `apps/api/src/modules/` für diese Domäne?
- [ ] Ist der Endpunkt in der Tabelle [API-Endpunkte](#5-api-endpunkte) oben gelistet?
- [ ] Könnte ein vorhandener Endpunkt mit einem zusätzlichen Query-Parameter verwendet werden?

**Schritt 3 — Wird dieses Datum woanders erfasst?**

```bash
# Suche nach dem Feldnamen in allen Schemas
grep -r "fieldname" /pfad/zum/workspace/packages/db/src/schema/ --include="*.ts" -n

# Suche in bestehenden Service-Dateien
grep -r "fieldname" /pfad/zum/workspace/apps/api/src/modules/ --include="*.ts" -n
```

Prüfliste:

- [ ] Gibt es in einem anderen Modul ein identisches oder äquivalentes Feld?
- [ ] Ist das Datum ein Derived Value (berechenbar aus bestehenden Daten)?
- [ ] Könnte eine Join-Abfrage auf bestehende Tabellen das Problem lösen?

**Schritt 4 — Entscheidung**

| Ergebnis                                   | Aktion                                                                   |
| ------------------------------------------ | ------------------------------------------------------------------------ |
| Entität/Endpunkt existiert                 | Vorhandenen nutzen — nie duplizieren                                     |
| Ähnliche Entität existiert                 | CTO konsultieren — Domain Map ggf. erweitern                             |
| Nichts gefunden (nach vollständiger Suche) | Neu implementieren und [Domain Map updaten](#8-feature-registry-prozess) |

**Verboten:**

- Eine Entität mit anderem Namen anlegen, weil man die bestehende nicht gefunden hat
- Einen Endpunkt neu bauen, weil der vorhandene "nicht genau passt" — erst CTO fragen
- Felder in mehreren Tabellen redundant speichern (Single Source of Truth gilt absolut)

---

## 8. Feature-Registry-Prozess

**Nach jedem abgeschlossenen Feature-Sprint** muss diese Domain Map aktualisiert werden:

1. **Neue Entitäten** → Eintrag in [Abschnitt 3](#3-entitäten-ownership) hinzufügen (Owner-Modul, Schema-Datei, Beschreibung)
2. **Neue API-Endpunkte** → Eintrag in [Abschnitt 5](#5-api-endpunkte) hinzufügen
3. **Neue Cross-Modul-Verbindungen** → Flussdiagramm in [Abschnitt 4](#4-cross-modul-datenflüsse) aktualisieren
4. **Commit** der aktualisierten `DOMAIN_MAP.md` im selben PR wie das Feature

5. **User-Story-Finalisierung (Board-Direktive GRAAAAAA-15474, 2026-09-21):** Sobald eine User-Story-Issue **final vom Board freigegeben** wurde (Status `done` oder Board-Kommentar bestätigt Freigabe), wird sie bereinigt zusammengefasst und in die passende Modul-Seite unter **Notion → Produkt & Entwicklung** überführt:
   - **Konsolidieren, nicht kopieren:** Die finale Fassung wird überarbeitet — kein Copy-Paste der rohen Issue-Beschreibung/Kommentar-Historie. Ziel ist ein lesbares, prägnantes Ergebnis.
   - **Struktur = Lösung, nicht Sprint:** Ablage nach Modul (Abschnitt 2), nicht nach Sprint/Release-Nummer.
   - **Template pro Eintrag:** Titel, Beschreibung (2-5 Sätze), Akzeptanzkriterien (Liste), fachliche Anmerkungen, Paperclip-Referenz (GRAAAAAA-Nr.).
   - **Ort:** Notion → Produkt & Entwicklung → `📋 Modul: [Name] – User Stories`

**Enforcement:** Der CTO prüft bei jedem `in_review`-Issue: Wurde die Domain Map für neue Entitäten/Endpunkte aktualisiert? Fehlt die Aktualisierung → `in_progress` zurück mit Anforderung. Zusätzlich prüft der CTO bei board-freigegebenen User-Story-Issues die Notion-Finalisierung — fehlt diese, bleibt das Issue `in_progress`.

---

## 9. Board-bestätigte Domänenentscheidungen

> Board-validiert 2026-05-11 via [Prozess-Glossar](/GRAAAAAA/issues/GRAAAAAA-1772#document-prozess-glossar). Diese Entscheidungen sind bindend für alle Implementierungen.

| #      | Entscheidung                                  | Betroffene Entitäten                | Bindende Regel                                                                                                                                                                                                                                              |
| ------ | --------------------------------------------- | ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **D1** | Mitarbeiter-Zuweisung auf Tour-Ebene          | `visits`, `tours`                   | `staffId` gehört auf `tours`, **nicht** auf einzelne `visits`. Datenfluss: `Dienstplan → Tourenplan → Einsatz`. Wenn DB `visits.staffId` enthält: redundant, muss aus `tours.staffId` abgeleitet sein.                                                      |
| **D2** | Kein `tourId` auf `shifts`                    | `shifts`, `tours`                   | Die Verbindung Dienst→Tour ist konzeptionell via Tourenplanung. Dienstplan liefert Personalkapazität; Tourenplanung weist Touren zu. Kein `shifts.tourId` erforderlich oder erwünscht.                                                                      |
| **D3** | 1 Tour → N Einsätze                           | `tours`, `visits`                   | Eine Stammtour enthält mehrere Klienten in Reihenfolge. Jeder Klient = 1 Einsatz (`visit`). Die Tour fasst alle Einsätze einer Schicht eines Mitarbeiters zusammen.                                                                                         |
| **D4** | Stammtour zuerst, dann Mitarbeiter            | `tour_auto_assign_drafts`, `shifts` | Stammtouren existieren als Templates (aus Leistungsplanung). Beim konkreten Tourenplan werden verfügbare Mitarbeiter aus dem Dienstplan den Stammtouren zugeteilt — unter Berücksichtigung von Qualifikation, Bezugspflege, Zeitfenstern. Die Tour "führt". |
| **D5** | Normalfall 1 Mitarbeiter = 1 Tour pro Schicht | `shifts`, `tours`                   | Ausnahme: "Geteilter Dienst" erlaubt Früh+Spät-Tour für denselben Mitarbeiter. Im Code prüfen: Schema muss optionale 1:N-Erweiterung für geteilte Dienste unterstützen.                                                                                     |
| **D6** | Ein zentraler Rechteprofil-Katalog             | `users.role`                        | Board (2026-09-16, [GRAAAAAA-14794](/GRAAAAAA/issues/GRAAAAAA-14794)): **4 Rechteprofile** — Geschäftsführung (GF), Pflegedienstleitung (PDL), Versorgung (VRS), Verwaltung (VW). Serverseitig berechnet via `roleShortcode` in `GET /api/v1/users`. Quellcode: `apps/api/src/lib/role-shortcode.ts`. DB-Enum (`user_role`) bleibt die RLS/Permission-Quelle — das Rechteprofil ist ein reines Anzeige-Feld. |

## 10. Weitere Designprinzipien aus dem Prozess-Glossar

> Quelle: [Prozess-Glossar](/GRAAAAAA/issues/GRAAAAAA-1772#document-prozess-glossar), Board-validiert 2026-05-11.

- **Maßnahmenplan ≠ Leistungsplanung:** Getrennte Entitäten, aber gegenseitige Referenzen. Nicht konsolidieren.
- **Leistung ist polymorph:** Leistungen haben einen Kostenträger-Diskriminator — LK (SGB XI), Position (SGB V), Zeit, Genehmigung. Kein einheitlicher Typ.
- **Bundesland-Regelwerke als deklarative Rule Engine:** Keine hartcodierten Bundesland-Conditionals. Regelwerke sind Datensätze, nicht Code.
- **Audit-Trail überall:** SIS-Versionen, KVA, Touren, Leistungsnachweise — jede Entität braucht versionierten Änderungs-History. `tour_versions` ist das Referenzmodell.

---

_Dieses Dokument wurde erstellt im Rahmen von [GRAAAAAA-1774](/GRAAAAAA/issues/GRAAAAAA-1774) als Antwort auf [GRAAAAAA-1772](/GRAAAAAA/issues/GRAAAAAA-1772) (Anti-Doppelentwicklungs-Initiative). Korrigiert in [GRAAAAAA-1776](/GRAAAAAA/issues/GRAAAAAA-1776) auf Basis Board-Direktive 2026-05-12._
