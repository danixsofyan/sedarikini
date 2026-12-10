import Link from 'next/link'
import { CountUp } from '@/components/home/count-up'
import { HeroSlides, type HeroSlide } from '@/components/home/hero-slides'
import { LottieOrnament } from '@/components/site/lottie-ornament'
import { DotRing, Leaf, ReuseLoop, Sparkle } from '@/components/site/ornaments'
import { cn } from '@/lib/utils'

const STATS = [
  { label: 'Pesanan terkirim', value: 1500, suffix: '+' },
  { label: 'Rating Shopee', value: 4.9, decimals: 1 },
  { label: 'Kapas terjual', value: 10000, suffix: '+' },
] as const

function HeroStats() {
  return (
    <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4 border-t border-white/15 pt-6">
      {STATS.map(({ label, ...count }) => (
        <div key={label}>
          <dt className="text-xs whitespace-nowrap text-white/80">{label}</dt>
          <dd className="mt-1 text-2xl font-bold text-lime">
            <CountUp {...count} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function HeroCopy() {
  return (
    <div>
      <p className="inline-flex rounded-full bg-lime/15 px-3 py-1 text-xs font-semibold tracking-wide text-lime uppercase ring-1 ring-lime/30">
        Kapas wajah &amp; pembalut kain pakai ulang
      </p>
      <h1 className="mt-5 max-w-2xl text-4xl leading-tight font-bold sm:text-5xl">
        Cuci, jemur, pakai lagi.{' '}
        <span className="text-lime">Satu paket cukup untuk bertahun-tahun.</span>
      </h1>
      <p className="mt-4 max-w-xl text-white/80">
        Sedarikini menjual kapas wajah kain, pembalut kain, wet bag, dan perlengkapan pakai ulang
        lain. Paket enam kapas wajah kain seharga Rp35.000 awet sekitar dua tahun, sedangkan kapas
        sekali pakai bisa menghabiskan Rp180.000 setahun.
      </p>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:flex">
        <Link
          href="/products"
          className="rounded-full bg-lime px-4 py-3 text-center text-sm font-semibold text-brand sm:px-6 sm:text-base"
        >
          Lihat produk
        </Link>
        <a
          href="#savings"
          className="rounded-full px-4 py-3 text-center text-sm font-semibold ring-1 ring-white/40 sm:px-6 sm:text-base"
        >
          Hitung hematnya
        </a>
      </div>
      <HeroStats />
    </div>
  )
}

function HeroPhoto({ slides }: { slides: HeroSlide[] }) {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div aria-hidden className="absolute -inset-3 rotate-3 rounded-[2.5rem] bg-lime/90" />
      <div className="relative rounded-[2.5rem] bg-cream p-6 shadow-2xl">
        <HeroSlides slides={slides} />
        <p className="absolute right-6 bottom-6 rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white shadow-lg">
          Bisa dicuci dan dipakai ulang
        </p>
      </div>
      <LottieOrnament
        name="seedling"
        className="absolute -bottom-8 -left-3 size-24 overflow-hidden rounded-full bg-cream shadow-xl ring-4 ring-lime sm:-bottom-10 sm:-left-10 sm:size-32 lg:size-40 [&>svg]:origin-bottom [&>svg]:scale-[1.35]"
      />
    </div>
  )
}

export function Hero({ slides }: { slides: HeroSlide[] }) {
  return (
    <section className="relative overflow-hidden bg-brand text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_30%,rgba(189,229,19,0.22),transparent_45%),radial-gradient(circle_at_10%_90%,rgba(189,229,19,0.12),transparent_40%)]"
      />
      <ReuseLoop className="absolute -top-16 -left-16 size-56 text-lime opacity-15" />
      <DotRing className="absolute -right-24 -bottom-28 size-80 text-lime opacity-20 [animation-direction:reverse]" />
      <Leaf className="absolute top-20 left-[50%] hidden size-9 -rotate-12 text-lime/50 [animation-delay:2s] lg:block" />
      <Leaf className="absolute bottom-6 left-[46%] hidden size-12 text-lime/40 lg:block" />
      <Sparkle className="absolute top-10 right-8 size-5 text-lime/70" />
      <Sparkle className="absolute right-[42%] bottom-16 hidden size-3 text-lime/60 [animation-delay:1.5s] lg:block" />
      <div
        className={cn(
          'relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-10 sm:py-20',
          slides.length > 0 && 'lg:grid-cols-[1.1fr_0.9fr]'
        )}
      >
        <HeroCopy />
        {slides.length > 0 && <HeroPhoto slides={slides} />}
      </div>
    </section>
  )
}
