FROM node:24-alpine AS base
RUN npm install -g pnpm@9.15.0

# --- Dependencies ---
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/db/package.json ./packages/db/
COPY packages/ui/package.json ./packages/ui/
RUN pnpm install --frozen-lockfile --prod=false

# --- Builder ---
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY --from=deps /app/packages/db/node_modules ./packages/db/node_modules
ARG CACHE_BUST=1
COPY . .
RUN pnpm --filter @orai/db clean && pnpm --filter @orai/api clean
RUN pnpm --filter @orai/db build
RUN pnpm --filter @orai/api build

# --- Runner ---
FROM node:24-alpine AS runner
RUN npm install -g pnpm@9.15.0
WORKDIR /app
ENV NODE_ENV=production

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/api/package.json ./apps/api/
COPY packages/db/package.json ./packages/db/
COPY packages/ui/package.json ./packages/ui/
RUN pnpm install --frozen-lockfile --prod

COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/src/modules/email/templates ./apps/api/dist/modules/email/templates
COPY --from=builder /app/packages/db/dist ./packages/db/dist
COPY packages/db/migrations ./packages/db/migrations

EXPOSE 3001
CMD ["node", "apps/api/dist/index.js"]
