import localFont from 'next/font/local'

/**
 * DINish, the app's font on every page (0044). The variable file covers
 * weights 300–900 and widths 75–125%; without the `font-stretch` range in
 * its `@font-face`, Chrome would ignore the width axis. `block`, not `swap`:
 * an overlay opening on stream shows nothing for a moment rather than a
 * fallback font that then jumps. Both root layouts put `--font-dinish` on
 * `<html>`, which also preloads the file there.
 */
export const dinish = localFont({
  src: './DINish-variable.woff2',
  weight: '300 900',
  display: 'block',
  variable: '--font-dinish',
  declarations: [
    { prop: 'font-stretch', value: '75% 125%' },
    // Bahnschrift's line box, so text centered in a box sits where it did
    // (docs/research/bahnschrift-fallback.md). Safari ignores these.
    { prop: 'ascent-override', value: '89.4%' },
    { prop: 'descent-override', value: '30.6%' },
    { prop: 'line-gap-override', value: '0%' },
  ],
})
