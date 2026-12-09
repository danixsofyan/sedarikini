import { getTranslations } from 'next-intl/server'
import { buttonVariants } from '@/components/ui/button'
import { ActionForm } from '@/components/admin/action-form'
import { formatDateTime } from '@/lib/format'
import { requireUser } from '@/server/auth/session'
import {
  isShopeeReady,
  listAccountListings,
  listChannelAccounts,
} from '@/server/services/channel-sync.service'
import {
  connectShopeeAction,
  disconnectChannelAction,
  importListingsAction,
} from '../../settings-actions'

export default async function ChannelsPage({ searchParams }: PageProps<'/admin/channels'>) {
  await requireUser('channels:manage')
  const t = await getTranslations('channels')
  const [{ status }, accounts] = await Promise.all([searchParams, listChannelAccounts()])
  const listings = await Promise.all(accounts.map((account) => listAccountListings(account.id)))
  return (
    <div className="max-w-4xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      {status === 'connected' && (
        <p className="rounded-lg bg-primary/10 p-3 text-sm">{t('connected')}</p>
      )}
      {status === 'failed' && (
        <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{t('failed')}</p>
      )}
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="font-semibold">Shopee</h2>
        {isShopeeReady() ? (
          <form action={connectShopeeAction} className="mt-3">
            <button type="submit" className={buttonVariants()}>
              {accounts.some((account) => account.channel === 'shopee')
                ? t('reconnect')
                : t('connect')}
            </button>
          </form>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">{t('notReady')}</p>
        )}
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
          <li>{t('noteStock')}</li>
          <li>{t('noteOrders')}</li>
          <li>{t('noteChat')}</li>
        </ul>
      </section>
      <section className="rounded-xl border border-border bg-card p-5 shadow-sm">
        <h2 className="font-semibold">TikTok Shop / Tokopedia</h2>
        <p className="mt-2 text-sm text-muted-foreground">{t('tiktokPending')}</p>
      </section>
      {accounts.map((account, index) => (
        <section key={account.id} className="rounded-xl border border-border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="font-semibold">
                {account.shopName}{' '}
                <span className="text-xs text-muted-foreground uppercase">{account.channel}</span>
              </h2>
              <p className="text-sm text-muted-foreground">
                {t('accountStatus', { status: account.status })}
                {account.lastSyncedAt && (
                  <> · {t('lastSynced', { date: formatDateTime(account.lastSyncedAt) })}</>
                )}
              </p>
              {account.syncError && (
                <p className="text-xs text-destructive">{account.syncError.slice(0, 200)}</p>
              )}
            </div>
            <form action={disconnectChannelAction}>
              <input type="hidden" name="accountId" value={account.id} />
              <button type="submit" className="text-sm text-destructive underline">
                {t('disconnect')}
              </button>
            </form>
          </div>
          <ActionForm
            action={importListingsAction}
            submitLabel={t('import')}
            className="mt-3 space-y-2"
          >
            <input type="hidden" name="accountId" value={account.id} />
            <p className="text-xs text-muted-foreground">{t('importHint')}</p>
          </ActionForm>
          {listings[index]!.length > 0 && (
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-1">{t('columns.product')}</th>
                  <th>{t('columns.sku')}</th>
                  <th>{t('columns.webStock')}</th>
                  <th>{t('columns.lastPushed')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {listings[index]!.map((listing) => (
                  <tr key={listing.id}>
                    <td className="py-1">
                      {listing.productName} - {listing.variantName}
                    </td>
                    <td>{listing.sku}</td>
                    <td>{listing.stockQty}</td>
                    <td className={listing.syncError ? 'text-destructive' : ''}>
                      {listing.syncError
                        ? t('pushFailed')
                        : listing.lastPushedAt
                          ? `${listing.lastPushedStock} · ${formatDateTime(listing.lastPushedAt)}`
                          : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      ))}
    </div>
  )
}
