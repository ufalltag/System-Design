import { useId, type ReactNode } from 'react'
import { Clock3 } from 'lucide-react'
import type { Recommendation } from '@/domain/roadmap'

interface TodayTaskProps {
  recommendation: Recommendation
  children: ReactNode
}

export function TodayTask({ recommendation: { task, reason }, children }: TodayTaskProps) {
  const titleId = useId()
  return (
    <article aria-labelledby={titleId} className="grid gap-4 rounded-lg border border-primary/40 bg-card p-4 lg:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-primary-hover">
        <span>Задача на сегодня</span>
        <span className="flex items-center gap-1 rounded-md bg-accent px-2 py-1 tabular-nums">
          <Clock3 size={16} aria-hidden="true" />{task.minutes} мин
        </span>
      </div>
      <h2 id={titleId}>{task.title}</h2>
      <dl className="grid gap-3">
        <div>
          <dt className="mb-1 text-sm font-medium">Ожидаемый результат</dt>
          <dd>{task.outcome}</dd>
        </div>
        <div>
          <dt className="mb-1 text-sm font-medium">Почему этот шаг</dt>
          <dd className="text-sm text-muted-foreground">{reason}</dd>
        </div>
      </dl>
      {children}
    </article>
  )
}
