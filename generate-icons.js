import { writeFile } from 'node:fs/promises';
import { deflateSync } from 'node:zlib';

const crcTable = new Uint32Array(256);
for (let index = 0; index < crcTable.length; index += 1) {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  crcTable[index] = value >>> 0;
}

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const name = Buffer.from(type);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, checksum]);
}

function createIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const unit = size / 64;

  function pixel(x, y, color) {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const offset = (y * size + x) * 4;
    rgba[offset] = color[0];
    rgba[offset + 1] = color[1];
    rgba[offset + 2] = color[2];
    rgba[offset + 3] = 255;
  }

  function rectangle(x, y, width, height, color, radius = 0) {
    const left = Math.round(x * unit);
    const top = Math.round(y * unit);
    const right = Math.round((x + width) * unit);
    const bottom = Math.round((y + height) * unit);
    const corner = radius * unit;

    for (let py = top; py < bottom; py += 1) {
      for (let px = left; px < right; px += 1) {
        const nearestX = Math.max(left + corner, Math.min(px, right - corner));
        const nearestY = Math.max(top + corner, Math.min(py, bottom - corner));
        if (!radius || (px - nearestX) ** 2 + (py - nearestY) ** 2 <= corner ** 2) {
          pixel(px, py, color);
        }
      }
    }
  }

  const dark = [20, 26, 27];
  const mint = [86, 214, 194];
  rgba.fill(0);
  rectangle(0, 0, 64, 64, dark, 13);
  rectangle(8, 8, 48, 48, mint, 10);

  function finder(x, y) {
    rectangle(x, y, 15, 15, dark, 2);
    rectangle(x + 3, y + 3, 9, 9, mint, 1);
    rectangle(x + 5, y + 5, 5, 5, dark, 0.6);
  }

  finder(13, 13);
  finder(36, 13);
  finder(13, 36);
  rectangle(36, 36, 5, 5, dark, 0.6);
  rectangle(44, 36, 5, 5, dark, 0.6);
  rectangle(36, 44, 5, 5, dark, 0.6);
  rectangle(44, 44, 5, 5, dark, 0.6);
  rectangle(50, 50, 3, 3, dark, 0.4);

  const scanlines = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y += 1) {
    const rowStart = y * (size * 4 + 1);
    scanlines[rowStart] = 0;
    rgba.copy(scanlines, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(scanlines)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of [192, 512]) {
  await writeFile(`public/icon-${size}.png`, createIcon(size));
  console.log(`Created icon-${size}.png`);
}
