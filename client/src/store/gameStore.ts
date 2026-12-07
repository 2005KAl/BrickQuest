import { create } from 'zustand'

type AppScreen = 'home' | 'game'

interface GameStore {
  screen: AppScreen
  isPaused: boolean
  reducedMotion: boolean
  startGame: () => void
  returnHome: () => void
  togglePause: () => void
  toggleReducedMotion: () => void
}

export const useGameStore = create<GameStore>((set) => ({
  screen: 'home',
  isPaused: false,
  reducedMotion: false,
  startGame: () => set({ screen: 'game', isPaused: false }),
  returnHome: () => set({ screen: 'home', isPaused: false }),
  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
  toggleReducedMotion: () =>
    set((state) => ({ reducedMotion: !state.reducedMotion })),
}))
