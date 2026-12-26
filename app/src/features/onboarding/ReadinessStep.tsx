import { useId } from 'react'
import type { Assessment, Platform } from '@/domain/types'
import { readinessStages } from './assessment'

interface ReadinessStepProps {
  platform?: Platform
  ready: Assessment['ready']
  onChange: (ready: Assessment['ready']) => void
}

export function ReadinessStep({ platform, ready, onChange }: ReadinessStepProps) {
  const id = useId()
  const stages = readinessStages(platform)
  const count = stages.filter(([key]) => ready[key]).length

  return (
    <fieldset className="grid min-w-0 gap-2">
      <legend className="sr-only">Готовность проекта</legend>
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
        <p>Можно не выбирать ни одного этапа.</p>
        <span role="status" className="font-medium tabular-nums">
          Отмечено {count} из {stages.length}
        </span>
      </div>
      {stages.map(([key, label, example]) => (
        <label key={key} className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 hover:border-input has-checked:border-primary has-checked:bg-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
          <input
            type="checkbox"
            name={key}
            className="mt-1 size-4 shrink-0 accent-primary"
            checked={ready[key]}
            aria-labelledby={`${id}-${key}`}
            aria-describedby={`${id}-${key}-example`}
            onChange={event => onChange({ ...ready, [key]: event.target.checked })}
          />
          <span className="grid gap-1">
            <span id={`${id}-${key}`} className="font-medium">{label}</span>
            <span id={`${id}-${key}-example`} className="text-sm text-muted-foreground">{example}</span>
          </span>
        </label>
      ))}
    </fieldset>
  )
}
