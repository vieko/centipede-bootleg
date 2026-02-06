// src/stores/playerStore.ts

import { create } from 'zustand'
import { GRID_COLS, STARTING_LIVES } from '@/lib/constants'

export type PlayerStatus = 'alive' | 'dying' | 'respawning'

interface PlayerState {
  x: number
  y: number
  status: PlayerStatus
  lives: number
  invincibleUntil: number // timestamp (ms), 0 = not invincible

  // Actions
  setPosition: (x: number, y: number) => void
  kill: () => void
  respawn: () => void
  finishRespawn: () => void
  resetPlayer: () => void
}

// Spawn point: center-bottom of grid
const SPAWN_X = GRID_COLS / 2 // center of grid (15)
const SPAWN_Y = 28 // near bottom center

export const usePlayerStore = create<PlayerState>((set) => ({
  x: SPAWN_X,
  y: SPAWN_Y,
  status: 'alive',
  lives: STARTING_LIVES,
  invincibleUntil: 0,

  setPosition: (x, y) => set({ x, y }),

  kill: () =>
    set((state) => {
      if (state.status !== 'alive') return state
      return {
        status: 'dying',
        lives: state.lives - 1,
      }
    }),

  respawn: () =>
    set({
      status: 'respawning',
      x: SPAWN_X,
      y: SPAWN_Y,
      invincibleUntil: Date.now() + 2000, // 2 seconds of invincibility
    }),

  finishRespawn: () => set({ status: 'alive' }),

  resetPlayer: () =>
    set({
      x: SPAWN_X,
      y: SPAWN_Y,
      status: 'alive',
      lives: STARTING_LIVES,
      invincibleUntil: 0,
    }),
}))
