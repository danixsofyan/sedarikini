import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import Link from 'next/link'
import { ActionForm } from '@/components/admin/action-form'
import { AuthCard, AuthShell } from '@/components/admin/auth/auth-shell'
import { AuthField } from '@/components/admin/auth/password-input'
import { Input } from '@/components/ui/input'
import { isMailConfigured } from '@/server/integrations/mailer'
import { getPublicSettings } from '@/server/services/settings.service'
import { requestPasswordResetAction } from '../auth-actions'

export const metadata: Metadata = { title: 'Lupa kata sandi', robots: { index: false } }

async function ContactOwner() {
  const [t, { whatsappNumber }] = await Promise.all([
    getTranslations('forgotPassword'),
    getPublicSettings(),
  ])
  return (
    <div className="space-y-4 text-sm">
      <p className="text-muted-foreground">{t('noMail')}</p>
      {whatsappNumber && (
        <a
          href={`https://wa.me/${whatsappNumber}`}
          rel="noopener"
          className="inline-flex w-full items-center justify-center rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90"
        >
          {t('whatsapp')}
        </a>
      )}
    </div>
  )
}

async function ForgotCard() {
  const [t, tc] = await Promise.all([getTranslations('forgotPassword'), getTranslations('common')])
  const mail = isMailConfigured()
  return (
    <AuthCard title={t('title')} {...(mail ? { description: t('description') } : {})}>
      {mail ? (
        <ActionForm
          action={requestPasswordResetAction}
          submitLabel={t('submit')}
          className="space-y-4 [&_button[type=submit]]:w-full"
        >
          <AuthField id="email" label={tc('email')}>
            <Input id="email" name="email" type="email" autoComplete="username" required />
          </AuthField>
        </ActionForm>
      ) : (
        <ContactOwner />
      )}
      <p className="mt-4 text-center text-sm text-muted-foreground">
        <Link href="/admin/login" className="underline underline-offset-4">
          {t('backToLogin')}
        </Link>
      </p>
    </AuthCard>
  )
}

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <ForgotCard />
    </AuthShell>
  )
}
