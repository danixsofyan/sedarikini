import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { ActionForm } from '@/components/admin/action-form'
import { AuthCard, AuthShell } from '@/components/admin/auth/auth-shell'
import { AuthField, PasswordInput } from '@/components/admin/auth/password-input'
import { resetPasswordAction } from '../auth-actions'

export const metadata: Metadata = {
  title: 'Atur ulang kata sandi',
  robots: { index: false },
  referrer: 'no-referrer',
}

async function ResetForm({ token }: { token: string }) {
  const [t, ta] = await Promise.all([getTranslations('resetPassword'), getTranslations('account')])
  return (
    <ActionForm
      action={resetPasswordAction}
      submitLabel={t('submit')}
      className="space-y-4 [&_button[type=submit]]:w-full"
    >
      <input type="hidden" name="token" value={token} />
      <AuthField id="next" label={ta('next')}>
        <PasswordInput id="next" name="next" minLength={12} autoComplete="new-password" required />
      </AuthField>
      <AuthField id="confirm" label={ta('confirm')}>
        <PasswordInput id="confirm" name="confirm" autoComplete="new-password" required />
      </AuthField>
      <p className="text-xs text-muted-foreground">{ta('hint')}</p>
    </ActionForm>
  )
}

async function ResetCard({
  searchParams,
}: {
  searchParams: PageProps<'/admin/reset-password'>['searchParams']
}) {
  const [t, { token }] = await Promise.all([getTranslations('resetPassword'), searchParams])
  if (typeof token !== 'string' || !token) {
    return (
      <AuthCard title={t('title')}>
        <p className="mt-2 text-sm text-muted-foreground">{t('invalid')}</p>
        <p className="mt-4 text-center text-sm">
          <Link href="/admin/forgot-password" className="underline underline-offset-4">
            {t('requestNew')}
          </Link>
        </p>
      </AuthCard>
    )
  }
  return (
    <AuthCard title={t('title')} description={t('description')}>
      <ResetForm token={token} />
    </AuthCard>
  )
}

export default function ResetPasswordPage({ searchParams }: PageProps<'/admin/reset-password'>) {
  return (
    <AuthShell>
      <ResetCard searchParams={searchParams} />
    </AuthShell>
  )
}
