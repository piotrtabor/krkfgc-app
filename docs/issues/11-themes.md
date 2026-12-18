# 11 Themes

Status: done
Covers: C5, C6, T1, T2, T3
Depends on: 10

Themes are named bundles of look settings that rooms copy (0022).

## What to build

- Load a theme into a room (`loadTheme`): copies its values; later changes to the theme don't affect the room.
- "Save as theme" (`saveAsTheme`): save the room's look as a new theme or overwrite an existing one.
- Themes listed, edited and deleted in `/admin` (0024), validated by the same `ThemeValues` schema as customization.
- The seeded bijatyki and krashout themes can't be deleted (`isSeededTheme`).

## Acceptance checks

- [x] Loading krashout into a room changes its overlays; editing krashout afterwards doesn't. (the user, by eye, 2026-12-18)
- [x] "Save as theme" creates a theme that another room can load. (`themes.int.spec.ts`, `customize.e2e.spec.ts`)
- [x] Deleting bijatyki in `/admin` is refused. (`themes.int.spec.ts`, through REST as `/admin` sends it)
- [x] An invalid color in `/admin` is refused with the same message as in customization. (`themes.int.spec.ts`)

## Decisions

- **Loading a theme fills the customize page's draft; Save writes it** (2026-12-18). `loadTheme` is a read: it returns the theme's `ThemeValues`, which replace the theme part of the draft (colors, texts, tips, images). The room-only settings (resolution, games, logos, title presets) stay. DRAFT! shows, and the member can still change values before Save writes everything through `saveCustomization`, the one write path for the page. Rejected: a command that writes the room at once (one wrong click restyles a live stream, and it would discard or stale the draft).
- **A room's `themeName` means "based on this theme"** (2026-12-18). It names the last theme whose values went into the room: set by `createRoom`, by Save after a Load (the draft carries `themeName`, so `saveCustomization` writes it), and by Save as theme. Editing a value doesn't change it. The room details label it "Based on theme", and the customize page's Load picker starts on it. Rejected: a "modified" mark (a comparison on every page load, which changes on its own when someone edits the theme in `/admin`), and dropping the field (loses the hint of which theme a station came from).
- **Save as theme copies the room's last save, with an explicit overwrite** (2026-12-18). `saveAsTheme(actor, slug, { name, overwrite })` reads the room's copy and writes the theme, then the room's `themeName`, inside the room's queue (0035). The button is disabled while DRAFT! shows ("Save your changes first"), so the theme is always what's on stream and "based on" stays true. The dialog takes a name and lists existing themes; a name that exists turns the button into "Overwrite {name}" ("Rooms based on it keep their own copy"). Without `overwrite: true` the server answers `name-taken`, so two members picking one new name at once can't overwrite each other silently. Rejected: saving from the draft (the room's `themeName` would name a theme it doesn't match until Save).
- **Seeded themes are recognized by name; delete and rename are refused, values stay editable** (2026-12-18). `isSeededTheme(name)` checks bijatyki and krashout. A rename is refused too ("bijatyki is a seeded theme; its name can't change"): it would drop the protection and break `createRoom`, which starts new rooms on bijatyki by name. Names are unique and seeded themes can't be deleted, so no other theme can take the name. Their values can be edited in `/admin` and overwritten by Save as theme (0022 forbids only deleting them; rooms hold copies). Rejected: a stored `seeded` flag (a migration and a seed change, and the default theme would still be found by name).
- **`/admin` checks a whole theme with a Themes-only hook running `ThemeValues`** (2026-12-18). Colors, texts and tips already validate per field; a `beforeChange` hook on Themes converts the document (`themeValuesFromDoc`: tips to strings, uploads to ids) and runs the same schema as the customize page, turning each zod issue into a field error. That adds the two missing rules: at least one marquee image, and all three box images for "Box images". The same helper serves `loadTheme` and `saveAsTheme`. Rejected: per-field `validate` on the image fields (they are shared with Rooms, whose database rule is looser on purpose, so every dashboard save of a room without a marquee image would fail; the box rule also spans two fields). Themes on test.krkfgc.pl have no marquee images until the cutover reseed (15), so editing one there asks for one.

Found in review (2026-12-18):

- **Two writes, no transaction.** `saveAsTheme` writes the theme, then the room's `themeName`. If the second write failed, the theme would be saved and "based on" would stay old: only a label, so a transaction isn't worth its code.
- **`loadTheme` checks its input but has no rate limit**: it's a read, like a page load, and pages aren't limited.
- **A theme's name follows `ThemeName` in `/admin` too** (trimmed, 1–64 characters), so a theme made there always loads and saves on the customize page.
- **"Name taken" adds the name to the page's theme list**, so the button turns into "Overwrite {name}" when another member took the name after the page loaded.
- **A room whose last save isn't a complete theme** (no marquee image, made before customization) gets one line in the dialog saying why ("…: Pick at least one marquee image. Fix it here and save first."), since the dialog marks no fields.
- **Not fixed: `saveCustomization` accepts any `themeName`.** "Based on" can name a deleted theme anyway, by design (rooms hold copies), and it's only a label.
