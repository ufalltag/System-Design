import { useState } from 'react'
import { useStore } from 'zustand'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { ProjectSummary } from '@/features/onboarding/ProjectSummary'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { draftForEditing } from '@/features/onboarding/navigation'
import { Home } from '@/features/onboarding/Home'
import { ProjectStart } from '@/features/onboarding/ProjectStart'
import { createHomeStore } from '@/store/home'

type Screen = 'home' | 'draft' | 'plan' | 'demo'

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

export function App() {
  const [store] = useState(createHomeStore)
  const { personal, storageError, saveDraft, submitAssessment, setPaused, confirmPurpose, setTaskStatus } = useStore(store)
  const [screen, navigate] = useState<Screen>('home')

  return (
    <>
      {storageError && screen !== 'demo' && (
        <p role="alert" className="mx-auto max-w-form p-4 text-sm text-destructive">
          {storageError === 'read' ? 'Не удалось прочитать данные проекта.' : 'Браузер заблокировал сохранение.'}
          {' '}Изменения доступны только до перезагрузки страницы.
        </p>
      )}
      {screen === 'home' ? (
        <Home session={personal} navigate={navigate} />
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
            <ProjectStart draft={draftForEditing(personal)} onSave={saveDraft} onFinish={submission => {
              submitAssessment(submission)
              navigate('plan')
            }} />
          )}
          {screen === 'plan' && personal.active && (
            <ProjectSummary active={personal.active} editing={!!personal.draft}
              onEdit={() => navigate('draft')} onPauseChange={setPaused} onConfirmPurpose={confirmPurpose}
              onTaskStatus={setTaskStatus} />
          )}
          {screen === 'demo' && <Demo />}
        </main>
      )}
    </>
  )
}
