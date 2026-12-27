import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { ProjectSummary } from '@/features/dashboard/ProjectSummary'
import { createHomeStore, currentSession } from '@/store/home'
import type { ProjectState } from '@/store/types'

const demo = createFinanceTrackerDemo(new Date(2026, 11, 27))

function render(changes: Partial<ProjectState> = {}) {
  const active = { ...demo, tasks: [], paused: false, ...changes }
  return renderToStaticMarkup(
    <ProjectSummary active={active} editing={false} onEdit={vi.fn()} onPauseChange={vi.fn()}
      onConfirmPurpose={vi.fn()} onTaskStatus={vi.fn()} />,
  )
}

test('Finance Tracker показывает цель, срок и 12 шагов в шести этапах', () => {
  const html = render()
  expect(html).toContain(demo.project.goal)
  expect(html).toContain('Плановый запуск')
  expect(html).toContain('<time dateTime="2027-01-03">03.01.2027</time>')
  expect(html).toContain('6 из 12, 50%')
  expect(html.match(/<h3 /g)).toHaveLength(6)
  expect(html.match(/<li\b/g)).toHaveLength(12)
  const headings = [...html.matchAll(/<h3 [^>]+>(.*?)<span [^>]+>(.*?)<\/span>/g)]
  expect(headings.map(([, title, count]) => [title, count])).toEqual([
    ['Основная функция', '2 из 2'], ['Проверка', '2 из 2'], ['Оформление', '2 из 2'],
    ['Описание', '0 из 2'], ['Публикация', '0 из 1'], ['Первый пользователь', '0 из 3'],
  ])
})

test('счётчики этапа и проекта учитывают выполнение и откладывание', () => {
  const html = render({ tasks: [{ id: 'C1', status: 'done' }, { id: 'C2', status: 'deferred' }] })
  expect(html).toContain('7 из 12, 58%')
  expect(html).toMatch(/Описание<span [^>]+>1 из 2/)
  expect(html).toContain('Отложено · 10 мин')
})

test('для опубликованного проекта видны фактическая дата и ноль пользователей', () => {
  const html = render({
    answers: { ...demo.answers, ready: { ...demo.answers.ready, publish: true, copy: true }, targetDate: undefined },
    launchResult: { date: '2026-12-20', users: 0 },
  })
  expect(html).toContain('Дата запуска')
  expect(html).toContain('20.12.2026')
  expect(html).toContain('Пользователей — 0')
  expect(html).toContain('9 из 12, 75%')
})

test('пересмотр цели добавляет отдельный этап даже на паузе', () => {
  const html = render({ answers: { ...demo.answers, blocker: 'purpose' }, paused: true })
  expect(html).toContain('6 из 13, 46%')
  expect(html.match(/<h3 /g)).toHaveLength(7)
  expect(html.match(/<li\b/g)).toHaveLength(13)
  expect(html).toContain('Проект на паузе')
})

const finished = ['C1', 'C2', 'P-web', 'U1', 'U2', 'U3'].map(id => ({ id, status: 'done' as const }))

test('выполнение плана без публикации предлагает уточнить результат', () => {
  const html = render({ tasks: finished })
  expect(html).toContain('12 из 12, 100%')
  expect(html).toContain('Уточнить результат')
  expect(html).not.toContain('Дата запуска')
  expect(html).not.toContain('Задача на сегодня')
})

test('сохранённый запуск не требует повторного подтверждения', () => {
  const html = render({
    tasks: finished, launchResult: { date: '2026-12-26', users: 1 },
    answers: { ...demo.answers, ready: { ...demo.answers.ready, publish: true, user: true }, targetDate: undefined },
  })
  expect(html).toContain('Результат запуска сохранён')
  expect(html).not.toContain('Уточнить результат')
})

test('при блокировке предлагается вернуть шаг с готовыми зависимостями', () => {
  const html = render({ tasks: [
    { id: 'C2', status: 'deferred' }, { id: 'C1', status: 'deferred' }, { id: 'U1', status: 'done' },
  ] })
  expect(html).toContain('Вернуть в план')
  expect(html).toContain('7 из 12, 58%')
  expect(html).not.toContain('Уточнить результат')
})

test('если отложены все оставшиеся шаги, есть действие для продолжения', () => {
  const html = render({ tasks: finished.map(({ id }) => ({ id, status: 'deferred' })) })
  expect(html).toContain('Все оставшиеся шаги отложены')
  expect(html).toContain('Вернуть в план')
  expect(html).toContain('6 из 12, 50%')
})

test('пауза имеет приоритет над возвратом шагов и уточнением результата', () => {
  for (const status of ['done', 'deferred'] as const) {
    const html = render({ paused: true, tasks: finished.map(({ id }) => ({ id, status })) })
    expect(html).toContain('Вернуться к проекту')
    expect(html).not.toContain('Вернуть в план')
    expect(html).not.toContain('Уточнить результат')
    expect(html).not.toContain('aria-current="step"')
  }
})

test('Finance Tracker с одинаковым названием в демо и личном плане хранит прогресс раздельно', () => {
  let raw: string | null = null
  const load = () => createHomeStore(() => ({
    getItem: () => raw,
    setItem: (_, value) => { raw = value },
  }))
  const store = load()
  function checkProgress(expected: 6 | 7, source = store) {
    const state = source.getState()
    const { active } = currentSession(state)
    if (!active) throw new Error('В текущей сессии нет проекта')
    const html = renderToStaticMarkup(
      <ProjectSummary active={active} isDemo={!!state.demo} editing={false} onEdit={vi.fn()}
        onPauseChange={state.setPaused} onConfirmPurpose={state.confirmPurpose} onTaskStatus={state.setTaskStatus} />,
    )
    expect(html).toContain('Finance Tracker')
    expect(html).toContain(expected === 6 ? '6 из 12, 50%' : '7 из 12, 58%')
    const card = html.match(/<article\b.*?<\/article>/)?.[0]
    expect(card).toContain(expected === 6 ? 'Описать продукт в двух предложениях' : 'Написать три шага первого запуска')
  }

  const { submitAssessment, enterDemo, exitDemo, setTaskStatus } = store.getState()
  submitAssessment(demo)
  checkProgress(6)
  const personal = raw
  enterDemo()
  checkProgress(6)
  setTaskStatus('C1', 'done')
  checkProgress(7)
  expect(raw).toBe(personal)
  exitDemo()
  checkProgress(6)
  setTaskStatus('C1', 'done')
  checkProgress(7, load())
  enterDemo()
  checkProgress(6)
  exitDemo()
  checkProgress(7)
  setTaskStatus('C1', 'pending')
  checkProgress(6, load())
})
