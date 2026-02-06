import { describe, it, expect } from 'vitest'
import {
  computeNextMove,
  computeNextMoveWithBounce,
  computeDiveMove,
  shouldTriggerDive,
  findValidSpawnPosition,
} from '../centipedeAI'
import { Direction } from '../types'

const COLS = 30
const ROWS = 31
const PLAYER_ZONE = 25
const noMushroom = () => false
const noPoison = () => false

describe('computeNextMove', () => {
  it('moves right when unblocked', () => {
    const result = computeNextMove({ col: 10, row: 5 }, Direction.RIGHT, COLS, ROWS, noMushroom, PLAYER_ZONE)
    expect(result.nextPos.col).toBe(11)
    expect(result.nextPos.row).toBe(5)
    expect(result.nextDirection).toBe(Direction.RIGHT)
    expect(result.droppedRow).toBe(false)
  })

  it('moves left when unblocked', () => {
    const result = computeNextMove({ col: 10, row: 5 }, Direction.LEFT, COLS, ROWS, noMushroom, PLAYER_ZONE)
    expect(result.nextPos.col).toBe(9)
    expect(result.nextPos.row).toBe(5)
    expect(result.nextDirection).toBe(Direction.LEFT)
    expect(result.droppedRow).toBe(false)
  })

  it('drops down and reverses at right wall', () => {
    const result = computeNextMove({ col: 29, row: 5 }, Direction.RIGHT, COLS, ROWS, noMushroom, PLAYER_ZONE)
    expect(result.nextPos.col).toBe(29)
    expect(result.nextPos.row).toBe(6)
    expect(result.nextDirection).toBe(Direction.LEFT)
    expect(result.droppedRow).toBe(true)
  })

  it('drops down and reverses at left wall', () => {
    const result = computeNextMove({ col: 0, row: 5 }, Direction.LEFT, COLS, ROWS, noMushroom, PLAYER_ZONE)
    expect(result.nextPos.col).toBe(0)
    expect(result.nextPos.row).toBe(6)
    expect(result.nextDirection).toBe(Direction.RIGHT)
    expect(result.droppedRow).toBe(true)
  })

  it('drops down and reverses when mushroom blocks path', () => {
    const mushAt = (col: number, row: number) => col === 11 && row === 5
    const result = computeNextMove({ col: 10, row: 5 }, Direction.RIGHT, COLS, ROWS, mushAt, PLAYER_ZONE)
    expect(result.nextPos.col).toBe(10)
    expect(result.nextPos.row).toBe(6)
    expect(result.nextDirection).toBe(Direction.LEFT)
    expect(result.droppedRow).toBe(true)
  })

  it('clamps row to grid bottom', () => {
    const result = computeNextMove({ col: 29, row: 30 }, Direction.RIGHT, COLS, ROWS, noMushroom, PLAYER_ZONE)
    expect(result.nextPos.row).toBe(30) // clamped to ROWS - 1
    expect(result.droppedRow).toBe(true)
  })
})

describe('computeNextMoveWithBounce', () => {
  it('moves horizontally when unblocked', () => {
    const result = computeNextMoveWithBounce(
      { col: 10, row: 5 }, Direction.RIGHT, 'DOWN', COLS, ROWS, noMushroom, PLAYER_ZONE,
    )
    expect(result.nextPos.col).toBe(11)
    expect(result.nextPos.row).toBe(5)
    expect(result.droppedRow).toBe(false)
    expect(result.verticalDir).toBe('DOWN')
  })

  it('drops down when going DOWN and blocked', () => {
    const result = computeNextMoveWithBounce(
      { col: 29, row: 5 }, Direction.RIGHT, 'DOWN', COLS, ROWS, noMushroom, PLAYER_ZONE,
    )
    expect(result.nextPos.col).toBe(29)
    expect(result.nextPos.row).toBe(6)
    expect(result.nextDirection).toBe(Direction.LEFT)
    expect(result.droppedRow).toBe(true)
    expect(result.verticalDir).toBe('DOWN')
  })

  it('bounces UP when hitting bottom of grid', () => {
    const result = computeNextMoveWithBounce(
      { col: 29, row: 30 }, Direction.RIGHT, 'DOWN', COLS, ROWS, noMushroom, PLAYER_ZONE,
    )
    expect(result.nextPos.row).toBe(30) // stays at same row
    expect(result.verticalDir).toBe('UP')
    expect(result.droppedRow).toBe(false)
  })

  it('moves UP when going UP and blocked', () => {
    const result = computeNextMoveWithBounce(
      { col: 29, row: 28 }, Direction.RIGHT, 'UP', COLS, ROWS, noMushroom, PLAYER_ZONE,
    )
    expect(result.nextPos.row).toBe(27)
    expect(result.nextDirection).toBe(Direction.LEFT)
    expect(result.verticalDir).toBe('UP')
  })

  it('bounces DOWN when reaching player zone top while going UP', () => {
    const result = computeNextMoveWithBounce(
      { col: 29, row: 25 }, Direction.RIGHT, 'UP', COLS, ROWS, noMushroom, PLAYER_ZONE,
    )
    // nextRow = 24, which is < playerZoneTopRow (25) and going UP
    expect(result.nextPos.row).toBe(25)
    expect(result.verticalDir).toBe('DOWN')
    expect(result.droppedRow).toBe(false)
  })
})

