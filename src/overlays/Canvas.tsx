'use client'

import { type ReactNode, useLayoutEffect, useState } from 'react'

export const CANVAS_WIDTH = 1920
export const CANVAS_HEIGHT = 1080

/**
 * Overlays are drawn on a 1920×1080 canvas and scaled evenly to the page,
 * which OBS sizes to the room's resolution (0018).
 */
export function Canvas({ children }: { children: ReactNode }) {
  const [scale, setScale] = useState(1)

  useLayoutEffect(() => {
    const update = () => setScale(window.innerWidth / CANVAS_WIDTH)
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [])

  return (
    <div
      data-testid="overlay-canvas"
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        width: CANVAS_WIDTH,
        height: CANVAS_HEIGHT,
        overflow: 'hidden',
        transform: `scale(${scale})`,
        transformOrigin: '0 0',
      }}
    >
      {children}
    </div>
  )
}
