'use client'

import { memo, useMemo } from 'react'
import * as THREE from 'three'
import { COLORS, CELL_SIZE } from '@/lib/constants'
import { gridToWorld } from '@/lib/utils'

interface MushroomProps {
  col: number
  row: number
  hp: number // 1-4
  poison: boolean
}

// Voxel sub-unit size (mushroom is built from small boxes)
const VOXEL_SIZE = CELL_SIZE * 0.2

// Shared geometry for all voxel boxes
const boxGeometry = new THREE.BoxGeometry(VOXEL_SIZE, VOXEL_SIZE, VOXEL_SIZE)

/**
 * Mushroom voxel component
 *
 * The mushroom is a 3-part voxel structure:
 * - Stem: center column at the bottom
 * - Cap: cross shape in the middle
 * - Cap top: single voxel on top
 *
 * HP visual states:
 * - 4 HP (full): All voxels rendered
 * - 3 HP: One quadrant of the cap removed
 * - 2 HP: Two quadrants removed (half cap)
 * - 1 HP: Only stem remains
 */
const Mushroom: React.FC<MushroomProps> = memo(({ col, row, hp, poison }) => {
  const pos = gridToWorld(col, row)

  // Create materials for stem and cap based on poison status
  const stemMaterial = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        color: poison ? COLORS.POISON_MUSHROOM : COLORS.MUSHROOM,
      }),
    [poison],
  )

  const capMaterial = useMemo(
    () =>
      new THREE.MeshLambertMaterial({
        color: poison ? COLORS.POISON_CAP : COLORS.MUSHROOM_CAP,
      }),
    [poison],
  )

  // Build voxel positions based on HP
  const voxels = useMemo(() => {
    const result: { position: [number, number, number]; material: THREE.Material }[] = []
    const halfVoxel = VOXEL_SIZE / 2

    // Stem - always visible (bottom center)
    // Stem is 2 voxels tall
    result.push({
      position: [0, halfVoxel, 0],
      material: stemMaterial,
    })
    result.push({
      position: [0, halfVoxel + VOXEL_SIZE, 0],
      material: stemMaterial,
    })

    if (hp >= 2) {
      // Cap base layer - cross shape at height 2
      const capY = halfVoxel + VOXEL_SIZE * 2

      // Center of cap
      result.push({ position: [0, capY, 0], material: capMaterial })

      // Front and back (Z axis)
      result.push({ position: [0, capY, VOXEL_SIZE], material: capMaterial })
      result.push({ position: [0, capY, -VOXEL_SIZE], material: capMaterial })

      // Left side (negative X)
      result.push({ position: [-VOXEL_SIZE, capY, 0], material: capMaterial })

      if (hp >= 3) {
        // Right side (positive X) - removed at HP 3
        result.push({ position: [VOXEL_SIZE, capY, 0], material: capMaterial })
      }

      if (hp >= 4) {
        // Cap top layer - only at full HP
        const topY = capY + VOXEL_SIZE
        result.push({ position: [0, topY, 0], material: capMaterial })

        // Additional cap corners for fuller look
        result.push({
          position: [-VOXEL_SIZE, capY, -VOXEL_SIZE],
          material: capMaterial,
        })
        result.push({
          position: [-VOXEL_SIZE, capY, VOXEL_SIZE],
          material: capMaterial,
        })
        result.push({
          position: [VOXEL_SIZE, capY, -VOXEL_SIZE],
          material: capMaterial,
        })
        result.push({
          position: [VOXEL_SIZE, capY, VOXEL_SIZE],
          material: capMaterial,
        })
      }
    }

    return result
  }, [hp, stemMaterial, capMaterial])

  return (
    <group position={[pos.x, 0, pos.z]}>
      {voxels.map((voxel, index) => (
        <mesh
          key={index}
          geometry={boxGeometry}
          material={voxel.material}
          position={voxel.position}
        />
      ))}
    </group>
  )
})

Mushroom.displayName = 'Mushroom'

export default Mushroom
