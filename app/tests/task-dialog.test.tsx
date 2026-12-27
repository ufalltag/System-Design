import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { taskTemplates } from '@/data/task-templates'
import type { Task, TaskTemplate } from '@/domain/types'
import { TaskDialog } from '@/features/dashboard/TaskDialog'

function render(template: TaskTemplate, status: Task['status'], paused = false) {
  return renderToStaticMarkup(
    <TaskDialog task={{ ...template, status }} paused={paused} onClose={vi.fn()} onTaskStatus={vi.fn()} />,
  )
}

test.each(taskTemplates)('$id — в карточке есть результат, время, инструкция и копируемый пример', template => {
  const html = render(template, 'pending')
  expect(html).toContain(template.title)
  expect(html).toContain(template.outcome)
  expect(html).toContain(`${template.minutes} мин`)
  expect(html).toContain(template.example)
  expect(html).toContain('Скопировать')
  expect(html.match(/<li>/g)).toHaveLength(template.steps.length)
  for (const step of template.steps) expect(html).toContain(step)
})

const actions = ['Выполнено', 'Отложить', 'Вернуть в план', 'Отменить выполнение']
test.each([
  ['pending', ['Выполнено', 'Отложить']],
  ['deferred', ['Вернуть в план']],
  ['done', ['Отменить выполнение']],
] as const)('действия для статуса %s скрыты во время паузы', (status, expected) => {
  const html = render(taskTemplates[0], status)
  expect(actions.filter(action => html.includes(action))).toEqual(expected)
  const paused = render(taskTemplates[0], status, true)
  expect(paused).toContain('Проект на паузе')
  expect(actions.filter(action => paused.includes(action))).toEqual([])
})
