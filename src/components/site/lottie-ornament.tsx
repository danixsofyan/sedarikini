'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

export type LottieName = 'seedling' | 'saving-and-financial-growth' | 'eco-white'

async function play(container: HTMLElement, name: LottieName) {
  const { default: lottie } = await import('lottie-web/build/player/lottie_light')
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const animation = lottie.loadAnimation({
    container,
    renderer: 'svg',
    loop: !still,
    autoplay: !still,
    path: `/lottie/${name}.json`,
  })
  if (still) {
    animation.addEventListener('DOMLoaded', () =>
      animation.goToAndStop(animation.totalFrames - 1, true)
    )
  }
  return animation
}

export function LottieOrnament({ name, className }: { name: LottieName; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = ref.current
    if (!container) return
    let destroy = () => {}
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      observer.disconnect()
      requestIdleCallback(() => {
        void play(container, name).then((animation) => {
          destroy = () => animation.destroy()
        })
      })
    })
    observer.observe(container)
    return () => {
      observer.disconnect()
      destroy()
    }
  }, [name])

  return <div ref={ref} aria-hidden className={cn('pointer-events-none', className)} />
}
