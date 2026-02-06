import { describe, it, expect, beforeEach } from 'vitest'
import { useGameStore } from '../gameStore'
import { STARTING_LIVES } from '@/lib/constants'
import { MAX_LIVES } from '@/lib/scoring'

function resetStore() {
  useGameStore.setState({
    screen: 'menu',
    status: 'menu',
    score: 0,
    highScore: 0,
    lives: STARTING_LIVES,
    wave: 1,
    isPaused: false,
  })
}

describe('gameStore', () => {
  beforeEach(resetStore)

  describe('state transitions', () => {
    it('starts in menu state', () => {
      const state = useGameStore.getState()
      expect(state.screen).toBe('menu')
      expect(state.status).toBe('menu')
    })

    it('transitions from menu to playing via startGame', () => {
      useGameStore.getState().startGame()
      const state = useGameStore.getState()
      expect(state.screen).toBe('playing')
      expect(state.status).toBe('playing')
      expect(state.score).toBe(0)
      expect(state.lives).toBe(STARTING_LIVES)
      expect(state.wave).toBe(1)
    })

    it('transitions from playing to paused', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().pauseGame()
      expect(useGameStore.getState().screen).toBe('paused')
      expect(useGameStore.getState().isPaused).toBe(true)
    })

    it('transitions from paused to playing', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().pauseGame()
      useGameStore.getState().resumeGame()
      expect(useGameStore.getState().screen).toBe('playing')
      expect(useGameStore.getState().isPaused).toBe(false)
    })

    it('transitions from playing to gameover', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().gameOver()
      expect(useGameStore.getState().screen).toBe('gameover')
    })

    it('transitions from gameover to menu via returnToMenu', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().gameOver()
      useGameStore.getState().returnToMenu()
      expect(useGameStore.getState().screen).toBe('menu')
    })

    it('transitions from gameover to playing via startGame', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().gameOver()
      useGameStore.getState().startGame()
      expect(useGameStore.getState().screen).toBe('playing')
    })
  })

  describe('invalid state transitions', () => {
    it('does not allow menu -> paused', () => {
      useGameStore.getState().pauseGame()
      expect(useGameStore.getState().screen).toBe('menu')
    })

    it('does not allow menu -> gameover', () => {
      useGameStore.getState().gameOver()
      expect(useGameStore.getState().screen).toBe('menu')
    })

    it('does not allow startGame from playing', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().addScore(500) // change score
      useGameStore.getState().startGame() // should be ignored
      expect(useGameStore.getState().score).toBe(500) // score unchanged
    })

    it('setScreen rejects invalid transitions', () => {
      useGameStore.getState().setScreen('gameover')
      expect(useGameStore.getState().screen).toBe('menu')
    })
  })

  describe('score and bonus life', () => {
    it('adds score correctly', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().addScore(100)
      expect(useGameStore.getState().score).toBe(100)
    })

    it('accumulates score across multiple adds', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().addScore(100)
      useGameStore.getState().addScore(200)
      expect(useGameStore.getState().score).toBe(300)
    })

    it('awards bonus life when crossing 12000 threshold', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().addScore(12_000)
      expect(useGameStore.getState().lives).toBe(STARTING_LIVES + 1)
    })

    it('caps lives at MAX_LIVES', () => {
      useGameStore.getState().startGame()
      useGameStore.setState({ lives: MAX_LIVES })
      useGameStore.getState().addScore(12_000)
      expect(useGameStore.getState().lives).toBe(MAX_LIVES)
    })

    it('updates high score when current score exceeds it', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().addScore(5000)
      expect(useGameStore.getState().highScore).toBe(5000)
    })
  })

  describe('loseLife', () => {
    it('decrements lives by 1', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().loseLife()
      expect(useGameStore.getState().lives).toBe(STARTING_LIVES - 1)
    })

    it('triggers gameOver when last life is lost', () => {
      useGameStore.getState().startGame()
      useGameStore.setState({ lives: 1 })
      useGameStore.getState().loseLife()
      expect(useGameStore.getState().screen).toBe('gameover')
      expect(useGameStore.getState().lives).toBe(0)
    })
  })

  describe('wave management', () => {
    it('increments wave with nextWave', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().nextWave()
      expect(useGameStore.getState().wave).toBe(2)
    })

    it('resets wave to 1 on startGame', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().nextWave()
      useGameStore.getState().nextWave()
      useGameStore.getState().gameOver()
      useGameStore.getState().startGame()
      expect(useGameStore.getState().wave).toBe(1)
    })
  })

  describe('togglePause', () => {
    it('pauses when playing', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().togglePause()
      expect(useGameStore.getState().screen).toBe('paused')
    })

    it('resumes when paused', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().togglePause()
      useGameStore.getState().togglePause()
      expect(useGameStore.getState().screen).toBe('playing')
    })

    it('does nothing when in menu', () => {
      useGameStore.getState().togglePause()
      expect(useGameStore.getState().screen).toBe('menu')
    })
  })

  describe('addLife', () => {
    it('increments lives by 1', () => {
      useGameStore.getState().startGame()
      useGameStore.getState().addLife()
      expect(useGameStore.getState().lives).toBe(STARTING_LIVES + 1)
    })

    it('does not exceed MAX_LIVES', () => {
      useGameStore.getState().startGame()
      useGameStore.setState({ lives: MAX_LIVES })
      useGameStore.getState().addLife()
      expect(useGameStore.getState().lives).toBe(MAX_LIVES)
    })
  })
})
