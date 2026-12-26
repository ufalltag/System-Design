import type { Assessment, Blocker, Platform, Stage } from '@/domain/types'
import type { AssessmentDraft } from '@/store/types'

export const titles = {
  1: 'О проекте',
  2: 'Что уже готово?',
  3: 'Что мешает запуску?',
  4: 'Время и дата запуска',
}

export const platforms: [Platform, string][] = [
  ['web', 'Web'], ['ios', 'iOS'], ['android', 'Android'],
  ['desktop', 'Desktop'], ['bot', 'Бот'], ['other', 'Другое'],
]

export function selectPlatform(draft: AssessmentDraft, platform: Platform): AssessmentDraft {
  const { project, answers } = draft
  if (project.platform === platform) return draft

  const updated = { ...draft, project: { ...project, platform } }
  if (project.platform && (answers.ready?.publish || draft.launchResult)) {
    updated.answers = { ...answers, ready: { ...answers.ready, publish: false } }
    delete updated.launchResult
  }
  return updated
}

export function normalizeProject(project: AssessmentDraft['project']) {
  const description = project.description?.trim()
  return {
    name: project.name?.trim(),
    goal: project.goal?.trim(),
    platform: project.platform,
    ...(description ? { description } : {}),
  }
}

export const stages: [Stage, string, string][] = [
  ['core', 'Основная функция', 'Можно пройти главный сценарий от начала до конца.'],
  ['test', 'Проверка', 'Ты проверил первый запуск и обработку ошибок.'],
  ['design', 'Оформление', 'Главный экран готов, есть скриншот для показа.'],
  ['copy', 'Описание', 'Есть короткий текст о проекте и инструкция по запуску.'],
  ['publish', 'Публикация', 'Другой человек может открыть или установить продукт.'],
  ['user', 'Первый пользователь', 'Кто-то уже попробовал продукт, даже в закрытом тесте.'],
]

export const blockers: [Blocker, string][] = [
  ['order', 'Не знаю, с чего продолжить'],
  ['boring', 'Остались скучные задачи'],
  ['time', 'Мало времени'],
  ['technical', 'Застрял на технической проблеме'],
  ['audience', 'Некому показать проект'],
  ['purpose', 'Не вижу смысла продолжать'],
  ['other', 'Другое'],
]

export const durations: [Assessment['minutes'], string][] = [
  [10, '10 мин'], [15, '15 мин'], [30, '30 мин'], [60, '60 мин'],
]

export function localDate(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

type Errors = Partial<Record<'name' | 'goal' | 'platform' | 'blocker' | 'minutes' | 'date' | 'users', string>>

export function stepErrors({ step, project, answers, launchResult }: AssessmentDraft, today: string) {
  const errors: Errors = {}
  if (step === 1) {
    if (!project.name?.trim()) errors.name = 'Введи название проекта'
    if (!project.goal?.trim()) errors.goal = 'Укажи цель проекта'
    if (!platforms.some(([key]) => key === project.platform)) errors.platform = 'Выбери платформу'
  }
  if (step === 3 && !blockers.some(([key]) => key === answers.blocker)) errors.blocker = 'Выбери одно препятствие'
  if (step === 4) {
    if (!durations.some(([key]) => key === answers.minutes)) errors.minutes = 'Выбери время на день'
    const published = answers.ready?.publish
    const date = published ? launchResult?.date : answers.targetDate
    if (!date) errors.date = 'Укажи дату запуска'
    else if (!Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
      errors.date = 'Проверь дату запуска'
    } else if (published && date > today) errors.date = 'Выбери сегодня или прошедшую дату'
    else if (!published && date < today) errors.date = 'Выбери сегодня или будущую дату'
    if (published) {
      const users = launchResult?.users
      if (users === undefined || !Number.isSafeInteger(users) || users < 0) {
        errors.users = 'Введи целое число от нуля'
      } else if (answers.ready?.user && users === 0) {
        errors.users = 'Ты отметил первого пользователя. Укажи хотя бы одного или исправь шаг 2.'
      }
    }
  }
  return errors
}
