// src/components/game/ScorePopup.tsx
// Floating score popups that appear at kill locations

'use client'

import { useRef, useEffect, useCallback, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'

const MAX_POPUPS = 10
const POPUP_LIFETIME = 0.8 // seconds
const FLOAT_SPEED = 3 // units per second upward

interface PopupData {
  id: number
  text: string
  x: number
  y: number
  z: number
  life: number  // starts at 1.0, decreases
}

// Global popup spawner reference
let globalSpawnPopup: ((x: number, z: number, score: number) => void) | null = null

/**
 * Spawn a score popup at the given position
 * Can be called from anywhere via this exported function
 */
export function spawnScorePopup(x: number, z: number, score: number): void {
  if (globalSpawnPopup) {
    globalSpawnPopup(x, z, score)
  }
}

let nextPopupId = 0

export function ScorePopups() {
  const [popups, setPopups] = useState<PopupData[]>([])
  const popupsRef = useRef<PopupData[]>([])

  // Spawn popup function
  const spawn = useCallback((x: number, z: number, score: number) => {
    const newPopup: PopupData = {
      id: nextPopupId++,
      text: `+${score}`,
      x,
      y: 1.5, // Start slightly above ground
      z,
      life: 1.0,
    }

    setPopups(prev => {
      // Remove oldest if at capacity
      const updated = prev.length >= MAX_POPUPS
        ? [...prev.slice(1), newPopup]
        : [...prev, newPopup]
      popupsRef.current = updated
      return updated
    })
  }, [])

  // Register global spawner
  useEffect(() => {
    globalSpawnPopup = spawn
    return () => {
      globalSpawnPopup = null
    }
  }, [spawn])

  // Update popups each frame
  useFrame((_, delta) => {
    if (popupsRef.current.length === 0) return

    let needsUpdate = false

    popupsRef.current = popupsRef.current.map(popup => {
      const newLife = popup.life - delta / POPUP_LIFETIME
      const newY = popup.y + FLOAT_SPEED * delta

      if (newLife <= 0) {
        needsUpdate = true
        return { ...popup, life: 0 }
      }

      return {
        ...popup,
        y: newY,
        life: newLife,
      }
    }).filter(p => p.life > 0)

    // Only trigger React update if popups were removed
    if (needsUpdate || popupsRef.current.some(p => p.life <= 0)) {
      setPopups([...popupsRef.current])
    }
  })

  return (
    <group>
      {popups.map((popup) => (
        <Text
          key={popup.id}
          position={[popup.x, popup.y, popup.z]}
          fontSize={0.5}
          color="#ffff00"
          anchorX="center"
          anchorY="middle"
          fillOpacity={popup.life}
          outlineWidth={0.05}
          outlineColor="#000000"
          // Billboard effect - face camera
          rotation={[-Math.PI / 2, 0, 0]}
        >
          {popup.text}
        </Text>
      ))}
    </group>
  )
}
