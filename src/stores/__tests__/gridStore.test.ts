import { describe, it, expect, beforeEach } from 'vitest'
import { useGridStore } from '../gridStore'
import {
  GRID_COLS,
  GRID_ROWS,
  MUSHROOM_HP,
  INITIAL_MUSHROOM_MIN,
  INITIAL_MUSHROOM_MAX,
  PLAYER_AREA_START_ROW,
} from '@/lib/constants'
import { CellType } from '@/lib/types'

function resetStore() {
  useGridStore.setState({ cells: [] })
}

describe('gridStore', () => {
  beforeEach(resetStore)

  describe('initGrid', () => {
    it('creates a grid with correct dimensions', () => {
      useGridStore.getState().initGrid()
      const { cells } = useGridStore.getState()
      expect(cells.length).toBe(GRID_ROWS)
      expect(cells[0].length).toBe(GRID_COLS)
    })

    it('places mushrooms within expected range', () => {
      useGridStore.getState().initGrid()
      const { cells } = useGridStore.getState()
      let count = 0
      for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
          if (cells[row][col].type === CellType.MUSHROOM) count++
        }
      }
      expect(count).toBeGreaterThanOrEqual(INITIAL_MUSHROOM_MIN)
      expect(count).toBeLessThanOrEqual(INITIAL_MUSHROOM_MAX)
    })

    it('only places mushrooms in field area (not player zone)', () => {
      useGridStore.getState().initGrid()
      const { cells } = useGridStore.getState()
      for (let row = PLAYER_AREA_START_ROW; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
          expect(cells[row][col].type).toBe(CellType.EMPTY)
        }
      }
    })

    it('sets mushroom HP to MUSHROOM_HP', () => {
      useGridStore.getState().initGrid()
      const { cells } = useGridStore.getState()
      for (let row = 0; row < GRID_ROWS; row++) {
        for (let col = 0; col < GRID_COLS; col++) {
          if (cells[row][col].type === CellType.MUSHROOM) {
            expect(cells[row][col].hp).toBe(MUSHROOM_HP)
          }
        }
      }
    })
  })

  describe('damageMushroom', () => {
    beforeEach(() => {
      useGridStore.getState().initGrid()
    })

    it('reduces HP by 1 per hit', () => {
      useGridStore.getState().placeMushroom(5, 5)
      useGridStore.getState().damageMushroom(5, 5)
      const cell = useGridStore.getState().getCell(5, 5)
      expect(cell!.hp).toBe(MUSHROOM_HP - 1)
    })

    it('destroys mushroom after MUSHROOM_HP hits', () => {
      useGridStore.getState().placeMushroom(5, 5)
      for (let i = 0; i < MUSHROOM_HP - 1; i++) {
        const destroyed = useGridStore.getState().damageMushroom(5, 5)
        expect(destroyed).toBe(false)
      }
      const destroyed = useGridStore.getState().damageMushroom(5, 5)
      expect(destroyed).toBe(true)
      expect(useGridStore.getState().getCell(5, 5)!.type).toBe(CellType.EMPTY)
    })

    it('returns false for empty cell', () => {
      useGridStore.getState().clearCell(5, 5)
      expect(useGridStore.getState().damageMushroom(5, 5)).toBe(false)
    })

    it('returns false for out of bounds', () => {
      expect(useGridStore.getState().damageMushroom(-1, -1)).toBe(false)
    })
  })

  describe('placeMushroom', () => {
    beforeEach(() => {
      useGridStore.getState().initGrid()
    })

    it('places a normal mushroom', () => {
      useGridStore.getState().placeMushroom(10, 10)
      const cell = useGridStore.getState().getCell(10, 10)
      expect(cell!.type).toBe(CellType.MUSHROOM)
      expect(cell!.hp).toBe(MUSHROOM_HP)
    })

    it('places a poison mushroom', () => {
      useGridStore.getState().placeMushroom(10, 10, true)
      const cell = useGridStore.getState().getCell(10, 10)
      expect(cell!.type).toBe(CellType.POISON_MUSHROOM)
      expect(cell!.hp).toBe(MUSHROOM_HP)
    })

    it('ignores out-of-bounds placement', () => {
      // Should not throw
      useGridStore.getState().placeMushroom(-1, -1)
      useGridStore.getState().placeMushroom(GRID_COLS, GRID_ROWS)
    })
  })

  describe('clearCell', () => {
    beforeEach(() => {
      useGridStore.getState().initGrid()
    })

    it('clears a cell to EMPTY', () => {
      useGridStore.getState().placeMushroom(5, 5)
      useGridStore.getState().clearCell(5, 5)
      const cell = useGridStore.getState().getCell(5, 5)
      expect(cell!.type).toBe(CellType.EMPTY)
      expect(cell!.hp).toBe(0)
    })
  })

  describe('isInBounds', () => {
    it('returns true for valid positions', () => {
      expect(useGridStore.getState().isInBounds(0, 0)).toBe(true)
      expect(useGridStore.getState().isInBounds(29, 30)).toBe(true)
    })

    it('returns false for out-of-bounds positions', () => {
      expect(useGridStore.getState().isInBounds(-1, 0)).toBe(false)
      expect(useGridStore.getState().isInBounds(0, -1)).toBe(false)
      expect(useGridStore.getState().isInBounds(GRID_COLS, 0)).toBe(false)
      expect(useGridStore.getState().isInBounds(0, GRID_ROWS)).toBe(false)
    })
  })

  describe('hasMushroom', () => {
    beforeEach(() => {
      useGridStore.getState().initGrid()
    })

    it('returns true for mushroom cell', () => {
      useGridStore.getState().placeMushroom(5, 5)
      expect(useGridStore.getState().hasMushroom(5, 5)).toBe(true)
    })

    it('returns true for poison mushroom cell', () => {
      useGridStore.getState().placeMushroom(5, 5, true)
      expect(useGridStore.getState().hasMushroom(5, 5)).toBe(true)
    })

    it('returns false for empty cell', () => {
      useGridStore.getState().clearCell(5, 5)
      expect(useGridStore.getState().hasMushroom(5, 5)).toBe(false)
    })

    it('returns false for out-of-bounds', () => {
      expect(useGridStore.getState().hasMushroom(-1, -1)).toBe(false)
    })
  })

  describe('countMushroomsInPlayerZone', () => {
    beforeEach(() => {
      useGridStore.getState().initGrid()
    })

    it('returns 0 when player zone has no mushrooms', () => {
      expect(useGridStore.getState().countMushroomsInPlayerZone()).toBe(0)
    })

    it('counts mushrooms placed in player zone', () => {
      useGridStore.getState().placeMushroom(5, PLAYER_AREA_START_ROW)
      useGridStore.getState().placeMushroom(10, PLAYER_AREA_START_ROW + 1)
      expect(useGridStore.getState().countMushroomsInPlayerZone()).toBe(2)
    })
  })
})
