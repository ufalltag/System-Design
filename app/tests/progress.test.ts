import { expect, test } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { generateRoadmap } from '@/domain/roadmap'
import { createHomeStore } from '@/store/home'
import type { AssessmentSubmission } from '@/store/types'

const demo = createFinanceTrackerDemo(new Date(2026, 11, 27))
const example = {
  project: demo.project,
  answers: { ...demo.answers, ready: { ...demo.answers.ready, publish: false }, targetDate: '2027-01-03' },
} satisfies AssessmentSubmission

function setup() {
  let raw: string | null = null
  const reload = () => createHomeStore(() => ({
    getItem: () => raw,
    setItem: (_, value) => { raw = value },
  })).getState()
  reload().submitAssessment(example)
  function plan() {
    const active = reload().personal.active!
    expect(active).not.toHaveProperty('percent')
    expect(active).not.toHaveProperty('nextId')
    return generateRoadmap(active.project, active.answers, active.tasks)
  }
  return { reload, plan }
}

test('выполнение, отмена и откладывание пересчитывают план после перезагрузки', () => {
  const { reload, plan } = setup()
  expect(plan()).toMatchObject({ percent: 50, nextId: 'C1' })
  reload().setTaskStatus('C1', 'done')
  expect(plan()).toMatchObject({ percent: 58, nextId: 'C2' })
  reload().setTaskStatus('C1', 'pending')
  expect(plan()).toMatchObject({ percent: 50, nextId: 'C1' })
  reload().setTaskStatus('C1', 'deferred')
  expect(plan()).toMatchObject({ percent: 50, nextId: 'U1' })
  reload().setTaskStatus('C1', 'pending')
  expect(plan()).toMatchObject({ percent: 50, nextId: 'C1' })
})

test('изменение готовности в обе стороны заменяет статусы только затронутых этапов', () => {
  const { reload, plan } = setup()
  reload().setTaskStatus('D2', 'pending')
  reload().setTaskStatus('C1', 'deferred')
  reload().setTaskStatus('U1', 'done')
  reload().setTaskStatus('T1', 'done')
  const ready = { ...example.answers.ready, copy: true, test: false }
  reload().submitAssessment({ ...example, answers: { ...example.answers, ready } })
  expect(plan().tasks.filter(task => task.status === 'done').map(task => task.id))
    .toEqual(['F1', 'F2', 'D1', 'C1', 'C2', 'U1'])
  reload().setTaskStatus('C2', 'deferred')
  reload().submitAssessment(example)
  expect(plan().tasks.filter(task => task.status === 'done').map(task => task.id))
    .toEqual(['F1', 'F2', 'T1', 'T2', 'D1', 'U1'])
  expect(plan().nextId).toBe('D2')
})

test('смена платформы сохраняет общие шаги, а выполнение плана не создаёт запуск', () => {
  const { reload, plan } = setup()
  for (const task of plan().tasks) reload().setTaskStatus(task.id, 'done')
  expect(plan().percent).toBe(100)
  expect(reload().personal.active?.launchResult).toBeUndefined()
  reload().setTaskStatus('U3', 'deferred')
  reload().submitAssessment({ ...example, project: { ...example.project, platform: 'bot' } })
  expect(plan()).toMatchObject({ percent: 83, nextId: 'P-bot' })
  expect(plan().tasks).toContainEqual({ id: 'U3', status: 'deferred' })
  expect(reload().personal.active?.tasks.some(t => t.id === 'P-web')).toBe(false)
})

test('на паузе и для чужого ID состояние не меняется', () => {
  const { reload } = setup()
  reload().setTaskStatus('P-ios', 'done')
  reload().setPaused(true)
  reload().setTaskStatus('C1', 'done')
  expect(reload().personal.active?.tasks).toEqual([])
})
