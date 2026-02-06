/**
 * Spider Component
 *
 * A bouncing, erratic enemy that moves diagonally in the player zone.
 * Destroys mushrooms it touches and threatens the player directly.
 * Built from voxel-style box geometries for retro aesthetic.
 */

'use client'

import { useRef, useMemo, useState } from 'react'
import { Group } from 'three'
import { useFrame } from '@react-three/fiber'
import { useGameStore } from '@/stores/gameStore'
import { useEnemyStore } from '@/stores/enemyStore'
import { updateSpiderPosition } from '@/lib/enemyAI'
import { GRID_OFFSET_X, GRID_OFFSET_Z, ENEMY_COLORS } from '@/lib/constants'
import type { GridBounds } from '@/lib/types'

interface SpiderProps {
  id: string
  initialPosition: [number, number, number]
  gridBounds: GridBounds
}

export function Spider({ id, initialPosition, gridBounds }: SpiderProps) {
  const meshRef = useRef<Group>(null)
  const timeRef = useRef(0)
  const legAnimRef = useRef(0)
  const [legAnimTime, setLegAnimTime] = useState(0)

  // Voxel size for building the spider
  const VOXEL = 0.12

  // Memoize geometry to avoid recreating
  const geometries = useMemo(
    () => ({
      body: [VOXEL * 4, VOXEL * 3, VOXEL * 5], // Main body
      head: [VOXEL * 3, VOXEL * 2.5, VOXEL * 3], // Head
      abdomen: [VOXEL * 5, VOXEL * 4, VOXEL * 6], // Abdomen
      leg: [VOXEL * 0.8, VOXEL * 0.8, VOXEL * 4], // Legs
      eye: [VOXEL * 0.8, VOXEL * 0.8, VOXEL * 0.8], // Eyes
    }),
    [VOXEL],
  )

  useFrame((_state, rawDelta) => {
    const { status } = useGameStore.getState()
    if (status !== 'playing') return

    const delta = Math.min(rawDelta, 0.1)
    timeRef.current += delta
    legAnimRef.current += delta * 12 // Leg animation speed
    setLegAnimTime(legAnimRef.current)

    const spider = useEnemyStore.getState().getSpiderById(id)
    if (!spider || !spider.active) return

    // Update spider position
    const result = updateSpiderPosition(spider, delta, gridBounds)

    if (result.exited) {
      useEnemyStore.getState().removeSpider(id)
      return
    }

    // Update store
    useEnemyStore.getState().updateSpiderPosition(id, result.position, result.waypoint)

    // Sync mesh position (convert grid to world coords)
    if (meshRef.current) {
      const [x, y, z] = result.position
      meshRef.current.position.x = x - GRID_OFFSET_X
      meshRef.current.position.y = y
      meshRef.current.position.z = z - GRID_OFFSET_Z

      // Subtle Y-axis bob
      meshRef.current.position.y = y + Math.sin(timeRef.current * 8) * 0.05

      // Face direction of movement
      const dx = result.waypoint[0] - x
      if (Math.abs(dx) > 0.1) {
        meshRef.current.rotation.y = dx > 0 ? 0 : Math.PI
      }
    }
  })

  // Initial world position
  const [ix, iy, iz] = initialPosition
  const worldX = ix - GRID_OFFSET_X
  const worldZ = iz - GRID_OFFSET_Z

  // Leg positions (4 pairs, angled outward)
  const legOffsets = [
    // Front left pair
    { x: -0.2, z: -0.15, angle: -0.4, pair: 0 },
    // Front right pair
    { x: 0.2, z: -0.15, angle: 0.4, pair: 0 },
    // Middle-front left
    { x: -0.25, z: 0, angle: -0.6, pair: 1 },
    // Middle-front right
    { x: 0.25, z: 0, angle: 0.6, pair: 1 },
    // Middle-back left
    { x: -0.25, z: 0.15, angle: -0.7, pair: 2 },
    // Middle-back right
    { x: 0.25, z: 0.15, angle: 0.7, pair: 2 },
    // Back left
    { x: -0.2, z: 0.25, angle: -0.5, pair: 3 },
    // Back right
    { x: 0.2, z: 0.25, angle: 0.5, pair: 3 },
  ]

  return (
    <group ref={meshRef} position={[worldX, iy, worldZ]}>
      {/* Abdomen (back, larger section) */}
      <mesh position={[0, 0.15, 0.15]}>
        <boxGeometry args={geometries.abdomen as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SPIDER_BODY}
          emissive={ENEMY_COLORS.SPIDER_BODY}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Body (middle section) */}
      <mesh position={[0, 0.12, -0.1]}>
        <boxGeometry args={geometries.body as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SPIDER_BODY}
          emissive={ENEMY_COLORS.SPIDER_BODY}
          emissiveIntensity={0.2}
        />
      </mesh>

      {/* Head (front) */}
      <mesh position={[0, 0.1, -0.25]}>
        <boxGeometry args={geometries.head as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SPIDER_BODY}
          emissive={ENEMY_COLORS.SPIDER_BODY}
          emissiveIntensity={0.3}
        />
      </mesh>

      {/* Eyes */}
      <mesh position={[-0.08, 0.15, -0.35]}>
        <boxGeometry args={geometries.eye as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SPIDER_EYES}
          emissive={ENEMY_COLORS.SPIDER_EYES}
          emissiveIntensity={1}
        />
      </mesh>
      <mesh position={[0.08, 0.15, -0.35]}>
        <boxGeometry args={geometries.eye as [number, number, number]} />
        <meshStandardMaterial
          color={ENEMY_COLORS.SPIDER_EYES}
          emissive={ENEMY_COLORS.SPIDER_EYES}
          emissiveIntensity={1}
        />
      </mesh>

      {/* Legs - 8 legs in 4 pairs */}
      {legOffsets.map((leg, i) => {
        // Alternate leg pairs bob up/down
        const bobOffset = leg.pair % 2 === 0 ? 0 : Math.PI
        const legBob = Math.sin(legAnimTime + bobOffset) * 0.03

        return (
          <mesh key={i} position={[leg.x, 0.05 + legBob, leg.z]} rotation={[0, 0, leg.angle]}>
            <boxGeometry args={geometries.leg as [number, number, number]} />
            <meshStandardMaterial
              color={ENEMY_COLORS.SPIDER_LEGS}
              emissive={ENEMY_COLORS.SPIDER_LEGS}
              emissiveIntensity={0.1}
            />
          </mesh>
        )
      })}
    </group>
  )
}
