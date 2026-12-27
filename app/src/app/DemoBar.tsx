import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { ProjectSession } from '@/store/types'

export function screenAfterDemo({ active, draft }: ProjectSession) {
  if (active) return 'plan'
  return draft ? 'draft' : 'home'
}

export function DemoBar({ onExit }: { onExit: () => void }) {
  return (
    <aside data-demo-bar="" aria-label="Деморежим" className="sticky top-0 z-10 border-b border-border bg-accent">
      <div className="mx-auto flex max-w-project items-center justify-between gap-3 px-4 py-2">
        <p className="text-sm font-medium text-primary-hover">Демо · данные не сохраняются</p>
        <Button variant="outline" className="shrink-0 px-3" onClick={onExit}>
          <ArrowLeft aria-hidden="true" />Выйти из демо
        </Button>
      </div>
    </aside>
  )
}
