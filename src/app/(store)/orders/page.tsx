import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { StoreHeader } from '@/components/storefront/store-header'
import { ORDER_STATUS_LABELS } from '@/core/order-status'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { isGoogleConfigured } from '@/server/integrations/google'
import { currentCustomer } from '@/server/services/customer-auth.service'
import { listCustomerOrders } from '@/server/services/order.service'
import { getPublicSettings } from '@/server/services/settings.service'

export const metadata: Metadata = { title: 'Pesanan saya', robots: { index: false } }

function SignInPrompt() {
  if (!isGoogleConfigured())
    return (
      <p className="mt-4 text-sm text-neutral-600">
        Buka tautan status pesanan yang muncul setelah pembayaran untuk memantau pesananmu.
      </p>
    )
  return (
    <>
      <p className="mt-4 text-sm text-neutral-600">
        Masuk dengan akun Google yang emailnya kamu pakai saat memesan untuk melihat semua
        pesananmu.
      </p>
      <a
        href="/api/v1/auth/google/start?next=/orders"
        className="mt-4 flex h-12 items-center justify-center rounded-xl bg-[var(--sf-primary)] text-sm font-semibold text-[var(--sf-fg)]"
      >
        Masuk dengan Google
      </a>
    </>
  )
}

async function OrderList() {
  await connection()
  const customer = await currentCustomer()
  if (!customer) return <SignInPrompt />
  const orders = await listCustomerOrders(customer)
  if (orders.length === 0)
    return (
      <p className="mt-4 text-sm text-neutral-600">
        Belum ada pesanan atas nama {customer.name} ({customer.email}).
      </p>
    )
  return (
    <ul className="mt-4 divide-y divide-neutral-100 rounded-2xl bg-white shadow-sm ring-1 ring-neutral-100">
      {orders.map((order) => (
        <li key={order.code}>
          <Link
            href={`/orders/${order.code}`}
            className="flex items-center justify-between gap-4 p-4 hover:bg-neutral-50"
          >
            <span className="min-w-0">
              <span className="block font-mono text-sm font-semibold">{order.code}</span>
              <span className="block text-xs text-neutral-600">
                {formatDateTime(order.createdAt)} · {ORDER_STATUS_LABELS[order.status]}
              </span>
            </span>
            <span className="shrink-0 text-sm font-bold">{formatRupiah(order.total)}</span>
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
      <div className="p-4">
        <h1 className="text-xl font-bold">Pesanan saya</h1>
        <Suspense fallback={<p className="mt-4 text-sm text-neutral-600">Memuat pesanan…</p>}>
          <OrderList />
        </Suspense>
        <Link
          href="/products"
          className="mt-6 flex h-12 items-center justify-center rounded-xl border border-neutral-300 text-sm font-semibold"
        >
          Belanja lagi
        </Link>
      </div>
    </>
  )
}
