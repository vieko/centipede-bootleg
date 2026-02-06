/**
 * Collision Detection Hook
 *
 * Runs collision detection each frame and handles all collision responses.
 * This centralizes collision logic to avoid duplicate checks and ensure
 * consistent ordering of collision responses.
 */

import { useFrame } from '@react-three/fiber'
import { useGameStore } from '@/stores/gameStore'
import { usePlayerStore } from '@/stores/playerStore'
import { useBulletStore } from '@/stores/bulletStore'
import { useCentipedeStore } from '@/stores/centipedeStore'
import { useGridStore } from '@/stores/gridStore'
import { useEnemyStore } from '@/stores/enemyStore'
import { GRID_COLS, GRID_ROWS } from '@/lib/constants'
import { SCORE, getSpiderScore, calculateDistance } from '@/lib/scoring'
import {
  CollisionEntity,
  CollisionEvent,
  createAABB,
  detectCollisions,
  sortCollisionsByPriority,
} from '@/lib/collision'
import { SegmentRole } from '@/lib/types'

// Entity sizes for AABB creation
const PLAYER_HALF_SIZE = 0.4
const BULLET_HALF_WIDTH = 0.075
const BULLET_HALF_HEIGHT = 0.25
const SEGMENT_HALF_SIZE = 0.4
const SPIDER_HALF_SIZE = 0.5
const FLEA_HALF_SIZE = 0.3
const SCORPION_HALF_SIZE = 0.4

// Module-level tracking for per-frame collision handling
const processedBullets = new Set<string>()
let playerDiedThisFrame = false
let centipedeDestroyedThisFrame = false

/**
 * Hook that runs collision detection and handles responses each frame
 */
export function useCollision() {
  useFrame(() => {
    const gameStore = useGameStore.getState()
    if (gameStore.status !== 'playing') return

    // Reset per-frame tracking
    processedBullets.clear()
    playerDiedThisFrame = false
    centipedeDestroyedThisFrame = false

    // Gather all entities
    const entities = gatherEntities()

    if (entities.length === 0) return

    // Run collision detection
    const collisions = detectCollisions(entities, GRID_COLS, GRID_ROWS)

    if (collisions.length === 0) return

    // Sort for deterministic processing (bullets first)
    const sortedCollisions = sortCollisionsByPriority(collisions)

    // Process each collision
    for (const collision of sortedCollisions) {
      processCollision(collision)
    }

    // Check for level completion only when a centipede was actually destroyed
    if (centipedeDestroyedThisFrame) {
      checkLevelCompletion()
    }
  })
}

/**
 * Gather all active entities into collision entity format
 */
function gatherEntities(): CollisionEntity[] {
  const entities: CollisionEntity[] = []

  // Player
  const player = usePlayerStore.getState()
  if (player.status === 'alive') {
    // Check if player is invincible
    const isInvincible = player.invincibleUntil > Date.now()
    if (!isInvincible) {
      entities.push({
        id: 'player',
        type: 'player',
        position: { x: player.x, z: player.y },
        aabb: createAABB(player.x, player.y, PLAYER_HALF_SIZE, PLAYER_HALF_SIZE),
        gridX: Math.floor(player.x),
        gridZ: Math.floor(player.y),
      })
    }
  }

  // Bullet
  const bullet = useBulletStore.getState()
  if (bullet.active) {
    entities.push({
      id: 'bullet',
      type: 'bullet',
      position: { x: bullet.x, z: bullet.y },
      aabb: createAABB(bullet.x, bullet.y, BULLET_HALF_WIDTH, BULLET_HALF_HEIGHT),
      gridX: Math.floor(bullet.x),
      gridZ: Math.floor(bullet.y),
    })
  }

  // Centipede segments
  const centipedeStore = useCentipedeStore.getState()
  const allSegments = centipedeStore.getAllSegments()
  for (const { chainId, segment } of allSegments) {
    const x = segment.gridPos.col + 0.5 // Center of cell
    const z = segment.gridPos.row + 0.5
    entities.push({
      id: segment.id,
      type: segment.role === SegmentRole.HEAD ? 'centipede_head' : 'centipede_body',
      position: { x, z },
      aabb: createAABB(x, z, SEGMENT_HALF_SIZE, SEGMENT_HALF_SIZE),
      gridX: segment.gridPos.col,
      gridZ: segment.gridPos.row,
      data: { chainId },
    })
  }

  // Spiders
  const enemyStore = useEnemyStore.getState()
  for (const spider of enemyStore.spiders) {
    if (spider.active) {
      entities.push({
        id: spider.id,
        type: 'spider',
        position: { x: spider.position[0], z: spider.position[2] },
        aabb: createAABB(
          spider.position[0],
          spider.position[2],
          SPIDER_HALF_SIZE,
          SPIDER_HALF_SIZE
        ),
        gridX: Math.floor(spider.position[0]),
        gridZ: Math.floor(spider.position[2]),
      })
    }
  }

  // Fleas
  for (const flea of enemyStore.fleas) {
    if (flea.active) {
      entities.push({
        id: flea.id,
        type: 'flea',
        position: { x: flea.position[0], z: flea.position[2] },
        aabb: createAABB(
          flea.position[0],
          flea.position[2],
          FLEA_HALF_SIZE,
          FLEA_HALF_SIZE
        ),
        gridX: Math.floor(flea.position[0]),
        gridZ: Math.floor(flea.position[2]),
        data: { health: flea.health },
      })
    }
  }

  // Scorpions
  for (const scorpion of enemyStore.scorpions) {
    if (scorpion.active) {
      entities.push({
        id: scorpion.id,
        type: 'scorpion',
        position: { x: scorpion.position[0], z: scorpion.position[2] },
        aabb: createAABB(
          scorpion.position[0],
          scorpion.position[2],
          SCORPION_HALF_SIZE,
          SCORPION_HALF_SIZE
        ),
        gridX: Math.floor(scorpion.position[0]),
        gridZ: Math.floor(scorpion.position[2]),
      })
    }
  }

  return entities
}

