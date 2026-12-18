'use client'

import { ArrowDown, ArrowUp, Plus, Save, Undo2, X } from 'lucide-react'
import { type ReactNode, useState, useTransition } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { saveErrorMessage } from '@/dashboard/draft'
import { formatTimeAgo } from '@/dashboard/timeAgo'
import type { LastSave } from '@/rooms/snapshot'
import { useNow } from '@/lib/useNow'
import type { CustomizationDraft } from '@/rooms/customization'
import { Resolution, RESOLUTION_OPTIONS, shortMarqueeImages } from '@/rooms/resolution'
import { HexColor, themeColorKeys } from '@/themes/colors'
import { BOX_STYLE_OPTIONS, COLOR_LABELS, TEXT_LABELS } from '@/themes/fields'
import { overlayTextKeys } from '@/themes/texts'

import { FieldError } from '../../../_components/FieldError'
import { SignInDialog } from '../../../_components/SignInDialog'
import { saveCustomizationAction } from './actions'
import { ThemeControls } from './ThemeControls'

export type LibraryImage = { id: number; name: string; url: string; width: number; height: number }

type Library = {
  games: { id: number; name: string }[]
  logos: LibraryImage[]
  marqueeImages: LibraryImage[]
  boxImages: LibraryImage[]
}

// A Select item can't have a null value.
const NONE = 'none'

const same = (a: CustomizationDraft, b: CustomizationDraft) =>
  JSON.stringify(a) === JSON.stringify(b)

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-4">{children}</CardContent>
    </Card>
  )
}

function Thumbnail({ image }: { image?: LibraryImage }) {
  // eslint-disable-next-line @next/next/no-img-element -- a library URL, versioned for caching (L4)
  return image ? <img src={image.url} alt="" className="size-9 object-contain" /> : null
}

