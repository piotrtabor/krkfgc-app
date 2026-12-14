# 07 Break overlay and break tab

Status: todo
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

- [ ] Unit tests for `timerTarget` across a DST change and with "tomorrow", and for `countdown`.
- [ ] A timer set on the dashboard counts down on the overlay even when the overlay PC's clock is a minute off.
- [ ] Renderer test: a score-only change doesn't restart the tips or the marquee (0036).
- [ ] Tips cross-fade every 20 s.