describe('computeDiveMove', () => {
  it('moves straight down', () => {
    const result = computeDiveMove({ col: 15, row: 5 }, ROWS, PLAYER_ZONE)
    expect(result.nextPos.col).toBe(15)
    expect(result.nextPos.row).toBe(6)
    expect(result.reachedPlayerZone).toBe(false)
  })

  it('signals reachedPlayerZone when entering player zone', () => {
    const result = computeDiveMove({ col: 15, row: 24 }, ROWS, PLAYER_ZONE)
    expect(result.nextPos.row).toBe(25)
    expect(result.reachedPlayerZone).toBe(true)
  })

  it('clamps to bottom of grid', () => {
    const result = computeDiveMove({ col: 15, row: 30 }, ROWS, PLAYER_ZONE)
    expect(result.nextPos.row).toBe(30)
    expect(result.reachedPlayerZone).toBe(true)
  })

  it('preserves column during dive', () => {
    const result = computeDiveMove({ col: 7, row: 10 }, ROWS, PLAYER_ZONE)
    expect(result.nextPos.col).toBe(7)
  })
})

describe('shouldTriggerDive', () => {
  it('returns true when poison mushroom is ahead (RIGHT)', () => {
    const poisonAt = (col: number, row: number) => col === 11 && row === 5
    expect(shouldTriggerDive({ col: 10, row: 5 }, Direction.RIGHT, poisonAt)).toBe(true)
  })

  it('returns true when poison mushroom is ahead (LEFT)', () => {
    const poisonAt = (col: number, row: number) => col === 9 && row === 5
    expect(shouldTriggerDive({ col: 10, row: 5 }, Direction.LEFT, poisonAt)).toBe(true)
  })

  it('returns false when no poison ahead', () => {
    expect(shouldTriggerDive({ col: 10, row: 5 }, Direction.RIGHT, noPoison)).toBe(false)
  })

  it('returns false when poison is behind (not ahead)', () => {
    const poisonAt = (col: number, row: number) => col === 9 && row === 5
    expect(shouldTriggerDive({ col: 10, row: 5 }, Direction.RIGHT, poisonAt)).toBe(false)
  })
})

describe('findValidSpawnPosition', () => {
  it('returns exact position when not blocked', () => {
    const pos = findValidSpawnPosition(15, 0, COLS, ROWS, noMushroom)
    expect(pos.col).toBe(15)
    expect(pos.row).toBe(0)
  })

  it('searches left first when blocked', () => {
    const blocked = (col: number, row: number) => col === 15 && row === 0
    const pos = findValidSpawnPosition(15, 0, COLS, ROWS, blocked)
    expect(pos.col).toBe(14) // left search finds first
    expect(pos.row).toBe(0)
  })

  it('searches right when left is also blocked', () => {
    const blocked = (col: number, row: number) =>
      (col === 15 || col === 14) && row === 0
    const pos = findValidSpawnPosition(15, 0, COLS, ROWS, blocked)
    expect(pos.col).toBe(16)
    expect(pos.row).toBe(0)
  })

  it('moves to next row when entire row is blocked', () => {
    const rowBlocked = (_col: number, row: number) => row === 0
    const pos = findValidSpawnPosition(15, 0, COLS, ROWS, rowBlocked)
    expect(pos.row).toBe(1)
  })
})
