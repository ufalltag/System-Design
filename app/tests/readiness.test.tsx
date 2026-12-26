import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { normalizeReadiness, platforms, readinessStages } from '@/features/onboarding/assessment'
import { ReadinessStep } from '@/features/onboarding/ReadinessStep'

const empty = {
  core: false, test: false, design: false, copy: false, publish: false, user: false,
}

test('пустой и частичный черновики дают шесть явных отметок', () => {
  expect(normalizeReadiness()).toEqual(empty)
  expect(normalizeReadiness({ copy: true })).toEqual({ ...empty, copy: true })
})

test.each(platforms)('на платформе %s у всех шести этапов есть подпись и пример', platform => {
  const stages = readinessStages(platform)
  expect(stages.map(([key]) => key)).toEqual(Object.keys(empty))
  const html = renderToStaticMarkup(
    <ReadinessStep platform={platform} ready={empty} onChange={vi.fn()} />,
  )
  expect(html.match(/type="checkbox"/g)).toHaveLength(6)
  expect(html).toContain('Отмечено 0 из 6')
  for (const [key, label, example] of stages) {
    expect(example.trim()).not.toBe('')
    expect(html).toContain(`name="${key}"`)
    expect(html).toContain(label)
    expect(html).toContain(example)
  }
})

test('пример публикации зависит от платформы', () => {
  const examples = platforms.map(([platform]) =>
    readinessStages(platform).find(([key]) => key === 'publish')?.[2],
  )
  expect(new Set(examples).size).toBe(6)
})

test('публикация и первый пользователь независимы', () => {
  expect(normalizeReadiness({ user: true })).toEqual({ ...empty, user: true })
  expect(normalizeReadiness({ publish: true })).toEqual({ ...empty, publish: true })
})

test('у Finance Tracker отмечены только основная функция, проверка и оформление', () => {
  const { answers, project } = createFinanceTrackerDemo()
  const html = renderToStaticMarkup(
    <ReadinessStep platform={project.platform} ready={answers.ready} onChange={vi.fn()} />,
  )
  expect(html).toContain('Отмечено 3 из 6')
  const checked = [...html.matchAll(/<input [^>]*name="([^"]+)"[^>]*checked=/g)]
  expect(checked.map(match => match[1])).toEqual(['core', 'test', 'design'])
})
