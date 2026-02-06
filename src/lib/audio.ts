// src/lib/audio.ts
// Procedural audio engine using Web Audio API - no external libraries or audio files

import { useAudioStore } from '@/stores/audioStore'

// Singleton AudioContext — created lazily on first user interaction
let ctx: AudioContext | null = null
let masterGain: GainNode | null = null

// HMR support in development
function getContext(): AudioContext {
  if (process.env.NODE_ENV === 'development') {
    const global = globalThis as { __centipedeAudioCtx?: AudioContext; __centipedeMasterGain?: GainNode }
    if (global.__centipedeAudioCtx) {
      ctx = global.__centipedeAudioCtx
      masterGain = global.__centipedeMasterGain ?? null
      if (ctx.state === 'suspended') {
        ctx.resume()
      }
      return ctx
    }
  }

  if (!ctx) {
    try {
      ctx = new AudioContext()
      masterGain = ctx.createGain()
      masterGain.connect(ctx.destination)

      // Store for HMR in development
      if (process.env.NODE_ENV === 'development') {
        const global = globalThis as { __centipedeAudioCtx?: AudioContext; __centipedeMasterGain?: GainNode }
        global.__centipedeAudioCtx = ctx
        global.__centipedeMasterGain = masterGain
      }
    } catch {
      // AudioContext creation failed (rare environments like CI runners)
      console.warn('AudioContext creation failed - audio disabled')
    }
  }

  if (ctx && ctx.state === 'suspended') {
    ctx.resume()
  }

  return ctx!
}

// Update master gain when volume changes
let volumeSubscribed = false
function ensureVolumeSubscription() {
  if (volumeSubscribed) return
  volumeSubscribed = true

  useAudioStore.subscribe((state) => {
    if (masterGain) {
      masterGain.gain.value = state.muted ? 0 : state.volume
    }
  })
}

// Initialize audio context - call on first user interaction
export function initAudio(): void {
  if (!ctx) {
    getContext()
    ensureVolumeSubscription()

    // Set initial volume
    if (masterGain) {
      const { muted, volume } = useAudioStore.getState()
      masterGain.gain.value = muted ? 0 : volume
    }
  }
}

// Check if audio is available
export function isAudioAvailable(): boolean {
  return ctx !== null
}

interface ToneParams {
  frequency: number        // Hz
  duration: number         // seconds
  type: OscillatorType     // 'square' | 'sawtooth' | 'triangle' | 'sine'
  pitchSweep?: number      // Hz to sweep to over duration
  volume?: number          // 0-1, default 0.3
  delay?: number           // seconds before start
}

function playTone(params: ToneParams): void {
  const { muted, volume } = useAudioStore.getState()
  if (muted || volume === 0 || !ctx || !masterGain) return

  try {
    const context = getContext()
    const now = context.currentTime
    const startTime = now + (params.delay ?? 0)
    const endTime = startTime + params.duration

    // Create oscillator
    const oscillator = context.createOscillator()
    oscillator.type = params.type
    oscillator.frequency.setValueAtTime(params.frequency, startTime)

    // Apply pitch sweep if specified
    if (params.pitchSweep !== undefined) {
      oscillator.frequency.linearRampToValueAtTime(params.pitchSweep, endTime)
    }

    // Create gain for this tone
    const gainNode = context.createGain()
    const toneVolume = (params.volume ?? 0.3) * volume
    gainNode.gain.setValueAtTime(toneVolume, startTime)
    // Quick fade out at end to avoid clicks
    gainNode.gain.linearRampToValueAtTime(0, endTime)

    // Connect: oscillator -> gain -> master
    oscillator.connect(gainNode)
    gainNode.connect(masterGain)

    // Schedule start/stop
    oscillator.start(startTime)
    oscillator.stop(endTime + 0.01)
  } catch {
    // Ignore audio errors
  }
}

// Throttle for rapid-fire sounds
let lastShootTime = 0
const SHOOT_THROTTLE_MS = 50

/**
 * Play shoot sound - short square wave with pitch sweep
 */
export function playShoot(): void {
  const now = Date.now()
  if (now - lastShootTime < SHOOT_THROTTLE_MS) return
  lastShootTime = now

  playTone({
    frequency: 880,
    pitchSweep: 440,
    duration: 0.05,
    type: 'square',
    volume: 0.2,
  })
}

/**
 * Play mushroom hit sound - triangle wave, pitch varies with damage stage
 * @param stage - damage stage (1-4, higher = more damage)
 */
export function playMushroomHit(stage: number = 1): void {
  playTone({
    frequency: 200 + stage * 100,
    duration: 0.08,
    type: 'triangle',
    volume: 0.25,
  })
}

/**
 * Play centipede kill sound - burst with pop
 */
export function playCentipedeKill(): void {
  // Main burst
  playTone({
    frequency: 660,
    duration: 0.1,
    type: 'square',
    volume: 0.3,
  })
  // Pop accent
  playTone({
    frequency: 1320,
    duration: 0.03,
    type: 'square',
    volume: 0.2,
    delay: 0.08,
  })
}

/**
 * Play spider kill sound - 3-note ascending arpeggio
 * @param score - points awarded (affects speed)
 */
