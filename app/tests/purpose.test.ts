import { expect, test } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { generateRoadmap } from '@/domain/roadmap'
import { createHomeStore } from '@/store/home'
import type { AssessmentSubmission, ProjectState } from '@/store/types'

const demo = createFinanceTrackerDemo(new Date(2026, 11, 27))
const submission = {
  project: demo.project,
  answers: { minutes: 10, blocker: 'purpose', ready: { ...demo.answers.ready, publish: true } },
  launchResult: { date: '2026-12-27', users: 0 },
} satisfies AssessmentSubmission
const active: ProjectState = {
  ...submission, paused: false, tasks: [{ id: 'C1', status: 'deferred' }],
  commitment: { date: '2026-12-30', message: 'Покажу трекер', sent: true },
}

function setup() {
  let raw = JSON.stringify({ version: 1, active })
  return () => createHomeStore(() => ({
    getItem: () => raw,
    setItem: (_, value) => { raw = value },
  })).getState()
}

test('пауза переживает перезагрузку и сохраняет проект, черновик и нерешённую цель', () => {
  const reload = setup()
  const draft = { ...submission, step: 2 as const }
  reload().saveDraft(draft)
  reload().setPaused(true)
  reload().confirmPurpose()
  expect(reload().personal).toEqual({ version: 1, active: { ...active, paused: true }, draft })
  reload().setPaused(false)
  expect(reload().personal).toEqual({ version: 1, active, draft })
  expect(generateRoadmap(active.project, active.answers, active.tasks).nextId).toBe('G')
})

test('подтверждение цели открывает следующий шаг, новая цель требует нового решения', () => {
  const reload = setup()
  reload().confirmPurpose()
  reload().confirmPurpose()
  const updated = reload().personal.active!
  expect(updated.tasks).toEqual([...active.tasks, { id: 'G', status: 'done' }])
  expect(generateRoadmap(updated.project, updated.answers, updated.tasks).nextId).toBe('U1')
  reload().submitAssessment(submission)
  expect(reload().personal.active).toEqual(updated)
  reload().submitAssessment({ ...submission, project: { ...active.project, goal: 'Проверить спрос' } })
  expect(reload().personal.active?.tasks).toEqual(active.tasks)
})

test('повторная потеря интереса возвращает вопрос о цели', () => {
  const reload = setup()
  reload().confirmPurpose()
  reload().submitAssessment({ ...submission, answers: { ...submission.answers, blocker: 'time' } })
  reload().confirmPurpose()
  expect(reload().personal.active?.tasks).toEqual(active.tasks)
  reload().submitAssessment(submission)
  expect(reload().personal.active).toEqual(active)
})
