'use client'

import { useEffect, useRef } from 'react'

const openDialogs: symbol[] = []

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

function trapTab(event: KeyboardEvent, root: HTMLElement) {
  const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)]
  const first = items[0]
  const last = items.at(-1)
  if (!first || !last) return event.preventDefault()
  const active = document.activeElement
  const outside = !root.contains(active)
  if (event.shiftKey && (active === first || active === root || outside)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (active === last || outside)) {
    event.preventDefault()
    first.focus()
  }
}

function inertOutside(node: HTMLElement) {
  const changed: HTMLElement[] = []
  for (let el: HTMLElement | null = node; el && el !== document.body; el = el.parentElement) {
    for (const sibling of el.parentElement?.children ?? []) {
      if (sibling !== el && sibling instanceof HTMLElement && !sibling.inert) {
        sibling.inert = true
        changed.push(sibling)
      }
    }
  }
  return () => changed.forEach((el) => (el.inert = false))
}

export function useDialog<T extends HTMLElement>(onClose: () => void) {
  const ref = useRef<T>(null)
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })
  useEffect(() => {
    const id = Symbol('dialog')
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const root = ref.current
    const restoreInert = root ? inertOutside(root.parentElement ?? root) : () => {}
    openDialogs.push(id)
    root?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (openDialogs.at(-1) !== id) return
      if (event.key === 'Escape') close.current()
      if (event.key === 'Tab' && root) trapTab(event, root)
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      openDialogs.splice(openDialogs.indexOf(id), 1)
      restoreInert()
      opener?.focus()
    }
  }, [])
  return ref
}
