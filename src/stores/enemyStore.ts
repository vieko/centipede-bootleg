/**
 * Enemy Store
 *
 * Manages all secondary enemies: Spider, Flea, and Scorpion.
 * Handles spawning, movement updates, and removal.
 */

import { create } from 'zustand'
import { SpiderEnemy, FleaEnemy, ScorpionEnemy, GridBounds } from '@/lib/types'
import {
  GRID_COLS,
  GRID_ROWS,
  PLAYER_AREA_START_ROW,
  SPIDER_ZONE_ROWS,
  FLEA_BASE_SPEED,
  FLEA_FAST_MULTIPLIER,
  FLEA_CHECK_INTERVAL,
} from '@/lib/constants'
import {
  shouldSpawnSpider,
  shouldSpawnFlea,
  shouldSpawnScorpion,
  generateSpiderWaypoint,
  getSpiderZoneBounds,
  getRandomScorpionRow,
} from '@/lib/enemyAI'

/**
 * Generate a unique ID
 */
function generateId(): string {
  return Math.random().toString(36).substring(2, 9)
}

interface EnemyState {
  // Active enemy instances
  spiders: SpiderEnemy[]
  fleas: FleaEnemy[]
  scorpions: ScorpionEnemy[]

  // Spawn timers (accumulated seconds)
  spiderTimer: number
  fleaCheckTimer: number
  scorpionTimer: number

  // Actions
  tick: (delta: number, level: number, mushroomCountInPlayerZone: number) => void
  spawnSpider: () => void
  spawnFlea: () => void
  spawnScorpion: () => void
  removeSpider: (id: string) => void
  removeFlea: (id: string) => void
  removeScorpion: (id: string) => void
  hitFlea: (id: string) => boolean // returns true if flea was killed
  updateSpiderPosition: (
    id: string,
    position: [number, number, number],
    waypoint: [number, number, number],
  ) => void
  updateFleaPosition: (
    id: string,
    position: [number, number, number],
    lastMushroomRow: number,
  ) => void
  updateScorpionPosition: (id: string, position: [number, number, number]) => void
  reset: () => void

  // Getters
  getSpiderById: (id: string) => SpiderEnemy | undefined
  getFleaById: (id: string) => FleaEnemy | undefined
  getScorpionById: (id: string) => ScorpionEnemy | undefined
  getGridBounds: () => GridBounds
  getSpiderZoneBounds: () => GridBounds
}

