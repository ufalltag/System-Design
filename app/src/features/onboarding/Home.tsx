import flight from './flight.svg'
import { ArrowRight, ChevronDown, CirclePlay, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useIntro } from '@/store/intro'
import type { ProjectSession } from '@/store/types'

export function homeAction({ draft, active }: ProjectSession) {
  if (draft) return {
    screen: 'draft', label: 'Продолжить анкету',
    title: draft.project.name?.trim() || 'Твой проект',
    detail: `Шаг ${draft.step} из 4. Продолжи с того места, где остановился.`,
  } as const
  if (active) return {
    screen: 'plan', label: 'Открыть план', title: active.project.name,
    detail: active.paused ? 'Проект на паузе. План сохранён.' : active.project.goal,
  } as const
  return {
    screen: 'draft', label: 'Составить план запуска', title: 'Доведи свой проект до запуска',
    detail: 'Отметь, что уже готово и сколько времени есть сегодня. ShipIt подберёт следующий шаг к первому пользователю.',
  } as const
}

interface HomeProps {
  saved?: boolean
  session: ProjectSession
  navigate: (screen: 'draft' | 'plan' | 'demo') => void
}

export function Home({ session, navigate, saved }: HomeProps) {
  const { expanded, toggle } = useIntro()
  const action = homeAction(session)
  return (
    <div className="mx-auto max-w-project px-4 sm:px-8">
      <header className="flex items-center justify-between gap-4 py-4 sm:py-6">
        <span className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <span className="grid size-8 place-items-center rounded-md bg-primary text-primary-foreground">
            <Send aria-hidden="true" size={17} />
          </span>
          ShipIt
        </span>
        <button type="button" className="flex min-h-11 cursor-pointer items-center gap-1 rounded-md text-sm text-muted-foreground hover:text-foreground"
          aria-expanded={expanded} aria-controls="intro" onClick={toggle}>
          Как это работает
          <ChevronDown aria-hidden="true" size={16} className={expanded ? 'rotate-180' : undefined} />
        </button>
      </header>
      <p id="intro" hidden={!expanded} className="ml-auto max-w-form rounded-lg border border-border bg-card p-4 text-sm">
        Заполни короткую анкету о проекте. Выбери задачу из плана, выполни её по инструкции
        и договорись с другом о дате показа. Демо можно попробовать без заполнения анкеты.
      </p>
      <main className="mx-auto flex max-w-form flex-col items-center pb-12 pt-[8vh] text-center">
        <img src={flight} alt="" width="360" height="160" className="mb-6 max-w-full" />
        <h1 className="max-w-full text-balance">{action.title}</h1>
        {saved ? (
          <p role="status" className="mt-4 text-success">Анкета сохранена в этом браузере.</p>
        ) : (
          <p className="mt-4 max-w-md text-pretty text-muted-foreground">{action.detail}</p>
        )}
        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-2 sm:flex-row sm:items-center sm:gap-6">
          <Button onClick={() => navigate(action.screen)}>
            {action.label}<ArrowRight aria-hidden="true" />
          </Button>
          <button type="button" onClick={() => navigate('demo')}
            className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md text-sm font-medium hover:text-primary-hover">
            <CirclePlay size={18} aria-hidden="true" />Попробовать демо
          </button>
        </div>
      </main>
    </div>
  )
}
