'use client'

import { Leva } from 'leva'

export default function DebugPanel() {
  const isDev = process.env.NODE_ENV === 'development'
  return <Leva hidden={!isDev} collapsed />
}
