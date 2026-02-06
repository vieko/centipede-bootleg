/**
 * Scorpion Component
 *
 * A slow horizontal enemy that poisons mushrooms as it crosses the field.
 * Poisoned mushrooms cause the centipede to dive straight down.
 * Features an iconic curved tail with stinger.
 */

'use client'

import { useRef, useMemo, useState } from 'react'
import { Group } from 'three'
import { useFrame } from '@react-three/fiber'
import { useGameStore } from '@/stores/gameStore'
import { useEnemyStore } from '@/stores/enemyStore'
import { useGridStore } from '@/stores/gridStore'
import { updateScorpionPosition } from '@/lib/enemyAI'
import { GRID_COLS, GRID_OFFSET_X, GRID_OFFSET_Z, ENEMY_COLORS } from '@/lib/constants'
import type { GridBounds } from '@/lib/types'

interface ScorpionProps {
  id: string
  initialPosition: [number, number, number]
  direction: 1 | -1
  row: number
  gridBounds: GridBounds
}

export function Scorpion({ id, initialPosition, direction, row, gridBounds }: ScorpionProps) {
  const meshRef = useRef<Group>(null)
  const timeRef = useRef(0)
  const lastPoisonedCol = useRef(-1)
  const [animTime, setAnimTime] = useState(0)

  // Voxel size for building the scorpion
  const VOXEL = 0.1

  // Memoize geometry to avoid recreating
  const geometries = useMemo(
    () => ({
      bodySegment: [VOXEL * 4, VOXEL * 3, VOXEL * 4], // Body segments
      tailSegment: [VOXEL * 2.5, VOXEL * 2, VOXEL * 2.5], // Tail segments
      stinger: [VOXEL * 1, VOXEL * 2, VOXEL * 1], // Stinger tip
      claw: [VOXEL * 3, VOXEL * 2, VOXEL * 4], // Claws
      leg: [VOXEL * 1, VOXEL * 2, VOXEL * 1], // Legs
    }),
    [VOXEL],
  )

  useFrame((_state, rawDelta) => {
    const { status } = useGameStore.getState()
    if (status !== 'playing') return

    const delta = Math.min(rawDelta, 0.1)
    timeRef.current += delta
    setAnimTime(timeRef.current)

    const scorpion = useEnemyStore.getState().getScorpionById(id)
    if (!scorpion || !scorpion.active) return

    // Update scorpion position
    const result = updateScorpionPosition(scorpion, delta, gridBounds)

    if (result.exited) {
      useEnemyStore.getState().removeScorpion(id)
      return
    }

    // Poison mushrooms as we cross columns
    const currentCol = result.currentCol
    if (currentCol !== lastPoisonedCol.current && currentCol >= 0 && currentCol < GRID_COLS) {
      const gridStore = useGridStore.getState()
      // Check if there's a mushroom at this position
      if (gridStore.hasMushroom(currentCol, row)) {
        // Poison it
        gridStore.placeMushroom(currentCol, row, true)
      }
      lastPoisonedCol.current = currentCol
    }

    // Update store
    useEnemyStore.getState().updateScorpionPosition(id, result.position)

    // Sync mesh position
    if (meshRef.current) {
      const [x, y, z] = result.position
      meshRef.current.position.x = x - GRID_OFFSET_X
      meshRef.current.position.y = y
      meshRef.current.position.z = z - GRID_OFFSET_Z

      // Face direction of movement
      meshRef.current.rotation.y = direction === 1 ? -Math.PI / 2 : Math.PI / 2

      // Subtle body bob
      meshRef.current.position.y = y + Math.sin(timeRef.current * 4) * 0.02
    }
  })

  // Initial world position
  const [ix, iy, iz] = initialPosition
  const worldX = ix - GRID_OFFSET_X
  const worldZ = iz - GRID_OFFSET_Z

  // Tail animation
  const tailSway = Math.sin(animTime * 3) * 0.1
  const clawOpenClose = Math.sin(animTime * 4) * 0.1

  return (
    <group
      ref={meshRef}
      position={[worldX, iy, worldZ]}
      rotation={[0, direction === 1 ? -Math.PI / 2 : Math.PI / 2, 0]}
    >
      {/* Body segments (3-4 connected segments) */}
      {/* Front segment */}
      <mesh position={[0, 0.15, -0.2]}>
        <boxGeometry args={geometries.bodySegment as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_BODY}
          emissive={ENEMY_COLORS.SCORPION_BODY}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Middle segment */}
      <mesh position={[0, 0.15, 0.1]}>
        <boxGeometry args={geometries.bodySegment as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_BODY}
          emissive={ENEMY_COLORS.SCORPION_BODY}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Back segment */}
      <mesh position={[0, 0.15, 0.35]}>
        <boxGeometry args={geometries.bodySegment as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_BODY}
          emissive={ENEMY_COLORS.SCORPION_BODY}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Tail (curving upward and forward) */}
      {/* Tail segment 1 */}
      <mesh position={[0, 0.3, 0.5]} rotation={[-0.3 + tailSway, 0, 0]}>
        <boxGeometry args={geometries.tailSegment as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_TAIL}
          emissive={ENEMY_COLORS.SCORPION_TAIL}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Tail segment 2 */}
      <mesh position={[0, 0.5, 0.45]} rotation={[-0.8 + tailSway, 0, 0]}>
        <boxGeometry args={geometries.tailSegment as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_TAIL}
          emissive={ENEMY_COLORS.SCORPION_TAIL}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Tail segment 3 */}
      <mesh position={[0, 0.7, 0.3]} rotation={[-1.3 + tailSway, 0, 0]}>
        <boxGeometry args={geometries.tailSegment as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_TAIL}
          emissive={ENEMY_COLORS.SCORPION_TAIL}
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* Stinger (tip of tail) */}
      <mesh position={[0, 0.85, 0.1]} rotation={[-1.8 + tailSway, 0, 0]}>
        <boxGeometry args={geometries.stinger as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_STINGER}
          emissive={ENEMY_COLORS.SCORPION_STINGER}
          emissiveIntensity={0.8}
        />
      </mesh>

      {/* Claws (front pincers) */}
      {/* Left claw */}
      <mesh position={[-0.2 - clawOpenClose, 0.1, -0.45]} rotation={[0, -0.3, 0]}>
        <boxGeometry args={geometries.claw as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_CLAWS}
          emissive={ENEMY_COLORS.SCORPION_CLAWS}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Right claw */}
      <mesh position={[0.2 + clawOpenClose, 0.1, -0.45]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={geometries.claw as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SCORPION_CLAWS}
          emissive={ENEMY_COLORS.SCORPION_CLAWS}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Legs (6 total, 3 per side) */}
      {/* Left legs */}
      <mesh position={[-0.2, 0, -0.1]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial color={ENEMY_COLORS.SCORPION_BODY} />
      </mesh>
      <mesh position={[-0.2, 0, 0.1]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial color={ENEMY_COLORS.SCORPION_BODY} />
      </mesh>
      <mesh position={[-0.2, 0, 0.3]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial color={ENEMY_COLORS.SCORPION_BODY} />
      </mesh>

      {/* Right legs */}
      <mesh position={[0.2, 0, -0.1]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial color={ENEMY_COLORS.SCORPION_BODY} />
      </mesh>
      <mesh position={[0.2, 0, 0.1]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial color={ENEMY_COLORS.SCORPION_BODY} />
      </mesh>
      <mesh position={[0.2, 0, 0.3]} rotation={[0, 0, 0.5]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial color={ENEMY_COLORS.SCORPION_BODY} />
      </mesh>
    </group>
  )
}
