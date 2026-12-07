# Themes are saved look-and-feel bundles that rooms copy

A **theme** is a named bundle of:
- the break gradient (2 colours);
- the text colour;
- the main logo;
- the scoreboard boxes: either the built-in boxes coloured by the theme (8 colours, shared by P1 and P2 as in genre convention), or three box images from the library;
- the marquee images (at least one; the break overlay repeats the list until it fills the screen);
- the tips;
- the overlay texts: default break message, timer prefix, tips heading, footer text.

The bijatyki and krashout themes are seeded to reproduce today's look exactly. They can't be deleted.

Loading a theme into a room **copies** its values. After that, the room's copy and the theme are independent. "Save as theme" creates a new theme or overwrites an existing one. Any member can save, overwrite or delete themes, because no room is ever affected by it. A new room starts with a copy of bijatyki, or of a theme picked when the room is created.

## Considered Options

- **Requiring enough marquee images to fill the screen.** Rejected: repeating the list removes the need for the rule, and one wide image is enough.

- **Rooms link to a theme.** Rejected: editing a theme during an event would restyle every live stream using it at once. With copies, a room can also be tweaked without forking the theme.
- **Separate colours for P1 and P2.** Deferred: fighting game UIs mirror one style for both sides.
