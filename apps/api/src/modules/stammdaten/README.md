# Stammdaten Module

Core module for managing patient, staff, and contract master data for the Aivio Platform.

## Architecture

```
stammdaten/
├── routes/           # Fastify HTTP handlers
├── services/         # Business logic (CRUD, filtering, validation)
├── __tests__/        # Unit & integration tests
├── schemas/          # Zod validation schemas (in apps/api/src/schemas/)
├── index.ts          # Module registration
├── openapi.ts        # OpenAPI/Swagger spec
└── README.md         # This file
```

## Features

### Entities

1. **Patients** — Pflegebedürftige (care recipients)
   - Pflegegrad (care level), Kostenträger (insurer), contact info
   - Soft-delete support, consent tracking (DSGVO)
   - Full-text search by name

2. **Staff** — Mitarbeitende (care workers)
   - Qualifications, employment type, availability scheduling
   - Soft-delete support

3. **Contracts** — Pflegeverträge (care contracts)
   - Patient ↔ Kostenträger relationship
   - SGB XI/V types, Bundesland-specific rules
   - Leistungskomplex (billing code) assignment

4. **Kostenträger** — Insurance carriers / payers
   - Type (Pflegekasse, Krankenversicherung, etc.)
   - IK-Nummer lookup
   - Active/inactive status

5. **Leistungskomplexe** — Billing code catalog (non-tenant)
   - Bundesland-specific (NRW Phase 1)
   - SGB XI/V classification
   - Base pricing (Vergütung)

## API Endpoints

### Patients

| Method | Path                   | Description                           |
| ------ | ---------------------- | ------------------------------------- |
| GET    | `/api/v1/patients`     | List with pagination, search, filters |
| POST   | `/api/v1/patients`     | Create                                |
| GET    | `/api/v1/patients/:id` | Get details                           |
| PATCH  | `/api/v1/patients/:id` | Update                                |
| DELETE | `/api/v1/patients/:id` | Soft delete                           |

### Staff

| Method | Path                             | Description                  |
| ------ | -------------------------------- | ---------------------------- |
| GET    | `/api/v1/staff`                  | List                         |
| POST   | `/api/v1/staff`                  | Create                       |
| GET    | `/api/v1/staff/:id`              | Get details                  |
| PATCH  | `/api/v1/staff/:id`              | Update                       |
| PUT    | `/api/v1/staff/:id/availability` | Update availability schedule |
| DELETE | `/api/v1/staff/:id`              | Soft delete                  |

### Contracts

| Method | Path                                     | Description             |
| ------ | ---------------------------------------- | ----------------------- |
| GET    | `/api/v1/contracts`                      | List                    |
| POST   | `/api/v1/contracts`                      | Create                  |
| GET    | `/api/v1/contracts/:id`                  | Get with Leistungen     |
| PATCH  | `/api/v1/contracts/:id`                  | Update                  |
| GET    | `/api/v1/patients/:patientId/contracts`  | Patient's contracts     |
| POST   | `/api/v1/contracts/:id/leistungen`       | Assign Leistungskomplex |
| DELETE | `/api/v1/contracts/:id/leistungen/:lkId` | Unassign                |

### Kostenträger

| Method | Path                                    | Description             |
| ------ | --------------------------------------- | ----------------------- |
| GET    | `/api/v1/kostentraeger`                 | List with search/filter |
| POST   | `/api/v1/kostentraeger`                 | Create                  |
| GET    | `/api/v1/kostentraeger/:id`             | Get                     |
| GET    | `/api/v1/kostentraeger/by-ik/:ikNummer` | Lookup by IK            |
| PATCH  | `/api/v1/kostentraeger/:id`             | Update                  |
| PATCH  | `/api/v1/kostentraeger/:id/active`      | Toggle active           |

### Leistungskomplexe (Catalog)

| Method | Path                                                | Description        |
| ------ | --------------------------------------------------- | ------------------ |
| GET    | `/api/v1/leistungskomplexe`                         | List by Bundesland |
| GET    | `/api/v1/leistungskomplexe/:id`                     | Get                |
| GET    | `/api/v1/leistungskomplexe/bundesland/:bld/catalog` | Full catalog       |
| GET    | `/api/v1/leistungskomplexe/supported-bundeslaender` | Available states   |
| GET    | `/api/v1/leistungskomplexe/:lkNumber/nrw`           | NRW LK by number   |

