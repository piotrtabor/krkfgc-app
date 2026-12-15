# Bahnschrift: open-license fallback research

Researched 2026-12-07. The question: **which open-license font, legal to self-host and to commit to a public repo, looks most like Microsoft's Bahnschrift?** The plan behind it is `src: local("Bahnschrift")` for the Windows OBS stations, plus a committed open font for every other device (phones and Macs viewing the dashboard and its scoreboard preview).

Sources and method:

- **Font files I measured:** Bahnschrift from the old overlay repo (`overlay/src/app/bahnschrift.ttf`, version 2.06) and from this machine (`C:\Windows\Fonts\bahnschrift.ttf`, version 2.07, same metrics). Candidate fonts came from `google/fonts` at `4662aa0`, `playbeing/dinish` at `a5f3b2a` (release v4.007), and `amcchord/datto-d-din` at `e199c84`. That last one is a GitHub mirror, because Datto's own page (https://www.datto.com/fonts/d-din) now returns 404.
- **fontTools is not available.** There is no Python on this machine, only the Microsoft Store stub. Instead I read the OpenType tables (`fvar`, `avar`, `HVAR`, `OS/2`, `hhea`, `hmtx`, `cmap`, `GSUB`) with a small Node script. Advance widths at a given weight and width use `HVAR`. As a check, the HVAR result for DINish at weight 800 matches the static `DINish-Heavy.ttf` file to 0.1%.
- **Rendering checks** ran in headless Chrome 158 on Windows, driven over the DevTools protocol: text widths, canvas ink and screenshots. I tested **no other browser.** That means no Safari, no Firefox and no OBS CEF.
- Metrics below are in **units per 1000 em** so fonts with different UPM can be compared. Widths are sums of advances with no kerning, unless I say "browser".

Each claim is labeled **Measured**, **Read** (from a cited source) or **Judgment**.

---

## Answers

1. **Bahnschrift is a variable digitization of DIN 1451** by Aaron Bell for Microsoft. It has a `wght` axis from 300 to 700 (default 400) and a `wdth` axis from 75 to 100 (default 100), with 15 named instances. **There is no weight 800 in the font.** In Chrome, `font-weight: 800` renders pixel-identically to 700. Chrome does not fake a bolder weight, with or without a `font-weight` descriptor. The old break message (`font-extrabold`) has therefore always rendered as Bahnschrift **Bold (700)**. Bahnschrift is also _duplexed_: every weight has the same advance widths.
2. **Recommendation: DINish** (OFL-1.1, no Reserved Font Name). It descends directly from DIN 1451 through Datto's D-DIN and Altinn-DIN. It has `wght` 300–900 (a real 800), `wdth` 75–125, full Polish with the Polish _kreska_ accent form, and `tnum`. Its x-height is the same as Bahnschrift's (507), its cap height is about 3% lower (690 vs 710), and its glyph shapes are the closest of everything tested. It differs in two ways. It is about **8% narrower** at its normal width, which `font-stretch: ~119%` cancels out. And it is **lighter at the same weight number**: DINish ≈ 550–600 looks like Bahnschrift 400.
3. **Runner-up: Barlow** (OFL-1.1, on Google Fonts and Fontsource). Its x-height and cap height are nearly the same as Bahnschrift's (506/700), Regular is 94.5% as wide, and Polish is complete. But it has rounded corners and its roots are California highway lettering, not DIN. Its Regular is clearly lighter, and its ExtraBold is heavier than anything Bahnschrift can show.
4. **Rejected:** D-DIN has no Polish letters except ó. Alte DIN 1451 Mittelschrift has no Polish, and its file says only "copyright: expired", with no license file. The others (Overpass, Archivo, Saira, Encode Sans, Roboto Flex or Condensed, Oswald, Sofia Sans) are either not DIN-shaped or are far off on digit width.
5. **Layout shift:** a fallback `@font-face` with `ascent-override: 99.4%; descent-override: 20.6%; line-gap-override: 0%` gives DINish the same line box as Bahnschrift, but **Safari does not support these descriptors**, and Safari is the main non-Windows browser here. For width, `font-stretch` on the text works better than `size-adjust`. `size-adjust: 108.8%` would also match widths, but it makes capitals 6% taller.

---

## 1. Bahnschrift itself

### Design basis (Read)

