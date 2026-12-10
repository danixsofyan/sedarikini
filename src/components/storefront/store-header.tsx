import Link from 'next/link'
import type { MouseEvent } from 'react'

export function StoreHeader({
  storeName,
  title,
  onLeave,
}: {
  storeName: string
  title: string
  onLeave?: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  return (
    <header className="flex items-center gap-3 border-b border-neutral-200 bg-[var(--sf-primary)] px-4 py-3 text-white">
      <Link
        href="/products"
        className="text-sm font-semibold"
        {...(onLeave && { onClick: onLeave })}
      >
        {storeName}
      </Link>
      <span className="text-sm text-white/70">· {title}</span>
    </header>
  )
}