## Authentication & Multi-Tenancy

All endpoints require JWT authentication. The JWT payload must include:

```json
{
  "sub": "user-id",
  "tenantId": "tenant-uuid",
  "role": "admin|pflegeleitung|..."
}
```

**Multi-Tenancy Isolation:** Implemented via PostgreSQL RLS policies. Every query automatically scopes to the tenant in the JWT context:

```typescript
// Service automatically sets tenant context:
const db = await createTenantDb(tenantId);
```

## Response Format

### Success

```json
{
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 50,
    "total": 143
  }
}
```

### Errors

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "First name is required",
    "fields": {
      "firstName": "required"
    }
  }
}
```

## Example Requests

### Create Patient

```bash
curl -X POST http://localhost:3001/api/v1/patients \
  -H "Authorization: Bearer $JWT" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Anna",
    "lastName": "Mueller",
    "dateOfBirth": "1945-06-15",
    "pflegeGrad": "pg3",
    "kostentraegerId": "aok-nrw-id",
    "street": "Markt",
    "houseNumber": "1",
    "postalCode": "40210",
    "city": "Düsseldorf",
    "phone": "+49211..."
  }'
```

### List Staff with Filter

```bash
curl "http://localhost:3001/api/v1/staff?status=active&employmentType=vollzeit&page=1&limit=25" \
  -H "Authorization: Bearer $JWT"
```

### Create Contract & Assign Leistungskomplex

```bash
# Create contract
curl -X POST http://localhost:3001/api/v1/contracts \
  -H "Authorization: Bearer $JWT" \
  -d '{
    "patientId": "patient-id",
    "kostentraegerId": "aok-id",
    "contractNumber": "KV-001",
    "sgbType": "XI",
    "startDate": "2024-01-01"
  }'

# Assign LK
curl -X POST http://localhost:3001/api/v1/contracts/{contractId}/leistungen \
  -H "Authorization: Bearer $JWT" \
  -d '{
    "leistungskomplexId": "lk-01-id",
    "frequency": "daily"
  }'
```

## Database Schema

All entities are stored in PostgreSQL with:

- **tenant_id** for multi-tenant isolation (RLS enforced)
- **created_at**, **updated_at** timestamps
- **deleted_at** for soft-delete (NULL = active)
- Proper constraints and foreign keys

See `packages/db/src/schema/` for full schema definitions.

## Testing

### Unit Tests

```bash
# Run unit tests
pnpm test apps/api

# Tests cover:
# - Zod schema validation
# - Service CRUD operations
# - Tenant isolation
# - Filtering & pagination
```

### Seed Data

Test fixtures are pre-populated via `packages/db/seeds/stammdaten.ts`:

- 20 test patients
- 10 test staff members
- 3 test Kostenträger (AOK, DAK, TK)

Run seeds after migrations:

```bash
pnpm --filter db seed
```

## Environment Variables

```env
# Database connection
DATABASE_URL=postgresql://user:password@localhost:5432/aivio

# JWT
JWT_SECRET=your-secret-key

# Server
PORT=3001
HOST=0.0.0.0
NODE_ENV=development|production

# Logging
LOG_LEVEL=debug|info|warn|error
```

## DSGVO Compliance

- **No PII in logs** — use structured logging with field exclusion
- **Soft-delete only** — `deleted_at` timestamps, never permanent deletion
- **Consent tracking** — `consent_given_at` + `consent_document_url` on patients
- **Audit log** — all data changes recorded in `audit_events` table
- **Data minimization** — optional fields clearly marked

## Known Limitations / TODO

- OpenAPI Swagger endpoint (`/api/docs`) not yet wired
- Frontend not yet implemented (React 19, TanStack Query, mobile-first)
- Integration tests for multi-tenancy isolation need DB connection
- E2E scenarios (tour planning, billing workflow) not yet written
- Compliance validation rules (IK-Nummer format, Pflegegrad range) need stricter backend validation

## See Also

- [GRAAAAAA-16 Issue](GRAAAAAA/issues/GRAAAAAA-16)
- [Plan Document](GRAAAAAA/issues/GRAAAAAA-16#document-plan)
- Database Schema: `packages/db/src/schema/`
- Validation Schemas: `apps/api/src/schemas/stammdaten.ts`
