import { describe, it, expect } from 'vitest'
import {
  testAABBOverlap,
  createAABB,
  createGridCellAABB,
  shouldCheckCollision,
  buildOccupancyGrid,
  getCandidatePairs,
  detectCollisions,
  sortCollisionsByPriority,
  getCollisionsForType,
  getOtherEntity,
  type CollisionEntity,
  type AABB,
} from '../collision'

function makeEntity(
  id: string,
  type: CollisionEntity['type'],
  x: number,
  z: number,
  halfSize = 0.4,
): CollisionEntity {
  return {
    id,
    type,
    position: { x, z },
    aabb: createAABB(x, z, halfSize, halfSize),
    gridX: Math.floor(x),
    gridZ: Math.floor(z),
  }
}

describe('testAABBOverlap', () => {
  it('detects overlapping boxes', () => {
    const a: AABB = { minX: 0, minZ: 0, maxX: 2, maxZ: 2 }
    const b: AABB = { minX: 1, minZ: 1, maxX: 3, maxZ: 3 }
    expect(testAABBOverlap(a, b)).toBe(true)
  })

  it('detects non-overlapping boxes', () => {
    const a: AABB = { minX: 0, minZ: 0, maxX: 1, maxZ: 1 }
    const b: AABB = { minX: 2, minZ: 2, maxX: 3, maxZ: 3 }
    expect(testAABBOverlap(a, b)).toBe(false)
  })

  it('detects touching edges as overlapping', () => {
    const a: AABB = { minX: 0, minZ: 0, maxX: 1, maxZ: 1 }
    const b: AABB = { minX: 1, minZ: 0, maxX: 2, maxZ: 1 }
    expect(testAABBOverlap(a, b)).toBe(true)
  })

  it('detects non-overlapping in X only', () => {
    const a: AABB = { minX: 0, minZ: 0, maxX: 1, maxZ: 2 }
    const b: AABB = { minX: 3, minZ: 0, maxX: 4, maxZ: 2 }
    expect(testAABBOverlap(a, b)).toBe(false)
  })

  it('detects non-overlapping in Z only', () => {
    const a: AABB = { minX: 0, minZ: 0, maxX: 2, maxZ: 1 }
    const b: AABB = { minX: 0, minZ: 3, maxX: 2, maxZ: 4 }
    expect(testAABBOverlap(a, b)).toBe(false)
  })
})

describe('createAABB', () => {
  it('creates correct AABB from center and half-extents', () => {
    const aabb = createAABB(5, 10, 1, 2)
    expect(aabb).toEqual({ minX: 4, maxX: 6, minZ: 8, maxZ: 12 })
  })
})

describe('createGridCellAABB', () => {
  it('creates unit-sized AABB for a grid cell', () => {
    const aabb = createGridCellAABB(3, 7)
    expect(aabb).toEqual({ minX: 3, maxX: 4, minZ: 7, maxZ: 8 })
  })
})

describe('shouldCheckCollision (collision matrix)', () => {
  it('bullet should collide with centipede_head', () => {
    expect(shouldCheckCollision('bullet', 'centipede_head')).toBe(true)
  })

  it('bullet should collide with mushroom', () => {
    expect(shouldCheckCollision('bullet', 'mushroom')).toBe(true)
  })

  it('player should collide with spider', () => {
    expect(shouldCheckCollision('player', 'spider')).toBe(true)
  })

  it('player should NOT collide with mushroom', () => {
    expect(shouldCheckCollision('player', 'mushroom')).toBe(false)
  })

  it('player should NOT collide with bullet', () => {
    expect(shouldCheckCollision('player', 'bullet')).toBe(false)
  })

  it('scorpion collides with bullet and player (player has scorpion in its set)', () => {
    expect(shouldCheckCollision('scorpion', 'bullet')).toBe(true)
    expect(shouldCheckCollision('scorpion', 'player')).toBe(true) // player set includes scorpion
    expect(shouldCheckCollision('scorpion', 'spider')).toBe(false)
  })

  it('is symmetric', () => {
    expect(shouldCheckCollision('bullet', 'spider')).toBe(
      shouldCheckCollision('spider', 'bullet'),
    )
  })
})

describe('buildOccupancyGrid', () => {
  it('places entities in correct grid cells', () => {
    const entities = [makeEntity('a', 'player', 5.5, 10.5)]
    const grid = buildOccupancyGrid(entities, 30, 31)
    expect(grid.get('5,10')).toBeDefined()
    expect(grid.get('5,10')!.length).toBe(1)
  })

  it('places large entities in multiple cells', () => {
    const entity: CollisionEntity = {
      id: 'big',
      type: 'player',
      position: { x: 5, z: 5 },
      aabb: { minX: 4, maxX: 6, minZ: 4, maxZ: 6 },
      gridX: 5,
      gridZ: 5,
    }
    const grid = buildOccupancyGrid([entity], 30, 31)
    // Should span cells (4,4) (4,5) (4,6) (5,4) (5,5) (5,6) (6,4) (6,5) (6,6)
    expect(grid.get('4,4')).toBeDefined()
    expect(grid.get('5,5')).toBeDefined()
    expect(grid.get('6,6')).toBeDefined()
  })

  it('returns empty map for no entities', () => {
    const grid = buildOccupancyGrid([], 30, 31)
    expect(grid.size).toBe(0)
  })
})

