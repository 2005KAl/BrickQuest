import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { LEVELS } from '../game/levels'

type AppScreen = 'home' | 'game'

interface GameStore {
  screen: AppScreen
  isPaused: boolean
  reducedMotion: boolean
  currentLevel: number
  highestUnlockedLevel: number
  completedLevels: number[]
  startGame: (level: number) => void
  completeLevel: (level: number) => void
  returnHome: () => void
  togglePause: () => void
  toggleReducedMotion: () => void
}

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      screen: 'home',
      isPaused: false,
      reducedMotion: false,
      currentLevel: 1,
      highestUnlockedLevel: 1,
      completedLevels: [],
      startGame: (level) =>
        set((state) =>
          Number.isInteger(level) &&
          level >= 1 &&
          level <= state.highestUnlockedLevel &&
          LEVELS.includes(level)
            ? { screen: 'game', currentLevel: level, isPaused: false }
            : state,
        ),
      completeLevel: (level) =>
        set((state) => {
          if (
            state.screen !== 'game' ||
            state.currentLevel !== level ||
            state.completedLevels.includes(level)
          ) {
            return state
          }

          return {
            completedLevels: [...state.completedLevels, level],
            highestUnlockedLevel: Math.min(
              LEVELS.length,
              Math.max(state.highestUnlockedLevel, level + 1),
            ),
          }
        }),
      returnHome: () => set({ screen: 'home', isPaused: false }),
      togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
      toggleReducedMotion: () =>
        set((state) => ({ reducedMotion: !state.reducedMotion })),
    }),
    {
      name: 'brick-breaker-quest-progress',
      partialize: (state) => ({
        currentLevel: state.currentLevel,
        highestUnlockedLevel: state.highestUnlockedLevel,
        completedLevels: state.completedLevels,
      }),
    },
  ),
)
