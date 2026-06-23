# ICD-10-GM Annual Update Guide

## Overview

This guide documents the process for updating ICD-10-GM codes annually. The update script downloads official data from BfArM and updates both the JSON file and database.

## When to Run

- **Timing**: Annually in Q4 (October/November) when BfArM releases the new version
- **Trigger**: Manual execution by backend team
- **Frequency**: Once per year for the following year's version

## Prerequisites

- Node.js environment with access to the database
- Database connection via `DATABASE_URL` environment variable
- `unzip` command available in PATH
- Network access to BfArM downloads

## Update Command

```bash
# Standard update (current year)
node scripts/update-icd10-gm.mjs 2025

# Using a local file (if download fails or offline update)
node scripts/update-icd10-gm.mjs --file /path/to/icd10gm2025klassifikationsdateien.zip
```

## Download Source

Official BfArM ICD-10-GM page:
- URL: https://www.bfarm.de/DE/Kodiersysteme/Klassifikationen/ICD/ICD-10-GM/
- Direct download pattern: `https://www.bfarm.de/SharedDocs/Downloads/DE/Kodiersysteme/Klassifikationen/ICD/ICD-10-GM/Version{YEAR}/icd10gm{YEAR}klassifikationsdateien.zip`

## What the Script Does

1. **Download**: Fetches the official ICD-10-GM ZIP from BfArM
2. **Extract**: Unpacks the ZIP file to a temporary directory
3. **Parse**: Reads tab-delimited or XML data files
4. **Transform**: Maps codes to chapters and sorts alphabetically
5. **Update JSON**: Overwrites `apps/web/src/lib/icd10-diagnosen.json`
6. **Update Database**: Performs upsert on `icd10_codes` table

## Post-Update Steps

### 1. Verify JSON Changes

```bash
# Check record count
node -e "console.log(JSON.parse(require('fs').readFileSync('apps/web/src/lib/icd10-diagnosen.json')).length)"

# Review sample changes
git diff apps/web/src/lib/icd10-diagnosen.json | head -50
```

Expected: 10,000+ codes (varies by year)

### 2. Verify Database

```sql
-- Check total count
SELECT COUNT(*) FROM icd10_codes;

-- Check recent updates
SELECT code, description, updated_at 
FROM icd10_codes 
ORDER BY updated_at DESC 
LIMIT 10;

-- Verify chapter distribution
SELECT chapter, COUNT(*) 
FROM icd10_codes 
GROUP BY chapter 
ORDER BY chapter;
```

### 3. Test Application

- [ ] ICD-10 search in patient records works
- [ ] Autocomplete returns results
- [ ] Code validation accepts new codes
- [ ] No console errors in browser

### 4. Create PR

```bash
git add apps/web/src/lib/icd10-diagnosen.json
git commit -m "Update ICD-10-GM to 2025 version"
git push origin feature/icd10-2025-update
```

PR should include:
- JSON file changes
- Database migration (if schema changed)
- This documentation (if updated)

## Troubleshooting

### Download fails

**Symptom**: HTTP error or timeout

**Solution**:
1. Download manually from BfArM website
2. Use `--file` flag: `node scripts/update-icd10-gm.mjs --file /path/to/file.zip`

### No data parsed

**Symptom**: "No data parsed" error

**Causes**:
- BfArM changed file format
- ZIP structure changed
- Encoding issue

**Solution**:
1. Extract ZIP manually and inspect contents
2. Check if format is still tab-delimited or XML
3. Update parsing logic in script if needed

### Database errors

**Symptom**: Constraint violations or connection errors

**Solution**:
```bash
# Verify connection
echo $DATABASE_URL

# Check table exists
psql "$DATABASE_URL" -c "\d icd10_codes"

# Backup before retry
pg_dump "$DATABASE_URL" -t icd10_codes > icd10_backup.sql
```

## File Locations

| File | Purpose |
|------|---------|
| `scripts/update-icd10-gm.mjs` | Update script |
| `apps/web/src/lib/icd10-diagnosen.json` | Frontend ICD-10 data |
| `packages/db/src/schema/icd10_codes.ts` | Database schema |
| `packages/db/src/seed/icd10_codes.seed.ts` | Seed data (reference only) |
| `docs/icd10-update.md` | This documentation |

## Historical Updates

| Version | Date | Notes |
|---------|------|-------|
| 2025 | 2024-11-15 | Initial script implementation |

## Support

For issues with the update script, contact:
- Backend team via issue tracker
- Reference: GRAAAAAA-7192

## References

- BfArM ICD-10-GM: https://www.bfarm.de/DE/Kodiersysteme/Klassifikationen/ICD/ICD-10-GM/
- DIMDI successor: https://www.bfarm.de/DE/Kodiersysteme
- Issue: GRAAAAAA-7192
