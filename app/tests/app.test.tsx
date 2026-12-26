import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { App } from '../src/app/App'

test('корневой компонент выводит название приложения', () => {
  expect(renderToStaticMarkup(<App />)).toContain('<h1>ShipIt</h1>')
})
