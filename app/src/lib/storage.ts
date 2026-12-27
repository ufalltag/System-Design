import type { PersistedState } from '@/store/types'
import { generateRoadmap } from '@/domain/roadmap'
import {
  blockers,
  platforms,
  durations,
  localDate,
  stepErrors,
  normalizeReadiness,
} from '@/features/onboarding/assessment'

function validDate(value: unknown) {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !value.startsWith('0000') &&
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  )
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDraft(value: unknown): boolean {
  if (!isRecord(value) || !isRecord(value.project) || !isRecord(value.answers)) return false
  const { step, project, answers, launchResult } = value
  const optionalText = (v: unknown) => v === undefined || typeof v === 'string'
  return (
    typeof step === 'number' &&
    [1, 2, 3, 4].includes(step) &&
    [
      project.name,
      project.goal,
      project.description,
      project.platform,
      answers.blocker,
      answers.detail,
      answers.targetDate,
    ].every(optionalText) &&
    (!project.platform || platforms.some(([id]) => id === project.platform)) &&
    (!answers.blocker || blockers.some(([id]) => id === answers.blocker)) &&
    (!answers.targetDate || validDate(answers.targetDate)) &&
    (answers.minutes === undefined || durations.some(([id]) => id === answers.minutes)) &&
    (answers.ready === undefined ||
      (isRecord(answers.ready) && Object.values(answers.ready).every((v) => typeof v === 'boolean'))) &&
    (launchResult === undefined ||
      (isRecord(launchResult) &&
        [launchResult.date, launchResult.url, launchResult.reflection].every(optionalText) &&
        (!launchResult.date || validDate(launchResult.date)) &&
        (launchResult.users === undefined || typeof launchResult.users === 'number')))
  )
}

export function checkHomeData(state: unknown): asserts state is PersistedState {
  if (!isRecord(state) || state.version !== 1) throw new Error('Неизвестный формат')
  const { draft, active } = state
  if (draft !== undefined && !isDraft(draft)) throw new Error('Некорректный черновик')
  if (
    active !== undefined &&
    (!isRecord(active) ||
      !isRecord(active.project) ||
      !isRecord(active.answers) ||
      !isDraft({ ...active, step: 1 }) ||
      typeof active.paused !== 'boolean' ||
      !isRecord(active.answers.ready) ||
      typeof active.answers.minutes !== 'number' ||
      typeof active.project.name !== 'string' ||
      typeof active.project.goal !== 'string' ||
      !Array.isArray(active.tasks) ||
      !active.tasks.every(
        (t) => typeof t?.id === 'string' && ['pending', 'deferred', 'done'].includes(t.status),
      ))
  )
    throw new Error('Некорректный проект')
  if (!active) return
  const { commitment } = active
  if (
    commitment !== undefined &&
    (!isRecord(commitment) ||
      !validDate(commitment.date) ||
      typeof commitment.sent !== 'boolean' ||
      typeof commitment.message !== 'string' ||
      !commitment.message.trim() ||
      (commitment.result !== undefined && commitment.result !== 'met' && commitment.result !== 'moved'))
  ) {
    throw new Error('Некорректное обещание')
  }
  const { project, answers, tasks, launchResult } = active as unknown as NonNullable<PersistedState['active']>
  const candidate = { project, answers, launchResult }
  if (
    Object.keys(normalizeReadiness()).some((key) => !Object.hasOwn(answers.ready, key)) ||
    !!launchResult !== answers.ready.publish ||
    (launchResult && (answers.targetDate !== undefined || answers.ready.user !== (launchResult.users > 0))) ||
    ([1, 3, 4] as const).some(
      (step) =>
        Object.keys(stepErrors({ ...candidate, step }, answers.ready.publish ? localDate() : '0001-01-01'))
          .length,
    )
  )
    throw new Error('Ошибка анкеты')
  const ids = new Set(generateRoadmap(project, answers, []).tasks.map((task) => task.id))
  if (!tasks.every((task) => ids.delete(task.id))) throw new Error('Ошибка списка задач')
}
