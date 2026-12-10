'use client'

import { Loader2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { useActionState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import type { ActionState } from '@/app/admin/action-state'

function ActionErrors({ state }: { state: ActionState }) {
  if (!state.error) return null
  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
    >
      <p>{state.error}</p>
      {state.details && (
        <ul className="mt-1 list-disc pl-5">
          {state.details.map((detail) => (
            <li key={`${detail.field}-${detail.message}`}>
              {detail.field ? `${detail.field}: ` : ''}
              {detail.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function ActionForm({
  action,
  children,
  submitLabel,
  className = 'space-y-4',
  confirm,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>
  children: ReactNode
  submitLabel?: string
  className?: string
  confirm?: string
}) {
  const t = useTranslations('common')
  const [state, formAction, pending] = useActionState(action, {})
  return (
    <form
      action={formAction}
      className={className}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault()
      }}
    >
      {children}
      <ActionErrors state={state} />
      {state.message && (
        <p
          role="status"
          className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400"
        >
          {state.message}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />}
        {pending ? t('processing') : (submitLabel ?? t('save'))}
      </Button>
    </form>
  )
}
