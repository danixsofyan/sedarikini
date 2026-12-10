'use client'

import { ChevronLeft, ChevronRight } from 'lucide-react'
import Image from 'next/image'
import { useRef, useState } from 'react'
import { mediaUrl } from '@/lib/media-url'
import { scrollBehavior } from '@/lib/scroll-behavior'
import type { ProductGroup } from './catalog'
import { ProductThumb } from './ui'

const ARROW =
  'absolute top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/45 text-white disabled:opacity-30'

function CarouselControls({
  index,
  count,
  onGo,
}: {
  index: number
  count: number
  onGo: (index: number) => void
}) {
  return (
    <>
      <button
        type="button"
        aria-label="Foto sebelumnya"
        onClick={() => onGo(Math.max(0, index - 1))}
        disabled={index <= 0}
        className={`${ARROW} left-2`}
      >
        <ChevronLeft className="size-5" aria-hidden />
      </button>
      <button
        type="button"
        aria-label="Foto berikutnya"
        onClick={() => onGo(Math.min(count - 1, index + 1))}
        disabled={index >= count - 1}
        className={`${ARROW} right-2`}
      >
        <ChevronRight className="size-5" aria-hidden />
      </button>
      <span className="absolute top-3 right-3 rounded-full bg-black/50 px-2 py-0.5 text-xs font-medium text-white">
        {index + 1}/{count}
      </span>
    </>
  )
}

export function PhotoCarousel({ product }: { product: ProductGroup }) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [index, setIndex] = useState(0)
  const keys = product.imageKeys
  if (keys.length === 0) {
    return (
      <ProductThumb
        src={null}
        name={product.productName}
        sizes="448px"
        className="aspect-square w-full text-5xl"
      />
    )
  }
  const go = (next: number) =>
    ref.current?.scrollTo({ left: next * ref.current.clientWidth, behavior: scrollBehavior() })
  return (
    <div className="relative">
      <div
        ref={ref}
        className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto [&::-webkit-scrollbar]:hidden"
        onScroll={(event) => {
          const el = event.currentTarget
          if (el.clientWidth > 0) setIndex(Math.round(el.scrollLeft / el.clientWidth))
        }}
      >
        {keys.map((key, i) => (
          <div key={key} className="relative aspect-square w-full shrink-0 snap-center">
            <Image
              src={mediaUrl(key)}
              alt={`${product.productName} ${i + 1}`}
              fill
              sizes="(min-width: 448px) 448px, 100vw"
              priority={i === 0}
              className="object-cover"
            />
          </div>
        ))}
      </div>
      {keys.length > 1 && <CarouselControls index={index} count={keys.length} onGo={go} />}
    </div>
  )
}
