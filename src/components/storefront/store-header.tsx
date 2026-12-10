import Link from 'next/link'

export function StoreHeader({ storeName, title }: { storeName: string; title: string }) {
  return (
    <header className="flex items-center gap-3 border-b border-neutral-200 bg-[var(--sf-primary)] px-4 py-3 text-white">
      <Link href="/products" className="text-sm font-semibold">
        {storeName}
      </Link>
      <span className="text-sm text-white/70">· {title}</span>
    </header>
  )
}
