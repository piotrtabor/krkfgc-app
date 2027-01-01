# KRK FGC overlay app

Payload 3 inside Next.js, on Postgres. Hosted stream overlays for KRK FGC events: members drive a room's live state from a dashboard, and OBS shows the room's overlays, which update over Server-Sent Events.

## Start here

- **Progress**: read `docs/progress.md` first. It says where the work stopped and what's next.
- **Issues**: work comes from `docs/issues/NN-*.md` (0041), built with the steps in `.claude/skills/slice/SKILL.md` (`/slice NN`). The PR that finishes an issue sets its `Status:` to `done` in the same commit.
- **Terms**: use the words in `GLOSSARY.md` in code, docs and UI (a room's data connection is a **feed**; the match display is the **scoreboard**).
- **Design**: `docs/module-map.md` names the modules and their interfaces. `docs/PRD.md` holds the requirement IDs that issues cite.
- **Decisions**: `docs/adr/`, indexed by topic in `docs/adr/README.md`. Write an ADR when a future reader would likely undo or re-argue the decision without knowing why; the signals (surprising, real trade-off, costly to reverse outside the code) are in that README. Other decisions go in a `## Decisions` section of the issue they were made in.

## Rules that the code doesn't show

- Room commands (`src/rooms/commands.ts`) are the only write path to a room: validate, save through Payload, then `notifyRoomsChanged` (0028, 0038). Pages and server actions are one-line adapters over a command.
- Overlays and the overlay feed are public and read-only, and they never carry member data (0002, 0031).
- Members' pages use shadcn/ui components with minimal Tailwind (U1). Add a component with `pnpm dlx shadcn@latest add <name>` when a page first needs it. Overlays never load this CSS (0059).
- Theme colors are strict hex only, so a color can never carry CSS (0021).
- A change to a collection's fields needs a migration: `pnpm payload migrate:create <name>`, committed with the change. Development pushes the schema; production only runs migrations, at startup. `pnpm migrate:check` (in CI) fails without one.
- The public hostname lives only in `SITE_HOSTNAME` on the VPS (0042). Build absolute URLs with `siteUrl()`; never read the hostname in `next.config.ts` or a `NEXT_PUBLIC_` var, which are frozen at build time.
- American English spelling (`color`, `center`), enforced by cspell in `pnpm lint` (0051). Add genuine project terms and names to `words` in `cspell.json`.
- Comments say _why_ the code is the way it is, or cite the ADR that decided it. Plans and history live in `docs/issues/` and git, so a comment stays true until the code changes.
- In a Payload hook, use `req.context` (not the hook's `context` argument), and only after your last `await`. A Payload call given `req` can replace `req.context`, so `req.context[key] = await …` writes into a discarded object.
- Real tips and other private content stay out of the public repo: they go in `seed/seed-data.local.json`, which is gitignored (0027).

## Local setup

1. Node from `.nvmrc`, pnpm 10.
2. `cp .env.example .env`, then `pnpm db:up` (Postgres 18 in Docker, on host port 5433).
3. `pnpm seed`, then `pnpm dev`. Sign in as the seeded `E2E_ADMIN_EMAIL`; without the `E2E_*` variables, `http://localhost:3000/admin` asks for the first account, which becomes the admin (0056). Then open `http://localhost:3000/rooms`.
4. For `pnpm test:e2e`, set `E2E_MEMBER_EMAIL`, `E2E_MEMBER_PASSWORD`, `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` in `.env` (see `.env.example`) and run `pnpm seed` again: it creates that member and that admin, and Playwright signs in as them.
5. A second dev server (another worktree, or an agent's) gets its own databases and port: two servers on one database undo each other's schema push, and `pnpm test:int` empties its test database every run. `pnpm db:clone <name>` copies the dev database and prints the `.env` lines; `pnpm db:clone --all` makes every copy again. Run that server with `next dev -p 3001` and its e2e with `E2E_BASE_URL=http://localhost:3001`.

## Testing on a phone

The session cookie is always `Secure`, so a phone can't sign in over `http://<lan-ip>:3000`. Use an HTTPS tunnel instead: `cloudflared tunnel --url http://localhost:3000` (install with `winget install Cloudflare.cloudflared`), then open the printed `https://….trycloudflare.com` address on the phone. OBS keeps using `localhost`. `allowedDevOrigins` in `next.config.ts` lets the tunnel reach the dev server. Chrome may warn about a password used on a deceptive site: it distrusts `trycloudflare.com` addresses, so give dev accounts a password used nowhere else.

## Tests

- Unit tests sit next to their module (`*.test.ts`). Integration tests (`tests/int`) run against the real `krkfgc_test` database. No mocking Payload (0039). Each test makes its own rooms with unique slugs.
- `pnpm test:e2e` runs Playwright against the dev server and the dev database, which must be seeded first.
- To test the production image locally: `docker build -t ghcr.io/piotrtabor/krkfgc-app:local .`, copy `ops/prod/` and `seed/seed-data.example.json` (into `seed/`) to a scratch folder with a `.env` from `ops/prod/.env.example` (`SITE_HOSTNAME=localhost`, `IMAGE_TAG=local`), then `docker compose up -d --pull missing`. Create the e2e member and the e2e admin (`role: admin`) through `/api/users` as the first admin, and run `E2E_BASE_URL=https://localhost pnpm test:e2e`.
- Locally every login shares one IP bucket (there's no Caddy to add `X-Forwarded-For`), and the e2e run adds one failed login. If sign-in says "Too many failed logins from this network", restart `pnpm dev`: the counter lives in memory (0057).

## Working with the user

The user is a frontend developer learning backend through this project. When a design choice comes up, explain the concept with a small code sketch, take choices one at a time, and recommend one option for them to confirm. Product decisions are theirs.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
