# 05 Full scoreboard tab

Status: todo
Covers: D1, D4, D5, D6, D9, D10, D11, F1 (dashboard feed), F3, O1
Depends on: 02

The dashboard's scoreboard tab does everything today's dashboard does, plus a draft that other people's saves never overwrite.

## What to build

- Scoreboard tab fields: game (from the room's games), title with a pick from the room's title presets, P1/P2 names and scores (≥ 0), scoreboard logo (from the room's logos) (0008). The room's lists are edited in customization (10); until then `createRoom` fills them with defaults.
- The overlay shows the title box and the scoreboard logo, and uses the chosen game's HUD layout (O1 complete).
- Dashboard draft: a pure reducer under `useRoomDraft`. Edits stay local until Save; DRAFT! shows while there are unsaved edits; Undo returns to the last save; Reset clears the tab; Swap names swaps names, not scores (0009).
- A save replaces the whole tab; the last save wins; an incoming update never overwrites an open draft.
- Dropdowns are controlled and follow remote updates when there is no draft (0047).
- "Last saved by {display name} · {time ago}". When someone else saves, the line is highlighted and a toast appears.
- The members-only dashboard feed `/r/{slug}/dashboard/feed` (0031, 0040). The overlay feed never carries display names or save times.
- Limits: the `save` bucket, 60 saves per member per minute; a rejected save tells the member to wait (0016).
- The dashboard UI is in English (0017).

## Acceptance checks

- [ ] Two browsers on one dashboard: B has a draft, A saves; B's draft stays, B sees the toast, and B's dropdowns don't jump.
- [ ] Without a draft, B's fields and dropdowns show A's save.
- [ ] Unit tests for the draft reducer: draft, Undo, Reset, Swap names, remote update with and without a draft.
- [ ] Integration test: the overlay feed's snapshot contains no display name or save time.
- [ ] The 61st save in a minute is refused with a "wait" message.
- [ ] Clearing a score field shows the field error with no console warnings (today a cleared score becomes `NaN` in the input's value), and a failed save shows a readable message, not an error code like "invalid".
