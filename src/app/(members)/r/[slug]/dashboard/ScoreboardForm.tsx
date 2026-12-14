'use client'

import { Save } from 'lucide-react'
import { useState, useTransition } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { ScoreboardInput } from '@/live-state/scoreboard'

import { saveScoreboardAction } from './actions'

export function ScoreboardForm({ slug, initial }: { slug: string; initial: ScoreboardInput }) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState('')
  const [pending, startTransition] = useTransition()

  const text = (field: 'p1Name' | 'p2Name') => ({
    id: field,
    name: field,
    value: values[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setValues({ ...values, [field]: e.target.value }),
  })
  const score = (field: 'p1Score' | 'p2Score') => ({
    id: field,
    name: field,
    type: 'number',
    min: 0,
    value: values[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setValues({ ...values, [field]: e.target.valueAsNumber }),
  })

  const save = () =>
    startTransition(async () => {
      const result = await saveScoreboardAction(slug, values)
      setErrors(result.ok ? {} : (result.details ?? {}))
      setStatus(result.ok ? 'Saved' : `Not saved: ${result.error}`)
    })

  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {(['p1', 'p2'] as const).map((p) => (
          <fieldset key={p} className="grid gap-3 rounded-lg border p-3">
            <legend className="px-1 text-sm font-semibold">{p.toUpperCase()}</legend>
            <div className="grid gap-2">
              <Label htmlFor={`${p}Name`}>Name</Label>
              <Input {...text(`${p}Name`)} />
              {errors[`${p}Name`] && (
                <p className="text-sm text-destructive">{errors[`${p}Name`]}</p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor={`${p}Score`}>Score</Label>
              <Input {...score(`${p}Score`)} />
              {errors[`${p}Score`] && (
                <p className="text-sm text-destructive">{errors[`${p}Score`]}</p>
              )}
            </div>
          </fieldset>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          <Save /> Save
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {status}
        </p>
      </div>
    </form>
  )
}
