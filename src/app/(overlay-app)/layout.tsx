import type { ReactNode } from 'react'

import './global.css'

export const metadata = { title: 'KRK FGC overlay' }

// The overlay app's own root layout, separate from Payload's (0040).
export default function OverlayAppLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
