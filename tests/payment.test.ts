import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  status: vi.fn(),
  lockByCode: vi.fn(),
  update: vi.fn(),
  upsertPayment: vi.fn(),
  releaseStock: vi.fn(),
}))

vi.mock('next/server', () => ({ after: vi.fn() }))
vi.mock('@/lib/db', () => ({
  db: { transaction: (run: (tx: object) => unknown) => run({}) },
}))
vi.mock('@/server/integrations/midtrans', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/server/integrations/midtrans')>()),
  verifyNotificationSignature: () => true,
  getTransactionStatus: mocks.status,
}))
vi.mock('@/server/repositories/order.repository', () => ({
  orderRepository: {
    lockByCode: mocks.lockByCode,
    update: mocks.update,
    upsertPayment: mocks.upsertPayment,
  },
}))
vi.mock('@/server/services/order-stock', () => ({
  afterStockChange: vi.fn(),
  releaseStock: mocks.releaseStock,
}))
vi.mock('@/server/services/tracking.service', () => ({ trackPurchase: vi.fn() }))

const { handleMidtransNotification } = await import('@/server/services/payment.service')

const ORDER = { id: 'order-1', code: 'SDK-ABCDEFGHJK', total: 55_000, status: 'pending_payment' }

function notify(transactionStatus: string, grossAmount = '55000.00') {
  mocks.status.mockResolvedValue({
    order_id: ORDER.code,
    transaction_status: transactionStatus,
    gross_amount: grossAmount,
    status_code: '200',
  })
  return handleMidtransNotification({ order_id: ORDER.code })
}

describe('handleMidtransNotification', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.lockByCode.mockResolvedValue({ ...ORDER })
    mocks.releaseStock.mockResolvedValue(['variant-1'])
  })

  it('stores an unknown Midtrans status as failure', async () => {
    await notify('authorize')
    expect(mocks.upsertPayment.mock.calls[0]![1]).toMatchObject({ status: 'failure' })
  })

  it('stores a known Midtrans status as is', async () => {
    await notify('settlement')
    expect(mocks.upsertPayment.mock.calls[0]![1]).toMatchObject({ status: 'settlement' })
    expect(mocks.update.mock.calls[0]![2]).toMatchObject({ status: 'paid' })
  })

  it('expires the order and releases stock when the payment expires', async () => {
    expect(await notify('expire')).toBe('expired')
    expect(mocks.update.mock.calls[0]![2]).toMatchObject({ status: 'expired' })
    expect(mocks.releaseStock).toHaveBeenCalledWith({}, ORDER.code)
  })

  it('cancels the order and releases stock when the payment fails', async () => {
    expect(await notify('cancel')).toBe('failed')
    expect(mocks.update.mock.calls[0]![2]).toMatchObject({ status: 'cancelled' })
    expect(mocks.releaseStock).toHaveBeenCalledWith({}, ORDER.code)
  })

  it('rejects a gross amount that does not match the order total', async () => {
    await expect(notify('settlement', '1000.00')).rejects.toMatchObject({ status: 409 })
    expect(mocks.upsertPayment).not.toHaveBeenCalled()
    expect(mocks.update).not.toHaveBeenCalled()
  })
})
