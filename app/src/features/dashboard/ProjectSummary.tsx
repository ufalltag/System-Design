import { useEffect, useRef } from 'react'
import { CalendarDays, Pause, Pencil, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Progress } from '@/components/ui/progress'
import { StageList } from './StageList'
import { generateRoadmap } from '@/domain/roadmap'
import type { ProjectState, ProjectStore } from '@/store/types'
import { blockers, platforms } from '@/features/onboarding/assessment'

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
  function completeTask(id: string) {
    onTaskStatus(id, 'done')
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
      <dl className="grid gap-4 wrap-anywhere sm:grid-cols-[1fr_auto] sm:gap-8">
        <div>
          <dt className="mb-1 text-sm text-muted-foreground">Цель проекта</dt>
          <dd>{project.goal}</dd>
        </div>
        <div>
          <dt className="mb-1 text-sm text-muted-foreground">{launchResult ? 'Дата запуска' : 'Плановый запуск'}</dt>
          <dd className="flex items-center gap-2 font-medium tabular-nums">
            <CalendarDays aria-hidden="true" size={18} />
            {date ? <time dateTime={date}>{date.split('-').reverse().join('.')}</time> : 'Не указан'}
          </dd>
          {launchResult && <dd className="mt-1 text-sm">Пользователей — {launchResult.users}</dd>}
        </div>
      </dl>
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
      <div className="grid items-start gap-6 md:grid-cols-[2fr_3fr]">
        <div className="grid min-w-0 gap-5">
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
              <Button onClick={() => completeTask(recommendation.task.id)}>Выполнено</Button>
            </article>
          )}
          <dl className="grid gap-3 text-sm wrap-anywhere">
            <div>
              <dt className="text-muted-foreground">Главное препятствие</dt>
              <dd>{answers.blocker === 'other' && answers.detail ? answers.detail : blocker}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Время в день</dt>
              <dd>{answers.minutes} мин</dd>
            </div>
          </dl>
          {!reviewing && (
            <div className="grid gap-2">
              {editButton}
              {!active.paused && pauseButton}
            </div>
          )}
        </div>
        {!error && <StageList platform={project.platform} tasks={tasks} paused={active.paused}
          onUndo={id => onTaskStatus(id, 'pending')} />}
      </div>
    </section>
  )
}
