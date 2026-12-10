'use client'

import { useSyncExternalStore } from 'react'

const EVENT = 'sf-search-change'

function subscribe(callback: () => void) {
  window.addEventListener('popstate', callback)
  window.addEventListener(EVENT, callback)
  return () => {
    window.removeEventListener('popstate', callback)
    window.removeEventListener(EVENT, callback)
  }
}

export function useSearch() {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => ''
  )
  return new URLSearchParams(search)
}

export function setSearch(updates: Record<string, string | null>, mode: 'push' | 'replace') {
  const params = new URLSearchParams(window.location.search)
  for (const [key, value] of Object.entries(updates)) {
    if (value === null) params.delete(key)
    else params.set(key, value)
  }
  const query = params.toString()
  const url = window.location.pathname + (query ? `?${query}` : '')
  if (mode === 'push') window.history.pushState(null, '', url)
  else window.history.replaceState(null, '', url)
  window.dispatchEvent(new Event(EVENT))
}
