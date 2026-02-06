// Grid dimensions (arcade-accurate)
export const GRID_COLS = 30
export const GRID_ROWS = 31
export const CELL_SIZE = 1

// Player zone: bottom 6 rows (rows 25–30) where the player can move
export const PLAYER_ZONE_TOP_ROW = 25
export const PLAYER_AREA_START_ROW = PLAYER_ZONE_TOP_ROW

// Grid centering offset: places grid center at world origin
// A cell at (col, row) maps to world X = col - GRID_OFFSET_X, world Z = row - GRID_OFFSET_Z
export const GRID_OFFSET_X = (GRID_COLS - 1) / 2 // 14.5
export const GRID_OFFSET_Z = (GRID_ROWS - 1) / 2 // 15

// Mushroom
export const MUSHROOM_HP = 4
export const INITIAL_MUSHROOM_MIN = 40
export const INITIAL_MUSHROOM_MAX = 50

// --- Speeds (cells per second) ---
export const PLAYER_SPEED = 8 // units per second for player movement
export const BULLET_SPEED = 25 // units per second for bullet

// --- Lives ---
export const STARTING_LIVES = 3
export const EXTRA_LIFE_SCORE = 12_000

// Colors (retro palette)
export const COLORS = {
  BACKGROUND: '#000000',
  MUSHROOM: '#e04040', // red-ish, classic Centipede mushroom
  MUSHROOM_CAP: '#40c040', // green cap top
  POISON_MUSHROOM: '#40e0d0', // cyan/teal
  POISON_CAP: '#d040d0', // magenta cap
  GRID_LINE: '#1a1a2e', // faint debug grid
  AMBIENT_LIGHT: '#404060',
  DIRECTIONAL_LIGHT: '#ffffff',
  PLAYER: '#00ccff',
  PLAYER_NOSE: '#00ffcc',
  BULLET: '#ffff00',
  BULLET_EMISSIVE: '#ffaa00',
  DEATH_FLASH: '#ff4444',
  DEATH_EMISSIVE: '#ff0000',
  // Centipede colors
  CENTIPEDE_HEAD: '#228b22', // dark green
  CENTIPEDE_BODY: '#32cd32', // lime green
  CENTIPEDE_BODY_ALT: '#90ee90', // light green (alternating)
  CENTIPEDE_EYE: '#ffffff', // white
  CENTIPEDE_PUPIL: '#000000', // black
  CENTIPEDE_MANDIBLE: '#8b0000', // dark red
  CENTIPEDE_LEG: '#006400', // dark green
} as const

// --- Centipede Settings ---
export const CENTIPEDE_BASE_LENGTH = 10
export const CENTIPEDE_MAX_LENGTH = 16
export const CENTIPEDE_LENGTH_PER_LEVEL = 2
export const CENTIPEDE_BASE_SPEED = 4 // cells per second
export const CENTIPEDE_MAX_SPEED = 12
export const CENTIPEDE_SPEED_PER_LEVEL = 0.4

// --- Game states ---
export type GameScreen = 'menu' | 'playing' | 'paused' | 'gameover'

// --- Camera ---
export const CAMERA_POSITION: [number, number, number] = [GRID_COLS / 2, GRID_ROWS / 2, 40]
export const CAMERA_ZOOM = 18

// Lighting
export const AMBIENT_INTENSITY = 0.6
export const DIRECTIONAL_INTENSITY = 0.8
export const DIRECTIONAL_POSITION: [number, number, number] = [10, 20, 5]

// Debug
export const SHOW_DEBUG_GRID = false

// --- Secondary Enemy Settings ---

// Spider
export const SPIDER_SPEED = 4 // cells per second
export const SPIDER_BASE_INTERVAL = 8.0 // seconds between spawns
export const SPIDER_MIN_INTERVAL = 3.0 // minimum spawn interval
export const SPIDER_INTERVAL_DECREASE = 0.5 // decrease per level
export const SPIDER_SCORE_CLOSE = 900
export const SPIDER_SCORE_MEDIUM = 600
export const SPIDER_SCORE_FAR = 300

// Flea
export const FLEA_BASE_SPEED = 6 // cells per second
export const FLEA_FAST_MULTIPLIER = 2.0 // speed multiplier after first hit
export const FLEA_MUSHROOM_THRESHOLD = 5 // spawn when fewer mushrooms in player zone
export const FLEA_CHECK_INTERVAL = 2.0 // seconds between spawn checks
export const FLEA_MUSHROOM_CHANCE = 0.7 // 70% chance to place mushroom per row
export const FLEA_SCORE = 200

// Scorpion
export const SCORPION_SPEED = 3 // cells per second
export const SCORPION_BASE_INTERVAL = 15.0 // seconds between spawns
export const SCORPION_MIN_INTERVAL = 8.0 // minimum spawn interval
export const SCORPION_INTERVAL_DECREASE = 1.0 // decrease per level
export const SCORPION_MIN_LEVEL = 3 // first appears at level 3
export const SCORPION_SCORE = 1000

// Player zone for spider movement (bottom 6 rows)
export const SPIDER_ZONE_ROWS = 6

// Enemy colors
export const ENEMY_COLORS = {
  // Spider - dark purple/magenta
  SPIDER_BODY: '#8B008B',
  SPIDER_LEGS: '#9932CC',
  SPIDER_EYES: '#FF0000',

  // Flea - bright green
  FLEA_BODY: '#00FF00',
  FLEA_HEAD: '#32CD32',
  FLEA_LEGS: '#228B22',
  FLEA_DAMAGED: '#FFFF00', // yellow flash when hit

  // Scorpion - blue-purple
  SCORPION_BODY: '#4169E1',
  SCORPION_TAIL: '#6495ED',
  SCORPION_STINGER: '#FFD700',
  SCORPION_CLAWS: '#4169E1',
} as const
