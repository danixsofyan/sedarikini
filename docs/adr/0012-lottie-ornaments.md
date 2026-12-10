# ADR-0012: Decorate the homepage with self-hosted Lottie animations

- **Status:** accepted
- **Date:** 2026-12-10

## Context

The owner asked for animated ornaments on the homepage, and found the plain SVG ornaments too simple. Lottie animations look richer, but the player is a new dependency, the animation files are UI assets, and the standard requires heavy media to load lazily after the largest contentful paint and to respect `prefers-reduced-motion`. The CSP allows scripts and fetches only from the site itself.

## Decision

- Add `lottie-web` and import only its light SVG player (`lottie-web/build/player/lottie_light`) through a dynamic import, so it is a separate chunk that never blocks the first paint.
- `LottieOrnament` (`src/components/site/lottie-ornament.tsx`) waits until its box is visible and the browser is idle, then loads the player and the animation JSON from `public/lottie/`. The box has a fixed size, so nothing shifts when the animation appears.
- With `prefers-reduced-motion: reduce`, the animation shows its last frame and does not play.
- The animation files are small vector-only JSON files from LottieFiles' free animations (Lottie Simple License), minified and kept in the repository. They are UI assets like icons, not uploaded media, so ADR 0009 does not apply to them.
- Ornaments are decorative: `aria-hidden`, no pointer events.

## Consequences

- About 50 KB (gzip) of player code and 90 KB of JSON load after the page is interactive, only when an ornament scrolls into view.
- The CSP stays unchanged.
- A new animation needs a vector-only file (no embedded images), a name in `LottieName`, and a check on mobile.
