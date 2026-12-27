import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { ProjectSummary } from '@/features/dashboard/ProjectSummary'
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
