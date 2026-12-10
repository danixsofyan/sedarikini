'use client'

import { useEffect, useRef } from 'react'

const openDialogs: symbol[] = []

export function useDialog<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    const id = Symbol('dialog')
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    openDialogs.push(id)
    ref.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && openDialogs.at(-1) === id) close.current()
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      openDialogs.splice(openDialogs.indexOf(id), 1)
      opener?.focus()
    }
  }, [])
  return ref
}
