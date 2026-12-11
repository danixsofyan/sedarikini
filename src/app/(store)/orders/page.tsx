import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { ChevronRight, Package, ShoppingBag } from 'lucide-react'
import { Suspense } from 'react'
import { BrandHero } from '@/components/storefront/brand-hero'
import { GoogleButton } from '@/components/storefront/google-sign-in'
import { StoreHeader } from '@/components/storefront/store-header'
import { TabBar } from '@/components/storefront/tab-bar'
import { TrackOrder } from '@/components/storefront/track-order'
import { ORDER_STATUS_LABELS, type OrderStatus } from '@/core/order-status'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { isGoogleConfigured } from '@/server/integrations/google'
import { currentCustomer } from '@/server/services/customer-auth.service'
import { listCustomerOrders } from '@/server/services/order.service'
import { getPublicSettings } from '@/server/services/settings.service'

export const metadata: Metadata = { title: 'Pesanan saya', robots: { index: false } }

const CARD = 'rounded-2xl bg-white p-5 shadow-sm ring-1 ring-black/5'

const STATUS_TONE: Record<OrderStatus, string> = {
  pending_payment: 'bg-amber-100 text-amber-800',
  paid: 'bg-sky-100 text-sky-800',
  processing: 'bg-sky-100 text-sky-800',
  shipped: 'bg-indigo-100 text-indigo-800',
  completed: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-neutral-100 text-neutral-600',
  expired: 'bg-neutral-100 text-neutral-600',
}

function SignInPrompt() {
  if (!isGoogleConfigured()) return null
  return (
    <div className={CARD}>
      <p className="text-sm text-neutral-600">
        Masuk dengan akun Google yang emailnya kamu pakai saat memesan untuk melihat semua
        pesananmu.
      </p>
      <GoogleButton next="/orders" className="mt-4" />
    </div>
  )
}

async function OrderList() {
  await connection()
  const customer = await currentCustomer()
  if (!customer) return <SignInPrompt />
  const orders = await listCustomerOrders(customer)
  if (orders.length === 0)
    return (
      <div className={`${CARD} text-center`}>
        <span className="mx-auto flex size-14 items-center justify-center rounded-full bg-[var(--sf-fg)]/30 text-[var(--sf-primary)]">
          <ShoppingBag className="size-6" aria-hidden />
        </span>
        <p className="mt-3 font-semibold text-neutral-800">Belum ada pesanan</p>
        <p className="mt-1 text-sm text-neutral-600">
          Belum ada pesanan atas nama {customer.name} ({customer.email}).
        </p>
      </div>
    )
  return (
    <ul className="divide-y divide-neutral-100 rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
      {orders.map((order) => (
        <li key={order.code}>
          <Link
            href={`/orders/${order.code}`}
            className="flex items-center gap-3 p-4 hover:bg-neutral-50"
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--sf-fg)]/30 text-[var(--sf-primary)]">
              <Package className="size-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-mono text-sm font-semibold">{order.code}</span>
              <span className="block text-xs text-neutral-500">
                {formatDateTime(order.createdAt)}
              </span>
              <span
                className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${STATUS_TONE[order.status]}`}
              >
                {ORDER_STATUS_LABELS[order.status]}
              </span>
            </span>
            <span className="shrink-0 text-sm font-bold">{formatRupiah(order.total)}</span>
            <ChevronRight className="size-4 shrink-0 text-neutral-400" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default async function OrdersPage() {
  const settings = await getPublicSettings()
  return (
    <>
      <StoreHeader storeName={settings.storeName} title="Pesanan saya" />
      <BrandHero title="Pesanan saya" subtitle="Pantau status pesanan dan lacak kirimanmu." />
      <div className="relative -mt-8 space-y-4 px-4 pb-24">
        <Suspense fallback={<p className={`${CARD} text-sm text-neutral-600`}>Memuat pesanan…</p>}>
          <OrderList />
        </Suspense>
        <TrackOrder />
        <Link
          href="/products"
          className="flex h-12 items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white text-sm font-semibold"
        >
          <ShoppingBag className="size-4" aria-hidden />
          Belanja lagi
        </Link>
      </div>
      <TabBar />
    </>
  )
}
