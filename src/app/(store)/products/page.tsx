import { FreeShippingBanner } from '@/components/site/free-shipping-banner'
import { ArrowLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { SocialLinks } from '@/components/site/social-links'
import { Storefront } from '@/components/storefront/storefront'
import { TabBar } from '@/components/storefront/tab-bar'
import { mediaUrl } from '@/lib/media-url'
import { listStorefront } from '@/server/services/catalog.service'
import { getPublicHome, getPublicSettings } from '@/server/services/settings.service'

export const metadata: Metadata = {
  title: 'Produk',
  description: 'Kapas wajah kain, menspad kain, dan wet bag reusable dari Sedarikini.',
  alternates: { canonical: '/products' },
}

function StoreIdentity({ storeName, productCount }: { storeName: string; productCount: number }) {
  return (
    <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-4">
      <Link
        href="/"
        aria-label={`${storeName} — beranda`}
        className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white/90 bg-[var(--sf-primary)] shadow-md"
      >
        <Image src="/icon.png" alt="" width={40} height={40} />
      </Link>
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-lg leading-tight font-bold tracking-tight text-white drop-shadow-md">
          {storeName}
        </h1>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="truncate text-sm text-white/85 drop-shadow">Bandung Barat</span>
          <span className="shrink-0 rounded-full bg-white/25 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            {productCount} produk
          </span>
        </div>
      </div>
    </div>
  )
}

function StoreHeader({
  storeName,
  heroKey,
  productCount,
}: {
  storeName: string
  heroKey: string | undefined
  productCount: number
}) {
  return (
    <header className="relative">
      <div className="relative aspect-[3/1] w-full overflow-hidden bg-[var(--sf-primary)]">
        {heroKey && (
          <Image
            src={mediaUrl(heroKey)}
            alt=""
            fill
            priority
            sizes="(min-width: 448px) 448px, 100vw"
            className="object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
        <Link
          href="/"
          className="absolute top-3 left-3 flex items-center gap-1 rounded-full bg-black/45 py-1.5 pr-3 pl-2 text-xs font-semibold text-white backdrop-blur-sm"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Beranda
        </Link>
        <StoreIdentity storeName={storeName} productCount={productCount} />
      </div>
    </header>
  )
}

export default async function ProductsPage() {
  const [rows, settings, home] = await Promise.all([
    listStorefront(),
    getPublicSettings(),
    getPublicHome(),
  ])
  const productCount = new Set(rows.map((row) => row.productId)).size
  return (
    <>
      <StoreHeader
        storeName={settings.storeName}
        heroKey={home.hero?.key}
        productCount={productCount}
      />
      <FreeShippingBanner rules={settings} />
      <Storefront rows={rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }))} />
      <footer className="border-t border-neutral-200 px-4 pt-6 pb-44 text-neutral-700">
        <SocialLinks className="justify-center" />
      </footer>
      <TabBar />
    </>
  )
}
