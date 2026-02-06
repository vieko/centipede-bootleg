/**
 * Centipede Store
 *
 * Manages all centipede chains and their segments.
 * Handles spawning, movement ticks, splitting, and destruction.
 */

import { create } from 'zustand'
import { CentipedeChain, CentipedeSegment, Direction, GridPosition, SegmentRole } from '@/lib/types'
import {
  computeNextMoveWithBounce,
  computeDiveMove,
  shouldTriggerDive,
  VerticalDir,
  findValidSpawnPosition,
} from '@/lib/centipedeAI'

// Maximum number of active chains to prevent performance issues
const MAX_CHAINS = 20

// Maximum cell moves per frame to prevent teleporting
const MAX_MOVES_PER_FRAME = 3

interface CentipedeState {
  chains: CentipedeChain[]
  // Per-chain vertical direction tracking (keyed by chain id)
  verticalDirs: Record<string, VerticalDir>

  // Actions
  spawnChain: (
    startCol: number,
    startRow: number,
    length: number,
    direction: Direction,
    speed: number,
    isMushroomAt?: (col: number, row: number) => boolean,
  ) => void
  tickAll: (
    delta: number,
    gridCols: number,
    gridRows: number,
    playerZoneTopRow: number,
    isMushroomAt: (col: number, row: number) => boolean,
    isPoisonAt: (col: number, row: number) => boolean,
  ) => void
  destroySegment: (chainId: string, segmentId: string) => GridPosition | null
  removeInactiveChains: () => void
  resetAll: () => void
  getActiveHeadCount: () => number
  getAllSegments: () => { chainId: string; segment: CentipedeSegment }[]
}

/**
 * Generate a unique ID
 */
function generateId(): string {
  return Math.random().toString(36).substring(2, 9)
}

