'use client'

import { useEffect } from 'react'
import { useGameStore } from '@/stores/gameStore'

/**
 * MenuScreen Component
 *
 * Main menu overlay shown when the game starts.
 * Displays the game title, high score, and instructions to start.
 */
export function MenuScreen() {
  const screen = useGameStore((s) => s.screen)
  const highScore = useGameStore((s) => s.highScore)
  const startGame = useGameStore((s) => s.startGame)

  // Listen for start key
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        startGame()
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [startGame])

  if (screen !== 'menu') return null

  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-black font-arcade text-white">
      {/* Title */}
      <h1 className="text-2xl md:text-4xl mb-4 text-game-green tracking-wider">CENTIPEDE</h1>

      {/* Subtitle */}
      <p className="text-[8px] text-gray-500 mb-12">A FAITHFUL RECREATION OF THE 1981 CLASSIC</p>

      {/* Start prompt */}
      <p className="text-xs text-game-cyan animate-pulse mb-16">PRESS ENTER TO START</p>

      {/* High score */}
      {highScore > 0 && (
        <div className="text-center">
          <p className="text-[8px] text-gray-400 mb-1">HIGH SCORE</p>
          <p className="text-sm text-game-yellow">{highScore.toString().padStart(6, '0')}</p>
        </div>
      )}

      {/* Controls hint */}
      <div className="absolute bottom-8 text-[8px] text-gray-500 text-center">
        <p className="mb-2">ARROWS OR WASD TO MOVE</p>
        <p>SPACE TO SHOOT</p>
      </div>
    </div>
  )
}
