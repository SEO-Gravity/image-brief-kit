// Read dimensions before asking the browser to allocate the decoded bitmap.
// The decoder still validates the full file and its final dimensions.
export function checkPixels(width, height) {
  if (![width, height].every(n => Number.isInteger(n) && n > 0 && n <= 8192) ||
      width * height > 16000000) throw Error('dimensions');
  return { width, height };
}

export function imageInfo(bytes, type) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const marker = i => view.getUint32(i);
  if (type === 'image/png' && marker(0) === 0x89504e47 && marker(4) === 0x0d0a1a0a &&
      marker(8) === 13 && marker(12) === 0x49484452) {
    return checkPixels(marker(16), marker(20));
  }
  if (type === 'image/jpeg' && view.getUint16(0) === 0xffd8) {
    let i = 2;
    while (i + 3 < bytes.length && bytes[i++] === 0xff) {
      while (bytes[i] === 0xff) i++;
      const tag = bytes[i++];
      if (tag === 0xd9 || tag === 0xda) break;
      if (tag === 0x01 || (tag >= 0xd0 && tag <= 0xd7)) continue;
      const length = view.getUint16(i);
      if (length < 2) break;
      if (tag >= 0xc0 && tag <= 0xcf && ![0xc4,0xc8,0xcc].includes(tag) && length >= 8) {
        return checkPixels(view.getUint16(i+5), view.getUint16(i+3));
      }
      i += length;
    }
  }
  if (type === 'image/webp' && marker(0) === 0x52494646 && marker(8) === 0x57454250) {
    const tag = marker(12);
    if (tag === 0x56503858) {
      const u24 = i => view.getUint16(i,true) + 65536 * view.getUint8(i+2);
      return checkPixels(u24(24)+1, u24(27)+1);
    }
    if (tag === 0x5650384c && bytes[20] === 0x2f) {
      const packed = view.getUint32(21,true);
      return checkPixels((packed & 16383)+1, ((packed >>> 14) & 16383)+1);
    }
    if (tag === 0x56503820 && view.getUint16(23) === 0x9d01 && bytes[25] === 0x2a) {
      return checkPixels(view.getUint16(26,true) & 16383, view.getUint16(28,true) & 16383);
    }
  }
  throw Error('format');
}
