# The dashboard is in English; overlays are in Polish

The dashboard and admin UI are in English. Overlay text is in Polish. The overlay texts that are hardcoded today ("Zaraz wracamy!", "Stream rozpocznie się za", "Czy wiesz, że...") become customization fields, defaulting to the current wording. An English-language stream uses a theme with English texts; overlays need no translation.

This decision covers the overlay app only (dashboard, admin, overlays). The future webpage is expected to be in Polish and English; see 0032.

## Considered Options

- **A fully translated (i18n) overlay app.** Rejected: one audience and one language per surface; the overlay texts that matter are already editable through themes.
