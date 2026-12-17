import { grayPng } from '@/seed/grayPng'

export const png = grayPng

/** An SVG with the given size in its attributes. */
export const svg = (width: number, height: number) =>
  new TextEncoder().encode(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#808080"/></svg>`,
  )

/** An SVG with no size: no `width`, `height` or `viewBox`. */
export const unsizedSvg = () =>
  new TextEncoder().encode(
    '<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" fill="#808080"/></svg>',
  )

/** An SVG sized in percent with no `viewBox`, as design tools often export: no pixel size. */
export const percentSvg = () =>
  new TextEncoder().encode(
    '<svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%"><rect width="10" height="10" fill="#808080"/></svg>',
  )

/** A sized SVG carrying a script, which must never be stored. */
export const scriptSvg = () =>
  new TextEncoder().encode(
    '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><script>alert(1)</script></svg>',
  )

/** An SVG sized only by its `viewBox`. */
export const viewBoxSvg = (width: number, height: number) =>
  new TextEncoder().encode(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="#808080"/></svg>`,
  )

/** A PNG padded with zero bytes to `bytes`, still recognized as a PNG by its header. */
export function bigPng(bytes: number): Uint8Array {
  const small = png(10, 10)
  const big = new Uint8Array(bytes)
  big.set(small)
  return big
}
