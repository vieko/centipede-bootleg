'use client'

import { useGameStore } from '@/stores/gameStore'

/**
 * HUD Component
 *
 * Renders the in-game heads-up display as an HTML overlay on top of the R3F canvas.
 * Shows score, high score, level, and lives count.
 * Only visible during PLAYING and PAUSED states.
 */
export function HUD() {
  const score = useGameStore((s) => s.score)
  const highScore = useGameStore((s) => s.highScore)
  const lives = useGameStore((s) => s.lives)
  const wave = useGameStore((s) => s.wave)
  const screen = useGameStore((s) => s.screen)

  // Only show HUD during gameplay
  if (screen !== 'playing' && screen !== 'paused') return null

  return (
    <div className="absolute inset-0 pointer-events-none font-arcade text-white z-10">
      {/* Top bar */}
      <div className="flex justify-between items-start p-4">
        {/* Score - left */}
        <div className="text-left">
          <div className="text-[8px] text-gray-400 mb-1">SCORE</div>
          <div className="text-xs text-game-green">{score.toString().padStart(6, '0')}</div>
        </div>

        {/* High Score - center */}
        <div className="text-center">
          <div className="text-[8px] text-gray-400 mb-1">HIGH SCORE</div>
          <div className="text-xs text-game-yellow">{highScore.toString().padStart(6, '0')}</div>
        </div>

        {/* Level - right */}
        <div className="text-right">
          <div className="text-[8px] text-gray-400 mb-1">WAVE</div>
          <div className="text-xs text-game-cyan">{wave}</div>
        </div>
      </div>

      {/* Lives - bottom left */}
      <div className="absolute bottom-4 left-4">
        <div className="text-[8px] text-gray-400 mb-2">LIVES</div>
        <div className="flex gap-2">
          {Array.from({ length: lives }).map((_, i) => (
            <div
              key={i}
              className="w-3 h-3 bg-game-green"
              style={{
                clipPath: 'polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  )
}
