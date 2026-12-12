# Members' pages and overlays have separate root layouts

Decided while building issue 16 (2026-12-12). It narrows 0040, which put all of the overlay app's pages in one `(overlay-app)` group.

Members' pages (`/login`, `/rooms`, the dashboard, later customization) sit in a `(members)` route group with their own root layout, which loads Tailwind, shadcn's theme and `next-themes`. Overlays and their feeds sit in `(overlays)` with the old root layout: a transparent page and the canvas script. URLs don't change: route groups don't appear in them.

Overlays must never get the members' CSS: Tailwind's preflight and shadcn's theme set backgrounds, fonts and margins on `html` and `body`, and OBS would show them (0018). With two root layouts that is true by construction. Moving between the groups, such as the dashboard's link to its overlay, is a full page load, so no stylesheet carries over.

## Considered Options

- **One group, with the members' CSS imported only in a nested layout for members' pages.** Rejected: Next.js keeps a stylesheet loaded after a client-side navigation, so following a link from the dashboard to an overlay could bring Tailwind along.
- **Scoping Tailwind to a members' wrapper (a prefix or an `important` selector).** Rejected: it fights shadcn's defaults in every component, for something two root layouts give for free.
