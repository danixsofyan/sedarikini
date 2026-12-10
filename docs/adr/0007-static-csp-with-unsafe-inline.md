# ADR-0007: Static Content-Security-Policy with `'unsafe-inline'` scripts

- **Status:** accepted
- **Date:** 2026-12-09

## Context

The standard requires a `Content-Security-Policy`. A nonce-based policy needs a fresh nonce per request, which forces every page to render dynamically. Public pages must stay static (standard §7), and Next.js emits inline scripts for hydration and streaming.

## Decision

Send one static policy from `next.config.ts` for every route. The policy as shipped on 2026-12-10:

| Directive         | Sources                                                                                                                       | Why                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `default-src`     | `'self'`                                                                                                                      |                                                                                        |
| `script-src`      | `'self' 'unsafe-inline' https://connect.facebook.net https://analytics.tiktok.com`                                            | Next.js inline scripts; Meta and TikTok pixels                                         |
| `style-src`       | `'self' 'unsafe-inline'`                                                                                                      |                                                                                        |
| `img-src`         | `'self' data: blob: https://www.facebook.com https://analytics.tiktok.com https://i.ytimg.com`                                | Pixel beacons; YouTube thumbnails ([ADR 0011](0011-youtube-shorts-on-the-homepage.md)) |
| `frame-src`       | `https://www.youtube-nocookie.com`                                                                                            | Click-to-load YouTube player ([ADR 0011](0011-youtube-shorts-on-the-homepage.md))      |
| `font-src`        | `'self'`                                                                                                                      |                                                                                        |
| `connect-src`     | `'self' https://www.facebook.com https://connect.facebook.net https://analytics.tiktok.com https://analytics-ipv6.tiktokw.us` | Meta and TikTok pixel requests                                                         |
| `object-src`      | `'none'`                                                                                                                      |                                                                                        |
| `base-uri`        | `'self'`                                                                                                                      |                                                                                        |
| `form-action`     | `'self' https://partner.shopeemobile.com https://partner.test-stable.shopeemobile.com`                                        | The admin "connect Shopee" action redirects to Shopee's OAuth page                     |
| `frame-ancestors` | `'none'`                                                                                                                      |                                                                                        |

Development adds `'unsafe-eval'` and `https://va.vercel-scripts.com` to `script-src`. Midtrans is reached by a full-page redirect, so it needs no entry.

## Consequences

- Scripts from unlisted hosts, plugins, framing, and form posts to origins other than Shopee's OAuth hosts are blocked.
- Inline script injection is not blocked; sanitizing user HTML on write and escaping JSON-LD remain the defense against XSS.
- Adding a third-party script means adding its host here; Lighthouse best-practices (console errors) catches a missing entry in CI.
