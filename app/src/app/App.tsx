import { useState } from 'react'
import { useStore } from 'zustand'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ProjectSummary } from '@/features/dashboard/ProjectSummary'
import { draftForEditing } from '@/features/onboarding/navigation'
import { Home } from '@/features/onboarding/Home'
import { ProjectStart } from '@/features/onboarding/ProjectStart'
import { DemoBar, screenAfterDemo } from './DemoBar'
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

  function leaveDemo() {
    state.exitDemo()
    navigate(screenAfterDemo(state.personal))
  }

  return (
    <>
      {demo && <DemoBar onExit={leaveDemo} />}
      {storageError && !demo && (
        <p role="alert" className="mx-auto max-w-form p-4 text-sm text-destructive">
          {storageError === 'read' ? 'Не удалось прочитать данные проекта.' : 'Браузер заблокировал сохранение.'}
          {' '}Изменения доступны только до перезагрузки страницы.
        </p>
      )}
      {screen === 'home' ? (
        <Home session={session} navigate={open} />
      ) : (
        <main key={demo ? 'demo' : 'personal'}
          className={`mx-auto grid w-full gap-6 px-4 py-8 ${screen === 'plan' ? 'max-w-project' : 'max-w-form'}`}>
          {(!demo || editing) && (
            <div className="flex flex-wrap justify-between gap-2">
              {!demo && (
                <Button variant="outline" onClick={() => navigate('home')}>
                  <ArrowLeft aria-hidden="true" />На главную
                </Button>
              )}
              {editing && session.active && (
                <Button variant="outline" onClick={() => navigate('plan')}>Открыть план</Button>
              )}
            </div>
          )}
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
