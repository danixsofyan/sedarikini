import { createHmac, timingSafeEqual } from 'node:crypto'

const hmac = (key: string, value: string) => createHmac('sha256', key).update(value).digest('hex')

export const signPublic = (
  partnerId: string,
  partnerKey: string,
  path: string,
  timestamp: number
) => hmac(partnerKey, `${partnerId}${path}${timestamp}`)

export const signShop = (
  partnerId: string,
  partnerKey: string,
  path: string,
  timestamp: number,
  accessToken: string,
  shopId: string
) => hmac(partnerKey, `${partnerId}${path}${timestamp}${accessToken}${shopId}`)

export function verifyPush(
  partnerKey: string,
  callbackUrl: string,
  rawBody: string,
  authorization: string
) {
  const expected = Buffer.from(hmac(partnerKey, `${callbackUrl}|${rawBody}`))
  const received = Buffer.from(authorization)
  return expected.length === received.length && timingSafeEqual(expected, received)
}
