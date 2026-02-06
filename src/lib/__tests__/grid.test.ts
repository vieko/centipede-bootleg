import { describe, it, expect } from 'vitest'
import { gridToWorld, worldToGrid, inBounds, clampToBounds } from '../grid'
import { GRID_COLS, GRID_ROWS, CELL_SIZE } from '../constants'

describe('gridToWorld', () => {
  it('converts top-left corner (0,0)', () => {
    const [x, y, z] = gridToWorld({ col: 0, row: 0 })
    expect(x).toBe(CELL_SIZE / 2)
    expect(y).toBe((GRID_ROWS - 1) * CELL_SIZE + CELL_SIZE / 2)
    expect(z).toBe(0)
  })

  it('converts bottom-right corner', () => {
    const [x, y, z] = gridToWorld({ col: GRID_COLS - 1, row: GRID_ROWS - 1 })
    expect(x).toBe((GRID_COLS - 1) * CELL_SIZE + CELL_SIZE / 2)
    expect(y).toBe(CELL_SIZE / 2)
    expect(z).toBe(0)
  })

  it('produces z=0 for all positions', () => {
    const [, , z] = gridToWorld({ col: 15, row: 15 })
    expect(z).toBe(0)
  })
})

describe('worldToGrid', () => {
  it('converts world center of cell (0,0) back to grid (0,0)', () => {
    // Cell (0, 0) in world: x = 0.5, y = 30.5
    const pos = worldToGrid(0.5, 30.5)
    expect(pos.col).toBe(0)
    expect(pos.row).toBe(0)
  })

  it('converts world center of cell (29, 30) back correctly', () => {
    // Cell (29, 30) in world: x = 29.5, y = 0.5
    const pos = worldToGrid(29.5, 0.5)
    expect(pos.col).toBe(29)
    expect(pos.row).toBe(30)
  })
})

describe('gridToWorld / worldToGrid roundtrip', () => {
  it('roundtrips for interior cells', () => {
    const testCases = [
      { col: 0, row: 0 },
      { col: 15, row: 15 },
      { col: 29, row: 30 },
      { col: 10, row: 5 },
    ]

    for (const pos of testCases) {
      const [wx, wy] = gridToWorld(pos)
      const back = worldToGrid(wx, wy)
      expect(back.col).toBe(pos.col)
      expect(back.row).toBe(pos.row)
    }
  })
})

describe('inBounds', () => {
  it('returns true for valid positions', () => {
    expect(inBounds({ col: 0, row: 0 })).toBe(true)
    expect(inBounds({ col: 29, row: 30 })).toBe(true)
    expect(inBounds({ col: 15, row: 15 })).toBe(true)
  })

  it('returns false for negative col', () => {
    expect(inBounds({ col: -1, row: 0 })).toBe(false)
  })

  it('returns false for col >= GRID_COLS', () => {
    expect(inBounds({ col: GRID_COLS, row: 0 })).toBe(false)
  })

  it('returns false for negative row', () => {
    expect(inBounds({ col: 0, row: -1 })).toBe(false)
  })

  it('returns false for row >= GRID_ROWS', () => {
    expect(inBounds({ col: 0, row: GRID_ROWS })).toBe(false)
  })
})

describe('clampToBounds', () => {
  it('does not change in-bounds positions', () => {
    const pos = { col: 15, row: 15 }
    const clamped = clampToBounds(pos)
    expect(clamped.col).toBe(15)
    expect(clamped.row).toBe(15)
  })

  it('clamps negative col to 0', () => {
    expect(clampToBounds({ col: -5, row: 10 }).col).toBe(0)
  })

  it('clamps col >= GRID_COLS to GRID_COLS - 1', () => {
    expect(clampToBounds({ col: 100, row: 10 }).col).toBe(GRID_COLS - 1)
  })

  it('clamps negative row to 0', () => {
    expect(clampToBounds({ col: 10, row: -3 }).row).toBe(0)
  })

  it('clamps row >= GRID_ROWS to GRID_ROWS - 1', () => {
    expect(clampToBounds({ col: 10, row: 100 }).row).toBe(GRID_ROWS - 1)
  })
})
