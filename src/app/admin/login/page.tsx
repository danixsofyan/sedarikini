import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import Image from 'next/image'
import Link from 'next/link'
import { ActionForm } from '@/components/admin/action-form'
import { AuthShell, DOT_PATTERN } from '@/components/admin/auth/auth-shell'
import { AuthField, PasswordInput } from '@/components/admin/auth/password-input'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { loginAction } from '../auth-actions'

export const metadata: Metadata = { title: 'Masuk admin', robots: { index: false } }

function LoginHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="mb-2 flex flex-col items-center gap-4 text-center">
      <Image
        src="/logo-green.png"
        alt="Sedarikini"
        width={600}
        height={213}
        priority
        className="h-9 w-auto object-contain dark:hidden"
      />
      <Image
        src="/logo.png"
        alt="Sedarikini"
        width={600}
        height={213}
        priority
        className="hidden h-9 w-auto object-contain dark:block"
      />
      <div className="space-y-1">
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </div>
  )
}

function BrandPanel({ tagline }: { tagline: string }) {
  return (
    <div className="relative hidden flex-col items-center justify-center overflow-hidden bg-brand p-10 md:flex">
      <div aria-hidden className={cn('absolute inset-0 text-lime opacity-15', DOT_PATTERN)} />
      <div
        aria-hidden
        className="absolute -right-24 -bottom-24 size-72 rounded-full bg-lime/20 blur-3xl"
      />
      <Image src="/logo.png" alt="" width={600} height={213} className="relative h-14 w-auto" />
      <p className="relative mt-6 max-w-xs text-center text-sm text-white/80">{tagline}</p>
    </div>
  )
}

async function LoginForm() {
  const [t, tc] = await Promise.all([getTranslations('login'), getTranslations('common')])
  return (
    <ActionForm
      action={loginAction}
      submitLabel={t('submit')}
      className="mt-6 flex flex-col gap-6 [&_button[type=submit]]:w-full"
    >
      <AuthField id="email" label={tc('email')}>
        <Input id="email" name="email" type="email" autoComplete="username" required />
      </AuthField>
      <AuthField
        id="password"
        label={t('password')}
        aside={
          <Link
            href="/admin/forgot-password"
            className="ml-auto text-sm underline-offset-2 hover:underline"
          >
            {t('forgot')}
          </Link>
        }
      >
        <PasswordInput id="password" name="password" autoComplete="current-password" required />
      </AuthField>
    </ActionForm>
  )
}

async function LoginCard({
  searchParams,
}: {
  searchParams: PageProps<'/admin/login'>['searchParams']
}) {
  const [t, { reset }] = await Promise.all([getTranslations('login'), searchParams])
  return (
    <Card className="overflow-hidden border-border bg-card/95 p-0 shadow-2xl backdrop-blur-md dark:bg-background/50">
      <CardContent className="grid p-0 md:grid-cols-2">
        <div className="p-6 md:p-8">
          <LoginHeading title={t('title')} description={t('description')} />
          {reset === 'done' && (
            <p
              role="status"
              className="mt-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
            >
              {t('resetDone')}
            </p>
          )}
          <LoginForm />
        </div>
        <BrandPanel tagline={t('panelTagline')} />
      </CardContent>
    </Card>
  )
}

export default function LoginPage({ searchParams }: PageProps<'/admin/login'>) {
  return (
    <AuthShell wide>
      <LoginCard searchParams={searchParams} />
    </AuthShell>
  )
}
