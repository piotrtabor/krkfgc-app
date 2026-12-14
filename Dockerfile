# The production image (issue 03): Next.js standalone output, run as the
# image's non-root `node` user. Built by GitHub Actions only, never on the
# VPS (0023).
FROM node:26.15.0-alpine AS base

FROM base AS build
WORKDIR /app
# Node 25+ no longer ships corepack; the version matches packageManager.
RUN npm install -g pnpm@10.34.9
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM base AS run
WORKDIR /app
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0
# The app's files stay owned by root, so the app can't change its own code.
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
# Standalone output leaves public/ out: the manifest's icons live there.
COPY --from=build /app/public ./public
# The placeholder library. The VPS mounts its own seed folder over this,
# with the real seed-data.local.json (0027).
COPY seed/seed-data.example.json ./seed/
# Next.js writes its cache here at runtime.
RUN mkdir -p .next/cache && chown node:node .next/cache
USER node
EXPOSE 3000
CMD ["node", "server.js"]
