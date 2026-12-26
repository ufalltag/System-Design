import type { AssessmentDraft } from '@/store/types'
import {
  normalizeBlocker, normalizeProject, normalizeReadiness, normalizeSchedule, stepErrors,
} from './assessment'

type Transition = {
  status: 'invalid' | 'next' | 'complete'
  draft: AssessmentDraft
}

const previousStep = { 1: 1, 2: 1, 3: 2, 4: 3 } as const

export function previousDraft(draft: AssessmentDraft): AssessmentDraft {
  return { ...draft, step: previousStep[draft.step] }
}

export function advanceDraft(draft: AssessmentDraft, today: string): Transition {
  // У восстановленного черновика могут быть пропуски на предыдущих шагах.
  for (const step of [1, 2, 3, 4] as const) {
    if (step > draft.step) break
    const candidate = { ...draft, step }
    if (Object.keys(stepErrors(candidate, today)).length) {
      return { status: 'invalid', draft: candidate }
    }
  }

  const project = normalizeProject(draft.project)
  if (draft.step === 1) return { status: 'next', draft: { ...draft, project, step: 2 } }

  const answers = { ...draft.answers, ready: normalizeReadiness(draft.answers.ready) }
  if (draft.step === 2) return { status: 'next', draft: { ...draft, project, answers, step: 3 } }

  const updated = { ...draft, project, answers: normalizeBlocker(answers) }
  if (draft.step === 3) return { status: 'next', draft: { ...updated, step: 4 } }

  return { status: 'complete', draft: normalizeSchedule(updated) }
}
