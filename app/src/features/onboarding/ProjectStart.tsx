import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import type { AssessmentDraft } from '@/store/types'

interface StartProps {
  draft?: AssessmentDraft
  onSave: (draft: AssessmentDraft) => void
}

export function ProjectStart({ draft, onSave }: StartProps) {
  const [name, setName] = useState(draft?.project.name ?? '')
  const [goal, setGoal] = useState(draft?.project.goal ?? '')
  const [error, setError] = useState(false)
  const step = draft?.step ?? 1

  return (
    <form className="grid gap-6" onSubmit={event => {
      event.preventDefault()
      if (!name.trim()) {
        setError(true)
        return
      }
      onSave({
        ...draft, step, answers: draft?.answers ?? {},
        project: { ...draft?.project, name: name.trim(), goal: goal.trim() },
      })
    }}>
      <div>
        <p className="mb-2 text-sm text-muted-foreground">Шаг {step} из 4</p>
        <h1>О проекте</h1>
      </div>
      <Field label="Название проекта" value={name} onChange={event => {
        setName(event.target.value)
        setError(false)
      }} error={error ? 'Введи название проекта' : undefined} />
      <Field label="Зачем ты его начал?" value={goal} onChange={event => setGoal(event.target.value)} />
      <Button type="submit">Сохранить черновик</Button>
    </form>
  )
}
