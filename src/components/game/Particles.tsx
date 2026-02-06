// src/components/game/Particles.tsx
// Death particle system using instanced mesh for voxel-style explosions

'use client'

import { useRef, useEffect, useCallback } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const MAX_PARTICLES = 256
const PARTICLES_PER_BURST = 12
const PARTICLE_SIZE = 0.12
const GRAVITY = 15
const PARTICLE_LIFETIME = 0.6 // seconds

interface Particle {
  active: boolean
  position: THREE.Vector3
  velocity: THREE.Vector3
  life: number       // 0-1, decreases over time
  color: THREE.Color
}

// Particle colors for different entity types
export const PARTICLE_COLORS = {
  CENTIPEDE: new THREE.Color('#00ff00'),
  SPIDER: new THREE.Color('#ff8800'),
  FLEA: new THREE.Color('#ff00ff'),
  SCORPION: new THREE.Color('#ffff00'),
  MUSHROOM: new THREE.Color('#c4a35a'),
  PLAYER: new THREE.Color('#ffffff'),
} as const

// Global particle spawner reference
let globalSpawnBurst: ((x: number, y: number, z: number, color: THREE.Color) => void) | null = null

/**
 * Spawn a burst of particles at the given position
 * Can be called from anywhere via this exported function
 */
export function spawnParticleBurst(x: number, y: number, z: number, color: THREE.Color): void {
  if (globalSpawnBurst) {
    globalSpawnBurst(x, y, z, color)
  }
}

// Shared geometry and material
const particleGeometry = new THREE.BoxGeometry(PARTICLE_SIZE, PARTICLE_SIZE, PARTICLE_SIZE)

export function Particles() {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const particles = useRef<Particle[]>(
    Array.from({ length: MAX_PARTICLES }, () => ({
      active: false,
      position: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      life: 0,
      color: new THREE.Color(),
    }))
  )
  const nextParticleIndex = useRef(0)
  const dummy = useRef(new THREE.Object3D())

  // Spawn burst function
  const spawnBurst = useCallback((x: number, y: number, z: number, color: THREE.Color) => {
    const pool = particles.current

    for (let i = 0; i < PARTICLES_PER_BURST; i++) {
      // Find next available particle (or steal oldest)
      let particle = pool[nextParticleIndex.current]

      // Initialize particle
      particle.active = true
      particle.position.set(x, y, z)
      particle.life = 1.0

      // Random velocity: outward + upward bias
      const angle = Math.random() * Math.PI * 2
      const speed = 2 + Math.random() * 4
      const upSpeed = 3 + Math.random() * 5
      particle.velocity.set(
        Math.cos(angle) * speed,
        upSpeed,
        Math.sin(angle) * speed
      )

      // Set color with slight variation
      particle.color.copy(color)
      // Add slight brightness variation
      const variation = 0.8 + Math.random() * 0.4
      particle.color.multiplyScalar(variation)

      // Move to next particle in pool
      nextParticleIndex.current = (nextParticleIndex.current + 1) % MAX_PARTICLES
    }
  }, [])

  // Register global spawner
  useEffect(() => {
    globalSpawnBurst = spawnBurst
    return () => {
      globalSpawnBurst = null
    }
  }, [spawnBurst])

  // Initialize instance colors
  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return

    // Initialize all particles as invisible (scale 0)
    const tempMatrix = new THREE.Matrix4()
    tempMatrix.makeScale(0, 0, 0)
    for (let i = 0; i < MAX_PARTICLES; i++) {
      mesh.setMatrixAt(i, tempMatrix)
      mesh.setColorAt(i, new THREE.Color(0xffffff))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  useFrame((_, delta) => {
    const mesh = meshRef.current
    if (!mesh) return

    const pool = particles.current
    const obj = dummy.current

    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = pool[i]

      if (!p.active) {
        // Keep invisible
        obj.scale.setScalar(0)
        obj.updateMatrix()
        mesh.setMatrixAt(i, obj.matrix)
        continue
      }

      // Update life
      p.life -= delta / PARTICLE_LIFETIME
      if (p.life <= 0) {
        p.active = false
        obj.scale.setScalar(0)
        obj.updateMatrix()
        mesh.setMatrixAt(i, obj.matrix)
        continue
      }

      // Update physics
      p.velocity.y -= GRAVITY * delta
      p.position.addScaledVector(p.velocity, delta)

      // Stop at ground
      if (p.position.y < 0) {
        p.position.y = 0
        p.velocity.y = -p.velocity.y * 0.3 // Bounce with damping
        p.velocity.x *= 0.8
        p.velocity.z *= 0.8
      }

      // Update transform
      obj.position.copy(p.position)
      // Scale decreases with life, add some randomness for sparkle effect
      const scale = PARTICLE_SIZE * p.life * (0.8 + Math.random() * 0.4)
      obj.scale.setScalar(scale)
      // Random rotation for tumbling effect
      obj.rotation.set(
        Math.random() * Math.PI,
        Math.random() * Math.PI,
        Math.random() * Math.PI
      )
      obj.updateMatrix()
      mesh.setMatrixAt(i, obj.matrix)

      // Update color (fade alpha via desaturation toward black)
      const fadedColor = p.color.clone().multiplyScalar(p.life)
      mesh.setColorAt(i, fadedColor)
    }

    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  })

  return (
    <instancedMesh
      ref={meshRef}
      args={[particleGeometry, undefined, MAX_PARTICLES]}
      frustumCulled={false}
    >
      <meshStandardMaterial
        vertexColors
        emissive="#ffffff"
        emissiveIntensity={0.3}
      />
    </instancedMesh>
  )
}
