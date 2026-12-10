import { execFileSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { putVerified } from './storage.mjs'

const [postsDir, photosRoot] = process.argv.slice(2)
if (!postsDir || !photosRoot) {
  process.stderr.write(
    'Usage: STORAGE_...=... node scripts/upload-covers.mjs <posts-dir> <photos-root>\n'
  )
  process.exit(1)
}

const MAX_WIDTH = 1600
const work = mkdtempSync(join(tmpdir(), 'covers-'))

// sharp's bundled libvips cannot decode HEIC, so sips turns it into a JPEG first;
// the JPEG keeps the EXIF orientation for sharp to apply.
function readable(source) {
  if (!/\.heic$/i.test(source)) return source
  const jpeg = join(work, 'cover.jpg')
  execFileSync('sips', ['-s', 'format', 'jpeg', source, '--out', jpeg], { stdio: 'ignore' })
  return jpeg
}

// rotate() with no angle applies the EXIF orientation, so phone photos stay upright
// after the metadata is stripped.
async function toWebp(source) {
  const { data, info } = await sharp(readable(source))
    .rotate()
    .resize({ width: MAX_WIDTH, height: MAX_WIDTH, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 78 })
    .toBuffer({ resolveWithObject: true })
  return { data, width: info.width, height: info.height }
}

async function uploadCover(file) {
  const path = join(postsDir, file)
  const text = readFileSync(path, 'utf8')
  const source = text.match(/^cover_source: '(.+)'$/m)?.[1]
  if (!source || /^cover: /m.test(text)) return false
  const { data, width, height } = await toWebp(join(photosRoot, source))
  const key = `${randomUUID()}.webp`
  await putVerified(key, data, 'image/webp')
  const fields = `cover: '${key}'\ncover_width: '${width}'\ncover_height: '${height}'\ncover_size: '${data.length}'\n`
  writeFileSync(
    path,
    text.replace(/^cover_source: .+\n/m, (line) => line + fields)
  )
  process.stdout.write(`${file}: ${key} ${width}x${height} ${data.length} bytes\n`)
  return true
}

try {
  let uploaded = 0
  for (const file of readdirSync(postsDir)
    .filter((name) => name.endsWith('.md'))
    .sort())
    if (await uploadCover(file)) uploaded++
  process.stdout.write(`Uploaded ${uploaded} covers\n`)
} finally {
  rmSync(work, { recursive: true, force: true })
}
