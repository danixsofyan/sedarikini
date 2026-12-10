import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { FilterLink } from '@/components/admin/panel/filter-link'
import { ORDER_STATUSES } from '@/core/schema/store'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { requireUser } from '@/server/auth/session'
import { listOrders } from '@/server/services/order.service'

const COLUMNS = ['code', 'channel', 'customer', 'items', 'total', 'status', 'time'] as const

type OrderRow = Awaited<ReturnType<typeof listOrders>>[number]

async function OrdersTable({ orders }: { orders: OrderRow[] }) {
  const t = await getTranslations('orders')
  const ts = await getTranslations('orderStatus')
  return (
    <div className="mt-6 overflow-x-auto rounded-xl border border-border bg-card shadow-sm">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left">
          <tr>
            {COLUMNS.map((column) => (
              <th key={column} className="px-4 py-3 font-medium">
                {t(`columns.${column}`)}
              </th>
            ))}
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
              <td className="px-4 py-3 text-muted-foreground">{formatDateTime(order.createdAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {orders.length === 0 && <p className="p-4 text-muted-foreground">{t('empty')}</p>}
    </div>
  )
}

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
        <FilterLink href="/admin/orders" active={!status}>
          {t('all')}
        </FilterLink>
        {ORDER_STATUSES.map((value) => (
          <FilterLink key={value} href={`/admin/orders?status=${value}`} active={value === status}>
            {ts(value)}
          </FilterLink>
        ))}
      </nav>
      <OrdersTable orders={orders} />
    </div>
  )
}
