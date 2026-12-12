# Deferred past v1

Each item has a one-line reason and the ADR that records it.

| Feature | Why deferred | ADR |
| --- | --- | --- |
| Music player (hosted, in-browser) | Today's Beefweb integration needs setup on every station, which v1 exists to remove. | 0003 |
| Discord login (low priority) | Payload has no official OAuth/Discord plugin; admin-created accounts are enough for about 10 members. If revisited, consider a Better Auth plugin for Payload (community-made, several competing, all beta in 2026-12), but check its version support for our Payload, Next.js and Better Auth first: that risk ruled it out in 2026-12. | 0004 |
| Light/dark theme switch on members' pages | Pages follow the system theme, which is enough for now. `next-themes` is already set up (issue 16), so it's one component: shadcn's mode toggle. | – |
| Email (invites, password reset) | Another provider and secret to run for a small member list. | 0004 |
| Rejecting saves based on stale state | Collisions are rare; a "someone else changed this" indicator is enough for now. | 0009 |
| Event entity | Nothing in v1 needs it; rooms must not depend on it. | 0011 |
| Monorepo | No second deployable yet. | 0013 |
| Offline / local mode | VPS outages are handled by procedure (plan B, checklist). | 0014 |
| Postgres LISTEN/NOTIFY | Only needed with more than one app process. | 0015 |
| Non-16:9 overlays (ultrawide, vertical) | Each needs a new layout design, not a setting. | 0018 |
| Visual HUD layout editor (drag existing elements over the screenshot) | Planned after v1; number fields are enough for v1. | 0033 |
| Live preview in customization | Nice to have; Save + check the overlay is enough for v1. | 0008 |
| Separate P1/P2 colors | Fighting game UIs mirror one style for both sides. | 0022 |
| Rooms list: pagination and sorting by other columns (newest first stays the default) | Nice to have; about 10 to 30 rooms fit on one page. Search was added in issue 16; add these through the same URL parameters (`?sort=`, `?page=`). | – (user, 2026-12-12) |
| Rooms list: an "unused for 3 months" label, asking admins to delete the room | Nice to have; few rooms in v1. A room's `updatedAt` already records its last save, so no new data is needed. | – (user, 2026-12-12) |
| Research: transition animations, and whether a web page can drive OBS scene transitions | Nice to have; v1 switches scenes the way it does today. | – (user, 2026-12-12) |
| Webpage, CMS content, timetable, Discord bot, info screen | Out of v1 scope by the brief. | – |
