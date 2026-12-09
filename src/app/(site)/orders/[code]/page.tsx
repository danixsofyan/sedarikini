import type { Metadata } from 'next'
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
      <p className="mt-2 text-ink/70">
        Kode pesanan <span className="font-mono font-semibold">{order.code}</span> ·{' '}
        {formatDateTime(order.createdAt)}
      </p>
      <p className="mt-4 inline-block rounded-full bg-lime px-4 py-1 font-semibold text-brand">
        {STATUS_LABEL[order.status] ?? order.status}
      </p>
      {order.paymentUrl && (
        <p className="mt-4">
          <a
            href={order.paymentUrl}
            className="rounded-full bg-brand px-5 py-2 font-semibold text-white"
          >
            Lanjutkan pembayaran
          </a>
        </p>
      )}
      {order.trackingNumber && (
        <p className="mt-4">
          Resi {order.shippingCourier ?? ''}:{' '}
          <span className="font-mono">{order.trackingNumber}</span>
        </p>
      )}
      <ul className="mt-6 divide-y divide-black/10 rounded-2xl bg-white ring-1 ring-black/5">
        {order.items.map((item) => (
          <li key={item.sku} className="flex justify-between gap-4 p-4 text-sm">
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
          <span>{formatRupiah(order.total)}</span>
        </li>
      </ul>
      <p className="mt-4 text-sm text-ink/70">
        Dikirim ke {order.customerName} ({order.phone}), {order.city}. Simpan halaman ini untuk
        memantau status.
      </p>
    </>
  )
}

export default function OrderPage({ params }: PageProps<'/orders/[code]'>) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-3xl font-bold">Status pesanan</h1>
      <Suspense fallback={<p className="mt-4 text-ink/70">Memuat pesanan…</p>}>
        <OrderDetail params={params} />
      </Suspense>
    </div>
  )
}
