/**
 * Enemy AI Module - Pure functions for secondary enemy movement and spawn logic
 * No React, no Zustand - just pure calculations
 */

import type { SpiderEnemy, FleaEnemy, ScorpionEnemy, GridBounds } from './types'
import {
  SPIDER_SPEED,
  SPIDER_BASE_INTERVAL,
  SPIDER_MIN_INTERVAL,
  SPIDER_INTERVAL_DECREASE,
  SPIDER_SCORE_CLOSE,
  SPIDER_SCORE_MEDIUM,
  SPIDER_SCORE_FAR,
  FLEA_BASE_SPEED,
  FLEA_MUSHROOM_THRESHOLD,
  FLEA_CHECK_INTERVAL,
  SCORPION_SPEED,
  SCORPION_BASE_INTERVAL,
  SCORPION_MIN_INTERVAL,
  SCORPION_INTERVAL_DECREASE,
  SCORPION_MIN_LEVEL,
  GRID_ROWS,
  PLAYER_AREA_START_ROW,
  SPIDER_ZONE_ROWS,
} from './constants'

// --- Spider Movement Logic ---

export interface SpiderUpdateResult {
  position: [number, number, number]
  waypoint: [number, number, number]
  exited: boolean
}

/**
 * Update spider position, moving toward waypoint with diagonal bouncing behavior
 */
export function updateSpiderPosition(
  spider: SpiderEnemy,
  delta: number,
  gridBounds: GridBounds,
): SpiderUpdateResult {
  const [x, y, z] = spider.position
  const [wx, wy, wz] = spider.waypoint

  // Calculate direction to waypoint
  const dx = wx - x
  const dz = wz - z
  const distance = Math.sqrt(dx * dx + dz * dz)

  // Check if we've reached the waypoint
  if (distance < 0.1) {
    // Generate new waypoint
    const newWaypoint = generateSpiderWaypoint(spider.position, gridBounds)
    return {
      position: spider.position,
      waypoint: newWaypoint,
      exited: false,
    }
  }

  // Move toward waypoint
  const speed = SPIDER_SPEED * delta
  const moveX = (dx / distance) * speed
  const moveZ = (dz / distance) * speed

  const newX = x + moveX
  const newZ = z + moveZ

  // Check if spider has exited the grid (1 cell beyond bounds)
  const exited = newX < gridBounds.minX - 1 || newX > gridBounds.maxX + 1

  return {
    position: [newX, y, newZ],
    waypoint: spider.waypoint,
    exited,
  }
}

/**
 * Generate a new random waypoint for the spider
 * Spider moves diagonally in 1-2 cell increments
 */
export function generateSpiderWaypoint(
  currentPos: [number, number, number],
  gridBounds: GridBounds,
): [number, number, number] {
  const [x, y, z] = currentPos

  // Random X offset: -2, -1, 1, or 2 cells
  const xOffsets = [-2, -1, 1, 2]
  let xOffset = xOffsets[Math.floor(Math.random() * xOffsets.length)]

  // Bias away from edges
  if (x < gridBounds.minX + 2 && xOffset < 0) {
    xOffset = Math.random() < 0.6 ? -xOffset : xOffset // 60% chance to go inward
  } else if (x > gridBounds.maxX - 2 && xOffset > 0) {
    xOffset = Math.random() < 0.6 ? -xOffset : xOffset
  }

  // Random Z offset: -1 or 1 (always diagonal)
  const zOffset = Math.random() < 0.5 ? -1 : 1

  // Calculate new position
  const newX = x + xOffset
  let newZ = z + zOffset

  // Clamp Z to spider zone (player area)
  newZ = Math.max(gridBounds.minZ, Math.min(gridBounds.maxZ, newZ))

  // Allow X to go 1 cell out of bounds (will trigger despawn)
  // Don't clamp X here

  return [newX, y, newZ]
}

// --- Flea Movement Logic ---

export interface FleaUpdateResult {
  position: [number, number, number]
  exited: boolean
  currentRow: number
}

/**
 * Update flea position - straight down movement
 */
export function updateFleaPosition(
  flea: FleaEnemy,
  delta: number,
  gridBottom: number,
): FleaUpdateResult {
  const [x, y, z] = flea.position

  // Move straight down (increasing Z in our coordinate system)
  const newZ = z + flea.speed * delta

  // Calculate current row (grid position)
  const currentRow = Math.floor(newZ)

  // Check if exited bottom of grid
  const exited = newZ > gridBottom

  return {
    position: [x, y, newZ],
    exited,
    currentRow,
  }
}

// --- Scorpion Movement Logic ---

