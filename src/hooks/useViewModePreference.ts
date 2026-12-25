import { useCallback, useEffect, useState } from 'react'

export type ViewMode = 'list' | 'grid'

const VIEW_MODE_EVENT = 'writin:view-mode-change'

function readStoredViewMode(storageKey: string): ViewMode {
  if (typeof window === 'undefined') return 'list'
  try {
    const stored = window.localStorage.getItem(storageKey)
    return stored === 'grid' || stored === 'list' ? stored : 'list'
  } catch {
    return 'list'
  }
}

/**
 * Persists list/grid view mode preference in localStorage and syncs across consumers.
 */
export function useViewModePreference(storageKey: string) {
  const [viewMode, setViewModeState] = useState<ViewMode>(() => readStoredViewMode(storageKey))

  useEffect(() => {
    setViewModeState(readStoredViewMode(storageKey))
    if (typeof window === 'undefined') return

    const handleCustomEvent = (event: Event) => {
      const detail = (event as CustomEvent<{ key: string; value: ViewMode }>).detail
      if (detail?.key === storageKey) {
        setViewModeState(detail.value)
      }
    }
    const handleStorage = (event: StorageEvent) => {
      if (event.key === storageKey) {
        setViewModeState(readStoredViewMode(storageKey))
      }
    }

    window.addEventListener(VIEW_MODE_EVENT, handleCustomEvent)
    window.addEventListener('storage', handleStorage)
    return () => {
      window.removeEventListener(VIEW_MODE_EVENT, handleCustomEvent)
      window.removeEventListener('storage', handleStorage)
    }
  }, [storageKey])

  const setViewMode = useCallback(
    (next: ViewMode) => {
      setViewModeState(next)
      if (typeof window === 'undefined') return
      try {
        window.localStorage.setItem(storageKey, next)
      } catch {
        // Ignore storage write errors when storage is unavailable
      }
      window.dispatchEvent(new CustomEvent(VIEW_MODE_EVENT, { detail: { key: storageKey, value: next } }))
    },
    [storageKey],
  )

  return [viewMode, setViewMode] as const
}
