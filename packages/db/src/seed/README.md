# KBV Doctors Directory Import & Update Routine

## Overview

This script imports and maintains the KBV (Kassenärztliche Bundesvereinigung) doctors directory data (~500k entries) into the `doctors_directory` table.

## Background

The KBV maintains the official directory of all practicing physicians in Germany. This data is publicly accessible via https://arztsuche.116117.de but does not provide an official REST API.

## Data Source

KBV data can be obtained from:
- **KBV website**: https://www.kbv.de/html/arztregister.php (if available as download)
- **Manual export**: CSV/Excel export from KBV Arztsuche
- **Alternative**: scraped data (requires periodic re-scraping)

## Usage

### Initial Import

```bash
# Import from CSV file
pnpm tsx src/seed/kbv-doctors.import.ts import ./kbv-data.csv
```

Expected CSV format (headers required):
```csv
lanr,bsnr,vorname,nachname,fachgebiet,praxisName,street,postalCode,city,phone,bundesland
123456789,987654321,Max,Mustermann,Arzt,Praxis Mustermann,Musterstr. 1,10117,Berlin,030-12345678,Berlin
```

### Annual Update

```bash
# Update with new KBV data
pnpm tsx src/seed/kbv-doctors.import.ts update ./kbv-data-2026.csv
```

The update routine:
1. Checks if existing data is present
2. Imports new/updated entries from CSV
3. Uses `ON CONFLICT DO NOTHING` to avoid duplicates
4. Preserves existing entries not in the update file

### Clear All Data

```bash
# Warning: This deletes all doctors directory data
pnpm tsx src/seed/kbv-doctors.import.ts clear
```

## Cronjob Setup (Production)

For annual updates, add a cronjob to your server:

```bash
# Crontab entry: Run on January 1st at 2:00 AM
0 2 1 1 * cd /path/to/aivio/platform && pnpm tsx packages/db/src/seed/kbv-doctors.import.ts update ./data/kbv-doctors-$(date +\%Y).csv >> logs/kbv-update.log 2>&1
```

## API Usage

The doctors directory is searchable via the API:

```bash
GET /api/v1/doctors/directory/search?q=Mustermann&plz=10117&fachgebiet=Arzt&limit=20
```

Response:
```json
{
  "results": [
    {
      "lanr": "123456789",
      "bsnr": "987654321",
      "nachname": "Mustermann",
      "vorname": "Max",
      "fachgebiet": "Arzt",
      "praxisName": "Praxis Mustermann",
      "street": "Musterstr. 1",
      "postalCode": "10117",
      "city": "Berlin",
      "phone": "030-12345678"
    }
  ]
}
```

## Database Indexes

The following indexes are created for optimal search performance:

- `doctors_directory_postal_code_idx` - Postal code lookups
- `doctors_directory_bundesland_idx` - State lookups  
- `doctors_directory_name_idx` - Name searches (last, first name)

## Data Privacy

KBV doctor directory data is publicly available and does not contain patient data. No special GDPR restrictions apply to this dataset.

## Troubleshooting

### Import fails with "duplicate key"
This is expected behavior. The script uses `ON CONFLICT DO NOTHING` to handle duplicates.

### Search returns no results
Check that:
1. Data has been imported (`SELECT count(*) FROM doctors_directory;`)
2. Search query matches indexed fields
3. API authentication is valid

### CSV import is slow
- Batch size is 1000 rows per transaction
- For large imports (>100k rows), expect 5-10 minutes
- Monitor database connections and memory usage

## Related Issues

- Parent: [GRAAAAAA-7190](/GRAAAAAA/issues/GRAAAAAA-7190)
- Implementation: [GRAAAAAA-7194](/GRAAAAAA/issues/GRAAAAAA-7194)
