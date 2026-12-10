import { describe, expect, it, vi } from 'vitest'

const putObject = vi.hoisted(() => vi.fn())
vi.mock('@/server/integrations/storage', () => ({
  putObject,
  deleteObject: vi.fn(),
  getObject: vi.fn(),
}))
vi.mock('@/server/repositories/media.repository', () => ({
  mediaRepository: { create: vi.fn(async (row: object) => row) },
}))

const { storeImage } = await import('@/server/services/media.service')

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
  'base64'
)

describe('storeImage', () => {
  it('detects the type from magic bytes, not the name or client MIME type', async () => {
    const file = new File([PNG], 'photo.jpg', { type: 'image/jpeg' })
    const stored = await storeImage(file, null, 'user-1')
    expect(stored).toMatchObject({ mimeType: 'image/png' })
    expect(stored.storageKey).toMatch(/^[0-9a-f-]{36}\.png$/)
    expect(putObject).toHaveBeenCalledWith(stored.storageKey, expect.any(Buffer), 'image/png')
  })

  it('rejects a non-image that claims to be a PNG', async () => {
    const file = new File(['<svg onload="alert(1)"/>'], 'x.png', { type: 'image/png' })
    await expect(storeImage(file, null, 'user-1')).rejects.toMatchObject({ status: 400 })
  })
})
