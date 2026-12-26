import { expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { advanceDraft, draftForEditing } from '@/features/onboarding/navigation'
import { createHomeStore } from '@/store/home'
import type { AssessmentSubmission, ProjectState } from '@/store/types'

const today = '2026-12-26'
const example = createFinanceTrackerDemo(new Date(2026, 11, 26))

function setup(active?: ProjectState) {
  let raw = JSON.stringify({ version: 1, active })
  const storage = () => ({
    getItem: () => raw,
    setItem: vi.fn((_: string, value: string) => { raw = value }),
  })
  const reload = () => createHomeStore(storage)
  return { reload, store: reload() }
}

test('завершение анкеты создаёт проект, очищает черновик и переживает перезагрузку', () => {
  const { store, reload } = setup()
  const draft = { ...example, step: 4 as const }
  store.getState().saveDraft(draft)
  const result = advanceDraft(draft, today)
  if (result.status !== 'complete') throw new Error('Валидная анкета не принята')
  store.getState().submitAssessment(result.draft)
  const { personal } = reload().getState()
  expect(personal).toEqual({ version: 1, active: { ...example, tasks: [], paused: false } })
  expect(draftForEditing(personal)).toMatchObject({ ...example, step: 1 })
})

test('повторное редактирование сохраняет план до подтверждения и не теряет прогресс', () => {
  const active: ProjectState = {
    ...example, tasks: [{ id: 'C1', status: 'deferred' }], paused: true,
    commitment: { date: today, message: 'Покажу демо', sent: true },
  }
  const { store, reload } = setup(active)
  const project = { ...example.project, name: 'Новое название' }
  const draft = { ...example, project, step: 3 as const }
  store.getState().saveDraft(draft)
  const resumed = reload()
  expect(resumed.getState().personal.active).toEqual(active)
  expect(draftForEditing(resumed.getState().personal)).toEqual(draft)
  resumed.getState().submitAssessment({ ...example, project })
  expect(reload().getState().personal).toEqual({ version: 1, active: { ...active, project } })
})

test('при смене платформы не переносятся старая публикация и её результат', () => {
  const published: AssessmentSubmission = {
    project: example.project,
    answers: { minutes: 10, blocker: 'audience', ready: { ...example.answers.ready, publish: true } },
    launchResult: { date: today, users: 0, url: 'https://example.com' },
  }
  const common = { id: 'F1', status: 'done' } as const
  const { store, reload } = setup()
  store.getState().submitAssessment(published)
  const active = reload().getState().personal.active
  expect(active).toMatchObject(published)
  expect(draftForEditing({ active })?.launchResult).toEqual(published.launchResult)
  const editing = setup({ ...published, tasks: [common, { id: 'P-web', status: 'done' }], paused: false })
  editing.store.getState().submitAssessment({ ...example, project: { ...example.project, platform: 'ios' } })
  const updated = editing.reload().getState().personal.active
  expect(updated?.tasks).toEqual([common])
  expect(updated?.launchResult).toBeUndefined()
})

test('при недоступной записи принятая анкета остаётся в памяти с предупреждением', () => {
  const store = createHomeStore(() => ({
    getItem: () => null,
    setItem: () => { throw new Error('Нет места') },
  }))
  store.getState().submitAssessment(example)
  expect(store.getState().storageError).toBe('write')
  expect(store.getState().personal.active?.project).toEqual(example.project)
})