- Microsoft: "Bahnschrift is a brand new digitization of the famous DIN 1451 character design standard and was released as a variable font for Windows in 2017." It was "rebuilt from the ground up by Aaron Bell of Saja Typeworks". The page says it ships with Windows 10 and 11. (https://learn.microsoft.com/en-us/typography/font-list/bahnschrift)
- On axes, the same page says: "implementation of Font Variations along two axis—weight and width. With five pre-set 'instances' along the weight axis, and three 'instances' along the width axis". The changelog adds: "Width axes added in" (Windows 10 1803), and Central European characters (1809).
- On duplexing, the same page says: "the width of each letter is exactly the same whether in Light, Bold, or any weight in-between!"

### Axes and instances (Measured, from `fvar` in `overlay/src/app/bahnschrift.ttf`)

- `wght` 300 to 700, default 400. `wdth` 75 to 100, default 100. The file also has `avar`, `HVAR`, `MVAR` and `STAT`.
- There are 15 named instances, five weights at three widths:
  - Weights: Light 300, SemiLight 350, Regular 400, SemiBold 600, Bold 700.
  - Widths: normal (100), SemiCondensed (87.5), Condensed (75).
- **There is no instance and no axis range above 700.**
- **Duplexing confirmed:** the advance widths of `H n 0 1 W m` and the whole of `a–z A–Z 0–9` are identical at weights 300, 400, 600 and 700.
- **Digits are proportional by default.** For example `1` is 333 and `0` is 552. `GSUB` has `tnum` and `pnum`.
- Polish: all of `ąćęłńóśźż ĄĆĘŁŃÓŚŹŻ` are present.
- `OS/2`:
  - UPM 2048. The other values here are per 1000 em.
  - x-height 507, cap height 710, `xAvgCharWidth` 571.
  - `USE_TYPO_METRICS` is set. Line metrics: hhea 994 / −206 / gap 0, typo 794 / −206 / gap 200, win 994 / 206. Every set adds up to 1.2 em.
- `fsType` = 8 (editable embedding).
- The name table license string reads: "Microsoft supplied font. You may use this font to create, display, and print content as permitted by the license terms or terms of use, of the Microsoft product".

### License (Read)

The Microsoft font redistribution FAQ (https://learn.microsoft.com/en-us/typography/fonts/font-faq) says:

- **On self-hosting:** "You do not have rights to: copy fonts from a Windows installation to a web server, a process known as web font 'self-hosting'", nor to "convert the font to the formats typically associated with web fonts, such as the WOFF or WOFF2 format."
- **On naming it in CSS:** "Web content publishers are free to specify Windows supplied fonts in their font stacks … as the 'use' of the font occurs on the Windows device, not on your web server." That directly supports the `local("Bahnschrift")` plan.

### Weight 800: real or faked? (Measured, Chrome 158)

The old app (Next 16.4.6) produced this rule: `@font-face{font-family:Bahnschrift;src:url(...ttf)format("truetype");font-display:swap}`, with no `font-weight` descriptor. I checked the built CSS in `overlay/.next/static/chunks/05c522a5v1lox.css`, and `next/font/local` adds `font-weight` only when you pass `weight`.

I rendered "PRZERWA 0123" at 56px and hashed screenshots of each line:

| Setup                                       | Weight    | Result          |
| ------------------------------------------- | --------- | --------------- |
| file, no descriptor (the old app)           | 700       | hash A          |
| file, no descriptor (the old app)           | **800**   | **hash A**      |
| file, no descriptor, `font-synthesis: none` | 800       | hash A          |
| file, `font-weight: 300 700`                | 700 / 800 | hash A / hash A |
| `local("Bahnschrift")`, no descriptor       | 800       | hash B          |
| `local("Bahnschrift")`, `300 700`           | 800       | hash B          |
| system family name `Bahnschrift`            | 800       | hash B          |

Hash B differs from A only because the system copy is version 2.07 and the repo copy is 2.06. Canvas ink is also identical for 700 and 800: 23 006 vs 23 006.

**So in Chrome, 800 is clamped to the font's 700 maximum, and nothing is synthesized on top.** That fits CSS Fonts 4, where variation values "will be clamped to … the values supported by the font file itself", and a missing (`auto`) descriptor means "clamping does not occur" from the descriptor itself (https://www.w3.org/TR/css-fonts-4/, § 4 font descriptors and § 7 feature and variation resolution).

**Unverified:** Firefox, Safari and OBS's CEF build. OBS embeds Chromium (see `realtime-and-obs.md`), so the same result is likely there.

**Consequence (Judgment):** to keep parity, the break message should be designed as weight 700. If the fallback has a real 800, the fallback should also get 700 there. Otherwise phones would show a heavier word than OBS.

---

## 2. Candidates

Licenses: every Google Fonts family here has an `OFL.txt` in `google/fonts/ofl/<family>/` (for example https://github.com/google/fonts/blob/main/ofl/barlow/OFL.txt). None of the Google Fonts ones declares a Reserved Font Name (Read).

### Vertical metrics and Polish coverage (Measured)

| Font                        | x-height | cap height | Polish                      | Axes / weights                        |
| --------------------------- | -------- | ---------- | --------------------------- | ------------------------------------- |
| **Bahnschrift**             | **507**  | **710**    | yes                         | wght 300–700, wdth 75–100             |
| DINish (var.)               | 507      | 690        | yes                         | wght 300–900, wdth 75–125, slnt       |
| D-DIN                       | 507      | 690        | **only ó**                  | static 400, 700 + Condensed, Expanded |
| Barlow                      | 506      | 700        | yes                         | static 100–900                        |
| Barlow Semi Condensed       | 506      | 700        | yes                         | static 100–900                        |
| Overpass                    | 511      | 700        | yes                         | wght 100–900                          |
| Archivo                     | 526      | 686        | yes                         | wght 100–900, wdth 62–125             |
| Saira                       | 510      | 688        | yes                         | wght 100–900, wdth 50–125             |
| Encode Sans                 | 540      | 740        | yes                         | wght 100–900, wdth 75–125             |
| Roboto Condensed            | 528      | 711        | yes                         | wght 100–900                          |
| Roboto Flex                 | 514      | 711        | yes                         | wght 100–1000, wdth 25–151, opsz, …   |
| Oswald                      | 578      | 810        | yes                         | wght 200–700 (**no 800**)             |
| Sofia Sans                  | 488      | 655        | yes                         | wght 1–1000                           |
| Alte DIN 1451 Mittelschrift | n/a      | n/a        | **no** (`ąćęłńśźż` missing) | static Regular only                   |

### Widths compared with Bahnschrift Regular (Measured)

All candidates are at weight 400 and their normal width (`wdth` 100) unless stated. 100% means the same width as Bahnschrift.

| Font                  | Name¹  | Digits `0–9` | `PRZERWA ŻÓŁTA ĆMA` | Same at 800 | Digit style² |
| --------------------- | ------ | ------------ | ------------------- | ----------- | ------------ |
| **DINish**            | 91.9%  | 91.4%        | 92.3%               | 93.5%       | prop.        |
| DINish, `wdth` 120    | 100.0% | 100.0%       | 101.0%              | —           | prop.        |
| Barlow                | 94.5%  | 98.6%        | 96.5%               | 100.2%      | prop.        |
| Barlow Semi Condensed | 84.5%  | 87.6%        | 83.3%               | —           | prop.        |
| Overpass              | 100.1% | 112.9%       | 104.5%              | 107.5%      | prop.        |
| Archivo               | 99.5%  | 109.7%       | 108.7%              | 115.4%      | **tabular**  |
| Saira                 | 101.8% | 118.4%       | 105.7%              | 106.1%      | prop.        |
| Saira Semi Condensed  | 89.7%  | 102.5%       | 91.5%               | —           | prop.        |
| Encode Sans           | 95.5%  | 103.9%       | 104.5%              | 114.8%      | prop.        |
| Roboto Flex           | 97.4%  | 109.9%       | 100.7%              | 107.7%      | **tabular**  |
| Roboto Condensed      | 87.0%  | 96.1%        | 89.6%               | 91.6%       | **tabular**  |
| Oswald                | 77.5%  | 91.5%        | 78.8%               | 86.2% (700) | prop.        |
| Sofia Sans            | 94.7%  | 105.9%       | 93.0%               | 96.4%       | prop.        |

¹ "Grzegorz Brzęczyszczykiewicz".
² prop. = proportional (a narrow `1`); tabular = every digit the same width.

- **Bahnschrift's 800 equals its 700, which equals its 400 in width** (duplexed). So the "Same at 800" column compares each font at 800 with Bahnschrift at 400.
- Digit advances in Bahnschrift are `552 333 517 529 569 544 513 503 563 513`. In DINish they are `492 328 468 494 498 483 493 431 512 493`, the same as D-DIN within one unit. That fits DINish being derived from D-DIN.
- Chrome agrees with these numbers. At 100px the name measured 1373 for Bahnschrift, 1266 for DINish and 1299.5 for Barlow. Roboto Flex is narrower in the browser, because its automatic optical size changes the shapes at display sizes.

### Stroke weight (Measured, canvas ink in Chrome)

I counted the ink of "Grzegorz Brzęczyszczykiewicz 0147" at 120px:

| Font        | Weight: ink                                                                  |
| ----------- | ---------------------------------------------------------------------------- |
| Bahnschrift | 400: 50 713; 600: 58 108; 700: 65 106                                        |
| DINish      | 400: 35 851; 500: 44 144; 550: 48 543; 600: 52 417; 700: 60 076; 800: 68 050 |

DINish is narrower, so the totals slightly understate how dark it looks. **Judgment:** DINish ≈ 550–600 looks like Bahnschrift Regular, and DINish ≈ 750 looks like Bahnschrift Bold. Screenshots confirm this: Bahnschrift Regular is unusually dark for a "Regular".

### Lineage, shapes and license, per font

- **DINish** (Read): "derived from Altinn-DIN, which in turn is based on Datto's D-DIN. Datto commissioned Monotype to create D-DIN, designed by Charles Nix" (https://github.com/playbeing/dinish/blob/main/FONTLOG.txt).
  - License: OFL-1.1. The copyright line is "Copyright 2021 The DINish Project Authors", with **no Reserved Font Name** (https://github.com/playbeing/dinish/blob/main/OFL.txt). Subsetting it or converting it to WOFF2 therefore needs no renaming.
  - The README says the font has "special handling in OpenType for the Polish" language, and that "HTML/CSS picks up the kreska when you set the document language to Polish". It also offers `tnum` (https://github.com/playbeing/dinish).
  - It is **not on Google Fonts or Fontsource** ("you will have to host the font yourself"). The npm package `@fontsource/dinish` does not exist. The variable WOFF2 in the repo is 166 KB.
  - Measured: the same 1, 4, 7, 9, G, R, a, g, t, y forms as Bahnschrift. Both are DIN 1451, and both have the flag-only `1`, the open `4` and the straight `7`.
- **D-DIN** (Read): "A digital interpretation of the German lettering standard, DIN 1451", by Charles Nix at Monotype for Datto, under OFL-1.1 with **Reserved Font Names "D-DIN", "D-DIN Condensed", "D-DIN Expanded"** (https://github.com/amcchord/datto-d-din/blob/master/OFL-1.1.txt, a mirror; https://www.fontsquirrel.com/license/d-din). **Measured:** it has no Polish letters except ó, and only two weights. **Rejected.**
- **Alte DIN 1451 Mittelschrift** (Peter Wiegel). 1001fonts lists it as OFL (https://www.1001fonts.com/alte-din-1451-mittelschrift-font.html), and FontSpace lists CC BY-SA (https://www.fontspace.com/alte-din-1451-mittelschrift-font-f7819). **Measured:** the ZIP from 1001fonts holds only `din1451alt.ttf` and `din1451alt G.ttf` (from 2009) with no license file. The name table says copyright "expired", with no license fields and version "000.000". It has no ą ć ę ł ń ś ź ż. **Rejected:** its license status is unclear and it has no Polish.
- **Barlow** (Read): "a slightly rounded, low-contrast, grotesk type family. Drawing from the visual style of the California public … car plates, highway signs, busses, and trains". It has 9 weights in each of Normal, Semi Condensed and Condensed (https://github.com/google/fonts/blob/main/ofl/barlow/DESCRIPTION.en_us.html).
  - **Measured and seen:** it has rounded corners, and the `1`, `4` and `G` are DIN-like but softer.
  - Its Regular is much lighter than Bahnschrift's, and its ExtraBold is heavier than Bahnschrift Bold.
  - It is available from Google Fonts and Fontsource.
- **Overpass** (Read): "an interpretation of the well-known 'Highway Gothic' letterforms … U.S. Federal Highway Administration" (https://github.com/google/fonts/blob/main/ofl/overpass/DESCRIPTION.en_us.html). It is a road-sign relative of DIN, not DIN. Its digits are 13% wider, and its descent is very deep (hhea 883/−383).
- **Archivo**, "reminiscent of late nineteenth century American typefaces", and **Saira**, "a sans serif system", are both by Omnibus-Type. They are not DIN-derived, and their digits are 10–18% wider. Saira has a squarish geometric look (Read: https://github.com/google/fonts/tree/main/ofl/archivo, https://github.com/google/fonts/tree/main/ofl/saira).
- **Encode Sans** is humanist and geometric ("open apertures", "rounded letters with partially-straightened sides"). Its x-height and cap height are high (540/740).
- **Roboto Condensed and Roboto Flex** are Roboto, not DIN, and their digits are tabular by default.
- **Oswald** is "a reworking of the classic style historically represented by the 'Alternate Gothic'". It is far too condensed (78%) and its weights stop at 700.
- **Sofia Sans** is "inspired by the early-twentieth-century so-called technical sans serifs", with soft round corners. It has the smallest cap height of the set (655).

---

## 3. Recommendation

**Judgment, based on the measurements above.**

**Fallback: DINish** (variable WOFF2, self-hosted, committed under OFL-1.1 with its `OFL.txt`).

- **Look:** it is the only Polish-capable, cleanly licensed font that is actually DIN 1451. In side-by-side renders its letterforms are almost interchangeable with Bahnschrift's.
- **Metrics:**
  - Its x-height is identical (507).
  - Its cap height is 3% lower.
  - At `wdth` 100 it is about 8% narrower. That means no overflow risk in the 440px name boxes and the 126px score boxes. Text only sits a little shorter.
  - `wdth` ≈ 119–120 matches Bahnschrift's widths to within 1% for names, digits and capitals. Chrome showed 1373 vs 1373 for the name at 100px.
- **Weight 800:** a real 800 exists, but Bahnschrift cannot show one. For parity, cap the design at 700 (see §1).
- **Polish:** complete, including the kreska `locl` (this needs `lang="pl"`).
- **License:** OFL with no Reserved Font Name, so subsetting is fine.
- **Cost:** not on any CDN, and you keep a 166 KB file in the repo.

**Runner-up: Barlow** (static WOFF2 files, or `@fontsource/barlow`). Its vertical metrics and widths are the closest of the mainstream families, it has 9 weights and Polish, and you can get it as a package. It looks less like DIN: rounded corners, a lighter Regular.

**Should DINish replace Bahnschrift everywhere? (Judgment)** This is a trade-off for the user to decide:

- **For replacing:**
  - The dashboard's scoreboard preview would match OBS pixel for pixel on every device.
  - There would be no `local()` dependence on which Windows version or Bahnschrift version a station has. Versions 2.06 and 2.07 already render slightly differently.
  - You could use the real 800.
- **Against replacing:** DINish Regular is visibly lighter and narrower than Bahnschrift Regular. You would need different weight numbers (about 550 for body text, about 750 for bold) to keep today's look on OBS.

### Reducing layout shift

**Measured in Chrome only. Support data from MDN browser-compat-data** (https://github.com/mdn/browser-compat-data/blob/main/css/at-rules/font-face.json).

- **Vertical:** DINish's hhea is 1025 / −242 (1.267 em), and Bahnschrift's is 994 / −206 (1.2 em). Put `ascent-override: 99.4%; descent-override: 20.6%; line-gap-override: 0%` on the DINish `@font-face` to get the same line box. Next.js computed the same 99.4% for its own Arial fallback (97.77% × 101.68%).
  - Support: **Chrome 87 and Firefox 89 support these descriptors. Safari only in Technology Preview.** On iPhones and Macs the override is ignored.
  - **Judgment:** set an explicit `line-height` on the overlay text boxes instead of relying on `line-height: normal`.
- **Horizontal:** `size-adjust` (Chrome 92, Firefox 92, Safari 17) is widely supported.
  - `size-adjust: 108.8%` matches the widths, but scales cap height to about 751 vs 710, so capitals end up 6% taller.
  - **Better:** set `font-stretch: 119%` on the overlay text. Bahnschrift's `wdth` axis tops out at 100, so it clamps and does not change. Measured: the same 784.5px width with and without the stretch. DINish widens to match: 788.2px at weight 550.
  - **Unverified in Safari.**

A sketch, not tested beyond Chrome. The file path is illustrative.

```css
@font-face {
  font-family: 'KRK Display';
  src: local('Bahnschrift');
  font-weight: 300 700;
  font-stretch: 75% 100%;
}
@font-face {
  font-family: 'KRK Display Fallback';
  src: url('/fonts/DINish-VF.woff2') format('woff2');
  font-weight: 300 900;
  font-stretch: 75% 125%;
  ascent-override: 99.4%;
  descent-override: 20.6%;
  line-gap-override: 0%;
}
.overlay-text {
  font-family: 'KRK Display', 'KRK Display Fallback', sans-serif;
  font-stretch: 119%;
}
```

Two limits remain. `font-weight` cannot be remapped per face, so on non-Windows devices DINish at weight 400 stays lighter than Bahnschrift at 400. A real CSS-only fix for that would need the `font-variation-settings` descriptor in `@font-face`, which I did not check. Also, `next/font/local` takes only file paths and builds its own fallback from Arial or Times New Roman (`next/dist/compiled/@next/font/dist/local/loader.js`), so this setup belongs in plain CSS, not in `next/font`.
