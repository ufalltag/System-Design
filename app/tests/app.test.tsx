import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from '@/app/App'
import { useIntro } from '@/store/intro'

test('стартовый экран показывает название и свёрнутое описание', () => {
  const html = renderToStaticMarkup(<App />)
  expect(html).toMatch(/<h1[^>]*>ShipIt<\/h1>/)
  expect(html).toContain('Как это работает')
  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('aria-controls="intro"')
  expect(html).toMatch(/<p id="intro"[^>]*hidden/)
})

test('описание можно раскрыть и снова свернуть', () => {
  const { toggle } = useIntro.getState()
  toggle()
  expect(useIntro.getState().expanded).toBe(true)
  toggle()
  expect(useIntro.getState().expanded).toBe(false)
})
