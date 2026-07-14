# Qualifikationskatalog Seed-Daten

## Übersicht

Dieses Seed-Script erstellt einen hardcodierten Qualifikationskatalog für alle 16 deutschen Bundesländer gemäß §132a Abs. 4 SGB V.

## Struktur

### Tabellen

1. **qualifications** - Katalog der Qualifikationen nach Bundesland
   - `id`: Primärschlüssel
   - `bundesland`: Bundesland (Enum: BW, BY, BE, BB, HB, HH, HE, MV, NI, NW, RP, SL, SN, ST, SH, TH)
   - `name`: Name der Qualifikation
   - `description`: Beschreibung
   - `category`: Kategorie (berufsabschluss, zusatzqualifikation, fortbildung, basiskompetenzen, spezialisierung)
   - `recommended_vollkostensatz_eur_per_hour`: Empfohlener Stundensatz in Euro (Vollkostensatz)
   - `created_at`: Erstelldatum

2. **employee_qualifications** - Verknüpfung von Mitarbeitern zu Qualifikationen
   - `id`: Primärschlüssel
   - `tenant_id`: Mandant
   - `staff_id`: Mitarbeiter
   - `qualification_id`: Qualifikation (FK zu qualifications)
   - `issued_at`: Ausstellungsdatum
   - `expires_at`: Verfallsdatum
   - `certificate_storage_key`: Speicherort des Zertifikats
   - `notes`: Notizen

### Qualifikationskategorien

- **berufsabschluss**: Grundqualifikationen (Pflegefachkraft, Pflegehilfskraft, etc.)
- **zusatzqualifikation**: Zusätzliche Qualifikationen (Wundmanagement, Palliative Care, etc.)
- **fortbildung**: Weiterbildungen (Praxisanleiter, Hygiene, QM, etc.)
- **basiskompetenzen**: Grundlegende Kompetenzen
- **spezialkompetenzen**: Spezialisierte Kompetenzen

## Daten

Pro Bundesland sind 10-11 typische Qualifikationen hinterlegt:

- **Baden-Württemberg (BW)**: 10 Qualifikationen
- **Bayern (BY)**: 10 Qualifikationen
- **Berlin (BE)**: 10 Qualifikationen
- **Brandenburg (BB)**: 10 Qualifikationen
- **Bremen (HB)**: 10 Qualifikationen
- **Hamburg (HH)**: 10 Qualifikationen
- **Hessen (HE)**: 10 Qualifikationen
- **Mecklenburg-Vorpommern (MV)**: 10 Qualifikationen
- **Niedersachsen (NI)**: 10 Qualifikationen
- **Nordrhein-Westfalen (NW)**: 11 Qualifikationen
- **Rheinland-Pfalz (RP)**: 10 Qualifikationen
- **Saarland (SL)**: 10 Qualifikationen
- **Sachsen (SN)**: 10 Qualifikationen
- **Sachsen-Anhalt (ST)**: 10 Qualifikationen
- **Schleswig-Holstein (SH)**: 10 Qualifikationen
- **Thüringen (TH)**: 10 Qualifikationen

**Gesamt: 161 Qualifikationen**

## Verwendung

### Migration ausführen

```bash
# Migration 0084 anwenden
cd packages/db
pnpm db:migrate
```

### Seed-Daten einfügen

Option 1: SQL-Datei direkt ausführen
```bash
psql $DATABASE_URL -f seeds/qualifikationskatalog.sql
```

Option 2: TypeScript-Seed-Script
```bash
pnpm dlx tsx src/seeds/qualifikationskatalog-seed.ts
```

## Beispiele

### Abfrage aller Qualifikationen für ein Bundesland

```sql
SELECT name, description, category, recommended_vollkostensatz_eur_per_hour
FROM qualifications
WHERE bundesland = 'NW'
ORDER BY category, name;
```

### Abfrage nach Kategorie

```sql
SELECT bundesland, name, recommended_vollkostensatz_eur_per_hour
FROM qualifications
WHERE category = 'zusatzqualifikation'
ORDER BY bundesland, name;
```

### Mitarbeiter-Qualifikationen verknüpfen

```sql
-- Beispiel: Mitarbeiter mit Qualifikation verknüpfen
INSERT INTO employee_qualifications (tenant_id, staff_id, qualification_id, issued_at, notes)
SELECT 
  'tenant-uuid',
  'staff-uuid',
  (SELECT id FROM qualifications WHERE bundesland = 'NW' AND name = 'Pflegefachkraft'),
  '2024-01-15',
  'Staatliche Anerkennung'
ON CONFLICT DO NOTHING;
```

## Rechtliche Grundlage

Die Qualifikationskataloge basieren auf den Rahmenverträgen nach §132a Abs. 4 SGB V der einzelnen Bundesländer für die ambulante pflegerische Versorgung.

## Preise

Die `recommended_vollkostensatz_eur_per_hour` Werte stellen empfohlene Stundensätze für Vollkostensätze dar und orientieren sich an den aktuellen Rahmenverträgen. Diese Werte dienen als Referenz und können je nach Mandant und Vertrag individuell angepasst werden.

## Datei-Struktur

```
packages/db/
├── src/
│   ├── schema/
│   │   ├── qualifications.ts           # Schema-Definition
│   │   └── employee_qualifications.ts  # Schema-Definition
│   ├── migrations/
│   │   └── 0084_qualifications_katalog/
│   │       ├── up.sql                  # Migration Up
│   │       └── down.sql                # Migration Down
│   └── seeds/
│       ├── qualifikationskatalog.ts    # TypeScript-Daten
│       └── qualifikationskatalog-seed.ts # Seed-Script
└── seeds/
    └── qualifikationskatalog.sql       # SQL-Seed-Daten
```

## Nächste Schritte

1. [ ] Migration 0084 auf allen Umgebungen ausführen
2. [ ] Seed-Daten in der Datenbank einfügen
3. [ ] API-Endpunkte zur Qualifikationsverwaltung erstellen/erweitern
4. [ ] UI zur Pflege der Mitarbeiter-Qualifikationen bereitstellen
