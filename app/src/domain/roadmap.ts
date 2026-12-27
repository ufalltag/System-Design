import { taskTemplates } from '@/data/task-templates'
import type { Assessment, Blocker, Project, Roadmap, RoadmapGenerator, Stage, Task, TaskTemplate } from './types'

const priorities: Partial<Record<Blocker, { stages: Stage[]; reason: string }>> = {
  technical: { stages: ['core', 'test'], reason: 'Проверка основного сценария поможет найти место сбоя.' },
  boring: { stages: ['copy', 'design'], reason: 'Если трудно взяться за оформление или текст, начни с одного короткого действия.' },
  audience: { stages: ['user'], reason: 'Этот шаг поможет получить отклик от первого пользователя.' },
}

export type Recommendation = { task: TaskTemplate; reason: string }
type PlanResult = Roadmap & { error?: string; recommendation?: Recommendation; resumable?: TaskTemplate }

function chooseNext(available: TaskTemplate[], answers: Assessment, published: boolean): Recommendation | undefined {
  if (!available.length) return
  const purpose = available.find(task => task.stage === 'purpose')
  if (purpose) return { task: purpose, reason: 'Когда интерес пропал, полезно сначала решить, кому и зачем ты хочешь показать проект.' }

  const fitting = available.filter(task => task.minutes <= answers.minutes)
  if (!fitting.length) {
    const shortest = available.reduce((best, task) => task.minutes < best.minutes ? task : best)
    return {
      task: shortest,
      reason: `Сегодня есть ${answers.minutes} мин. Это самый короткий доступный шаг. Начни с первого действия, остальное можно закончить позже.`,
    }
  }

  const userStep = published && fitting.find(task => task.stage === 'user')
  if (userStep) return { task: userStep, reason: 'Проект опубликован. Теперь важно узнать, как им пользуются.' }

  const priority = priorities[answers.blocker]
  if (priority) {
    const match = fitting.find(task => task.stage !== 'purpose' && priority.stages.includes(task.stage))
    if (match) {
      const reason = match.id === 'C1'
        ? 'Короткое описание пригодится для приглашения. Двух предложений хватит для первого показа.'
        : priority.reason
      return { task: match, reason }
    }
  }

  return { task: fitting[0], reason: 'Это первый доступный шаг, на который сегодня хватит времени.' }
}

type PlanSource = { project: Project; answers: Assessment }

// В хранилище остаются только явные отметки. Остальные статусы задаёт анкета.
export function retainTaskStatuses(previous: PlanSource & { tasks: Task[] }, current: PlanSource): Task[] {
  return previous.tasks.filter(({ id }) => {
    const template = taskTemplates.find(task => task.id === id)
    if (!template) return false
    const { stage, platforms } = template
    if (platforms !== 'all' && !platforms.includes(current.project.platform)) return false
    if (stage === 'purpose') {
      return current.answers.blocker === 'purpose' && previous.project.goal === current.project.goal
    }
    return previous.answers.ready[stage] === current.answers.ready[stage]
  })
}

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
  const eligible = (status: Task['status']) => (template: TaskTemplate, index: number) =>
    tasks[index].status === status && template.requires.every(id => done.has(id))
  const next = chooseNext(templates.filter(eligible('pending')), answers, done.has(publication))
  const resumable = !next && templates.find(eligible('deferred'))

  return {
    tasks,
    percent: Math.round(done.size * 100 / tasks.length),
    ...(resumable && { resumable }),
    ...(next && { nextId: next.task.id, recommendation: next }),
  }
}) satisfies RoadmapGenerator
