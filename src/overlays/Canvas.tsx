import type { ReactNode } from 'react'

export const CANVAS_WIDTH = 1920
export const CANVAS_HEIGHT = 1080

/**
 * Sets `--canvas-scale` on the page, and again on every resize. It runs from
 * the overlay app's `<head>` (see its layout), before the browser paints
 * anything: if React scaled the canvas, the server HTML would first paint
 * unscaled, and a 720p OBS source would show a cropped overlay on stream.
 * The value goes in its own `<style>` element, not on `<html>`, because
 * React owns `<html>` and would see the change as a hydration mismatch.
 */
export const canvasScaleScript = `(() => {
  const style = document.createElement('style')
  document.head.appendChild(style)
  const update = () => {
    style.textContent = ':root { --canvas-scale: ' + window.innerWidth / ${CANVAS_WIDTH} + ' }'
  }
  update()
  window.addEventListener('resize', update)
})()`

/**
 * Overlays are drawn on a 1920×1080 canvas and scaled evenly to the page,
 * which OBS sizes to the room's resolution (0018).
 */
export function Canvas({ children }: { children: ReactNode }) {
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
        transform: 'scale(var(--canvas-scale, 1))',
        transformOrigin: '0 0',
      }}
    >
      {children}
    </div>
  )
}
