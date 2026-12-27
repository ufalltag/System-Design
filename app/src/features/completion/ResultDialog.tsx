import { useState } from 'react'
import { Modal } from '@/components/ui/modal'
import { Button } from '@/components/ui/button'
import type { AssessmentDraft, ProjectState, ProjectStore } from '@/store/types'
import { localDate, stepErrors, normalizeSchedule } from '../onboarding/assessment'
import { ResultFields } from './ResultFields'

export function ResultDialog({
  active,
  save,
  close,
}: {
  active: ProjectState
  save: ProjectStore['saveLaunchResult']
  close: () => void
}) {
  const [draft, setDraft] = useState<AssessmentDraft>({
    step: 4,
    project: active.project,
    answers: { ...active.answers, ready: { ...active.answers.ready, publish: true, user: false } },
    launchResult: active.launchResult,
  })
  const [checked, setChecked] = useState(false)
  const today = localDate()
  const errors = stepErrors(draft, today)
  return (
    <Modal title="Результат запуска" close={close}>
      <form
        noValidate
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          setChecked(true)
          if (Object.keys(errors).length) {
            event.currentTarget
              .querySelector<HTMLInputElement>(
                `[type="${errors.date ? 'date' : errors.users ? 'number' : 'url'}"]`,
              )
              ?.focus()
            return
          }
          const result = normalizeSchedule(draft).launchResult
          if (result?.date && result.users !== undefined) {
            save({ ...result, date: result.date, users: result.users })
            close()
          }
        }}
      >
        <ResultFields draft={draft} today={today} errors={checked ? errors : {}} onSave={setDraft} />
        <Button type="submit">Сохранить результат</Button>
        <Button variant="outline" onClick={close}>
          Отмена
        </Button>
      </form>
    </Modal>
  )
}
