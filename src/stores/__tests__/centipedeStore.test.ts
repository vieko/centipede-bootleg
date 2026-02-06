import { describe, it, expect, beforeEach } from 'vitest'
import { useCentipedeStore } from '../centipedeStore'
import { Direction, SegmentRole } from '@/lib/types'

function resetStore() {
  useCentipedeStore.getState().resetAll()
}

describe('centipedeStore', () => {
  beforeEach(resetStore)

  describe('spawnChain', () => {
    it('creates a chain with correct length', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 10, Direction.RIGHT, 4)
      const { chains } = useCentipedeStore.getState()
      expect(chains.length).toBe(1)
      expect(chains[0].segments.length).toBe(10)
    })

    it('first segment is HEAD, rest are BODY', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 5, Direction.RIGHT, 4)
      const segments = useCentipedeStore.getState().chains[0].segments
      expect(segments[0].role).toBe(SegmentRole.HEAD)
      for (let i = 1; i < segments.length; i++) {
        expect(segments[i].role).toBe(SegmentRole.BODY)
      }
    })

    it('segments trail behind head in opposite direction (RIGHT)', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 4, Direction.RIGHT, 4)
      const segments = useCentipedeStore.getState().chains[0].segments
      expect(segments[0].gridPos.col).toBe(15)
      expect(segments[1].gridPos.col).toBe(14)
      expect(segments[2].gridPos.col).toBe(13)
      expect(segments[3].gridPos.col).toBe(12)
    })

    it('segments trail behind head in opposite direction (LEFT)', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 4, Direction.LEFT, 4)
      const segments = useCentipedeStore.getState().chains[0].segments
      expect(segments[0].gridPos.col).toBe(15)
      expect(segments[1].gridPos.col).toBe(16)
      expect(segments[2].gridPos.col).toBe(17)
      expect(segments[3].gridPos.col).toBe(18)
    })

    it('clamps segment columns to grid bounds', () => {
      // Spawn at col 2 going RIGHT with length 5 — body extends left to col -2
      useCentipedeStore.getState().spawnChain(2, 0, 5, Direction.RIGHT, 4)
      const segments = useCentipedeStore.getState().chains[0].segments
      for (const seg of segments) {
        expect(seg.gridPos.col).toBeGreaterThanOrEqual(0)
        expect(seg.gridPos.col).toBeLessThanOrEqual(29)
      }
    })

    it('sets chain as active', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 10, Direction.RIGHT, 4)
      expect(useCentipedeStore.getState().chains[0].active).toBe(true)
    })

    it('sets initial vertical direction to DOWN', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 10, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      expect(useCentipedeStore.getState().verticalDirs[chain.id]).toBe('DOWN')
    })

    it('enforces MAX_CHAINS limit (20)', () => {
      for (let i = 0; i < 25; i++) {
        useCentipedeStore.getState().spawnChain(15, 0, 1, Direction.RIGHT, 4)
      }
      const activeChains = useCentipedeStore.getState().chains.filter((c) => c.active)
      expect(activeChains.length).toBeLessThanOrEqual(20)
    })

    it('uses isMushroomAt to find valid spawn position', () => {
      const blocked = (col: number, row: number) => col === 15 && row === 0
      useCentipedeStore.getState().spawnChain(15, 0, 1, Direction.RIGHT, 4, blocked)
      const segments = useCentipedeStore.getState().chains[0].segments
      // Should not spawn at (15, 0) since it's blocked
      expect(segments[0].gridPos.col).not.toBe(15)
    })
  })

  describe('destroySegment', () => {
    it('marks segment as dead', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      const headId = chain.segments[0].id

      const pos = useCentipedeStore.getState().destroySegment(chain.id, headId)
      expect(pos).not.toBeNull()

      const updatedChain = useCentipedeStore.getState().chains[0]
      expect(updatedChain.segments[0].alive).toBe(false)
    })

    it('returns destroyed position', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      const headId = chain.segments[0].id

      const pos = useCentipedeStore.getState().destroySegment(chain.id, headId)
      expect(pos!.col).toBe(15)
      expect(pos!.row).toBe(0)
    })

    it('promotes next segment to HEAD when head is destroyed', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      const headId = chain.segments[0].id

      useCentipedeStore.getState().destroySegment(chain.id, headId)

      const updatedChain = useCentipedeStore.getState().chains[0]
      expect(updatedChain.segments[1].role).toBe(SegmentRole.HEAD)
    })

    it('reverses direction when head is destroyed', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      const headId = chain.segments[0].id

      useCentipedeStore.getState().destroySegment(chain.id, headId)

      const updatedChain = useCentipedeStore.getState().chains[0]
      expect(updatedChain.direction).toBe(Direction.LEFT)
    })

    it('splits chain when middle segment is destroyed', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 5, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      const middleId = chain.segments[2].id // middle segment

      useCentipedeStore.getState().destroySegment(chain.id, middleId)

      const { chains } = useCentipedeStore.getState()
      // Original chain + new split chain
      expect(chains.length).toBe(2)
    })

    it('new chain from split has a HEAD segment', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 5, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      const middleId = chain.segments[2].id

      useCentipedeStore.getState().destroySegment(chain.id, middleId)

      const newChain = useCentipedeStore.getState().chains[1]
      const heads = newChain.segments.filter((s) => s.role === SegmentRole.HEAD)
      expect(heads.length).toBe(1)
    })

    it('deactivates chain when all segments destroyed', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 1, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      const segId = chain.segments[0].id

      useCentipedeStore.getState().destroySegment(chain.id, segId)

      expect(useCentipedeStore.getState().chains[0].active).toBe(false)
    })

    it('guards against double-hit (returns null for dead segment)', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      const headId = chain.segments[0].id

      useCentipedeStore.getState().destroySegment(chain.id, headId)
      const secondHit = useCentipedeStore.getState().destroySegment(chain.id, headId)
      expect(secondHit).toBeNull()
    })

    it('returns null for non-existent segment', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      const result = useCentipedeStore.getState().destroySegment('fake-chain', 'fake-seg')
      expect(result).toBeNull()
    })
  })

  describe('resetAll', () => {
    it('clears all chains', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 10, Direction.RIGHT, 4)
      useCentipedeStore.getState().spawnChain(10, 0, 5, Direction.LEFT, 4)
      useCentipedeStore.getState().resetAll()
      expect(useCentipedeStore.getState().chains.length).toBe(0)
    })

    it('clears vertical dirs', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 10, Direction.RIGHT, 4)
      useCentipedeStore.getState().resetAll()
      expect(Object.keys(useCentipedeStore.getState().verticalDirs).length).toBe(0)
    })
  })

  describe('getActiveHeadCount', () => {
    it('returns 0 with no chains', () => {
      expect(useCentipedeStore.getState().getActiveHeadCount()).toBe(0)
    })

    it('counts active chains', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      useCentipedeStore.getState().spawnChain(10, 0, 3, Direction.LEFT, 4)
      expect(useCentipedeStore.getState().getActiveHeadCount()).toBe(2)
    })

    it('excludes inactive chains', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 1, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      useCentipedeStore.getState().destroySegment(chain.id, chain.segments[0].id)
      expect(useCentipedeStore.getState().getActiveHeadCount()).toBe(0)
    })
  })

  describe('getAllSegments', () => {
    it('returns all alive segments across chains', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      useCentipedeStore.getState().spawnChain(10, 0, 2, Direction.LEFT, 4)
      const segments = useCentipedeStore.getState().getAllSegments()
      expect(segments.length).toBe(5) // 3 + 2
    })

    it('excludes dead segments', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 3, Direction.RIGHT, 4)
      const chain = useCentipedeStore.getState().chains[0]
      useCentipedeStore.getState().destroySegment(chain.id, chain.segments[0].id)
      const segments = useCentipedeStore.getState().getAllSegments()
      expect(segments.length).toBe(2)
    })
  })

  describe('removeInactiveChains', () => {
    it('removes fully destroyed chains', () => {
      useCentipedeStore.getState().spawnChain(15, 0, 1, Direction.RIGHT, 4)
      useCentipedeStore.getState().spawnChain(10, 0, 3, Direction.LEFT, 4)

      const chain = useCentipedeStore.getState().chains[0]
      useCentipedeStore.getState().destroySegment(chain.id, chain.segments[0].id)

      useCentipedeStore.getState().removeInactiveChains()
      expect(useCentipedeStore.getState().chains.length).toBe(1)
      expect(useCentipedeStore.getState().chains[0].active).toBe(true)
    })
  })
})
