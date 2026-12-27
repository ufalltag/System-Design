import { describe, expect, it } from 'vitest'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { taskTemplates } from '@/data/task-templates'
import type { Platform } from '@/domain/types'

const platforms: Platform[] = ['web', 'ios', 'android', 'desktop', 'bot', 'other']

function forPlatform(platform: Platform) {
  return taskTemplates.filter(task => task.platforms === 'all' || task.platforms.includes(platform))
}

describe('Каталог задач', () => {
  it('содержит 18 карточек в порядке приоритета из архитектуры', () => {
    expect(taskTemplates.map(task => task.id)).toEqual([
      'G', 'F1', 'F2', 'T1', 'T2', 'D1', 'D2', 'C1', 'C2',
      ...platforms.map(platform => `P-${platform}`), 'U1', 'U2', 'U3',
    ])
    for (const task of taskTemplates) {
      expect(task.steps.length).toBeGreaterThanOrEqual(2)
      expect(task.steps.length).toBeLessThanOrEqual(4)
      for (const text of [task.title, ...task.steps, task.example, task.outcome]) {
        expect(text.trim(), task.id).not.toBe('')
      }
      const minutes = task.stage === 'publish' && !['P-bot', 'P-other'].includes(task.id)
        ? 30
        : ['F2', 'D1', 'P-bot', 'P-other'].includes(task.id) ? 15 : 10
      expect(task.minutes, task.id).toBe(minutes)
    }
  })

  it.each(platforms)('%s — одна публикация и все зависимости идут раньше задачи', platform => {
    const tasks = forPlatform(platform)
    const publication = `P-${platform}`
    expect(tasks.filter(task => task.stage === 'publish').map(task => task.id)).toEqual([publication])
    expect(tasks.find(task => task.id === publication)?.requires).toEqual(['T2', 'D2', 'C2'])
    expect(tasks.find(task => task.id === 'U2')?.requires).toEqual(['P', 'U1'])
    const earlier = new Set<string>()
    for (const task of tasks) {
      for (const id of task.requires) {
        expect(earlier.has(id === 'P' ? publication : id), task.id).toBe(true)
      }
      earlier.add(task.id)
    }
    expect(earlier.size).toBe(13)
  })

  it('для Finance Tracker готовы шесть шагов из двенадцати и доступен C1', () => {
    const { project, answers } = createFinanceTrackerDemo(new Date(2026, 11, 27))
    const tasks = forPlatform(project.platform).filter(task => task.stage !== 'purpose')
    const done = tasks.filter(task => task.stage !== 'purpose' && answers.ready[task.stage])
    expect(tasks).toHaveLength(12)
    expect(done.map(task => task.id)).toEqual(['F1', 'F2', 'T1', 'T2', 'D1', 'D2'])
    expect(tasks.find(task => task.id === 'C1')).toMatchObject({
      stage: 'copy', title: 'Описать продукт в двух предложениях', minutes: answers.minutes, requires: [],
    })
    expect(tasks.filter(task => task.stage !== 'user')).toHaveLength(9)
  })
})
