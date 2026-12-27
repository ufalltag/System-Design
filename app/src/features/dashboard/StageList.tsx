import { TaskRow } from '@/components/ui/task-row'
import { taskTemplates } from '@/data/task-templates'
import type { Platform, Task } from '@/domain/types'
import { readinessStages } from '@/features/onboarding/assessment'

interface StageListProps {
  currentId?: string
  platform: Platform
  tasks: Task[]
  onOpen: (id: string) => void
}

export function StageList({ currentId, platform, tasks, onOpen }: StageListProps) {
  const rows = tasks.map(task => ({
    ...taskTemplates.find(template => template.id === task.id)!,
    ...task,
  }))
  const stages = [['purpose', 'Цель проекта'], ...readinessStages(platform)]

  return (
    <section className="min-w-0" aria-label="План запуска">
      <h2 className="mb-4">План запуска</h2>
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {stages.map(([stage, label]) => {
          const group = rows.filter(task => task.stage === stage)
          if (!group.length) return null
          const done = group.filter(task => task.status === 'done').length
          return (
            <section key={stage}>
              <h3 className="flex items-center justify-between gap-2 bg-muted px-4 py-2 text-sm font-medium">
                {label}
                <span className="text-muted-foreground tabular-nums">{done} из {group.length}</span>
              </h3>
              <ul className="divide-y divide-border px-1">
                {group.map(task => (
                  <li key={task.id} aria-current={task.id === currentId ? 'step' : undefined}
                    className={task.id === currentId ? 'rounded-md bg-accent text-primary-hover' : undefined}>
                    {task.id === currentId && <span className="block px-3 pt-2 text-sm font-medium">Сегодня</span>}
                    <TaskRow task={task} onOpen={onOpen} />
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </section>
  )
}
