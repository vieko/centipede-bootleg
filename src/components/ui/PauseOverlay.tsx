'use client'

import { useGameStore } from '@/stores/gameStore'

/**
 * PauseOverlay Component
 *
 * Semi-transparent overlay shown when the game is paused.
 * The pause/resume toggle is handled by the keyboard input system.
 */
export function PauseOverlay() {
  const screen = useGameStore((s) => s.screen)

  if (screen !== 'paused') return null

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/70 font-arcade text-white">
      <div className="text-center">
        <h2 className="text-lg md:text-xl mb-6 text-game-cyan">PAUSED</h2>
        <p className="text-[10px] text-gray-400 mb-2">PRESS ESC OR P TO RESUME</p>
        <p className="text-[8px] text-gray-500">PRESS Q TO QUIT TO MENU</p>
      </div>
    </div>
  )
}
