import { getTranslations } from 'next-intl/server'
import { ActionForm } from '@/components/admin/action-form'
import { requireUser } from '@/server/auth/session'
import { changeEmailAction, changePasswordAction } from '../../auth-actions'

function PasswordField({
  label,
  name,
  autoComplete,
  minLength,
}: {
  label: string
  name: string
  autoComplete: string
  minLength?: number
}) {
  return (
    <label className="label">
      {label}
      <input
        name={name}
        type="password"
        minLength={minLength}
        autoComplete={autoComplete}
        required
        className="input"
      />
    </label>
  )
}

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
        <PasswordField label={t('current')} name="current" autoComplete="current-password" />
        <PasswordField label={t('next')} name="next" autoComplete="new-password" minLength={12} />
        <PasswordField label={t('confirm')} name="confirm" autoComplete="new-password" />
        <p className="text-xs text-muted-foreground">{t('hint')}</p>
      </ActionForm>
      <h2 className="mt-8 font-semibold">{t('changeEmail')}</h2>
      <ActionForm
        action={changeEmailAction}
        submitLabel={t('changeEmail')}
        className="mt-3 space-y-3"
      >
        <label className="label">
          {t('newEmail')}
          <input name="email" type="email" autoComplete="email" required className="input" />
        </label>
        <PasswordField label={t('current')} name="current" autoComplete="current-password" />
        <p className="text-xs text-muted-foreground">{t('emailHint')}</p>
      </ActionForm>
    </div>
  )
}
