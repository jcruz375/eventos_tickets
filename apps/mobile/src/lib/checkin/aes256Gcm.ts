import * as SecureStore from 'expo-secure-store';

const CHECKIN_MASTER_KEY_STORAGE_KEY = 'eventos_staff_sqlite_key_v1';

// Pure-TS AES-256-GCM (CTR + GHASH) so it works identically in Hermes/RN and Jest without Node-only crypto.
const SBOX = new Uint8Array([
  0x63, 0x7c, 0x77, 0x7b, 0xf2, 0x6b, 0x6f, 0xc5, 0x30, 0x01, 0x67, 0x2b, 0xfe, 0xd7, 0xab, 0x76,
  0xca, 0x82, 0xc9, 0x7d, 0xfa, 0x59, 0x47, 0xf0, 0xad, 0xd4, 0xa2, 0xaf, 0x9c, 0xa4, 0x72, 0xc0,
  0xb7, 0xfd, 0x93, 0x26, 0x36, 0x3f, 0xf7, 0xcc, 0x34, 0xa5, 0xe5, 0xf1, 0x71, 0xd8, 0x31, 0x15,
  0x04, 0xc7, 0x23, 0xc3, 0x18, 0x96, 0x05, 0x9a, 0x07, 0x12, 0x80, 0xe2, 0xeb, 0x27, 0xb2, 0x75,
  0x09, 0x83, 0x2c, 0x1a, 0x1b, 0x6e, 0x5a, 0xa0, 0x52, 0x3b, 0xd6, 0xb3, 0x29, 0xe3, 0x2f, 0x84,
  0x53, 0xd1, 0x00, 0xed, 0x20, 0xfc, 0xb1, 0x5b, 0x6a, 0xcb, 0xbe, 0x39, 0x4a, 0x4c, 0x58, 0xcf,
  0xd0, 0xef, 0xaa, 0xfb, 0x43, 0x4d, 0x33, 0x85, 0x45, 0xf9, 0x02, 0x7f, 0x50, 0x3c, 0x9f, 0xa8,
  0x51, 0xa3, 0x40, 0x8f, 0x92, 0x9d, 0x38, 0xf5, 0xbc, 0xb6, 0xda, 0x21, 0x10, 0xff, 0xf3, 0xd2,
  0xcd, 0x0c, 0x13, 0xec, 0x5f, 0x97, 0x44, 0x17, 0xc4, 0xa7, 0x7e, 0x3d, 0x64, 0x5d, 0x19, 0x73,
  0x60, 0x81, 0x4f, 0xdc, 0x22, 0x2a, 0x90, 0x88, 0x46, 0xee, 0xb8, 0x14, 0xde, 0x5e, 0x0b, 0xdb,
  0xe0, 0x32, 0x3a, 0x0a, 0x49, 0x06, 0x24, 0x5c, 0xc2, 0xd3, 0xac, 0x62, 0x91, 0x95, 0xe4, 0x79,
  0xe7, 0xc8, 0x37, 0x6d, 0x8d, 0xd5, 0x4e, 0xa9, 0x6c, 0x56, 0xf4, 0xea, 0x65, 0x7a, 0xae, 0x08,
  0xba, 0x78, 0x25, 0x2e, 0x1c, 0xa6, 0xb4, 0xc6, 0xe8, 0xdd, 0x74, 0x1f, 0x4b, 0xbd, 0x8b, 0x8a,
  0x70, 0x3e, 0xb5, 0x66, 0x48, 0x03, 0xf6, 0x0e, 0x61, 0x35, 0x57, 0xb9, 0x86, 0xc1, 0x1d, 0x9e,
  0xe1, 0xf8, 0x98, 0x11, 0x69, 0xd9, 0x8e, 0x94, 0x9b, 0x1e, 0x87, 0xe9, 0xce, 0x55, 0x28, 0xdf,
  0x8c, 0xa1, 0x89, 0x0d, 0xbf, 0xe6, 0x42, 0x68, 0x41, 0x99, 0x2d, 0x0f, 0xb0, 0x54, 0xbb, 0x16,
]);

const RCON = [0x01, 0x02, 0x04, 0x08, 0x10, 0x20, 0x40, 0x80, 0x1b, 0x36];

function xtime(x: number): number {
  return ((x << 1) ^ ((x & 0x80) !== 0 ? 0x1b : 0)) & 0xff;
}

