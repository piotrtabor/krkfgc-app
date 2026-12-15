# Payload CMS v3: self-hosting research

Researched 2026-12-04. Versions checked on npm on that date: `payload` **3.94.2** is `latest` (published 2026-11-24). A **4.0.0-beta.12** is on the `beta` tag, and the GitHub `main` branch is already 4.0 (its `packages/payload/package.json` says `4.0.0-beta.12`). **All v3 source citations below are from the `3.x` branch, not `main`.** The `main` templates already differ from v3. For example, `main` uses `@payloadcms/transformer-sharp` with `upload.transformers`, while 3.x passes `sharp` to the config directly. Payload docs pages "Edit on GitHub" link to `blob/3.x/docs/...`, so payloadcms.com/docs currently documents 3.x.

- npm dist-tags (`npm view payload dist-tags`): latest 3.94.2, beta 4.0.0-beta.12, canary 4.0.0-canary.20261204. Source: https://www.npmjs.com/package/payload
- `@payloadcms/next@3.94.2` peer deps: `next` `>=15.2.9 <15.3.0 || >=15.3.9 <15.4.0 || >=15.4.11 <15.5.0 || >=16.4.5 <17.0.0`. Source: https://www.npmjs.com/package/@payloadcms/next

---

## Answers

1. **DB adapters:** Mongo (`@payloadcms/db-mongodb`), Postgres (`@payloadcms/db-postgres`, plus `db-vercel-postgres`) and SQLite (`@payloadcms/db-sqlite`) are the official adapters, and none is labeled beta. Only the Cloudflare D1 SQLite adapter is marked beta. On Postgres and SQLite, Drizzle `push` syncs the schema in dev only. Production uses `payload migrate:create` and `payload migrate`, or `prodMigrations` at startup. SQLite caveats: transactions are off by default and not recommended, so multi-step writes are not atomic. Locking is managed with `busyTimeout` and `wal`. The adapter depends on `@libsql/client` 0.14.0, which uses native `libsql` binaries. The database file comes from a `file:./x.db` URL.
2. **Auth:**
   - a. The local email/password strategy is on by default, and `disableLocalStrategy` turns it off. Self-registration is effectively off by default, because the default `create` access is "any logged-in user".
   - b. Users can be created in the admin panel. `/create-first-user` works only while there are no users. Forgot-password and verify need an email adapter (nodemailer or resend). Without one, Payload only logs a warning.
   - c. `auth.strategies` takes `{ name, authenticate({ payload, headers, ... }) => { user } }`. There is **no official OAuth or Discord plugin**, only community ones.
   - d. Use a `roles` field with `saveToJWT`. Collection access can return a boolean or a query. Field access is boolean only.
   - e. Yes: set `access.create: ({req:{user}}) => user?.roles?.includes('admin')`.
3. **Auth in app code:** `const payload = await getPayload({ config })` then `await payload.auth({ headers: await headers() })` gives `{ user, permissions }`. This works in server components, server actions and route handlers (with `req.headers`). Custom `endpoints` exist on the root config, collections and globals, and they are **not authenticated by default**. The Local API has `overrideAccess: true` by default. Pass `overrideAccess: false, user` to enforce access control.
4. **Uploads:** Files go to `staticDir` (default: the collection slug). Payload serves them through `/api/<slug>/file/<filename>`, applying the collection's `read` access. `imageSizes` needs `sharp` passed to `buildConfig`. In Docker, mount a volume at `staticDir`, because the template Dockerfile does not create one. Payload docs give **no backup guidance**.
5. **Self-hosting:** Use `next build` and `next start`, or `output: 'standalone'` with `node server.js`. The official template Dockerfile is multi-stage on Node 22 Alpine and runs as a non-root user. The template's `docker-compose.yml` is **for dev only** and uses Mongo. The env vars are `PAYLOAD_SECRET` and **`DATABASE_URL`**; current templates use `DATABASE_URL`, not `DATABASE_URI`. Payload docs have no reverse-proxy guidance. The Next.js docs recommend nginx in front and turning off buffering for streaming.
6. **Jobs and realtime:** The jobs queue (tasks, workflows, queues) can run with `autoRun` cron inside a dedicated server, which fits a VPS. `afterChange` runs inside the DB transaction. Payload has **no built-in realtime push to site visitors**. Live Preview uses `window.postMessage` between the admin panel and the iframe, so it only reaches editors. The only websocket is the dev HMR socket.
7. **Raw Postgres:** Yes. `payload.db.pool` is a node-postgres `Pool`, and `payload.db.drizzle` is the Drizzle instance; both are typed in the 3.x source. For `LISTEN`, call `pool.connect()` and hold that client permanently, which uses up one of the 10 default pool slots. Opening a separate `pg.Client` is cleaner. Payload documents neither approach.

