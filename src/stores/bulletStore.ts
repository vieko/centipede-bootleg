// src/stores/bulletStore.ts

import { create } from 'zustand'

interface BulletState {
  active: boolean
  x: number
  y: number

  // Actions
  fire: (x: number, y: number) => void
  setPosition: (x: number, y: number) => void
  deactivate: () => void
  reset: () => void
}

export const useBulletStore = create<BulletState>((set, get) => ({
  active: false,
  x: 0,
  y: 0,

  fire: (x, y) => {
    if (get().active) return // only one bullet at a time
    set({ active: true, x, y })
  },

  setPosition: (x, y) => set({ x, y }),

  deactivate: () => set({ active: false, x: 0, y: 0 }),

  reset: () => set({ active: false, x: 0, y: 0 }),
}))
