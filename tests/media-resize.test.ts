import sharp from 'sharp'
import { describe, expect, it, vi } from 'vitest'
import imageLoader from '@/lib/image-loader'

const getObject = vi.hoisted(() => vi.fn())
vi.mock('@/server/integrations/storage', () => ({
  getObject,
  putObject: vi.fn(),
  deleteObject: vi.fn(),
}))
vi.mock('@/server/repositories/media.repository', () => ({
  mediaRepository: {
    findByKey: vi.fn(async () => ({ mimeType: 'image/png', sizeBytes: 1, data: null })),
  },
}))

const { readResizedImage } = await import('@/server/services/media.service')

describe('image loader', () => {
  it('asks /media for the rendered width and leaves other images alone', () => {
    expect(imageLoader({ src: '/media/a.jpg', width: 640 })).toBe('/media/a.jpg?w=640')
    expect(imageLoader({ src: '/logo.png', width: 640 })).toBe('/logo.png')
  })
})

describe('readResizedImage', () => {
  it('shrinks a stored image to WebP and never enlarges it', async () => {
    const png = await sharp({
      create: { width: 2000, height: 1000, channels: 3, background: '#012b26' },
    })
      .png()
      .toBuffer()
    getObject.mockImplementation(async () => ({ body: new Blob([png]).stream() }))
    const small = await readResizedImage('x.png', 640)
    expect(await sharp(small!).metadata()).toMatchObject({ format: 'webp', width: 640 })
    const large = await readResizedImage('x.png', 3840)
    expect((await sharp(large!).metadata()).width).toBe(2000)
  })
})
