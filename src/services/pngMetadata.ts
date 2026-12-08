const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildChunk(type: string, data: Uint8Array): Uint8Array {
  const encoder = new TextEncoder();
  const typeBytes = encoder.encode(type);
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length, false);
  out.set(typeBytes, 4);
  out.set(data, 8);
  const crc = crc32(out.subarray(4, 8 + data.length));
  view.setUint32(8 + data.length, crc, false);
  return out;
}

function buildItxtChunk(keyword: string, text: string): Uint8Array {
  const encoder = new TextEncoder();
  const keyBytes = encoder.encode(keyword);
  const textBytes = encoder.encode(text);
  // keyword + \0 + compressionFlag(0) + compressionMethod(0) + lang(\0) + translatedKeyword(\0) + text
  const payload = new Uint8Array(keyBytes.length + 5 + textBytes.length);
  payload.set(keyBytes, 0);
  // 5 zero bytes already initialized at payload[keyBytes.length .. +4]
  payload.set(textBytes, keyBytes.length + 5);
  return buildChunk('iTXt', payload);
}

/**
 * Injects a UTF-8 PNG `iTXt` "Description" chunk carrying the full Alt-Text
 * before the `IEND` marker so accessibility metadata travels inside the image.
 */
export function injectPngDescription(
  pngBytes: Uint8Array,
  description: string,
): Uint8Array {
  if (pngBytes.length < 20 || !description.trim()) return pngBytes;
  for (let i = 0; i < PNG_SIG.length; i++) {
    if (pngBytes[i] !== PNG_SIG[i]) return pngBytes;
  }

  // Locate IEND chunk near the end of the PNG stream
  let offset = 8;
  const view = new DataView(
    pngBytes.buffer,
    pngBytes.byteOffset,
    pngBytes.byteLength,
  );
  let iendOffset = -1;
  while (offset + 12 <= pngBytes.length) {
    const length = view.getUint32(offset, false);
    const chunkType = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7],
    );
    if (chunkType === 'IEND') {
      iendOffset = offset;
      break;
    }
    offset += 12 + length;
  }

  if (iendOffset < 8) return pngBytes;

  const itxtChunk = buildItxtChunk('Description', description.trim());
  const swChunk = buildItxtChunk('Software', 'Inclusive Bible PWA');
  const merged = new Uint8Array(
    pngBytes.length + itxtChunk.length + swChunk.length,
  );
  merged.set(pngBytes.subarray(0, iendOffset), 0);
  merged.set(itxtChunk, iendOffset);
  merged.set(swChunk, iendOffset + itxtChunk.length);
  merged.set(
    pngBytes.subarray(iendOffset),
    iendOffset + itxtChunk.length + swChunk.length,
  );
  return merged;
}
