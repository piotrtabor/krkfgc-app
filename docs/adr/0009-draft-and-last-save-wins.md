# The dashboard edits a draft; the last save wins

Dashboard edits stay a local **draft** until the member saves, with Save, Undo, Reset, Swap names and the DRAFT! indicator as in the current app. When two members edit the same room, the last save wins. Each save replaces the whole tab (scoreboard or break) instead of merging fields into it. An update arriving from someone else never overwrites an open draft. Each tab shows "Last saved by {display name} · {time ago}". When the last save came from someone else while the dashboard was open, the line is highlighted and a brief toast appears, so the member knows collisions happen. Each member has a display name for this, set by the admin who creates the account.

## Considered Options

- **Every change goes live immediately.** Rejected: half-typed names would show on stream.
- **Reject a save made from stale state (optimistic locking).** Rejected for now: collisions are rare and an indicator is enough. It can be added later without changing the model.