describe('getCandidatePairs', () => {
  it('returns pairs for entities in the same cell', () => {
    const a = makeEntity('a', 'bullet', 5.5, 5.5)
    const b = makeEntity('b', 'centipede_head', 5.5, 5.5)
    const grid = buildOccupancyGrid([a, b], 30, 31)
    const pairs = getCandidatePairs(grid)
    expect(pairs.length).toBe(1)
  })

  it('deduplicates pairs across cells', () => {
    // Two entities that span multiple shared cells
    const a = makeEntity('a', 'bullet', 5.0, 5.0, 0.6)
    const b = makeEntity('b', 'centipede_head', 5.0, 5.0, 0.6)
    const grid = buildOccupancyGrid([a, b], 30, 31)
    const pairs = getCandidatePairs(grid)
    expect(pairs.length).toBe(1)
  })

  it('filters out non-colliding type pairs', () => {
    const a = makeEntity('a', 'player', 5.5, 5.5)
    const b = makeEntity('b', 'mushroom', 5.5, 5.5)
    const grid = buildOccupancyGrid([a, b], 30, 31)
    const pairs = getCandidatePairs(grid)
    expect(pairs.length).toBe(0)
  })
})

describe('detectCollisions (full pipeline)', () => {
  it('detects overlapping bullet and centipede', () => {
    const bullet = makeEntity('bullet1', 'bullet', 5.5, 5.5, 0.2)
    const head = makeEntity('head1', 'centipede_head', 5.5, 5.5, 0.4)
    const collisions = detectCollisions([bullet, head], 30, 31)
    expect(collisions.length).toBe(1)
  })

  it('does not detect collision for distant entities', () => {
    const bullet = makeEntity('bullet1', 'bullet', 0.5, 0.5, 0.2)
    const head = makeEntity('head1', 'centipede_head', 20.5, 20.5, 0.4)
    const collisions = detectCollisions([bullet, head], 30, 31)
    expect(collisions.length).toBe(0)
  })

  it('returns empty array for no entities', () => {
    const collisions = detectCollisions([], 30, 31)
    expect(collisions.length).toBe(0)
  })

  it('handles multiple simultaneous collisions', () => {
    const bullet = makeEntity('bullet1', 'bullet', 5.5, 5.5, 0.3)
    const head = makeEntity('head1', 'centipede_head', 5.5, 5.5, 0.3)
    const body = makeEntity('body1', 'centipede_body', 5.5, 5.5, 0.3)
    const collisions = detectCollisions([bullet, head, body], 30, 31)
    // bullet-head + bullet-body (centipede_head vs centipede_body not in matrix)
    expect(collisions.length).toBe(2)
  })
})

describe('sortCollisionsByPriority', () => {
  it('sorts bullet collisions before player collisions', () => {
    const bulletEntity = makeEntity('b', 'bullet', 5, 5)
    const playerEntity = makeEntity('p', 'player', 5, 5)
    const headEntity = makeEntity('h', 'centipede_head', 5, 5)

    const collisions = [
      { entityA: playerEntity, entityB: headEntity },
      { entityA: bulletEntity, entityB: headEntity },
    ]

    const sorted = sortCollisionsByPriority(collisions)
    // Bullet collision (priority 0) should come first
    expect(sorted[0].entityA.type === 'bullet' || sorted[0].entityB.type === 'bullet').toBe(true)
  })
})

describe('getCollisionsForType', () => {
  it('filters collisions by type', () => {
    const bullet = makeEntity('b', 'bullet', 5, 5)
    const head = makeEntity('h', 'centipede_head', 5, 5)
    const player = makeEntity('p', 'player', 5, 5)
    const spider = makeEntity('s', 'spider', 5, 5)

    const collisions = [
      { entityA: bullet, entityB: head },
      { entityA: player, entityB: spider },
    ]

    const bulletCollisions = getCollisionsForType(collisions, 'bullet')
    expect(bulletCollisions.length).toBe(1)

    const playerCollisions = getCollisionsForType(collisions, 'player')
    expect(playerCollisions.length).toBe(1)
  })
})

describe('getOtherEntity', () => {
  it('returns entityB when given entityA', () => {
    const a = makeEntity('a', 'bullet', 5, 5)
    const b = makeEntity('b', 'centipede_head', 5, 5)
    const collision = { entityA: a, entityB: b }
    expect(getOtherEntity(collision, a)).toBe(b)
  })

  it('returns entityA when given entityB', () => {
    const a = makeEntity('a', 'bullet', 5, 5)
    const b = makeEntity('b', 'centipede_head', 5, 5)
    const collision = { entityA: a, entityB: b }
    expect(getOtherEntity(collision, b)).toBe(a)
  })
})