/** A dropdown of library images; `noneLabel` names the empty choice. */
function ImageSelect({
  id,
  images,
  value,
  noneLabel,
  onChange,
}: {
  id: string
  images: LibraryImage[]
  value: number | null
  noneLabel: string
  onChange: (value: number | null) => void
}) {
  return (
    <Select
      items={[
        { value: NONE, label: noneLabel },
        ...images.map((image) => ({ value: String(image.id), label: image.name })),
      ]}
      value={value === null ? NONE : String(value)}
      onValueChange={(next) => next && onChange(next === NONE ? null : Number(next))}
    >
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE}>
          <span className="flex items-center gap-2">
            <span className="size-9" />
            {noneLabel}
          </span>
        </SelectItem>
        {images.map((image) => (
          <SelectItem key={image.id} value={String(image.id)}>
            <span className="flex items-center gap-2">
              <Thumbnail image={image} />
              {image.name}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** An ordered list: move up, move down, remove. */
function ListEditor<T>({
  label,
  items,
  onChange,
  render,
}: {
  label: string
  items: T[]
  onChange: (items: T[]) => void
  render: (item: T, index: number) => ReactNode
}) {
  const move = (from: number, to: number) => {
    const next = [...items]
    const [item] = next.splice(from, 1)
    next.splice(to, 0, item)
    onChange(next)
  }
  return (
    <ol className="grid gap-2">
      {items.map((item, index) => (
        <li key={index} className="flex items-start gap-2">
          <div className="grow">{render(item, index)}</div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Move ${label} ${index + 1} up`}
            disabled={index === 0}
            onClick={() => move(index, index - 1)}
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Move ${label} ${index + 1} down`}
            disabled={index === items.length - 1}
            onClick={() => move(index, index + 1)}
          >
            <ArrowDown />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={`Remove ${label} ${index + 1}`}
            onClick={() => onChange(items.filter((_, i) => i !== index))}
          >
            <X />
          </Button>
        </li>
      ))}
    </ol>
  )
}

/** A list of library items to tick, with thumbnails when they are images. */
function Checklist({
  name,
  items,
  checked,
  onChange,
}: {
  name: string
  items: { id: number; name: string; url?: string }[]
  checked: number[]
  onChange: (checked: number[]) => void
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map((item) => {
        const id = `${name}-${item.id}`
        return (
          <div key={item.id} className="flex items-center gap-2">
            <Checkbox
              id={id}
              checked={checked.includes(item.id)}
              onCheckedChange={(on) =>
                onChange(
                  on === true
                    ? // In the library's order, so the dashboard's list is stable.
                      items.map((i) => i.id).filter((i) => i === item.id || checked.includes(i))
                    : checked.filter((i) => i !== item.id),
                )
              }
            />
            {/* eslint-disable-next-line @next/next/no-img-element -- a library URL (L4) */}
            {item.url && <img src={item.url} alt="" className="size-9 object-contain" />}
            <Label htmlFor={id}>{item.name}</Label>
          </div>
        )
      })}
    </div>
  )
}

/**
 * The customize page (C1–C3, C7): one draft for the room's theme copy and its
 * room-only settings, one Save; the last save wins (issue 10, Decisions).
 */
export function CustomizeForm({
  slug,
  initial,
  lastSave: initialLastSave,
  themes,
  library,
}: {
  slug: string
  initial: CustomizationDraft
  lastSave: LastSave | null
  themes: string[]
  library: Library
}) {
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const [lastSave, setLastSave] = useState(initialLastSave)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [signInOpen, setSignInOpen] = useState(false)
  const [pending, startTransition] = useTransition()
  const now = useNow()

  const edit = (patch: Partial<CustomizationDraft>) => setDraft((d) => ({ ...d, ...patch }))
  const isDraft = !same(draft, saved)
  const byId = (images: LibraryImage[], id: number | null) =>
    images.find((image) => image.id === id)
  const marquee = draft.marquee.flatMap((id) => byId(library.marqueeImages, id) ?? [])
  const tooShort = shortMarqueeImages(marquee, draft.resolution)

  const save = () =>
    startTransition(async () => {
      const result = await saveCustomizationAction(slug, draft).catch(() => null)
      if (result === null) {
        setMessage("Not saved: the server didn't answer. Try again in a moment.")
      } else if (result.ok) {
        // As stored (trimmed), so DRAFT! clears on exactly these.
        const stored = result.saved as CustomizationDraft
        setSaved(stored)
        setDraft(stored)
        setLastSave({ by: 'you', at: result.savedAt })
        setErrors({})
        setMessage('Saved')
      } else {
        setErrors(result.details ?? {})
        setMessage(saveErrorMessage(result))
        if (result.error === 'unauthenticated') setSignInOpen(true)
      }
    })

  return (
    <form
      className="grid gap-6"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <p data-testid="last-saved" className="text-muted-foreground">
          {lastSave
            ? `Last saved by ${lastSave.by}${now === null ? '' : ` · ${formatTimeAgo(lastSave.at, now)}`}`
            : 'Not customized yet'}
        </p>
        {isDraft && <Badge variant="destructive">DRAFT!</Badge>}
      </div>

      <fieldset disabled={pending} className="grid gap-6">
        <Section title="Theme">
          <ThemeControls
            slug={slug}
            themes={themes}
            basedOn={draft.themeName}
            isDraft={isDraft}
            // Only the theme part: the room-only settings stay (issue 11, Decisions).
            onLoaded={({ values, themeName }) => {
              edit({ ...values, themeName })
              setErrors({})
            }}
            onSavedAsTheme={(themeName) => {
              setSaved((s) => ({ ...s, themeName }))
              setDraft((d) => ({ ...d, themeName }))
            }}
            onMessage={setMessage}
          />
        </Section>

        <Section title="Room">
          <div className="grid gap-2 sm:max-w-xs">
            <Label htmlFor="resolution">Resolution (the OBS browser source size)</Label>
            <Select
              items={RESOLUTION_OPTIONS}
              value={draft.resolution}
              onValueChange={(value) => value && edit({ resolution: Resolution.parse(value) })}
            >
              <SelectTrigger id="resolution" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RESOLUTION_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <h3 className="font-medium">Games the dashboard offers</h3>
            <Checklist
              name="game"
              items={library.games}
              checked={draft.games}
              onChange={(games) => edit({ games })}
            />
            <FieldError message={errors.games} />
          </div>
          <div className="grid gap-2">
            <h3 className="font-medium">Scoreboard logos the dashboard offers</h3>
            <Checklist
              name="logo"
              items={library.logos}
              checked={draft.logos}
              onChange={(logos) => edit({ logos })}
            />
          </div>
          <div className="grid gap-2">
            <h3 className="font-medium">Title presets</h3>
            <ListEditor
              label="title preset"
              items={draft.titlePresets}
              onChange={(titlePresets) => edit({ titlePresets })}
              render={(text, index) => (
                <>
                  <Input
                    aria-label={`Title preset ${index + 1}`}
                    value={text}
                    onChange={(e) =>
                      edit({
                        titlePresets: draft.titlePresets.map((t, i) =>
                          i === index ? e.target.value : t,
                        ),
                      })
                    }
                  />
                  <FieldError message={errors[`titlePresets.${index}`]} />
                </>
              )}
            />
            <Button
              type="button"
              variant="outline"
              className="justify-self-start"
              onClick={() => edit({ titlePresets: [...draft.titlePresets, ''] })}
            >
              <Plus /> Add a title preset
            </Button>
          </div>
        </Section>

        <Section title="Colors">
          <div className="grid gap-4 sm:grid-cols-2">
            {themeColorKeys.map((key) => (
              <div key={key} className="grid gap-2">
                <Label htmlFor={`color-${key}`}>{COLOR_LABELS[key]}</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    aria-label={`${COLOR_LABELS[key]} picker`}
                    className="h-8 w-10 shrink-0 cursor-pointer rounded border"
                    // The picker shows black while the text isn't a valid hex.
                    value={
                      HexColor.safeParse(draft.colors[key]).success ? draft.colors[key] : '#000000'
                    }
                    onChange={(e) => edit({ colors: { ...draft.colors, [key]: e.target.value } })}
                  />
                  <Input
                    id={`color-${key}`}
                    value={draft.colors[key]}
                    onChange={(e) => edit({ colors: { ...draft.colors, [key]: e.target.value } })}
                  />
                </div>
                <FieldError message={errors[`colors.${key}`]} />
              </div>
            ))}
          </div>
        </Section>

        <Section title="Images">
          <div className="grid gap-2 sm:max-w-md">
            <Label htmlFor="mainLogo">Main logo (break screen)</Label>
            <ImageSelect
              id="mainLogo"
              images={library.logos}
              value={draft.mainLogo}
              noneLabel="The KRK FGC logo"
              onChange={(mainLogo) => edit({ mainLogo })}
            />
          </div>

          <div className="grid gap-2">
            <h3 className="font-medium">Marquee images (break screen, repeated to fill it)</h3>
            <ListEditor
              label="marquee image"
              items={draft.marquee}
              onChange={(ids) => edit({ marquee: ids })}
              render={(id) => {
                const image = byId(library.marqueeImages, id)
                return (
                  <div className="flex items-center gap-2 text-sm">
                    <Thumbnail image={image} />
                    {image?.name} ({image?.width}×{image?.height})
                  </div>
                )
              }}
            />
            <Label htmlFor="addMarquee" className="sr-only">
              Add a marquee image
            </Label>
            <ImageSelect
              id="addMarquee"
              images={library.marqueeImages}
              value={null}
              noneLabel="Add a marquee image…"
              onChange={(id) => id !== null && edit({ marquee: [...draft.marquee, id] })}
            />
            <FieldError message={errors.marquee} />
            {tooShort.length > 0 && (
              <p
                data-testid="marquee-warning"
                className="text-sm text-amber-700 dark:text-amber-400"
              >
                Shorter than this room&apos;s {draft.resolution}px height, so they will look soft:{' '}
                {tooShort.map((image) => `${image.name} (${image.height}px)`).join(', ')}.
              </p>
            )}
          </div>

          <div className="grid gap-2 sm:max-w-md">
            <Label htmlFor="boxStyle">Scoreboard boxes</Label>
            <Select
              items={BOX_STYLE_OPTIONS}
              value={draft.boxes.style}
              onValueChange={(style) => style && edit({ boxes: { ...draft.boxes, style } })}
            >
              <SelectTrigger id="boxStyle" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BOX_STYLE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-sm text-muted-foreground">
              Each image is fitted into its box: P1 and P2 are 497×49 (about 10:1), the title is
              357×30 (about 12:1). Picks stay while the boxes are built in.
            </p>
          </div>
          {(
            [
              ['p1Image', 'P1 box image'],
              ['p2Image', 'P2 box image'],
              ['titleImage', 'Title box image'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="grid gap-2 sm:max-w-md">
              <Label htmlFor={key}>{label}</Label>
              <div className="flex gap-2">
                <ImageSelect
                  id={key}
                  images={library.boxImages}
                  value={draft.boxes[key]}
                  noneLabel="None"
                  onChange={(id) => edit({ boxes: { ...draft.boxes, [key]: id } })}
                />
                {/* Frees the image for deletion in /admin (issue 10, Decisions). */}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Clear ${label}`}
                  disabled={draft.boxes[key] === null}
                  onClick={() => edit({ boxes: { ...draft.boxes, [key]: null } })}
                >
                  <X />
                </Button>
              </div>
              <FieldError message={errors[`boxes.${key}`]} />
            </div>
          ))}
        </Section>

        <Section title="Texts">
          <div className="grid gap-4 sm:grid-cols-2">
            {overlayTextKeys.map((key) => (
              <div key={key} className="grid gap-2">
                <Label htmlFor={`text-${key}`}>{TEXT_LABELS[key]}</Label>
                <Input
                  id={`text-${key}`}
                  value={draft.overlayTexts[key]}
                  onChange={(e) =>
                    edit({ overlayTexts: { ...draft.overlayTexts, [key]: e.target.value } })
                  }
                />
                <FieldError message={errors[`overlayTexts.${key}`]} />
              </div>
            ))}
          </div>
          <div className="grid gap-2">
            <h3 className="font-medium">Tips</h3>
            <ListEditor
              label="tip"
              items={draft.tips}
              onChange={(tips) => edit({ tips })}
              render={(text, index) => (
                <>
                  <Textarea
                    aria-label={`Tip ${index + 1}`}
                    value={text}
                    onChange={(e) =>
                      edit({ tips: draft.tips.map((t, i) => (i === index ? e.target.value : t)) })
                    }
                  />
                  <FieldError message={errors[`tips.${index}`]} />
                </>
              )}
            />
            <Button
              type="button"
              variant="outline"
              className="justify-self-start"
              onClick={() => edit({ tips: [...draft.tips, ''] })}
            >
              <Plus /> Add a tip
            </Button>
          </div>
        </Section>
      </fieldset>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background py-3">
        <Button type="submit" disabled={pending}>
          <Save /> Save
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={pending || !isDraft}
          onClick={() => {
            setDraft(saved)
            setErrors({})
          }}
        >
          <Undo2 /> Undo
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
        {errors.form && <FieldError message={errors.form} />}
      </div>
      <SignInDialog
        open={signInOpen}
        onOpenChange={setSignInOpen}
        onSignedIn={() => {
          setSignInOpen(false)
          setMessage('Signed in again. Save to keep your changes.')
        }}
      />
    </form>
  )
}
