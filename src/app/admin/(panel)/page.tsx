import { MessagesSquare, PackageCheck, TrendingUp, Wallet } from 'lucide-react'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { Card, CardContent } from '@/components/ui/card'
import { formatRupiah } from '@/lib/format'
import { cn } from '@/lib/utils'
import { can } from '@/server/auth/permissions'
import { requireUser } from '@/server/auth/session'
import { unreadTotal } from '@/server/services/chat.service'
import { dashboardStats } from '@/server/services/order.service'

function Stat({
  label,
  value,
  hint,
  href,
  icon,
  iconClassName,
}: {
  label: string
  value: string
  hint?: string
  href?: string
  icon: React.ReactNode
  iconClassName: string
}) {
  const body = (
    <Card className="h-full shadow-sm transition-colors hover:border-primary/30">
      <CardContent className="flex items-center gap-4">
        <div
          className={cn(
            'flex size-11 shrink-0 items-center justify-center rounded-xl',
            iconClassName
          )}
        >
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {label}
          </p>
          <p className="mt-1 truncate text-2xl font-bold tracking-tight tabular-nums">{value}</p>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      </CardContent>
    </Card>
  )
  return href ? <Link href={href}>{body}</Link> : body
}

type DashboardStats = NonNullable<Awaited<ReturnType<typeof dashboardStats>>>

function RevenueStats({
  stats,
  t,
}: {
  stats: DashboardStats
  t: Awaited<ReturnType<typeof getTranslations<'dashboard'>>>
}) {
  return (
    <>
      <Stat
        label={t('revenueWeek')}
        value={formatRupiah(stats.week.total)}
        hint={t('paidOrders', { count: stats.week.count })}
        icon={<TrendingUp className="size-5" />}
        iconClassName="bg-primary/10 text-primary"
      />
      <Stat
        label={t('revenueMonth')}
        value={formatRupiah(stats.month.total)}
        hint={t('paidOrders', { count: stats.month.count })}
        icon={<Wallet className="size-5" />}
        iconClassName="bg-sky-500/10 text-sky-600 dark:text-sky-400"
      />
    </>
  )
}

export default async function DashboardPage({ searchParams }: PageProps<'/admin'>) {
  const user = await requireUser()
  const showRevenue = can(user.role, 'orders:write')
  const showOrders = can(user.role, 'orders:read')
  const [{ access }, stats, unread] = await Promise.all([
    searchParams,
    showOrders ? dashboardStats() : null,
    unreadTotal(),
  ])
  const t = await getTranslations('dashboard')
  const count = (status: string) => stats?.byStatus.find((row) => row.status === status)?.count ?? 0

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t('greeting', { name: user.name })}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t('subtitle')}</p>
      </div>
      {access === 'denied' && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
        >
          {t('accessDenied')}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {showRevenue && stats && <RevenueStats stats={stats} t={t} />}
        {showOrders && (
          <Stat
            label={t('toPack')}
            value={String(count('paid') + count('processing'))}
            href="/admin/orders?status=paid"
            icon={<PackageCheck className="size-5" />}
            iconClassName="bg-amber-500/10 text-amber-600 dark:text-amber-400"
          />
        )}
        <Stat
          label={t('unreadChats')}
          value={String(unread)}
          href="/admin/inbox"
          icon={<MessagesSquare className="size-5" />}
          iconClassName="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
        />
      </div>
    </div>
  )
}
