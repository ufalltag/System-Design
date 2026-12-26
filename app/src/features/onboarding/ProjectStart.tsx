import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import type { AssessmentDraft } from '@/store/types'
import {
  blockers, durations, localDate, normalizeProject, platforms, selectPlatform, stages, stepErrors, titles,
} from './assessment'
import { Choices } from './Choices'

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
    onSave({ ...draft, step: next, project: step === 1 ? normalizeProject(project) : project })
  }

  return (
    <form className="grid min-w-0 gap-6" noValidate onSubmit={event => {
      event.preventDefault()
      if (Object.keys(stepErrors(draft, today)).length) {
        setSubmitted(true)
        const form = event.currentTarget
        requestAnimationFrame(() => form.querySelector<HTMLInputElement>('input[aria-invalid="true"]')?.focus())
        return
      }
      if (step === 4) onFinish()
      else goTo(step === 1 ? 2 : step === 2 ? 3 : 4)
    }}>
      <div>
        <div aria-hidden="true" className="mb-5 flex gap-1">
          {[1, 2, 3, 4].map(n => (
            <span key={n} className={`h-1 flex-1 rounded-full ${n <= step ? 'bg-primary' : 'bg-border'}`} />
          ))}
        </div>
        <p className="mb-1 text-sm text-muted-foreground" aria-live="polite">Шаг {step} из 4</p>
        <h1 ref={heading} tabIndex={-1} className="outline-none">{titles[step]}</h1>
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
        <fieldset className="grid min-w-0 gap-2">
          <legend className="mb-3 text-sm text-muted-foreground">
            Отметь всё, что уже работает. Если пока ничего — просто иди дальше.
          </legend>
          {stages.map(([key, label, example]) => (
            <label key={key} className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 hover:border-input has-checked:border-primary has-checked:bg-accent">
              <input type="checkbox" className="mt-1 size-4 shrink-0 accent-primary"
                checked={answers.ready?.[key] ?? false}
                onChange={e => onSave({ ...draft, answers: {
                  ...answers, ready: { ...answers.ready, [key]: e.target.checked },
                } })} />
              <span className="grid gap-1">
                <span className="font-medium">{label}</span>
                <span className="text-sm text-muted-foreground">{example}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {step === 3 && <>
        <Choices label="Выбери главное препятствие" options={blockers}
          value={answers.blocker} error={errors.blocker}
          onChange={blocker => onSave({ ...draft, answers: { ...answers, blocker } })} />
        {answers.blocker === 'other' && (
          <Field label="Что именно мешает? (необязательно)" value={answers.detail ?? ''}
            onChange={e => onSave({ ...draft, answers: { ...answers, detail: e.target.value } })} />
        )}
      </>}

      {step === 4 && <>
        <Choices label="Сколько времени есть в день?" options={durations}
          columns="grid-cols-2 sm:grid-cols-4" value={answers.minutes} error={errors.minutes}
          onChange={minutes => onSave({ ...draft, answers: { ...answers, minutes } })} />
        {published ? <>
          <Field type="date" label="Когда проект вышел?" required max={today}
            value={launchResult?.date ?? ''} error={errors.date}
            onChange={e => onSave({ ...draft, launchResult: { ...launchResult, date: e.target.value } })} />
          <Field type="number" label="Сколько человек попробовали продукт?" required min={0}
            value={launchResult?.users ?? ''} error={errors.users}
            onChange={e => onSave({ ...draft, launchResult: {
              ...launchResult, users: e.target.value === '' ? undefined : e.target.valueAsNumber,
            } })} />
        </> : (
          <Field type="date" label="Когда хочешь запустить проект?" required min={today}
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
