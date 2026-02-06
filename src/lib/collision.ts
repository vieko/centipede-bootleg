/**
 * Collision Detection System
 *
 * Two-phase collision detection:
 * 1. Broad phase: Grid-based occupancy for quick rejection
 * 2. Narrow phase: AABB (Axis-Aligned Bounding Box) for precision
 */

/**
 * Axis-Aligned Bounding Box for 2D collision (using X and Z axes since Y is up)
 */
export interface AABB {
  minX: number
  minZ: number
  maxX: number
  maxZ: number
}

/**
 * Entity types for collision matrix filtering
 */
export type CollisionEntityType =
  | 'player'
  | 'bullet'
  | 'centipede_head'
  | 'centipede_body'
  | 'mushroom'
  | 'spider'
  | 'flea'
  | 'scorpion'

/**
 * Entity with collision data
 */
export interface CollisionEntity {
  id: string
  type: CollisionEntityType
  position: { x: number; z: number }
  aabb: AABB
  gridX: number
  gridZ: number
  // Additional data for specific entity types
  data?: {
    chainId?: string // For centipede segments
    health?: number // For flea
    isPoisoned?: boolean // For mushrooms
  }
}

/**
 * Collision event between two entities
 */
export interface CollisionEvent {
  entityA: CollisionEntity
  entityB: CollisionEntity
}

/**
 * Collision matrix defining which entity pairs should be checked
 * true = should check collision, false = ignore
 */
const COLLISION_MATRIX: Record<CollisionEntityType, Set<CollisionEntityType>> = {
  player: new Set(['centipede_head', 'centipede_body', 'spider', 'flea', 'scorpion']),
  bullet: new Set(['centipede_head', 'centipede_body', 'mushroom', 'spider', 'flea', 'scorpion']),
  centipede_head: new Set(['player', 'bullet', 'mushroom']),
  centipede_body: new Set(['player', 'bullet', 'mushroom']),
  mushroom: new Set(['bullet', 'centipede_head', 'centipede_body']),
  spider: new Set(['player', 'bullet']),
  flea: new Set(['player', 'bullet']),
  scorpion: new Set(['bullet']), // Scorpion only collides with bullets (player can't touch it)
}

/**
 * Check if two entity types should be tested for collision
 */
export function shouldCheckCollision(
  typeA: CollisionEntityType,
  typeB: CollisionEntityType,
): boolean {
  return COLLISION_MATRIX[typeA]?.has(typeB) || COLLISION_MATRIX[typeB]?.has(typeA)
}

/**
 * Test AABB overlap (narrow phase collision)
 */
export function testAABBOverlap(a: AABB, b: AABB): boolean {
  return a.minX <= b.maxX && a.maxX >= b.minX && a.minZ <= b.maxZ && a.maxZ >= b.minZ
}

/**
 * Create AABB from center position and half-extents
 */
export function createAABB(
  centerX: number,
  centerZ: number,
  halfWidth: number,
  halfHeight: number,
): AABB {
  return {
    minX: centerX - halfWidth,
    maxX: centerX + halfWidth,
    minZ: centerZ - halfHeight,
    maxZ: centerZ + halfHeight,
  }
}

/**
 * Create AABB for a grid cell
 */
export function createGridCellAABB(col: number, row: number): AABB {
  return {
    minX: col,
    maxX: col + 1,
    minZ: row,
    maxZ: row + 1,
  }
}

/**
 * Build occupancy grid for broad-phase collision detection
 * Returns a Map where key is "col,row" and value is list of entities in that cell
 */
export function buildOccupancyGrid(
  entities: CollisionEntity[],
  gridCols: number,
  gridRows: number,
): Map<string, CollisionEntity[]> {
  const grid = new Map<string, CollisionEntity[]>()

  for (const entity of entities) {
    // Calculate which grid cells this entity overlaps
    const minCol = Math.max(0, Math.floor(entity.aabb.minX))
    const maxCol = Math.min(gridCols - 1, Math.floor(entity.aabb.maxX))
    const minRow = Math.max(0, Math.floor(entity.aabb.minZ))
    const maxRow = Math.min(gridRows - 1, Math.floor(entity.aabb.maxZ))

    // Insert entity into all overlapping cells
    for (let col = minCol; col <= maxCol; col++) {
      for (let row = minRow; row <= maxRow; row++) {
        const key = `${col},${row}`
        const cell = grid.get(key)
        if (cell) {
          cell.push(entity)
        } else {
          grid.set(key, [entity])
        }
      }
    }
  }

  return grid
}

/**
 * Generate candidate collision pairs from occupancy grid (broad phase)
 * Uses a Set to deduplicate pairs (A,B is same as B,A)
 */
export function getCandidatePairs(grid: Map<string, CollisionEntity[]>): CollisionEvent[] {
  const seenPairs = new Set<string>()
  const candidates: CollisionEvent[] = []

  for (const entities of grid.values()) {
    // Generate all pairs within this cell
    for (let i = 0; i < entities.length; i++) {
      for (let j = i + 1; j < entities.length; j++) {
        const a = entities[i]
        const b = entities[j]

        // Create canonical pair key for deduplication
        const pairKey = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`

        if (!seenPairs.has(pairKey)) {
          seenPairs.add(pairKey)

          // Only add if collision matrix says we should check
          if (shouldCheckCollision(a.type, b.type)) {
            candidates.push({ entityA: a, entityB: b })
          }
        }
      }
    }
  }

  return candidates
}

/**
 * Full collision detection pipeline
 * 1. Build occupancy grid (broad phase)
 * 2. Get candidate pairs
 * 3. Test AABB overlap (narrow phase)
 * 4. Return confirmed collisions
 */
export function detectCollisions(
  entities: CollisionEntity[],
  gridCols: number,
  gridRows: number,
): CollisionEvent[] {
  // Broad phase
  const grid = buildOccupancyGrid(entities, gridCols, gridRows)
  const candidates = getCandidatePairs(grid)

  // Narrow phase - filter by AABB overlap
  const collisions: CollisionEvent[] = []

  for (const candidate of candidates) {
    if (testAABBOverlap(candidate.entityA.aabb, candidate.entityB.aabb)) {
      collisions.push(candidate)
    }
  }

  return collisions
}

/**
 * Get collisions involving a specific entity type
 */
export function getCollisionsForType(
  collisions: CollisionEvent[],
  type: CollisionEntityType,
): CollisionEvent[] {
  return collisions.filter((c) => c.entityA.type === type || c.entityB.type === type)
}

/**
 * Get the other entity from a collision event given one entity
 */
export function getOtherEntity(
  collision: CollisionEvent,
  entity: CollisionEntity,
): CollisionEntity {
  return collision.entityA.id === entity.id ? collision.entityB : collision.entityA
}

/**
 * Sort collision events by type pair for deterministic processing order
 */
export function sortCollisionsByPriority(collisions: CollisionEvent[]): CollisionEvent[] {
  // Priority order: bullets first (so they get removed before double-counting)
  const typePriority: Record<CollisionEntityType, number> = {
    bullet: 0,
    player: 1,
    centipede_head: 2,
    centipede_body: 3,
    spider: 4,
    flea: 5,
    scorpion: 6,
    mushroom: 7,
  }

  return [...collisions].sort((a, b) => {
    const priorityA = Math.min(typePriority[a.entityA.type], typePriority[a.entityB.type])
    const priorityB = Math.min(typePriority[b.entityA.type], typePriority[b.entityB.type])
    return priorityA - priorityB
  })
}
