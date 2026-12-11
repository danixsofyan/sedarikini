import { describe, expect, it } from 'vitest'
import { pageItems } from '@/lib/pagination'

describe('pageItems', () => {
  it('shows every page when there are few', () => {
    expect(pageItems(1, 1)).toEqual([1])
    expect(pageItems(2, 4)).toEqual([1, 2, 3, 4])
  })

  it('cuts long runs into gaps around the current page', () => {
    expect(pageItems(1, 43)).toEqual([1, 2, 'gap', 43])
    expect(pageItems(20, 43)).toEqual([1, 'gap', 19, 20, 21, 'gap', 43])
    expect(pageItems(43, 43)).toEqual([1, 'gap', 42, 43])
  })

  it('shows a lone hidden page instead of a gap', () => {
    expect(pageItems(4, 43)).toEqual([1, 2, 3, 4, 5, 'gap', 43])
  })
})
