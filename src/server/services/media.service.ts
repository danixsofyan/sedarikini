import 'server-only'
import { fileTypeFromBuffer } from 'file-type'
import { AppError } from '@/lib/errors'
import { imageSize } from '@/lib/image-size'
import { deleteObject, getObject, putObject } from '../integrations/storage'
import { mediaRepository } from '../repositories/media.repository'

const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
])

export async function storeImage(file: File, alt: string | null, actorId: string) {
  if (file.size === 0) throw new AppError('validation', 'Pilih berkas gambar.')
  if (file.size > MAX_BYTES) throw new AppError('validation', 'Ukuran gambar maksimal 5 MB.')
  const data = Buffer.from(await file.arrayBuffer())
  const detected = await fileTypeFromBuffer(data)
  const extension = detected ? ALLOWED.get(detected.mime) : undefined
  if (!detected || !extension)
    throw new AppError('validation', 'Format gambar harus JPG, PNG, atau WebP.')
  const storageKey = `${crypto.randomUUID()}.${extension}`
  await putObject(storageKey, data, detected.mime)
  try {
    return await mediaRepository.create({
      storageKey,
      mimeType: detected.mime,
      sizeBytes: data.length,
      alt,
      createdBy: actorId,
      ...imageSize(data, detected.mime),
    })
  } catch (error) {
    await deleteObject(storageKey)
    throw error
  }
}

export async function readImage(storageKey: string) {
  const media = await mediaRepository.findByKey(storageKey)
  if (!media) return null
  const object = await getObject(storageKey)
  if (object) return { body: object.body, mimeType: media.mimeType, sizeBytes: media.sizeBytes }
  if (!media.data) return null
  return { body: new Uint8Array(media.data), mimeType: media.mimeType, sizeBytes: media.sizeBytes }
}

export async function removeMedia(id: string) {
  const removed = await mediaRepository.remove(id)
  if (removed) await deleteObject(removed.storageKey)
}
