# A visual HUD layout editor comes after v1

After v1 we build a visual editor for a game's HUD layout: a member drags the existing scoreboard-overlay elements (scoreboard boxes, title box, scoreboard logo) over the game's dashboard screenshot, with a live preview. The editor writes the same number fields that v1 members type in by hand (0007), on the fixed 1920×1080 canvas (0018). It adds no new data and no new overlay elements, so v1's library model needs no change for it. v1 ships with number fields only.

## Considered Options

- **Build the editor in v1.** Rejected: number fields are enough to add and tune a game, and the editor is not needed for the first event.
- **Free-form text boxes per game (adding new elements, not only moving existing ones).** Rejected: it would turn the HUD layout into a list of arbitrary overlay elements and change how themes (0022) style them; nothing needs it.
- **Leave it as an unplanned "maybe later".** Rejected: the user wants it planned for after v1.
