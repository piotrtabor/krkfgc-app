import { type ReactNode, useId } from 'react'

import type { ThemeColors } from '@/themes/colors'

import { BoxImage } from './BoxImage'
import { fitFontSize } from './fitText'

// Sizes from today's titlebox.svg and Overlay.module.css (0019).
const WIDTH = 357
const HEIGHT = 30
const SIZE = 24
// Between the box's slanted ends, at text height.
const TEXT_WIDTH = 290
const MIN_SIZE = 14

/**
 * The title box, top center, drawn from theme colors (0021) or the theme's
 * title box image. It shows even with an empty title, as today.
 */
export function TitleBox({
  title,
  top,
  colors,
  image,
  field,
}: {
  title: string
  top: number
  colors: ThemeColors
  /** The title box image's URL; without one, the built-in shape. */
  image?: string
  /** The dashboard's title input, in the text's place (D2). */
  field?: ReactNode
}) {
  const fill = `${useId()}-title`
  const fontSize = fitFontSize(title, { maxWidth: TEXT_WIDTH, base: SIZE, min: MIN_SIZE })

  return (
    <div
      style={{
        position: 'absolute',
        top,
        left: '50%',
        transform: 'translateX(-50%)',
        width: WIDTH,
        height: HEIGHT,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {image ? (
        <BoxImage url={image} testId="title-box-image" />
      ) : (
        <svg
          viewBox="0 0 357.14 30"
          width="100%"
          height="100%"
          style={{ position: 'absolute', inset: 0 }}
          aria-hidden
        >
          <defs>
            <linearGradient
              id={fill}
              x1="178.57"
              y1="30"
              x2="178.57"
              y2="0"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor={colors.titleBoxBottom} />
              <stop offset="1" stopColor={colors.titleBoxTop} />
            </linearGradient>
          </defs>
          <polygon
            fill={`url(#${fill})`}
            points="309.24 0 309.2 0 0 0 26.61 29.41 32.09 29.41 32.05 29.41 329.45 30 357.14 0 309.24 0"
          />
        </svg>
      )}
      <span
        data-testid="title"
        style={{
          position: 'relative',
          marginTop: 2,
          maxWidth: TEXT_WIDTH,
          width: field ? TEXT_WIDTH : undefined,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          fontSize,
        }}
      >
        {field ?? title}
      </span>
    </div>
  )
}
