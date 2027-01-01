'use client'

import { ArrowLeftRight, Eraser, Save, Undo2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { ScoreboardDraft, ScoreField, ScoreStep } from '@/dashboard/draft'
import type { TabDraft } from '@/dashboard/useDashboard'
import type { FeedStatus } from '@/realtime/client'
import type { OfferedLogo, Snapshot } from '@/rooms/snapshot'

import { FieldError } from '../../../_components/FieldError'
import { PREVIEW_LABELS, ScoreboardPreview } from './ScoreboardPreview'
import { ScoreStepButton } from './ScoreStepButton'
import { TabHeader } from './TabHeader'

type ScoreboardTab = TabDraft<ScoreboardDraft> & {
  reset: () => void
  swapNames: () => void
  stepScore: (field: ScoreField, by: ScoreStep) => void
  games: { id: number; name: string }[]
  logos: OfferedLogo[]
  titlePresets: string[]
  preview: { overlay: Snapshot; screenshot: string | null }
}

// The Select's value for "No logo": a Select item can't have a null value.
const NO_LOGO = 'none'

export function ScoreboardForm({ tab, status }: { tab: ScoreboardTab; status: FeedStatus }) {
  const { shown, edit, errors } = tab

  // Controlled, so they follow remote saves when there is no draft (0047).
  const preset = tab.titlePresets.includes(shown.title) ? shown.title : null

  const score = (field: ScoreField) => ({
    id: field,
    name: field,
    type: 'number',
    min: 0,
    // A cleared field is null in the draft, '' in the input (issue 05).
    value: shown[field] ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      edit({ [field]: Number.isNaN(e.target.valueAsNumber) ? null : e.target.valueAsNumber }),
  })

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        tab.save()
      }}
    >
      <TabHeader tab={tab} status={status} />

      <fieldset disabled={tab.pending} className="grid gap-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label htmlFor="game">Game</Label>
            <Select
              items={tab.games.map((game) => ({ value: String(game.id), label: game.name }))}
              value={String(shown.game)}
              onValueChange={(value) => value && edit({ game: Number(value) })}
            >
              <SelectTrigger id="game" className="w-full">
                <SelectValue placeholder="Pick a game" />
              </SelectTrigger>
              <SelectContent>
                {tab.games.map((game) => (
                  <SelectItem key={game.id} value={String(game.id)}>
                    {game.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={errors.game} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="logo">Logo</Label>
            <Select
              items={[
                { value: NO_LOGO, label: 'No logo' },
                ...tab.logos.map((logo) => ({ value: String(logo.id), label: logo.name })),
              ]}
              value={shown.logo === null ? NO_LOGO : String(shown.logo)}
              onValueChange={(value) =>
                value && edit({ logo: value === NO_LOGO ? null : Number(value) })
              }
            >
              <SelectTrigger id="logo" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_LOGO}>
                  {/* An empty thumbnail's space, so "No logo" lines up with the names below. */}
                  <span className="flex items-center gap-2">
                    <span className="size-9" />
                    No logo
                  </span>
                </SelectItem>
                {tab.logos.map((logo) => (
                  <SelectItem key={logo.id} value={String(logo.id)}>
                    <span className="flex items-center gap-2">
                      {/* eslint-disable-next-line @next/next/no-img-element -- a library URL, versioned for caching (L4) */}
                      <img src={logo.url} alt="" className="size-9 object-contain" />
                      {logo.name}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={errors.logo} />
          </div>
          <div className="grid gap-2 sm:col-span-2">
            {/* On a desktop the title is typed in the preview's title box. */}
            <Label htmlFor="title" className="lg:hidden">
              Title
            </Label>
            <div className="flex gap-2">
              <Input
                className="lg:hidden"
                id="title"
                name="title"
                value={shown.title}
                onChange={(e) => edit({ title: e.target.value })}
              />
              <Select value={preset} onValueChange={(title) => title && edit({ title })}>
                <SelectTrigger aria-label="Title preset" className="w-40">
                  <SelectValue placeholder="Presets" />
                </SelectTrigger>
                <SelectContent>
                  {tab.titlePresets.map((text) => (
                    <SelectItem key={text} value={text}>
                      {text}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="lg:hidden">
              <FieldError message={errors.title} />
            </div>
          </div>
        </div>

        {/* Both layouts render; CSS shows one, so the first paint is right (issue 06, Decisions). */}
        <div className="hidden lg:block">
          <ScoreboardPreview
            overlay={tab.preview.overlay}
            screenshot={tab.preview.screenshot}
            shown={shown}
            isDraft={tab.isDraft}
            edit={edit}
          />
          {/* Under the preview, so they stay put when the game moves the boxes (issue 17, Decisions). */}
          <div className="mt-4 grid grid-cols-2">
            {(['p1', 'p2'] as const).map((p) => (
              <div key={p} className="flex items-center justify-center gap-3">
                <span className="text-sm font-semibold">{PREVIEW_LABELS[`${p}Score`]}</span>
                <ScoreStepButton player={p} by={-1} stepScore={tab.stepScore} />
                <ScoreStepButton player={p} by={1} stepScore={tab.stepScore} />
              </div>
            ))}
          </div>
          {/* The errors of the fields hidden here, named by their box. */}
          {Object.entries(PREVIEW_LABELS).map(([field, label]) => {
            const error = errors[field as keyof typeof PREVIEW_LABELS]
            return <FieldError key={field} message={error && `${label}: ${error}`} />
          })}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:hidden">
          {(['p1', 'p2'] as const).map((p) => (
            <fieldset key={p} className="grid gap-3 rounded-lg border p-3">
              <legend className="px-1 text-sm font-semibold">{p.toUpperCase()}</legend>
              <div className="grid gap-2">
                <Label htmlFor={`${p}Name`}>Name</Label>
                <Input
                  id={`${p}Name`}
                  name={`${p}Name`}
                  value={shown[`${p}Name`]}
                  onChange={(e) => edit({ [`${p}Name`]: e.target.value })}
                />
                <FieldError message={errors[`${p}Name`]} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor={`${p}Score`}>Score</Label>
                <div className="flex items-center gap-2">
                  <ScoreStepButton player={p} by={-1} stepScore={tab.stepScore} />
                  <Input {...score(`${p}Score`)} className="h-11 text-center" />
                  <ScoreStepButton player={p} by={1} stepScore={tab.stepScore} />
                </div>
                <FieldError message={errors[`${p}Score`]} />
              </div>
            </fieldset>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={tab.pending}>
          <Save /> Save
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={tab.pending || !tab.isDraft}
          onClick={tab.undo}
        >
          <Undo2 /> Undo
        </Button>
        <Button type="button" variant="outline" disabled={tab.pending} onClick={tab.reset}>
          <Eraser /> Reset
        </Button>
        <Button type="button" variant="outline" disabled={tab.pending} onClick={tab.swapNames}>
          <ArrowLeftRight /> Swap names
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {tab.message}
        </p>
      </div>
    </form>
  )
}
