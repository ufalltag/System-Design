import { useEffect, useRef, useState } from 'react'
import { localDate } from '../onboarding/assessment'
import { CommitmentPanel } from '../accountability/CommitmentPanel'
import { ResultDialog } from '../completion/ResultDialog'
import { CalendarDays, Pause, Pencil, Play } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Progress } from '@/components/ui/progress'
import { TodayTask } from './TodayTask'
import { TaskDialog } from './TaskDialog'
import { taskTemplates } from '@/data/task-templates'
import { StageList } from './StageList'
import { generateRoadmap } from '@/domain/roadmap'
import type { ProjectState, ProjectStore } from '@/store/types'
import { blockers, platforms } from '@/features/onboarding/assessment'

interface SummaryProps {
  actions?: Pick<ProjectStore, 'saveLaunchResult' | 'saveCommitment'>
  isDemo?: boolean
  active: ProjectState
  editing: boolean
  onEdit: (mode?: 'deadline') => void
  onPauseChange: (paused: boolean) => void
  onConfirmPurpose: () => void
  onTaskStatus: ProjectStore['setTaskStatus']
}

export function ProjectSummary({ actions, isDemo, active, editing, onEdit, onPauseChange, onConfirmPurpose, onTaskStatus }: SummaryProps) {
  const [resultOpen, setResultOpen] = useState(false)
  const { project, answers, launchResult } = active
  const plan = generateRoadmap(project, answers, active.tasks)
  const { tasks, error, resumable } = plan
  const recommendation = active.paused ? undefined : plan.recommendation
  const [opened, setOpened] = useState<{ id: string; fromToday: boolean }>()
  const selectedId = opened?.id
  const selected = tasks.find(task => task.id === selectedId)
  const template = taskTemplates.find(task => task.id === selectedId)
  const completed = tasks.filter(task => task.status === 'done')
  const finished = tasks.length > 0 && completed.length === tasks.length
  const reviewing = recommendation?.task.stage === 'purpose'
  const pauseButton = (
    <Button variant="outline" onClick={() => onPauseChange(true)}>
      <Pause aria-hidden="true" />Поставить на паузу
    </Button>
  )
  const editButton = (
    <Button variant="outline" onClick={() => onEdit()}>
      <Pencil aria-hidden="true" />
      {editing ? 'Продолжить редактирование' : reviewing ? 'Изменить цель в анкете' : 'Редактировать анкету'}
    </Button>
  )
  const progress = useRef<HTMLDivElement>(null)
  function updateStep(id: string, status: 'pending' | 'done') {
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
      {!launchResult && date && date < localDate() && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg bg-accent p-4">
          <p>Дата прошла. Выбрать новую?</p>
          <Button variant="outline" onClick={() => onEdit('deadline')}>Изменить срок в анкете</Button>
        </div>
      )}
      {actions && resultOpen && <ResultDialog active={active} save={actions.saveLaunchResult} close={() => setResultOpen(false)} />}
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
          {!active.paused && finished && (
            <section className="grid gap-3 rounded-lg border border-border bg-card p-4">
              <h2>План выполнен</h2>
              {launchResult ? <p>Результат запуска сохранён.</p> : (
                <>
                  <p>Запуск пока не подтверждён. Если проект уже доступен, укажи дату и число пользователей.</p>
                  <Button onClick={() => setResultOpen(true)}>Уточнить результат</Button>
                </>
              )}
            </section>
          )}
          {!active.paused && resumable && (
            <section className="grid gap-3 rounded-lg border border-border bg-card p-4">
              <h2>{tasks.some(task => task.status === 'pending')
                ? 'Следующие шаги зависят от отложенных'
                : 'Все оставшиеся шаги отложены'}</h2>
              <p>Можно продолжить с шага «{resumable.title}».</p>
              <Button onClick={() => updateStep(resumable.id, 'pending')}>Вернуть в план</Button>
            </section>
          )}
          {recommendation && (
            <TodayTask key={recommendation.task.id} recommendation={recommendation}>
              {reviewing ? (
                <>
                  <div className="border-t border-border pt-3">
                    <p className="mb-2 font-medium">Эта цель всё ещё важна?</p>
                    <blockquote className="border-l-2 border-primary pl-3 wrap-anywhere">{project.goal}</blockquote>
                  </div>
                  <Button onClick={onConfirmPurpose}>Цель актуальна, продолжить</Button>
                  {editButton}
                  {pauseButton}
                </>
              ) : (
                <>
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
                  <Button variant="outline" onClick={() => setOpened({ id: recommendation.task.id, fromToday: true })}>Инструкция и шаблон</Button>
                  <Button onClick={() => updateStep(recommendation.task.id, 'done')}>Выполнено</Button>
                </>
              )}
            </TodayTask>
          )}
          {(!finished || launchResult || active.paused) && (
            <Button variant="outline" onClick={() => setResultOpen(true)}>
              {launchResult ? 'Обновить результат' : 'Записать результат запуска'}
            </Button>
          )}
          {actions && <CommitmentPanel active={active} save={actions.saveCommitment} />}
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
        {!error && <StageList currentId={recommendation?.task.id} platform={project.platform} tasks={tasks}
          onOpen={id => setOpened({ id, fromToday: false })} />}
      </div>
      {selected && template && (
        <TaskDialog task={{ ...template, ...selected }} paused={active.paused} isDemo={isDemo}
          onClose={() => setOpened(undefined)} onTaskStatus={(id, status) => {
            onTaskStatus(id, status)
            if (opened?.fromToday) progress.current?.focus()
          }} />
      )}
    </section>
  )
}