export function playSpiderKill(score: number = 300): void {
  // Higher score = closer kill = faster arpeggio
  const noteLength = score >= 900 ? 0.04 : score >= 600 ? 0.05 : 0.06

  playTone({ frequency: 523, duration: noteLength, type: 'square', volume: 0.3 })
  playTone({ frequency: 659, duration: noteLength, type: 'square', volume: 0.3, delay: noteLength })
  playTone({ frequency: 784, duration: noteLength, type: 'square', volume: 0.3, delay: noteLength * 2 })
}

/**
 * Play flea kill sound - sawtooth sweep down
 */
export function playFleaKill(): void {
  playTone({
    frequency: 440,
    pitchSweep: 220,
    duration: 0.12,
    type: 'sawtooth',
    volume: 0.3,
  })
}

/**
 * Play scorpion kill sound - two-tone fanfare
 */
export function playScorpionKill(): void {
  playTone({
    frequency: 523, // C5
    duration: 0.15,
    type: 'square',
    volume: 0.3,
  })
  playTone({
    frequency: 659, // E5
    duration: 0.15,
    type: 'square',
    volume: 0.3,
    delay: 0.12,
  })
}

/**
 * Play player death sound - descending sawtooth sweep with fade
 */
export function playPlayerDeath(): void {
  if (!ctx || !masterGain) return

  const { muted, volume } = useAudioStore.getState()
  if (muted || volume === 0) return

  try {
    const context = getContext()
    const now = context.currentTime
    const duration = 0.5

    const oscillator = context.createOscillator()
    oscillator.type = 'sawtooth'
    oscillator.frequency.setValueAtTime(600, now)
    oscillator.frequency.linearRampToValueAtTime(100, now + duration)

    const gainNode = context.createGain()
    gainNode.gain.setValueAtTime(0.4 * volume, now)
    gainNode.gain.linearRampToValueAtTime(0, now + duration)

    oscillator.connect(gainNode)
    gainNode.connect(masterGain)

    oscillator.start(now)
    oscillator.stop(now + duration + 0.01)
  } catch {
    // Ignore audio errors
  }
}

/**
 * Play extra life sound - 4-note ascending major arpeggio
 */
export function playExtraLife(): void {
  const notes = [523, 659, 784, 1047] // C5-E5-G5-C6
  const noteLength = 0.08

  notes.forEach((freq, i) => {
    playTone({
      frequency: freq,
      duration: noteLength,
      type: 'square',
      volume: 0.3,
      delay: i * noteLength,
    })
  })
}

/**
 * Play level complete sound - fast ascending scale
 */
export function playLevelComplete(): void {
  const notes = [262, 294, 330, 392, 440, 523] // C4-D4-E4-G4-A4-C5
  const noteLength = 0.06

  notes.forEach((freq, i) => {
    playTone({
      frequency: freq,
      duration: noteLength * 1.5,
      type: 'square',
      volume: 0.25,
      delay: i * noteLength,
    })
  })
}

/**
 * Play game over sound - slow descending minor arpeggio
 */
export function playGameOver(): void {
  const notes = [440, 349, 294, 220] // A4-F4-D4-A3
  const noteLength = 0.2

  notes.forEach((freq, i) => {
    playTone({
      frequency: freq,
      duration: noteLength * 1.2,
      type: 'sawtooth',
      volume: 0.3,
      delay: i * noteLength,
    })
  })
}

// --- Background Music ---
let bgmInterval: ReturnType<typeof setInterval> | null = null
let bgmOscillator: OscillatorNode | null = null
let bgmGain: GainNode | null = null

// Minor pentatonic scale for bass line
const BGM_NOTES = [110, 131, 147, 165, 196] // A2, C3, D3, E3, G3

/**
 * Start background music loop
 * @param level - current game level (affects tempo)
 */
export function startBGM(level: number = 1): void {
  stopBGM()

  const { muted, volume } = useAudioStore.getState()
  if (muted || volume === 0 || !ctx || !masterGain) return

  try {
    const context = getContext()

    // BPM increases with level: 120 base + 5 per level
    const bpm = Math.min(120 + level * 5, 180)
    const beatMs = (60 / bpm) * 1000

    let noteIndex = 0

    bgmInterval = setInterval(() => {
      const { muted: isMuted, volume: vol } = useAudioStore.getState()
      if (isMuted || vol === 0 || !ctx || !masterGain) return

      try {
        const now = context.currentTime
        const noteDuration = 0.15

        const osc = context.createOscillator()
        osc.type = 'square'
        osc.frequency.setValueAtTime(BGM_NOTES[noteIndex], now)

        const gain = context.createGain()
        gain.gain.setValueAtTime(0.15 * vol, now)
        gain.gain.linearRampToValueAtTime(0, now + noteDuration)

        osc.connect(gain)
        gain.connect(masterGain)

        osc.start(now)
        osc.stop(now + noteDuration + 0.01)

        // Cycle through notes
        noteIndex = (noteIndex + 1) % BGM_NOTES.length
      } catch {
        // Ignore errors
      }
    }, beatMs)
  } catch {
    // Ignore errors
  }
}

/**
 * Stop background music
 */
export function stopBGM(): void {
  if (bgmInterval !== null) {
    clearInterval(bgmInterval)
    bgmInterval = null
  }
  if (bgmOscillator) {
    try {
      bgmOscillator.stop()
    } catch {
      // Already stopped
    }
    bgmOscillator = null
  }
  if (bgmGain) {
    bgmGain.disconnect()
    bgmGain = null
  }
}
