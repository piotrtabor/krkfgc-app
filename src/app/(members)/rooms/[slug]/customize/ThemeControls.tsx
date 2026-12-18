'use client'

import { Download, Palette } from 'lucide-react'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { saveErrorMessage } from '@/dashboard/draft'
import type { LoadThemeResult } from '@/rooms/commands'

import { FieldError } from '../../../_components/FieldError'
import { loadThemeAction, saveAsThemeAction } from './actions'

export type LoadedTheme = Extract<LoadThemeResult, { ok: true }>

/**
 * The room's theme: which one it's based on, Load into the draft (C5) and
 * Save as theme from the last save (C6) (issue 11, Decisions).
 */
export function ThemeControls({
  slug,
  themes: initialThemes,
  basedOn,
  isDraft,
  onLoaded,
  onSavedAsTheme,
  onMessage,
}: {
  slug: string
  themes: string[]
  basedOn: string
  isDraft: boolean
  onLoaded: (theme: LoadedTheme) => void
  onSavedAsTheme: (name: string) => void
  onMessage: (message: string) => void
}) {
  const [themes, setThemes] = useState(initialThemes)
  const [toLoad, setToLoad] = useState(themes.includes(basedOn) ? basedOn : themes[0])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [name, setName] = useState('')
  const [nameError, setNameError] = useState<string>()
  const [pending, startTransition] = useTransition()
  const overwrite = themes.includes(name.trim())

  const load = () =>
    startTransition(async () => {
      const result = await loadThemeAction(toLoad).catch(() => null)
      if (result?.ok) {
        onLoaded(result)
        onMessage(`Loaded ${result.themeName}. Save to put it on stream.`)
      } else if (result?.error === 'not-found') {
        onMessage(`Not loaded: ${toLoad} no longer exists.`)
      } else {
        onMessage(result ? saveErrorMessage(result) : "Not loaded: the server didn't answer.")
      }
    })

  const saveAsTheme = () =>
    startTransition(async () => {
      const result = await saveAsThemeAction(slug, { name, overwrite }).catch(() => null)
      if (result?.ok) {
        if (!themes.includes(result.themeName)) {
          setThemes([...themes, result.themeName].sort())
        }
        onSavedAsTheme(result.themeName)
        onMessage(`Saved as theme ${result.themeName}`)
        setDialogOpen(false)
      } else if (result?.details) {
        // Taken since the page loaded: the button turns into Overwrite.
        if (result.error === 'name-taken' && !themes.includes(name.trim())) {
          setThemes([...themes, name.trim()].sort())
        }
        setNameError(result.details.name ?? result.details.form)
      } else {
        setNameError(result ? saveErrorMessage(result) : "Not saved: the server didn't answer.")
      }
    })

  return (
    <div className="grid gap-4">
      <p data-testid="based-on" className="text-sm">
        Based on {basedOn}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="grid gap-2">
          <Label htmlFor="themeToLoad">Theme to load</Label>
          <Select
            items={themes.map((theme) => ({ value: theme, label: theme }))}
            value={toLoad}
            onValueChange={(value) => value && setToLoad(value)}
          >
            <SelectTrigger id="themeToLoad" className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {themes.map((theme) => (
                <SelectItem key={theme} value={theme}>
                  {theme}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button type="button" variant="outline" disabled={pending} onClick={load}>
          <Download /> Load
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending || isDraft}
          onClick={() => {
            setName('')
            setNameError(undefined)
            setDialogOpen(true)
          }}
        >
          <Palette /> Save as theme…
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        Load replaces the colors, images and texts in your draft; Save puts them on stream.
        {isDraft && ' Save your changes before saving them as a theme.'}
      </p>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save as theme</DialogTitle>
            <DialogDescription>The room&apos;s last save becomes the theme.</DialogDescription>
          </DialogHeader>
          {/* Portaled out of the page's form, but React still bubbles submit to it. */}
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              e.stopPropagation()
              saveAsTheme()
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="themeName">Theme name</Label>
              <Input
                id="themeName"
                list="themeNames"
                autoComplete="off"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setNameError(undefined)
                }}
              />
              <datalist id="themeNames">
                {themes.map((theme) => (
                  <option key={theme} value={theme} />
                ))}
              </datalist>
              <FieldError message={nameError} />
              {overwrite && (
                <p className="text-sm text-muted-foreground">
                  Rooms based on it keep their own copy.
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="submit"
                variant={overwrite ? 'destructive' : 'default'}
                disabled={pending}
              >
                {overwrite ? `Overwrite ${name.trim()}` : 'Save as theme'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
