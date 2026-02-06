// src/components/game/ScreenFlash.tsx
// Full-screen flash effect on player death

'use client'

import { useRef, useEffect, useCallback } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { usePlayerStore } from '@/stores/playerStore'

const FLASH_DURATION = 0.3 // seconds

// Global flash trigger
let globalTriggerFlash: (() => void) | null = null

/**
 * Trigger a screen flash effect
 * Can be called from anywhere via this exported function
 */
export function triggerScreenFlash(): void {
  if (globalTriggerFlash) {
    globalTriggerFlash()
  }
}

export function ScreenFlash() {
  const meshRef = useRef<THREE.Mesh>(null)
  const opacity = useRef(0)
  const prevStatus = useRef<string>('alive')

  // Trigger flash function
  const trigger = useCallback(() => {
    opacity.current = 1.0
  }, [])

  // Register global trigger
  useEffect(() => {
    globalTriggerFlash = trigger
    return () => {
      globalTriggerFlash = null
    }
  }, [trigger])

  // Subscribe to player death
  useEffect(() => {
    const unsubscribe = usePlayerStore.subscribe((state) => {
      if (state.status === 'dying' && prevStatus.current === 'alive') {
        trigger()
      }
      prevStatus.current = state.status
    })

    return unsubscribe
  }, [trigger])

  useFrame((_, delta) => {
    if (opacity.current > 0) {
      opacity.current = Math.max(0, opacity.current - delta / FLASH_DURATION)
    }

    if (meshRef.current) {
      const material = meshRef.current.material as THREE.MeshBasicMaterial
      material.opacity = opacity.current * 0.7 // Max 70% opacity for effect
      meshRef.current.visible = opacity.current > 0.01
    }
  })

  return (
    <mesh
      ref={meshRef}
      position={[0, 49, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      renderOrder={999}
      visible={false}
    >
      <planeGeometry args={[100, 100]} />
      <meshBasicMaterial
        color="#ffffff"
        transparent
        opacity={0}
        depthTest={false}
        depthWrite={false}
      />
    </mesh>
  )
}
