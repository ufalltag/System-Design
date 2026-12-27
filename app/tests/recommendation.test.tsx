import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { generateRoadmap } from '@/domain/roadmap'
import type { Assessment, Blocker, Task } from '@/domain/types'
import { ProjectSummary } from '@/features/onboarding/ProjectSummary'
import type { ProjectState } from '@/store/types'

const { project, answers } = createFinanceTrackerDemo(new Date(2026, 11, 27))
const ready = { ...answers.ready, core: false, test: false, design: false }
const started: Task[] = [{ id: 'F1', status: 'done' }]

const cases: [Blocker, Assessment['minutes'], string][] = [
  ['technical', 15, 'F2'], ['technical', 10, 'C1'], ['boring', 15, 'C1'],
  ['audience', 10, 'U1'], ['order', 15, 'F2'], ['time', 10, 'C1'], ['other', 60, 'F2'],
]

test.each(cases)('%s, %i мин — доступный шаг %s', (blocker, minutes, expected) => {
  const plan = generateRoadmap(project, { ready, blocker, minutes }, started)
  expect(plan.nextId).toBe(expected)
})

test('после публикации приглашение важнее оформления', () => {
  const published = { ...answers, ready: { ...answers.ready, publish: true } }
  expect(generateRoadmap(project, published, [{ id: 'U1', status: 'done' }]).nextId).toBe('U2')
})

test('если оба шага длиннее вечера, выбирается самый короткий', () => {
  const prepared = { ...answers, ready: { ...answers.ready, copy: true, user: true } }
  const plan = generateRoadmap(project, prepared, [{ id: 'F2', status: 'pending' }])
  expect(plan.tasks.filter(task => task.status === 'pending').map(task => task.id)).toEqual(['F2', 'P-web'])
  expect(plan.recommendation?.task).toMatchObject({ id: 'F2', minutes: 15 })
})

function summary(changes: Partial<ProjectState>) {
  const active = { project, answers, tasks: [], paused: false, ...changes }
  return renderToStaticMarkup(<ProjectSummary active={active} editing={false} onEdit={vi.fn()}
    onPauseChange={vi.fn()} onConfirmPurpose={vi.fn()} onTaskStatus={vi.fn()} />)
}

test('на публикацию нужно 30 минут даже при бюджете 10 минут', () => {
  const prepared = { ...answers, ready: { ...answers.ready, copy: true, user: true } }
  const html = summary({ answers: prepared })
  expect(html).toContain('Разместить веб-приложение')
  expect(html).toContain('30 мин')
  expect(html).toContain('Сегодня есть 10 мин')
  expect(html).toContain('Собери версию для публикации.')
  expect(summary({ answers: { ...prepared, minutes: 30 } })).not.toContain('Сегодня есть')
})

test('показан один шаг, на паузе и при заблокированных задачах рекомендации нет', () => {
  const html = summary({})
  expect(html).toContain('Описать продукт в двух предложениях')
  expect(html).toContain('6 из 12')
  expect(summary({ paused: true })).not.toContain('Задача на сегодня')
  const tasks: Task[] = [{ id: 'C1', status: 'deferred' }, { id: 'U1', status: 'deferred' }]
  expect(summary({ tasks })).not.toContain('Задача на сегодня')
})