export const useEnemyStore = create<EnemyState>((set, get) => ({
  spiders: [],
  fleas: [],
  scorpions: [],
  spiderTimer: 0,
  fleaCheckTimer: 0,
  scorpionTimer: 0,

  tick: (delta: number, level: number, mushroomCountInPlayerZone: number) => {
    const state = get()

    // Increment timers
    let newSpiderTimer = state.spiderTimer + delta
    let newFleaCheckTimer = state.fleaCheckTimer + delta
    let newScorpionTimer = state.scorpionTimer + delta

    // Check spawn conditions
    const activeSpiderCount = state.spiders.filter((s) => s.active).length
    const activeFleaCount = state.fleas.filter((f) => f.active).length
    const activeScorpionCount = state.scorpions.filter((s) => s.active).length

    // Spider spawn
    if (shouldSpawnSpider(level, newSpiderTimer, activeSpiderCount)) {
      get().spawnSpider()
      newSpiderTimer = 0
    }

    // Flea spawn check
    if (newFleaCheckTimer >= FLEA_CHECK_INTERVAL) {
      if (shouldSpawnFlea(mushroomCountInPlayerZone, activeFleaCount, newFleaCheckTimer)) {
        get().spawnFlea()
      }
      newFleaCheckTimer = 0
    }

    // Scorpion spawn
    if (shouldSpawnScorpion(level, newScorpionTimer, activeScorpionCount)) {
      get().spawnScorpion()
      newScorpionTimer = 0
    }

    set({
      spiderTimer: newSpiderTimer,
      fleaCheckTimer: newFleaCheckTimer,
      scorpionTimer: newScorpionTimer,
    })
  },

  spawnSpider: () => {
    const bounds = getSpiderZoneBounds(GRID_COLS, GRID_ROWS)

    // Pick a random side
    const fromSide: 'left' | 'right' = Math.random() < 0.5 ? 'left' : 'right'

    // Initial position at edge (1 cell outside grid)
    const x = fromSide === 'left' ? bounds.minX - 1 : bounds.maxX + 1
    const y = 0.5 // Slightly above ground for visual
    const z = bounds.minZ + Math.random() * (bounds.maxZ - bounds.minZ)

    const position: [number, number, number] = [x, y, z]
    const waypoint = generateSpiderWaypoint(position, bounds)

    const spider: SpiderEnemy = {
      id: `spider-${generateId()}`,
      position,
      velocity: [0, 0, 0],
      waypoint,
      active: true,
      fromSide,
    }

    set((state) => ({
      spiders: [...state.spiders, spider],
    }))
  },

  spawnFlea: () => {
    // Pick a random column
    const col = Math.floor(Math.random() * GRID_COLS)

    // Start at top of grid
    const position: [number, number, number] = [col, 0.5, 0]

    const flea: FleaEnemy = {
      id: `flea-${generateId()}`,
      position,
      health: 2,
      speed: FLEA_BASE_SPEED,
      active: true,
      lastMushroomRow: -1, // Start above grid
    }

    set((state) => ({
      fleas: [...state.fleas, flea],
    }))
  },

  spawnScorpion: () => {
    // Pick a random direction
    const direction: 1 | -1 = Math.random() < 0.5 ? 1 : -1

    // Pick a row in upper field
    const row = getRandomScorpionRow()

    // Start at entering edge
    const x = direction === 1 ? -1 : GRID_COLS
    const position: [number, number, number] = [x, 0.5, row]

    const scorpion: ScorpionEnemy = {
      id: `scorpion-${generateId()}`,
      position,
      direction,
      row,
      active: true,
    }

    set((state) => ({
      scorpions: [...state.scorpions, scorpion],
    }))
  },

  removeSpider: (id: string) => {
    set((state) => ({
      spiders: state.spiders.filter((s) => s.id !== id),
    }))
  },

  removeFlea: (id: string) => {
    set((state) => ({
      fleas: state.fleas.filter((f) => f.id !== id),
    }))
  },

  removeScorpion: (id: string) => {
    set((state) => ({
      scorpions: state.scorpions.filter((s) => s.id !== id),
    }))
  },

  hitFlea: (id: string): boolean => {
    const state = get()
    const fleaIndex = state.fleas.findIndex((f) => f.id === id)

    if (fleaIndex === -1) return false

    const flea = state.fleas[fleaIndex]

    if (flea.health === 2) {
      // First hit: reduce health and double speed
      set((state) => {
        const newFleas = [...state.fleas]
        newFleas[fleaIndex] = {
          ...flea,
          health: 1,
          speed: FLEA_BASE_SPEED * FLEA_FAST_MULTIPLIER,
        }
        return { fleas: newFleas }
      })
      return false
    } else {
      // Second hit: kill flea
      get().removeFlea(id)
      return true
    }
  },

  updateSpiderPosition: (
    id: string,
    position: [number, number, number],
    waypoint: [number, number, number],
  ) => {
    set((state) => {
      const spiderIndex = state.spiders.findIndex((s) => s.id === id)
      if (spiderIndex === -1) return state

      const newSpiders = [...state.spiders]
      newSpiders[spiderIndex] = {
        ...newSpiders[spiderIndex],
        position,
        waypoint,
      }
      return { spiders: newSpiders }
    })
  },

  updateFleaPosition: (id: string, position: [number, number, number], lastMushroomRow: number) => {
    set((state) => {
      const fleaIndex = state.fleas.findIndex((f) => f.id === id)
      if (fleaIndex === -1) return state

      const newFleas = [...state.fleas]
      newFleas[fleaIndex] = {
        ...newFleas[fleaIndex],
        position,
        lastMushroomRow,
      }
      return { fleas: newFleas }
    })
  },

  updateScorpionPosition: (id: string, position: [number, number, number]) => {
    set((state) => {
      const scorpionIndex = state.scorpions.findIndex((s) => s.id === id)
      if (scorpionIndex === -1) return state

      const newScorpions = [...state.scorpions]
      newScorpions[scorpionIndex] = {
        ...newScorpions[scorpionIndex],
        position,
      }
      return { scorpions: newScorpions }
    })
  },

  reset: () => {
    set({
      spiders: [],
      fleas: [],
      scorpions: [],
      spiderTimer: 0,
      fleaCheckTimer: 0,
      scorpionTimer: 0,
    })
  },

  getSpiderById: (id: string) => {
    return get().spiders.find((s) => s.id === id)
  },

  getFleaById: (id: string) => {
    return get().fleas.find((f) => f.id === id)
  },

  getScorpionById: (id: string) => {
    return get().scorpions.find((s) => s.id === id)
  },

  getGridBounds: (): GridBounds => ({
    minX: 0,
    maxX: GRID_COLS - 1,
    minZ: 0,
    maxZ: GRID_ROWS - 1,
  }),

  getSpiderZoneBounds: (): GridBounds => getSpiderZoneBounds(GRID_COLS, GRID_ROWS),
}))
