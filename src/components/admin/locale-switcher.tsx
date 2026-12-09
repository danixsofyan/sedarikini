'use client'

import { useLocale } from 'next-intl'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { cn } from '@/lib/utils'

const LOCALES = [
  { code: 'id', label: 'ID' },
  { code: 'en', label: 'EN' },
] as const

function persistLocale(code: string) {
  document.cookie = `sdk_locale=${code}; path=/admin; max-age=31536000; samesite=lax`
}

export function LocaleSwitcher({ className = '' }: { className?: string }) {
  const active = useLocale()
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function choose(code: string) {
    if (code === active) return
    persistLocale(code)
    startTransition(() => router.refresh())
  }

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-lg border border-border bg-background/80 p-0.5 text-xs font-semibold',
        className
      )}
      role="group"
      aria-label="Language"
    >
      {LOCALES.map((locale) => (
        <button
          key={locale.code}
          type="button"
          onClick={() => choose(locale.code)}
          disabled={isPending}
          aria-pressed={active === locale.code}
          className={cn(
            'rounded-md px-2 py-1 transition-colors',
            active === locale.code
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:text-foreground'
          )}
        >
          {locale.label}
        </button>
      ))}
    </div>
  )
}
