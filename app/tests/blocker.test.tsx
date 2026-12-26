import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { blockers, normalizeBlocker, stepErrors } from '@/features/onboarding/assessment'
import { ProjectStart } from '@/features/onboarding/ProjectStart'
import type { AssessmentDraft } from '@/store/types'

function draft(answers: AssessmentDraft['answers']): AssessmentDraft {
  return { step: 3, project: { goal: 'Показать проект другу' }, answers }
}

test('нельзя перейти без выбора, даже если осталось пояснение', () => {
  const errors = stepErrors(draft({ detail: 'Жду доступ' }), '2026-12-26')
  expect(errors.blocker).toBeTruthy()
})

test.each(blockers)('ответ %s выбран один и доступен без пояснения', (blocker, label) => {
  const saved = draft({ blocker })
  expect(stepErrors(saved, '2026-12-26')).toEqual({})
  const html = renderToStaticMarkup(
    <ProjectStart draft={saved} onSave={vi.fn()} onFinish={vi.fn()} />,
  )
  expect(html).toContain(label)
  expect(html.match(/type="radio"/g)).toHaveLength(7)
  const checked = html.match(/<input [^>]*checked=[^>]*>/g)
  expect(checked).toHaveLength(1)
  expect(checked?.[0]).toContain(`value="${blocker}"`)
  expect(html.includes('Что именно мешает?')).toBe(blocker === 'other')
  expect(html.includes('Показать проект другу')).toBe(blocker === 'purpose')
})

test('только у «Другого» сохраняется непустое пояснение', () => {
  const answers = { blocker: 'other', detail: '  Жду доступ  ', minutes: 15, ready: { test: true } } as const
  expect(normalizeBlocker(answers)).toEqual({ ...answers, detail: 'Жду доступ' })
  expect(normalizeBlocker({ ...answers, detail: '   ' })).not.toHaveProperty('detail')
  expect(normalizeBlocker({ ...answers, blocker: 'time' })).toStrictEqual({
    blocker: 'time', minutes: 15, ready: { test: true },
  })
  expect(answers.detail).toBe('  Жду доступ  ')
})
