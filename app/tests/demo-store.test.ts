import { expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { generateRoadmap } from '@/domain/roadmap'
import { createHomeStore } from '@/store/home'

const seed = createFinanceTrackerDemo(new Date(2026, 11, 27))
const personal = { ...seed, project: { ...seed.project, name: 'Личный проект' } }

function setup() {
  const values = new Map<string, string>()
  const storage = {
    getItem: vi.fn((key: string) => values.get(key) ?? null),
    setItem: vi.fn((key: string, value: string) => { values.set(key, value) }),
  }
  const reload = () => createHomeStore(() => storage)
  const store = reload()
  return { values, storage, reload, state: store.getState }
}

test('демо не записывает данные и каждый вход создаёт новый план Finance Tracker', () => {
  const { storage, reload, state } = setup()
  function plan() {
    const active = state().demo!.active!
    return generateRoadmap(active.project, active.answers, active.tasks)
  }
  state().enterDemo()
  expect(plan()).toMatchObject({ percent: 50, nextId: 'C1' })
  state().setTaskStatus('C1', 'done')
  expect(plan()).toMatchObject({ percent: 58, nextId: 'C2' })
  state().setPaused(true)
  expect(state().demo?.active?.paused).toBe(true)
  expect(storage.setItem).not.toHaveBeenCalled()
  expect(reload().getState()).toMatchObject({ personal: { version: 1 }, demo: null })
  state().exitDemo()
  expect(state().demo).toBeNull()
  state().enterDemo()
  expect(plan()).toMatchObject({ percent: 50, nextId: 'C1' })
  expect(state().demo?.active?.paused).toBe(false)
})

test('изменения демо не затрагивают личный план, его черновик и содержимое shipit:v1', () => {
  const { values, storage, reload, state } = setup()
  state().submitAssessment(personal)
  state().setTaskStatus('U1', 'deferred')
  state().saveDraft({ ...personal, step: 3 })
  const before = structuredClone(state().personal)
  expect([...values.keys()]).toEqual(['shipit:v1'])
  const raw = values.get('shipit:v1')
  storage.setItem.mockClear()
  state().enterDemo()
  expect(state().demo?.draft).toBeUndefined()
  state().saveDraft({ ...seed, step: 2 })
  expect(state().demo?.draft?.step).toBe(2)
  state().submitAssessment({ ...seed, project: { ...seed.project, name: 'Изменённое демо' } })
  expect(state().demo?.draft).toBeUndefined()
  expect(state().demo?.active?.project.name).toBe('Изменённое демо')
  state().setTaskStatus('C1', 'done')
  state().setPaused(true)
  state().exitDemo()
  expect(state().personal).toEqual(before)
  expect(storage.setItem).not.toHaveBeenCalled()
  expect(values.get('shipit:v1')).toBe(raw)
  state().setTaskStatus('C1', 'done')
  expect(reload().getState().personal.active?.tasks).toContainEqual({ id: 'C1', status: 'done' })
})

test('демо работает без доступа к хранилищу и сохраняет предупреждение личной сессии', () => {
  const unavailable = vi.fn(() => { throw new Error('Нет доступа') })
  const { getState } = createHomeStore(unavailable)
  getState().enterDemo()
  getState().setTaskStatus('C1', 'done')
  expect(getState().demo?.active?.tasks).toEqual([{ id: 'C1', status: 'done' }])
  getState().exitDemo()
  expect(getState().storageError).toBe('read')
  expect(unavailable).toHaveBeenCalledTimes(1)
})
