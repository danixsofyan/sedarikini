'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'

export interface SettingsTab {
  id: string
  label: string
  content: React.ReactNode
}

function TabList({
  tabs,
  active,
  onSelect,
}: {
  tabs: SettingsTab[]
  active: string
  onSelect: (id: string) => void
}) {
  return (
    <div
      role="tablist"
      className="-mx-1 flex gap-1 overflow-x-auto border-b border-border px-1 pb-px"
    >
      {tabs.map((tab) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onSelect(tab.id)}
            className={`-mb-px shrink-0 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
              selected
                ? 'border-primary text-foreground'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {tab.label}
          </button>
        )
      })}
    </div>
  )
}

/**
 * Tabs for a settings page. Every tab stays mounted and is only hidden, so unsaved input survives a
 * switch. The active tab is kept in ?tab= so it can be bookmarked and the back button works.
 */
export function SettingsTabs({ tabs }: { tabs: SettingsTab[] }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const fromUrl = searchParams.get('tab')
  const [active, setActive] = useState(
    tabs.some((tab) => tab.id === fromUrl) ? fromUrl! : (tabs[0]?.id ?? '')
  )

  function select(id: string) {
    setActive(id)
    const params = new URLSearchParams(searchParams.toString())
    params.set('tab', id)
    router.replace(`${pathname}?${params.toString()}`, { scroll: false })
  }

  return (
    <div>
      <TabList tabs={tabs} active={active} onSelect={select} />
      <div className="pt-6">
        {tabs.map((tab) => (
          <div key={tab.id} role="tabpanel" hidden={tab.id !== active} className="space-y-6">
            {tab.content}
          </div>
        ))}
      </div>
    </div>
  )
}
