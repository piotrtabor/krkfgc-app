# 14 Load test

Status: done
Covers: X3
Depends on: 08

Prove that the VPS holds a busy event before the first one.

## What to build

- A script, kept in the repo, that runs against the deployed app: about 10 rooms × 30 overlay feeds (about 300 connections) plus steady dashboard saves, at the limits in 0016. Pick the tool in this issue.
- The script measures update latency: the time from a save to the event arriving on the feeds.
- Run it against `test.krkfgc.pl` from a machine outside the VPS, and watch CPU and memory with `docker stats`.
- The feed caps (30 per room, 20 per IP) mean the script needs several source IPs or a test-only setting; decide which in this issue.

## Acceptance checks

- [x] The run holds about 300 feeds for at least 10 minutes with no dropped connections.
- [x] CPU and memory stay at acceptable levels, and update latency stays low. Record the numbers in this issue.

## Results

Run of 2026-12-31 from the user's PC against `test.krkfgc.pl` (commit `c51096e`), 15 minutes, 10 rooms × 29 overlay feeds + 1 dashboard:

| Measure                    | Result                                                                    |
| -------------------------- | ------------------------------------------------------------------------- |
| Overlay feeds              | 290 connections; 0 dropped, 0 failed to connect, 0 `busy`                 |
| Dashboard feeds            | 10; 0 dropped                                                             |
| Saves                      | 600, each one delivered to all 29 overlay feeds of its room               |
| Deliveries                 | 17,400; 0 missed                                                          |
| Save click to overlay feed | p50 184 ms, p95 238 ms, max 298 ms; no upward trend over the run          |
| App, highest               | 54% CPU, about 230 MiB (`docker stats`, where 100% is one of the 4 vCPUs) |
| Postgres, highest          | 15% CPU, about 35 MiB                                                     |

The script's save round trip (p50 37 ms) is left out: its timer stopped at the previous save's "Saved". Fixed after the run; the click-to-feed latency is measured separately and wasn't affected.

After the run, `OVERLAY_FEEDS_PER_IP` was removed, and 22 feeds opened from one IP gave 20 snapshots and 2 `busy`: the limit is back.

## Decisions

- **The load script is TypeScript, run with `tsx`**, using Node's `fetch` for the feeds. 300 streams are light for one Node process, and the save-to-arrival measurement is custom in any tool. Rejected: k6 (SSE only through the third-party `xk6-sse` extension, in a custom build); Artillery (SSE through a plugin, and the measurement still needs custom code).
- **The per-IP limit is lifted by a temporary setting on the VPS:** `OVERLAY_FEEDS_PER_IP` in `.env` overrides the 20 (0016) while the test runs, then the line is removed. The app logs a warning at startup while it is set. The run goes through the same code and Caddy as an event, and the per-room limit stays real. Rejected: several source machines (cost, coordination, and latency across clocks); a secret header that skips the limit (a permanent bypass in production code).
- **Saves go through real dashboards in headless Chromium,** driven by Playwright as a library: the script signs in as a member (`LOAD_MEMBER_EMAIL`, `LOAD_MEMBER_PASSWORD` in the local `.env`), creates or reuses the 10 rooms through the dialog, and saves by filling a score and clicking Save. Each dashboard also opens its room's dashboard feed, the 30th. Rejected: calling the server action over HTTP (its `Next-Action` id changes with every build); a test-only save route (a new write path, which AGENTS.md rules out).
- **Load shape:** 29 overlay feeds per room opened over about 30 s, one dashboard per room, then every room saves every 15 s, staggered, for 15 minutes. 40 saves a minute in total stays under the member's 60 (0016), and about 4 a minute per room is several times a real station's rate. No flag for a faster rate until there is a need.
