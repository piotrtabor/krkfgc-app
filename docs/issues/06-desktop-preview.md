# 06 Desktop WYSIWYG preview

Status: todo
Covers: D2
Depends on: 05

On a desktop (≥ 1024 px) the scoreboard tab shows the game's screenshot with the themed scoreboard boxes drawn on it, and the inputs sit on top of the boxes. On a phone the tab stays a plain form.

## What to build

- Reuse `<ScoreboardOverlay>` inside `<Canvas>` for the preview, fed from the draft instead of the feed, with the game's dashboard screenshot behind it.
- Inputs positioned over the boxes they edit.

## Acceptance checks

- [ ] At 1280 px wide the preview shows; at 400 px the plain form shows.
- [ ] Typing a name updates the preview immediately, before Save.
- [ ] Switching the game swaps the screenshot and moves the boxes to that game's HUD layout.
