'use client'

import { Save, Undo2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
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
import type { TabDraft } from '@/dashboard/useDashboard'
import {
  type BreakState,
  type MessageType,
  type TimerInputs,
  timerInputs,
  timerTarget,
  twoDigits,
} from '@/live-state/break'
import { useNow } from '@/lib/useNow'
import type { FeedStatus } from '@/realtime/client'

import { FieldError } from '../../../_components/FieldError'
import { TabHeader } from './TabHeader'

const messageTypes: { value: MessageType; label: string }[] = [
  { value: 'default', label: 'Default' },
  { value: 'custom', label: 'Custom' },
  { value: 'timer', label: 'Timer' },
]

function CheckField({
  id,
  label,
  checked,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(value) => onChange(value === true)} />
      <Label htmlFor={id}>{label}</Label>
    </div>
  )
}

export function BreakForm({
  tab,
  status,
}: {
  tab: TabDraft<BreakState> & { hasTips: boolean }
  status: FeedStatus
}) {
  const { shown, edit, errors } = tab
  // HH:MM and "tomorrow" are derived from the target, so "tomorrow" clears
  // at midnight on its own (issue 07, Decisions). Null while hydrating: the
  // clock starts in the browser, so server HTML holds no time.
  const now = useNow()
  const timer = now === null ? null : timerInputs(shown.timerTarget, now)
  const setTimer = (change: Partial<TimerInputs>, at: number) => {
    const current = timerInputs(shown.timerTarget, at)
    edit({ timerTarget: timerTarget({ ...current, ...change }, at) })
  }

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
        <CheckField
          id="showMessage"
          label="Show message"
          checked={shown.showMessage}
          onChange={(showMessage) => edit({ showMessage })}
        />
        <div className="grid gap-2 sm:max-w-xs">
          <Label htmlFor="messageType">Message</Label>
          <Select
            items={messageTypes}
            value={shown.messageType}
            onValueChange={(value) => value && edit({ messageType: value as MessageType })}
          >
            <SelectTrigger id="messageType" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {messageTypes.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {shown.messageType === 'custom' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="customAbove">Line above</Label>
              <Input
                id="customAbove"
                name="customAbove"
                value={shown.customAbove}
                onChange={(e) => edit({ customAbove: e.target.value })}
              />
              <FieldError message={errors.customAbove} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="customText">Text</Label>
              <Input
                id="customText"
                name="customText"
                value={shown.customText}
                onChange={(e) => edit({ customText: e.target.value })}
              />
              <FieldError message={errors.customText} />
            </div>
          </div>
        )}

        {shown.messageType === 'timer' && (
          <div className="grid gap-2">
            <Label htmlFor="timer">Counts down to (Warsaw time)</Label>
            <div className="flex flex-wrap items-center gap-4">
              <Input
                id="timer"
                name="timer"
                type="time"
                className="w-32"
                value={timer ? `${twoDigits(timer.hh)}:${twoDigits(timer.mm)}` : ''}
                onChange={(e) => {
                  // A cleared field keeps the last time.
                  const [hh, mm] = e.target.value.split(':').map(Number)
                  if (e.target.value) setTimer({ hh, mm }, Date.now())
                }}
              />
              <CheckField
                id="tomorrow"
                label="Tomorrow"
                checked={timer?.tomorrow ?? false}
                onChange={(tomorrow) => setTimer({ tomorrow }, Date.now())}
              />
            </div>
            <FieldError message={errors.timer} />
          </div>
        )}

        <CheckField
          id="showTips"
          label="Show tips"
          checked={shown.showTips}
          onChange={(showTips) => edit({ showTips })}
        />
        {!tab.hasTips && (
          <p className="text-sm text-muted-foreground">
            This room has no tips yet, so the break overlay leaves the tips section out. It comes
            back on its own once the room has some.
          </p>
        )}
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
        <p role="status" className="text-sm text-muted-foreground">
          {tab.message}
        </p>
      </div>
    </form>
  )
}
