# 07 Break overlay and break tab

Status: done
Covers: D3, D7, O3, O4, O5, O7, O9
Depends on: 05

The break screen: marquee, logo, message, tips, and a countdown timer controlled from the dashboard.

## What to build

- Live state: `BreakState`, `timerTarget({ hh, mm, tomorrow }, now)` in Europe/Warsaw, `countdown(target, serverNow)` (0010).
- Dashboard break tab: show message, message type (default, custom, timer), custom line above + text, timer HH:MM + "tomorrow", show tips; it uses the same draft rules as 05. `saveBreak` converts the timer to an absolute time on the server.
- `/r/{slug}/break`: marquee (theme images repeated to fill the width), mask with the theme gradient, main logo, break message, tips, footer. Polish text from the theme's overlay texts (0017).
- The countdown corrects for the clock offset between the overlay and the server; at zero it falls back to the default message.
- Tips rotate every 20 s with a cross-fade (fixes current bug 5).
- Overlay sections are memoized on their slice of the snapshot, and the feed client shares unchanged objects, so a score-only save doesn't restart the marquee or the tips (0036).
- Tips join the seed schema (`SeedData` in `src/seed/seed.ts`). `seed/seed-data.local.json` gets the 12 real tips and the "Czy wiesz, że..." heading from the old app (`../overlay/src/app/(overlays)/break/Tips.tsx`); the example file gets placeholders (0027). The startup seed only fills an empty library, so `test.krkfgc.pl` gets them when its database is emptied before the cutover (issue 15).

## Acceptance checks

- [x] Unit tests for `timerTarget` across a DST change and with "tomorrow", and for `countdown`.
- [x] A timer set on the dashboard counts down on the overlay even when the overlay PC's clock is a minute off. (e2e with the browser clock a minute slow, also before the feed connects.)
- [x] Renderer test: a score-only change doesn't restart the tips or the marquee (0036).
- [x] Tips cross-fade every 20 s. (Checked by the user on the dev server, 2026-12-15.)

## Decisions

- **No marquee images and a fixed main logo until issue 09** (2026-12-14). The image collections (Logos, MarqueeImages) come in 09, after this issue. The snapshot already has the shape 09 fills: `marquee` is an empty list, and `mainLogo` is the committed `bijatyki.png` for every room. The renderer and its "doesn't restart" test use fake image URLs. The fields that aren't images (gradient, overlay texts, tips) join the theme now. Rejected: the old app's marquee art (`1.png`–`6.png`) as local-only placeholders in a gitignored folder. It can't be committed (private repo, game art), and a local-only stand-in wasn't worth the setup for the short gap until 09.
- **Feed messages carry the server's time** (2026-12-14). Each feed message's data is `{ snapshot, serverTime }`, and the overlay page's first render passes `serverTime` too. The overlay keeps `offset = serverTime - Date.now()` from the latest message and counts down to `Date.now() + offset`. The network delay is ignored, because a countdown shows whole seconds. The snapshot itself stays room state only. Rejected: a separate `clock` event (a server timer per feed for a value that drifts slowly), and the HTTP `Date` header (`EventSource` can't read headers, and it has only whole seconds).
- **The tip on screen is derived from the clock** (2026-12-14): `index = Math.floor(serverNow / 20_000) % tips.length`, from the shared `useNow` clock (a 1 s tick for the break overlay). All tips are stacked, and CSS fades between them. No effect and no timer state, so a save, a reconnect or an OBS reload can't restart the rotation, and two overlays show the same tip. A change to the tips list may jump to another tip once. Rejected: a local `setInterval` from tip 0 (the old app's approach), which needs an effect, needs memoization to survive saves, and restarts on every reload.
- **Our own `replaceEqualDeep` for structural sharing** (2026-12-14), in `src/realtime/`, used by `useRoomFeed` (0036). It handles plain JSON only. Measured on a snapshot with everything planned through issue 10: about 4 KB with the 12 tips (10 KB with 50), and the compare costs about as much as the `JSON.parse` already done (7–9 µs per message). Rejected: `@tanstack/query-core` (a dependency for one function outside its documented API), and splitting the feed into one event per section (about 250 lines over 6–8 files; every command would have to name the sections it changed, and a theme save would still need sharing inside its section to keep the marquee running).
- **Only the timer target is stored; the dashboard derives HH:MM and "tomorrow" from it** (2026-12-14). `timerInputs(target, now)` in `src/live-state/` is the inverse of `timerTarget`: HH:MM is the target's time in Europe/Warsaw, and "tomorrow" means the target's Warsaw date is after today's. The dashboard derives them on the client from the shared clock, so "tomorrow" clears at midnight, and re-saving unchanged inputs gives the same instant. Rejected: storing the typed inputs next to the target (two copies that can disagree; after midnight an unchanged re-save would move the timer by a day).
- **A timer time that has passed is rejected** (2026-12-14). `saveBreak` checks the target against the server's clock, only when the message type is timer, and answers on the field: `18:00 has passed. Tick "tomorrow" for 18:00 tomorrow.` Rejected: rolling forward to the next 18:00 on its own (a typo such as 08:00 for 20:00 puts a wrong countdown on stream without a word), and accepting it (the overlay shows the default message at once, and nothing tells the member).
- **The break tab's draft holds the timer as its target instant** (2026-12-14, while building). The field is one `<input type="time">` (the system picker on phones) plus a "Tomorrow" checkbox, both derived through `timerInputs`. A draft then compares two instants, so 05's draft rules hold without a clock in the reducer. On Save the tab sends HH:MM and "tomorrow", and the server converts them (D7). A room that has never had a timer offers the next whole hour in Warsaw.
- **The marquee has a black base** (2026-12-14, while building). The mask is 70% black, so without images the OBS scene behind would show through at 30%. Images cover the base.
- **Before the first feed message, the overlay's clock offset comes from the page's render time** (2026-12-14, from the review). It is taken when the page starts in the browser, so it runs a little behind by the page's load time; each feed message replaces it. Without it, an overlay on a PC whose clock is off showed the wrong countdown until its feed connected.
- **From the second review** (2026-12-15):
  - An empty custom message is rejected on save, on its field. It put a blank where the message goes on stream.
  - A room with no tips shows no tips section on the overlay, not a heading over an empty space, and the break tab says so. Existing rooms have no tips until the cutover reseed (issue 15).
  - The overlay's clock ticks every 250 ms. A 1 s tick that lands just before a whole second skipped countdown seconds whenever the timer ran a few ms late.
  - Kept: the dashboard opens on the Scoreboard tab after a reload. Kept: near midnight, "tomorrow" is read on the member's device clock, so a device clock on the other side of midnight from the server moves the timer by a day; rare, and the countdown on stream shows it.
  - The tip limit (500 characters) moves to issue 12: the overlay's font sizes change there.
- **Kept after the review** (2026-12-14):
  - The renderer test checks that a score-only change keeps the same marquee and tip DOM nodes. A CSS animation restarts only when its element is remounted, so that is what the stream would show. `memo` and structural sharing save render work and aren't tested by render counts, which would tie the test to the implementation.
  - A save that isn't a timer still recomputes the stored target from HH:MM, so a target that has passed may move. A passed target is never shown, and the next timer save sets a new one.
  - `footer` is an overlay text: GLOSSARY's "Overlay texts" and issue 10 list it.
