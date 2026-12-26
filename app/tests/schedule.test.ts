import { expect, test } from 'vitest'
import { normalizeSchedule, stepErrors } from '@/features/onboarding/assessment'
import type { AssessmentDraft } from '@/store/types'

const today = '2028-02-29'
const planned: AssessmentDraft = {
  step: 4, project: {}, answers: { minutes: 15, targetDate: today },
}
const published: AssessmentDraft = {
  ...planned,
  answers: { ...planned.answers, ready: { publish: true, user: false } },
  launchResult: { date: today, users: 0 },
}

test.each([10, 15, 30, 60] as const)('можно выбрать %i минут и дату в будущем', minutes => {
  const answers = { minutes, targetDate: '2028-03-01' }
  expect(stepErrors({ ...planned, answers }, today)).toEqual({})
})

test('время и дата обязательны', () => {
  expect(stepErrors({ ...planned, answers: {} }, today)).toMatchObject({
    minutes: expect.any(String), date: expect.any(String),
  })
})

test.each(['2028-02-30', '2027-02-29', '0000-01-01', '2028-02-29T00:00:00Z', ''])(
  'некорректная дата %s отклоняется', date => {
    expect(stepErrors({ ...published, launchResult: { date, users: 0 } }, today).date).toBeTruthy()
  },
)

test('после полуночи вчерашняя цель просрочена, фактический запуск остаётся допустимым', () => {
  expect(stepErrors(planned, today)).toEqual({})
  expect(stepErrors(planned, '2028-03-01').date).toBeTruthy()
  expect(stepErrors(published, '2028-03-01')).toEqual({})
  expect(stepErrors(published, '2028-02-28').date).toBeTruthy()
})

test.each([undefined, -1, 0.1, Number.MAX_SAFE_INTEGER + 1])('недопустимое число пользователей %s', users => {
  const launchResult = { date: today, users }
  expect(stepErrors({ ...published, launchResult }, today).users).toBeTruthy()
})

test.each(['javascript:alert(1)', 'ftp://example.com', 'example.com', 'https://', 'https://bad host'])(
  'отклоняется ссылка %s', url => {
    const launchResult = { ...published.launchResult, url }
    expect(stepErrors({ ...published, launchResult }, today).url).toBeTruthy()
  },
)

test.each(['http://example.com', 'https://example.com/demo'])('ссылка %s и отзыв сохраняются', url => {
  const launchResult = { date: today, users: 3, url, reflection: '  Помог друг  ' }
  const draft = { ...published, launchResult }
  expect(stepErrors(draft, today)).toEqual({})
  const saved = normalizeSchedule(draft)
  expect(saved.launchResult).toEqual({ ...launchResult, reflection: 'Помог друг' })
  expect(saved.answers.ready?.user).toBe(true)
  expect(saved.answers.targetDate).toBeUndefined()
  expect(draft.answers.targetDate).toBe(today)
  expect(draft.answers.ready?.user).toBe(false)
})

test('ноль пользователей допустим, необязательные поля можно пропустить', () => {
  const launchResult = { date: today, users: 0, url: ' ', reflection: '  ' }
  const draft = { ...published, launchResult }
  expect(stepErrors(draft, today)).toEqual({})
  expect(normalizeSchedule(draft).launchResult).toStrictEqual({ date: today, users: 0 })
})

test('при снятой отметке публикации учитывается только плановая дата', () => {
  const draft = { ...planned, launchResult: { date: '2099-01-01', users: -1, url: '/test' } }
  expect(stepErrors(draft, today)).toEqual({})
  expect(normalizeSchedule(draft)).toEqual(planned)
})
