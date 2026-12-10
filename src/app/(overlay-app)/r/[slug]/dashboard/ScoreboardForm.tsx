'use client'

import { useState, useTransition } from 'react'

import type { ScoreboardInput } from '@/live-state/scoreboard'

import { saveScoreboardAction } from './actions'

export function ScoreboardForm({ slug, initial }: { slug: string; initial: ScoreboardInput }) {
  const [values, setValues] = useState(initial)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [status, setStatus] = useState('')
  const [pending, startTransition] = useTransition()

  const text = (field: 'p1Name' | 'p2Name') => ({
    name: field,
    value: values[field],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setValues({ ...values, [field]: e.target.value }),
  })
  const score = (field: 'p1Score' | 'p2Score') => ({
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
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      {(['p1', 'p2'] as const).map((p) => (
        <fieldset key={p}>
          <legend>{p.toUpperCase()}</legend>
          <label>
            Name
            <input {...text(`${p}Name`)} />
            {errors[`${p}Name`] && <span className="error">{errors[`${p}Name`]}</span>}
          </label>
          <label>
            Score
            <input {...score(`${p}Score`)} />
            {errors[`${p}Score`] && <span className="error">{errors[`${p}Score`]}</span>}
          </label>
        </fieldset>
      ))}
      <button type="submit" disabled={pending}>
        Save
      </button>
      <p role="status">{status}</p>
    </form>
  )
}
