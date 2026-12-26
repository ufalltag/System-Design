import { expect, test } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'

test('Finance Tracker готов к работе над описанием, но ещё не опубликован', () => {
  const demo = createFinanceTrackerDemo(new Date(2026, 11, 26))

  expect(demo.project).toMatchObject({ name: 'Finance Tracker', platform: 'web' })
  expect(demo.project.goal.trim()).not.toBe('')
  expect(demo.answers).toMatchObject({
    ready: {
      core: true, test: true, design: true,
      copy: false, publish: false, user: false,
    },
    blocker: 'boring',
    minutes: 10,
  })
  expect(demo.launchResult).toBeUndefined()
})

test.each([
  [new Date(2026, 11, 26, 0, 5), '2027-01-02'],
  [new Date(2028, 1, 22, 23, 55), '2028-02-29'],
])('срок через неделю от местной даты %s', (today, expected) => {
  const timestamp = today.getTime()
  expect(createFinanceTrackerDemo(today).answers.targetDate).toBe(expected)
  expect(today.getTime()).toBe(timestamp)
})

test('изменения в одном демо не переносятся в другое', () => {
  const first = createFinanceTrackerDemo()
  first.project.name = 'Другой проект'
  first.answers.ready.copy = true
  first.answers.minutes = 60

  const next = createFinanceTrackerDemo()
  expect(next.project.name).toBe('Finance Tracker')
  expect(next.answers.ready.copy).toBe(false)
  expect(next.answers.minutes).toBe(10)
})
