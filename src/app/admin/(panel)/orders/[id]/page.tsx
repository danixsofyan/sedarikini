import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ActionForm } from '@/components/admin/action-form'
import { ORDER_TRANSITIONS } from '@/core/validators/checkout'
import { uuid } from '@/core/validators/common'
import { formatDateTime, formatRupiah } from '@/lib/format'
import { can } from '@/server/auth/permissions'
import { requireUser } from '@/server/auth/session'
import { getOrderForAdmin } from '@/server/services/order.service'
import { updateOrderStatusAction } from '../../../order-actions'

type Order = NonNullable<Awaited<ReturnType<typeof getOrderForAdmin>>>
type OrderStatus = Order['status']

async function ShippingSection({ order }: { order: Order }) {
  const t = await getTranslations('orders')
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="font-semibold">{t('shipping')}</h2>
      <p className="mt-2 text-sm">
        {order.customerName}
        {order.phone && <> · {order.phone}</>}
        {order.customerEmail && <> · {order.customerEmail}</>}
      </p>
      {order.address && <p className="mt-1 text-sm whitespace-pre-wrap">{order.address}</p>}
      <p className="text-sm">
        {order.shippingCity} {order.shippingPostalCode}
      </p>
      {order.note && (
        <p className="mt-2 text-sm text-muted-foreground">{t('note', { note: order.note })}</p>
      )}
      {order.trackingNumber && (
        <p className="mt-2 text-sm">
          {t('tracking', { courier: order.shippingCourier ?? '' })}{' '}
          <span className="font-mono">{order.trackingNumber}</span>
        </p>
      )}
    </section>
  )
}

async function ItemsSection({ order }: { order: Order }) {
  const t = await getTranslations('orders')
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="font-semibold">{t('items')}</h2>
      <ul className="mt-2 divide-y divide-border text-sm">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between py-2">
            <span>
              {item.productName} - {item.variantName}{' '}
              <span className="text-muted-foreground">({item.sku})</span> × {item.qty}
            </span>
            <span>{formatRupiah(item.unitPrice * item.qty)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex justify-between text-sm">
        <span>{t('shippingCost')}</span>
        <span>{formatRupiah(order.shippingCost)}</span>
      </p>
      {order.discount > 0 && (
        <p className="flex justify-between text-sm">
          <span>{t('shippingDiscount')}</span>
          <span>−{formatRupiah(order.discount)}</span>
        </p>
      )}
      <p className="flex justify-between font-bold">
        <span>{t('columns.total')}</span>
        <span>{formatRupiah(order.total)}</span>
      </p>
      {order.payment && (
        <p className="mt-2 text-xs text-muted-foreground">
          {t('payment', { provider: order.payment.provider, status: order.payment.status })}
          {order.payment.method && <> {t('paymentVia', { method: order.payment.method })}</>}
        </p>
      )}
    </section>
  )
}

async function TrackingFields() {
  const t = await getTranslations('orders')
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div>
        <label htmlFor="shippingCourier" className="label">
          {t('courier')}
        </label>
        <input
          id="shippingCourier"
          name="shippingCourier"
          className="input"
          placeholder="JNE, J&T, SiCepat…"
        />
      </div>
      <div>
        <label htmlFor="trackingNumber" className="label">
          {t('trackingNumber')}
        </label>
        <input id="trackingNumber" name="trackingNumber" className="input" />
      </div>
    </div>
  )
}

async function StatusSection({
  orderId,
  nextStatuses,
}: {
  orderId: string
  nextStatuses: readonly OrderStatus[]
}) {
  const t = await getTranslations('orders')
  const ts = await getTranslations('orderStatus')
  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
      <h2 className="font-semibold">{t('changeStatus')}</h2>
      <ActionForm
        action={updateOrderStatusAction}
        submitLabel={t('updateStatus')}
        className="mt-3 space-y-3"
      >
        <input type="hidden" name="id" value={orderId} />
        <div>
          <label htmlFor="status" className="label">
            {t('newStatus')}
          </label>
          <select id="status" name="status" className="input">
            {nextStatuses.map((status) => (
              <option key={status} value={status}>
                {ts(status)}
              </option>
            ))}
          </select>
        </div>
        <TrackingFields />
        <p className="text-xs text-muted-foreground">{t('cancelHint')}</p>
      </ActionForm>
    </section>
  )
}

export default async function OrderPage({ params }: PageProps<'/admin/orders/[id]'>) {
  const user = await requireUser('orders:read')
  const t = await getTranslations('orders')
  const ts = await getTranslations('orderStatus')
  const { id } = await params
  if (!uuid.safeParse(id).success) notFound()
  const order = await getOrderForAdmin(id)
  if (!order) notFound()
  const nextStatuses = ORDER_TRANSITIONS[order.status]
  const editable =
    order.channel === 'web' && nextStatuses.length > 0 && can(user.role, 'orders:write')

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/orders" className="text-sm text-primary underline">
        {t('back')}
      </Link>
      <div>
        <h1 className="font-mono text-2xl font-bold tracking-tight">{order.code}</h1>
        <p className="text-sm text-muted-foreground">
          {order.channel.toUpperCase()} · {formatDateTime(order.createdAt)} ·{' '}
          <strong>{ts(order.status)}</strong>
        </p>
      </div>
      <ShippingSection order={order} />
      <ItemsSection order={order} />
      {editable && <StatusSection orderId={order.id} nextStatuses={nextStatuses} />}
      {order.channel !== 'web' && (
        <p className="text-sm text-muted-foreground">
          {t('marketplaceHint', { channel: order.channel })}
        </p>
      )}
    </div>
  )
}
