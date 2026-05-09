# Aivio Health Platform

Ambulante Pflege – digitalisiert.

## Monorepo Structure

```
aivio-platform/
├── apps/
│   ├── api/          # Fastify + TypeScript backend (Port 3001)
│   └── web/          # Next.js 15 + React 19 frontend (Port 3000)
├── packages/
│   ├── db/           # Drizzle ORM + PostgreSQL 16 schema
│   └── ui/           # Shared UI components
├── .github/
│   └── workflows/    # CI/CD (GitHub Actions)
├── k8s/              # Kubernetes manifests (Hetzner k3s)
├── docker-compose.yml  # Local development
└── turbo.json        # Turborepo config
```

## Tech Stack

| Layer       | Technology                                   |
| ----------- | -------------------------------------------- |
| Frontend    | Next.js 15, React 19, TypeScript             |
| Backend     | Fastify 5, Node.js 22                        |
| Database    | PostgreSQL 16 (RLS multi-tenancy)            |
| ORM         | Drizzle ORM                                  |
| AI          | Anthropic Claude (voice-to-doc, agent layer) |
| CI/CD       | GitHub Actions + GHCR                        |
| Infra       | Hetzner Cloud (Nürnberg), k3s                |
| Monitoring  | Sentry (self-hosted), Prometheus, Grafana    |
| Package Mgr | pnpm 9 + Turborepo 2                         |

## Quick Start (Local Development)

```bash
# Prerequisites: Node.js 22, pnpm 9, Docker

# 1. Start local services
docker compose up -d

# 2. Install dependencies
pnpm install

# 3. Set up environment
cp .env.example .env.local
# Edit .env.local with your values

# 4. Run database migrations
pnpm db:migrate

# 5. Start development servers
pnpm dev
# → Frontend: http://localhost:3000
# → API:      http://localhost:3001
# → Mailpit:  http://localhost:8025
```

## Branch Naming

```
GRAAAAAA-{N}/{short-description}
```

Example: `GRAAAAAA-15/dev-environment-setup`

## Deployment

| Environment | Trigger           | URL                          |
| ----------- | ----------------- | ---------------------------- |
| Staging     | Push to `develop` | https://staging.aivio.health |
| Production  | Git tag `v*.*.*`  | https://aivio.health         |

## Infrastructure

- **Staging:** 178.105.36.41 (CX23, 2vCPU/4GB)
- **Production:** 178.104.244.149 (CCX13, 2 dedicated vCPU/8GB)
- **Load Balancer:** 46.225.38.202

DNS Records needed at your domain registrar:

```
A   aivio.health          → 46.225.38.202
A   staging.aivio.health  → 178.105.36.41
A   api.aivio.health      → 46.225.38.202
```
