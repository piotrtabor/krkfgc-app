# Live state is saved to the database before it is broadcast

Each dashboard save is validated, written to Postgres and only then broadcast. So an overlay never shows anything that isn't stored, and a restart or deploy loses nothing. Live state never resets automatically: the next event starts from the last names and scores, and the dashboard's Reset button clears them.

## Considered Options

- **Broadcast first, save in the background.** Rejected: a crash could put on stream a state that a restart then forgets.
- **Resetting live state automatically at the start of each event.** Rejected: there's no Event in v1 to trigger it, and the Reset button already exists.
