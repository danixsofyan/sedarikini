import { Leaf } from 'lucide-react'
import Image from 'next/image'

/** Green rounded header with leaf ornaments; the next card overlaps it with -mt-8. */
export function BrandHero({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="relative overflow-hidden rounded-b-[2rem] bg-[var(--sf-primary)] px-6 pt-10 pb-14 text-center text-white">
      <span
        className="absolute -top-10 -left-10 size-36 rounded-full bg-[var(--sf-fg)]/15"
        aria-hidden
      />
      <span
        className="absolute top-6 -right-8 size-24 rounded-full border-[10px] border-[var(--sf-fg)]/25"
        aria-hidden
      />
      <span className="absolute -bottom-12 left-1/3 size-28 rounded-full bg-white/5" aria-hidden />
      <Leaf
        className="absolute right-10 bottom-6 size-6 rotate-12 text-[var(--sf-fg)]/60"
        aria-hidden
      />
      <Leaf
        className="absolute top-10 left-8 size-4 -rotate-45 text-[var(--sf-fg)]/50"
        aria-hidden
      />
      <Image
        src="/icon.png"
        alt=""
        width={64}
        height={64}
        className="relative mx-auto size-16 rounded-2xl shadow-lg ring-2 ring-[var(--sf-fg)]/40"
      />
      <h1 className="relative mt-4 text-xl font-bold">{title}</h1>
      <p className="relative mt-1 text-sm text-white/75">{subtitle}</p>
    </div>
  )
}
