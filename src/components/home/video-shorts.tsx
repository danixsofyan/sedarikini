'use client'

import { Play } from 'lucide-react'
import Image from 'next/image'
import { useState } from 'react'

type Short = { id: string; title: string }

function ShortCard({ video }: { video: Short }) {
  const [playing, setPlaying] = useState(false)
  if (playing) {
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&playsinline=1&rel=0`}
        title={video.title}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        className="size-full"
      />
    )
  }
  return (
    <button
      type="button"
      onClick={() => setPlaying(true)}
      aria-label={`Putar video: ${video.title}`}
      className="group relative size-full"
    >
      <Image
        src={`https://i.ytimg.com/vi/${video.id}/oardefault.jpg`}
        alt=""
        fill
        unoptimized
        sizes="208px"
        className="object-cover"
      />
      <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
      <span className="absolute top-1/2 left-1/2 flex size-12 -translate-1/2 items-center justify-center rounded-full bg-white/90 text-brand shadow-md transition motion-safe:group-hover:scale-110">
        <Play className="size-5 fill-current" aria-hidden />
      </span>
      <span className="absolute inset-x-0 bottom-0 p-3 text-left text-sm font-semibold text-white">
        {video.title}
      </span>
    </button>
  )
}

export function VideoShorts({ videos }: { videos: Short[] }) {
  return (
    <ul className="-mx-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2">
      {videos.map((video) => (
        <li
          key={video.id}
          className="relative aspect-[9/16] w-52 shrink-0 snap-start overflow-hidden rounded-2xl bg-brand"
        >
          <ShortCard video={video} />
        </li>
      ))}
    </ul>
  )
}
