import type { MetadataRoute } from 'next'

// Icons for Android's home screen and installed shortcuts. The browser tab
// uses favicon.ico and icon.png, and iOS uses apple-icon.png, all in app/.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'KRK FGC',
    short_name: 'KRK FGC',
    start_url: '/rooms',
    display: 'browser',
    background_color: '#ffffff',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      // Drawn smaller on white: Android crops it to its own shape.
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }
}
