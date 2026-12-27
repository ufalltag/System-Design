import { useEffect, useRef } from 'react'
import { CheckCircle2, Circle, Pause, Pencil, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Progress } from '@/components/ui/progress'
import { taskTemplates } from '@/data/task-templates'
import { generateRoadmap } from '@/domain/roadmap'
import type { ProjectState, ProjectStore } from '@/store/types'
import { blockers, platforms, readinessStages } from './assessment'

interface SummaryProps {
  isDemo?: boolean
  active: ProjectState
  editing: boolean
  onEdit: () => void
  onPauseChange: (paused: boolean) => void
  onConfirmPurpose: () => void
  onTaskStatus: ProjectStore['setTaskStatus']
}

export function ProjectSummary({ isDemo, active, editing, onEdit, onPauseChange, onConfirmPurpose, onTaskStatus }: SummaryProps) {
  const { project, answers, launchResult } = active
  const { tasks, recommendation, error } = generateRoadmap(project, answers, active.tasks)
  const completed = tasks.filter(task => task.status === 'done')
  const reviewing = !active.paused && recommendation?.task.stage === 'purpose'
  const pauseButton = (
    <Button variant="outline" onClick={() => onPauseChange(true)}>
      <Pause aria-hidden="true" />Поставить на паузу
    </Button>
  )
  const editButton = (
    <Button variant="outline" onClick={onEdit}>
      <Pencil aria-hidden="true" />
      {editing ? 'Продолжить редактирование' : reviewing ? 'Изменить цель в анкете' : 'Редактировать анкету'}
    </Button>
  )
  const progress = useRef<HTMLDivElement>(null)
  function changeStatus(id: string, status: 'pending' | 'done') {
    onTaskStatus(id, status)
    progress.current?.focus()
  }

  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [active.paused, reviewing])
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
      {active.paused && (
        <div className="grid gap-3 rounded-lg bg-accent p-4">
          <h2>Проект на паузе</h2>
          <p>Прогресс и дата запуска остаются прежними. Продолжи, когда будешь готов.</p>
          <Button onClick={() => onPauseChange(false)}>
            <Play aria-hidden="true" />Вернуться к проекту
          </Button>
        </div>
      )}
      {error ? <p role="alert" className="text-destructive">{error}</p> : (
        <div ref={progress} tabIndex={-1} aria-live="polite" className="rounded-md scroll-mt-4">
          <Progress completed={completed.length} total={tasks.length} />
        </div>
      )}
      {reviewing && (
        <article className="grid gap-3 rounded-lg border border-primary/30 bg-card p-4 sm:p-6">
          <p className="text-sm font-medium text-primary-hover">Пересмотр цели · {recommendation.task.minutes} мин</p>
          <h2>Эта цель всё ещё важна?</h2>
          <blockquote className="border-l-2 border-primary pl-3 wrap-anywhere">{project.goal}</blockquote>
          <p className="text-sm text-muted-foreground">
            Вспомни, кому хочешь показать проект и что хочешь узнать. Если сейчас это неактуально,
            можно взять паузу и вернуться позже.
          </p>
          <Button onClick={onConfirmPurpose}>Цель актуальна, продолжить</Button>
          {editButton}
          {pauseButton}
        </article>
      )}
      {!active.paused && !reviewing && recommendation && (
        <article className="grid gap-3 rounded-lg border border-primary/30 bg-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium text-primary-hover">
            <span>Задача на сегодня</span>
            <span className="rounded-md bg-accent px-2 py-1 tabular-nums">{recommendation.task.minutes} мин</span>
          </div>
          <h2>{recommendation.task.title}</h2>
          <p>{recommendation.task.outcome}</p>
          <p className="text-sm text-muted-foreground">{recommendation.reason}</p>
          <div className="border-t border-border pt-3">
            <p className="mb-1 text-sm font-medium text-primary-hover">Первое действие</p>
            <p>{recommendation.task.steps[0]}</p>
          </div>
          {isDemo && recommendation.task.id === 'C1' && (
            <>
              <Field label="Что умеет твой проект?" defaultValue={project.description} />
              <Field label="Что попросишь попробовать?" defaultValue="Добавь покупку и расскажи, легко ли найти итог за неделю." />
            </>
          )}
          <Button onClick={() => changeStatus(recommendation.task.id, 'done')}>Выполнено</Button>
        </article>
      )}
      {!active.paused && completed.length > 0 && (
        <details className="rounded-lg border border-border bg-card px-4">
          <summary className="cursor-pointer py-3 font-medium">Выполненные шаги ({completed.length})</summary>
          <ul>
            {completed.map(({ id }) => {
              const title = taskTemplates.find(task => task.id === id)?.title
              return (
                <li key={id} className="flex items-center justify-between gap-3 border-t border-border py-2 text-sm">
                  <span>{title}</span>
                  <Button variant="outline" aria-label={`Отменить выполнение — ${title}`}
                    onClick={() => changeStatus(id, 'pending')}>Отменить</Button>
                </li>
              )
            })}
          </ul>
        </details>
      )}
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
      {!reviewing && (
        <div className="grid gap-2 sm:grid-cols-2">
          {editButton}
          {!active.paused && pauseButton}
        </div>
      )}
    </section>
  )
}
