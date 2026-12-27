import { taskTemplates } from '@/data/task-templates'
import type { Assessment, Blocker, Roadmap, RoadmapGenerator, Stage, Task, TaskTemplate } from './types'

const preferredStages: Partial<Record<Blocker, Stage[]>> = {
  technical: ['core', 'test'],
  boring: ['copy', 'design'],
  audience: ['user'],
}

function chooseNext(available: TaskTemplate[], answers: Assessment, published: boolean): TaskTemplate | undefined {
  const purpose = available.find(task => task.stage === 'purpose')
  if (purpose) return purpose

  const fitting = available.filter(task => task.minutes <= answers.minutes)
  if (!fitting.length) {
    return [...available].sort((a, b) => a.minutes - b.minutes)[0]
  }

  const preferred = preferredStages[answers.blocker] ?? []
  return (published && fitting.find(task => task.stage === 'user'))
    || fitting.find(task => task.stage !== 'purpose' && preferred.includes(task.stage))
    || fitting[0]
}

type PlanResult = Roadmap & { error?: string }

export const generateRoadmap = ((project, answers, previous): PlanResult => {
  const selected = taskTemplates.filter(({ platforms, stage }) =>
    (platforms === 'all' || platforms.includes(project.platform))
    && (stage !== 'purpose' || answers.blocker === 'purpose'),
  )
  if (!selected.length) {
    return { tasks: [], percent: 0, error: 'Ошибка конфигурации — каталог задач пуст.' }
  }

  const publications = selected.filter(template => template.stage === 'publish')
  if (publications.length !== 1) {
    return { tasks: [], percent: 0, error: 'Ошибка конфигурации — для платформы нужен ровно один вариант публикации.' }
  }
  const publication = publications[0].id
  const templates = selected.map(template => ({
    ...template,
    requires: template.requires.map(id => id === 'P' ? publication : id),
  }))
  const ids = new Set(templates.map(template => template.id))
  if (templates.some(template => template.requires.some(id => !ids.has(id)))) {
    return { tasks: [], percent: 0, error: 'Ошибка конфигурации — в плане отсутствует обязательный шаг.' }
  }

  const saved = new Map(previous.map(task => [task.id, task.status]))
  const tasks = templates.map(({ id, stage }): Task => {
    const ready = stage !== 'purpose' && answers.ready[stage]
    return { id, status: saved.get(id) ?? (ready ? 'done' : 'pending') }
  })

  const done = new Set(tasks.filter(task => task.status === 'done').map(task => task.id))
  const available = templates.filter(({ requires }, index) =>
    tasks[index].status === 'pending' && requires.every(id => done.has(id)),
  )
  const next = chooseNext(available, answers, done.has(publication))

  return {
    tasks,
    percent: Math.round(done.size * 100 / tasks.length),
    ...(next && { nextId: next.id }),
  }
}) satisfies RoadmapGenerator
