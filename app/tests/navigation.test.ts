import { expect, test } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { advanceDraft, draftForEditing, previousDraft } from '@/features/onboarding/navigation'
import { createHomeStore } from '@/store/home'
import type { AssessmentDraft } from '@/store/types'

const today = '2026-12-26'
const example = createFinanceTrackerDemo(new Date(2026, 11, 26))

function savedDraft() {
  let raw: string | null = null
  return (draft: AssessmentDraft) => {
    const storage = () => ({
      getItem: () => raw,
      setItem: (_: string, value: string) => { raw = value },
    })
    createHomeStore(storage).getState().saveDraft(draft)
    const restored = createHomeStore(storage).getState().personal.draft
    if (!restored) throw new Error('Черновик не восстановлен')
    return restored
  }
}

test('черновик выдерживает полный проход назад и вперёд с перезагрузкой на каждом шаге', () => {
  const reload = savedDraft()
  let draft: AssessmentDraft = { ...example, step: 4 }
  for (const step of [3, 2, 1]) {
    draft = reload(previousDraft(draft))
    expect(draft).toEqual({ ...example, step })
  }
  for (const step of [2, 3, 4]) {
    const transition = advanceDraft(draft, today)
    expect(transition.status).toBe('next')
    draft = reload(transition.draft)
    expect(draft).toEqual({ ...example, step })
  }
  expect(advanceDraft(draft, today).status).toBe('complete')
})

test('переход назад не требует заполнения текущего шага и сохраняет незаконченный ввод', () => {
  const draft: AssessmentDraft = {
    ...example, step: 4, answers: { ...example.answers, targetDate: '2026-12-25' },
  }
  expect(advanceDraft(draft, today).status).toBe('invalid')
  const back = savedDraft()(previousDraft(draft))
  expect(back.step).toBe(3)
  expect(advanceDraft(back, today)).toEqual({ status: 'next', draft })
})

test('восстановленная анкета возвращает к первому пропуску без потери последующих ответов', () => {
  const draft: AssessmentDraft = {
    step: 4, project: { ...example.project, name: '  ' },
    answers: { ...example.answers, blocker: undefined },
  }
  const first = advanceDraft(savedDraft()(draft), today)
  expect(first).toMatchObject({ status: 'invalid', draft: { step: 1 } })
  expect(first.draft.answers.targetDate).toBe(example.answers.targetDate)
  const corrected = { ...draft, project: example.project }
  expect(advanceDraft(corrected, today)).toEqual({
    status: 'invalid', draft: { ...corrected, step: 3 },
  })
})

test('необязательные ответы не блокируют переходы, пустой выбор этапов допустим', () => {
  const draft: AssessmentDraft = {
    step: 1, project: { name: '  План  ', goal: 'Запуск', platform: 'web' }, answers: {},
  }
  const second = advanceDraft(draft, today)
  expect(second.draft.project.name).toBe('План')
  const third = advanceDraft(second.draft, today)
  expect(Object.values(third.draft.answers.ready ?? {})).toEqual(Array(6).fill(false))
  expect(advanceDraft(third.draft, today).status).toBe('invalid')
  const fourth = advanceDraft({ ...third.draft, answers: { blocker: 'other' } }, today)
  expect(fourth).toMatchObject({ status: 'next', draft: { step: 4 } })
  expect(advanceDraft(fourth.draft, today).status).toBe('invalid')
})

test('при переходе через полночь срок проверяется заново, без автоматического переноса', () => {
  const draft: AssessmentDraft = {
    ...example, step: 4, answers: { ...example.answers, targetDate: today },
  }
  expect(advanceDraft(draft, today).status).toBe('complete')
  expect(advanceDraft(savedDraft()(draft), '2026-12-27')).toEqual({ status: 'invalid', draft })
})

test('при ошибке даты публикации сохраняются пользовательские данные для исправления', () => {
  const draft: AssessmentDraft = {
    ...example, step: 4,
    answers: { ...example.answers, ready: { ...example.answers.ready, publish: true } },
    launchResult: { date: '2026-12-27', users: 0, reflection: 'Помог друг' },
  }
  const reload = savedDraft()
  expect(advanceDraft(reload(draft), today)).toEqual({ status: 'invalid', draft })
  const corrected = { ...draft, launchResult: { ...draft.launchResult, date: today } }
  const result = advanceDraft(reload(corrected), today)
  expect(result.status).toBe('complete')
  expect(result.draft.launchResult).toEqual(corrected.launchResult)
  expect(result.draft.answers.targetDate).toBeUndefined()
})

test('уточнение результата не меняет проект без подтверждения и не заменяет черновик', () => {
  const active = { ...example, tasks: [], paused: false }
  const before = structuredClone(active)
  const result = draftForEditing({ active }, 'result')!
  expect(result.step).toBe(4)
  expect(result.answers.ready?.publish).toBe(true)
  expect(advanceDraft(result, today).status).toBe('invalid')
  expect(active).toEqual(before)
  const draft = { ...example, step: 2 as const }
  expect(draftForEditing({ active, draft }, 'result')).toEqual(draft)
  const launchResult = { date: today, users: 0 }
  expect(advanceDraft({ ...result, launchResult }, today)).toMatchObject({
    status: 'complete', draft: { launchResult },
  })
})
