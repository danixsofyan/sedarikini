import 'server-only'
import {
  DeleteObjectCommand,
  GetObjectCommand,
  NoSuchKey,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3'
import { env } from '@/lib/env'

export const objectKey = (prefix: string, storageKey: string) => `${prefix}media/${storageKey}`

let client: S3Client | undefined
const s3 = () =>
  (client ??= new S3Client({
    endpoint: env.STORAGE_ENDPOINT,
    region: env.STORAGE_REGION,
    forcePathStyle: true,
    credentials: {
      accessKeyId: env.STORAGE_ACCESS_KEY_ID,
      secretAccessKey: env.STORAGE_SECRET_ACCESS_KEY,
    },
  }))

const keyOf = (storageKey: string) => objectKey(env.STORAGE_PREFIX, storageKey)

export async function putObject(storageKey: string, body: Uint8Array, contentType: string) {
  await s3().send(
    new PutObjectCommand({
      Bucket: env.STORAGE_BUCKET,
      Key: keyOf(storageKey),
      Body: body,
      ContentType: contentType,
    })
  )
}

export async function getObject(storageKey: string) {
  try {
    const object = await s3().send(
      new GetObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: keyOf(storageKey) })
    )
    if (!object.Body) return null
    return {
      body: object.Body.transformToWebStream(),
      contentType: object.ContentType,
      contentLength: object.ContentLength,
    }
  } catch (error) {
    if (error instanceof NoSuchKey) return null
    throw error
  }
}

export async function deleteObject(storageKey: string) {
  await s3().send(new DeleteObjectCommand({ Bucket: env.STORAGE_BUCKET, Key: keyOf(storageKey) }))
}