function expandKey256(key: Uint8Array): Uint8Array {
  const expanded = new Uint8Array(240);
  expanded.set(key);
  let bytesGenerated = 32;
  let rconIdx = 0;

  while (bytesGenerated < 240) {
    let t0 = expanded[bytesGenerated - 4]!;
    let t1 = expanded[bytesGenerated - 3]!;
    let t2 = expanded[bytesGenerated - 2]!;
    let t3 = expanded[bytesGenerated - 1]!;

    if (bytesGenerated % 32 === 0) {
      const tmp = t0;
      t0 = SBOX[t1]! ^ RCON[rconIdx]!;
      t1 = SBOX[t2]!;
      t2 = SBOX[t3]!;
      t3 = SBOX[tmp]!;
      rconIdx += 1;
    } else if (bytesGenerated % 32 === 16) {
      t0 = SBOX[t0]!;
      t1 = SBOX[t1]!;
      t2 = SBOX[t2]!;
      t3 = SBOX[t3]!;
    }

    expanded[bytesGenerated] = expanded[bytesGenerated - 32]! ^ t0;
    expanded[bytesGenerated + 1] = expanded[bytesGenerated - 31]! ^ t1;
    expanded[bytesGenerated + 2] = expanded[bytesGenerated - 30]! ^ t2;
    expanded[bytesGenerated + 3] = expanded[bytesGenerated - 29]! ^ t3;
    bytesGenerated += 4;
  }

  return expanded;
}

function aes256EncryptBlock(input: Uint8Array, roundKeys: Uint8Array): Uint8Array {
  const state = new Uint8Array(input);

  const addRoundKey = (round: number): void => {
    const offset = round * 16;
    for (let i = 0; i < 16; i += 1) {
      state[i] = state[i]! ^ roundKeys[offset + i]!;
    }
  };

  addRoundKey(0);

  for (let round = 1; round <= 14; round += 1) {
    for (let i = 0; i < 16; i += 1) {
      state[i] = SBOX[state[i]!]!;
    }

    const r1 = state[1]!;
    state[1] = state[5]!;
    state[5] = state[9]!;
    state[9] = state[13]!;
    state[13] = r1;

    const r2a = state[2]!;
    const r2b = state[6]!;
    state[2] = state[10]!;
    state[6] = state[14]!;
    state[10] = r2a;
    state[14] = r2b;

    const r3 = state[15]!;
    state[15] = state[11]!;
    state[11] = state[7]!;
    state[7] = state[3]!;
    state[3] = r3;

    if (round < 14) {
      for (let col = 0; col < 4; col += 1) {
        const idx = col * 4;
        const a0 = state[idx]!;
        const a1 = state[idx + 1]!;
        const a2 = state[idx + 2]!;
        const a3 = state[idx + 3]!;
        const t = a0 ^ a1 ^ a2 ^ a3;
        state[idx] = a0 ^ t ^ xtime(a0 ^ a1);
        state[idx + 1] = a1 ^ t ^ xtime(a1 ^ a2);
        state[idx + 2] = a2 ^ t ^ xtime(a2 ^ a3);
        state[idx + 3] = a3 ^ t ^ xtime(a3 ^ a0);
      }
    }

    addRoundKey(round);
  }

  return state;
}

function gfMul(x: Uint8Array, y: Uint8Array): Uint8Array {
  const z = new Uint8Array(16);
  const v = new Uint8Array(y);

  for (let i = 0; i < 16; i += 1) {
    for (let bit = 7; bit >= 0; bit -= 1) {
      if ((x[i]! & (1 << bit)) !== 0) {
        for (let k = 0; k < 16; k += 1) {
          z[k] = z[k]! ^ v[k]!;
        }
      }
      const lsb = v[15]! & 1;
      for (let k = 15; k > 0; k -= 1) {
        v[k] = (v[k]! >>> 1) | ((v[k - 1]! & 1) << 7);
      }
      v[0] = v[0]! >>> 1;
      if (lsb !== 0) {
        v[0] = v[0]! ^ 0xe1;
      }
    }
  }

  return z;
}

