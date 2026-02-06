// src/hooks/useGameLoop.ts

import { useFrame } from '@react-three/fiber'
import { useGameStore } from '@/stores/gameStore'

type FrameCallback = (delta: number) => void

/**
 * Wraps useFrame to skip updates when the game is paused or not running.
 * `delta` is clamped to 0.1s to prevent physics jumps after tab-away.
 */
export function useGameLoop(callback: FrameCallback, priority?: number) {
  useFrame((_state, rawDelta) => {
    const { status } = useGameStore.getState()
    if (status !== 'playing') return

    const delta = Math.min(rawDelta, 0.1) // clamp large deltas
    callback(delta)
  }, priority)
}
