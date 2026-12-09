'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

type ChatMessage = {
  id: string
  sender: 'customer' | 'bot' | 'agent' | 'system'
  body: string
  createdAt: string
}

const POLL_MS = 8000

function merge(current: ChatMessage[], incoming: ChatMessage[]) {
  const seen = new Set(current.map((message) => message.id))
  return [...current, ...incoming.filter((message) => !seen.has(message.id))]
}

export function ChatWidget({ storeName }: { storeName: string }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const lastAt = messages.at(-1)?.createdAt

  const poll = useCallback(async (since?: string) => {
    const response = await fetch(`/api/chat${since ? `?since=${encodeURIComponent(since)}` : ''}`)
    if (!response.ok) return
    const json = (await response.json()) as { data: { messages: ChatMessage[] } }
    setMessages((current) => merge(current, json.data.messages))
  }, [])

  useEffect(() => {
    if (!open) return
    const timer = setInterval(() => void poll(lastAt), POLL_MS)
    return () => clearInterval(timer)
  }, [open, lastAt, poll])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight })
  }, [messages, open])

  async function toggle() {
    const next = !open
    setOpen(next)
    if (next && messages.length === 0) await poll()
  }

  async function send(event: React.FormEvent) {
    event.preventDefault()
    const body = draft.trim()
    if (!body || sending) return
    setSending(true)
    setError(null)
    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ body }),
      })
      const json = (await response.json()) as {
        data?: { messages: ChatMessage[] }
        error?: { message: string }
      }
      if (!response.ok || !json.data)
        throw new Error(json.error?.message ?? 'Pesan gagal terkirim.')
      setDraft('')
      setMessages((current) => merge(current, json.data!.messages))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Pesan gagal terkirim.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="fixed right-4 bottom-4 z-50 flex flex-col items-end gap-3">
      {open && (
        <section
          aria-label="Chat"
          className="flex h-[28rem] w-[min(22rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/10"
        >
          <header className="bg-brand px-4 py-3 text-white">
            <p className="font-semibold">Tanya {storeName}</p>
            <p className="text-xs text-white/70">
              Asisten menjawab seputar produk. Admin membalas di jam kerja.
            </p>
          </header>
          <div
            ref={listRef}
            className="flex-1 space-y-2 overflow-y-auto p-3 text-sm"
            aria-live="polite"
          >
            {messages.length === 0 && (
              <p className="text-ink/70">
                Halo! Mau tanya ukuran, bahan, cara cuci, atau harga? Tulis saja di sini.
              </p>
            )}
            {messages.map((message) => (
              <p
                key={message.id}
                className={`max-w-[85%] rounded-2xl px-3 py-2 whitespace-pre-wrap ${
                  message.sender === 'customer' ? 'ml-auto bg-lime text-brand' : 'bg-cream'
                }`}
              >
                {message.sender === 'agent' && (
                  <span className="block text-xs font-semibold">Admin</span>
                )}
                {message.body}
              </p>
            ))}
            {sending && <p className="text-ink/70">Sedang mengetik…</p>}
          </div>
          {error && <p className="px-3 text-xs text-red-700">{error}</p>}
          <form onSubmit={send} className="flex gap-2 border-t border-black/10 p-3">
            <label className="sr-only" htmlFor="chat-input">
              Pesan
            </label>
            <input
              id="chat-input"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={1000}
              placeholder="Tulis pesan…"
              className="flex-1 rounded-full border border-black/15 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="rounded-full bg-brand px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              Kirim
            </button>
          </form>
        </section>
      )}
      <button
        type="button"
        onClick={toggle}
        aria-expanded={open}
        className="rounded-full bg-lime px-5 py-3 font-semibold text-brand shadow-lg ring-2 ring-brand"
      >
        {open ? 'Tutup chat' : 'Tanya kami'}
      </button>
    </div>
  )
}
