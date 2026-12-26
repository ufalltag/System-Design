import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import type { AssessmentDraft } from '@/store/types'
import {
  blockers, durations, localDate, normalizeBlocker, normalizeProject, normalizeReadiness, normalizeSchedule,
  platforms, selectPlatform, stepErrors, titles,
} from './assessment'
import { Choices } from './Choices'
import { ReadinessStep } from './ReadinessStep'

interface StartProps {
  draft?: AssessmentDraft
  onSave: (draft: AssessmentDraft) => void
  onFinish: () => void
}

export function ProjectStart({
  draft = { step: 1, project: {}, answers: {} }, onSave, onFinish,
}: StartProps) {
  const { step, project, answers, launchResult } = draft
  const heading = useRef<HTMLHeadingElement>(null)
  const [submitted, setSubmitted] = useState(false)
  const today = localDate()
  const errors = submitted ? stepErrors(draft, today) : {}
  const published = answers.ready?.publish

  useEffect(() => {
    heading.current?.focus()
  }, [step])

  function goTo(next: AssessmentDraft['step']) {
    setSubmitted(false)
    let nextAnswers = answers
    if (step === 2) nextAnswers = { ...answers, ready: normalizeReadiness(answers.ready) }
    if (step === 3 && next === 4) nextAnswers = normalizeBlocker(answers)
    onSave({
      ...draft,
      step: next,
      project: step === 1 ? normalizeProject(project) : project,
      answers: nextAnswers,
    })
  }

  return (
    <form className="grid min-w-0 gap-6" noValidate onSubmit={event => {
      event.preventDefault()
      if (Object.keys(stepErrors(draft, localDate())).length) {
        setSubmitted(true)
        const form = event.currentTarget
        requestAnimationFrame(() => form.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus())
        return
      }
      if (step === 4) {
        onSave(normalizeSchedule(draft))
        onFinish()
      } else {
        goTo(step === 1 ? 2 : step === 2 ? 3 : 4)
      }
    }}>
      <div>
        <div aria-hidden="true" className="mb-5 flex gap-1">
          {[1, 2, 3, 4].map(n => (
            <span key={n} className={`h-1 flex-1 rounded-full ${n <= step ? 'bg-primary' : 'bg-border'}`} />
          ))}
        </div>
        <p className="mb-1 text-sm text-muted-foreground" aria-live="polite">Шаг {step} из 4</p>
        <h1 ref={heading} tabIndex={-1} className="outline-none">
          {step === 4 && published ? 'Результат запуска' : titles[step]}
        </h1>
      </div>

      {step === 1 && <>
        <Field label="Название проекта" placeholder="Например, Finance Tracker"
          required value={project.name ?? ''} error={errors.name}
          onChange={e => onSave({ ...draft, project: { ...project, name: e.target.value } })} />
        <Field label="Описание (необязательно)" placeholder="Трекер повседневных расходов"
          value={project.description ?? ''}
          onChange={e => onSave({ ...draft, project: { ...project, description: e.target.value } })} />
        <Field label="Цель проекта" placeholder="Понять, куда уходят деньги за неделю"
          required value={project.goal ?? ''} error={errors.goal}
          onChange={e => onSave({ ...draft, project: { ...project, goal: e.target.value } })} />
        <div className="grid gap-2">
          <Choices label="Платформа" options={platforms} columns="grid-cols-3" showRadio
            value={project.platform} error={errors.platform}
            onChange={platform => onSave(selectPlatform(draft, platform))} />
          {project.platform && (answers.ready?.publish || launchResult) && (
            <p className="text-sm text-muted-foreground">
              При смене платформы данные о публикации в черновике сбросятся. Укажи их заново на следующих шагах.
            </p>
          )}
        </div>
      </>}

      {step === 2 && (
        <ReadinessStep
          platform={project.platform}
          ready={normalizeReadiness(answers.ready)}
          onChange={ready => onSave({ ...draft, answers: { ...answers, ready } })}
        />
      )}

      {step === 3 && <>
        <Choices label="Выбери одно главное препятствие" options={blockers}
          value={answers.blocker} error={errors.blocker}
          onChange={blocker => onSave({ ...draft, answers: { ...answers, blocker } })} />
        {answers.blocker === 'other' && (
          <Field label="Что именно мешает? (необязательно)"
            placeholder="Например, жду доступ к магазину"
            value={answers.detail ?? ''}
            onChange={e => onSave({ ...draft, answers: { ...answers, detail: e.target.value } })} />
        )}
        {answers.blocker === 'purpose' && (
          <div role="status" className="grid gap-2 rounded-lg bg-accent p-4 text-sm">
            {project.goal?.trim() && <p>Твоя цель — {project.goal.trim()}</p>}
            <p>Эта цель всё ещё важна? Если она изменилась, вернись к первому шагу и уточни её.</p>
          </div>
        )}
      </>}

      {step === 4 && <>
        <Choices label="Сколько минут в день можешь уделить проекту?" options={durations}
          columns="grid-cols-2 sm:grid-cols-4" value={answers.minutes} error={errors.minutes}
          onChange={minutes => onSave({ ...draft, answers: { ...answers, minutes } })} />
        {published ? <>
          <Field type="date" label="Когда проект вышел?" required max={today}
            hint="Выбери сегодня или прошедшую дату."
            value={launchResult?.date ?? ''} error={errors.date}
            onChange={e => onSave({ ...draft, launchResult: { ...launchResult, date: e.target.value } })} />
          <Field type="number" label="Сколько человек попробовали продукт?" required min={0} step={1} inputMode="numeric"
            hint={answers.ready?.user ? 'На шаге 2 отмечен первый пользователь.' : 'Если пока никто, укажи 0.'}
            value={launchResult?.users ?? ''} error={errors.users}
            onChange={e => onSave({ ...draft, launchResult: {
              ...launchResult, users: e.target.value === '' ? undefined : e.target.valueAsNumber,
            } })} />
          <Field type="url" label="Ссылка на проект (необязательно)" placeholder="https://example.com"
            value={launchResult?.url ?? ''} error={errors.url}
            onChange={e => onSave({ ...draft, launchResult: { ...launchResult, url: e.target.value } })} />
          <Field label="Что помогло запустить проект? (необязательно)"
            value={launchResult?.reflection ?? ''}
            onChange={e => onSave({ ...draft, launchResult: { ...launchResult, reflection: e.target.value } })} />
        </> : (
          <Field type="date" label="Когда хочешь запустить проект?" required min={today}
            hint="Можно выбрать сегодня или любую будущую дату."
            value={answers.targetDate ?? ''} error={errors.date}
            onChange={e => onSave({ ...draft, answers: { ...answers, targetDate: e.target.value } })} />
        )}
      </>}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
        {step > 1 && <Button variant="outline" onClick={() => goTo(step === 4 ? 3 : step === 3 ? 2 : 1)}>
          <ArrowLeft aria-hidden="true" />Назад
        </Button>}
        <Button type="submit" className="sm:ml-auto">
          {step === 4 ? 'Сохранить анкету' : <>Дальше<ArrowRight aria-hidden="true" /></>}
        </Button>
      </div>
    </form>
  )
}
