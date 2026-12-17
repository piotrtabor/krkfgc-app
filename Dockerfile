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
# The commit this image is built from (CI passes `sha-…`). Next stamps it on
# every page, and feeds send it, so an open overlay reloads after a deploy
# (issue 08). Declared after the install, so a new commit keeps its cache.
# Empty in a local build, which turns the reload off.
ARG NEXT_DEPLOYMENT_ID=""
ENV NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID
RUN pnpm build

FROM base AS run
WORKDIR /app
ARG NEXT_DEPLOYMENT_ID=""
ENV NODE_ENV=production PORT=3000 HOSTNAME=0.0.0.0 NEXT_DEPLOYMENT_ID=$NEXT_DEPLOYMENT_ID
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
# Uploaded files. Owned by node here, so the empty `media` volume that
# compose mounts over it starts with the same owner (issue 09).
RUN mkdir -p media && chown node:node media
USER node
EXPOSE 3000
CMD ["node", "server.js"]
