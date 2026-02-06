import { describe, it, expect } from 'vitest'
import {
  SCORE,
  BONUS_LIFE_THRESHOLD,
  MAX_LIVES,
  SPIDER_DISTANCE_CLOSE,
  SPIDER_DISTANCE_MEDIUM,
  getSpiderScore,
  checkBonusLife,
  calculateDistance,
} from '../scoring'

describe('getSpiderScore', () => {
  it('returns 900 for close kills (distance < 3)', () => {
    expect(getSpiderScore(0)).toBe(SCORE.SPIDER_CLOSE)
    expect(getSpiderScore(1)).toBe(SCORE.SPIDER_CLOSE)
    expect(getSpiderScore(2.99)).toBe(SCORE.SPIDER_CLOSE)
  })

  it('returns 600 for medium kills (3 <= distance < 6)', () => {
    expect(getSpiderScore(SPIDER_DISTANCE_CLOSE)).toBe(SCORE.SPIDER_MEDIUM)
    expect(getSpiderScore(4)).toBe(SCORE.SPIDER_MEDIUM)
    expect(getSpiderScore(5.99)).toBe(SCORE.SPIDER_MEDIUM)
  })

  it('returns 300 for far kills (distance >= 6)', () => {
    expect(getSpiderScore(SPIDER_DISTANCE_MEDIUM)).toBe(SCORE.SPIDER_FAR)
    expect(getSpiderScore(10)).toBe(SCORE.SPIDER_FAR)
    expect(getSpiderScore(100)).toBe(SCORE.SPIDER_FAR)
  })

  it('returns 900 for zero distance', () => {
    expect(getSpiderScore(0)).toBe(900)
  })
})

describe('checkBonusLife', () => {
  it('returns 0 when no threshold crossed', () => {
    expect(checkBonusLife(0, 100)).toBe(0)
    expect(checkBonusLife(11_000, 11_999)).toBe(0)
  })

  it('returns 1 when crossing a single threshold', () => {
    expect(checkBonusLife(11_000, 12_000)).toBe(1)
    expect(checkBonusLife(11_999, 12_001)).toBe(1)
  })

  it('returns 2 when crossing two thresholds at once', () => {
    expect(checkBonusLife(11_000, 24_000)).toBe(2)
  })

  it('returns 0 when score does not increase', () => {
    expect(checkBonusLife(12_000, 12_000)).toBe(0)
  })

  it('handles custom threshold', () => {
    expect(checkBonusLife(0, 5000, 5000)).toBe(1)
    expect(checkBonusLife(0, 15000, 5000)).toBe(3)
  })

  it('never returns negative', () => {
    // Hypothetical: newScore < previousScore
    expect(checkBonusLife(13_000, 1_000)).toBe(0)
  })
})

describe('calculateDistance', () => {
  it('returns 0 for same point', () => {
    expect(calculateDistance(5, 5, 5, 5)).toBe(0)
  })

  it('calculates horizontal distance', () => {
    expect(calculateDistance(0, 0, 3, 0)).toBe(3)
  })

  it('calculates vertical distance', () => {
    expect(calculateDistance(0, 0, 0, 4)).toBe(4)
  })

  it('calculates diagonal distance (3-4-5 triangle)', () => {
    expect(calculateDistance(0, 0, 3, 4)).toBe(5)
  })

  it('is commutative', () => {
    const d1 = calculateDistance(1, 2, 4, 6)
    const d2 = calculateDistance(4, 6, 1, 2)
    expect(d1).toBe(d2)
  })
})

describe('scoring constants', () => {
  it('has correct arcade values', () => {
    expect(SCORE.CENTIPEDE_HEAD).toBe(100)
    expect(SCORE.CENTIPEDE_BODY).toBe(10)
    expect(SCORE.MUSHROOM).toBe(1)
    expect(SCORE.FLEA).toBe(200)
    expect(SCORE.SCORPION).toBe(1000)
  })

  it('has correct bonus life threshold', () => {
    expect(BONUS_LIFE_THRESHOLD).toBe(12_000)
  })

  it('has correct max lives', () => {
    expect(MAX_LIVES).toBe(6)
  })
})
