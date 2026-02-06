import { GRID_COLS, GRID_ROWS, CELL_SIZE } from './constants'
import type { Position } from './types'

/** GridPos type alias for clarity */
export type GridPos = Position

/** Convert grid position to R3F world coordinates (center of cell) */
export function gridToWorld(pos: GridPos): [number, number, number] {
  return [
    pos.col * CELL_SIZE + CELL_SIZE / 2,
    (GRID_ROWS - 1 - pos.row) * CELL_SIZE + CELL_SIZE / 2, // flip Y so row 0 is top
    0,
  ]
}

/** Convert continuous world position to nearest grid position */
export function worldToGrid(x: number, y: number): GridPos {
  return {
    col: Math.floor(x / CELL_SIZE),
    row: GRID_ROWS - 1 - Math.floor(y / CELL_SIZE),
  }
}

/** Check if a grid position is within bounds */
export function inBounds(pos: GridPos): boolean {
  return pos.col >= 0 && pos.col < GRID_COLS && pos.row >= 0 && pos.row < GRID_ROWS
}

/** Clamp a grid position to within bounds */
export function clampToBounds(pos: GridPos): GridPos {
  return {
    col: Math.max(0, Math.min(GRID_COLS - 1, pos.col)),
    row: Math.max(0, Math.min(GRID_ROWS - 1, pos.row)),
  }
}