---

## 1. Database adapters

**Official adapters.** The database overview says Payload "officially supports" MongoDB (Mongoose), Postgres (Drizzle) and SQLite (Drizzle). It gives no beta or stable labels and does not recommend one over the others (https://payloadcms.com/docs/database/overview). The `3.x` `packages/` folder contains `db-mongodb`, `db-postgres`, `db-vercel-postgres`, `db-sqlite` and `db-d1-sqlite` (https://github.com/payloadcms/payload/tree/3.x/packages). `create-payload-app` offers MongoDB, PostgreSQL, SQLite, Vercel Postgres and Cloudflare D1 SQLite, again with no beta labels (https://github.com/payloadcms/payload/blob/3.x/packages/create-payload-app/src/lib/select-db.ts).

**Stability.**

- The only "beta" label in the 3.x database docs is on the D1 adapter: "This adapter is currently in beta as it is new and could be subject to changes" (https://payloadcms.com/docs/database/sqlite). D1 read replicas are also marked "experimental", as is the Postgres `schemaName` option (https://payloadcms.com/docs/database/postgres).
- `@payloadcms/db-postgres`, `@payloadcms/db-sqlite` and `payload` are all at 3.94.2 on npm and released in lockstep (https://www.npmjs.com/package/@payloadcms/db-postgres, https://www.npmjs.com/package/@payloadcms/db-sqlite).
- The only SQLite feature gap is the Point field, according to https://payloadcms.com/docs/database/overview.

**Migrations.** Source: https://payloadcms.com/docs/database/migrations

- Postgres and SQLite: Drizzle `push` mode is on by default **in development only**. The docs say "do not mix 'push' and migrations with your local development database".
- Create migrations with `payload migrate:create` once a feature is finished. Run them with `payload migrate` before the build, for example `payload migrate && pnpm build`.
- For long-running servers, you can pass the migrations to the adapter as `prodMigrations`. Payload then runs pending ones at startup in production.
- Relational databases need migrations in every non-development environment. MongoDB only needs them when existing data must be transformed.
- Each adapter page also documents the `push` option: https://payloadcms.com/docs/database/postgres and https://payloadcms.com/docs/database/sqlite.

**SQLite caveats for production.** Source: https://payloadcms.com/docs/database/sqlite

- **Transactions are disabled by default** (`transactionOptions: false`). The docs call them "not fully supported or recommended because enabling them can cause database locking issues". As a result, nested operations that pass `req` are **not atomic**, and partial writes can survive a failure. https://payloadcms.com/docs/database/transactions repeats this.
- **Concurrency:** the tools are `busyTimeout` (default `0` ms) and `wal`, which defaults to a 64 MB journal size limit and `synchronous: 'FULL'` when enabled. In the 3.x source, `connect.ts` issues `PRAGMA busy_timeout`, `PRAGMA journal_mode = WAL` and `PRAGMA synchronous` against the libsql client (https://github.com/payloadcms/payload/blob/3.x/packages/db-sqlite/src/connect.ts). The docs make no explicit statement on multi-process writers. UNVERIFIED: any official guidance on running more than one Node process against one SQLite file.
- **The libsql dependency:** `@payloadcms/db-sqlite@3.94.2` depends on `@libsql/client` **0.14.0**, exactly pinned (https://www.npmjs.com/package/@payloadcms/db-sqlite). That package depends on `libsql ^0.4.4`, which ships native prebuilt binaries as optional dependencies, including `@libsql/linux-x64-musl`, so Alpine is covered (https://www.npmjs.com/package/libsql). The adapter passes `client` options straight to `createClient` from `@libsql/client`, and `client.url` is required (https://payloadcms.com/docs/database/sqlite).
- **File location:** `create-payload-app` writes `DATABASE_URL=file:./<name>.db`, which is relative to the process CWD (https://github.com/payloadcms/payload/blob/3.x/packages/create-payload-app/src/lib/select-db.ts). In Docker, point the URL at a mounted volume, for example `file:/data/app.db`. Recommending a volume is my inference; the docs give no guidance on file placement (UNVERIFIED as official guidance).

---

## 2. Auth

### a. Local strategy and self-registration

`auth: true` on a collection adds `email`, `hash` and `salt` and turns on the local strategy. Passwords are stored as PBKDF2-SHA256 with 600,000 iterations by default (https://payloadcms.com/docs/authentication/overview). The built-in strategies are HTTP-only cookies, JWT and API keys. Other options:

- `disableLocalStrategy` ("Only use this property if you have replaced Payload's auth mechanisms with your own")
- `tokenExpiration`, `maxLoginAttempts`, `lockTime`, `verify`, `forgotPassword`, `cookies`, `loginWithUsername`, `useAPIKey`
- `useSessions`, which defaults to true. With `false`, JWTs cannot be revoked.

There is **no "disable registration" flag**. Registration is simply the `create` operation on the auth collection, which `access.create` controls.

- The default access function for every operation is `Boolean(user)`, so any **logged-in** user passes (https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/auth/defaultAccess.ts, applied in https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/collections/config/defaults.ts).
- Docs: "By default, all Access Control functions require that a user is successfully logged in" (https://payloadcms.com/docs/production/deployment).
- Anonymous visitors therefore cannot self-register unless you open up `create`. However, any logged-in user **can** create users by default, so set `create` explicitly (see 2e).

### b. Admin-only user creation and email requirements

- The admin panel has a `/create-first-user` route (https://payloadcms.com/docs/admin/overview). `registerFirstUser` throws `Forbidden` once any user exists (https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/auth/operations/registerFirstUser.ts). After that, admins create users through the normal Create view, subject to `access.create`.
- If no email adapter is configured, "Payload will log a warning on startup notifying that email is not configured. A warning message will also be logged on any attempt to send an email" (https://payloadcms.com/docs/email/overview). Forgot-password and verify emails therefore **need an adapter to actually deliver**. The official adapters are `@payloadcms/email-nodemailer`, which works with any SMTP transport, and `@payloadcms/email-resend`.
- Forgot password lives under `auth.forgotPassword` (`expiration`, `generateEmailHTML`, `generateEmailSubject`, `minRequestInterval`, default 15 s). The built-in reset page is at `${serverURL}/admin/reset/${token}` (https://payloadcms.com/docs/authentication/email).
- The Local API `forgotPassword` accepts `disableEmail`. This is useful for creating accounts in code and sending users to your own password-setup flow (https://payloadcms.com/docs/authentication/operations). That it returns the token is implied by the doc example but not stated (UNVERIFIED).
- Without email, an admin can also simply set a password for the user in the admin panel. This is standard behavior; I did not find a doc page that states it (UNVERIFIED).

### c. Custom strategies and OAuth

- `auth.strategies: [{ name, authenticate }]`. `authenticate({ payload, headers, canSetHeaders, isGraphQL, req })` returns `{ user, responseHeaders? }`. The `user` must be a user document that includes `collection`, or `null`.
- Since v3, Payload uses its own strategy system instead of Passport. Changing a strategy needs a full server restart, because strategies are not hot-reloaded. Source: https://payloadcms.com/docs/authentication/custom-strategies
- **No official OAuth or Discord plugin.** The 3.x `packages/` folder has no auth or OAuth package (https://github.com/payloadcms/payload/tree/3.x/packages), and the 3.x docs contain no mention of "oauth" or "discord" (I grepped `docs/` on the 3.x branch). Community options exist, such as `payload-auth-plugin` (which lists Discord), `payload-oauth2` and `payload-authjs`. These are third-party and their quality is UNVERIFIED. The realistic path is a custom strategy, or a Next.js route that handles the Discord OAuth callback, upserts the user and logs them in. That design is my inference.

### d. Roles and access-control patterns

- Collection access functions are `create`, `read`, `update`, `delete`, plus `admin` and `unlock` on auth collections and `readVersions` on versioned ones. `read`, `update` and `delete` may return a **query** (a where constraint) instead of a boolean (https://payloadcms.com/docs/access-control/collections).
- Field access functions are `create`, `read` and `update`, and they are **boolean only**. A denied read strips the field; a denied create or update silently drops the value (https://payloadcms.com/docs/access-control/fields).
- `saveToJWT` on a field (for example `roles`) puts its value into the token, so it is on `req.user` without a DB lookup (https://payloadcms.com/docs/authentication/token-data).
- Use the `admin` access function to keep non-admins out of the admin panel (https://payloadcms.com/docs/access-control/collections).

### e. Only admins create users

Yes. Set it on the users collection:

```ts
access: {
  create: ({ req: { user } }) => Boolean(user?.roles?.includes('admin'))
}
```

The pattern comes from the collection access docs (https://payloadcms.com/docs/access-control/collections). Also guard the `roles` field with field-level `create` and `update` access, so users cannot promote themselves (https://payloadcms.com/docs/access-control/fields).

---

## 3. Calling auth from app code

- **Get an instance:** `import { getPayload } from 'payload'; import config from '@payload-config'; const payload = await getPayload({ config })`. Inside hooks and access functions, use `req.payload` instead (https://payloadcms.com/docs/local-api/overview).
- **Current user:** use `payload.auth({ headers })`, which returns the user, permissions and response headers. The example uses `const headers = await nextHeaders(); await payload.auth({ headers, canSetHeaders: false })` (https://payloadcms.com/docs/local-api/overview).
  - **Server actions:** the same pattern with `'use server'` and `headers` from `next/headers`. `login`, `logout` and `refresh` helpers are exported from `@payloadcms/next/auth` and must be wrapped in server functions (https://payloadcms.com/docs/local-api/server-functions).
  - **Server components:** the same `headers()` call works.
  - **Route handlers:** pass `request.headers`. This follows from the API shape; I found no dedicated doc example (UNVERIFIED).
- **Custom endpoints:** the `endpoints` array exists on the root config, collections and globals, with `{ path, method, handler(req) => Response }`. They mount under `routes.api` (default `/api`), and collection endpoints sit under the collection slug.
  - Docs: "Custom endpoints are not authenticated by default. You are responsible for securing your own endpoints", so check `req.user` yourself.
  - The body is not parsed automatically. Use `addDataAndFileToRequest` or `req.json()`. Endpoints also do not handle CORS by default (`headersWithCors`).
  - For routes outside `/api`, the docs suggest a Next.js Route Handler.
  - Source: https://payloadcms.com/docs/rest-api/overview
- **`overrideAccess`:** "By default, this property is set to true within all Local API operations." To enforce access control, pass `overrideAccess: false` and `user` (https://payloadcms.com/docs/local-api/overview, https://payloadcms.com/docs/access-control/overview). The Local API ignores access control unless you opt in. That matters for any server action that acts on behalf of a visitor.
- Pass `req` to nested Local API calls to share the transaction. On SQLite this does not make them atomic (https://payloadcms.com/docs/local-api/overview).

---

## 4. Upload collections

- **Storage location:** `upload.staticDir` is "the folder directory to use to store media in. Can be either an absolute path or relative to the directory that contains your config. Defaults to your collection slug" (https://payloadcms.com/docs/upload/overview).
- **Serving:** 3.x registers `GET /:collection/file/:filename` on every upload collection (https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/uploads/endpoints/index.ts).
  - The handler runs `checkFileAccess`, then reads from `staticDir || slug` with `fs` (https://github.com/payloadcms/payload/blob/3.x/packages/payload/src/uploads/endpoints/getFile.ts). Files are therefore streamed through Node, with the collection's `read` access applied. Docs: "All files that are uploaded to each Collection automatically support the `read` Access Control function" (https://payloadcms.com/docs/upload/overview).
  - The blank template's `next.config.ts` allows `next/image` for `/api/media/file/**` (https://github.com/payloadcms/payload/blob/3.x/templates/blank/next.config.ts).
- **Image sizes, `sharp` and limits:**
  - `imageSizes` creates resized and cropped variants. `withoutEnlargement`, `generateImageName`, focal point and crop are available.
  - "for image resizing to work, `sharp` must be specified in your Payload Config". In 3.x this is the top-level `sharp` property: `import sharp from 'sharp'; buildConfig({ ..., sharp })` (https://payloadcms.com/docs/upload/overview, https://payloadcms.com/docs/configuration/overview, https://github.com/payloadcms/payload/blob/3.x/templates/blank/src/payload.config.ts).
  - `sharp` is **not** a dependency of `payload` itself; it appears only in devDependencies (https://www.npmjs.com/package/payload). Your app must install it.
  - Default upload limits are 50 MiB per request, 20 MiB per file and 3 files, configured through top-level `upload` (https://payloadcms.com/docs/upload/overview).
  - In standalone builds you may need `outputFileTracingIncludes` for `node_modules/sharp/**/*` (https://nextjs.org/docs/app/api-reference/config/next-config-js/output).
- **Docker:**
  - Payload docs warn that ephemeral filesystems "can lose uploads on restart" and say to use persistent storage or a cloud storage adapter (https://payloadcms.com/docs/production/deployment).
  - The 3.x template Dockerfile creates only `.next` and runs as `nextjs` (uid 1001). It creates no media folder or volume (https://github.com/payloadcms/payload/blob/3.x/templates/blank/Dockerfile).
  - You must mount a volume at `staticDir`, ideally an absolute path, writable by uid 1001. This is my inference from the above.
- **Backups:** the Payload docs say nothing about backups beyond "take a backup" in the rich-text migration guide (grep of 3.x `docs/`). Back up the DB and `staticDir` together yourself (UNVERIFIED as official guidance).
- Optional official storage adapters: S3, R2, Azure, GCS, Uploadthing and Vercel Blob. These keep file URLs proxied through Payload so access control still applies (https://payloadcms.com/docs/upload/storage-adapters).

---

## 5. Self-hosting

- Payload builds and runs as a normal Next.js app. Use the `build` script, then `start`, not `next dev` (https://payloadcms.com/docs/production/deployment). `next start` supports image optimization, `after()` and the filesystem cache on a single instance with persistent disk (https://nextjs.org/docs/app/guides/self-hosting, lastUpdated 2026-12-03).
- **Standalone mode:** set `output: 'standalone'` to get `.next/standalone/server.js`. `public` and `.next/static` are **not copied** unless you copy them yourself. `PORT` and `HOSTNAME` are read from the environment. `.env` and `.env.production` loaded at build time are copied into the standalone output, so keep secrets out of them (https://nextjs.org/docs/app/api-reference/config/next-config-js/output, lastUpdated 2026-12-01).
- **Official Dockerfile** (https://github.com/payloadcms/payload/blob/3.x/templates/blank/Dockerfile):
  - Multi-stage on `node:22.23.5-alpine` with `libc6-compat`. Works with npm, yarn or pnpm, based on the lockfile.
  - Copies `.next/standalone` and `.next/static`, runs as user `nextjs` (1001), exposes 3000 and starts with `CMD HOSTNAME="0.0.0.0" node server.js`.
  - The file's header comment says you must set `output: 'standalone'` yourself; the blank template's `next.config.ts` does not set it.
  - It does **not** run migrations, so add `payload migrate` or use `prodMigrations`.
- **docker-compose:** the template file runs `pnpm dev` with a `mongo` service and a commented-out `postgres` service. It is a **development** setup (https://github.com/payloadcms/payload/blob/3.x/templates/blank/docker-compose.yml, https://payloadcms.com/docs/production/deployment).
- **Environment variables:**
  - `PAYLOAD_SECRET` goes into `secret`, described as "A secure, unguessable string that Payload will use for any encryption workflows" (https://payloadcms.com/docs/configuration/overview).
  - The database variable is **`DATABASE_URL`**. The 3.x `.env.example` has `DATABASE_URL` and `PAYLOAD_SECRET`, and `create-payload-app` writes `DATABASE_URL` (https://github.com/payloadcms/payload/blob/3.x/templates/blank/.env.example, https://github.com/payloadcms/payload/blob/3.x/packages/create-payload-app/src/lib/manage-env-files.ts). The deployment docs mention `DATABASE_URL` and `PAYLOAD_CONFIG_PATH`, not `DATABASE_URI`.
  - The variable name is your choice, since you pass it into the adapter config yourself.
- **Other security settings:** `serverURL`, `csrf` (a whitelist of origins whose cookies are accepted) and `cors` live in the root config (https://payloadcms.com/docs/configuration/overview). Use secure cookies behind SSL (https://payloadcms.com/docs/production/deployment).
- **Reverse proxy:**
  - **Payload docs have no reverse-proxy guidance.** A grep of the 3.x `docs/` for "nginx", "reverse proxy" and "x-forwarded" found nothing.
  - The **Next.js docs** recommend "a reverse proxy (like nginx) in front of your Next.js server rather than exposing it directly to the internet". For streaming, turn off nginx buffering with `X-Accel-Buffering: no` (https://nextjs.org/docs/app/guides/self-hosting).
  - How Payload derives its origin behind a proxy (`serverURL` versus `X-Forwarded-*`) is UNVERIFIED. Setting `serverURL` explicitly is the safe choice.

---

## 6. Jobs queue, hooks, realtime

- **Jobs queue:** Tasks are functions, Workflows are ordered tasks that can be retried, Jobs are instances of either, and Queues are groups of jobs. They can run in four ways:
  - `autoRun` cron inside the Next process, "dedicated servers only", which handles both scheduling and running
  - the `payload jobs:run --cron ... --queue ...` bin script
  - `GET /api/payload-jobs/run` for serverless
  - `payload.jobs.run()`

  "Never use `autoRun` on serverless platforms." Do not combine `autoRun` with the `handle-schedules` script on the same queue (https://payloadcms.com/docs/jobs-queue/overview). On a single VPS, `autoRun` is the documented fit. Jobs are persisted in the DB and picked up on the cron tick, so this is not realtime.

- **Hooks:** `afterChange` receives `doc`, `previousDoc`, `operation`, `req`, `context`, `collection` and `data` (https://payloadcms.com/docs/hooks/collections).
  - A hook that returns a Promise is awaited. A hook that returns nothing is not (https://payloadcms.com/docs/hooks/overview).
  - Hooks run within the operation's transaction (Postgres by default, Mongo only on replica sets, SQLite off). The docs warn that un-awaited async work "may fail resulting in an OK response being returned with response data that is not committed" (https://payloadcms.com/docs/database/transactions).
  - **There is no documented post-commit hook.** A notification sent from `afterChange` on Postgres can therefore fire before the commit. That is my inference; for Postgres `NOTIFY` it is actually fine, because `NOTIFY` inside a transaction is delivered only on commit (Postgres semantics, not verified here).
- **Realtime and live preview:**
  - Live Preview renders your front end in an **iframe inside the admin panel**. "The Admin Panel communicates with your app through window.postMessage events" (https://payloadcms.com/docs/live-preview/overview).
  - Server-side mode uses `RefreshRouteOnSave`, which calls `router.refresh()` on each save or autosave (https://payloadcms.com/docs/live-preview/server). Client-side mode uses `subscribe` from `@payloadcms/live-preview` (https://payloadcms.com/docs/live-preview/client).
  - It only reaches the editor's own iframe and is **not** a push channel to public visitors.
  - The only websocket in the 3.x docs is the dev HMR socket, which has a `PAYLOAD_HMR_URL_OVERRIDE` override (https://payloadcms.com/docs/troubleshooting/troubleshooting).
  - **Payload has no built-in realtime, SSE or websocket API for app clients.** You must build your own, for example SSE in a route handler fed by `afterChange` or Postgres `LISTEN`.

---

## 7. Raw Postgres access (LISTEN/NOTIFY)

- Docs: "After Payload is initialized, this adapter will expose the full power of Drizzle to you." Use `payload.db.drizzle` with `sql` templates (https://payloadcms.com/docs/database/postgres). `db.execute(sql\`...\`)` appears in the migration examples (https://payloadcms.com/docs/database/migrations).
- **3.x source** (https://github.com/payloadcms/payload/blob/3.x/packages/db-postgres/src/types.ts, https://github.com/payloadcms/payload/blob/3.x/packages/db-postgres/src/connect.ts):
  - `PostgresAdapter` has `pool: Pool` and `poolOptions: PoolConfig`, both from `pg`, plus `pg: PgDependency` and `drizzle`.
  - `connect()` runs `this.pool = new this.pg.Pool(this.poolOptions)` and then `drizzle({ client: this.pool, ... })`.
  - You can also inject your own `pg` module through the adapter's `pg` argument.
  - So `payload.db.pool` is a real node-postgres Pool at runtime. Payload documents neither this field nor the injection argument as public API (UNVERIFIED as stable API).
- **LISTEN needs a dedicated client:**
  - In node-postgres, `pool.connect()` checks out a client, and you "must release" it. `pool.query` uses any idle client for a single query only. The default pool `max` is 10 (https://node-postgres.com/apis/pool). That page belongs to node-postgres, not Payload.
  - So `payload.db.pool.connect()` and then `client.query('LISTEN chan')` works, but it permanently takes one pool slot. Payload's pool also reconnects on errors, but your checked-out client would not.
  - **Recommended:** open a separate `new pg.Client({ connectionString: process.env.DATABASE_URL })` for `LISTEN`, using the same `pg` 8.20.0 that `@payloadcms/db-postgres@3.94.2` depends on (https://www.npmjs.com/package/@payloadcms/db-postgres). Reconnect it yourself.
  - `NOTIFY` can go through `payload.db.drizzle.execute(sql\`NOTIFY ...\`)`or`pg_notify()`.
  - Be careful with read replicas: when `readReplicas` is set, `drizzle` is wrapped with `withReplicas`.
- There is no equivalent on SQLite. `payload.db.client` is a libsql `Client` (https://github.com/payloadcms/payload/blob/3.x/packages/db-sqlite/src/types.ts), and SQLite has no LISTEN/NOTIFY.

## 8. Login limits and session refresh

Added 2026-12-12 while building issue 02, against `payload` **3.95.0**. Decisions: 0055, 0057.

- **No rate limiter in v3.** The v3 migration guide lists "Removal of rate-limiting": "Now only available if using custom server and using express or similar" (https://github.com/payloadcms/payload/blob/main/docs/migration-guide/v3.mdx). "Preventing Production API Abuse" (https://payloadcms.com/docs/production/preventing-abuse) offers only `maxLoginAttempts` and `lockTime` for login.
- **Account lockout.** `maxLoginAttempts` "Automatically locks out a user from authenticating if this limit is passed. Set to `0` to disable." `lockTime` is in milliseconds (https://payloadcms.com/docs/authentication/overview). Defaults in source: 5 attempts, 10 minutes (`dist/collections/config/defaults.js`).
- **Hooks on login.** The docs describe `beforeOperation` as for "side-effects that run before an operation begins" but don't list the operations (https://payloadcms.com/docs/hooks/collections). The source shows `loginOperation` calling it first, before the password check (`dist/auth/operations/login.js`). `beforeLogin` runs only after the password is correct; `afterLogin` runs on success.
  - REST (`POST /api/users/login`, also used by the `/admin` login form, `@payloadcms/next/dist/views/Login/LoginForm`) and the Local API (`payload.login`) both run `loginOperation`. Verified by a proof of concept and guarded by `tests/int/users.int.spec.ts`.
  - The collection `afterError` hook runs only from `routeError` (REST), not for Local API calls (`dist/utilities/routeError.js`).
  - The Local API passes `req.headers` through (`dist/utilities/createLocalReq.js`), so hooks see `X-Forwarded-For`.
- **OWASP.** "The counter of failed logins should be associated with the account itself, rather than the source IP address" (Authentication Cheat Sheet). IP blocking "should not be used as the sole or primary defense due to the ease in circumvention" (Credential Stuffing Prevention Cheat Sheet). Both favor layered defenses.
- **Sessions.** `useSessions` defaults to true: each login adds a session to the user row, and the JWT carries its id (`sid`). The JWT strategy loads the user row on every request and rejects a token whose session is gone, so logout revokes it (`dist/auth/strategies/jwt.js`). `refreshOperation` moves the session's `expiresAt` and signs a new token for the same `sid` (`dist/auth/operations/refresh.js`).
- **Cookies in Next.js.** A Server Component can't set cookies while it renders; server actions and route handlers can (`node_modules/next/dist/docs/01-app/03-api-reference/04-functions/cookies.md`). `@payloadcms/next/auth` has `login` and `refresh` server functions, but its `login` doesn't pass request headers to Payload, so a per-IP hook would see no client IP. We call `payload.login` with the headers ourselves (`src/access/signIn.ts`).
