import { NextIntlClientProvider } from 'next-intl'
import { Suspense } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { AuthToolbar } from '../admin-header'

export const DOT_PATTERN =
  'bg-[radial-gradient(currentColor_1px,transparent_1px)] [background-size:22px_22px]'

function AuthBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-cream via-white to-lime/20 dark:from-brand dark:via-[#04221e] dark:to-black" />
      <div
        className={cn('absolute inset-0 text-brand opacity-[0.07] dark:text-lime', DOT_PATTERN)}
      />
      <div className="absolute -top-32 -left-32 size-96 rounded-full bg-lime/30 blur-3xl dark:bg-lime/10" />
      <div className="absolute -right-32 -bottom-32 size-96 rounded-full bg-brand/15 blur-3xl dark:bg-brand-soft/60" />
    </div>
  )
}

export function AuthShell({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="relative flex min-h-svh flex-col items-center justify-center overflow-hidden bg-background p-6 md:p-10">
      <AuthBackdrop />
      <Suspense>
        <NextIntlClientProvider>
          <AuthToolbar className="fixed top-4 right-4 z-20" />
          <div className={cn('relative z-10 w-full max-w-sm', wide && 'md:max-w-3xl')}>
            {children}
          </div>
        </NextIntlClientProvider>
      </Suspense>
    </div>
  )
}

export function AuthCard({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <Card className="overflow-hidden border-border bg-card/95 shadow-2xl backdrop-blur-md dark:bg-background/50">
      <CardContent className="p-6">
        <h1 className="text-xl font-bold">{title}</h1>
        {description && <p className="mt-1 mb-5 text-sm text-muted-foreground">{description}</p>}
        {children}
      </CardContent>
    </Card>
  )
}
