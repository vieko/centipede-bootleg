'use client'

import dynamic from 'next/dynamic'
import { HUD } from '@/components/ui/HUD'
import { MenuScreen } from '@/components/ui/MenuScreen'
import { GameOverScreen } from '@/components/ui/GameOverScreen'
import { PauseOverlay } from '@/components/ui/PauseOverlay'
import { AudioControls } from '@/components/ui/AudioControls'

// Dynamic import with SSR disabled — Three.js requires a DOM/WebGL context
const GameCanvas = dynamic(() => import('@/components/game/GameCanvas'), {
  ssr: false,
})

export default function Home() {
  return (
    <main className="relative h-screen w-screen overflow-hidden bg-black">
      <GameCanvas />
      {/* UI overlays - layered on top of the canvas */}
      <HUD />
      <MenuScreen />
      <GameOverScreen />
      <PauseOverlay />
      <AudioControls />
    </main>
  )
}