/**
 * Process a single collision event
 */
function processCollision(collision: CollisionEvent) {
  const { entityA, entityB } = collision

  // Get entity types in a canonical order for easier matching
  const types = [entityA.type, entityB.type].sort()
  const typeKey = types.join('|')

  switch (typeKey) {
    case 'bullet|centipede_body':
    case 'bullet|centipede_head':
      handleBulletCentipedeCollision(
        entityA.type === 'bullet' ? entityA : entityB,
        entityA.type === 'bullet' ? entityB : entityA
      )
      break

    case 'bullet|mushroom':
      // Handled in Bullet.tsx directly for simplicity
      break

    case 'bullet|spider':
      handleBulletSpiderCollision(
        entityA.type === 'bullet' ? entityA : entityB,
        entityA.type === 'bullet' ? entityB : entityA
      )
      break

    case 'bullet|flea':
      handleBulletFleaCollision(
        entityA.type === 'bullet' ? entityA : entityB,
        entityA.type === 'bullet' ? entityB : entityA
      )
      break

    case 'bullet|scorpion':
      handleBulletScorpionCollision(
        entityA.type === 'bullet' ? entityA : entityB,
        entityA.type === 'bullet' ? entityB : entityA
      )
      break

    case 'centipede_body|player':
    case 'centipede_head|player':
      handlePlayerCentipedeCollision(
        entityA.type === 'player' ? entityA : entityB,
        entityA.type === 'player' ? entityB : entityA
      )
      break

    case 'player|spider':
      handlePlayerEnemyCollision(
        entityA.type === 'player' ? entityA : entityB,
        entityA.type === 'player' ? entityB : entityA
      )
      break

    case 'flea|player':
      handlePlayerEnemyCollision(
        entityA.type === 'player' ? entityA : entityB,
        entityA.type === 'player' ? entityB : entityA
      )
      break

    case 'player|scorpion':
      // Scorpion doesn't kill player in classic Centipede, it just poisons mushrooms
      break
  }
}

/**
 * Handle bullet hitting a centipede segment
 */
function handleBulletCentipedeCollision(
  bullet: CollisionEntity,
  segment: CollisionEntity
) {
  // Skip if bullet already processed
  if (processedBullets.has(bullet.id)) return
  processedBullets.add(bullet.id)

  const bulletStore = useBulletStore.getState()
  const centipedeStore = useCentipedeStore.getState()
  const gridStore = useGridStore.getState()
  const gameStore = useGameStore.getState()

  // Destroy the bullet
  bulletStore.deactivate()

  // Get the chain ID from segment data
  const chainId = segment.data?.chainId || ''

  // Destroy the segment and get its position
  const destroyedPos = centipedeStore.destroySegment(chainId, segment.id)
  centipedeDestroyedThisFrame = true

  if (destroyedPos) {
    // Spawn a mushroom at the destroyed segment's position
    // Only if there isn't already a mushroom there
    if (!gridStore.hasMushroom(destroyedPos.col, destroyedPos.row)) {
      gridStore.placeMushroom(destroyedPos.col, destroyedPos.row)
    }

    // Award score based on segment type
    const points =
      segment.type === 'centipede_head'
        ? SCORE.CENTIPEDE_HEAD
        : SCORE.CENTIPEDE_BODY
    gameStore.addScore(points)
  }
}

