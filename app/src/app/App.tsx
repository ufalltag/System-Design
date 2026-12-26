import { ChevronDown, Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useIntro } from '@/store/intro'

export function App() {
  const { expanded, toggle } = useIntro()

  return (
    <main className="mx-auto max-w-form px-4 py-12 sm:py-24">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-lg bg-primary text-primary-foreground">
          <Send aria-hidden="true" className="size-5" />
        </span>
        <h1>ShipIt</h1>
      </div>
      <p className="mt-4 text-muted-foreground">От работающего кода до первого пользователя</p>
      <Button
        className="mt-6"
        aria-expanded={expanded}
        aria-controls="intro"
        onClick={toggle}
      >
        Как это работает
        <ChevronDown aria-hidden="true" className={expanded ? 'rotate-180' : undefined} />
      </Button>
      <p id="intro" hidden={!expanded} className="mt-4 rounded-lg border border-border bg-card p-4">
        Отметьте, что уже готово, и укажите, сколько времени у вас есть сегодня.
        ShipIt предложит следующий шаг к запуску и пример, с которого можно начать.
      </p>
    </main>
  )
}
