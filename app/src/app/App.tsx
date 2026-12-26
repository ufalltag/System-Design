import { ChevronDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useIntro } from '@/store/intro'

export function App() {
  const { expanded, toggle } = useIntro()

  return (
    <main className="mx-auto max-w-xl px-4 py-16 sm:py-24">
      <h1 className="text-[2rem]/10 font-semibold tracking-tight">ShipIt</h1>
      <p className="mt-2 text-muted-foreground">От работающего кода до первого пользователя</p>
      <Button
        className="mt-6"
        type="button"
        variant="outline"
        aria-expanded={expanded}
        aria-controls="intro"
        onClick={toggle}
      >
        Как это работает
        <ChevronDown aria-hidden="true" className={expanded ? 'rotate-180' : undefined} />
      </Button>
      <p id="intro" hidden={!expanded} className="mt-4 leading-6">
        Отметьте, что уже готово, и укажите, сколько времени у вас есть сегодня.
        ShipIt предложит следующий шаг к запуску и пример, с которого можно начать.
      </p>
    </main>
  )
}
