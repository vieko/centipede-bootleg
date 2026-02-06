'use client'

import { useEffect } from 'react'
import { useGameStore } from '@/stores/gameStore'

/**
 * GameOverScreen Component
 *
 * Shown when the player loses all lives.
 * Displays final score and options to play again or return to menu.
 */
export function GameOverScreen() {
  const screen = useGameStore((s) => s.screen)
  const score = useGameStore((s) => s.score)
  const highScore = useGameStore((s) => s.highScore)
  const startGame = useGameStore((s) => s.startGame)
  const returnToMenu = useGameStore((s) => s.returnToMenu)

  // Listen for input keys
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        startGame()
      } else if (e.key === 'Escape') {
        e.preventDefault()
        returnToMenu()
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [startGame, returnToMenu])

  if (screen !== 'gameover') return null

  const isNewHighScore = score >= highScore && score > 0

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/90 font-arcade text-white">
      {/* Game Over text */}
      <h1 className="text-xl md:text-2xl mb-8 text-game-red">GAME OVER</h1>

      {/* Final score */}
      <div className="text-center mb-4">
        <p className="text-[8px] text-gray-400 mb-1">FINAL SCORE</p>
        <p className="text-lg text-game-green">{score.toString().padStart(6, '0')}</p>
      </div>

      {/* New high score notification */}
      {isNewHighScore && (
        <p className="text-xs text-game-yellow animate-pulse mb-4">NEW HIGH SCORE!</p>
      )}

      {/* High score display */}
      <div className="text-center mb-12">
        <p className="text-[8px] text-gray-400 mb-1">HIGH SCORE</p>
        <p className="text-sm text-game-yellow">{highScore.toString().padStart(6, '0')}</p>
      </div>

      {/* Actions */}
      <p className="text-xs text-game-cyan animate-pulse mb-2">PRESS ENTER TO PLAY AGAIN</p>
      <p className="text-[8px] text-gray-500">ESC FOR MENU</p>
    </div>
  )
}
