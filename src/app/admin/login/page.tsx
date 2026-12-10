import type { Metadata } from 'next'
import { NextIntlClientProvider } from 'next-intl'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import { Suspense } from 'react'
import { ActionForm } from '@/components/admin/action-form'
import { LocaleSwitcher } from '@/components/admin/locale-switcher'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { loginAction } from '../auth-actions'

export const metadata: Metadata = { title: 'Masuk admin', robots: { index: false } }

function LoginLogo() {
  return (
    <>
      <Image
        src="/logo-green.png"
        alt="Sedarikini"
        width={600}
        height={213}
        className="mx-auto h-12 w-auto dark:hidden"
      />
      <Image
        src="/logo.png"
        alt="Sedarikini"
        width={600}
        height={213}
        className="mx-auto hidden h-12 w-auto dark:block"
      />
    </>
  )
}

async function LoginCard() {
  const t = await getTranslations('login')
  const tc = await getTranslations('common')
  return (
    <NextIntlClientProvider>
      <LocaleSwitcher className="absolute top-4 right-4 z-20" />
      <Card className="relative z-10 w-full max-w-sm shadow-lg">
        <CardHeader className="items-center text-center">
          <LoginLogo />
          <CardTitle className="mt-4 text-xl">{t('title')}</CardTitle>
          <CardDescription>{t('description')}</CardDescription>
        </CardHeader>
        <CardContent>
          <ActionForm
            action={loginAction}
            submitLabel={t('submit')}
            className="space-y-4 [&_button[type=submit]]:w-full"
          >
            <label className="label">
              {tc('email')}
              <input name="email" type="email" autoComplete="username" required className="input" />
            </label>
            <label className="label">
              {t('password')}
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
                className="input"
              />
            </label>
          </ActionForm>
        </CardContent>
      </Card>
    </NextIntlClientProvider>
  )
}

export default function LoginPage() {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background p-6 md:p-10">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-background to-lime/10" />
      <Suspense>
        <LoginCard />
      </Suspense>
    </div>
  )
}
