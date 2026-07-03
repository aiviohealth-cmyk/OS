FROM node:24-alpine AS base
RUN npm install -g pnpm@9.15.0

# --- Dependencies ---
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY apps/web/package.json ./apps/web/
COPY packages/db/package.json ./packages/db/
COPY packages/ui/package.json ./packages/ui/
RUN pnpm install --frozen-lockfile --prod=false

# --- Builder ---
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/web/node_modules ./apps/web/node_modules
# CACHE_BUST must come before COPY . . so each new SHA invalidates the source layer
ARG NEXT_PUBLIC_API_URL
ARG CACHE_BUST
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
RUN echo "Build cache bust: $CACHE_BUST"
COPY . .
RUN pnpm --filter @orai/db build
RUN pnpm --filter @aivio/ui build 2>/dev/null || true
RUN pnpm --filter @orai/web build

# --- Runner ---
FROM node:24-alpine AS runner
WORKDIR /app
# ARG here keys the runner-stage GHA cache entry per SHA, preventing BuildKit from
# restoring stale .next/static COPY layers from the external cache before the builder
# stage finishes (root cause of 3x stale-deploy regression GRAAAAAA-9622).
ARG CACHE_BUST
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1

RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs

COPY --from=builder /app/apps/web/public ./apps/web/public
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/apps/web/.next/static ./apps/web/.next/static

USER nextjs
EXPOSE 3000
ENV PORT=3000 HOSTNAME="0.0.0.0"
CMD ["node", "apps/web/server.js"]
