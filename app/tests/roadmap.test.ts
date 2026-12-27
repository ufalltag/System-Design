import { describe, expect, it, vi } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import * as catalog from '@/data/task-templates'
import { generateRoadmap } from '@/domain/roadmap'
import type { Task } from '@/domain/types'

const { project, answers } = createFinanceTrackerDemo(new Date(2026, 11, 27))

describe('Генератор плана', () => {
  it('для Finance Tracker предлагает C1, затем C2 и пересчитывает прогресс', () => {
    const plan = generateRoadmap(project, answers, [])
    expect(plan.tasks.map(task => task.id)).toEqual([
      'F1', 'F2', 'T1', 'T2', 'D1', 'D2', 'C1', 'C2', 'P-web', 'U1', 'U2', 'U3',
    ])
    expect(plan.tasks.filter(task => task.status === 'done')).toHaveLength(6)
    expect(plan).toMatchObject({ percent: 50, nextId: 'C1' })
    const updated = plan.tasks.map(task => task.id === 'C1' ? { ...task, status: 'done' as const } : task)
    expect(generateRoadmap(project, answers, updated)).toMatchObject({ percent: 58, nextId: 'C2' })
    expect(generateRoadmap(project, answers, plan.tasks)).toEqual(plan)
  })

  it('для опубликованного проекта без пользователей предлагает показ и приглашение', () => {
    const published = { ...answers, ready: { ...answers.ready, copy: true, publish: true } }
    expect(generateRoadmap(project, published, [])).toMatchObject({ percent: 75, nextId: 'U1' })
    const previous: Task[] = [{ id: 'U1', status: 'done' }]
    expect(generateRoadmap(project, published, previous)).toMatchObject({ percent: 83, nextId: 'U2' })
    previous[0].status = 'pending'
    expect(generateRoadmap(project, published, previous)).toMatchObject({ percent: 75, nextId: 'U1' })
  })

  it('сохраняет статусы по ID без изменения входных данных и чужих задач в плане', () => {
    const previous: Task[] = [
      { id: 'P-ios', status: 'done' }, { id: 'C1', status: 'deferred' }, { id: 'U1', status: 'done' },
    ]
    const snapshot = structuredClone({ project, answers, previous })
    const plan = generateRoadmap(project, answers, previous)
    expect(plan.tasks).toHaveLength(12)
    expect(plan.tasks).toContainEqual({ id: 'P-web', status: 'pending' })
    expect(plan.tasks).toContainEqual({ id: 'C1', status: 'deferred' })
    expect(plan.percent).toBe(58)
    expect(plan.nextId).toBeUndefined()
    for (const task of plan.tasks) task.status = 'done'
    expect({ project, answers, previous }).toEqual(snapshot)
    const complete = generateRoadmap(project, answers, plan.tasks)
    expect(complete.percent).toBe(100)
    expect(complete.nextId).toBeUndefined()
  })

  it('учитывает препятствие и оставляет реальную задачу, если она длиннее вечера', () => {
    const audience = generateRoadmap(project, { ...answers, blocker: 'audience' }, [])
    expect(audience.nextId).toBe('U1')
    const purpose = generateRoadmap(project, { ...answers, blocker: 'purpose' }, [])
    expect(purpose.tasks).toHaveLength(13)
    expect(purpose.nextId).toBe('G')
    const ready = { ...answers.ready, copy: true, user: true }
    const publication = generateRoadmap(project, { ...answers, ready }, [])
    expect(publication.nextId).toBe('P-web')
    expect(catalog.taskTemplates.find(task => task.id === publication.nextId)?.minutes).toBe(30)
  })

  it('при пустом каталоге возвращает ошибку конфигурации и нулевой прогресс', () => {
    const empty = vi.spyOn(catalog, 'taskTemplates', 'get').mockReturnValue([])
    try {
      expect(generateRoadmap(project, answers, [])).toEqual({
        tasks: [], percent: 0, error: expect.stringContaining('каталог'),
      })
    } finally {
      empty.mockRestore()
    }
  })
})
