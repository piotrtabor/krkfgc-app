import type { ReactNode } from 'react'

import { dinish } from '@/fonts/dinish'
import { canvasScaleScript } from '@/overlays/Canvas'

import './global.css'

export const metadata = { title: 'KRK FGC overlay' }

// The overlays' own root layout, separate from Payload's (0040) and the
// members' pages' (0059).
// The canvas script lives here, not in Canvas: React never runs a script it
// renders in the browser, so after a client-side navigation to an overlay it
// would not run. The layout is loaded fresh once and stays mounted.
export default function OverlayAppLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pl" className={dinish.variable}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: canvasScaleScript }} />
      </head>
      <body>{children}</body>
    </html>
  )
}
