// src/components/game/Player.tsx

'use client'

import { useRef } from 'react'
import { Group } from 'three'
import { useInput } from '@/hooks/useInput'
import { useGameLoop } from '@/hooks/useGameLoop'
import { usePlayerStore } from '@/stores/playerStore'
import { useBulletStore } from '@/stores/bulletStore'
import { useGridStore } from '@/stores/gridStore'
import { useEnemyStore } from '@/stores/enemyStore'
import { useCentipedeStore } from '@/stores/centipedeStore'
import { useGameStore } from '@/stores/gameStore'
import {
  PLAYER_SPEED,
  GRID_COLS,
  GRID_ROWS,
  PLAYER_AREA_START_ROW,
  GRID_OFFSET_X,
  GRID_OFFSET_Z,
  COLORS,
} from '@/lib/constants'

const PLAYER_SIZE = 0.8 // slightly smaller than 1 cell for visual clearance
const PLAYER_HALF_SIZE = PLAYER_SIZE / 2
const DEATH_DURATION = 1.0 // seconds in "dying" state

export function Player() {
  const meshRef = useRef<Group>(null)
  const input = useInput()
  const deathTimer = useRef(0)
  const blinkTimer = useRef(0)

  useGameLoop((delta) => {
    const store = usePlayerStore.getState()
    const { status } = store

    // --- DYING STATE ---
    if (status === 'dying') {
      deathTimer.current += delta
      // Animate: scale down + flash (handled in render via store status)
      if (deathTimer.current >= DEATH_DURATION) {
        deathTimer.current = 0
        if (store.lives > 0) {
          store.respawn()
          // Reset all secondary enemies on respawn
          useEnemyStore.getState().reset()
        }
        // If lives === 0, game over is handled by gameStore
      }
      return
    }

    // --- RESPAWNING STATE ---
    if (status === 'respawning') {
      // Brief pause before granting control
      deathTimer.current += delta
      if (deathTimer.current >= 0.5) {
        deathTimer.current = 0
        store.finishRespawn()
      }
      return
    }

    // --- ALIVE STATE ---
    const { keys, justPressed } = input.current
    let dx = 0
    let dy = 0

    if (keys.has('arrowleft') || keys.has('a')) dx -= 1
    if (keys.has('arrowright') || keys.has('d')) dx += 1
    if (keys.has('arrowup') || keys.has('w')) dy -= 1 // up = toward top of screen = decreasing y in grid coords
    if (keys.has('arrowdown') || keys.has('s')) dy += 1

    // Normalize diagonal movement so it's not faster
    if (dx !== 0 && dy !== 0) {
      const inv = 1 / Math.SQRT2
      dx *= inv
      dy *= inv
    }

    let newX = store.x + dx * PLAYER_SPEED * delta
    let newY = store.y + dy * PLAYER_SPEED * delta

    // --- BOUNDARY CLAMPING ---
    const halfSize = PLAYER_HALF_SIZE
    newX = Math.max(halfSize, Math.min(GRID_COLS - halfSize, newX))
    newY = Math.max(PLAYER_AREA_START_ROW + halfSize, Math.min(GRID_ROWS - halfSize, newY))

    // --- MUSHROOM COLLISION ---
    // Check which grid cells the player's bounding box overlaps.
    // If any contain a mushroom, reject movement on that axis.
    const gridStore = useGridStore.getState()
    const minCol = Math.floor(newX - halfSize)
    const maxCol = Math.floor(newX + halfSize - 0.001)
    const minRow = Math.floor(newY - halfSize)
    const maxRow = Math.floor(newY + halfSize - 0.001)

    let blockedX = false
    let blockedY = false

    for (let col = minCol; col <= maxCol; col++) {
      for (let row = minRow; row <= maxRow; row++) {
        if (gridStore.hasMushroom(col, row)) {
          // Determine which axis is blocked
          // Test X-only movement
          const testX = store.x + dx * PLAYER_SPEED * delta
          const txMin = Math.floor(testX - halfSize)
          const txMax = Math.floor(testX + halfSize - 0.001)
          if (col >= txMin && col <= txMax) blockedX = true
          // Test Y-only movement
          const testY = store.y + dy * PLAYER_SPEED * delta
          const tyMin = Math.floor(testY - halfSize)
          const tyMax = Math.floor(testY + halfSize - 0.001)
          if (row >= tyMin && row <= tyMax) blockedY = true
        }
      }
    }

    if (blockedX) newX = store.x
    if (blockedY) newY = store.y

    store.setPosition(newX, newY)

    // --- ENEMY COLLISION (only if not invincible) ---
    const isInvincible = store.invincibleUntil > Date.now()

    if (!isInvincible) {
      // Check collision with centipede segments
      const centipedeStore = useCentipedeStore.getState()
      const allSegments = centipedeStore.getAllSegments()

      for (const { segment } of allSegments) {
        // AABB collision: player vs centipede segment
        const segX = segment.gridPos.col + 0.5
        const segZ = segment.gridPos.row + 0.5
        const segHalf = 0.4

        // Check AABB overlap
        if (
          newX - halfSize < segX + segHalf &&
          newX + halfSize > segX - segHalf &&
          newY - halfSize < segZ + segHalf &&
          newY + halfSize > segZ - segHalf
        ) {
          // Player hit by centipede
          killPlayer(store)
          return
        }
      }

      // Check collision with spider
      const enemyStore = useEnemyStore.getState()

      for (const spider of enemyStore.spiders) {
        if (!spider.active) continue

        const spiderHalf = 0.5
        if (
          newX - halfSize < spider.position[0] + spiderHalf &&
          newX + halfSize > spider.position[0] - spiderHalf &&
          newY - halfSize < spider.position[2] + spiderHalf &&
          newY + halfSize > spider.position[2] - spiderHalf
        ) {
          // Player hit by spider - spider also dies
          enemyStore.removeSpider(spider.id)
          killPlayer(store)
          return
        }
      }

      // Check collision with flea
      for (const flea of enemyStore.fleas) {
        if (!flea.active) continue

        const fleaHalf = 0.3
        if (
          newX - halfSize < flea.position[0] + fleaHalf &&
          newX + halfSize > flea.position[0] - fleaHalf &&
          newY - halfSize < flea.position[2] + fleaHalf &&
          newY + halfSize > flea.position[2] - fleaHalf
        ) {
          // Player hit by flea - flea also dies
          enemyStore.removeFlea(flea.id)
          killPlayer(store)
          return
        }
      }

      // Note: Scorpion doesn't kill player in classic Centipede
    }

    // --- SHOOTING ---
    if (justPressed.has(' ')) {
      justPressed.delete(' ')
      useBulletStore.getState().fire(newX, newY - 0.5) // fire from top of ship
    }

    // --- SYNC MESH ---
    if (meshRef.current) {
      // Convert grid position to world position
      meshRef.current.position.x = newX - GRID_OFFSET_X
      meshRef.current.position.z = newY - GRID_OFFSET_Z
    }

    // --- BLINK EFFECT FOR INVINCIBILITY ---
    const invincibleUntil = store.invincibleUntil
    if (invincibleUntil > Date.now() && meshRef.current) {
      blinkTimer.current += delta
      // Toggle visibility every 100ms
      meshRef.current.visible = Math.floor(blinkTimer.current * 10) % 2 === 0
    } else if (meshRef.current) {
      meshRef.current.visible = true
      blinkTimer.current = 0
    }
  })

  // --- RENDER ---
  const status = usePlayerStore((s) => s.status)
  const x = usePlayerStore((s) => s.x)
  const y = usePlayerStore((s) => s.y)

  // Initial position for the mesh
  const worldX = x - GRID_OFFSET_X
  const worldZ = y - GRID_OFFSET_Z

  if (status === 'dying') {
    // Render explosion / flash effect
    return (
      <group ref={meshRef} position={[worldX, 0.2, worldZ]}>
        <mesh>
          <boxGeometry args={[0.8, 0.4, 0.8]} />
          <meshStandardMaterial
            color={COLORS.DEATH_FLASH}
            emissive={COLORS.DEATH_EMISSIVE}
            emissiveIntensity={2}
          />
        </mesh>
      </group>
    )
  }

  // Normal / respawning render
  return (
    <group ref={meshRef} position={[worldX, 0, worldZ]}>
      {/* Ship body */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[0.6, 0.4, 0.8]} />
        <meshStandardMaterial color={COLORS.PLAYER} />
      </mesh>
      {/* Ship nose / barrel */}
      <mesh position={[0, 0.25, -0.35]}>
        <boxGeometry args={[0.2, 0.2, 0.3]} />
        <meshStandardMaterial color={COLORS.PLAYER_NOSE} />
      </mesh>
    </group>
  )
}

/**
 * Helper to kill the player and trigger game over if needed
 */
function killPlayer(playerStore: ReturnType<typeof usePlayerStore.getState>) {
  playerStore.kill()
  useGameStore.getState().loseLife()
}
