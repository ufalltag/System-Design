import { expectTypeOf, test } from 'vitest'
import type { Assessment, Project } from '@/domain/types'
import type { PersistedState, ProjectStore } from '@/store/types'

type Submission = Parameters<ProjectStore['submitAssessment']>[0]
type Draft = Parameters<ProjectStore['saveDraft']>[0]

test('черновик допускает неполные ответы и только четыре шага', () => {
  expectTypeOf({
    step: 2 as const,
    project: { name: 'Finance Tracker' },
    answers: { ready: { core: true } },
  }).toExtend<Draft>()
  expectTypeOf<5>().not.toExtend<Draft['step']>()
  expectTypeOf<Draft>().not.toExtend<Submission>()
})

test('анкета различает запланированный запуск и публикацию без пользователей', () => {
  type BeforeLaunch = {
    project: Project
    answers: Assessment & { ready: { publish: false } }
  }
  type Published = {
    project: Project
    answers: Omit<Assessment, 'targetDate'> & { ready: { publish: true } }
  }

  expectTypeOf<BeforeLaunch>().not.toExtend<Submission>()
  expectTypeOf<BeforeLaunch & { answers: { targetDate: string } }>().toExtend<Submission>()
  expectTypeOf<Published>().not.toExtend<Submission>()
  expectTypeOf<Published & { launchResult: { date: string; users: 0 } }>().toExtend<Submission>()
})

test('данные для сохранения отделены от демо и вычисляемого прогресса', () => {
  expectTypeOf<PersistedState>().not.toHaveProperty('demo')
  type Active = NonNullable<PersistedState['active']>
  expectTypeOf<Active>().not.toHaveProperty('percent')
  expectTypeOf<Active>().not.toHaveProperty('nextId')
})
