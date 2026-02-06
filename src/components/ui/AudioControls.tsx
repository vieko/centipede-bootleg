// src/components/ui/AudioControls.tsx
// Audio and visual settings controls overlay

'use client'

import { useAudioStore } from '@/stores/audioStore'

export function AudioControls() {
  const { muted, volume, crtEnabled, toggleMute, setVolume, toggleCRT } = useAudioStore()

  // Prevent focus steal from game
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault()
  }

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 16,
        right: 16,
        display: 'flex',
        gap: 12,
        alignItems: 'center',
        zIndex: 20,
        fontFamily: '"Press Start 2P", "Courier New", monospace',
        fontSize: 10,
        userSelect: 'none',
      }}
      onMouseDown={handleMouseDown}
    >
      {/* Volume slider */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ color: '#00ff00', textShadow: '0 0 5px #00ff00' }}>
          VOL
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={volume}
          onChange={(e) => setVolume(parseFloat(e.target.value))}
          style={{
            width: 60,
            height: 8,
            cursor: 'pointer',
            accentColor: '#00ff00',
          }}
        />
      </div>

      {/* Mute button */}
      <button
        onClick={toggleMute}
        onMouseDown={handleMouseDown}
        style={{
          padding: '6px 10px',
          background: muted ? '#440000' : '#002200',
          border: `2px solid ${muted ? '#ff0000' : '#00ff00'}`,
          borderRadius: 4,
          color: muted ? '#ff0000' : '#00ff00',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontSize: 'inherit',
          textShadow: muted ? '0 0 5px #ff0000' : '0 0 5px #00ff00',
          transition: 'all 0.2s ease',
        }}
      >
        {muted ? 'UNMUTE' : 'MUTE'}
      </button>

      {/* CRT toggle button */}
      <button
        onClick={toggleCRT}
        onMouseDown={handleMouseDown}
        style={{
          padding: '6px 10px',
          background: crtEnabled ? '#002244' : '#001122',
          border: `2px solid ${crtEnabled ? '#00aaff' : '#004466'}`,
          borderRadius: 4,
          color: crtEnabled ? '#00aaff' : '#006688',
          cursor: 'pointer',
          fontFamily: 'inherit',
          fontSize: 'inherit',
          textShadow: crtEnabled ? '0 0 5px #00aaff' : 'none',
          transition: 'all 0.2s ease',
        }}
      >
        CRT: {crtEnabled ? 'ON' : 'OFF'}
      </button>
    </div>
  )
}
