import { renderToStaticMarkup as render } from 'react-dom/server'
import { expect, test } from 'vitest'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Progress } from '@/components/ui/progress'
import { TaskRow } from '@/components/ui/task-row'

test('только явный submit отправляет форму, ссылка не получает тип кнопки', () => {
  expect(render(<Button>Назад</Button>)).toContain('type="button"')
  expect(render(<Button type="submit">Дальше</Button>)).toContain('type="submit"')
  expect(render(<Button asChild><a href="/">Домой</a></Button>)).not.toContain('type=')
})

test('поле связывает подпись, внешнее описание, подсказку и ошибку', () => {
  const html = render(
    <Field id="name" label="Название" hint="Как называется проект?"
      error="Введите название" aria-describedby="intro" />,
  )
  expect(html).toContain('for="name"')
  expect(html).toContain('aria-describedby="intro name-hint name-error"')
  expect(html).toContain('id="name-hint"')
  expect(html).toContain('id="name-error"')
  expect(html).toContain('aria-invalid="true"')
  expect(html).toContain('role="alert"')
})

test('отдельные поля без явного id получают разные идентификаторы', () => {
  const html = render(<><Field label="Название" /><Field label="Цель" /></>)
  const ids = [...html.matchAll(/for="([^"]+)"/g)].map((match) => match[1])
  expect(new Set(ids).size).toBe(2)
  for (const id of ids) expect(html).toContain(`id="${id}"`)
  expect(html).not.toContain(' aria-invalid=')
})

test.each([[0, 0], [9, 75], [10, 83], [12, 100]])(
  'для %i из 12 шагов видно %i процентов',
  (completed, percent) => {
    const html = render(<Progress completed={completed} total={12} />)
    expect(html).toContain(`aria-valuenow="${completed}"`)
    expect(html).toContain('aria-valuemax="12"')
    expect(html).toContain(`${completed} из 12, ${percent}%`)
  },
)

test('пустой план не показывает процент выполнения', () => {
  const html = render(<Progress completed={0} total={0} />)
  expect(html).toContain('В плане пока нет шагов')
  expect(html).not.toContain('progressbar')
})

test.each([
  ['pending', 'К выполнению'],
  ['deferred', 'Отложено'],
  ['done', 'Выполнено'],
] as const)('строка задачи показывает статус %s словами', (status, label) => {
  const task = { id: 'C1', title: 'Описать продукт', minutes: 10, status }
  const html = render(<TaskRow task={task} onOpen={() => {}} disabled />)
  expect(html).toContain(task.title)
  expect(html).toContain(`${label} · 10 мин`)
  expect(html).toContain('disabled=""')
})
