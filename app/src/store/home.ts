import { checkHomeData } from '@/lib/storage'
import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { generateRoadmap, retainTaskStatuses } from '@/domain/roadmap'
import { createStore } from 'zustand'
import type { AssessmentDraft, PersistedState, ProjectSession, ProjectStore } from './types'

const key = 'shipit:v1'
type HomeStore = ProjectStore & {
  importProject: (data: PersistedState) => boolean
  confirmPurpose: () => void
}

export function currentSession({ demo, personal }: HomeStore): ProjectSession {
  return demo ?? personal
}

export function createHomeStore(getStorage: () => Pick<Storage, 'getItem' | 'setItem'> & Partial<Pick<Storage, 'removeItem'>> = () => window.localStorage) {
  let personal: PersistedState = { version: 1 }
  let storageError: HomeStore['storageError'] = null
  try {
    const raw = getStorage().getItem(key)
    if (raw !== null) {
      const state: unknown = JSON.parse(raw)
      checkHomeData(state)
      personal = state
    }
  } catch {
    storageError = 'read'
  }

  return createStore<HomeStore>((set, get) => {
    function saveSession(session: ProjectSession) {
      if (get().demo) {
        set({ demo: session })
        return
      }

      const updated: PersistedState = { ...session, version: 1 }
      let error = get().storageError
      if (error !== 'read') {
        try {
          getStorage().setItem(key, JSON.stringify(updated))
          error = null
        } catch {
          error = 'write'
        }
      }
      set({ personal: updated, storageError: error })
    }

    return {
      personal,
      storageError,
      demo: null,
      enterDemo() {
        set({ demo: { active: { ...createFinanceTrackerDemo(), paused: false, tasks: [] } } })
      },
      exitDemo() {
        set({ demo: null })
      },
      saveDraft(draft: AssessmentDraft) {
        saveSession({ ...currentSession(get()), draft })
      },
      setPaused(paused) {
        const session = currentSession(get())
        const { active } = session
        if (!active || active.paused === paused) return
        saveSession({ ...session, active: { ...active, paused } })
      },
      setTaskStatus(id, status) {
        const session = currentSession(get())
        const { active } = session
        if (!active || active.paused) return
        const plan = generateRoadmap(active.project, active.answers, active.tasks)
        const current = plan.tasks.find(task => task.id === id)
        if (!current || current.status === status) return
        const tasks = active.tasks.filter(task => task.id !== id)
        tasks.push({ id, status })
        saveSession({ ...session, active: { ...active, tasks } })
      },
      saveCommitment(commitment) {
        const session = currentSession(get())
        if (session.active) saveSession({ ...session, active: { ...session.active, commitment } })
      },
      saveLaunchResult(launchResult) {
        const session = currentSession(get())
        const { active, draft } = session
        if (!active) return
        const ready = { publish: true, user: launchResult.users > 0 }
        const answers = { ...active.answers, ready: { ...active.answers.ready, ...ready } }
        delete answers.targetDate
        const tasks = retainTaskStatuses(active, { project: active.project, answers })
          .filter(({ id }) => !id.startsWith('P-') && !(id.startsWith('U') && (ready.user || id === 'U3')))
        const updated = { ...session, active: { ...active, answers, tasks, launchResult } }
        if (draft && draft.project.platform === active.project.platform) {
          const edited = { ...draft.answers, ready: { ...draft.answers.ready, ...ready } }
          delete edited.targetDate
          updated.draft = { ...draft, answers: edited, launchResult }
        }
        saveSession(updated)
      },
      importProject(data) {
        if (get().demo) return false
        try {
          checkHomeData(data)
          getStorage().setItem(key, JSON.stringify(data))
          set({ personal: data, storageError: null })
          return true
        } catch {
          return false
        }
      },
      resetProject() {
        if (get().demo) return
        try {
          const storage = getStorage()
          if (!storage.removeItem) throw new Error('Хранилище недоступно')
          storage.removeItem(key)
          set({ personal: { version: 1 }, storageError: null })
        } catch {
          set({ storageError: get().storageError ?? 'write' })
        }
      },
      confirmPurpose() {
        get().setTaskStatus('G', 'done')
      },
      submitAssessment({ project, answers, launchResult }) {
        const previous = currentSession(get()).active
        const tasks = previous ? retainTaskStatuses(previous, { project, answers }) : []
        saveSession({
          active: {
            project,
            answers,
            ...(launchResult && { launchResult }),
            paused: previous?.paused ?? false,
            ...(previous?.commitment && { commitment: previous.commitment }),
            tasks,
          },
        })
      },
    }
  })
}
