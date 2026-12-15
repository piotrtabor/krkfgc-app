# 05 Full scoreboard tab

Status: done
Covers: D1 (without the logo), D4, D5, D6, D9, D10, D11, F1 (dashboard feed), F3, O1 (without the logo)
Depends on: 02

The dashboard's scoreboard tab does everything today's dashboard does, plus a draft that other people's saves never overwrite.

## What to build

- Scoreboard tab fields: game (from the room's games), title with a pick from the room's title presets, P1/P2 names and scores (≥ 0) (0008). The scoreboard logo moved to issue 09 (see Decisions). The room's lists are edited in customization (10); until then `createRoom` fills them with defaults.
- The overlay shows the title box and uses the chosen game's HUD layout (O1 except the logo).
- Dashboard draft: a pure reducer under `useRoomDraft`. Edits stay local until Save; DRAFT! shows while there are unsaved edits; Undo returns to the last save; Reset clears the tab; Swap names swaps names, not scores (0009).
- A save replaces the whole tab; the last save wins; an incoming update never overwrites an open draft.
- Dropdowns are controlled and follow remote updates when there is no draft (0047).
- "Last saved by {display name} · {time ago}". When someone else saves, the line is highlighted and a toast appears.
- The members-only dashboard feed `/r/{slug}/dashboard/feed` (0031, 0040). The overlay feed never carries display names or save times.
- Limits: the `save` bucket, 60 saves per member per minute; a rejected save tells the member to wait (0016).
- The dashboard UI is in English (0017).

## Acceptance checks

- [x] Two browsers on one dashboard: B has a draft, A saves; B's draft stays, B sees the toast, and B's dropdowns don't jump.
- [x] Without a draft, B's fields and dropdowns show A's save.
- [x] Unit tests for the draft reducer: draft, Undo, Reset, Swap names, remote update with and without a draft.
- [x] Integration test: the overlay feed's snapshot contains no display name or save time.
- [x] The 61st save in a minute is refused with a "wait" message.
- [x] Clearing a score field shows the field error with no console warnings (today a cleared score becomes `NaN` in the input's value), and a failed save shows a readable message, not an error code like "invalid".

## Decisions

- **The scoreboard logo moved to issue 09** (2026-12-14). Logos are a library collection that 09 builds, together with the upload rules (size cap, sandbox headers). Building logos here would either pull part of 09 forward or put uploads on the test site without their headers. 09 adds the logo field, the room's logo list and the logo on the overlay to the draft that 05 builds.
- **Default title presets are a constant in code** (2026-12-14): `DEFAULT_TITLE_PRESETS` in `src/rooms/rules.ts`, the old app's seven titles (`KRK FGC Exhibitions` and six `KRK FGC {game} Swiss`). `createRoom` and the migration for existing rooms both use it. A seed-file list would need a new place in the database (such as a Payload global) for a list that customization (10) makes per-room anyway. A new room's games list starts as all games.
- **DRAFT! shows only while the draft differs from the save** (2026-12-14). The reducer holds `{ saved, draft }`; after every action, a draft equal to `saved` becomes `null`. Typing a letter and deleting it, swapping names twice, or a remote save of exactly the draft's values all close the draft. The old app's flag stayed on after any keystroke until Save or Undo, so stale drafts blocked remote updates.
- **"Last saved by" is a relationship to the user** (2026-12-14): `liveScoreboard.savedBy` (relationship to users) and `savedAt`. The snapshot's `depth: 1` read fills in the user, and only the dashboard audience gets `lastSave: { by, at }`. A rename shows up, and a deleted user shows as "a removed member". Copying the name at save time would store it twice and miss renames.
- **"Time ago" ticks from a shared clock store** (2026-12-14): `useNow()` reads a module-level clock with `useSyncExternalStore`; one 10-second interval runs while anything subscribes. Its server snapshot is `null`, so the server renders the line without the time and the browser fills it in, with no hydration mismatch. Formatting is a pure, unit-tested function. `useEffect` + `setInterval` was the alternative; effects are a last resort here. Showing the absolute time instead would change D6.
- **A cleared score field holds `null` in the draft** (2026-12-14). The input shows `''`; Save sends `null`, and the server's zod rule answers "A score must be a number" under the field. Keeping the raw text instead (`'3'`) would make the draft's types differ from the save's and complicate the draft-vs-save compare.
- **The save limit is checked inside the room command** (2026-12-14), right after the actor check: `rateLimit('save', userId)`. A refusal is the value `{ ok: false, error: 'rate-limited', retryAfterS }`, shown as "Too many saves. Wait {n} s and try again." Every attempt by a signed-in member counts, valid or not. Commands are the only write path (0038), so the break tab's save (07) gets the limit too. A check in the server action would make it more than a one-line adapter.
- **A signed-out dashboard feed request gets a `401`** (2026-12-14; reversed by issue 08, Decisions: a `200` with a `signed-out` event). EventSource stops retrying on a non-200 answer, and the dashboard says to sign in again; issue 08's sign-in dialog re-opens the feed after signing in. The 200-plus-event pattern of "busy" (0016) and "not-found" (0048) fits states that fix themselves; a signed-out tab can only wait for the member, so retrying would only add load.
- **"Someone else saved" means a save from another tab** (2026-12-14). The command returns its `savedAt`; the tab remembers it, and any other `lastSave.at` that arrives while the dashboard is open highlights the line and shows the toast. The same member on a phone and a laptop gets the notice too, which is what it is for (0009: what you see may have been replaced). Comparing member ids would miss that, and `lastSave` no longer carries an id.
- **Reset clears names and scores, not the game or title** (2026-12-14), as in the old app. Reset happens between matches, and the game and title belong to the event, not the match; clearing the title would mean re-picking it after every match.
