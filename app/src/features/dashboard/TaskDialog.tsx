import { useEffect, useId, useRef, useState } from 'react'
import { Clock3, Copy, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Task, TaskTemplate } from '@/domain/types'
import type { ProjectStore } from '@/store/types'

interface TaskDialogProps {
  task: TaskTemplate & Task
  paused: boolean
  isDemo?: boolean
  onClose: () => void
  onTaskStatus: ProjectStore['setTaskStatus']
}

function TemplateExample({ example }: { example: string }) {
  const text = useRef<HTMLParagraphElement>(null)
  const [message, setMessage] = useState('')

  async function copy() {
    try {
      await navigator.clipboard.writeText(example)
      setMessage('Скопировано')
    } catch {
      if (!text.current) return
      window.getSelection()?.selectAllChildren(text.current)
      setMessage('Скопируй выделенный текст вручную.')
    }
  }

  return (
    <section className="grid gap-2 rounded-md bg-muted p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-medium">Шаблон</h3>
        <Button variant="outline" onClick={copy}><Copy aria-hidden="true" />Скопировать</Button>
      </div>
      <p ref={text} className="select-text wrap-anywhere">{example}</p>
      <span role="status" className="text-sm text-muted-foreground empty:hidden">{message}</span>
    </section>
  )
}

export function TaskDialog({ task, paused, isDemo, onClose, onTaskStatus }: TaskDialogProps) {
  const titleId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { dialog.current?.showModal() }, [])

  function change(status: Task['status']) {
    dialog.current?.close()
    onTaskStatus(task.id, status)
  }

  return (
    <dialog ref={dialog} onClose={onClose} aria-labelledby={titleId}
      className="m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-form rounded-lg bg-card text-foreground backdrop:bg-black/35">
      <div className="grid max-h-[90dvh] grid-rows-[auto_minmax(0,1fr)_auto]">
        <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
          <div className="grid gap-1 text-sm font-medium text-primary-hover">
            {isDemo && <p>Демо · данные не сохраняются</p>}
            <p className="flex items-center gap-2">
              <Clock3 size={16} aria-hidden="true" />{task.minutes} мин
            </p>
          </div>
          <Button variant="outline" className="w-11 p-0" aria-label="Закрыть" onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" />
          </Button>
        </header>
        <div tabIndex={0} role="region" aria-label="Инструкция" className="grid gap-4 overflow-y-auto overscroll-contain p-4 outline-offset-[-3px] sm:p-6">
          <h2 id={titleId}>{task.title}</h2>
          <div>
            <h3 className="mb-1 text-sm font-medium">Ожидаемый результат</h3>
            <p>{task.outcome}</p>
          </div>
          <ol className="grid list-decimal gap-2 pl-5 marker:font-medium marker:text-primary-hover">
            {task.steps.map(step => <li key={step}>{step}</li>)}
          </ol>
          <TemplateExample example={task.example} />
        </div>
        <footer className="grid gap-2 border-t border-border p-4 sm:flex sm:justify-end">
          {paused ? <p className="text-sm text-muted-foreground">Проект на паузе</p> : task.status === 'pending' ? (
            <>
              <Button onClick={() => change('done')}>Выполнено</Button>
              <Button variant="outline" onClick={() => change('deferred')}>Отложить</Button>
            </>
          ) : (
            <Button onClick={() => change('pending')}>
              {task.status === 'done' ? 'Отменить выполнение' : 'Вернуть в план'}
            </Button>
          )}
        </footer>
      </div>
    </dialog>
  )
}
