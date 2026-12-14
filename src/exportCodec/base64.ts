const BASE64 =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function uint8ToBase64(bytes: Uint8Array): string {
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const a = bytes[index] ?? 0;
    const b = bytes[index + 1];
    const c = bytes[index + 2];
    const triple =
      (a << 16) | ((b ?? 0) << 8) | (c ?? 0);
    output += BASE64[(triple >> 18) & 63]!;
    output += BASE64[(triple >> 12) & 63]!;
    output += b === undefined ? '=' : BASE64[(triple >> 6) & 63]!;
    output += c === undefined ? '=' : BASE64[triple & 63]!;
  }
  return output;
}

export function base64ToUint8(encoded: string): Uint8Array | null {
  const normalized = encoded.replace(/=+$/, '');
  if (normalized.length === 0) {
    return new Uint8Array(0);
  }
  const padding = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padding);
  const bytes: number[] = [];
  for (let index = 0; index < padded.length; index += 4) {
    const chunk = padded.slice(index, index + 4);
    if (chunk.length < 4) return null;
    const values = [...chunk].map((char) => {
      if (char === '=') return 0;
      const value = BASE64.indexOf(char);
      return value === -1 ? -1 : value;
    });
    if (values.some((value) => value < 0)) return null;
    const triple =
      (values[0]! << 18) | (values[1]! << 12) | (values[2]! << 6) | values[3]!;
    bytes.push((triple >> 16) & 255);
    if (chunk[2] !== '=') bytes.push((triple >> 8) & 255);
    if (chunk[3] !== '=') bytes.push(triple & 255);
  }
  return Uint8Array.from(bytes);
}

export function encodePasscodeSection(ids: readonly number[]): string {
  if (ids.length === 0) return '';
  const bytes = new Uint8Array(ids.length * 4);
  const view = new DataView(bytes.buffer);
  ids.forEach((id, index) => {
    view.setUint32(index * 4, id >>> 0, true);
  });
  return uint8ToBase64(bytes);
}

export function decodePasscodeSection(encoded: string): number[] | null {
  const bytes = base64ToUint8(encoded);
  if (!bytes) return null;
  if (bytes.length % 4 !== 0) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const ids: number[] = [];
  for (let offset = 0; offset < bytes.length; offset += 4) {
    ids.push(view.getUint32(offset, true));
  }
  return ids;
}