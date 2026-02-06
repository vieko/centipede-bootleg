'use client'

/**
 * Centipede Component
 *
 * Main renderer for all centipede chains.
 * Reads from centipedeStore, ticks movement, and renders all segments.
 */

import { useCallback, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useCentipedeStore } from '@/stores/centipedeStore'
import { useGridStore } from '@/stores/gridStore'
import { useGameStore } from '@/stores/gameStore'
import { CentipedeSegment } from './CentipedeSegment'
import { CellType, Direction } from '@/lib/types'
import {
  GRID_COLS,
  GRID_ROWS,
  PLAYER_AREA_START_ROW,
  CELL_SIZE,
  CENTIPEDE_BASE_SPEED,
  CENTIPEDE_MAX_SPEED,
  CENTIPEDE_SPEED_PER_LEVEL,
} from '@/lib/constants'

// Player zone is the bottom portion of the grid
const PLAYER_ZONE_TOP_ROW = PLAYER_AREA_START_ROW

// Interval for spawning solo centipedes when all chains are destroyed
const SOLO_SPAWN_INTERVAL = 2 // seconds

export function Centipede() {
  const chains = useCentipedeStore((s) => s.chains)
  const tickAll = useCentipedeStore((s) => s.tickAll)
  const spawnChain = useCentipedeStore((s) => s.spawnChain)
  const removeInactiveChains = useCentipedeStore((s) => s.removeInactiveChains)
  const getActiveHeadCount = useCentipedeStore((s) => s.getActiveHeadCount)

  const wave = useGameStore((s) => s.wave)
  const status = useGameStore((s) => s.status)

  const getCentipedeSpeed = useCallback((level: number) => {
    return Math.min(
      CENTIPEDE_BASE_SPEED + (level - 1) * CENTIPEDE_SPEED_PER_LEVEL,
      CENTIPEDE_MAX_SPEED,
    )
  }, [])

  // Track time for solo spawning
  const soloSpawnTimerRef = useRef(0)

  useFrame((_, delta) => {
    if (status !== 'playing') return

    // Clamp delta to avoid spiral-of-death on tab-away
    const clampedDelta = Math.min(delta, 0.1)

    // Read grid state once per frame (avoids React dependency on cells)
    const gridState = useGridStore.getState()
    const isMushroomAt = (col: number, row: number): boolean => {
      if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return false
      const cell = gridState.cells[row]?.[col]
      if (!cell) return false
      return cell.type === CellType.MUSHROOM || cell.type === CellType.POISON_MUSHROOM
    }
    const isPoisonAt = (col: number, row: number): boolean => {
      if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return false
      const cell = gridState.cells[row]?.[col]
      if (!cell) return false
      return cell.type === CellType.POISON_MUSHROOM
    }

    // Tick all centipede movement
    tickAll(clampedDelta, GRID_COLS, GRID_ROWS, PLAYER_ZONE_TOP_ROW, isMushroomAt, isPoisonAt)

    // Periodically remove inactive chains
    removeInactiveChains()

    // Spawn solo centipedes if all chains are destroyed
    const activeCount = getActiveHeadCount()
    if (activeCount === 0) {
      soloSpawnTimerRef.current += clampedDelta
      if (soloSpawnTimerRef.current >= SOLO_SPAWN_INTERVAL) {
        soloSpawnTimerRef.current = 0
        const speed = getCentipedeSpeed(wave)
        // Spawn a single-segment centipede from a random column at the top
        const randomCol = Math.floor(Math.random() * GRID_COLS)
        spawnChain(randomCol, 0, 1, Direction.LEFT, speed, isMushroomAt)
      }
    } else {
      soloSpawnTimerRef.current = 0
    }
  })

  // Don't render if not playing
  if (status !== 'playing') {
    return null
  }

  return (
    <group>
      {chains
        .filter((chain) => chain.active)
        .flatMap((chain) =>
          chain.segments
            .filter((seg) => seg.alive)
            .map((seg, idx) => (
              <CentipedeSegment
                key={seg.id}
                segment={seg}
                cellSize={CELL_SIZE}
                segmentIndex={idx}
              />
            )),
        )}
    </group>
  )
}

export default Centipede
