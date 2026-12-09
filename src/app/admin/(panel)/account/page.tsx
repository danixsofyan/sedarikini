import { getTranslations } from 'next-intl/server'
import { ActionForm } from '@/components/admin/action-form'
import { requireUser } from '@/server/auth/session'
import { changePasswordAction } from '../../auth-actions'

export default async function AccountPage() {
  const user = await requireUser()
  const t = await getTranslations('account')
  return (
    <div className="max-w-md">
      <h1 className="text-2xl font-bold tracking-tight">{t('title')}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {user.name} · {user.email}
      </p>
      <h2 className="mt-6 font-semibold">{t('changePassword')}</h2>
      <ActionForm
        action={changePasswordAction}
        submitLabel={t('changePassword')}
        className="mt-3 space-y-3"
      >
        <label className="label">
          {t('current')}
          <input
            name="current"
            type="password"
            autoComplete="current-password"
            required
            className="input"
          />
        </label>
        <label className="label">
          {t('next')}
          <input
            name="next"
            type="password"
            minLength={12}
            autoComplete="new-password"
            required
            className="input"
          />
        </label>
        <label className="label">
          {t('confirm')}
          <input
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            className="input"
          />
        </label>
        <p className="text-xs text-muted-foreground">{t('hint')}</p>
      </ActionForm>
    </div>
  )
}
