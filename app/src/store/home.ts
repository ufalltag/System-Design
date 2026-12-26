import { createStore } from 'zustand'
import type { AssessmentDraft, PersistedState, ProjectStore } from './types'

const key = 'shipit:v1'
type HomeStore = Pick<ProjectStore, 'personal' | 'storageError' | 'saveDraft'>

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

// Проверяем только данные, которые читает стартовый экран и его переходы.
function checkHomeData(state: unknown): asserts state is PersistedState {
  if (!isRecord(state) || state.version !== 1) throw new Error('Неизвестный формат')
  const { draft, active } = state
  if (draft !== undefined && (
    !isRecord(draft) || typeof draft.step !== 'number' || ![1, 2, 3, 4].includes(draft.step)
    || !isRecord(draft.project) || !isRecord(draft.answers)
    || [draft.project.name, draft.project.goal].some(v => v !== undefined && typeof v !== 'string')
  )) throw new Error('Некорректный черновик')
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
