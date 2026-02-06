import { create } from 'zustand'
import {
  GRID_COLS,
  GRID_ROWS,
  MUSHROOM_HP,
  PLAYER_AREA_START_ROW,
  INITIAL_MUSHROOM_MIN,
  INITIAL_MUSHROOM_MAX,
} from '@/lib/constants'
import { CellType, GridCell } from '@/lib/types'

interface GridState {
  cells: GridCell[][]

  // Actions
  initGrid: () => void
  getCell: (col: number, row: number) => GridCell | null
  setCell: (col: number, row: number, cell: GridCell) => void
  damageMushroom: (col: number, row: number) => boolean // returns true if destroyed
  placeMushroom: (col: number, row: number, poison?: boolean) => void
  clearCell: (col: number, row: number) => void
  isInBounds: (col: number, row: number) => boolean
  hasMushroom: (col: number, row: number) => boolean
  countMushroomsInPlayerZone: () => number
}

/** Create an empty grid cell */
function createEmptyCell(): GridCell {
  return { type: CellType.EMPTY, hp: 0 }
}

/** Create a mushroom cell */
function createMushroomCell(poison: boolean = false): GridCell {
  return {
    type: poison ? CellType.POISON_MUSHROOM : CellType.MUSHROOM,
    hp: MUSHROOM_HP,
  }
}

/** Create an empty 2D grid array */
function createEmptyGrid(): GridCell[][] {
  const cells: GridCell[][] = []
  for (let row = 0; row < GRID_ROWS; row++) {
    const rowArray: GridCell[] = []
    for (let col = 0; col < GRID_COLS; col++) {
      rowArray.push(createEmptyCell())
    }
    cells.push(rowArray)
  }
  return cells
}

/** Place random mushrooms in the field area (rows 0 to PLAYER_AREA_START_ROW - 1) */
function placeRandomMushrooms(cells: GridCell[][]): GridCell[][] {
  // Random count between INITIAL_MUSHROOM_MIN and INITIAL_MUSHROOM_MAX (inclusive)
  const count =
    Math.floor(Math.random() * (INITIAL_MUSHROOM_MAX - INITIAL_MUSHROOM_MIN + 1)) +
    INITIAL_MUSHROOM_MIN

  let placed = 0
  let attempts = 0
  const maxAttempts = 1000 // Safety counter to avoid infinite loops

  while (placed < count && attempts < maxAttempts) {
    const col = Math.floor(Math.random() * GRID_COLS)
    const row = Math.floor(Math.random() * PLAYER_AREA_START_ROW) // Only in field area

    if (cells[row][col].type === CellType.EMPTY) {
      cells[row][col] = createMushroomCell(false) // Normal mushrooms only at start
      placed++
    }
    attempts++
  }

  return cells
}

export const useGridStore = create<GridState>((set, get) => ({
  cells: [],

  initGrid: () => {
    const emptyCells = createEmptyGrid()
    const cellsWithMushrooms = placeRandomMushrooms(emptyCells)
    set({ cells: cellsWithMushrooms })
  },

  isInBounds: (col: number, row: number): boolean => {
    return col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS
  },

  getCell: (col: number, row: number): GridCell | null => {
    const { cells, isInBounds } = get()
    if (!isInBounds(col, row)) return null
    return cells[row]?.[col] ?? null
  },

  setCell: (col: number, row: number, cell: GridCell) => {
    const { cells, isInBounds } = get()
    if (!isInBounds(col, row)) return

    // Clone only the affected row for immutability
    const newCells = [...cells]
    newCells[row] = [...cells[row]]
    newCells[row][col] = cell
    set({ cells: newCells })
  },

  clearCell: (col: number, row: number) => {
    const { setCell, isInBounds } = get()
    if (!isInBounds(col, row)) return
    setCell(col, row, createEmptyCell())
  },

  placeMushroom: (col: number, row: number, poison: boolean = false) => {
    const { setCell, isInBounds } = get()
    if (!isInBounds(col, row)) return
    setCell(col, row, createMushroomCell(poison))
  },

  damageMushroom: (col: number, row: number): boolean => {
    const { cells, isInBounds, clearCell } = get()
    if (!isInBounds(col, row)) return false

    const cell = cells[row][col]

    // Only damage mushrooms or poison mushrooms
    if (cell.type !== CellType.MUSHROOM && cell.type !== CellType.POISON_MUSHROOM) {
      return false
    }

    const newHp = cell.hp - 1

    if (newHp <= 0) {
      // Mushroom destroyed
      clearCell(col, row)
      return true
    }

    // Clone the row and update HP
    const newCells = [...cells]
    newCells[row] = [...cells[row]]
    newCells[row][col] = { ...cell, hp: newHp }
    set({ cells: newCells })
    return false
  },

  hasMushroom: (col: number, row: number): boolean => {
    const cell = get().getCell(col, row)
    if (!cell) return false
    return cell.type === CellType.MUSHROOM || cell.type === CellType.POISON_MUSHROOM
  },

  countMushroomsInPlayerZone: (): number => {
    const { cells } = get()
    let count = 0
    // Player zone is from PLAYER_AREA_START_ROW to GRID_ROWS - 1
    for (let row = PLAYER_AREA_START_ROW; row < GRID_ROWS; row++) {
      for (let col = 0; col < GRID_COLS; col++) {
        const cell = cells[row]?.[col]
        if (cell && (cell.type === CellType.MUSHROOM || cell.type === CellType.POISON_MUSHROOM)) {
          count++
        }
      }
    }
    return count
  },
}))
