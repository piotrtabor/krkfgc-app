'use client'

import { ArrowLeftRight, Eraser, Save, Undo2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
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
import { formatTimeAgo } from '@/dashboard/timeAgo'
import { useRoomDraft } from '@/dashboard/useRoomDraft'
import { useNow } from '@/lib/useNow'
import type { DashboardSnapshot } from '@/rooms/snapshot'

import { saveScoreboardAction } from './actions'

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-sm text-destructive">{message}</p> : null
}

export function ScoreboardForm({ slug, initial }: { slug: string; initial: DashboardSnapshot }) {
  const tab = useRoomDraft(slug, initial, (values) => saveScoreboardAction(slug, values))
  const { shown, edit, errors } = tab
  const now = useNow()

  // Controlled, so they follow remote saves when there is no draft (0047).
  const preset = tab.titlePresets.includes(shown.title) ? shown.title : null

  const score = (field: 'p1Score' | 'p2Score') => ({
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
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <p
          data-testid="last-saved"
          data-new={tab.lastSaveIsNew}
          className={
            tab.lastSaveIsNew
              ? 'rounded bg-amber-200 px-1 text-amber-950 dark:bg-amber-500/30 dark:text-amber-100'
              : 'text-muted-foreground'
          }
        >
          {tab.lastSave
            ? `Last saved by ${tab.lastSave.by}${now === null ? '' : ` · ${formatTimeAgo(tab.lastSave.at, now)}`}`
            : 'Not saved yet'}
        </p>
        {tab.isDraft && <Badge variant="destructive">DRAFT!</Badge>}
        {tab.status === 'closed' && (
          <p className="text-destructive">
            Live updates stopped. Reload the page, and sign in again if it asks.
          </p>
        )}
      </div>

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
            <Label htmlFor="title">Title</Label>
            <div className="flex gap-2">
              <Input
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
            <FieldError message={errors.title} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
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
                <Input {...score(`${p}Score`)} />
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
