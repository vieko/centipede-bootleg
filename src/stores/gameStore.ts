'use client'

import { create } from 'zustand'
import type { GameScreen } from '@/lib/constants'
import { STARTING_LIVES } from '@/lib/constants'
import { checkBonusLife, BONUS_LIFE_THRESHOLD, MAX_LIVES } from '@/lib/scoring'

// Valid state transitions
const VALID_TRANSITIONS: Record<GameScreen, GameScreen[]> = {
  menu: ['playing'],
  playing: ['paused', 'gameover'],
  paused: ['playing', 'menu'],
  gameover: ['playing', 'menu'],
}

/**
 * Get high score from localStorage (SSR-safe)
 */
function getStoredHighScore(): number {
  if (typeof window === 'undefined') return 0
  try {
    const stored = localStorage.getItem('centipede-high-score')
    return stored ? parseInt(stored, 10) : 0
  } catch {
    return 0
  }
}

/**
 * Save high score to localStorage (SSR-safe)
 */
function saveHighScore(score: number): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem('centipede-high-score', String(score))
  } catch {
    // localStorage unavailable (incognito mode, storage full, etc.)
  }
}

interface GameState {
  screen: GameScreen
  status: 'menu' | 'playing' | 'paused' | 'gameover'
  score: number
  highScore: number
  lives: number
  wave: number
  isPaused: boolean

  // Actions
  setScreen: (screen: GameScreen) => void
  startGame: () => void
  pauseGame: () => void
  resumeGame: () => void
  gameOver: () => void
  returnToMenu: () => void
  addScore: (points: number) => void
  loseLife: () => void
  addLife: () => void
  nextWave: () => void
  togglePause: () => void
  resetGame: () => void
  initHighScore: () => void
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'menu',
  status: 'menu',
  score: 0,
  highScore: 0,
  lives: STARTING_LIVES,
  wave: 1,
  isPaused: false,

  setScreen: (screen) => {
    const { screen: currentScreen } = get()
    // Validate transition
    if (!VALID_TRANSITIONS[currentScreen]?.includes(screen)) {
      console.warn(`Invalid state transition: ${currentScreen} -> ${screen}`)
      return
    }
    set({ screen, status: screen })
  },

  startGame: () => {
    const { screen } = get()
    // Only allow starting from menu or gameover
    if (screen !== 'menu' && screen !== 'gameover') {
      return
    }
    set({
      screen: 'playing',
      status: 'playing',
      score: 0,
      lives: STARTING_LIVES,
      wave: 1,
      isPaused: false,
    })
  },

  pauseGame: () => {
    const { screen } = get()
    if (screen !== 'playing') return
    set({
      screen: 'paused',
      status: 'paused',
      isPaused: true,
    })
  },

  resumeGame: () => {
    const { screen } = get()
    if (screen !== 'paused') return
    set({
      screen: 'playing',
      status: 'playing',
      isPaused: false,
    })
  },

  gameOver: () => {
    const { screen, score, highScore } = get()
    if (screen !== 'playing') return

    // Update high score if needed
    const newHighScore = Math.max(highScore, score)
    if (newHighScore > highScore) {
      saveHighScore(newHighScore)
    }

    set({
      screen: 'gameover',
      status: 'gameover',
      highScore: newHighScore,
      isPaused: false,
      lives: 0,
    })
  },

  returnToMenu: () => {
    const { screen } = get()
    if (screen !== 'gameover' && screen !== 'paused') return
    set({
      screen: 'menu',
      status: 'menu',
      isPaused: false,
    })
  },

  addScore: (points) => {
    const { score, highScore, lives } = get()
    const newScore = score + points

    // Check for bonus lives
    const bonusLives = checkBonusLife(score, newScore, BONUS_LIFE_THRESHOLD)

    // Calculate new high score
    const newHighScore = Math.max(highScore, newScore)
    if (newHighScore > highScore) {
      saveHighScore(newHighScore)
    }

    // Calculate new lives (capped at MAX_LIVES)
    const newLives = Math.min(lives + bonusLives, MAX_LIVES)

    set({
      score: newScore,
      highScore: newHighScore,
      lives: newLives,
    })
  },

  loseLife: () => {
    const { lives } = get()
    if (lives <= 1) {
      // Trigger game over
      get().gameOver()
    } else {
      set({ lives: lives - 1 })
    }
  },

  addLife: () => {
    const { lives } = get()
    if (lives < MAX_LIVES) {
      set({ lives: lives + 1 })
    }
  },

  nextWave: () => set((s) => ({ wave: s.wave + 1 })),

  togglePause: () => {
    const { screen } = get()
    if (screen === 'playing') {
      get().pauseGame()
    } else if (screen === 'paused') {
      get().resumeGame()
    }
  },

  resetGame: () =>
    set({
      screen: 'menu',
      status: 'menu',
      score: 0,
      lives: STARTING_LIVES,
      wave: 1,
      isPaused: false,
    }),

  initHighScore: () => {
    const stored = getStoredHighScore()
    set({ highScore: stored })
  },
}))

// Initialize high score on first import (client-side only)
if (typeof window !== 'undefined') {
  // Use setTimeout to ensure this runs after hydration
  setTimeout(() => {
    useGameStore.getState().initHighScore()
  }, 0)
}