export const useCentipedeStore = create<CentipedeState>((set, get) => ({
  chains: [],
  verticalDirs: {},

  spawnChain: (startCol, startRow, length, direction, speed, isMushroomAt) => {
    const state = get()

    // Enforce maximum chain count
    if (state.chains.filter((c) => c.active).length >= MAX_CHAINS) {
      return
    }

    const chainId = `chain-${generateId()}`
    const segments: CentipedeSegment[] = []

    // Find a valid spawn position if callback provided
    let spawnCol = startCol
    let spawnRow = startRow
    if (isMushroomAt) {
      const validPos = findValidSpawnPosition(
        startCol,
        startRow,
        30, // GRID_COLS - avoiding circular import
        31, // GRID_ROWS
        isMushroomAt,
      )
      spawnCol = validPos.col
      spawnRow = validPos.row
    }

    for (let i = 0; i < length; i++) {
      // Body segments trail behind the head in the opposite direction
      const col = direction === Direction.RIGHT ? spawnCol - i : spawnCol + i

      // Clamp column to grid bounds
      const clampedCol = Math.max(0, Math.min(29, col)) // GRID_COLS - 1

      const pos: GridPosition = { col: clampedCol, row: spawnRow }
      segments.push({
        id: `seg-${chainId}-${i}`,
        role: i === 0 ? SegmentRole.HEAD : SegmentRole.BODY,
        gridPos: { ...pos },
        prevGridPos: { ...pos },
        moveProgress: 0,
        alive: true,
      })
    }

    set((state) => ({
      chains: [
        ...state.chains,
        {
          id: chainId,
          segments,
          direction,
          diveMode: false,
          speed,
          active: true,
        },
      ],
      verticalDirs: { ...state.verticalDirs, [chainId]: 'DOWN' },
    }))
  },

  tickAll: (delta, gridCols, gridRows, playerZoneTopRow, isMushroomAt, isPoisonAt) => {
    set((state) => {
      const newChains = state.chains.map((chain) => {
        if (!chain.active) return chain

        const newSegments = [...chain.segments]
        let chainDirection = chain.direction
        let chainDiveMode = chain.diveMode
        let verticalDir = state.verticalDirs[chain.id] || 'DOWN'

        // Process segments front-to-back (head first)
        for (let i = 0; i < newSegments.length; i++) {
          const segment = newSegments[i]
          if (!segment.alive) continue

          // Clone segment for mutation
          const newSegment = { ...segment }
          newSegment.moveProgress += chain.speed * delta

          // Process moves while moveProgress >= 1 (max 3 per frame)
          let movesThisFrame = 0
          while (newSegment.moveProgress >= 1 && movesThisFrame < MAX_MOVES_PER_FRAME) {
            newSegment.moveProgress -= 1
            movesThisFrame++

            if (newSegment.role === SegmentRole.HEAD) {
              // Check for poison dive trigger before moving
              if (
                !chainDiveMode &&
                shouldTriggerDive(newSegment.gridPos, chainDirection, isPoisonAt)
              ) {
                chainDiveMode = true
              }

              if (chainDiveMode) {
                // Dive mode: move straight down
                const diveResult = computeDiveMove(newSegment.gridPos, gridRows, playerZoneTopRow)

                newSegment.prevGridPos = { ...newSegment.gridPos }
                newSegment.gridPos = diveResult.nextPos

                if (diveResult.reachedPlayerZone) {
                  chainDiveMode = false
                }
              } else {
                // Normal movement with bounce
                const moveResult = computeNextMoveWithBounce(
                  newSegment.gridPos,
                  chainDirection,
                  verticalDir,
                  gridCols,
                  gridRows,
                  isMushroomAt,
                  playerZoneTopRow,
                )

                newSegment.prevGridPos = { ...newSegment.gridPos }
                newSegment.gridPos = moveResult.nextPos
                chainDirection = moveResult.nextDirection
                verticalDir = moveResult.verticalDir
              }
            } else {
              // Body segment: follow the segment ahead
              const leaderIndex = i - 1
              if (leaderIndex >= 0) {
                const leader = newSegments[leaderIndex]
                newSegment.prevGridPos = { ...newSegment.gridPos }
                newSegment.gridPos = { ...leader.prevGridPos }
              }
            }
          }

          newSegments[i] = newSegment
        }

        return {
          ...chain,
          segments: newSegments,
          direction: chainDirection,
          diveMode: chainDiveMode,
        }
      })

      // Update vertical directions
      const newVerticalDirs = { ...state.verticalDirs }
      newChains.forEach((chain, index) => {
        const oldChain = state.chains[index]
        if (oldChain && chain.active) {
          // The vertical dir was updated in the loop above, we need to track it
          // For now, we'll compute it based on movement patterns
        }
      })

      return { chains: newChains, verticalDirs: newVerticalDirs }
    })
  },

  destroySegment: (chainId, segmentId) => {
    const state = get()
    const chainIndex = state.chains.findIndex((c) => c.id === chainId)

    // If chain not found by chainId, search all chains by segmentId
    let actualChainIndex = chainIndex
    let actualSegmentIndex = -1

    if (chainIndex === -1) {
      // Search all chains
      for (let i = 0; i < state.chains.length; i++) {
        const chain = state.chains[i]
        const segIdx = chain.segments.findIndex((s) => s.id === segmentId)
        if (segIdx !== -1) {
          actualChainIndex = i
          actualSegmentIndex = segIdx
          break
        }
      }
    } else {
      actualSegmentIndex = state.chains[chainIndex].segments.findIndex((s) => s.id === segmentId)
    }

    if (actualChainIndex === -1 || actualSegmentIndex === -1) {
      return null
    }

    const chain = state.chains[actualChainIndex]
    const segment = chain.segments[actualSegmentIndex]

    // Guard against double-hit
    if (!segment.alive) {
      return null
    }

    const destroyedPos = { ...segment.gridPos }

    set((state) => {
      const newChains = [...state.chains]
      const chain = { ...newChains[actualChainIndex] }
      const segments = [...chain.segments]

      // Mark segment as dead
      segments[actualSegmentIndex] = { ...segments[actualSegmentIndex], alive: false }

      const aliveSegments = segments.filter((s) => s.alive)

      if (aliveSegments.length === 0) {
        // Chain fully destroyed
        chain.active = false
        chain.segments = segments
        newChains[actualChainIndex] = chain
        return { chains: newChains }
      }

      // Check if we need to split
      const isHead = actualSegmentIndex === 0
      const isTail =
        actualSegmentIndex === segments.length - 1 ||
        segments.slice(actualSegmentIndex + 1).every((s) => !s.alive)
      const isMiddle = !isHead && !isTail

      if (isHead) {
        // Destroying the head: promote next alive segment to head with reversed direction
        const newHeadIndex = segments.findIndex((s, i) => i > actualSegmentIndex && s.alive)
        if (newHeadIndex !== -1) {
          segments[newHeadIndex] = {
            ...segments[newHeadIndex],
            role: SegmentRole.HEAD,
          }
          // Reverse direction
          chain.direction = chain.direction === Direction.LEFT ? Direction.RIGHT : Direction.LEFT
        }
        chain.segments = segments
        newChains[actualChainIndex] = chain
      } else if (isMiddle && state.chains.filter((c) => c.active).length < MAX_CHAINS) {
        // Splitting: segments before destroyed stay, segments after become new chain
        const segmentsBefore = segments.slice(0, actualSegmentIndex + 1)
        const segmentsAfter = segments.slice(actualSegmentIndex + 1)

        // First alive segment in trailing group becomes the new head
        const newHeadIdx = segmentsAfter.findIndex((s) => s.alive)
        if (newHeadIdx !== -1) {
          segmentsAfter[newHeadIdx] = {
            ...segmentsAfter[newHeadIdx],
            role: SegmentRole.HEAD,
          }

          // Create new chain for trailing segments
          const newChainId = `chain-${generateId()}`
          const renamedSegmentsAfter = segmentsAfter.map((s, i) => ({
            ...s,
            id: `seg-${newChainId}-${i}`,
          }))

          const newChain: CentipedeChain = {
            id: newChainId,
            segments: renamedSegmentsAfter,
            direction: chain.direction,
            diveMode: chain.diveMode,
            speed: chain.speed,
            active: true,
          }

          chain.segments = segmentsBefore
          newChains[actualChainIndex] = chain
          newChains.push(newChain)

          // Copy vertical direction for new chain
          const newVerticalDirs = {
            ...state.verticalDirs,
            [newChainId]: state.verticalDirs[chain.id] || 'DOWN',
          }

          return { chains: newChains, verticalDirs: newVerticalDirs }
        } else {
          chain.segments = segments
          newChains[actualChainIndex] = chain
        }
      } else {
        // Tail destroyed or max chains reached: just mark dead, no split
        chain.segments = segments
        newChains[actualChainIndex] = chain
      }

      return { chains: newChains }
    })

    return destroyedPos
  },

  removeInactiveChains: () => {
    set((state) => ({
      chains: state.chains.filter((c) => c.active),
    }))
  },

  resetAll: () => {
    set({
      chains: [],
      verticalDirs: {},
    })
  },

  getActiveHeadCount: () => {
    return get().chains.filter((c) => c.active).length
  },

  getAllSegments: () => {
    const result: { chainId: string; segment: CentipedeSegment }[] = []
    for (const chain of get().chains) {
      if (!chain.active) continue
      for (const segment of chain.segments) {
        if (segment.alive) {
          result.push({ chainId: chain.id, segment })
        }
      }
    }
    return result
  },
}))
