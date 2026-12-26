export type Platform = 'web' | 'ios' | 'android' | 'desktop' | 'bot' | 'other'
export type Stage = 'core' | 'test' | 'design' | 'copy' | 'publish' | 'user'
export type Blocker = 'order' | 'boring' | 'time' | 'technical' | 'audience' | 'purpose' | 'other'

export interface Project {
  name: string
  description?: string
  goal: string
  platform: Platform
}

// Все даты — календарные YYYY-MM-DD в часовом поясе пользователя.
export interface Assessment {
  ready: Record<Stage, boolean>
  blocker: Blocker
  detail?: string
  minutes: 10 | 15 | 30 | 60
  targetDate?: string
}

export interface TaskTemplate {
  id: string
  stage: Stage | 'purpose'
  platforms: Platform[] | 'all'
  title: string
  minutes: number
  steps: string[]
  example: string
  outcome: string
  requires: string[]
}

export interface Task {
  id: string
  status: 'pending' | 'done' | 'deferred'
}

export interface Roadmap {
  tasks: Task[]
  nextId?: string
  percent: number
}

export type RoadmapGenerator = (
  project: Project,
  answers: Assessment,
  previous: Task[],
) => Roadmap

export interface Commitment {
  date: string
  message: string
  sent: boolean
  result?: 'met' | 'moved'
}

export interface LaunchResult {
  date: string
  url?: string
  users: number
  reflection?: string
}
