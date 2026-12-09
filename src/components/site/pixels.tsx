'use client'

import { useEffect } from 'react'

type PixelParams = Record<string, unknown>
type Fbq = ((...args: unknown[]) => void) & {
  queue?: unknown[]
  callMethod?: (...args: unknown[]) => void
}
type Ttq = {
  track: (event: string, params?: PixelParams, options?: { event_id?: string }) => void
  page: () => void
}

declare global {
  interface Window {
    fbq?: Fbq
    _fbq?: Fbq
    ttq?: Ttq
    TiktokAnalyticsObject?: string
  }
}

const TIKTOK_EVENTS: Record<string, string> = {
  ViewContent: 'ViewContent',
  AddToCart: 'AddToCart',
  InitiateCheckout: 'InitiateCheckout',
  Purchase: 'CompletePayment',
}

export function trackEvent(
  event: keyof typeof TIKTOK_EVENTS,
  params: PixelParams,
  eventId?: string
) {
  window.fbq?.('track', event, params, eventId ? { eventID: eventId } : undefined)
  window.ttq?.track(TIKTOK_EVENTS[event]!, params, eventId ? { event_id: eventId } : undefined)
}

function loadScript(src: string) {
  const script = document.createElement('script')
  script.async = true
  script.src = src
  document.head.appendChild(script)
}

function loadMeta(pixelId: string) {
  if (window.fbq) return
  const fbq: Fbq = (...args: unknown[]) => {
    if (fbq.callMethod) fbq.callMethod(...args)
    else fbq.queue!.push(args)
  }
  fbq.queue = []
  Object.assign(fbq, { push: fbq, loaded: true, version: '2.0' })
  window.fbq = fbq
  window._fbq = fbq
  loadScript('https://connect.facebook.net/en_US/fbevents.js')
  fbq('init', pixelId)
  fbq('track', 'PageView')
}

const TIKTOK_METHODS = [
  'page',
  'track',
  'identify',
  'instances',
  'debug',
  'on',
  'off',
  'once',
  'ready',
  'alias',
  'group',
  'enableCookie',
  'disableCookie',
  'holdConsent',
  'revokeConsent',
  'grantConsent',
]

type TtqQueue = unknown[][] & Record<string, unknown>

function loadTiktok(pixelId: string) {
  if (window.ttq) return
  const ttq = [] as unknown as TtqQueue
  const defer = (target: TtqQueue, method: string) => {
    target[method] = (...args: unknown[]) => target.push([method, ...args])
  }
  for (const method of TIKTOK_METHODS) defer(ttq, method)
  const source = 'https://analytics.tiktok.com/i18n/pixel/events.js'
  const instances: Record<string, TtqQueue> = {}
  instances[pixelId] = Object.assign([] as unknown as TtqQueue, { _u: source })
  Object.assign(ttq, {
    methods: TIKTOK_METHODS,
    _i: instances,
    _t: { [pixelId]: Date.now() },
    _o: { [pixelId]: {} },
    instance: (id: string) => {
      const instance = instances[id] ?? ([] as unknown as TtqQueue)
      for (const method of TIKTOK_METHODS) defer(instance, method)
      return instance
    },
  })
  window.TiktokAnalyticsObject = 'ttq'
  window.ttq = ttq as unknown as Ttq
  loadScript(`${source}?sdkid=${encodeURIComponent(pixelId)}&lib=ttq`)
  window.ttq.page()
}

export function Pixels({
  metaPixelId,
  tiktokPixelId,
}: {
  metaPixelId: string | null
  tiktokPixelId: string | null
}) {
  useEffect(() => {
    if (!metaPixelId && !tiktokPixelId) return
    const start = () => {
      if (metaPixelId) loadMeta(metaPixelId)
      if (tiktokPixelId) loadTiktok(tiktokPixelId)
    }
    if ('requestIdleCallback' in window) {
      const handle = window.requestIdleCallback(start, { timeout: 3000 })
      return () => window.cancelIdleCallback(handle)
    }
    const timer = setTimeout(start, 1500)
    return () => clearTimeout(timer)
  }, [metaPixelId, tiktokPixelId])
  return null
}
