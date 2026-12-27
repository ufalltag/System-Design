import { Field } from '@/components/ui/field'
import type { AssessmentDraft } from '@/store/types'
import type { stepErrors } from '../onboarding/assessment'

interface Props {
  draft: AssessmentDraft
  today: string
  errors: ReturnType<typeof stepErrors>
  onSave: (draft: AssessmentDraft) => void
}

export function ResultFields({ draft, today, errors, onSave }: Props) {
  const { answers, launchResult } = draft
  return (
    <>
      <Field
        type="date"
        label="Когда проект вышел?"
        required
        max={today}
        hint="Выбери сегодня или прошедшую дату."
        value={launchResult?.date ?? ''}
        error={errors.date}
        onChange={(e) => onSave({ ...draft, launchResult: { ...launchResult, date: e.target.value } })}
      />
      <Field
        type="number"
        label="Сколько человек попробовали продукт?"
        required
        min={0}
        step={1}
        inputMode="numeric"
        hint={answers.ready?.user ? 'На шаге 2 отмечен первый пользователь.' : 'Если пока никто, укажи 0.'}
        value={launchResult?.users ?? ''}
        error={errors.users}
        onChange={(e) =>
          onSave({
            ...draft,
            launchResult: {
              ...launchResult,
              users: e.target.value === '' ? undefined : e.target.valueAsNumber,
            },
          })
        }
      />
      <Field
        type="url"
        label="Ссылка на проект (необязательно)"
        placeholder="https://example.com"
        value={launchResult?.url ?? ''}
        error={errors.url}
        onChange={(e) => onSave({ ...draft, launchResult: { ...launchResult, url: e.target.value } })}
      />
      <Field
        label="Что помогло запустить проект? (необязательно)"
        value={launchResult?.reflection ?? ''}
        onChange={(e) => onSave({ ...draft, launchResult: { ...launchResult, reflection: e.target.value } })}
      />
    </>
  )
}
