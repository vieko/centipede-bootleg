'use client'

import { useRef, useEffect, Suspense } from 'react'
import { Canvas } from '@react-three/fiber'
import { Stats } from '@react-three/drei'
import { COLORS } from '@/lib/constants'
import GameScene from './GameScene'
import { useAudio } from '@/hooks/useAudio'

/**
 * Loading screen component shown while assets load
 */
function LoadingScreen() {
  return (
    <mesh position={[0, 0, 0]}>
      <planeGeometry args={[10, 2]} />
      <meshBasicMaterial color="#000000" />
    </mesh>
  )
}

/**
 * Audio initializer component - must be inside Canvas to use R3F hooks
 * but also initializes audio on user interaction
 */
function AudioInitializer() {
  useAudio()
  return null
}

/**
 * GameCanvas - R3F Canvas wrapper component
 *
 * Sets up the React Three Fiber Canvas with:
 * - No antialiasing (retro pixel look)
 * - No alpha (solid black background)
 * - Full viewport dimensions
 * - Keyboard focus management
 * - Dev-only performance stats
 */
export default function GameCanvas() {
  const containerRef = useRef<HTMLDivElement>(null)

  // Focus the container on mount for keyboard events
  useEffect(() => {
    containerRef.current?.focus()
  }, [])

  // Re-focus when clicking the canvas
  const handleClick = () => {
    containerRef.current?.focus()
  }

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onClick={handleClick}
      style={{
        width: '100vw',
        height: '100vh',
        background: COLORS.BACKGROUND,
        overflow: 'hidden',
        outline: 'none', // Remove focus outline
      }}
    >
      <Canvas
        gl={{
          antialias: false,
          alpha: false,
        }}
        style={{ width: '100%', height: '100%' }}
      >
        {/* Set scene background color */}
        <color attach="background" args={[COLORS.BACKGROUND]} />

        <Suspense fallback={<LoadingScreen />}>
          <GameScene />
          <AudioInitializer />

          {/* Dev-only performance stats */}
          {process.env.NODE_ENV === 'development' && <Stats />}
        </Suspense>
      </Canvas>
    </div>
  )
}
