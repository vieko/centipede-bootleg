// src/stores/audioStore.ts
// Audio and visual preferences store

import { create } from 'zustand'

interface AudioState {
  muted: boolean
  volume: number           // 0.0 - 1.0
  crtEnabled: boolean
  toggleMute: () => void
  setVolume: (v: number) => void
  toggleCRT: () => void
}

export const useAudioStore = create<AudioState>((set) => ({
  muted: false,
  volume: 0.5,
  crtEnabled: false,
  toggleMute: () => set((s) => ({ muted: !s.muted })),
  setVolume: (v) => set({ volume: Math.max(0, Math.min(1, v)) }),
  toggleCRT: () => set((s) => ({ crtEnabled: !s.crtEnabled })),
}))
