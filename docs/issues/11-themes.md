# 11 Themes

Status: todo
Covers: C5, C6, T1, T2, T3
Depends on: 10

Themes are named bundles of look settings that rooms copy (0022).

## What to build

- Load a theme into a room (`loadTheme`): copies its values; later changes to the theme don't affect the room.
- "Save as theme" (`saveAsTheme`): save the room's look as a new theme or overwrite an existing one.
- Themes listed, edited and deleted in `/admin` (0024), validated by the same `ThemeValues` schema as customization.
- The seeded bijatyki and krashout themes can't be deleted (`isSeededTheme`).

## Acceptance checks

- [ ] Loading krashout into a room changes its overlays; editing krashout afterwards doesn't.
- [ ] "Save as theme" creates a theme that another room can load.
- [ ] Deleting bijatyki in `/admin` is refused.
- [ ] An invalid colour in `/admin` is refused with the same message as in customization.
