import type { Assessment, Commitment, LaunchResult, Project, Task } from '@/domain/types'

export interface AssessmentDraft {
  step: 1 | 2 | 3 | 4
  project: Partial<Project>
  answers: Partial<Omit<Assessment, 'ready'>> & {
    ready?: Partial<Assessment['ready']>
  }
  launchResult?: Partial<LaunchResult>
}

// При отправке анкеты нужен либо срок, либо результат состоявшегося запуска.
export type AssessmentSubmission = {
  project: Project
} & (
  | {
      answers: Assessment & { ready: { publish: false }; targetDate: string }
      launchResult?: never
    }
  | {
      answers: Assessment & { ready: { publish: true }; targetDate?: never }
      launchResult: LaunchResult
    }
)

export interface ProjectState {
  project: Project
  answers: Assessment
  tasks: Task[]
  paused: boolean
  commitment?: Commitment
  launchResult?: LaunchResult
}

// При редактировании черновик может существовать вместе с действующим планом.
export interface ProjectSession {
  draft?: AssessmentDraft
  active?: ProjectState
}

export interface PersistedState extends ProjectSession {
  version: 1
}

export interface ProjectStore {
  personal: PersistedState
  demo: ProjectSession | null
  storageError: 'read' | 'write' | null

  saveDraft: (draft: AssessmentDraft) => void
  submitAssessment: (submission: AssessmentSubmission) => void
  setTaskStatus: (id: Task['id'], status: Task['status']) => void
  setPaused: (paused: boolean) => void
  saveCommitment: (commitment: Commitment) => void
  saveLaunchResult: (result: LaunchResult) => void
  resetProject: () => void
  enterDemo: () => void
  exitDemo: () => void
}
