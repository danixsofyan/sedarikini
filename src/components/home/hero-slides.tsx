'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export type HeroSlide = { src: string; alt: string; href: string }

const INTERVAL_MS = 4500

function useRotation(count: number) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  useEffect(() => {
    if (count < 2 || paused) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setInterval(() => setIndex((current) => (current + 1) % count), INTERVAL_MS)
    return () => clearInterval(timer)
  }, [count, paused])
  return { index, setIndex, setPaused }
}

type DotsProps = { slides: HeroSlide[]; index: number; onSelect: (index: number) => void }

function SlideDots({ slides, index, onSelect }: DotsProps) {
  return (
    <div className="absolute inset-x-0 -bottom-4 flex justify-center gap-2">
      {slides.map((slide, i) => (
        <button
          key={slide.src}
          type="button"
          aria-label={`Foto ${i + 1}: ${slide.alt}`}
          aria-current={i === index}
          onClick={() => onSelect(i)}
          className={cn(
            'h-2 rounded-full transition-all',
            i === index ? 'w-6 bg-brand' : 'w-2 bg-brand/30'
          )}
        />
      ))}
    </div>
  )
}

export function HeroSlides({ slides }: { slides: HeroSlide[] }) {
  const { index, setIndex, setPaused } = useRotation(slides.length)
  return (
    <div
      className="relative aspect-square w-full"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((slide, i) => (
        <Link
          key={slide.src}
          href={slide.href}
          aria-hidden={i !== index}
          tabIndex={i === index ? 0 : -1}
          className={cn(
            'absolute inset-0 transition-opacity duration-700',
            i === index ? 'opacity-100' : 'pointer-events-none opacity-0'
          )}
        >
          <Image
            src={slide.src}
            alt={slide.alt}
            fill
            priority={i === 0}
            sizes="(min-width: 1024px) 400px, 80vw"
            className="rounded-3xl object-contain"
          />
        </Link>
      ))}
      {slides.length > 1 && <SlideDots slides={slides} index={index} onSelect={setIndex} />}
    </div>
  )
}
