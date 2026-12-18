# Load test

`pnpm load:test` (`ops/load/load-test.ts`) checks that the VPS holds a busy event (X3, issue 14). It opens 10 rooms (`load-01` … `load-10`, created on the first run). Each room gets 29 overlay feeds and one dashboard in headless Chromium, which is 30 feeds, the room limit (0016). Then every room saves a new P1 score every 15 s, staggered, for 15 minutes. For each save, the script measures the time until each overlay feed receives it, on this machine's clock.

Run it from your PC, not from the VPS: the traffic has to cross the internet and Caddy as an event's does.

## Before

The site must run issue 14's version first (merged and deployed): the setting needs its code and compose file, which the deploy copies from `main`.

1. **A member account** on the site. Put it in your local `.env`:
   ```sh
   LOAD_MEMBER_EMAIL=…
   LOAD_MEMBER_PASSWORD=…
   # Optional: LOAD_BASE_URL (default https://test.krkfgc.pl), LOAD_MINUTES (default 15)
   ```
2. **Lift the per-IP limit** on the VPS. All the feeds come from your one IP, and an event allows 20 per IP (issue 14, Decisions). As `deploy`, in `~/krkfgc`:
   ```sh
   echo OVERLAY_FEEDS_PER_IP=400 >> .env
   docker compose up -d
   docker compose exec app printenv OVERLAY_FEEDS_PER_IP   # 400: the setting is on
   ```
3. **Watch the server** in a second SSH window during the run:
   ```sh
   docker stats --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}'
   ```
   Note the app's and Postgres's highest CPU and memory.

## Run

```sh
pnpm load:test
```

It prints one line a minute: open feeds, drops, saves, and that minute's latency. At the end it prints the whole run's result:

- **Feeds:** connections made, and how many dropped, failed to connect or got `busy`. A clean run has 290 connections and no drops.
- **Saves:** how many worked, and the save round trip (click to "Saved").
- **Save click to overlay feed:** latency p50, p95 and max over every delivery, timed from the click, so it includes the save itself. Also the deliveries missed: a feed open at the save that didn't get it within 10 s.
- **Dashboard feeds dropped:** each room's 30th feed, in Chromium.

The app also logs a warning while the setting is on, once Payload has started (on the first request after a restart).

The exit code is 0 only when nothing dropped, failed or was missed.

## After

**Turn the limit back on.** As `deploy`, in `~/krkfgc`:

```sh
sed -i '/^OVERLAY_FEEDS_PER_IP=/d' .env
docker compose up -d
docker compose exec app printenv OVERLAY_FEEDS_PER_IP   # prints nothing: the limit is 20 again
```

Record the numbers in issue 14.
