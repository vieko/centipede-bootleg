// src/components/game/PostProcessing.tsx
// CRT post-processing effect with scanlines, vignette, and chromatic aberration

'use client'

import { useMemo } from 'react'
import { useAudioStore } from '@/stores/audioStore'
import { EffectComposer } from '@react-three/postprocessing'
import { Effect, BlendFunction } from 'postprocessing'
import { Uniform } from 'three'

const CRTFragmentShader = `
  uniform float time;

  void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
    vec2 center = uv - 0.5;

    // Vignette
    float vignette = 1.0 - dot(center, center) * 1.5;
    vignette = clamp(vignette, 0.0, 1.0);

    // Scanlines
    float scanline = sin(uv.y * 800.0) * 0.04 + 1.0;

    // Subtle horizontal scan
    float hscan = sin(uv.y * 200.0 + time * 2.0) * 0.01 + 1.0;

    // Chromatic aberration (RGB shift)
    float aberration = 0.002;
    float r = texture2D(inputBuffer, uv + vec2(aberration, 0.0)).r;
    float g = inputColor.g;
    float b = texture2D(inputBuffer, uv - vec2(aberration, 0.0)).b;

    vec3 color = vec3(r, g, b) * scanline * hscan * vignette;

    // Slight color boost for retro feel
    color = pow(color, vec3(0.95));

    // Add subtle noise/grain
    float grain = (fract(sin(dot(uv * time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 0.02;
    color += grain;

    outputColor = vec4(color, 1.0);
  }
`

class CRTEffect extends Effect {
  constructor() {
    super('CRTEffect', CRTFragmentShader, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map([['time', new Uniform(0)]]),
    })
  }

  update(_renderer: unknown, _inputBuffer: unknown, deltaTime: number) {
    const timeUniform = this.uniforms.get('time') as Uniform
    timeUniform.value += deltaTime
  }
}

export function PostProcessing() {
  const crtEnabled = useAudioStore((s) => s.crtEnabled)

  const effect = useMemo(() => new CRTEffect(), [])

  if (!crtEnabled) return null

  return (
    <EffectComposer>
      <primitive object={effect} />
    </EffectComposer>
  )
}
