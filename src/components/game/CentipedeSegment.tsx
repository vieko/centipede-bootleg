'use client'

/**
 * CentipedeSegment Component
 *
 * Renders a single centipede segment (head or body) with smooth interpolation.
 * Pure visual component - receives segment data from parent.
 */

import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { CentipedeSegment as SegmentType, SegmentRole } from '@/lib/types'
import { COLORS, GRID_OFFSET_X, GRID_OFFSET_Z } from '@/lib/constants'

interface Props {
  segment: SegmentType
  cellSize: number
  segmentIndex: number // For alternating body colors
}

/**
 * Head mesh with eyes and mandibles
 */
function HeadMesh() {
  return (
    <group>
      {/* Main head body */}
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[0.7, 0.35, 0.7]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_HEAD} />
      </mesh>

      {/* Left eye */}
      <group position={[-0.2, 0.3, -0.3]}>
        <mesh>
          <boxGeometry args={[0.15, 0.15, 0.1]} />
          <meshStandardMaterial color={COLORS.CENTIPEDE_EYE} />
        </mesh>
        {/* Pupil */}
        <mesh position={[0, 0, -0.05]}>
          <boxGeometry args={[0.08, 0.08, 0.02]} />
          <meshStandardMaterial color={COLORS.CENTIPEDE_PUPIL} />
        </mesh>
      </group>

      {/* Right eye */}
      <group position={[0.2, 0.3, -0.3]}>
        <mesh>
          <boxGeometry args={[0.15, 0.15, 0.1]} />
          <meshStandardMaterial color={COLORS.CENTIPEDE_EYE} />
        </mesh>
        {/* Pupil */}
        <mesh position={[0, 0, -0.05]}>
          <boxGeometry args={[0.08, 0.08, 0.02]} />
          <meshStandardMaterial color={COLORS.CENTIPEDE_PUPIL} />
        </mesh>
      </group>

      {/* Left mandible */}
      <mesh position={[-0.15, 0.1, -0.4]}>
        <boxGeometry args={[0.1, 0.1, 0.15]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_MANDIBLE} />
      </mesh>

      {/* Right mandible */}
      <mesh position={[0.15, 0.1, -0.4]}>
        <boxGeometry args={[0.1, 0.1, 0.15]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_MANDIBLE} />
      </mesh>

      {/* Legs - left side */}
      <mesh position={[-0.35, 0.05, 0]}>
        <boxGeometry args={[0.1, 0.1, 0.08]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_LEG} />
      </mesh>
      <mesh position={[-0.35, 0.05, 0.2]}>
        <boxGeometry args={[0.1, 0.1, 0.08]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_LEG} />
      </mesh>

      {/* Legs - right side */}
      <mesh position={[0.35, 0.05, 0]}>
        <boxGeometry args={[0.1, 0.1, 0.08]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_LEG} />
      </mesh>
      <mesh position={[0.35, 0.05, 0.2]}>
        <boxGeometry args={[0.1, 0.1, 0.08]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_LEG} />
      </mesh>
    </group>
  )
}

/**
 * Body mesh with alternating colors
 */
function BodyMesh({ isAlternate }: { isAlternate: boolean }) {
  const bodyColor = isAlternate ? COLORS.CENTIPEDE_BODY_ALT : COLORS.CENTIPEDE_BODY

  return (
    <group>
      {/* Main body */}
      <mesh position={[0, 0.18, 0]}>
        <boxGeometry args={[0.6, 0.3, 0.6]} />
        <meshStandardMaterial color={bodyColor} />
      </mesh>

      {/* Legs - left side */}
      <mesh position={[-0.32, 0.05, -0.1]}>
        <boxGeometry args={[0.08, 0.08, 0.06]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_LEG} />
      </mesh>
      <mesh position={[-0.32, 0.05, 0.1]}>
        <boxGeometry args={[0.08, 0.08, 0.06]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_LEG} />
      </mesh>

      {/* Legs - right side */}
      <mesh position={[0.32, 0.05, -0.1]}>
        <boxGeometry args={[0.08, 0.08, 0.06]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_LEG} />
      </mesh>
      <mesh position={[0.32, 0.05, 0.1]}>
        <boxGeometry args={[0.08, 0.08, 0.06]} />
        <meshStandardMaterial color={COLORS.CENTIPEDE_LEG} />
      </mesh>
    </group>
  )
}

export function CentipedeSegment({ segment, cellSize, segmentIndex }: Props) {
  const groupRef = useRef<THREE.Group>(null)
  const lastRotation = useRef(0)

  // Convert grid position to world position
  const gridToWorld = useMemo(
    () => ({
      x: (col: number) => col - GRID_OFFSET_X,
      z: (row: number) => row - GRID_OFFSET_Z,
    }),
    [],
  )

  useFrame(() => {
    if (!groupRef.current) return

    // Lerp between prevGridPos and gridPos based on moveProgress
    const startX = gridToWorld.x(segment.prevGridPos.col) * cellSize
    const startZ = gridToWorld.z(segment.prevGridPos.row) * cellSize
    const endX = gridToWorld.x(segment.gridPos.col) * cellSize
    const endZ = gridToWorld.z(segment.gridPos.row) * cellSize

    groupRef.current.position.x = THREE.MathUtils.lerp(startX, endX, segment.moveProgress)
    groupRef.current.position.z = THREE.MathUtils.lerp(startZ, endZ, segment.moveProgress)

    // Calculate rotation to face direction of travel
    const dx = segment.gridPos.col - segment.prevGridPos.col
    const dz = segment.gridPos.row - segment.prevGridPos.row

    if (dx !== 0 || dz !== 0) {
      // atan2 gives us angle in radians
      // Note: In Three.js Y-up system, atan2(dx, dz) gives rotation for facing direction
      lastRotation.current = Math.atan2(dx, dz)
    }

    groupRef.current.rotation.y = lastRotation.current
  })

  // Initial position
  const initialX = gridToWorld.x(segment.gridPos.col) * cellSize
  const initialZ = gridToWorld.z(segment.gridPos.row) * cellSize

  return (
    <group ref={groupRef} position={[initialX, 0, initialZ]}>
      {segment.role === SegmentRole.HEAD ? (
        <HeadMesh />
      ) : (
        <BodyMesh isAlternate={segmentIndex % 2 === 1} />
      )}
    </group>
  )
}
