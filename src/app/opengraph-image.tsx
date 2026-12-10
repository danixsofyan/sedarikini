import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'

// The share card for pages without their own photo (homepage, product list, articles list).
// Product and article pages set their own image in generateMetadata.
export const alt = 'Sedarikini — produk rumah tangga reusable, handmade di Bandung Barat'
export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'

const logo = `data:image/png;base64,${await readFile(join(process.cwd(), 'public/logo.png'), 'base64')}`

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 80,
        background: 'linear-gradient(135deg, #012b26 0%, #0f3d22 100%)',
        color: 'white',
      }}
    >
      <img src={logo} width={240} height={85} alt="" />
      <div style={{ display: 'flex', flexDirection: 'column', fontSize: 60, lineHeight: 1.2 }}>
        <span>Sekali beli, dipakai bertahun&#8209;tahun.</span>
        <span style={{ color: '#bde513' }}>Hemat untuk dompet, ringan untuk bumi.</span>
      </div>
      <span style={{ fontSize: 28, color: 'rgba(255,255,255,0.75)' }}>
        sedarikini.my.id · Handmade di Bandung Barat
      </span>
    </div>,
    size
  )
}
