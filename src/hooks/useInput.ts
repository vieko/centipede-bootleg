// src/hooks/useInput.ts

// Tracks which keys are currently held down.
// Returns a stable ref object (never causes re-renders).

import { useEffect, useRef } from 'react'

export interface InputState {
  keys: Set<string> // currently held keys (lowercase)
  justPressed: Set<string> // keys pressed this frame (cleared each frame)
}

export function useInput(): React.MutableRefObject<InputState> {
  const state = useRef<InputState>({
    keys: new Set(),
    justPressed: new Set(),
  })

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase()
      if (!state.current.keys.has(key)) {
        state.current.justPressed.add(key)
      }
      state.current.keys.add(key)
      // Prevent default for game keys to stop page scrolling
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) {
        e.preventDefault()
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      state.current.keys.delete(e.key.toLowerCase())
    }

    // Clear all keys when window loses focus
    const onBlur = () => {
      state.current.keys.clear()
      state.current.justPressed.clear()
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)

    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [])

  return state
}
