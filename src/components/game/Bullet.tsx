// src/components/game/Bullet.tsx

'use client'

import { useRef } from 'react'
import { Mesh } from 'three'
import { useGameLoop } from '@/hooks/useGameLoop'
import { useBulletStore } from '@/stores/bulletStore'
import { useGridStore } from '@/stores/gridStore'
import { useCentipedeStore } from '@/stores/centipedeStore'
import { useEnemyStore } from '@/stores/enemyStore'
import { useGameStore } from '@/stores/gameStore'
import { usePlayerStore } from '@/stores/playerStore'
import { BULLET_SPEED, GRID_OFFSET_X, GRID_OFFSET_Z, COLORS } from '@/lib/constants'
import { SCORE, getSpiderScore, calculateDistance } from '@/lib/scoring'
import { SegmentRole } from '@/lib/types'
// Audio and visual effects
import {
  playCentipedeKill,
  playSpiderKill,
  playFleaKill,
  playScorpionKill,
  playMushroomHit,
} from '@/lib/audio'
import { spawnParticleBurst, PARTICLE_COLORS } from '@/components/game/Particles'
import { spawnScorePopup } from '@/components/game/ScorePopup'

export function Bullet() {
  const meshRef = useRef<Mesh>(null)

  useGameLoop((delta) => {
    const bullet = useBulletStore.getState()
    if (!bullet.active) return

    const newY = bullet.y - BULLET_SPEED * delta // moving "up" = decreasing y in grid coords

    // --- OFF-SCREEN CHECK ---
    if (newY < 0) {
      bullet.deactivate()
      return
    }

    // --- COLLISION: MUSHROOM ---
    const col = Math.floor(bullet.x)
    const row = Math.floor(newY)
    const gridStore = useGridStore.getState()
    const gameStore = useGameStore.getState()

    if (gridStore.hasMushroom(col, row)) {
      const cell = gridStore.cells[row]?.[col]
      const hp = cell?.hp ?? 4
      gridStore.damageMushroom(col, row) // reduce HP by 1; remove if HP reaches 0
      gameStore.addScore(SCORE.MUSHROOM) // 1 point per shot

      // Audio feedback - pitch varies with damage
      playMushroomHit(5 - hp) // stage 1-4 based on remaining HP

      // If mushroom was destroyed (hp was 1), spawn particles
      if (hp === 1) {
        const worldX = col - GRID_OFFSET_X
        const worldZ = row - GRID_OFFSET_Z
        spawnParticleBurst(worldX, 0.3, worldZ, PARTICLE_COLORS.MUSHROOM)
      }

      bullet.deactivate()
      return
    }

    // --- COLLISION: CENTIPEDE SEGMENT ---
    const centipedeStore = useCentipedeStore.getState()
    const allSegments = centipedeStore.getAllSegments()

    for (const { chainId, segment } of allSegments) {
      // Check if bullet overlaps with this segment's grid cell
      if (segment.gridPos.col === col && segment.gridPos.row === row) {
        // Destroy the segment
        const destroyedPos = centipedeStore.destroySegment(chainId, segment.id)

        if (destroyedPos) {
          // Spawn mushroom at destroyed position (if not already occupied)
          if (!gridStore.hasMushroom(destroyedPos.col, destroyedPos.row)) {
            gridStore.placeMushroom(destroyedPos.col, destroyedPos.row)
          }

          // Award points based on segment type
          const points =
            segment.role === SegmentRole.HEAD
              ? SCORE.CENTIPEDE_HEAD
              : SCORE.CENTIPEDE_BODY
          gameStore.addScore(points)

          // Audio and visual effects
          playCentipedeKill()
          const worldX = destroyedPos.col - GRID_OFFSET_X
          const worldZ = destroyedPos.row - GRID_OFFSET_Z
          spawnParticleBurst(worldX, 0.3, worldZ, PARTICLE_COLORS.CENTIPEDE)
          spawnScorePopup(worldX, worldZ, points)
        }

        bullet.deactivate()
        return
      }
    }

    // --- COLLISION: SPIDER ---
    const enemyStore = useEnemyStore.getState()
    const playerStore = usePlayerStore.getState()

    for (const spider of enemyStore.spiders) {
      if (!spider.active) continue

      // Simple grid-based collision for spider
      const spiderCol = Math.floor(spider.position[0])
      const spiderRow = Math.floor(spider.position[2])

      if (spiderCol === col && spiderRow === row) {
        // Calculate distance for score
        const distance = calculateDistance(
          spider.position[0],
          spider.position[2],
          playerStore.x,
          playerStore.y
        )
        const points = getSpiderScore(distance)

        enemyStore.removeSpider(spider.id)
        gameStore.addScore(points)

        // Audio and visual effects
        playSpiderKill(points)
        const worldX = spider.position[0] - GRID_OFFSET_X
        const worldZ = spider.position[2] - GRID_OFFSET_Z
        spawnParticleBurst(worldX, 0.3, worldZ, PARTICLE_COLORS.SPIDER)
        spawnScorePopup(worldX, worldZ, points)

        bullet.deactivate()
        return
      }
    }

    // --- COLLISION: FLEA ---
    for (const flea of enemyStore.fleas) {
      if (!flea.active) continue

      const fleaCol = Math.floor(flea.position[0])
      const fleaRow = Math.floor(flea.position[2])

      if (fleaCol === col && fleaRow === row) {
        // Flea takes 2 hits to kill
        const killed = enemyStore.hitFlea(flea.id)
        if (killed) {
          gameStore.addScore(SCORE.FLEA)

          // Audio and visual effects on kill
          playFleaKill()
          const worldX = flea.position[0] - GRID_OFFSET_X
          const worldZ = flea.position[2] - GRID_OFFSET_Z
          spawnParticleBurst(worldX, 0.3, worldZ, PARTICLE_COLORS.FLEA)
          spawnScorePopup(worldX, worldZ, SCORE.FLEA)
        }
        bullet.deactivate()
        return
      }
    }

    // --- COLLISION: SCORPION ---
    for (const scorpion of enemyStore.scorpions) {
      if (!scorpion.active) continue

      const scorpionCol = Math.floor(scorpion.position[0])
      const scorpionRow = Math.floor(scorpion.position[2])

      if (scorpionCol === col && scorpionRow === row) {
        enemyStore.removeScorpion(scorpion.id)
        gameStore.addScore(SCORE.SCORPION)

        // Audio and visual effects
        playScorpionKill()
        const worldX = scorpion.position[0] - GRID_OFFSET_X
        const worldZ = scorpion.position[2] - GRID_OFFSET_Z
        spawnParticleBurst(worldX, 0.3, worldZ, PARTICLE_COLORS.SCORPION)
        spawnScorePopup(worldX, worldZ, SCORE.SCORPION)

        bullet.deactivate()
        return
      }
    }

    bullet.setPosition(bullet.x, newY)

    // --- SYNC MESH ---
    if (meshRef.current) {
      meshRef.current.position.x = bullet.x - GRID_OFFSET_X
      meshRef.current.position.z = newY - GRID_OFFSET_Z
    }
  })

  const active = useBulletStore((s) => s.active)
  const x = useBulletStore((s) => s.x)
  const y = useBulletStore((s) => s.y)

  if (!active) return null

  // Initial position for the mesh
  const worldX = x - GRID_OFFSET_X
  const worldZ = y - GRID_OFFSET_Z

  return (
    <mesh ref={meshRef} position={[worldX, 0.3, worldZ]}>
      <boxGeometry args={[0.15, 0.5, 0.15]} />
      <meshStandardMaterial
        color={COLORS.BULLET}
        emissive={COLORS.BULLET_EMISSIVE}
        emissiveIntensity={1.5}
      />
    </mesh>
  )
}
