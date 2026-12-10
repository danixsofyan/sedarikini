export type Size = { width: number; height: number }

function jpegSize(data: Buffer): Size | null {
  let offset = 2
  while (offset + 9 < data.length) {
    if (data[offset] !== 0xff) return null
    const marker = data[offset + 1]!
    const isFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)
    if (isFrame)
      return { height: data.readUInt16BE(offset + 5), width: data.readUInt16BE(offset + 7) }
    offset += 2 + data.readUInt16BE(offset + 2)
  }
  return null
}

function webpSize(data: Buffer): Size | null {
  const chunk = data.toString('ascii', 12, 16)
  if (chunk === 'VP8 ')
    return { width: data.readUInt16LE(26) & 0x3fff, height: data.readUInt16LE(28) & 0x3fff }
  if (chunk === 'VP8L') {
    const bits = data.readUInt32LE(21)
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 }
  }
  if (chunk === 'VP8X')
    return { width: data.readUIntLE(24, 3) + 1, height: data.readUIntLE(27, 3) + 1 }
  return null
}

/** Reads width and height from a JPEG, PNG or WebP header; null when the header is unreadable. */
export function imageSize(data: Buffer, mimeType: string): Size | null {
  try {
    if (mimeType === 'image/png')
      return { width: data.readUInt32BE(16), height: data.readUInt32BE(20) }
    if (mimeType === 'image/jpeg') return jpegSize(data)
    if (mimeType === 'image/webp') return webpSize(data)
  } catch {
    // A truncated header reads past the buffer; the caller stores the image without a size.
  }
  return null
}
