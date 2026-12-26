import { create } from 'zustand'

export const useIntro = create<{
  expanded: boolean
  toggle: () => void
}>((set) => ({
  expanded: false,
  toggle: () => set(({ expanded }) => ({ expanded: !expanded })),
}))
