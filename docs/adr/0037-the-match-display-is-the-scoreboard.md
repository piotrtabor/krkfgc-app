# The match display is called the scoreboard

"Score" now means only a player's number (the 2 in 2–1). The display that shows the game, title, player names, scores and logo during a match is the **scoreboard**: the scoreboard overlay at `/r/{slug}/scoreboard`, the scoreboard tab, the scoreboard logo and the scoreboard boxes. In code: `liveScoreboard`, `ScoreboardState`, `saveScoreboard`, `<ScoreboardOverlay>`. The rename was made before any code or OBS URL existed, so ADRs 0008, 0009, 0019–0022, 0033, 0035 and 0036 were updated in place. `docs/current-overlay.md` keeps the old app's names (`/gameScore`).

## Considered Options

- **Keeping "score" for both.** Rejected: a word for both a part and the whole made `saveScore` read as "save the numbers only".
- **Match** (match overlay, match tab). Rejected: the fighting game community uses match, set and game loosely, "game" is already the Game entity, and "which match?" becomes ambiguous once a timetable exists.
- **HUD.** Rejected: the glossary reserves it for the game's own health bars and timer (HUD layout).
