import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Modal } from '@/components/ui/modal'
import { checkHomeData } from '@/lib/storage'
import type { PersistedState } from '@/store/types'

interface Props {
  personal: PersistedState
  damaged: boolean
  replace: (data: PersistedState | null) => boolean
}
export function ProjectData({ personal, damaged, replace }: Props) {
  const [pending, setPending] = useState<PersistedState | null>()
  const [error, setError] = useState('')
  const hasData = !!(personal.active || personal.draft)
  function download() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(
      new Blob([JSON.stringify(personal, null, 2)], { type: 'application/json' }),
    )
    link.download = 'shipit.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  async function read(file: File) {
    setError('')
    try {
      const data: unknown = JSON.parse(await file.text())
      checkHomeData(data)
      if (!data.active && !data.draft) throw new Error()
      setPending(data)
    } catch {
      setError('Проверь формат и версию файла ShipIt. Данные не изменены.')
    }
  }
  return (
    <footer className="mx-auto max-w-project px-4 pb-8">
      <details open={damaged}>
        <summary className="min-h-11 cursor-pointer py-3 text-sm text-muted-foreground">
          Данные проекта
        </summary>
        <div className="grid gap-3 sm:flex sm:flex-wrap sm:items-center">
          {hasData && (
            <Button variant="outline" onClick={download}>
              Экспорт JSON
            </Button>
          )}
          <label className="grid min-w-0 gap-1 text-sm">
            Импорт JSON
            <input
              type="file"
              accept=".json,application/json"
              className="min-h-11 w-full min-w-0 cursor-pointer py-2 file:mr-2 file:font-medium"
              onChange={(e) => {
                const file = e.target.files?.[0]
                e.target.value = ''
                if (file) void read(file)
              }}
            />
          </label>
          {(hasData || damaged) && (
            <Button
              variant="outline"
              className="text-destructive"
              onClick={() => {
                setError('')
                setPending(null)
              }}
            >
              Сбросить проект
            </Button>
          )}
        </div>
        {error && (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        )}
      </details>
      {pending !== undefined && (
        <Modal
          title={pending ? 'Заменить данные проекта?' : 'Сбросить проект?'}
          close={() => setPending(undefined)}
        >
          <p>
            Текущий план, черновик, обещание и результат в этом браузере будут{' '}
            {pending ? 'заменены данными из файла' : 'удалены'}. Отменить это действие нельзя.
          </p>
          <Button variant="outline" onClick={() => setPending(undefined)}>
            Отмена
          </Button>
          <Button
            onClick={() => {
              if (!replace(pending))
                setError('Не удалось изменить данные в браузере. Исходная запись сохранена.')
              setPending(undefined)
            }}
          >
            {pending ? 'Заменить данные' : 'Удалить данные'}
          </Button>
        </Modal>
      )}
    </footer>
  )
}
