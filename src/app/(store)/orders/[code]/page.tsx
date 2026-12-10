import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { connection } from 'next/server'
import { Suspense } from 'react'
import { PurchasePixel } from '@/components/site/purchase-pixel'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { getOrderForCustomer } from '@/server/services/order.service'

export const metadata: Metadata = { title: 'Status pesanan', robots: { index: false } }

const STATUS_LABEL: Record<string, string> = {
  pending_payment: 'Menunggu pembayaran',
  paid: 'Sudah dibayar',
  processing: 'Sedang dikemas',
  shipped: 'Dikirim',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  expired: 'Kedaluwarsa',
}

const PAID = new Set(['paid', 'processing', 'shipped', 'completed'])

type Order = NonNullable<Awaited<ReturnType<typeof getOrderForCustomer>>>

function OrderLines({ order }: { order: Order }) {
  return (
    <ul className="mt-4 divide-y divide-neutral-100 rounded-2xl bg-white shadow-sm ring-1 ring-neutral-100">
      {order.items.map((item) => (
        <li key={item.sku} className="flex justify-between gap-4 p-4 text-sm text-neutral-700">
          <span>
            {item.name} × {item.qty}
          </span>
          <span>{formatRupiah(item.unitPrice * item.qty)}</span>
        </li>
      ))}
      <li className="flex justify-between p-4 text-sm">
        <span>Ongkos kirim</span>
        <span>{formatRupiah(order.shippingCost)}</span>
      </li>
      <li className="flex justify-between p-4 font-bold">
        <span>Total</span>
        <span className="text-[var(--sf-primary)]">{formatRupiah(order.total)}</span>
      </li>
    </ul>
  )
}

async function OrderDetail({ params }: { params: PageProps<'/orders/[code]'>['params'] }) {
  await connection()
  const { code } = await params
  const order = /^SDK-[A-Z0-9]{10}$/.test(code) ? await getOrderForCustomer(code) : null
  if (!order) notFound()

  return (
    <>
      {PAID.has(order.status) && (
        <PurchasePixel
          code={order.code}
          value={order.total}
          contentIds={order.items.map((item) => item.sku)}
        />
      )}
      <p className="text-sm text-neutral-600">
        Kode pesanan <span className="font-mono font-semibold">{order.code}</span> ·{' '}
        {formatDateTime(order.createdAt)}
      </p>
      <p className="mt-3 inline-block rounded-full bg-[var(--sf-primary)] px-4 py-1 text-sm font-semibold text-[var(--sf-fg)]">
        {STATUS_LABEL[order.status] ?? order.status}
      </p>
      {order.paymentUrl && (
        <p className="mt-4">
          <a
            href={order.paymentUrl}
            className="flex h-12 w-full items-center justify-center rounded-xl bg-[var(--sf-primary)] text-sm font-semibold text-[var(--sf-fg)] shadow-sm"
          >
            Lanjutkan pembayaran
          </a>
        </p>
      )}
      {order.trackingNumber && (
        <p className="mt-4 text-sm">
          Resi {order.shippingCourier ?? ''}:{' '}
          <span className="font-mono">{order.trackingNumber}</span>
        </p>
      )}
      <OrderLines order={order} />
      <p className="mt-4 text-sm text-neutral-600">
        Dikirim ke {order.customerName} ({order.phone}), {order.city}. Simpan halaman ini untuk
        memantau status.
      </p>
    </>
  )
}

export default function OrderPage({ params }: PageProps<'/orders/[code]'>) {
  return (
    <>
      <header className="flex items-center gap-3 bg-[var(--sf-primary)] px-4 py-3 text-white">
        <Link href="/products" className="text-sm font-semibold">
          Sedarikini
        </Link>
        <span className="text-sm text-white/70">· Status pesanan</span>
      </header>
      <div className="p-4">
        <h1 className="text-xl font-bold">Status pesanan</h1>
        <Suspense fallback={<p className="mt-4 text-sm text-neutral-600">Memuat pesanan…</p>}>
          <OrderDetail params={params} />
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
