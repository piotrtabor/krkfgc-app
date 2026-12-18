import type { ReactNode } from 'react'

import { ThemeProvider } from '@/components/theme-provider'
import { Toaster } from '@/components/ui/sonner'
import { dinish } from '@/fonts/dinish'

import './globals.css'

export const metadata = { title: 'KRK FGC' }

// Members' pages have their own root layout, so Tailwind and shadcn's CSS
// never reach an overlay (0059). A first visit follows the system theme.
export default function MembersLayout({ children }: { children: ReactNode }) {
  return (
    // next-themes adds the theme class before React hydrates.
    <html lang="en" className={dinish.variable} suppressHydrationWarning>
      <body>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  )
}
