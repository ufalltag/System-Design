import { useState } from 'react'
import { useStore } from 'zustand'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Progress } from '@/components/ui/progress'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { Home } from '@/features/onboarding/Home'
import { ProjectStart } from '@/features/onboarding/ProjectStart'
import { createHomeStore } from '@/store/home'
import type { ProjectState } from '@/store/types'

type Screen = 'home' | 'saved' | 'draft' | 'plan' | 'demo'

function Demo() {
  const [{ project, answers }] = useState(createFinanceTrackerDemo)
  return (
    <section className="grid gap-4">
      <p className="text-sm font-medium text-primary-hover">Демо · данные не сохраняются</p>
      <h1>{project.name}</h1>
      <p className="text-muted-foreground">{project.goal}</p>
      <div className="grid gap-4 rounded-lg border border-border bg-card p-6">
        <p className="text-sm text-muted-foreground">Задача на сегодня · {answers.minutes} мин</p>
        <h2>Описать продукт в двух предложениях</h2>
        <p>Приложение уже работает. Подготовь сообщение для первого пользователя.</p>
        <Field label="Что умеет твой проект?" defaultValue="Finance Tracker помогает увидеть расходы за неделю." />
        <Field label="Что попросишь попробовать?" defaultValue="Добавь покупку и расскажи, легко ли найти итог за неделю." />
      </div>
    </section>
  )
}

function PlanSummary({ active }: { active: ProjectState }) {
  return (
    <section className="grid gap-4">
      <h1>{active.project.name}</h1>
      <p>{active.project.goal}</p>
      {active.paused && <p>Проект на паузе</p>}
      <Progress completed={active.tasks.filter(task => task.status === 'done').length}
        total={active.tasks.length} />
    </section>
  )
}

export function App() {
  const [store] = useState(createHomeStore)
  const { personal, storageError, saveDraft } = useStore(store)
  const [screen, navigate] = useState<Screen>('home')

  return (
    <>
      {storageError && screen !== 'demo' && (
        <p role="alert" className="mx-auto max-w-form p-4 text-sm text-destructive">
          {storageError === 'read' ? 'Не удалось прочитать данные проекта.' : 'Браузер заблокировал сохранение.'}
          {' '}Изменения доступны только до перезагрузки страницы.
        </p>
      )}
      {screen === 'home' || screen === 'saved' ? (
        <Home session={personal} navigate={navigate} saved={screen === 'saved' && !storageError} />
      ) : (
        <main className="mx-auto grid max-w-form gap-6 px-4 py-8">
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="outline" onClick={() => navigate('home')}>
              <ArrowLeft aria-hidden="true" />
              {screen === 'demo' ? 'Выйти из демо' : 'На главную'}
            </Button>
            {screen === 'draft' && personal.active && (
              <Button variant="outline" onClick={() => navigate('plan')}>Открыть план</Button>
            )}
          </div>
          {screen === 'draft' && (
            <ProjectStart draft={personal.draft} onSave={saveDraft} onFinish={() => navigate('saved')} />
          )}
          {screen === 'plan' && personal.active && <PlanSummary active={personal.active} />}
          {screen === 'demo' && <Demo />}
        </main>
      )}
    </>
  )
}
