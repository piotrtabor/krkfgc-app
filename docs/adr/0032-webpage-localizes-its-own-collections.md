# v1 sets up no content localization; the webpage localizes its own collections

The future webpage will be in Polish and English. v1 does not enable Payload's `localization` config and marks no field `localized`. When the webpage is built, its collections (pages, posts, navigation) are created localized from the start, with Polish as the default locale. Static UI strings on the webpage go in a Next.js i18n library (Payload's official example uses next-intl), not in Payload. Rooms, themes and the library stay unlocalized (see 0017). Game names are proper nouns; if translated game text is ever needed, it goes in a new localized field rather than converting an existing one. Findings: `docs/research/payload-i18n.md`.

Consequences:

- The URL space keeps `/pl` and `/en` free. The overlay app's routes (`/r`, `/rooms`, `/login`) sit in their own route group with their own root layout, and a future locale middleware must skip `admin`, `api`, `r`, `rooms` and `login`.
- If a field that already holds data ever has to become localized, the migration is written by hand in SQL and tested on a restored backup first. In Payload 3.x on Postgres the generated migration drops the old column without copying its data.

## Considered Options

- **Enable `localization` in v1 "just in case".** Rejected: it still changes the schema (a locales enum, extra version columns) for no v1 benefit, and the costly part of adding i18n later, converting fields that already hold data, does not arise for collections that are created localized.
- **Localize the v1 collections now.** Rejected: overlays are deliberately single-language (0017), and game names do not translate.
