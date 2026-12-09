import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { ORDER_STATUSES } from '@/core/schema/store'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { requireUser } from '@/server/auth/session'
import { listOrders } from '@/server/services/order.service'

export default async function OrdersPage({ searchParams }: PageProps<'/admin/orders'>) {
  await requireUser('orders:read')
  const t = await getTranslations('orders')
  const ts = await getTranslations('orderStatus')
  const { status: raw } = await searchParams
  const status = ORDER_STATUSES.find((value) => value === raw) ?? null
  const orders = await listOrders(status)
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <nav className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link
          href="/admin/orders"
          className={`rounded-full border px-3 py-1 ${status ? 'bg-background' : 'bg-primary text-primary-foreground'}`}
        >
          {t('all')}
        </Link>
        {ORDER_STATUSES.map((value) => (
          <Link
            key={value}
            href={`/admin/orders?status=${value}`}
            className={`rounded-full border px-3 py-1 ${value === status ? 'bg-primary text-primary-foreground' : 'bg-background'}`}
          >
            {ts(value)}
          </Link>
        ))}
      </nav>
      <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-left">
            <tr>
              <th className="px-4 py-3 font-medium">{t('columns.code')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.channel')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.customer')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.items')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.total')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.status')}</th>
              <th className="px-4 py-3 font-medium">{t('columns.time')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {orders.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-3 font-mono">
                  <Link href={`/admin/orders/${order.id}`} className="text-primary underline">
                    {order.code}
                  </Link>
                </td>
                <td className="px-4 py-3 uppercase">{order.channel}</td>
                <td className="px-4 py-3">{order.customerName}</td>
                <td className="px-4 py-3">{order.itemCount}</td>
                <td className="px-4 py-3">{formatRupiah(order.total)}</td>
                <td className="px-4 py-3">{ts(order.status)}</td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatDateTime(order.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {orders.length === 0 && <p className="p-4 text-muted-foreground">{t('empty')}</p>}
      </div>
    </div>
  )
}
