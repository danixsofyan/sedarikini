# ADR-0011: Show YouTube Shorts on the homepage behind a click-to-load facade

- **Status:** accepted
- **Date:** 2026-12-10

## Context

The owner wants the short videos made for Instagram, TikTok and YouTube to appear on the website. The renders are 28–57 MB each. Hosting them on the site would need compression, object storage and bandwidth. The owner chose to embed them from the @sedarikini YouTube channel. The standard requires third-party scripts to load only after interaction and keeps a Lighthouse budget in CI.

## Decision

- The homepage shows a "Video singkat" row. The list of video IDs and titles lives in `src/components/home/home-content.ts`.
- Each card shows the YouTube thumbnail (`i.ytimg.com/vi/<id>/oardefault.jpg`). The YouTube player (`www.youtube-nocookie.com/embed/<id>`) loads only after the visitor clicks the card.
- Thumbnails use `next/image` with `unoptimized`. YouTube already serves them sized and compressed, so the optimizer adds a server round trip without saving bytes.
- The CSP allows `img-src https://i.ytimg.com` and `frame-src https://www.youtube-nocookie.com`, nothing else from YouTube.
- Videos that show children's faces are never listed.
- `src/app/opengraph-image.tsx` renders the logo with a plain `<img>`, not `next/image`. The image is drawn by Satori (`next/og`), which only understands plain HTML elements.

## Consequences

- No YouTube script runs until a visitor asks for a video, so the page weight and the Lighthouse budget stay the same.
- Plays count as YouTube views on the channel.
- A new video appears on the site only after it is uploaded to YouTube and its ID is added to the list.
