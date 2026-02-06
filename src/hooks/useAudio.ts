// src/hooks/useAudio.ts
// Hook that wires game events to audio playback

import { useEffect, useRef } from 'react'
import { useGameStore } from '@/stores/gameStore'
import { usePlayerStore } from '@/stores/playerStore'
import { useBulletStore } from '@/stores/bulletStore'
import { useCentipedeStore } from '@/stores/centipedeStore'
import { useEnemyStore } from '@/stores/enemyStore'
import { useGridStore } from '@/stores/gridStore'
import * as audio from '@/lib/audio'

export function useAudio(): void {
  // Track previous state for comparisons
  const prevBulletActive = useRef(false)
  const prevLives = useRef(0)
  const prevWave = useRef(0)
  const prevScreen = useRef<string>('menu')
  const prevCentipedeCount = useRef(0)
  const prevSpiderCount = useRef(0)
  const prevFleaCount = useRef(0)
  const prevScorpionCount = useRef(0)

  // Initialize audio context on first user interaction
  useEffect(() => {
    const handleInteraction = () => {
      audio.initAudio()
      window.removeEventListener('keydown', handleInteraction)
      window.removeEventListener('click', handleInteraction)
      window.removeEventListener('touchstart', handleInteraction)
    }

    window.addEventListener('keydown', handleInteraction)
    window.addEventListener('click', handleInteraction)
    window.addEventListener('touchstart', handleInteraction)

    return () => {
      window.removeEventListener('keydown', handleInteraction)
      window.removeEventListener('click', handleInteraction)
      window.removeEventListener('touchstart', handleInteraction)
    }
  }, [])

  // Subscribe to game state changes
  useEffect(() => {
    // Game screen state changes
    const unsubscribeGame = useGameStore.subscribe((state, prevState) => {
      // Game over
      if (state.screen === 'gameover' && prevState.screen !== 'gameover') {
        audio.playGameOver()
        audio.stopBGM()
      }

      // Game started
      if (state.screen === 'playing' && prevState.screen === 'menu') {
        audio.startBGM(state.wave)
      }

      // Game resumed
      if (state.screen === 'playing' && prevState.screen === 'paused') {
        audio.startBGM(state.wave)
      }

      // Game paused
      if (state.screen === 'paused' && prevState.screen === 'playing') {
        audio.stopBGM()
      }

      // Wave change / level complete
      if (state.wave > prevState.wave && state.screen === 'playing') {
        audio.playLevelComplete()
        // Restart BGM with new tempo after jingle
        audio.stopBGM()
        setTimeout(() => {
          const currentState = useGameStore.getState()
          if (currentState.screen === 'playing') {
            audio.startBGM(currentState.wave)
          }
        }, 400)
      }

      // Extra life (lives increased)
      if (state.lives > prevState.lives && state.screen === 'playing') {
        audio.playExtraLife()
      }
    })

    // Player state changes
    const unsubscribePlayer = usePlayerStore.subscribe((state, prevState) => {
      // Player death
      if (state.status === 'dying' && prevState.status === 'alive') {
        audio.playPlayerDeath()
      }
    })

    // Bullet state changes (shooting)
    const unsubscribeBullet = useBulletStore.subscribe((state, prevState) => {
      // Bullet fired
      if (state.active && !prevState.active) {
        audio.playShoot()
      }
    })

    return () => {
      unsubscribeGame()
      unsubscribePlayer()
      unsubscribeBullet()
      audio.stopBGM()
    }
  }, [])
}

// Separate hook for entity death sounds (called from collision handlers)
// These are called directly from the Bullet component instead of via subscription
// to get precise timing and context (e.g., spider score for sound variation)

export {
  playCentipedeKill,
  playSpiderKill,
  playFleaKill,
  playScorpionKill,
  playMushroomHit
} from '@/lib/audio'
