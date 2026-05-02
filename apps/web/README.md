# Aivio Frontend — Doku-Modul Mobile App

Mobile-first React 19 + Next.js 15 frontend for structured nursing documentation (Pflegedokumentation).

## Architecture

### Offline-First + Mobile-First

The Doku-Modul is designed for nurses working in homes without consistent connectivity.

- **IndexedDB**: Local-first data store (doc entries, care plans, SIS assessments, templates)
- **Service Worker**: Background sync, offline cache, network resilience
- **Optimistic UI**: All mutations written to IndexedDB immediately, synced to server when online
- **Auto-sync**: Queued operations automatically sync when connection resumes
- **Mobile-first**: <3 second load on mid-range Android (480px viewport), operable with gloves

### Project Structure

```
src/
├── app/
│   ├── doku/          # Pflegedokumentation (doc entries, templates)
│   ├── tours/         # Touren-Modul routes
│   └── layout/        # Shared layouts
├── components/
│   ├── doku/          # Doc entry forms, viewers, templates
│   ├── tours/         # Tour planner, check-in/out
│   └── common/        # Shared UI (buttons, modals, inputs)
├── lib/
│   ├── offline/       # IndexedDB, Service Worker, sync logic
│   ├── api/           # API client with offline queueing
│   ├── db/            # (placeholder for database hooks)
│   └── types.ts       # Domain model types
├── hooks/
│   └── useOfflineSync.ts  # Offline state management
└── tests/
    └── fixtures/      # Mock data, test factories
```

### Core Libraries

- **Next.js 15**: App Router, Server Components, incremental static regeneration
- **React 19**: Latest hooks, concurrent rendering
- **TypeScript**: Full type safety
- **Tailwind CSS**: Mobile-first responsive design
- **Vitest**: Unit & component tests
- **Playwright**: E2E tests with network throttling
- **Zod**: Runtime schema validation

## Development

### Setup

```bash
pnpm install
pnpm dev  # Runs on http://localhost:3000
```

### Testing

```bash
pnpm test                    # Unit tests
pnpm exec playwright test    # E2E tests (requires browser)
```

### Building

```bash
pnpm build
pnpm start
```

## Offline Sync Flow

1. User creates doc entry while offline → written to IndexedDB + UI updates immediately
2. Service Worker queues request if offline
3. When connection resumes:
   - Auto-sync triggers via `Background Sync API`
   - Queued items sent to `/api/sync/bulk`
   - Server processes atomically, returns conflict resolution
   - Client updates IndexedDB with server state
4. If conflict detected: user prompted with merge UI

## Key Types

- `DocEntry`: Individual doc entry (visit note, incident, etc.)
- `SISAssessment`: Structured Information Set (multi-section form)
- `CarePlan`: Care plan (Maßnahmenplanung) with measurable items
- `DocTemplate`: Reusable template for common doc types

See `src/lib/types.ts` for full schema.

## API Contract

All endpoints follow REST conventions:

- `POST /api/doc-entries` — Create entry
- `GET /api/doc-entries/{id}` — Fetch entry
- `PATCH /api/doc-entries/{id}` — Update entry
- `GET /api/sync/delta?since={timestamp}` — Incremental sync
- `POST /api/sync/bulk` — Sync queued operations

Offline queueing automatically retries failed mutations.

## Mobile Testing

Use Chrome DevTools throttling to simulate 3G / slow networks:

```bash
# Run Playwright tests with network throttling
pnpm exec playwright test --headed --project=chromium
```

Toggle offline mode in DevTools → Network tab → Offline checkbox.

## Performance Targets

- **Load**: <3s on mid-range Android (Snapdragon 665, 4GB RAM)
- **Input latency**: <100ms (optimistic UI renders immediately)
- **Sync latency**: <1s for small entries, <5s for bulk
- **Bundle**: <150KB gzipped (including React, offline stack)

## Deployment

Runs on container with Next.js export:

```bash
docker build -t aivio-web .
docker run -p 3000:3000 aivio-web
```

See `Dockerfile` for production build config.

## Known Limitations

- Offline mutations not encrypted (rely on HTTPS + device lock)
- No conflict resolution UI yet (Phase 2)
- Voice transcription client-side only (awaiting backend model)
- No P2P sync between devices

## Next Steps

1. Await Figma mockups ([GRAAAAAA-92](/GRAAAAAA/issues/GRAAAAAA-92))
2. Build component library (forms, cards, modals)
3. Implement doc entry screens
4. Add SIS assessment builder
5. E2E test suite with Playwright
