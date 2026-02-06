/**
 * EnemyManager Component
 *
 * Orchestrates all secondary enemies (Spider, Flea, Scorpion).
 * Handles spawn timing, rendering, and collision detection.
 */

'use client'

import { useGameLoop } from '@/hooks/useGameLoop'
import { useEnemyStore } from '@/stores/enemyStore'
import { useGridStore } from '@/stores/gridStore'
import { useGameStore } from '@/stores/gameStore'
import { usePlayerStore } from '@/stores/playerStore'
import { useBulletStore } from '@/stores/bulletStore'
import { Spider } from './Spider'
import { Flea } from './Flea'
import { Scorpion } from './Scorpion'
import { calculateSpiderScore } from '@/lib/enemyAI'
import { GRID_COLS, GRID_ROWS, FLEA_SCORE, SCORPION_SCORE, SPIDER_ZONE_ROWS } from '@/lib/constants'
import type { GridBounds } from '@/lib/types'

// Grid bounds for enemy movement
const GRID_BOUNDS: GridBounds = {
  minX: 0,
  maxX: GRID_COLS - 1,
  minZ: 0,
  maxZ: GRID_ROWS - 1,
}

// Spider zone (bottom 6 rows)
const SPIDER_BOUNDS: GridBounds = {
  minX: 0,
  maxX: GRID_COLS - 1,
  minZ: GRID_ROWS - SPIDER_ZONE_ROWS,
  maxZ: GRID_ROWS - 1,
}

// Collision detection helper - AABB check
function checkCollision(
  pos1: [number, number, number],
  size1: { width: number; height: number },
  pos2: { x: number; y: number },
  size2: { width: number; height: number },
): boolean {
  const halfW1 = size1.width / 2
  const halfH1 = size1.height / 2
  const halfW2 = size2.width / 2
  const halfH2 = size2.height / 2

  // pos1 is [x, y, z] where z is the row position
  const x1 = pos1[0]
  const z1 = pos1[2]

  return (
    x1 - halfW1 < pos2.x + halfW2 &&
    x1 + halfW1 > pos2.x - halfW2 &&
    z1 - halfH1 < pos2.y + halfH2 &&
    z1 + halfH1 > pos2.y - halfH2
  )
}

export function EnemyManager() {
  const spiders = useEnemyStore((s) => s.spiders)
  const fleas = useEnemyStore((s) => s.fleas)
  const scorpions = useEnemyStore((s) => s.scorpions)

  // Spawn tick and collision detection
  useGameLoop((delta) => {
    const enemyStore = useEnemyStore.getState()
    const gridStore = useGridStore.getState()
    const gameStore = useGameStore.getState()
    const playerStore = usePlayerStore.getState()
    const bulletStore = useBulletStore.getState()

    const level = gameStore.wave
    const mushroomCount = gridStore.countMushroomsInPlayerZone()

    // Tick enemy spawns
    enemyStore.tick(delta, level, mushroomCount)

    // Skip collision checks if player is not alive
    if (playerStore.status !== 'alive') return

    const playerPos = { x: playerStore.x, y: playerStore.y }
    const playerSize = { width: 0.8, height: 0.8 }

    // --- SPIDER COLLISIONS ---
    for (const spider of enemyStore.spiders) {
      if (!spider.active) continue

      // Spider vs Player
      if (checkCollision(spider.position, { width: 0.8, height: 0.8 }, playerPos, playerSize)) {
        playerStore.kill()
        return // Stop processing after player death
      }

      // Spider vs Mushrooms (destroy on contact)
      const spiderCol = Math.floor(spider.position[0])
      const spiderRow = Math.floor(spider.position[2])
      if (gridStore.hasMushroom(spiderCol, spiderRow)) {
        gridStore.clearCell(spiderCol, spiderRow)
      }

      // Bullet vs Spider
      if (bulletStore.active) {
        const bulletCol = Math.floor(bulletStore.x)
        const bulletRow = Math.floor(bulletStore.y)
        if (
          Math.abs(bulletCol - spider.position[0]) < 0.6 &&
          Math.abs(bulletRow - spider.position[2]) < 0.6
        ) {
          // Calculate score based on distance
          const playerWorldPos: [number, number, number] = [playerPos.x, 0, playerPos.y]
          const score = calculateSpiderScore(spider.position, playerWorldPos, SPIDER_ZONE_ROWS)
          gameStore.addScore(score)
          enemyStore.removeSpider(spider.id)
          bulletStore.deactivate()
        }
      }
    }

    // --- FLEA COLLISIONS ---
    for (const flea of enemyStore.fleas) {
      if (!flea.active) continue

      // Flea vs Player
      if (checkCollision(flea.position, { width: 0.5, height: 0.8 }, playerPos, playerSize)) {
        playerStore.kill()
        return
      }

      // Bullet vs Flea
      if (bulletStore.active) {
        const bulletCol = Math.floor(bulletStore.x)
        const bulletRow = Math.floor(bulletStore.y)
        if (
          Math.abs(bulletCol - flea.position[0]) < 0.5 &&
          Math.abs(bulletRow - flea.position[2]) < 0.6
        ) {
          const killed = enemyStore.hitFlea(flea.id)
          if (killed) {
            gameStore.addScore(FLEA_SCORE)
          }
          bulletStore.deactivate()
        }
      }
    }

    // --- SCORPION COLLISIONS ---
    for (const scorpion of enemyStore.scorpions) {
      if (!scorpion.active) continue

      // Scorpion vs Player (unlikely but handle it)
      if (checkCollision(scorpion.position, { width: 1.0, height: 0.6 }, playerPos, playerSize)) {
        playerStore.kill()
        return
      }

      // Bullet vs Scorpion
      if (bulletStore.active) {
        const bulletCol = Math.floor(bulletStore.x)
        const bulletRow = Math.floor(bulletStore.y)
        if (
          Math.abs(bulletCol - scorpion.position[0]) < 0.7 &&
          Math.abs(bulletRow - scorpion.position[2]) < 0.5
        ) {
          gameStore.addScore(SCORPION_SCORE)
          enemyStore.removeScorpion(scorpion.id)
          bulletStore.deactivate()
        }
      }
    }
  })

  return (
    <>
      {/* Render all active spiders */}
      {spiders.map((spider) => (
        <Spider
          key={spider.id}
          id={spider.id}
          initialPosition={spider.position}
          gridBounds={SPIDER_BOUNDS}
        />
      ))}

      {/* Render all active fleas */}
      {fleas.map((flea) => (
        <Flea key={flea.id} id={flea.id} initialPosition={flea.position} />
      ))}

      {/* Render all active scorpions */}
      {scorpions.map((scorpion) => (
        <Scorpion
          key={scorpion.id}
          id={scorpion.id}
          initialPosition={scorpion.position}
          direction={scorpion.direction}
          row={scorpion.row}
          gridBounds={GRID_BOUNDS}
        />
      ))}
    </>
  )
}
