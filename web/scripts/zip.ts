export interface ZipEntryInput {
  name: string
  data: Uint8Array
}

const CRC_TABLE = new Uint32Array(256)
for (let i = 0; i < 256; i += 1) {
  let c = i
  for (let k = 0; k < 8; k += 1) {
    c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  }
  CRC_TABLE[i] = c >>> 0
}

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i += 1) {
    crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  }
  return (crc ^ 0xffffffff) >>> 0
}

function writeU16(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff
  buf[offset + 1] = (val >>> 8) & 0xff
}

function writeU32(buf: Uint8Array, offset: number, val: number): void {
  buf[offset] = val & 0xff
  buf[offset + 1] = (val >>> 8) & 0xff
  buf[offset + 2] = (val >>> 16) & 0xff
  buf[offset + 3] = (val >>> 24) & 0xff
}

/**
 * Builds a standard Store-mode (method 0) PKZIP archive in pure TypeScript.
 * Works identically on Windows and Alpine Linux without external zip binaries.
 */
export function createZipBuffer(entries: ZipEntryInput[]): Uint8Array {
  const encoder = new TextEncoder()
  const localParts: Uint8Array[] = []
  const centralParts: Uint8Array[] = []
  let localOffset = 0

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.name.replace(/\\/g, '/'))
    const crc = crc32(entry.data)
    const size = entry.data.length

    const localHeader = new Uint8Array(30 + nameBytes.length)
    writeU32(localHeader, 0, 0x04034b50)
    writeU16(localHeader, 4, 20)
    writeU16(localHeader, 6, 0x0800)
    writeU16(localHeader, 8, 0)
    writeU16(localHeader, 10, 0)
    writeU16(localHeader, 12, 0x5421)
    writeU32(localHeader, 14, crc)
    writeU32(localHeader, 18, size)
    writeU32(localHeader, 22, size)
    writeU16(localHeader, 26, nameBytes.length)
    writeU16(localHeader, 28, 0)
    localHeader.set(nameBytes, 30)

    localParts.push(localHeader, entry.data)

    const centralHeader = new Uint8Array(46 + nameBytes.length)
    writeU32(centralHeader, 0, 0x02014b50)
    writeU16(centralHeader, 4, 20)
    writeU16(centralHeader, 6, 20)
    writeU16(centralHeader, 8, 0x0800)
    writeU16(centralHeader, 10, 0)
    writeU16(centralHeader, 12, 0)
    writeU16(centralHeader, 14, 0x5421)
    writeU32(centralHeader, 16, crc)
    writeU32(centralHeader, 20, size)
    writeU32(centralHeader, 24, size)
    writeU16(centralHeader, 28, nameBytes.length)
    writeU16(centralHeader, 30, 0)
    writeU16(centralHeader, 32, 0)
    writeU16(centralHeader, 34, 0)
    writeU16(centralHeader, 36, 0)
    writeU32(centralHeader, 38, 0)
    writeU32(centralHeader, 42, localOffset)
    centralHeader.set(nameBytes, 46)

    centralParts.push(centralHeader)
    localOffset += localHeader.length + size
  }

  let centralSize = 0
  for (const part of centralParts) {
    centralSize += part.length
  }

  const eocd = new Uint8Array(22)
  writeU32(eocd, 0, 0x06054b50)
  writeU16(eocd, 4, 0)
  writeU16(eocd, 6, 0)
  writeU16(eocd, 8, entries.length)
  writeU16(eocd, 10, entries.length)
  writeU32(eocd, 12, centralSize)
  writeU32(eocd, 16, localOffset)
  writeU16(eocd, 20, 0)

  const totalSize = localOffset + centralSize + eocd.length
  const out = new Uint8Array(totalSize)
  let pos = 0
  for (const part of localParts) {
    out.set(part, pos)
    pos += part.length
  }
  for (const part of centralParts) {
    out.set(part, pos)
    pos += part.length
  }
  out.set(eocd, pos)

  return out
}
