import Link from 'next/link'
import { LottieOrnament } from '@/components/site/lottie-ornament'
import { CoinStack } from '@/components/site/ornaments'
import { SAVINGS } from './home-content'

export function SavingsSection() {
  return (
    <section id="savings" className="relative scroll-mt-24 overflow-hidden bg-white">
      <CoinStack className="absolute -right-8 -bottom-8 size-40 text-lime opacity-25" />
      <div className="relative mx-auto max-w-6xl px-4 py-14">
        <div className="flex items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-bold">Hitung hematnya</h2>
            <p className="mt-2 max-w-2xl text-ink/70">
              Harga awalnya memang lebih tinggi, tetapi produk ini dibeli sekali dan dipakai
              bertahun-tahun.
            </p>
          </div>
          <LottieOrnament
            name="saving-and-financial-growth"
            className="size-28 shrink-0 sm:size-44"
          />
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {SAVINGS.map((item) => (
            <article key={item.title} className="rounded-2xl bg-cream p-6 ring-1 ring-black/5">
              <h3 className="text-lg font-semibold">{item.title}</h3>
              <dl className="mt-4 space-y-2 text-sm">
                {item.rows.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-ink/70">{label}</dt>
                    <dd className="text-right font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-4 rounded-xl bg-brand px-4 py-3 text-sm font-semibold text-lime">
                {item.result}
              </p>
              <Link href={item.href} className="mt-3 inline-block text-sm text-brand underline">
                {item.link}
              </Link>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
