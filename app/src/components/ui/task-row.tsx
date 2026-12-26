import { CheckCircle2, ChevronRight, Circle, Clock3 } from 'lucide-react'
import type { Task, TaskTemplate } from '@/domain/types'
import { cn } from '@/lib/utils'

const statuses = {
  pending: { icon: Circle, label: 'К выполнению' },
  deferred: { icon: Clock3, label: 'Отложено' },
  done: { icon: CheckCircle2, label: 'Выполнено' },
}

export interface TaskRowProps {
  task: Task & Pick<TaskTemplate, 'title' | 'minutes'>
  onOpen: (id: Task['id']) => void
  disabled?: boolean
}

export function TaskRow({ task, onOpen, disabled }: TaskRowProps) {
  const { icon: Icon, label } = statuses[task.status]

  return (
    <button
      type="button"
      onClick={() => onOpen(task.id)}
      disabled={disabled}
      className={cn(
        'flex min-h-11 w-full items-center gap-3 rounded-md px-3 py-2 text-left',
        'enabled:cursor-pointer enabled:hover:bg-muted enabled:active:bg-accent',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-50',
      )}
    >
      <Icon
        aria-hidden="true"
        className={cn('size-5 shrink-0', task.status === 'done' ? 'text-green-800' : 'text-muted-foreground')}
      />
      <span className="grid min-w-0 flex-1 gap-1 wrap-anywhere">
        <span className="font-medium">{task.title}</span>
        <span className="text-sm text-muted-foreground">{label} · {task.minutes} мин</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
    </button>
  )
}
