import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { cacheLife, cacheTag } from 'next/cache'
import { ImageResponse } from 'next/og'
import { readImage } from '@/server/services/media.service'
import { getPublicHome, getPublicSettings, SETTINGS_TAG } from '@/server/services/settings.service'

export const alt = 'Sedarikini — kapas wajah dan pembalut kain pakai ulang'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const logo = `data:image/png;base64,${await readFile(join(process.cwd(), 'public/logo.png'), 'base64')}`

/** The home hero photo set for the site, as a data URL the OG renderer can embed. */
async function sharePhoto(): Promise<string | null> {
  'use cache'
  cacheLife('hours')
  cacheTag(SETTINGS_TAG)
  const { hero, share } = await getPublicHome()
  const photo = share ?? hero
  const image = photo ? await readImage(photo.key) : null
  // Satori draws PNG and JPEG only.
  if (!image || !/^image\/(png|jpeg)$/.test(image.mimeType)) return null
  const bytes = Buffer.from(await new Response(image.body).arrayBuffer())
  return `data:${image.mimeType};base64,${bytes.toString('base64')}`
}

function Photo({ src }: { src: string }) {
  return (
    <div style={{ display: 'flex', position: 'relative', width: 420, height: 420 }}>
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 48,
          background: '#bde513',
          transform: 'rotate(4deg)',
        }}
      />
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          borderRadius: 48,
          background: '#f7f5ef',
          padding: 28,
        }}
      >
        <img src={src} width={364} height={364} alt="" style={{ objectFit: 'contain' }} />
      </div>
    </div>
  )
}

export default async function OpengraphImage() {
  const [photo, settings] = await Promise.all([sharePhoto(), getPublicSettings()])
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        gap: 56,
        padding: 72,
        background: 'linear-gradient(135deg, #012b26 0%, #0f3d22 100%)',
        color: 'white',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', flex: 1, gap: 28 }}>
        <img src={logo} width={200} height={71} alt="" />
        <span style={{ fontSize: 26, color: '#bde513' }}>
          Kapas wajah &amp; pembalut kain pakai ulang
        </span>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 54, lineHeight: 1.15 }}>
          <span>Cuci, jemur, pakai lagi.</span>
          <span style={{ color: '#bde513' }}>Satu paket cukup untuk bertahun&#8209;tahun.</span>
        </div>
        <span style={{ fontSize: 24, color: 'rgba(255,255,255,0.75)' }}>{settings.tagline}</span>
      </div>
      {photo && <Photo src={photo} />}
    </div>,
    size
  )
}
