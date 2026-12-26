import { useEffect, useRef } from 'react'
import { CheckCircle2, Circle, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import type { ProjectState } from '@/store/types'
import { blockers, platforms, readinessStages } from './assessment'

interface SummaryProps {
  active: ProjectState
  editing: boolean
  onEdit: () => void
}

export function ProjectSummary({ active, editing, onEdit }: SummaryProps) {
  const { project, answers, launchResult, tasks } = active
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  const platform = platforms.find(([key]) => key === project.platform)?.[1]
  const blocker = blockers.find(([key]) => key === answers.blocker)?.[1]
  const date = launchResult?.date ?? answers.targetDate

  return (
    <section className="grid min-w-0 gap-6">
      <div>
        <p className="mb-1 text-sm font-medium text-primary-hover">Мой проект · {platform}</p>
        <h1 ref={heading} tabIndex={-1} className="outline-none">{project.name}</h1>
        {project.description && <p className="mt-2 text-muted-foreground">{project.description}</p>}
      </div>
      {active.paused && <p>Проект на паузе</p>}
      <dl className="grid gap-4 rounded-lg border border-border bg-card p-4 wrap-anywhere">
        <div>
          <dt className="text-sm text-muted-foreground">Цель проекта</dt>
          <dd>{project.goal}</dd>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <dt className="text-sm text-muted-foreground">{launchResult ? 'Дата запуска' : 'Плановый запуск'}</dt>
            <dd>{date ? <time dateTime={date}>{date.split('-').reverse().join('.')}</time> : 'Не указан'}</dd>
          </div>
          <div>
            <dt className="text-sm text-muted-foreground">Время в день</dt>
            <dd>{answers.minutes} мин</dd>
          </div>
        </div>
        <div>
          <dt className="text-sm text-muted-foreground">Главное препятствие</dt>
          <dd>{answers.blocker === 'other' && answers.detail ? answers.detail : blocker}</dd>
        </div>
        {launchResult && <div>
          <dt className="text-sm text-muted-foreground">Пользователи</dt>
          <dd>{launchResult.users}</dd>
        </div>}
      </dl>
      {tasks.length > 0 && (
        <Progress completed={tasks.filter(task => task.status === 'done').length} total={tasks.length} />
      )}
      <div>
        <h2>Готовность по анкете</h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {readinessStages(project.platform).map(([key, label]) => (
            <li key={key} className="flex items-center gap-2 text-sm">
              {answers.ready[key]
                ? <CheckCircle2 className="size-4 text-success" aria-hidden="true" />
                : <Circle className="size-4 text-input" aria-hidden="true" />}
              <span className="sr-only">{answers.ready[key] ? 'Готово' : 'Не отмечено'} — </span>
              {label}
            </li>
          ))}
        </ul>
      </div>
      <Button onClick={onEdit}>
        <Pencil aria-hidden="true" />
        {editing ? 'Продолжить редактирование' : 'Редактировать анкету'}
      </Button>
    </section>
  )
}
