import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { generateRoadmap } from '@/domain/roadmap'
import { CommitmentPanel } from '@/features/accountability/CommitmentPanel'
import { createHomeStore } from '@/store/home'
import { checkHomeData } from '@/lib/storage'

const today = new Date(2026, 11, 27, 12)
const seed = createFinanceTrackerDemo(today)
const commitment = { date: '2026-12-27', message: 'Покажу трекер', sent: true }
const result = { date: '2026-12-26', users: 0, url: 'https://example.com', reflection: 'Договорились о показе' }
afterEach(() => { vi.useRealTimers() })

function setup() {
  vi.useFakeTimers().setSystemTime(today)
  const data = new Map([['other', 'keep']])
  const storage = () => ({
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  })
  const load = () => createHomeStore(storage).getState
  const state = load()
  state().submitAssessment(seed)
  function plan() {
    const { project, answers, tasks } = state().personal.active!
    return generateRoadmap(project, answers, tasks)
  }
  return { data, load, state, plan }
}

test('обещание просрочено только со следующего местного дня', () => {
  const { state, load } = setup()
  state().saveCommitment(commitment)
  const html = () => renderToStaticMarkup(<CommitmentPanel active={load()().personal.active!} save={vi.fn()} />)
  expect(html()).not.toContain('Дата прошла')
  vi.setSystemTime(new Date(2026, 11, 28))
  expect(html()).toContain('Дата прошла')
  state().saveCommitment({ ...commitment, result: 'met' })
  expect(html()).not.toContain('Дата прошла')
})

test('факт использования обновляет план, сохраняет остальные шаги и восстанавливается', () => {
  const { state, plan, load } = setup()
  for (const id of ['C1', 'C2', 'P-web', 'U1', 'U2', 'U3']) state().setTaskStatus(id, 'done')
  expect(plan().percent).toBe(100)
  expect(state().personal.active?.launchResult).toBeUndefined()
  state().saveLaunchResult(result)
  expect(plan().nextId).toBe('U3')
  state().saveLaunchResult({ ...result, users: 1 })
  expect(plan().percent).toBe(100)
  expect(load()().personal).toEqual(state().personal)
  state().saveLaunchResult(result)
  expect(plan()).toMatchObject({ percent: 75, nextId: 'U1' })
  state().setTaskStatus('U1', 'done')
  expect(plan()).toMatchObject({ percent: 83, nextId: 'U2' })
})

test('демо не меняет личные данные, сброс удаляет только свой ключ', () => {
  const { state, data, load } = setup()
  const original = state().personal
  state().enterDemo()
  state().saveCommitment(commitment)
  state().saveLaunchResult(result)
  state().resetProject()
  expect(state().demo?.active).toMatchObject({ commitment, launchResult: result })
  expect(load()().personal).toEqual(original)
  state().exitDemo()
  state().resetProject()
  expect([...data]).toEqual([['other', 'keep']])
  expect(state().importProject(original)).toBe(true)
  expect(load()().personal).toEqual(original)
})

test.each([
  { commitment: { ...commitment, date: '2026-02-30' } },
  { commitment: { ...commitment, sent: 1 } },
  { tasks: [{ id: 'P-ios', status: 'done' }] },
  { tasks: Array(2).fill({ id: 'U1', status: 'done' }) },
  { launchResult: result },
])('повреждённая запись %o остаётся нетронутой до сброса', patch => {
  const { data, load } = setup()
  const invalid = { version: 1, active: { ...seed, tasks: [], paused: false, ...patch } }
  expect(() => checkHomeData(invalid)).toThrow()
  const raw = JSON.stringify(invalid)
  data.set('shipit:v1', raw)
  const state = load()
  expect(state().storageError).toBe('read')
  state().submitAssessment(seed)
  expect(data.get('shipit:v1')).toBe(raw)
  state().resetProject()
  expect(state().storageError).toBeNull()
})
