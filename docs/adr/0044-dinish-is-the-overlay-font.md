# The overlay app uses DINish, an open-license DIN font, on every device

The old app ships Microsoft's Bahnschrift as a web font. Its license forbids hosting it on a website or converting it to WOFF, and v1's repo and site are both public (0023). So v1 uses **DINish** (SIL OFL 1.1, no Reserved Font Name, `github.com/playbeing/dinish`) everywhere in the overlay app: overlays, dashboard and customization. Its variable WOFF2 (about 166 KB) and its license file are committed with the app and self-hosted. Findings: `docs/research/bahnschrift-fallback.md`.

DINish, like Bahnschrift, descends from DIN 1451, so its digits and letters have the same shapes. It covers Polish and has the same x-height as Bahnschrift. It is about 8% narrower and looks lighter at the same weight number, so the overlays set it to match:

- `font-stretch: 119%` (its width axis), so names and scores fill the scoreboard boxes as they do today;
- about 575 where the old app used Bahnschrift Regular, and about 750 where it used Bold. The old break message asks for 800, but Bahnschrift stops at 700, so viewers have always seen Bold, and that is the target;
- an explicit `line-height` on overlay text boxes, because the two fonts' line heights differ;
- `lang="pl"` on overlay pages, for DINish's Polish accent forms.

The exact numbers are tuned by eye during the visual parity check (0019), against the old app on a Windows PC. A station on any operating system then looks the same, so OBS stations are not tied to Windows.

**Corrected 2026-12-18 (issue 12).** The side-by-side check against the old app, measured in screenshots, settled the numbers and changed one approach:

- **Weight 520** where the old app used Regular, **750** where it used Bold; 575 was about 12% heavier.
- **`word-spacing: 0.08em`**: DINish's space is that much narrower than Bahnschrift's.
- **The line box is set in the `@font-face`, not by a `line-height` on each text box:** `ascent-override: 89.4%; descent-override: 30.6%; line-gap-override: 0%`. Bahnschrift sets `USE_TYPO_METRICS`, so Chrome draws it with ascent 794, descent 206 and a line gap of 200 split above and below: its baseline sits 0.894 em into a `normal` line box. The research's 99.4%/20.6% (from `hhea`) left text 3 px low at 26 px. One rule fixes every text box, on overlays and members' pages. Safari ignores these descriptors, so the dashboard's preview on an iPhone draws text about 0.1 em lower in its box; OBS is Chromium.

## Considered Options

- **The Bahnschrift installed on the PC (`local("Bahnschrift")`), with DINish as a fallback.** Rejected: exact on Windows, but the two fonts need different weight numbers to look alike, and CSS can't set weights per font in a fallback list. Every non-Windows station would also look slightly different from the rest.
- **Serving the Bahnschrift file at runtime, kept out of the repo.** Rejected: it is still hosting a Windows font on our site, which Microsoft's license forbids.
- **Barlow.** Runner-up: close metrics and on Google Fonts, but rounded and not DIN-shaped.
- **D-DIN.** Rejected: of the Polish letters it has only ó, and it has two weights.
- **Alte DIN 1451 Mittelschrift.** Rejected: no Polish letters and no clear license.
