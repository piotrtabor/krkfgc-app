import { useId } from 'react'

import type { ThemeColours } from '@/themes/colours'

/**
 * The built-in player box, drawn from theme colours (0021). The shape is
 * today's `p1.svg`; P2 is the same shape mirrored.
 */
export function PlayerBox({ side, colours }: { side: 'p1' | 'p2'; colours: ThemeColours }) {
  const id = useId()
  const fill = `${id}-fill`
  const frame = `${id}-frame`

  return (
    <svg
      viewBox="0 0 628.43 62"
      width="100%"
      height="100%"
      style={{ position: 'absolute', inset: 0 }}
      aria-hidden
    >
      <defs>
        <linearGradient id={fill} x1="531.91" y1="31.5" x2="20.82" y2="31.5" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={colours.boxFillCentre} />
          <stop offset="0.52" stopColor={colours.boxFillMiddle} />
          <stop offset="1" stopColor={colours.boxFillEdge} />
        </linearGradient>
        <linearGradient id={frame} x1="628.43" y1="31" x2="0" y2="31" gradientUnits="userSpaceOnUse">
          <stop offset="0.08" stopColor={colours.boxFrameCentre} />
          <stop offset="0.6" stopColor={colours.boxFrameMiddle} />
          <stop offset="1" stopColor={colours.boxFrameEdge} />
        </linearGradient>
      </defs>
      <g transform={side === 'p2' ? 'translate(628.43 0) scale(-1 1)' : undefined}>
        <polygon fill={`url(#${fill})`} points="73.81 60 531.91 60 478.92 3 20.82 3 73.81 60" />
        <path
          fill={`url(#${frame})`}
          d="M628.43,62,571.2,0H0L57.23,62ZM74.63,58,25.7,5H476.13l48.92,53Z"
        />
      </g>
    </svg>
  )
}
