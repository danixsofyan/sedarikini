import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

const NAMES = ['ENDPOINT', 'REGION', 'BUCKET', 'ACCESS_KEY_ID', 'SECRET_ACCESS_KEY']
const missing = NAMES.map((name) => `STORAGE_${name}`).filter((name) => !process.env[name])
if (missing.length) {
  process.stderr.write(`Missing environment variables: ${missing.join(', ')}\n`)
  process.exit(1)
}

const bucket = process.env.STORAGE_BUCKET
const prefix = process.env.STORAGE_PREFIX?.trim() ?? ''
const client = new S3Client({
  endpoint: process.env.STORAGE_ENDPOINT,
  region: process.env.STORAGE_REGION,
  forcePathStyle: true,
  credentials: {
    accessKeyId: process.env.STORAGE_ACCESS_KEY_ID,
    secretAccessKey: process.env.STORAGE_SECRET_ACCESS_KEY,
  },
})

export const objectKey = (storageKey) => `${prefix}media/${storageKey}`

export const putObject = (storageKey, body, contentType) =>
  client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey(storageKey),
      Body: body,
      ContentType: contentType,
    })
  )

export async function objectSize(storageKey) {
  try {
    const head = await client.send(
      new HeadObjectCommand({ Bucket: bucket, Key: objectKey(storageKey) })
    )
    return head.ContentLength ?? null
  } catch (error) {
    if (error?.$metadata?.httpStatusCode === 404) return null
    throw error
  }
}

export async function putVerified(storageKey, body, contentType) {
  await putObject(storageKey, body, contentType)
  const size = await objectSize(storageKey)
  if (size !== body.length)
    throw new Error(`Size mismatch for ${storageKey}: stored ${size}, expected ${body.length}`)
}
