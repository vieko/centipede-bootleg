/**
 * Game Input Hook
 *
 * Handles game flow keyboard input: pause, resume, menu navigation.
 * This is separate from the gameplay input (movement, shooting).
 */

import { useEffect } from 'react'
import { useGameStore } from '@/stores/gameStore'

/**
 * Hook that listens for game flow keyboard events
 */
export function useGameInput() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      const { screen, togglePause, returnToMenu } = useGameStore.getState()

      // Pause toggle (Escape or P)
      if (key === 'escape' || key === 'p') {
        if (screen === 'playing' || screen === 'paused') {
          e.preventDefault()
          togglePause()
        }
      }

      // Quit to menu from pause (Q)
      if (key === 'q' && screen === 'paused') {
        e.preventDefault()
        returnToMenu()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])
}
