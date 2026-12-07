# A Game is the game's identity; each surface adds optional data to it

A **game** is one fighting game, identified by its name and short code. There is one Game entity, and everything that mentions a game refers to it. Each surface adds its own data to the game: the overlay adds the HUD layout and the dashboard screenshot (0007), and the future timetable may add, for example, a timetable logo. Each surface uses only the games that have the data it needs. A game without a HUD layout is not offered in the dashboard. A game without a timetable logo shows its name in a time box.

In v1 the HUD layout stays required, because every v1 game is added for the overlay. When the timetable arrives, its fields are added as nullable columns and the HUD layout becomes optional. Both are simple, safe migrations. Keeping one entity means a later feature that joins surfaces (e.g. the overlay switching game from the event timetable) needs no mapping between them.

Marquee images stay separate library items. Whether a game owns its artwork is decided with the timetable or webpage.

## Considered Options

- **Separate overlay-game and timetable-game entities.** Rejected: two names for the same thing, and a mapping between them that drifts ("SF6" vs "Street Fighter 6"). Merging them later would mean moving data and rewriting references.
- **A Game identity with a separate HUD layout record.** Rejected for now: extra structure with one user in v1. The layout can be pulled out later if it grows (e.g. per-resolution variants).
- **Adding timetable fields in v1.** Rejected: nothing in v1 uses them, and adding them later is a safe migration.
