'use client'

import { useMemo } from 'react'
import * as THREE from 'three'
import {
  GRID_COLS,
  GRID_ROWS,
  CELL_SIZE,
  GRID_OFFSET_X,
  GRID_OFFSET_Z,
  SHOW_DEBUG_GRID,
  COLORS,
} from '@/lib/constants'

/**
 * Debug Grid Overlay
 *
 * Renders faint lines at cell boundaries for development visualization.
 * Controlled by SHOW_DEBUG_GRID constant.
 */
export default function Grid() {
  const linePositions = useMemo(() => {
    if (!SHOW_DEBUG_GRID) return null

    const positions: number[] = []

    // Calculate grid boundaries in world space
    const startX = -GRID_OFFSET_X * CELL_SIZE - CELL_SIZE / 2
    const endX = (GRID_COLS - 1 - GRID_OFFSET_X) * CELL_SIZE + CELL_SIZE / 2
    const startZ = -GRID_OFFSET_Z * CELL_SIZE - CELL_SIZE / 2
    const endZ = (GRID_ROWS - 1 - GRID_OFFSET_Z) * CELL_SIZE + CELL_SIZE / 2

    const y = 0.01 // Slightly above ground to avoid z-fighting

    // Vertical lines (along Z axis, one for each column boundary)
    for (let col = 0; col <= GRID_COLS; col++) {
      const x = (col - GRID_OFFSET_X) * CELL_SIZE - CELL_SIZE / 2
      positions.push(x, y, startZ)
      positions.push(x, y, endZ)
    }

    // Horizontal lines (along X axis, one for each row boundary)
    for (let row = 0; row <= GRID_ROWS; row++) {
      const z = (row - GRID_OFFSET_Z) * CELL_SIZE - CELL_SIZE / 2
      positions.push(startX, y, z)
      positions.push(endX, y, z)
    }

    return new Float32Array(positions)
  }, [])

  const geometry = useMemo(() => {
    if (!linePositions) return null

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3))
    return geo
  }, [linePositions])

  // Return null if debug grid is disabled or geometry is not ready
  if (!SHOW_DEBUG_GRID || !geometry) {
    return null
  }

  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial color={COLORS.GRID_LINE} transparent opacity={0.5} />
    </lineSegments>
  )
}
