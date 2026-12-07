# Customization = a theme copy + room-only settings; the dashboard owns live state

A room's **customization** has two parts:
- **The room's theme**: a copy of a theme (see 0022). It sets how both overlays look and read.
- **Room-only settings**: what this station streams. That is the resolution (0018) and which games, title presets and scoreboard logos the dashboard offers.

Members edit customization outside the live flow, as a draft with Save. Saving updates the room's overlays live.

The **dashboard** controls **live state** only:
- Scoreboard tab: game, title, player names and scores, scoreboard logo.
- Break tab: whether to show the message, the message type and text, the timer target, whether to show tips.

Because the theme belongs to the room and skins both overlays, a break setting no longer changes the scoreboard overlay, as it did in the current app. A side event with different branding (e.g. a Krashout bracket on the same station) gets its own room.

## Considered Options

- **Keeping the theme and main logo on the dashboard, as today.** Rejected: they rarely change during an event, and keeping them there is what let a break setting re-skin the scoreboard overlay.
- **Switching a room's theme mid-event for a side event.** Rejected: a side event gets its own room instead.
