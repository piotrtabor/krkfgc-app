# Room commands are the only way to change a room

Every change to a room goes through one server module, Room commands (`saveScoreboard`, `saveBreak`, `saveCustomization`, `loadTheme`, `saveAsTheme`, `createRoom`, `renameRoom`, `deleteRoom`). Each command checks the member, the rate limit and the input (zod), saves through Payload's Local API, then broadcasts (0028). Server actions are one-line adapters that call a command and hold no rules. Commands return errors as values (`{ ok: false, error: 'rate-limited' }`), not exceptions, so the dashboard can react without parsing errors.

The Rooms collection denies `create`, `update` and `delete` to everyone through the admin panel and Payload's automatic REST and GraphQL APIs. (GraphQL was later disabled altogether, 0052.) Commands write with `overrideAccess: true` after their own checks. In `/admin`, Rooms are visible to admins only and read-only, for inspecting raw data. An integration test checks that `PATCH /api/rooms/:id` as a signed-in member returns 403.

The Library is different: members edit it in `/admin` (0024), so its rules (in-use check, live broadcast) live in Payload hooks. Rules go where the writes come from.

## Considered Options

- **Rules in Payload hooks for rooms too** (`beforeChange` validates, `afterChange` broadcasts). Rejected: hooks don't know which tab or member a save is for (needed for per-member rate limits and "last saved by"), errors come back as exceptions, and the rules end up spread over several hooks. No one edits rooms in the admin panel, so hooks would protect nothing that commands don't.
- **Letting members write rooms through Payload's REST API.** Rejected: any member or stolen session could skip validation, timer conversion, rate limits and broadcast (breaks 0002).