function ghash(h: Uint8Array, ciphertext: Uint8Array): Uint8Array {
  let y = new Uint8Array(16);

  for (let offset = 0; offset < ciphertext.length; offset += 16) {
    const block = new Uint8Array(16);
    block.set(ciphertext.subarray(offset, Math.min(offset + 16, ciphertext.length)));
    for (let i = 0; i < 16; i += 1) {
      y[i] = y[i]! ^ block[i]!;
    }
    y = gfMul(y, h);
  }

  const lenBlock = new Uint8Array(16);
  const view = new DataView(lenBlock.buffer);
  const bitLen = ciphertext.length * 8;
  view.setUint32(8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(12, bitLen >>> 0, false);

  for (let i = 0; i < 16; i += 1) {
    y[i] = y[i]! ^ lenBlock[i]!;
  }
  return gfMul(y, h);
}

function incrementCounter(counterBlock: Uint8Array): void {
  for (let i = 15; i >= 12; i -= 1) {
    const next = (counterBlock[i]! + 1) & 0xff;
    counterBlock[i] = next;
    if (next !== 0) {
      break;
    }
  }
}

function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  if (
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    globalThis.crypto.getRandomValues(bytes);
    return bytes;
  }
  for (let i = 0; i < length; i += 1) {
    bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  if (hex.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(hex)) {
    throw new Error('Invalid hex string.');
  }
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function utf8ToBytes(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function bytesToUtf8(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

export async function getOrCreateCheckinMasterKey(): Promise<string> {
  const existing = await SecureStore.getItemAsync(CHECKIN_MASTER_KEY_STORAGE_KEY);
  if (existing && /^[0-9a-fA-F]{64}$/.test(existing)) {
    return existing;
  }
  const generated = bytesToHex(randomBytes(32));
  await SecureStore.setItemAsync(CHECKIN_MASTER_KEY_STORAGE_KEY, generated);
  return generated;
}

export function encryptAes256Gcm(plaintext: string, keyHex: string): string {
  const key = hexToBytes(keyHex);
  if (key.length !== 32) {
    throw new Error('AES-256-GCM requires a 32-byte key.');
  }

  const roundKeys = expandKey256(key);
  const iv = randomBytes(12);
  const h = aes256EncryptBlock(new Uint8Array(16), roundKeys);

  const j0 = new Uint8Array(16);
  j0.set(iv, 0);
  j0[15] = 1;

  const counter = new Uint8Array(j0);
  const plainBytes = utf8ToBytes(plaintext);
  const cipherBytes = new Uint8Array(plainBytes.length);

  for (let offset = 0; offset < plainBytes.length; offset += 16) {
    incrementCounter(counter);
    const keystream = aes256EncryptBlock(counter, roundKeys);
    const chunkLen = Math.min(16, plainBytes.length - offset);
    for (let i = 0; i < chunkLen; i += 1) {
      cipherBytes[offset + i] = plainBytes[offset + i]! ^ keystream[i]!;
    }
  }

  const tagMask = aes256EncryptBlock(j0, roundKeys);
  const auth = ghash(h, cipherBytes);
  const tag = new Uint8Array(16);
  for (let i = 0; i < 16; i += 1) {
    tag[i] = auth[i]! ^ tagMask[i]!;
  }

  return `${bytesToHex(iv)}:${bytesToHex(tag)}:${bytesToHex(cipherBytes)}`;
}

export function decryptAes256Gcm(payload: string, keyHex: string): string {
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid AES-256-GCM payload.');
  }

  const [ivHex, tagHex, cipherHex] = parts;
  const key = hexToBytes(keyHex);
  if (key.length !== 32) {
    throw new Error('AES-256-GCM requires a 32-byte key.');
  }

  const iv = hexToBytes(ivHex!);
  const tag = hexToBytes(tagHex!);
  const cipherBytes = hexToBytes(cipherHex!);
  if (iv.length !== 12 || tag.length !== 16) {
    throw new Error('Invalid AES-256-GCM IV or tag.');
  }

  const roundKeys = expandKey256(key);
  const h = aes256EncryptBlock(new Uint8Array(16), roundKeys);

  const j0 = new Uint8Array(16);
  j0.set(iv, 0);
  j0[15] = 1;

  const tagMask = aes256EncryptBlock(j0, roundKeys);
  const expectedAuth = ghash(h, cipherBytes);
  let diff = 0;
  for (let i = 0; i < 16; i += 1) {
    diff |= expectedAuth[i]! ^ tagMask[i]! ^ tag[i]!;
  }
  if (diff !== 0) {
    throw new Error('AES-256-GCM authentication tag mismatch.');
  }

  const counter = new Uint8Array(j0);
  const plainBytes = new Uint8Array(cipherBytes.length);

  for (let offset = 0; offset < cipherBytes.length; offset += 16) {
    incrementCounter(counter);
    const keystream = aes256EncryptBlock(counter, roundKeys);
    const chunkLen = Math.min(16, cipherBytes.length - offset);
    for (let i = 0; i < chunkLen; i += 1) {
      plainBytes[offset + i] = cipherBytes[offset + i]! ^ keystream[i]!;
    }
  }

  return bytesToUtf8(plainBytes);
}
