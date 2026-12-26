import { createStore } from 'zustand'
import type { AssessmentDraft, PersistedState, ProjectStore } from './types'

const key = 'shipit:v1'
type HomeStore = Pick<ProjectStore, 'personal' | 'storageError' | 'saveDraft'>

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
    || typeof active.project.name !== 'string' || typeof active.project.goal !== 'string'
    || !Array.isArray(active.tasks) || !active.tasks.every(t =>
      typeof t?.id === 'string' && ['pending', 'deferred', 'done'].includes(t.status))
  )) throw new Error('Некорректный проект')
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

  return createStore<HomeStore>((set, get) => ({
    personal,
    storageError,
    saveDraft(draft: AssessmentDraft) {
      const updated = { ...get().personal, draft }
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
    },
  }))
}
