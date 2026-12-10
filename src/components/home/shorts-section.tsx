import { Sparkle } from '@/components/site/ornaments'
import { SHORTS } from './home-content'
import { VideoShorts } from './video-shorts'

export function ShortsSection() {
  return (
    <section className="relative mx-auto max-w-6xl px-4 py-14">
      <Sparkle className="absolute top-10 left-1 size-4 text-lime" />
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Video singkat</h2>
          <p className="mt-1 text-ink/70">Cara pakai, cara merawat, dan keseharian minim sampah.</p>
        </div>
        <a
          href="https://www.youtube.com/@sedarikini/shorts"
          target="_blank"
          rel="noopener"
          className="shrink-0 text-sm font-semibold text-brand underline"
        >
          Lihat di YouTube
        </a>
      </div>
      <div className="mt-6">
        <VideoShorts videos={SHORTS} />
      </div>
    </section>
  )
}
