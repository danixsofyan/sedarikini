import { describe, expect, it } from 'vitest'
import { settingsSchema, DEFAULT_SETTINGS } from '@/core/validators/settings'
import { adminThemeCss } from '@/lib/admin-theme'

describe('adminThemeCss', () => {
  it('uses the primary colour in light mode and the accent in dark mode', () => {
    const css = adminThemeCss({ adminPrimary: '#012b26', adminAccent: '#bde513' })
    expect(css).toContain(':root{--primary:#012b26;')
    expect(css).toContain('.dark{')
    expect(css).toMatch(/\.dark\{[^}]*--primary:#bde513;--primary-foreground:#012b26/)
  })

  it('rejects colours that are not #rrggbb, so nothing else reaches the style element', () => {
    const parse = (adminPrimary: string) =>
      settingsSchema.safeParse({ ...DEFAULT_SETTINGS, adminPrimary }).success
    expect(parse('#0A2B26')).toBe(true)
    expect(parse('red')).toBe(false)
    expect(parse('#012b26;}body{display:none')).toBe(false)
  })
})
