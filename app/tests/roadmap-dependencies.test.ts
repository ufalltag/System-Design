import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import * as catalog from '@/data/task-templates'
import { generateRoadmap } from '@/domain/roadmap'
import type { Platform, Stage, Task } from '@/domain/types'

const { project, answers } = createFinanceTrackerDemo(new Date(2026, 11, 27))
const platforms: Platform[] = ['web', 'ios', 'android', 'desktop', 'bot', 'other']
const prepared = { ...answers, ready: { ...answers.ready, copy: true } }
const chosen: Task = { id: 'U1', status: 'done' }

describe('Публикация и зависимости плана', () => {
  it.each(platforms)('%s — приглашение доступно только после публикации и выбора человека', platform => {
    const target = { ...project, platform }
    const id = `P-${platform}`
    const plan = generateRoadmap(target, prepared, [chosen])
    expect(plan.tasks.filter(task => task.id.startsWith('P-'))).toEqual([{ id, status: 'pending' }])
    expect(plan.nextId).toBe(id)

    const published: Task = { id, status: 'done' }
    expect(generateRoadmap(target, prepared, [published]).nextId).toBe('U1')
    expect(generateRoadmap(target, prepared, [chosen, published]).nextId).toBe('U2')
    const deferred: Task = { id, status: 'deferred' }
    expect(generateRoadmap(target, prepared, [chosen, deferred]).nextId).toBeUndefined()
    expect(generateRoadmap(target, prepared, [{ id: 'U1', status: 'deferred' }, published]).nextId)
      .toBeUndefined()
  })

  it.each(['T2', 'D2', 'C2'])('отложенный шаг %s блокирует публикацию', id => {
    const plan = generateRoadmap(project, prepared, [chosen, { id, status: 'deferred' }])
    expect(plan.tasks).toContainEqual({ id: 'P-web', status: 'pending' })
    expect(plan.nextId).toBeUndefined()
  })

  const stages: [Stage, string[]][] = [
    ['core', ['F1', 'F2']], ['test', ['T1', 'T2']], ['design', ['D1', 'D2']],
    ['copy', ['C1', 'C2']], ['publish', ['P-web']], ['user', ['U1', 'U2', 'U3']],
  ]
  it.each(stages)('готовность %s закрывает только задачи этого этапа', (stage, ids) => {
    const ready = { core: false, test: false, design: false, copy: false, publish: false, user: false }
    ready[stage] = true
    const plan = generateRoadmap(project, { ...answers, ready }, [])
    expect(plan.tasks.filter(task => task.status === 'done').map(task => task.id)).toEqual(ids)
  })

  it('при смене платформы старая публикация не открывает приглашение', () => {
    const web = generateRoadmap(project, prepared, [chosen, { id: 'P-web', status: 'done' }])
    const bot = generateRoadmap({ ...project, platform: 'bot' }, prepared, web.tasks)
    expect(bot.nextId).toBe('P-bot')
    expect(bot.tasks).not.toContainEqual({ id: 'P-web', status: 'done' })
    expect(bot.tasks).toContainEqual(chosen)
  })
})

describe('Зависимости в изменённом каталоге', () => {
  const templates = catalog.taskTemplates
  afterEach(() => { vi.restoreAllMocks() })

  it('разрешает P по ID выбранной карточки без изменения исходных шаблонов', () => {
    const renamed = templates.map(task => task.id === 'P-web' ? { ...task, id: 'release' } : task)
    vi.spyOn(catalog, 'taskTemplates', 'get').mockReturnValue(renamed)
    const plan = generateRoadmap(project, prepared, [chosen, { id: 'release', status: 'done' }])
    expect(plan.nextId).toBe('U2')
    expect(renamed.find(task => task.id === 'U2')?.requires).toEqual(['P', 'U1'])
  })

  it.each([
    ['нет публикации', templates.filter(task => task.id !== 'P-web')],
    ['две публикации', [...templates, ...templates.filter(task => task.id === 'P-web')]],
    ['нет обязательного шага', templates.filter(task => task.id !== 'C2')],
  ] as const)('возвращает ошибку, если %s', (_, invalid) => {
    vi.spyOn(catalog, 'taskTemplates', 'get').mockReturnValue(invalid)
    expect(generateRoadmap(project, prepared, [])).toEqual({
      tasks: [], percent: 0, error: expect.stringContaining('Ошибка конфигурации'),
    })
  })
})
