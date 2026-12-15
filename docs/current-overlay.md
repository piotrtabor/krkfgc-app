# Current overlay app (`../overlay`): reference for v1 parity

Snapshot of the existing app, read at commit `66e6c09` ("feat: add krashout theming"). It defines current behavior. The user confirmed it on 2026-12-04. The bugs listed at the end are **not** carried into v1.

## Pages

`/` redirects to `/index`.

### `/index`: landing page

- Navigation tiles for Dashboard, Score Overlay and Break Overlay.
- A "Remote Player" tile that links to Beefweb's own web UI (the PartyKit hostname plus the Beefweb port). It appears only when both env vars are set. This is the only way the app "controls" music. The app itself only reads music data.

### `/gameScore`: score overlay

- 1920×1080, transparent background, Bahnschrift font.
- P1 and P2 boxes (name + score) on SVG backgrounds (`p1.svg`, `p2.svg`).
- Title box at top center (`titlebox.svg`).
- Event logo (bijatyki | kusoge | krashout) in a 120×136 box, bottom center.
- Per-game layout: CSS classes for each of the 7 games set the vertical offset of the boxes and the P1–P2 gap so they line up with the game HUD. UNI2 moves the logo to the top. SVG moves the title box down.
- Theme skin: if the break config's `backgroundTheme` is `krashout`, the krashout SVGs are used.
- Initial state comes from a server-side HTTP GET to the PartyKit room. Live updates arrive over a websocket.

### `/break`: break screen

- Game-art marquee: 6 hardcoded images, grayscale, scrolling horizontally at full height.
- Mask: 70% black plus a theme gradient (bijatyki: sky→red; krashout: #8d50fb→#9bf377).
- Main logo (bijatyki | krashout), top left.
- Message (if `showMessage`):
  - `default`: "Zaraz wracamy!"
  - `custom`: optional prefix + large text.
  - `timer`: countdown to HH:MM, today or tomorrow, under the prefix "Stream rozpocznie się za". Falls back to the default message at zero. Runs on the client's clock.
- Tips (if `showTips`): 12 hardcoded Polish tips under "Czy wiesz, że...", with a cross-fade rotation.
- Music widget (if `showMusicPlayer`): polls Beefweb every 1 s from the OBS browser. Shows the play/pause icon, progress, position/duration, title, artist and album. Hidden if Beefweb can't be reached.
- Footer: "krkfgc.pl" + Discord logo.

### `/dashboard`: control panel (HTTP Basic auth), two tabs

**Game Score tab**

- Game select (7 games).
- Desktop (≥1024 px): WYSIWYG preview. A screenshot of the game sits behind the themed boxes, with inputs on top of them. A red "DRAFT!" mask shows while edits are unsaved.
- Mobile: a plain form.
- Fields: title (free text, plus a "Select title" dialog/drawer with 7 presets), P1/P2 name, P1/P2 score (≥ 0), logo (select with images).
- Buttons:
  - Save: sends the state.
  - Undo: back to the last received state.
  - Reset: clears names and scores.
  - Swap names: swaps names, not scores.
- Draft indicator. Nothing goes live until Save.

**Break tab**

- Main logo, background theme, the show message / show music player / show tips toggles, message type.
- Conditional fields: prefix + message (`custom`); hour, minutes, "starts tomorrow" (`timer`).
- Save, Reset, draft indicator.

## State (PartyKit room `overlayRoom`, in memory, defaults on restart)

**`gameScore`**

| Field                | Values                                             |
| -------------------- | -------------------------------------------------- |
| `game`               | bbcf \| acpr \| strive \| svg \| sf6 \| t8 \| uni2 |
| `title`              | string                                             |
| `p1name`, `p2name`   | string                                             |
| `p1score`, `p2score` | number ≥ 0                                         |
| `logo`               | bijatyki \| kusoge \| krashout                     |

**`breakConfig`**

| Field                                        | Values                     |
| -------------------------------------------- | -------------------------- |
| `showMessage`, `showMusicPlayer`, `showTips` | boolean                    |
| `messageType`                                | default \| timer \| custom |
| `customPrefix?`, `customMessage`             | string                     |
| `hour`                                       | 0–24                       |
| `minutes`                                    | 0–59                       |
| `isTomorrow`                                 | boolean                    |
| `mainLogo`                                   | bijatyki \| krashout       |
| `backgroundTheme`                            | bijatyki \| krashout       |

**Music player** (read from Beefweb, not stored in the room): `duration`, `position`, `artist`, `album`, `title`, `playbackState`.

**Protocol**

- HTTP GET → `{gameScore, breakConfig}`.
- WS `UPDATE_GAMESCORE` **replaces** the whole object. WS `UPDATE_BREAK_CONFIG` **merges** into it.
- Clients send `data`; the server broadcasts `score`.
- No server-side validation and no auth: any client that can connect can write.

## External dependencies

- PartyKit dev server (:1999) and the `partysocket` client; `NEXT_PUBLIC_PARTYKIT_HOST`.
- Beefweb / foobar2000 (`NEXT_PUBLIC_BEEFWEB_HOST`, optional). Needs CORS `*` and `allowRemote`.
- Env auth: `DASHBOARD_USER`, `DASHBOARD_PASS`, `DASHBOARD_AUTH_ENABLED`. The proxy matches only `/dashboard` and skips the check when the Host is `localhost:3000`.
- `allowedDevOrigins: 192.168.0.*` lets dashboards on the LAN (phones) connect.
- Libraries: Next 16, React 19, Tailwind 4, shadcn/Radix, react-hook-form, zod 4, motion; Bahnschrift font.
- Hardcoded assets:
  - 7 games, each with a dashboard screenshot
  - 3 logos
  - 2 themes × 3 SVGs
  - 6 marquee images
  - 7 preset titles
  - 12 tips
  - footer and socials

## Known bugs and quirks (do not carry into v1)

1. The theme lives in the break config but also skins the score overlay.
2. The two updates behave differently (replace vs merge). An incoming update wipes a draft on the Break tab but not on the Score tab.
3. The timer runs on the OBS PC's clock. `hour` accepts 24, and the countdown wraps at 24 h.
4. Per-game overlay positions are hand-tuned CSS.
5. The tips rotate every 40 s, not the intended 20 s (`delayInS * 2000`).
6. The dashboard "Select title" and game select use `defaultValue`, so they don't follow remote updates.
7. Music is read-only in the app. Control happens in Beefweb's own UI.
