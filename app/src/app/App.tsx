import { useState } from 'react'
import { useStore } from 'zustand'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProjectSummary } from '@/features/dashboard/ProjectSummary'
import { draftForEditing } from '@/features/onboarding/navigation'
import { Home } from '@/features/onboarding/Home'
import { ProjectStart } from '@/features/onboarding/ProjectStart'
import { createHomeStore, currentSession } from '@/store/home'

type Screen = 'home' | 'draft' | 'plan' | 'result'

export function App() {
  const [store] = useState(createHomeStore)
  const state = useStore(store)
  const { demo, storageError, saveDraft, submitAssessment, setPaused, confirmPurpose, setTaskStatus } = state
  const session = currentSession(state)
  const [screen, navigate] = useState<Screen>('home')

  const editing = screen === 'draft' || screen === 'result'

  function open(target: 'plan' | 'draft' | 'demo') {
    if (target === 'demo') {
      state.enterDemo()
      navigate('plan')
    } else {
      navigate(target)
    }
  }

  function goHome() {
    if (demo) state.exitDemo()
    navigate('home')
  }

  return (
    <>
      {storageError && !demo && (
        <p role="alert" className="mx-auto max-w-form p-4 text-sm text-destructive">
          {storageError === 'read' ? 'Не удалось прочитать данные проекта.' : 'Браузер заблокировал сохранение.'}
          {' '}Изменения доступны только до перезагрузки страницы.
        </p>
      )}
      {screen === 'home' ? (
        <Home session={session} navigate={open} />
      ) : (
        <main className={`mx-auto grid w-full gap-6 px-4 py-8 ${screen === 'plan' ? 'max-w-project' : 'max-w-form'}`}>
          {demo && (
            <p className="sticky top-0 z-10 rounded-md bg-accent px-3 py-2 text-center text-sm font-medium text-primary-hover">
              Демо · изменения не сохраняются
            </p>
          )}
          <div className="flex flex-wrap justify-between gap-2">
            <Button variant="outline" onClick={goHome}>
              <ArrowLeft aria-hidden="true" />
              {demo ? 'Выйти из демо' : 'На главную'}
            </Button>
            {editing && session.active && (
              <Button variant="outline" onClick={() => navigate('plan')}>Открыть план</Button>
            )}
          </div>
          {editing && (
            <ProjectStart draft={draftForEditing(session, screen === 'result' ? 'result' : undefined)} onSave={saveDraft} onFinish={submission => {
              submitAssessment(submission)
              navigate('plan')
            }} />
          )}
          {screen === 'plan' && session.active && (
            <ProjectSummary isDemo={!!demo} active={session.active} editing={!!session.draft}
              onEdit={mode => navigate(mode ?? 'draft')} onPauseChange={setPaused} onConfirmPurpose={confirmPurpose}
              onTaskStatus={setTaskStatus} />
          )}
        </main>
      )}
    </>
  )
}
