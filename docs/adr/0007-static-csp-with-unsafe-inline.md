# ADR-0007: Static Content-Security-Policy with `'unsafe-inline'` scripts

- **Status:** accepted
- **Date:** 2026-12-09

## Context

The standard requires a `Content-Security-Policy`. A nonce-based policy needs a fresh nonce per request, which forces every page to render dynamically. Public pages must stay static (standard §7), and Next.js emits inline scripts for hydration and streaming.

## Decision

Send one static policy from `next.config.ts` for every route: `default-src 'self'`, `script-src 'self' 'unsafe-inline'` plus the Meta and TikTok pixel hosts, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, and `frame-ancestors 'none'`. Development adds `'unsafe-eval'` and the Vercel Analytics debug host. Midtrans is reached by a full-page redirect, so it needs no entry.

## Consequences

- Scripts from unlisted hosts, plugins, framing, and form posts to other origins are blocked.
- Inline script injection is not blocked; sanitizing user HTML on write and escaping JSON-LD remain the defense against XSS.
- Adding a third-party script means adding its host here; Lighthouse best-practices (console errors) catches a missing entry in CI.
