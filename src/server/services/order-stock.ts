import 'server-only'
import { after } from 'next/server'
import { inventoryRepository, type Executor } from '../repositories/inventory.repository'
import { invalidateProducts } from './catalog.service'
import { pushStockToChannels } from './channel-sync.service'

export const releaseStock = (tx: Executor, code: string) =>
  inventoryRepository.releaseReference(tx, code, 'web')

export function afterStockChange(variantIds: string[]) {
  if (variantIds.length === 0) return
  invalidateProducts()
  after(() => pushStockToChannels(variantIds))
}