export interface ScorpionUpdateResult {
  position: [number, number, number]
  exited: boolean
  currentCol: number
}

/**
 * Update scorpion position - horizontal traversal
 */
export function updateScorpionPosition(
  scorpion: ScorpionEnemy,
  delta: number,
  gridBounds: GridBounds,
): ScorpionUpdateResult {
  const [x, y, z] = scorpion.position

  // Move horizontally based on direction
  const newX = x + scorpion.direction * SCORPION_SPEED * delta

  // Calculate current column
  const currentCol = Math.floor(newX)

  // Check if exited
  const exited =
    (scorpion.direction === 1 && newX > gridBounds.maxX + 1) ||
    (scorpion.direction === -1 && newX < gridBounds.minX - 1)

  return {
    position: [newX, y, z],
    exited,
    currentCol,
  }
}

// --- Spawn Condition Checks ---

/**
 * Check if a spider should spawn based on level and timer
 */
export function shouldSpawnSpider(
  currentLevel: number,
  timeSinceLastSpider: number,
  activeSpiderCount: number,
): boolean {
  if (activeSpiderCount > 0) return false

  const interval = Math.max(
    SPIDER_MIN_INTERVAL,
    SPIDER_BASE_INTERVAL - (currentLevel - 1) * SPIDER_INTERVAL_DECREASE,
  )

  return timeSinceLastSpider >= interval
}

/**
 * Check if a flea should spawn based on mushroom count in player zone
 */
export function shouldSpawnFlea(
  mushroomCountInPlayerZone: number,
  activeFleaCount: number,
  timeSinceLastCheck: number,
): boolean {
  if (activeFleaCount > 0) return false
  if (timeSinceLastCheck < FLEA_CHECK_INTERVAL) return false

  return mushroomCountInPlayerZone < FLEA_MUSHROOM_THRESHOLD
}

/**
 * Check if a scorpion should spawn based on level and timer
 */
export function shouldSpawnScorpion(
  currentLevel: number,
  timeSinceLastScorpion: number,
  activeScorpionCount: number,
): boolean {
  if (currentLevel < SCORPION_MIN_LEVEL) return false
  if (activeScorpionCount > 0) return false

  const levelsAboveMin = currentLevel - SCORPION_MIN_LEVEL
  const interval = Math.max(
    SCORPION_MIN_INTERVAL,
    SCORPION_BASE_INTERVAL - levelsAboveMin * SCORPION_INTERVAL_DECREASE,
  )

  return timeSinceLastScorpion >= interval
}

// --- Spider Score Calculation ---

/**
 * Calculate spider score based on distance from player
 * Close: 900 pts, Medium: 600 pts, Far: 300 pts
 */
export function calculateSpiderScore(
  spiderPos: [number, number, number],
  playerPos: [number, number, number],
  playerZoneHeight: number,
): number {
  // Manhattan distance on XZ plane
  const dx = Math.abs(spiderPos[0] - playerPos[0])
  const dz = Math.abs(spiderPos[2] - playerPos[2])
  const distance = dx + dz

  // Divide into thirds based on typical engagement range
  // Close is within ~2 cells, medium within ~4 cells, far beyond
  const closeThreshold = playerZoneHeight / 3
  const mediumThreshold = (playerZoneHeight / 3) * 2

  if (distance <= closeThreshold) {
    return SPIDER_SCORE_CLOSE
  } else if (distance <= mediumThreshold) {
    return SPIDER_SCORE_MEDIUM
  } else {
    return SPIDER_SCORE_FAR
  }
}

// --- Grid Bounds Helpers ---

/**
 * Get the spider movement zone (bottom rows where player moves)
 */
export function getSpiderZoneBounds(gridCols: number, gridRows: number): GridBounds {
  return {
    minX: 0,
    maxX: gridCols - 1,
    minZ: gridRows - SPIDER_ZONE_ROWS, // Start of spider zone
    maxZ: gridRows - 1, // Bottom of grid
  }
}

/**
 * Get the scorpion movement zone (upper field, not player area)
 */
export function getScorpionZoneBounds(gridCols: number): GridBounds {
  return {
    minX: 0,
    maxX: gridCols - 1,
    minZ: 0,
    maxZ: PLAYER_AREA_START_ROW - 1, // Above player area
  }
}

/**
 * Get a random row for scorpion to traverse (in the middle/upper field)
 */
export function getRandomScorpionRow(): number {
  // Scorpion operates in rows 2-20 (upper 2/3 of mushroom field)
  const minRow = 2
  const maxRow = Math.floor(PLAYER_AREA_START_ROW * 0.75)
  return Math.floor(Math.random() * (maxRow - minRow)) + minRow
}
