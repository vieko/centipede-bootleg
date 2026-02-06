'use client'

import { useEffect, useRef } from 'react'
import { OrthographicCamera } from '@react-three/drei'
import {
  GRID_COLS,
  GRID_ROWS,
  COLORS,
  AMBIENT_INTENSITY,
  DIRECTIONAL_INTENSITY,
  DIRECTIONAL_POSITION,
  CENTIPEDE_BASE_LENGTH,
  CENTIPEDE_LENGTH_PER_LEVEL,
  CENTIPEDE_MAX_LENGTH,
  CENTIPEDE_BASE_SPEED,
  CENTIPEDE_SPEED_PER_LEVEL,
  CENTIPEDE_MAX_SPEED,
} from '@/lib/constants'
import { CellType, Direction } from '@/lib/types'
import { useGridStore } from '@/stores/gridStore'
import { useGameStore } from '@/stores/gameStore'
import { usePlayerStore } from '@/stores/playerStore'
import { useBulletStore } from '@/stores/bulletStore'
import { useCentipedeStore } from '@/stores/centipedeStore'
import { useEnemyStore } from '@/stores/enemyStore'
import { useGameInput } from '@/hooks/useGameInput'
import { useCollision } from '@/hooks/useCollision'
import Grid from './Grid'
import Mushroom from './Mushroom'
import { Player } from './Player'
import { Bullet } from './Bullet'
import { Centipede } from './Centipede'
import { EnemyManager } from './EnemyManager'
// Visual effects
import { Particles } from './Particles'
import { ScorePopups } from './ScorePopup'
import { ScreenFlash } from './ScreenFlash'
import { PostProcessing } from './PostProcessing'

/**
 * GameScene - Main R3F scene component
 *
 * Sets up:
 * - Orthographic camera looking down at the grid
 * - Ambient and directional lighting
 * - Debug grid overlay (if enabled)
 * - Mushroom field rendering from grid store
 */
export default function GameScene() {
  const cells = useGridStore((s) => s.cells)
  const initGrid = useGridStore((s) => s.initGrid)
  const screen = useGameStore((s) => s.screen)
  const wave = useGameStore((s) => s.wave)
  const resetPlayer = usePlayerStore((s) => s.resetPlayer)
  const resetBullet = useBulletStore((s) => s.reset)
  const resetCentipede = useCentipedeStore((s) => s.resetAll)
  const spawnChain = useCentipedeStore((s) => s.spawnChain)
  const resetEnemies = useEnemyStore((s) => s.reset)

  // Track the last wave we spawned a centipede for
  const lastSpawnedWave = useRef(0)

  // Enable game input handling (pause, etc.)
  useGameInput()

  // Run centralized collision detection each frame
  useCollision()

  // Initialize grid on first mount only
  useEffect(() => {
    if (cells.length === 0) {
      initGrid()
    }
  }, [cells.length, initGrid])

  // Handle game start/reset
  useEffect(() => {
    if (screen === 'playing' && lastSpawnedWave.current === 0) {
      // Game just started - reset everything and spawn initial centipede
      resetPlayer()
      resetBullet()
      resetCentipede()
      resetEnemies()

      // Reinitialize grid with fresh mushrooms
      initGrid()

      // Spawn initial centipede
      const length = Math.min(CENTIPEDE_BASE_LENGTH, CENTIPEDE_MAX_LENGTH)
      const speed = CENTIPEDE_BASE_SPEED
      const isMushroomAt = (col: number, row: number) =>
        useGridStore.getState().hasMushroom(col, row)

      spawnChain(
        GRID_COLS - 1, // Start at right edge
        0, // Top row
        length,
        Direction.LEFT,
        speed,
        isMushroomAt
      )

      lastSpawnedWave.current = 1
    }
  }, [screen, resetPlayer, resetBullet, resetCentipede, resetEnemies, initGrid, spawnChain])

  // Handle wave progression - spawn new centipede when wave changes
  useEffect(() => {
    if (screen === 'playing' && wave > lastSpawnedWave.current) {
      // New wave started - spawn a new centipede with increased difficulty
      const length = Math.min(
        CENTIPEDE_BASE_LENGTH + (wave - 1) * CENTIPEDE_LENGTH_PER_LEVEL,
        CENTIPEDE_MAX_LENGTH
      )
      const speed = Math.min(
        CENTIPEDE_BASE_SPEED + (wave - 1) * CENTIPEDE_SPEED_PER_LEVEL,
        CENTIPEDE_MAX_SPEED
      )

      const isMushroomAt = (col: number, row: number) =>
        useGridStore.getState().hasMushroom(col, row)

      spawnChain(
        GRID_COLS - 1,
        0,
        length,
        Direction.LEFT,
        speed,
        isMushroomAt
      )

      lastSpawnedWave.current = wave
    }
  }, [wave, screen, spawnChain])

  // Reset tracking when returning to menu
  useEffect(() => {
    if (screen === 'menu') {
      lastSpawnedWave.current = 0
    }
  }, [screen])

  // Camera frustum calculation:
  // The grid spans X: -14.5 to +14.5 (30 cols) and Z: -15 to +15 (31 rows)
  // Add 1 unit margin on each side
  const frustumWidth = GRID_COLS + 2 // 32
  const frustumHeight = GRID_ROWS + 2 // 33

  // Half-dimensions for orthographic camera
  const halfWidth = frustumWidth / 2
  const halfHeight = frustumHeight / 2

  return (
    <>
      {/* Orthographic camera looking straight down at the grid */}
      <OrthographicCamera
        makeDefault
        position={[0, 50, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        zoom={1}
        left={-halfWidth}
        right={halfWidth}
        top={halfHeight}
        bottom={-halfHeight}
        near={0.1}
        far={100}
      />

      {/* Lighting */}
      <ambientLight intensity={AMBIENT_INTENSITY} color={COLORS.AMBIENT_LIGHT} />
      <directionalLight
        intensity={DIRECTIONAL_INTENSITY}
        color={COLORS.DIRECTIONAL_LIGHT}
        position={DIRECTIONAL_POSITION}
      />

      {/* Debug grid overlay */}
      <Grid />

      {/* Mushroom field - render from grid store */}
      {cells.flatMap((row, rowIdx) =>
        row.map((cell, colIdx) => {
          if (cell.type === CellType.EMPTY) return null
          return (
            <Mushroom
              key={`m-${colIdx}-${rowIdx}`}
              col={colIdx}
              row={rowIdx}
              hp={cell.hp}
              poison={cell.type === CellType.POISON_MUSHROOM}
            />
          )
        }),
      )}

      {/* Player ship */}
      <Player />

      {/* Bullet */}
      <Bullet />

      {/* Centipede */}
      <Centipede />

      {/* Secondary Enemies (Spider, Flea, Scorpion) */}
      <EnemyManager />

      {/* Visual Effects */}
      <Particles />
      <ScorePopups />
      <ScreenFlash />
      <PostProcessing />
    </>
  )
}
