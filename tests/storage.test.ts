import { describe, expect, it } from 'vitest'
import { objectKey } from '@/server/integrations/storage'

describe('objectKey', () => {
  it('puts every media object under the configured prefix', () => {
    expect(objectKey('sedarikini/', 'abc.png')).toBe('sedarikini/media/abc.png')
    expect(objectKey('', 'abc.png')).toBe('media/abc.png')
  })
})
