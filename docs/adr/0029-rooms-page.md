# The rooms page is the station setup hub

The rooms page (`/rooms`) replaces the current app's `/index`. For each room it shows:
- its name, slug and who created it;
- its theme name, and a warning badge if any images are too short for its resolution;
- links to the dashboard and customization;
- both overlay URLs, each with a copy button;
- an OBS hint: a browser source whose width and height match the room's resolution.

It also has "Create room" (name, slug, starting theme) and a delete action for the creator and admins.

## Considered Options

- **Keeping a separate landing page (like `/index`) with navigation tiles.** Rejected: with many rooms, the room list is the natural home.
