import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { ProjectStart } from '@/features/onboarding/ProjectStart'
import { localDate, stepErrors } from '@/features/onboarding/assessment'
import { createHomeStore } from '@/store/home'
import type { AssessmentDraft } from '@/store/types'

const today = '2026-12-26'
const base: AssessmentDraft = { step: 1, project: {}, answers: {} }

test.each([1, 2, 3, 4] as const)('после перезагрузки виден сохранённый шаг %i', step => {
  let raw: string | null = null
  const storage = () => ({
    getItem: () => raw,
    setItem: (_: string, value: string) => { raw = value },
  })
  const draft = { ...base, step, answers: { ready: { test: true } } }
  createHomeStore(storage).getState().saveDraft(draft)
  const restored = createHomeStore(storage).getState().personal.draft
  expect(restored).toEqual(draft)
  const html = renderToStaticMarkup(<ProjectStart draft={restored} onSave={vi.fn()} onFinish={vi.fn()} />)
  expect(html).toContain(`Шаг ${step} из 4`)
  expect(html.includes('Назад')).toBe(step > 1)
  expect(html).toContain(step === 4 ? 'Сохранить анкету' : 'Дальше')
})

test('название, цель и платформа обязательны, описание можно пропустить', () => {
  expect(Object.keys(stepErrors(base, today))).toEqual(['name', 'goal', 'platform'])
  const project = { name: 'Проект', goal: 'Запуск', platform: 'web' as const }
  expect(stepErrors({ ...base, project }, today)).toEqual({})
})

test('можно не отметить готовые этапы, но нужно выбрать препятствие', () => {
  expect(stepErrors({ ...base, step: 2 }, today)).toEqual({})
  expect(stepErrors({ ...base, step: 3 }, today)).toHaveProperty('blocker')
})

test('плановая дата не раньше сегодняшней, фактическая не позже', () => {
  const draft: AssessmentDraft = { ...base, step: 4, answers: { minutes: 10, targetDate: today } }
  expect(stepErrors(draft, today)).toEqual({})
  draft.answers.targetDate = '2026-12-25'
  expect(stepErrors(draft, today).date).toBeTruthy()
  draft.answers.ready = { publish: true }
  draft.launchResult = { date: '2026-12-27', users: 0 }
  expect(stepErrors(draft, today).date).toBeTruthy()
  draft.launchResult.date = today
  expect(stepErrors(draft, today)).toEqual({})
  draft.answers.ready.user = true
  expect(stepErrors(draft, today).users).toBeTruthy()
})

test('граница дня определяется в местном времени', () => {
  expect(localDate(new Date(2027, 0, 1, 0, 1))).toBe('2027-01-01')
  expect(localDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
})
