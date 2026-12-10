import Link from 'next/link'
import type { ReactNode } from 'react'

export function FilterLink({
  href,
  active,
  children,
}: {
  href: string
  active: boolean
  children: ReactNode
}) {
  return (
    <Link
      href={href}
      className={`rounded-full border px-3 py-1 ${active ? 'bg-primary text-primary-foreground' : 'bg-background'}`}
    >
      {children}
    </Link>
  )
}
