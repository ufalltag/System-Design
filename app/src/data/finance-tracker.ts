import type { AssessmentSubmission } from '@/store/types'

// Для каждого входа в демо создаём независимые ответы с актуальным сроком.
export function createFinanceTrackerDemo(today = new Date()): AssessmentSubmission {
  const deadline = new Date(today)
  deadline.setDate(deadline.getDate() + 7)
  const month = String(deadline.getMonth() + 1).padStart(2, '0')
  const day = String(deadline.getDate()).padStart(2, '0')

  return {
    project: {
      name: 'Finance Tracker',
      platform: 'web',
      description: 'Веб-приложение для записи покупок и просмотра расходов за неделю.',
      goal: 'Показать трекер другу и узнать, сможет ли он без подсказок добавить покупку и найти сумму расходов за неделю.',
    },
    answers: {
      ready: {
        core: true,
        test: true,
        design: true,
        copy: false,
        publish: false,
        user: false,
      },
      blocker: 'boring',
      minutes: 10,
      targetDate: `${deadline.getFullYear()}-${month}-${day}`,
    },
  }
}
