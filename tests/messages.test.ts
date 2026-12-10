import { describe, expect, it } from 'vitest'
import { ORDER_STATUS_LABELS } from '../src/core/order-status'
import en from '../messages/en.json'
import id from '../messages/id.json'

function keys(node: object, prefix = ''): string[] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'object' && value !== null
      ? keys(value as object, `${prefix}${key}.`)
      : [`${prefix}${key}`]
  )
}

describe('admin messages', () => {
  it('has the same keys in every locale', () => {
    expect(keys(en).sort()).toEqual(keys(id).sort())
  })

  it('uses the shared order status labels', () => {
    expect(id.orderStatus).toEqual(ORDER_STATUS_LABELS)
  })
})
