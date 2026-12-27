import { useEffect, useId, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { TaskRow } from '@/components/ui/task-row'
import { taskTemplates } from '@/data/task-templates'
import type { Platform, Task } from '@/domain/types'
import { readinessStages } from '@/features/onboarding/assessment'

interface StageListProps {
  currentId?: string
  platform: Platform
  tasks: Task[]
  paused: boolean
  onUndo: (id: string) => void
}

export function StageList({ currentId, platform, tasks, paused, onUndo }: StageListProps) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const [selectedId, select] = useState<string>()
  const rows = tasks.map(task => ({
    ...taskTemplates.find(template => template.id === task.id)!,
    ...task,
  }))
  const selected = rows.find(row => row.id === selectedId)
  const stages = [['purpose', 'Цель проекта'], ...readinessStages(platform)]

  useEffect(() => {
    if (selectedId) dialog.current?.showModal()
  }, [selectedId])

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
                    <TaskRow task={task} onOpen={select} />
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
      <dialog ref={dialog} onClose={() => select(undefined)} aria-labelledby={titleId}
        className="m-auto w-[calc(100%-2rem)] max-w-form rounded-lg bg-card p-5 text-foreground backdrop:bg-black/35">
        {selected && (
          <div className="grid gap-4">
            <h2 id={titleId}>{selected.title}</h2>
            <p className="text-sm text-muted-foreground">{selected.minutes} мин</p>
            <p>{selected.outcome}</p>
            <ol className="grid list-decimal gap-2 pl-5">
              {selected.steps.map(step => <li key={step}>{step}</li>)}
            </ol>
            <div className="grid gap-2 sm:flex sm:justify-end">
              <Button variant="outline" onClick={() => dialog.current?.close()}>Закрыть</Button>
              {!paused && selected.status === 'done' && (
                <Button onClick={() => {
                  dialog.current?.close()
                  onUndo(selected.id)
                }}>Отменить выполнение</Button>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  )
}
