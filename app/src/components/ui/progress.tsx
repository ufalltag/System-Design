export interface ProgressProps {
  completed: number
  total: number
}

export function Progress({ completed, total }: ProgressProps) {
  if (total <= 0) {
    return <p className="text-sm text-muted-foreground">В плане пока нет шагов</p>
  }

  const count = Math.min(total, Math.max(0, completed))
  const percent = Math.round(count / total * 100)
  const summary = `Выполнено шагов: ${count} из ${total}`

  return (
    <div className="grid gap-2">
      <div aria-hidden="true" className="flex flex-wrap justify-between gap-2 text-sm">
        <span>{summary}</span>
        <span className="font-medium tabular-nums">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Прогресс по плану"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
        aria-valuetext={`${summary}, ${percent}%`}
        className="h-2 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}
