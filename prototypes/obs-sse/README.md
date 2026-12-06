# PROTOTYPE: SSE overlay in an OBS browser source (throwaway)

**Question (ADR 0015):** can an overlay served over Server-Sent Events by a Next.js route handler, running in a real OBS browser source, (1) receive live updates promptly, (2) recover on its own from a dropped network, and (3) recover from a server restart, including a stretch where the server answers with errors?

This is not production code: there's no auth and no persistence, and it will be deleted. After the verdict it is kept on a throwaway branch (`prototype/obs-sse`) and removed from `main`.

## Run (server PC)

```
pnpm install
pnpm proto        # next build, then a supervisor that restarts the server 10 s after a crash
```

- The server listens on `0.0.0.0:3999`.
- Open `http://localhost:3999/control` in a normal browser.
- On Windows, allow the port once from an admin PowerShell:
  `New-NetFirewallRule -DisplayName "PROTOTYPE obs-sse 3999" -Direction Inbound -Protocol TCP -LocalPort 3999 -Action Allow -Profile Private`

## Setup (OBS PC, same LAN)

1. Add a browser source with URL `http://<server-ip>:3999/overlay`, width 1920 and height 1080. Leave "Shutdown source when not visible" and "Refresh browser when scene becomes active" **off** unless a test says otherwise.
2. In the bottom-left corner, the overlay shows its connection status, how long ago the last message arrived, latency, connect counters, the Chromium version, visibility, and an event log.

Latency is only accurate when both PCs' clocks are in sync (Windows time sync is usually within about 100 ms). Use it as a rough guide.

## Tests

| # | Do | Pass when |
| --- | --- | --- |
| T1 | Click P1 +1 a few times, then "Start auto" for a minute | Scores change within ~0.5 s, and none are skipped |
| T2 | Click "Drop all connections" | Status goes to reconnecting and back to open within ~2 s; the score is right |
| T3 | Click "blackhole", then click P1 +1, wait 30 s, click "normal" | The score does **not** change during blackhole, and within ~15 s the watchdog logs "silent". After "normal" it recovers by itself and shows the new score |
| T4 | Click "503" (this also cuts open connections), wait 30 s, click "normal" | The log shows "CLOSED for good, watchdog will recreate"; after "normal" it recovers by itself |
| T5 | Click "404", wait 30 s, click "normal" | Same as T4 |
| T6 | Click "Crash server" | The log shows errors during the 10 s outage, then a new server boot ID. The score resets to 0, because the prototype keeps state in memory only (the real app saves it, ADR 0028). Clicks after recovery show up |
| T7 | **Real network drop:** on the OBS PC, unplug the cable or turn Wi-Fi off for 60 s, then reconnect. While it's off, click P1 +1 on `/control` | Recovers within ~15 s of reconnecting and shows the score that changed during the outage |
| T8 | Hide the source (eye icon) or switch to another scene for 5 min, with "auto" running; then show it again | Shows the current score at once (note the visibility value and any lag) |
| T9 | Turn on "Shutdown source when not visible", then hide and show the source | The overlay reloads and shows the current score |
| T10 | Leave "auto" running for 1 hour | Still updating; the connect counters haven't grown without a reason |

## Results

Record the OBS version and the Chromium version shown on the overlay, then pass/fail and notes for each test.
