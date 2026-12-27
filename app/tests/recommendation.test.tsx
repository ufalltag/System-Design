import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { generateRoadmap } from '@/domain/roadmap'
import type { Assessment, Blocker, Task } from '@/domain/types'
import { ProjectSummary } from '@/features/dashboard/ProjectSummary'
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

test.each([
  ['C1', []],
  ['C2', [{ id: 'C1', status: 'done' }]],
  ['U1', [{ id: 'C1', status: 'deferred' }]],
] as const)('рекомендация %s выделена ровно один раз в плане и объяснена в карточке', (id, statuses) => {
  const tasks = [...statuses]
  const html = summary({ tasks })
  const { recommendation } = generateRoadmap(project, answers, tasks)
  expect(recommendation?.task.id).toBe(id)
  const cards = html.match(/<article\b.*?<\/article>/g) ?? []
  expect(cards).toHaveLength(1)
  const { task, reason } = recommendation!
  for (const text of ['Задача на сегодня', task.title, 'Ожидаемый результат', task.outcome,
    'Почему этот шаг', reason, `${task.minutes} мин`, task.steps[0]]) {
    expect(cards[0]).toContain(text)
  }
  expect(html.match(/aria-current="step"/g)).toHaveLength(1)
  expect(html.match(/<li [^>]*aria-current="step".*?<\/li>/)?.[0]).toContain(task.title)
})

test('на паузе, после завершения и при недоступных шагах выделения нет', () => {
  const allDone = generateRoadmap(project, answers, []).tasks.map(({ id }) => ({ id, status: 'done' as const }))
  const blocked: Task[] = [{ id: 'C1', status: 'deferred' }, { id: 'U1', status: 'deferred' }]
  for (const html of [summary({ paused: true }), summary({ tasks: allDone }), summary({ tasks: blocked })]) {
    expect(html).not.toContain('aria-current="step"')
    expect(html).not.toContain('<article')
  }
})

test('при потере интереса только пересмотр цели становится задачей на сегодня', () => {
  const html = summary({ answers: { ...answers, blocker: 'purpose' } })
  expect(html.match(/Задача на сегодня/g)).toHaveLength(1)
  expect(html).toContain('Эта цель всё ещё важна?')
  expect(html).toContain('Почему этот шаг')
  expect(html).toContain('Ожидаемый результат')
  expect(html.match(/aria-current="step"/g)).toHaveLength(1)
})
