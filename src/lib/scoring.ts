/**
 * Scoring System
 *
 * Classic Centipede arcade scoring values and helper functions.
 * All point values follow the original arcade game exactly.
 */

// Score values for each entity type
export const SCORE = {
  CENTIPEDE_HEAD: 100,
  CENTIPEDE_BODY: 10,
  MUSHROOM: 1, // per shot (4 shots to destroy = 4 points total)
  MUSHROOM_RESTORE: 5, // points awarded per mushroom restored between levels
  SPIDER_CLOSE: 900,
  SPIDER_MEDIUM: 600,
  SPIDER_FAR: 300,
  FLEA: 200,
  SCORPION: 1000,
} as const

// Bonus life threshold (classic arcade value)
export const BONUS_LIFE_THRESHOLD = 12_000

// Maximum lives (prevent runaway stacking)
export const MAX_LIVES = 6

// Spider distance thresholds (in grid units)
export const SPIDER_DISTANCE_CLOSE = 3
export const SPIDER_DISTANCE_MEDIUM = 6

/**
 * Get the score for killing a spider based on distance to player.
 * Classic Centipede awards more points for closer kills.
 *
 * @param distanceToPlayer - Euclidean distance in grid units
 * @returns Score value (900/600/300)
 */
export function getSpiderScore(distanceToPlayer: number): number {
  if (distanceToPlayer < SPIDER_DISTANCE_CLOSE) {
    return SCORE.SPIDER_CLOSE
  }
  if (distanceToPlayer < SPIDER_DISTANCE_MEDIUM) {
    return SCORE.SPIDER_MEDIUM
  }
  return SCORE.SPIDER_FAR
}

/**
 * Check if the player earned a bonus life by crossing a score threshold.
 * Handles the case where a single kill awards enough points to cross multiple thresholds.
 *
 * @param previousScore - Score before the kill
 * @param newScore - Score after the kill
 * @param threshold - Bonus life threshold (default 12,000)
 * @returns Number of bonus lives earned (0, 1, or more if crossing multiple thresholds)
 */
export function checkBonusLife(
  previousScore: number,
  newScore: number,
  threshold: number = BONUS_LIFE_THRESHOLD,
): number {
  const previousThresholds = Math.floor(previousScore / threshold)
  const newThresholds = Math.floor(newScore / threshold)
  return Math.max(0, newThresholds - previousThresholds)
}

/**
 * Calculate the distance between two positions.
 *
 * @param x1 - X position of first entity
 * @param z1 - Z position of first entity (row in grid coords)
 * @param x2 - X position of second entity
 * @param z2 - Z position of second entity
 * @returns Euclidean distance
 */
export function calculateDistance(x1: number, z1: number, x2: number, z2: number): number {
  const dx = x2 - x1
  const dz = z2 - z1
  return Math.sqrt(dx * dx + dz * dz)
}
