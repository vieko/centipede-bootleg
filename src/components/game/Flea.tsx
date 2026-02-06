/**
 * Flea Component
 *
 * A fast-falling enemy that drops straight down through the field,
 * leaving a trail of mushrooms behind. Takes two hits to kill.
 * First hit makes it fall faster and change color.
 */

'use client'

import { useRef, useMemo } from 'react'
import { Group } from 'three'
import { useFrame } from '@react-three/fiber'
import { useGameStore } from '@/stores/gameStore'
import { useEnemyStore } from '@/stores/enemyStore'
import { useGridStore } from '@/stores/gridStore'
import { updateFleaPosition } from '@/lib/enemyAI'
import {
  GRID_COLS,
  GRID_ROWS,
  GRID_OFFSET_X,
  GRID_OFFSET_Z,
  ENEMY_COLORS,
  FLEA_MUSHROOM_CHANCE,
} from '@/lib/constants'

interface FleaProps {
  id: string
  initialPosition: [number, number, number]
}

export function Flea({ id, initialPosition }: FleaProps) {
  const meshRef = useRef<Group>(null)
  const timeRef = useRef(0)

  // Voxel size for building the flea
  const VOXEL = 0.1

  // Memoize geometry to avoid recreating
  const geometries = useMemo(
    () => ({
      body: [VOXEL * 4, VOXEL * 8, VOXEL * 3], // Elongated vertical body
      head: [VOXEL * 3, VOXEL * 3, VOXEL * 3], // Head
      leg: [VOXEL * 1.5, VOXEL * 3, VOXEL * 1], // Legs (spring-like)
      antenna: [VOXEL * 0.5, VOXEL * 4, VOXEL * 0.5], // Antennae
    }),
    [VOXEL],
  )

  useFrame((_state, rawDelta) => {
    const { status } = useGameStore.getState()
    if (status !== 'playing') return

    const delta = Math.min(rawDelta, 0.1)
    timeRef.current += delta

    const flea = useEnemyStore.getState().getFleaById(id)
    if (!flea || !flea.active) return

    // Update flea position
    const result = updateFleaPosition(flea, delta, GRID_ROWS)

    if (result.exited) {
      useEnemyStore.getState().removeFlea(id)
      return
    }

    // Check if we've entered a new row and should place a mushroom
    if (
      result.currentRow > flea.lastMushroomRow &&
      result.currentRow >= 0 &&
      result.currentRow < GRID_ROWS
    ) {
      // Random chance to place mushroom
      if (Math.random() < FLEA_MUSHROOM_CHANCE) {
        const col = Math.floor(flea.position[0])
        // Only place if the cell is empty (no stacking)
        const gridStore = useGridStore.getState()
        if (col >= 0 && col < GRID_COLS && !gridStore.hasMushroom(col, result.currentRow)) {
          gridStore.placeMushroom(col, result.currentRow, false)
        }
      }
    }

    // Update store
    useEnemyStore.getState().updateFleaPosition(id, result.position, result.currentRow)

    // Sync mesh position
    if (meshRef.current) {
      const [x, y, z] = result.position
      meshRef.current.position.x = x - GRID_OFFSET_X
      meshRef.current.position.y = y
      meshRef.current.position.z = z - GRID_OFFSET_Z

      // Add horizontal wobble when damaged (faster)
      if (flea.health === 1) {
        meshRef.current.position.x += Math.sin(timeRef.current * 30) * 0.1
      }
    }
  })

  // Get current flea state for rendering
  const flea = useEnemyStore((s) => s.fleas.find((f) => f.id === id))
  const isDamaged = flea?.health === 1

  // Initial world position
  const [ix, iy, iz] = initialPosition
  const worldX = ix - GRID_OFFSET_X
  const worldZ = iz - GRID_OFFSET_Z

  // Colors change when damaged
  const bodyColor = isDamaged ? ENEMY_COLORS.FLEA_DAMAGED : ENEMY_COLORS.FLEA_BODY
  const headColor = isDamaged ? ENEMY_COLORS.FLEA_DAMAGED : ENEMY_COLORS.FLEA_HEAD
  const emissiveIntensity = isDamaged ? 0.8 : 0.3

  return (
    <group ref={meshRef} position={[worldX, iy, worldZ]}>
      {/* Main body (elongated vertical) */}
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={geometries.body as [number, number, number]} />
        <meshStandardMaterial
          color={bodyColor}
          emissive={bodyColor}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>

      {/* Head (on top) */}
      <mesh position={[0, 0.65, 0]}>
        <boxGeometry args={geometries.head as [number, number, number]} />
        <meshStandardMaterial
          color={headColor}
          emissive={headColor}
          emissiveIntensity={emissiveIntensity + 0.1}
        />
      </mesh>

      {/* Antennae (two thin boxes on top of head) */}
      <mesh position={[-0.08, 0.9, 0]} rotation={[0, 0, -0.3]}>
        <boxGeometry args={geometries.antenna as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.FLEA_LEGS}
          emissive={ENEMY_COLORS.FLEA_LEGS}
          emissiveIntensity={0.2}
        />
      </mesh>
      <mesh position={[0.08, 0.9, 0]} rotation={[0, 0, 0.3]}>
        <boxGeometry args={geometries.antenna as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.FLEA_LEGS}
          emissive={ENEMY_COLORS.FLEA_LEGS}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Legs (4 small boxes at bottom, angled outward like springs) */}
      {/* Front left */}
      <mesh position={[-0.12, 0.05, -0.08]} rotation={[0.2, 0, -0.4]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.FLEA_LEGS}
          emissive={ENEMY_COLORS.FLEA_LEGS}
          emissiveIntensity={0.1}
        />
      </mesh>
      {/* Front right */}
      <mesh position={[0.12, 0.05, -0.08]} rotation={[0.2, 0, 0.4]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.FLEA_LEGS}
          emissive={ENEMY_COLORS.FLEA_LEGS}
          emissiveIntensity={0.1}
        />
      </mesh>
      {/* Back left */}
      <mesh position={[-0.12, 0.05, 0.08]} rotation={[-0.2, 0, -0.4]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.FLEA_LEGS}
          emissive={ENEMY_COLORS.FLEA_LEGS}
          emissiveIntensity={0.1}
        />
      </mesh>
      {/* Back right */}
      <mesh position={[0.12, 0.05, 0.08]} rotation={[-0.2, 0, 0.4]}>
        <boxGeometry args={geometries.leg as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.FLEA_LEGS}
          emissive={ENEMY_COLORS.FLEA_LEGS}
          emissiveIntensity={0.1}
        />
      </mesh>
    </group>
  )
}
