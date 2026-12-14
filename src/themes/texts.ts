import { z } from 'zod'

const Text = z.string().trim().min(1, 'Required').max(64, 'At most 64 characters')

/** The fixed phrases on the break overlay that a theme can reword (0017). */
export const OverlayTexts = z.object({
  defaultMessage: Text,
  timerPrefix: Text,
  tipsHeading: Text,
  footer: Text,
})
export type OverlayTexts = z.infer<typeof OverlayTexts>

/** The old app's wording, which overlays keep by default (0017). */
export const DEFAULT_OVERLAY_TEXTS: OverlayTexts = {
  defaultMessage: 'Zaraz wracamy!',
  timerPrefix: 'Stream rozpocznie się za',
  tipsHeading: 'Czy wiesz, że...',
  footer: 'krkfgc.pl',
}

export const overlayTextKeys = Object.keys(OverlayTexts.shape) as (keyof OverlayTexts)[]

/** A tip is one or two sentences; the longest old tip is about 300 characters. */
export const Tip = z
  .string()
  .trim()
  .min(1, 'A tip cannot be empty')
  .max(500, 'A tip is at most 500 characters')
