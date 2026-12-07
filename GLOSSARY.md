# KRK FGC app

The KRK FGC (Kraków fighting game community) app supports our offline events. v1 is a hosted overlay: members control what appears on stream from any device, and OBS shows it.

## People

**Member**:
A person in the community who has been accepted and can sign in.
_Avoid_: User, account, operator

**Display name**:
The name the app shows for a member, e.g. in "Last saved by Ania".
_Avoid_: Nickname, username

**Admin**:
A member who can accept, promote and remove other members.
_Avoid_: Owner, moderator, organiser

## Rooms

**Room**:
One overlay setup with its own customization and its own live state. A station usually uses one room.
_Avoid_: Channel, party, session

**Station**:
A physical streaming setup at an event: a PC running OBS that captures one game setup.
_Avoid_: Stream PC, setup

**Stream**:
The live broadcast (e.g. on Twitch) that OBS sends out from a station. Never the data connection an overlay listens to; that is a feed.
_Avoid_: Broadcast, VOD

**Customization**:
A room's setup-time choices: its copy of a theme, plus room-only settings such as resolution and the games, title presets and logos the dashboard offers. It changes rarely and is edited outside the event's live flow.
_Avoid_: Config, settings

**Room-only settings**:
The part of a room's customization that isn't part of its theme: resolution, plus the games, title presets and scoreboard logos the dashboard offers.
_Avoid_: Room config, station settings

**Resolution**:
The pixel size a room's overlays render at. It is always 16:9, and 1920×1080 unless the room says otherwise.
_Avoid_: Canvas size, output size

**Live state**:
What a room's overlays show right now, controlled from the dashboard during an event: the scoreboard and the break message.
_Avoid_: Game state, room state (ambiguous: it would also cover customization)

**Scoreboard tab**:
The dashboard tab that sets the scoreboard overlay's live state: game, title, player names, scores and scoreboard logo. A save replaces the whole tab.
_Avoid_: Score tab

**Score**:
One player's number of games won in the current match, e.g. the 2 in 2–1. Never the whole display.
_Avoid_: Points

**Break message**:
The large text on the break overlay. It is one of three kinds: *default* (the theme's default message), *custom* (free text with an optional line above it) or *timer* (a countdown to a timer target).
_Avoid_: Banner, announcement

**Timer target**:
The moment a timer break message counts down to, usually the stream's start time.
_Avoid_: Deadline, start hour

**Snapshot**:
The complete current state of a room that an overlay or dashboard needs to render: theme copy, room-only settings and live state. One is sent on every connect and after every change.
_Avoid_: Diff, patch, delta

**Overlay feed**:
The public, read-only feed of a room's snapshots that overlays listen to.
_Avoid_: Overlay stream (a stream is the broadcast), socket, channel

**Dashboard feed**:
The members-only feed of a room's snapshots, plus who saved last and when.
_Avoid_: Admin feed, dashboard stream (a stream is the broadcast)

**Room slug**:
The short, readable name in a room's overlay URLs (e.g. `stacja-1`). It never changes once the room is created.
_Avoid_: Room ID, room code

**Draft**:
Dashboard or customization edits that are not yet saved, and so are not yet on stream.
_Avoid_: Pending changes

## Library

**Library**:
The shared pool of games and images that members manage and that rooms and themes choose from.
_Avoid_: Assets folder, catalogue, media

**Game**:
One fighting game, identified by its name and short code. Each surface adds its own data: the overlay needs its HUD layout and a dashboard screenshot; later surfaces (e.g. the timetable) add their own optional data.
_Avoid_: Title (that means the text shown above the scores)

**HUD layout**:
A game's numbers that place the scoreboard boxes, title box and scoreboard logo so they line up with that game's own health bars and timer.
_Avoid_: Offsets, positions, game CSS

**Logo**:
An event or community emblem shown on the overlays (e.g. bijatyki, kusoge, krashout).
_Avoid_: Brand, icon

**Marquee image**:
Game artwork that scrolls behind the break overlay.
_Avoid_: Background, banner

**Box image**:
An uploaded picture that replaces one of the built-in scoreboard boxes.
_Avoid_: Frame, plate

## Look and wording

**Theme**:
A saved, named bundle of how both overlays look and read: colours, text colour, main logo, scoreboard boxes, marquee images, tips and overlay texts. A room uses a copy of a theme, never the theme itself.
_Avoid_: Skin, style, preset, background theme

**Main logo**:
The large logo at the top of the break overlay. It is part of the theme.
_Avoid_: Break logo

**Scoreboard logo**:
The small logo on the scoreboard overlay, picked per match on the dashboard.
_Avoid_: Score logo, event logo

**Scoreboard boxes**:
The P1, P2 and title shapes on the scoreboard overlay that the names, scores and title sit on.
_Avoid_: Score boxes, plates, bars, frames

**Built-in boxes**:
Today's scoreboard box shapes, coloured by the theme instead of uploaded.
_Avoid_: Default SVGs, stock boxes

**Overlay texts**:
The fixed Polish phrases on the break overlay (default message, timer prefix, tips heading, footer) that a theme can reword.
_Avoid_: Labels, strings, captions

**Tip**:
A short trivia or joke line that rotates on the break overlay. It is part of the theme.
_Avoid_: Fact, quote

**Title**:
The text shown above the scores on the scoreboard overlay, usually the bracket's name.
_Avoid_: Event name, header

**Title preset**:
A ready-made title the dashboard can fill in with one click (e.g. "KRK FGC SF6 Swiss"). It is part of the room's customization.
_Avoid_: Saved title, template

## Operations

**Test hostname**:
The address the app is deployed at for development and testing, until `krkfgc.pl` is moved to the VPS.
_Avoid_: Staging (there is only one deployment), dev URL

**Plan B**:
Running the old local overlay app on a station when the hosted app is unreachable during an event.
_Avoid_: Fallback mode, offline mode (that is a deferred feature)

## Future (not in v1)

**Event**:
One community meetup or tournament day. The future timetable, webpage, Discord announcements and info screen will all describe an event.
_Avoid_: Meetup, tournament (a tournament is one bracket within an event)

**Locale**:
A language the webpage's content is published in (Polish by default, and English). The overlay app has no locales.
_Avoid_: Language version, translation

**Localized field**:
A Payload field that stores a separate value per locale. Only the webpage's collections use them.
_Avoid_: Translated field, i18n field

## Pages

**Dashboard**:
The member-only page for changing a room's live state during an event.
_Avoid_: Control panel, admin

**Overlay**:
A public, read-only page that OBS loads as a browser source to show a room on stream.
_Avoid_: Widget, scene

**Scoreboard overlay**:
The overlay shown during a match: player names, scores, title and logo.
_Avoid_: Score overlay (a score is only a player's number), game score, gameScore, HUD

**Break overlay**:
The full-screen overlay shown before the event and between matches: logo, message, tips.
_Avoid_: Break screen, intermission, BRB screen
