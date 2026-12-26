import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { Home, homeAction } from '@/features/onboarding/Home'
import { createHomeStore } from '@/store/home'
import { useIntro } from '@/store/intro'
import type { AssessmentDraft, ProjectSession } from '@/store/types'

const draft: AssessmentDraft = { step: 2, project: { name: 'Мой проект' }, answers: {} }
const active = { ...createFinanceTrackerDemo(), tasks: [], paused: false }

test.each<[ProjectSession, string, string]>([
  [{}, 'Составить план запуска', 'draft'],
  [{ draft }, 'Продолжить анкету', 'draft'],
  [{ active }, 'Открыть план', 'plan'],
  [{ active: { ...active, paused: true } }, 'Открыть план', 'plan'],
  [{ draft, active }, 'Продолжить анкету', 'draft'],
])('главная для %o показывает одно действие и вход в демо', (session, label, screen) => {
  expect(homeAction(session)).toMatchObject({ label, screen })
  const html = renderToStaticMarkup(<Home session={session} navigate={vi.fn()} />)
  expect(html.match(/Составить план запуска|Продолжить анкету|Открыть план/g)).toEqual([label])
  expect(html).toContain('Попробовать демо')
  expect(html).toContain('Как это работает')
  expect(html).toContain('aria-expanded="false"')
  expect(html).toMatch(/<p id="intro"[^>]*hidden/)
})

test('описание можно раскрыть и снова свернуть', () => {
  const { toggle } = useIntro.getState()
  toggle()
  expect(useIntro.getState().expanded).toBe(true)
  toggle()
  expect(useIntro.getState().expanded).toBe(false)
})

test('черновик восстанавливается после повторного входа вместе с планом', () => {
  const data = new Map([['shipit:v1', JSON.stringify({ version: 1, active })]])
  const storage = () => ({
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  })
  const store = createHomeStore(storage)
  expect(homeAction(store.getState().personal).screen).toBe('plan')
  store.getState().saveDraft(draft)
  expect(createHomeStore(storage).getState().personal).toEqual({ version: 1, active, draft })
})

test.each(['{', '{"version":2}', '{"version":1,"draft":{}}', '{"version":1,"active":null}'])(
  'не перезаписывает повреждённые или незнакомые данные %s', raw => {
    const setItem = vi.fn()
    const store = createHomeStore(() => ({ getItem: () => raw, setItem }))
    store.getState().saveDraft(draft)
    expect(store.getState().storageError).toBe('read')
    expect(setItem).not.toHaveBeenCalled()
  },
)

test('при отказе записи черновик остаётся в памяти', () => {
  const store = createHomeStore(() => ({
    getItem: () => null,
    setItem: () => { throw new Error('Нет места') },
  }))
  store.getState().saveDraft(draft)
  expect(store.getState().storageError).toBe('write')
  expect(store.getState().personal.draft).toEqual(draft)
})
