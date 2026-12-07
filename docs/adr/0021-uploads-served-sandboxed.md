# Uploads are served sandboxed; the built-in scoreboard boxes are code

Every uploaded file, including SVGs, is served with `Content-Security-Policy: sandbox` and `X-Content-Type-Options: nosniff`. A script hidden in an uploaded SVG then can't run on our domain, where member sessions live. SVG stays allowed because it keeps the scoreboard boxes sharp at any resolution.

The **built-in scoreboard boxes** (today's P1, P2 and title box shapes) are not uploads. They are React components that draw the shapes with colours from the room's theme. A colour is valid only if it matches a strict hex pattern, so a theme can't inject CSS or markup. A theme can either colour the built-in boxes or use box images uploaded to the library instead.

## Considered Options

- **PNG/WebP only.** Rejected: vector boxes stay sharp at 1440p/4K, and the sandbox header neutralises scripts in SVGs.
- **Sanitising SVG content when it's uploaded.** Rejected as the only defence: sanitisers miss edge cases, while a response header covers every file.
- **Built-in boxes as uploaded library images.** Rejected: they couldn't follow theme colours.
