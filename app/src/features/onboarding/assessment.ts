import type { Assessment, Blocker, Platform, Stage } from '@/domain/types'
import type { AssessmentDraft } from '@/store/types'

export const titles = {
  1: 'О проекте',
  2: 'Что уже готово?',
  3: 'Что мешает сейчас?',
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

const publicationExamples: Record<Platform, string> = {
  web: 'Сайт открывается по ссылке в приватном окне.',
  ios: 'Тестировщик может установить сборку на iPhone или iPad.',
  android: 'Тестировщик может установить сборку на Android.',
  desktop: 'Приложение можно скачать и запустить на другом компьютере.',
  bot: 'Бот отвечает на первую команду с другого аккаунта.',
  other: 'Другой человек может запустить продукт по инструкции.',
}

export function readinessStages(platform: Platform = 'other'): [Stage, string, string][] {
  return [
    ['core', 'Основная функция', 'Человек может сам выполнить главную задачу от начала до конца.'],
    ['test', 'Проверка', 'Ты проверил первый запуск и убедился, что ошибку ввода можно исправить.'],
    ['design', 'Оформление', 'Главный экран готов, есть скриншот для показа.'],
    ['copy', 'Описание', 'Есть короткое объяснение пользы и инструкция для первого запуска.'],
    ['publish', 'Публикация', publicationExamples[platform] ?? publicationExamples.other],
    ['user', 'Первый пользователь', 'Кто-то сам попробовал основную функцию, хотя бы в закрытом тесте.'],
  ]
}

export function normalizeReadiness(ready: Partial<Assessment['ready']> = {}): Assessment['ready'] {
  return {
    core: ready.core ?? false,
    test: ready.test ?? false,
    design: ready.design ?? false,
    copy: ready.copy ?? false,
    publish: ready.publish ?? false,
    user: ready.user ?? false,
  }
}

export const blockers: [Blocker, string][] = [
  ['order', 'Не знаю, что делать дальше'],
  ['boring', 'Остались скучные задачи'],
  ['time', 'Мало времени'],
  ['technical', 'Не получается решить техническую проблему'],
  ['audience', 'Некому показать проект'],
  ['purpose', 'Не вижу смысла продолжать'],
  ['other', 'Другое'],
]

export function normalizeBlocker({ detail, ...answers }: AssessmentDraft['answers']) {
  const explanation = answers.blocker === 'other' ? detail?.trim() : undefined
  return explanation ? { ...answers, detail: explanation } : answers
}

export const durations: [Assessment['minutes'], string][] = [
  [10, '10 мин'], [15, '15 мин'], [30, '30 мин'], [60, '60 мин'],
]

export function localDate(date = new Date()) {
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

function isProjectUrl(value: string) {
  if (!/^https?:\/\/[^/\s]/i.test(value)) return false
  try {
    return Boolean(new URL(value).hostname)
  } catch {
    return false
  }
}

// До завершения шага сохраняем оба варианта, чтобы можно было вернуться к шагу 2.
export function normalizeSchedule(draft: AssessmentDraft): AssessmentDraft {
  const answers = { ...draft.answers }
  const updated = { ...draft, answers }
  if (!answers.ready?.publish) {
    delete updated.launchResult
    return updated
  }

  delete answers.targetDate
  const result = draft.launchResult
  if (result) {
    const url = result.url?.trim()
    const reflection = result.reflection?.trim()
    updated.launchResult = {
      date: result.date,
      users: result.users,
      ...(url && { url }),
      ...(reflection && { reflection }),
    }
    if (result.users !== undefined) answers.ready = { ...answers.ready, user: result.users > 0 }
  }
  return updated
}

type Errors = Partial<Record<'name' | 'goal' | 'platform' | 'blocker' | 'minutes' | 'date' | 'users' | 'url', string>>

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
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000')
      || !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date) {
      errors.date = 'Проверь дату запуска'
    } else if (published && date > today) errors.date = 'Выбери сегодня или прошедшую дату'
    else if (!published && date < today) errors.date = 'Выбери сегодня или будущую дату'
    if (published) {
      const url = launchResult?.url?.trim()
      if (url && !isProjectUrl(url)) errors.url = 'Укажи полную ссылку с https:// или http://'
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
