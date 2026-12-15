'use client'

import { createContext, useContext, useEffect, useState } from 'react'

interface FestiveContextValue {
  snowEnabled: boolean
  toggleSnow: () => void
}

const FestiveContext = createContext<FestiveContextValue | null>(null)
const SNOW_STORAGE_KEY = 'santadraw_snow_v1'

export function FestiveProvider({ children }: { children: React.ReactNode }) {
  const [snowEnabled, setSnowEnabled] = useState(true)

  useEffect(() => {
    try {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const stored = window.localStorage.getItem(SNOW_STORAGE_KEY)
      if (stored === 'off') {
        setSnowEnabled(false)
      } else if (stored === 'on') {
        setSnowEnabled(true)
      } else if (reduced) {
        setSnowEnabled(false)
      }
    } catch {
      // Ignore storage/media errors
    }
  }, [])

  const toggleSnow = () => {
    setSnowEnabled((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SNOW_STORAGE_KEY, next ? 'on' : 'off')
      } catch {
        // Ignore
      }
      return next
    })
  }

  return (
    <FestiveContext.Provider value={{ snowEnabled, toggleSnow }}>
      {children}
    </FestiveContext.Provider>
  )
}

export function useFestive() {
  const ctx = useContext(FestiveContext)
  if (!ctx) throw new Error('useFestive must be used within FestiveProvider')
  return ctx
}
