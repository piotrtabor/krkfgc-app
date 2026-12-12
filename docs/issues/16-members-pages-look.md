# 16 Members' pages look and feel

Status: todo
Covers: U1, U2, U3, U4
Depends on: 02

The members' pages (`/login`, `/rooms`, the dashboard, later customization) look like one designed app instead of bare HTML. Build this **right after 02 (or 03), before 04**, so issues 04–11 build their pages with these components from the start instead of restyling them later.

## What to build

- shadcn/ui components (Button, Card, Input, Label, Select, Tabs, Dialog, Sonner toasts) with minimal Tailwind around them. Only the components a page uses are added, through the shadcn CLI.
- One layout for members' pages: a header with the logo and the page title, the content in a Card, and a footer with branding: a link to `krkfgc.pl` (Discord icon) and `lll@krkfgc.pl` (mail icon).
- Restyle the pages that exist by then: `/login` (with its error messages), `/rooms` (with "Signed in as … · Sign out" in the header), the dashboard.
- Works on a phone and on a laptop: members use both (PRD "Member"). The desktop preview of the dashboard is issue 06.
- Overlays are untouched: they keep a transparent page and their own CSS, with no Tailwind preflight (0018, 0021). Decide here how to keep the two apart, for example a separate root layout for members' pages, as `(payload)` already has its own (0040).

## Inspiration from the old app (`../overlay`)

- shadcn "new-york" style, base color slate, CSS variables, `lucide-react` icons; Tailwind 4 (`components.json`).
- `(config)/layout.tsx`: the page in one Card, full width on a phone, rounded with a border from `xl` up.
- `Header.tsx`: the Bijatyki logo, an optional back button, the page title, on a `bg-secondary` band.
- `Socials.tsx`: the footer band, link buttons for `krkfgc.pl` (Discord logo) and `lll@krkfgc.pl` (mail icon).
- The dashboard uses Tabs ("Game Score", "Break").

## Decisions

Answered by the user 2026-12-12.

- **Dark by default.** The app is being refreshed, so the whole feel is too. Nice to have: a theme switch (light/dark). On a first visit the page follows the system's preferred theme (`prefers-color-scheme`); with no preference it is dark. A member's own choice overrides both.
- **The Bijatyki logo stays** in the header: it is part of KRK FGC's visual identity. Copy it from `../overlay/src/assets/bijatyki.png`.
- **DINish on members' pages too**, like the overlays (0044). Issue 12 brings the font; until then members' pages use the system font, and issue 12 switches them.

## Acceptance checks

- [ ] `/login`, `/rooms` and the dashboard use the shared layout, with the footer links to `https://krkfgc.pl` and `mailto:lll@krkfgc.pl`.
- [ ] The pages are usable at 375 px wide and at 1280 px wide (checked in Playwright at both sizes).
- [ ] With no system preference the pages are dark; with a light system preference they are light (Playwright's `colorScheme`). If the theme switch is built: a member's choice survives a reload.
- [ ] An overlay page loads no Tailwind or shadcn CSS, and its background stays transparent.
- [ ] The existing e2e tests pass unchanged, apart from selectors the new markup needs.
