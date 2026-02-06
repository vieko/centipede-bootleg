export enum CellType {
  EMPTY = 'EMPTY',
  MUSHROOM = 'MUSHROOM',
  POISON_MUSHROOM = 'POISON_MUSHROOM',
}

export interface GridCell {
  type: CellType
  hp: number // 0 for empty cells, 1-4 for mushrooms
}

export interface Position {
  col: number
  row: number
}

// World-space position (mapped from grid)
export interface WorldPosition {
  x: number
  y: number
  z: number
}

// --- Centipede Types ---

export enum Direction {
  LEFT = 'LEFT',
  RIGHT = 'RIGHT',
}

export enum SegmentRole {
  HEAD = 'HEAD',
  BODY = 'BODY',
}

export interface GridPosition {
  col: number // 0-indexed, left to right
  row: number // 0-indexed, top to bottom (row 0 = top of field)
}

export interface CentipedeSegment {
  id: string // unique, e.g. "seg-<chainId>-<index>"
  role: SegmentRole
  gridPos: GridPosition // authoritative logical position
  prevGridPos: GridPosition // position before latest move (for lerp)
  moveProgress: number // 0..1, drives visual interpolation
  alive: boolean
}

export interface CentipedeChain {
  id: string // unique, e.g. "chain-<uuid>"
  segments: CentipedeSegment[]
  direction: Direction // current horizontal direction of the head
  diveMode: boolean // true when chain is diving after poison mushroom
  speed: number // cells per second (base + level bonus)
  active: boolean // false = fully destroyed, pending cleanup
}

// --- Secondary Enemy Types ---

export interface SpiderEnemy {
  id: string
  position: [number, number, number] // [x, y, z] world coords
  velocity: [number, number, number] // current movement vector
  waypoint: [number, number, number] // current target position
  active: boolean
  fromSide: 'left' | 'right' // which edge it entered from
}

export interface FleaEnemy {
  id: string
  position: [number, number, number]
  health: 1 | 2
  speed: number // current fall speed (doubles on first hit)
  active: boolean
  lastMushroomRow: number // track last row where mushroom was placed
}

export interface ScorpionEnemy {
  id: string
  position: [number, number, number]
  direction: 1 | -1 // 1 = moving right, -1 = moving left
  row: number // the row the scorpion is traversing
  active: boolean
}

export type SecondaryEnemyType = 'spider' | 'flea' | 'scorpion'

export interface SpiderScoreTier {
  maxDistance: number
  points: number
}

export interface GridBounds {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}
