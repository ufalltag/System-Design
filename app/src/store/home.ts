import { createFinanceTrackerDemo } from '@/data/finance-tracker'
import { generateRoadmap, retainTaskStatuses } from '@/domain/roadmap'
import { createStore } from 'zustand'
import type { AssessmentDraft, PersistedState, ProjectSession, ProjectStore } from './types'

const key = 'shipit:v1'
type HomeStore = Pick<ProjectStore,
  'personal' | 'demo' | 'storageError' | 'saveDraft' | 'submitAssessment' |
  'setPaused' | 'setTaskStatus' | 'enterDemo' | 'exitDemo'
> & {
  confirmPurpose: () => void
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDraft(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.project) || !isRecord(value.answers)) return false
  const { step, project, answers, launchResult } = value
  const optionalText = (v: unknown) => v === undefined || typeof v === 'string'
  return typeof step === 'number' && [1, 2, 3, 4].includes(step)
    && [project.name, project.goal, project.description, project.platform,
      answers.blocker, answers.detail, answers.targetDate].every(optionalText)
    && (answers.minutes === undefined || typeof answers.minutes === 'number')
    && (answers.ready === undefined || (isRecord(answers.ready)
      && Object.values(answers.ready).every(v => typeof v === 'boolean')))
    && (launchResult === undefined || (isRecord(launchResult)
      && [launchResult.date, launchResult.url, launchResult.reflection].every(optionalText)
      && (launchResult.users === undefined || typeof launchResult.users === 'number')))
}

function checkHomeData(state: unknown): asserts state is PersistedState {
  if (!isRecord(state) || state.version !== 1) throw new Error('Неизвестный формат')
  const { draft, active } = state
  if (draft !== undefined && !isDraft(draft)) throw new Error('Некорректный черновик')
  if (active !== undefined && (
    !isRecord(active) || !isRecord(active.project) || !isRecord(active.answers)
    || !isDraft({ ...active, step: 1 }) || typeof active.paused !== 'boolean'
    || !isRecord(active.answers.ready) || typeof active.answers.minutes !== 'number'
    || typeof active.project.name !== 'string' || typeof active.project.goal !== 'string'
    || !Array.isArray(active.tasks) || !active.tasks.every(t =>
      typeof t?.id === 'string' && ['pending', 'deferred', 'done'].includes(t.status))
  )) throw new Error('Некорректный проект')
}

export function currentSession({ demo, personal }: HomeStore): ProjectSession {
  return demo ?? personal
}

export function createHomeStore(getStorage: () => Pick<Storage, 'getItem' | 'setItem'> = () => window.localStorage) {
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
