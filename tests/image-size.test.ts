import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { imageSize } from '@/lib/image-size'

const image = (format: 'png' | 'jpeg' | 'webp', lossless = false) =>
  sharp({ create: { width: 321, height: 123, channels: 3, background: '#bde513' } })
    .toFormat(format, format === 'webp' ? { lossless } : {})
    .toBuffer()

describe('imageSize', () => {
  it.each([
    ['png', 'image/png', false],
    ['jpeg', 'image/jpeg', false],
    ['webp', 'image/webp', false],
    ['webp', 'image/webp', true],
  ] as const)('reads %s headers (lossless %s)', async (format, mime, lossless) => {
    expect(imageSize(await image(format, lossless), mime)).toEqual({ width: 321, height: 123 })
  })

  it('returns null for a truncated header', () => {
    expect(imageSize(Buffer.from([0xff, 0xd8, 0xff]), 'image/jpeg')).toBeNull()
  })
})
