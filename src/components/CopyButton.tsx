'use client'

import { Check, Copy, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type CopyState = 'idle' | 'copied' | 'failed'

/**
 * Copies `value` on click. Its icon turns into a check (or a cross, when the
 * browser refuses) for a moment. With `children` it's an inline text button
 * with a small icon after the text; without, an icon button.
 */
export function CopyButton({
  value,
  label,
  children,
  variant = 'outline',
  className,
}: {
  value: string
  label: string
  children?: ReactNode
  variant?: 'outline' | 'ghost'
  className?: string
}) {
  const [state, setState] = useState<CopyState>('idle')

  const copy = async () => {
    try {
      // Needs a secure context: https, or http://localhost in development.
      await navigator.clipboard.writeText(value)
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('idle'), 1500)
  }

  const Icon = state === 'copied' ? Check : state === 'failed' ? X : Copy
  const status = state === 'copied' ? 'Copied' : state === 'failed' ? "Couldn't copy" : ''

  return (
    <>
      {children ? (
        <button
          type="button"
          onClick={copy}
          aria-label={label}
          title={label}
          className={cn(
            'inline-flex max-w-full cursor-pointer items-center gap-1 rounded-sm text-left hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
            className,
          )}
        >
          <span className="min-w-0 break-all">{children}</span>
          <Icon className="size-3.5 shrink-0" aria-hidden />
        </button>
      ) : (
        <Button
          type="button"
          variant={variant}
          size="icon"
          onClick={copy}
          aria-label={label}
          title={label}
          className={className}
        >
          <Icon aria-hidden />
        </Button>
      )}
      {/* Announced to screen readers; not role="status", which is the page's own save message. */}
      <span aria-live="polite" className="sr-only">
        {status}
      </span>
    </>
  )
}
