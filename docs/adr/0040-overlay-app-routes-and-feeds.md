# The overlay app has its own route group; feeds live under the room's URL

Narrowed by 0059: members' pages and overlays now have separate root layouts.

The overlay app's pages sit in a `(overlay-app)` route group with its own root layout, next to Payload's `(payload)` group and the future webpage's group (0032). Overlays need a transparent page with nothing else on it, members' pages need normal UI styling, and the webpage will have its own look, so no group's layout can leak into another's.

A room's data connections are called **feeds**, because in this community "stream" means the broadcast. Each room has two (0031):

- `/r/{slug}/feed`: the public overlay feed, opened by the scoreboard and break pages themselves. Nobody pastes it into OBS.
- `/r/{slug}/dashboard/feed`: the members-only dashboard feed.

Each is a route handler that calls Room broadcast's `openRoomFeed`. `/api/health` (0026) stays under `/api`: an exact folder takes priority over Payload's `api/[...slug]` catch-all.

## Considered Options

- **Feeds under `/api/rooms/{slug}/...`.** Rejected: `/api` belongs to Payload, whose automatic `/api/rooms/...` endpoints are closed to writes (0038); mixing our routes in there invites confusion.
- **Calling the connection a "stream".** Rejected: it collides with the broadcast ("on stream"). "Channel" (a streamer's page), "socket" (it isn't a WebSocket) and "events" (the future Event entity) were rejected for similar reasons.
- **One root layout for the whole app.** Rejected: overlay pages must stay transparent and unstyled for OBS.
