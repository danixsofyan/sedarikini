'use client'

import { Eye, EyeOff } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useState } from 'react'
import { Input } from '@/components/ui/input'

export function PasswordInput(props: Omit<React.ComponentProps<'input'>, 'type'>) {
  const t = useTranslations('login')
  const [visible, setVisible] = useState(false)
  return (
    <div className="relative">
      <Input {...props} type={visible ? 'text' : 'password'} className="pr-10" />
      <button
        type="button"
        onClick={() => setVisible(!visible)}
        aria-pressed={visible}
        className="absolute top-0 right-0 h-full px-3 py-2 text-muted-foreground hover:text-foreground"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        <span className="sr-only">{visible ? t('hidePassword') : t('showPassword')}</span>
      </button>
    </div>
  )
}

export function AuthField({
  id,
  label,
  aside,
  children,
}: {
  id: string
  label: string
  aside?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center">
        <label htmlFor={id} className="text-sm leading-none font-medium">
          {label}
        </label>
        {aside}
      </div>
      {children}
    </div>
  )
}
