# BTM-Dokumentation Ambulant

## Entities

Keine BTM-spezifischen Entitäten gefunden. Mögliche Relevanz:

- **leistungskomplexe** (stammdaten): Katalog für Leistungskomplexe, möglicherweise Basis für BTM-Positionen
- **leistungsnachweise** (billing): Dokumentation erbrachter Leistungen, könnte BTM-Dokumentation enthalten
- **doc_entries** (stammdaten): Allgemeine Dokumentationseinträge
- **doc_templates** (stammdaten): Vorlagen für Dokumente

## API Endpoints

Keine BTM-spezifischen API-Endpunkte gefunden. Mögliche Relevanz:

- **/api/v1/leistungsnachweise** (billing): Erfassung und Verwaltung von Leistungsnachweisen
- **/api/v1/doc-entries** (stammdaten): Verwaltung von Dokumentationseinträgen
- **/api/v1/doc-templates** (stammdaten): Verwaltung von Dokumentvorlagen

## PDF-Generator

Keine BTM-spezifischen PDF-Generatoren gefunden. Mögliche Relevanz:

- Keine direkten PDF-Generator-Implementierungen gefunden. Möglicherweise als Teil des billing-Moduls oder als separater Service implementiert.

## Zusammenfassung

Das System enthält keine expliziten BTM-(Behandlungs- und Therapiemaßnahmen)-spezifischen Entitäten, API-Endpunkte oder PDF-Generatoren. Die Dokumentation für BTM-Maßnahmen scheint über allgemeine Mechanismen abgedeckt zu sein:

1. **Dokumentation:** Über das allgemeine Dokumentationssystem mit  und 
2. **Abrechnung:** Über das bestehende Leistungsnachweis-System in 
3. **PDF-Generierung:** Unklar, möglicherweise als separater Prozess oder innerhalb bestehender Module

Die Implementierung folgt dem Prinzip der Single Source of Truth, wobei spezifische BTM-Logik über bestehende generische Mechanismen abgebildet wird, anstatt dedizierte Entitäten zu schaffen.