/**
 * Handle bullet hitting a spider
 */
function handleBulletSpiderCollision(
  bullet: CollisionEntity,
  spider: CollisionEntity
) {
  // Skip if bullet already processed
  if (processedBullets.has(bullet.id)) return
  processedBullets.add(bullet.id)

  const bulletStore = useBulletStore.getState()
  const enemyStore = useEnemyStore.getState()
  const gameStore = useGameStore.getState()
  const player = usePlayerStore.getState()

  // Destroy the bullet
  bulletStore.deactivate()

  // Remove the spider
  enemyStore.removeSpider(spider.id)

  // Calculate distance to player for score
  const distance = calculateDistance(
    spider.position.x,
    spider.position.z,
    player.x,
    player.y
  )
  const points = getSpiderScore(distance)
  gameStore.addScore(points)
}

/**
 * Handle bullet hitting a flea
 */
function handleBulletFleaCollision(
  bullet: CollisionEntity,
  flea: CollisionEntity
) {
  // Skip if bullet already processed
  if (processedBullets.has(bullet.id)) return
  processedBullets.add(bullet.id)

  const bulletStore = useBulletStore.getState()
  const enemyStore = useEnemyStore.getState()
  const gameStore = useGameStore.getState()

  // Destroy the bullet
  bulletStore.deactivate()

  // Hit the flea (takes 2 hits to kill)
  const killed = enemyStore.hitFlea(flea.id)

  // Only award points on destruction
  if (killed) {
    gameStore.addScore(SCORE.FLEA)
  }
}

/**
 * Handle bullet hitting a scorpion
 */
function handleBulletScorpionCollision(
  bullet: CollisionEntity,
  scorpion: CollisionEntity
) {
  // Skip if bullet already processed
  if (processedBullets.has(bullet.id)) return
  processedBullets.add(bullet.id)

  const bulletStore = useBulletStore.getState()
  const enemyStore = useEnemyStore.getState()
  const gameStore = useGameStore.getState()

  // Destroy the bullet
  bulletStore.deactivate()

  // Remove the scorpion
  enemyStore.removeScorpion(scorpion.id)

  // Award points
  gameStore.addScore(SCORE.SCORPION)
}

/**
 * Handle player colliding with centipede
 */
function handlePlayerCentipedeCollision(
  _player: CollisionEntity,
  _segment: CollisionEntity
) {
  // Prevent multiple deaths in one frame
  if (playerDiedThisFrame) return
  playerDiedThisFrame = true

  const playerStore = usePlayerStore.getState()
  const gameStore = useGameStore.getState()

  // Kill the player
  playerStore.kill()

  // Lose a life (this may trigger game over)
  gameStore.loseLife()
}

/**
 * Handle player colliding with enemy (spider, flea)
 */
function handlePlayerEnemyCollision(
  _player: CollisionEntity,
  enemy: CollisionEntity
) {
  // Prevent multiple deaths in one frame
  if (playerDiedThisFrame) return
  playerDiedThisFrame = true

  const playerStore = usePlayerStore.getState()
  const gameStore = useGameStore.getState()
  const enemyStore = useEnemyStore.getState()

  // Kill the player
  playerStore.kill()

  // Remove the enemy that killed the player
  if (enemy.type === 'spider') {
    enemyStore.removeSpider(enemy.id)
  } else if (enemy.type === 'flea') {
    enemyStore.removeFlea(enemy.id)
  }

  // Lose a life (this may trigger game over)
  gameStore.loseLife()
}

/**
 * Check if all centipedes are destroyed (level complete)
 */
function checkLevelCompletion() {
  const centipedeStore = useCentipedeStore.getState()
  const gameStore = useGameStore.getState()

  // Get count of active centipede heads
  const activeHeadCount = centipedeStore.getActiveHeadCount()

  if (activeHeadCount === 0) {
    // All centipedes destroyed - advance to next wave
    gameStore.nextWave()

    // TODO: Restore damaged mushrooms and award points
    // TODO: Spawn new centipede with increased difficulty
  }
}
