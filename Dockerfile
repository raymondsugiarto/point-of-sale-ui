# syntax=docker/dockerfile:1.7
#   deps    -> pnpm fetch (cached layer)
#   builder -> next build (output: "standalone")
#   runner  -> minimal Node image running .next/standalone/server.js
ARG NODE_VERSION=22-alpine

FROM node:${NODE_VERSION} AS deps
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10 --activate
COPY pnpm-lock.yaml package.json ./
RUN pnpm fetch --frozen-lockfile

FROM node:${NODE_VERSION} AS builder
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10 --activate
# next.config.ts rewrites /api/* to this target; Next resolves rewrites at build time, so it must be
# present here (build arg), not as a runtime env var. Default: the API container on the `platform` network.
ARG API_PROXY_TARGET=http://brewflow-api:3061
ENV API_PROXY_TARGET=${API_PROXY_TARGET}
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Do NOT set NEXT_PUBLIC_API_BASE_URL: the UI then calls /api on its own domain and forwards it to
# the API, so one image serves every domain.
ENV NEXT_TELEMETRY_DISABLED=1 NODE_ENV=production
RUN pnpm install --offline --frozen-lockfile && pnpm build

FROM node:${NODE_VERSION} AS runner
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3060 HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 --ingroup nodejs nextjs
COPY --from=builder --chown=nextjs:nodejs /app/public           ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static     ./.next/static
USER nextjs
EXPOSE 3060
CMD ["node", "server.js"]
