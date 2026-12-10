import Image from 'next/image'
import Link from 'next/link'
import { LottieOrnament } from '@/components/site/lottie-ornament'
import { Leaf, ReuseLoop, Sparkle } from '@/components/site/ornaments'
import { mediaUrl } from '@/lib/media-url'
import { cn } from '@/lib/utils'

type HeroImage = { key: string; width: number; height: number }

const STATS = [
  ['Pesanan selesai', '1.500+'],
  ['Rating Shopee', '4,9'],
  ['Merek pemesan', '10'],
] as const

function HeroStats() {
  return (
    <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6">
      {STATS.map(([label, value]) => (
        <div key={label}>
          <dt className="text-xs whitespace-nowrap text-white/80">{label}</dt>
          <dd className="mt-1 text-2xl font-bold text-lime">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function HeroCopy() {
  return (
    <div>
      <p className="inline-flex rounded-full bg-lime/15 px-3 py-1 text-xs font-semibold tracking-wide text-lime uppercase ring-1 ring-lime/30">
        Pakai ulang · Bisa dicuci
      </p>
      <h1 className="mt-5 max-w-2xl text-4xl leading-tight font-bold sm:text-5xl">
        Sekali beli, dipakai bertahun-tahun.{' '}
        <span className="text-lime">Hemat untuk dompet, ringan untuk bumi.</span>
      </h1>
      <p className="mt-4 max-w-xl text-white/80">
        Paket kapas wajah kain Rp35.000 bisa dipakai sekitar dua tahun. Kapas sekali pakai
        menghabiskan sekitar Rp180.000 setiap tahun.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/products" className="rounded-full bg-lime px-6 py-3 font-semibold text-brand">
          Belanja sekarang
        </Link>
        <a href="#savings" className="rounded-full px-6 py-3 font-semibold ring-1 ring-white/40">
          Hitung hematnya
        </a>
      </div>
      <HeroStats />
    </div>
  )
}

function HeroPhoto({ hero }: { hero: HeroImage }) {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div aria-hidden className="absolute -inset-3 rotate-3 rounded-[2.5rem] bg-lime/90" />
      <div className="relative rounded-[2.5rem] bg-cream p-6 shadow-2xl">
        <Image
          src={mediaUrl(hero.key)}
          alt="Pembalut kain reusable Sedarikini dalam enam warna"
          width={hero.width}
          height={hero.height}
          priority
          sizes="(min-width: 1024px) 400px, 80vw"
          className="h-auto w-full"
        />
        <p className="absolute right-6 bottom-6 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-lg">
          Bisa dicuci dan dipakai ulang
        </p>
      </div>
      <LottieOrnament
        name="seedling"
        className="absolute -bottom-10 -left-10 size-32 overflow-hidden rounded-full bg-cream shadow-xl ring-4 ring-lime sm:size-40 [&>svg]:origin-bottom [&>svg]:scale-[1.35]"
      />
    </div>
  )
}

export function Hero({ hero }: { hero: HeroImage | null }) {
  return (
    <section className="relative overflow-hidden bg-brand text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_30%,rgba(189,229,19,0.22),transparent_45%),radial-gradient(circle_at_10%_90%,rgba(189,229,19,0.12),transparent_40%)]"
      />
      <ReuseLoop className="absolute -top-16 -left-16 size-56 text-lime/15" />
      <ReuseLoop className="absolute -right-24 -bottom-28 size-80 text-lime/10 [animation-direction:reverse]" />
      <Leaf className="absolute top-20 left-[50%] hidden size-9 -rotate-12 text-lime/50 [animation-delay:2s] lg:block" />
      <Leaf className="absolute bottom-6 left-[46%] hidden size-12 text-lime/40 lg:block" />
      <Sparkle className="absolute top-10 right-8 size-5 text-lime/70" />
      <Sparkle className="absolute right-[42%] bottom-16 hidden size-3 text-lime/60 [animation-delay:1.5s] lg:block" />
      <div
        className={cn(
          'relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:py-20',
          hero && 'lg:grid-cols-[1.1fr_0.9fr]'
        )}
      >
        <HeroCopy />
        {hero && <HeroPhoto hero={hero} />}
      </div>
    </section>
  )
}
