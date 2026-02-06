/**
 * Centipede Movement AI Module
 *
 * Pure functions for computing centipede movement.
 * This module has no side effects and no store imports.
 */

import { Direction, GridPosition } from './types'

export type VerticalDir = 'DOWN' | 'UP'

export interface MoveResult {
  nextPos: GridPosition
  nextDirection: Direction
  droppedRow: boolean // true if the segment dropped down this tick
}

export interface BounceResult extends MoveResult {
  verticalDir: VerticalDir
}

/**
 * Compute the next move for a centipede segment.
 * Basic version without bounce logic - moves down when blocked.
 */
export function computeNextMove(
  pos: GridPosition,
  direction: Direction,
  gridCols: number,
  gridRows: number,
  isMushroomAt: (col: number, row: number) => boolean,
  playerZoneTopRow: number,
): MoveResult {
  // 1. Compute candidate horizontal cell.
  const nextCol = direction === Direction.RIGHT ? pos.col + 1 : pos.col - 1

  // 2. Check if candidate is blocked (wall or mushroom).
  const blocked = nextCol < 0 || nextCol >= gridCols || isMushroomAt(nextCol, pos.row)

  if (blocked) {
    // Drop down one row
    const nextRow = pos.row + 1
    const newDirection = direction === Direction.RIGHT ? Direction.LEFT : Direction.RIGHT
    return {
      nextPos: { col: pos.col, row: Math.min(nextRow, gridRows - 1) },
      nextDirection: newDirection,
      droppedRow: true,
    }
  }

  // 3. Unblocked: move horizontally.
  return {
    nextPos: { col: nextCol, row: pos.row },
    nextDirection: direction,
    droppedRow: false,
  }
}

/**
 * Compute the next move with bounce logic.
 * When in the player zone and hitting the bottom, bounces back up.
 * When going up and hitting the player zone top, bounces back down.
 */
export function computeNextMoveWithBounce(
  pos: GridPosition,
  direction: Direction,
  verticalDir: VerticalDir,
  gridCols: number,
  gridRows: number,
  isMushroomAt: (col: number, row: number) => boolean,
  playerZoneTopRow: number,
): BounceResult {
  const nextCol = direction === Direction.RIGHT ? pos.col + 1 : pos.col - 1
  const blocked = nextCol < 0 || nextCol >= gridCols || isMushroomAt(nextCol, pos.row)

  if (!blocked) {
    return {
      nextPos: { col: nextCol, row: pos.row },
      nextDirection: direction,
      droppedRow: false,
      verticalDir,
    }
  }

  // Blocked — compute vertical step.
  let nextRow = verticalDir === 'DOWN' ? pos.row + 1 : pos.row - 1
  let newVerticalDir = verticalDir
  let actuallyDropped = true

  // Clamp and bounce.
  if (nextRow >= gridRows) {
    // Hit bottom - bounce up
    nextRow = pos.row
    newVerticalDir = 'UP'
    actuallyDropped = false
  } else if (nextRow < playerZoneTopRow && verticalDir === 'UP') {
    // Hit top of player zone while going up - bounce down
    nextRow = pos.row
    newVerticalDir = 'DOWN'
    actuallyDropped = false
  } else if (nextRow < 0) {
    // Safety: can't go above row 0
    nextRow = 0
    newVerticalDir = 'DOWN'
    actuallyDropped = false
  }

  return {
    nextPos: { col: pos.col, row: nextRow },
    nextDirection: direction === Direction.RIGHT ? Direction.LEFT : Direction.RIGHT,
    droppedRow: actuallyDropped,
    verticalDir: newVerticalDir,
  }
}

/**
 * Compute the next position during a poison-mushroom dive.
 * Moves straight down, ignoring horizontal movement.
 */
export function computeDiveMove(
  pos: GridPosition,
  gridRows: number,
  playerZoneTopRow: number,
): { nextPos: GridPosition; reachedPlayerZone: boolean } {
  const nextRow = pos.row + 1
  const clamped = Math.min(nextRow, gridRows - 1)
  return {
    nextPos: { col: pos.col, row: clamped },
    reachedPlayerZone: clamped >= playerZoneTopRow,
  }
}

/**
 * Check if the centipede should trigger a dive due to a poison mushroom.
 */
export function shouldTriggerDive(
  pos: GridPosition,
  direction: Direction,
  isPoisonAt: (col: number, row: number) => boolean,
): boolean {
  const checkCol = direction === Direction.RIGHT ? pos.col + 1 : pos.col - 1
  return isPoisonAt(checkCol, pos.row)
}

/**
 * Find a valid spawn position, searching for an empty cell.
 * Returns the adjusted position if the original is blocked.
 */
export function findValidSpawnPosition(
  startCol: number,
  startRow: number,
  gridCols: number,
  gridRows: number,
  isMushroomAt: (col: number, row: number) => boolean,
): GridPosition {
  // First try the exact position
  if (!isMushroomAt(startCol, startRow)) {
    return { col: startCol, row: startRow }
  }

  // Search left and right alternately
  for (let offset = 1; offset < gridCols; offset++) {
    const leftCol = startCol - offset
    const rightCol = startCol + offset

    if (leftCol >= 0 && !isMushroomAt(leftCol, startRow)) {
      return { col: leftCol, row: startRow }
    }
    if (rightCol < gridCols && !isMushroomAt(rightCol, startRow)) {
      return { col: rightCol, row: startRow }
    }
  }

  // If the entire row is blocked, try one row below
  const nextRow = startRow + 1
  if (nextRow < gridRows) {
    return findValidSpawnPosition(startCol, nextRow, gridCols, gridRows, isMushroomAt)
  }

  // Fallback: return original position (shouldn't happen in normal play)
  return { col: startCol, row: startRow }
}
