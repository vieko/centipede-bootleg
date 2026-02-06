import { GRID_OFFSET_X, GRID_OFFSET_Z, CELL_SIZE } from '@/lib/constants'
import { Position, WorldPosition } from '@/lib/types'

/** Convert grid (col, row) to Three.js world position (centered in cell). */
export function gridToWorld(col: number, row: number): WorldPosition {
  return {
    x: (col - GRID_OFFSET_X) * CELL_SIZE,
    y: 0,
    z: (row - GRID_OFFSET_Z) * CELL_SIZE,
  }
}

/** Convert world position back to nearest grid (col, row). */
export function worldToGrid(x: number, z: number): Position {
  return {
    col: Math.round(x / CELL_SIZE + GRID_OFFSET_X),
    row: Math.round(z / CELL_SIZE + GRID_OFFSET_Z),
  }
}
