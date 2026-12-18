import { z } from 'zod'

/**
 * A room's resolution: one of four 16:9 sizes, stored as its height (0018;
 * issue 10, Decisions). Payload stores select values as strings.
 */
export const Resolution = z.enum(['720', '1080', '1440', '2160'], {
  error: 'Pick a resolution',
})
export type Resolution = z.infer<typeof Resolution>

export const DEFAULT_RESOLUTION: Resolution = '1080'

export const resolutionHeight = (resolution: Resolution) => Number(resolution)
export const resolutionWidth = (resolution: Resolution) => (Number(resolution) * 16) / 9

export const RESOLUTION_OPTIONS = Resolution.options.map((value) => ({
  label: `${resolutionWidth(value)}×${value}`,
  value,
}))
