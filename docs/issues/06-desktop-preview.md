# 06 Desktop WYSIWYG preview

Status: done
Covers: D2
Depends on: 05

On a desktop (≥ 1024 px) the scoreboard tab shows the game's screenshot with the themed scoreboard boxes drawn on it, and the inputs sit on top of the boxes. On a phone the tab stays a plain form.

## What to build

- Reuse `<ScoreboardOverlay>` inside `<Canvas>` for the preview, fed from the draft instead of the feed, with the game's dashboard screenshot behind it.
- Inputs positioned over the boxes they edit.

## Acceptance checks

- [x] At 1280 px wide the preview shows; at 400 px the plain form shows.
- [x] Typing a name updates the preview immediately, before Save.
- [x] Switching the game swaps the screenshot and moves the boxes to that game's HUD layout.

## Decisions

- **The input is the text.** `<ScoreboardOverlay>` takes optional `fields` slots (title, names, scores). On the dashboard each slot is a transparent input with no border placed where the text goes, sized with the same `fitFontSize`, with an outline on hover and focus. On stream there are no slots and it renders text as before. Rejected: inputs covering the rendered text (the old app; you no longer see the overlay's text), and inputs beside the boxes (an exact preview, but against D2's "on top"). Known gap: a name too long even at 16 px scrolls inside the input while editing instead of ending in "…". Confirmed by the user after seeing it in the browser.
- **The dashboard's card widens to `max-w-5xl` (1024 px) at `lg` and up**; the rooms and customize pages keep `max-w-3xl`. The preview is about half size, so a player box is about 248×25 px with 13 px names. Rejected: also widening at `xl` (can come later if it feels cramped), and keeping 768 px (a 19 px box is too small for an input).
- **The preview has a fixed scale of 0.5 (960×540).** A wrapper sets `--canvas-scale: 0.5`, which `<Canvas>` already reads, so no JavaScript measures anything. Rejected: following the container's width (an effect, or CSS length division that not every browser supports yet), which would gain only a few pixels, since the card's content is 992 px at every desktop width.
- **Desktop and phone are switched by CSS only** (`hidden lg:block` / `lg:hidden`): both layouts render, so the server sends the right one on the first paint, with no jump after hydration. Every field exists twice, both copies on the same draft; the preview's inputs use `aria-label`s since two inputs can't share an `id`. Rejected: a JS media query, which renders the phone form on the server and swaps on every desktop load. The existing dashboard e2e tests run at a 400 px viewport; the preview's test at 1280 px.
- **The dashboard reads the room at depth 2; overlays keep depth 1.** The preview draws the draft's game, so `dashboard.games` carries each game's `hudLayout` and versioned screenshot URL, and a screenshot is two links from the room. Measured on the dev database (7 games, 50 reads): 7.0 ms at depth 1, 7.3 ms at depth 2; the message grows by about 1 KB. Rejected: a second query for the screenshots (more code for the same result), and depth 2 for overlays too (data they never use). A game with no screenshot shows a black background.
- **A red DRAFT! tint (`bg-red-800/40`) covers the screenshot while the tab has a draft**, as in the old app, in a layer under the boxes so the inputs stay readable. Rejected: only the header badge, which sits out of view while a member types in the preview.
- **A screenshot's file replaced in `/admin` doesn't refresh open dashboards** (accepted gap). A screenshot's users are games, not rooms, so the library hook finds no room to notify; the dashboard shows the new picture after the room's next save or a reload. Editing the game itself (a different screenshot) does refresh them. Rejected for now: following screenshot → games → offering rooms in the hook, a second hop in a subtle hook for rare library work.
- **The logo dropdown stays above the preview, next to Game**, not over the logo's place as in the old app. The user counts it an improvement: a logo is picked once per event, and the dropdown with thumbnails is wider than the logo's spot in the half-size preview. Only the texts (title, names, scores) are typed in the boxes.
- **On a desktop, the errors of the fields typed in the preview show under it, each named by its box** ("Title: …", "P1 score: …"), since the plain form that would show them is hidden (code review).
