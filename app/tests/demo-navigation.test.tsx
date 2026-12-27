import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { DemoBar, screenAfterDemo } from '@/app/DemoBar'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { taskTemplates } from '@/data/task-templates'
import { TaskDialog } from '@/features/dashboard/TaskDialog'
import type { ProjectSession } from '@/store/types'

const active = { ...createFinanceTrackerDemo(new Date(2026, 11, 27)), paused: true, tasks: [] }
const draft = { step: 3 as const, answers: {}, project: {} }

test.each<[ProjectSession, string]>([
  [{}, 'home'],
  [{ draft }, 'draft'],
  [{ active }, 'plan'],
  [{ active, draft }, 'plan'],
])('выход из демо возвращает личную сессию %o на экран %s', (session, screen) => {
  expect(screenAfterDemo(session)).toBe(screen)
})

test('предупреждение видно в панели и в открытой демозадаче, но отсутствует в личной карточке', () => {
  const panel = renderToStaticMarkup(<DemoBar onExit={vi.fn()} />)
  const notice = 'Демо · данные не сохраняются'
  expect(panel).toContain(notice)
  expect(panel).toContain('Выйти из демо')
  const card = (isDemo: boolean) => renderToStaticMarkup(
    <TaskDialog task={{ ...taskTemplates[0], status: 'pending' }} paused={false} isDemo={isDemo}
      onClose={vi.fn()} onTaskStatus={vi.fn()} />,
  )
  expect(card(true)).toContain(notice)
  expect(card(false)).not.toContain(notice)
})
