import { ed25519 } from '@noble/curves/ed25519.js'
import { keccak_256 } from '@noble/hashes/sha3.js'

const SCALAR_ORDER = 2n ** 252n + 27742317777372353535851937790883648493n
const BASE58_ALPHABET = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
const BASE58_BLOCK_SIZES = [0, 2, 3, 5, 6, 7, 9, 10, 11]
const NETWORK_PREFIXES: Record<Network, number> = {
  mainnet: 18,
  testnet: 53,
  stagenet: 24,
}

export type Network = 'mainnet' | 'testnet' | 'stagenet'

export type PublicKeys = {
  spendPublicKey: string
  viewPublicKey: string
}

export function isPrivateKeyFormat(value: string) {
  return /^[\da-fA-F]{64}$/.test(value)
}

function hexToBytes(hex: string) {
  if (!isPrivateKeyFormat(hex)) {
    throw new Error('Enter a private key containing exactly 64 hexadecimal characters.')
  }

  return Uint8Array.from({ length: 32 }, (_, index) =>
    Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16),
  )
}

function bytesToHex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

function bytesToBigIntLE(bytes: Uint8Array) {
  let value = 0n
  for (let index = bytes.length - 1; index >= 0; index -= 1) {
    value = (value << 8n) | BigInt(bytes[index])
  }
  return value
}

function bigIntToBytesLE(value: bigint, length = 32) {
  const bytes = new Uint8Array(length)
  let remainder = value
  for (let index = 0; index < length; index += 1) {
    bytes[index] = Number(remainder & 0xffn)
    remainder >>= 8n
  }
  return bytes
}

function scalarFromBytes(bytes: Uint8Array) {
  return bytesToBigIntLE(bytes) % SCALAR_ORDER
}

function scalarBytes(value: bigint) {
  return bigIntToBytesLE(value % SCALAR_ORDER)
}

function publicKeyFromScalar(scalar: bigint) {
  if (scalar === 0n) {
    throw new Error('The key reduces to zero and cannot produce a public key.')
  }
  return ed25519.Point.BASE.multiply(scalar).toBytes()
}

function encodeVarint(value: number) {
  const bytes: number[] = []
  let remaining = value
  do {
    let byte = remaining & 0x7f
    remaining = Math.floor(remaining / 128)
    if (remaining > 0) byte |= 0x80
    bytes.push(byte)
  } while (remaining > 0)
  return Uint8Array.from(bytes)
}

function concatBytes(...arrays: Uint8Array[]) {
  const result = new Uint8Array(arrays.reduce((length, array) => length + array.length, 0))
  let offset = 0
  for (const array of arrays) {
    result.set(array, offset)
    offset += array.length
  }
  return result
}

function encodeCryptoNoteBase58(bytes: Uint8Array) {
  let encoded = ''
  for (let offset = 0; offset < bytes.length; offset += 8) {
    const block = bytes.slice(offset, offset + 8)
    const targetLength = BASE58_BLOCK_SIZES[block.length]
    let value = 0n
    for (const byte of block) value = (value << 8n) | BigInt(byte)

    let blockEncoded = ''
    while (value > 0n) {
      const remainder = Number(value % 58n)
      blockEncoded = BASE58_ALPHABET[remainder] + blockEncoded
      value /= 58n
    }
    encoded += blockEncoded.padStart(targetLength, '1')
  }
  return encoded
}

export function derivePrivateViewKey(spendKeyHex: string) {
  const spendScalar = scalarFromBytes(hexToBytes(spendKeyHex))
  if (spendScalar === 0n) {
    throw new Error('The private spend key reduces to zero. Enter a different key.')
  }

  const canonicalSpendKey = scalarBytes(spendScalar)
  const viewScalar = scalarFromBytes(keccak_256(canonicalSpendKey))
  if (viewScalar === 0n) {
    throw new Error('The derived private view key is zero. Try another spend key.')
  }

  return bytesToHex(scalarBytes(viewScalar))
}

export function derivePublicKeys(spendKeyHex: string, viewKeyHex: string): PublicKeys {
  const spendScalar = scalarFromBytes(hexToBytes(spendKeyHex))
  const viewScalar = scalarFromBytes(hexToBytes(viewKeyHex))

  return {
    spendPublicKey: bytesToHex(publicKeyFromScalar(spendScalar)),
    viewPublicKey: bytesToHex(publicKeyFromScalar(viewScalar)),
  }
}

export function buildAddress(publicKeys: PublicKeys, network: Network) {
  const prefix = encodeVarint(NETWORK_PREFIXES[network])
  const spendKey = hexToBytes(publicKeys.spendPublicKey)
  const viewKey = hexToBytes(publicKeys.viewPublicKey)
  const payload = concatBytes(prefix, spendKey, viewKey)
  const checksum = keccak_256(payload).slice(0, 4)
  const addressBytes = concatBytes(payload, checksum)

  return {
    address: encodeCryptoNoteBase58(addressBytes),
    prefixHex: bytesToHex(prefix),
    spendPublicKeyHex: bytesToHex(spendKey),
    viewPublicKeyHex: bytesToHex(viewKey),
    checksumHex: bytesToHex(checksum),
  }
}
