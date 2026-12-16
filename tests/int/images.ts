import { grayPng } from '@/seed/grayPng'

export const png = grayPng

/** An SVG with the given size in its attributes. */
export const svg = (width: number, height: number) =>
  new TextEncoder().encode(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#808080"/></svg>`,
  )

/** A PNG padded past `bytes` with a trailing chunk, still recognized as a PNG. */
export function bigPng(bytes: number): Uint8Array {
  const small = png(10, 10)
  const big = new Uint8Array(bytes)
  big.set(small)
  return big
}
