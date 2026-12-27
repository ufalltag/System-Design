import type { AssessmentDraft, AssessmentSubmission, ProjectSession } from '@/store/types'
import {
  normalizeBlocker, normalizeProject, normalizeReadiness, normalizeSchedule, stepErrors,
} from './assessment'

type Transition =
  | { status: 'invalid' | 'next'; draft: AssessmentDraft }
  | { status: 'complete'; draft: AssessmentDraft & AssessmentSubmission }

function isComplete(draft: AssessmentDraft): draft is AssessmentDraft & AssessmentSubmission {
  const { project, answers, launchResult } = draft
  if (!project.name || !project.goal || !project.platform || !answers.blocker || !answers.minutes) return false
  if (!answers.ready || typeof answers.ready.publish !== 'boolean') return false
  return answers.ready.publish
    ? !!launchResult?.date && launchResult.users !== undefined && !answers.targetDate
    : !!answers.targetDate && !launchResult
}

export function draftForEditing({ draft, active }: ProjectSession, mode?: 'result'): AssessmentDraft | undefined {
  if (draft || !active) return draft
  const { project, answers, launchResult } = active
  if (mode === 'result') {
    return { step: 4, project, answers: { ...answers, ready: { ...answers.ready, publish: true } }, launchResult }
  }
  return { step: 1, project, answers, launchResult }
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

  const complete = normalizeSchedule(updated)
  if (!isComplete(complete)) return { status: 'invalid', draft: complete }
  return { status: 'complete', draft: complete }
}
