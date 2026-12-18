import { describe, expect, it } from 'vitest'

import { RESOLUTION_OPTIONS, shortMarqueeImages } from './resolution'

describe('shortMarqueeImages', () => {
  const images = [
    { name: 'a', height: 720 },
    { name: 'b', height: 1080 },
    { name: 'c', height: 2160 },
  ]

  it("lists the images shorter than the room's height, which would be upscaled (0018)", () => {
    expect(shortMarqueeImages(images, '1080')).toEqual([{ name: 'a', height: 720 }])
    expect(shortMarqueeImages(images, '2160').map((image) => image.name)).toEqual(['a', 'b'])
  })

  it('lists none when every image is tall enough', () => {
    expect(shortMarqueeImages(images, '720')).toEqual([])
  })
})

it('labels the four resolutions as width×height (issue 10, Decisions)', () => {
  expect(RESOLUTION_OPTIONS.map((option) => option.label)).toEqual([
    '1280×720',
    '1920×1080',
    '2560×1440',
    '3840×2160',
  ])
})
