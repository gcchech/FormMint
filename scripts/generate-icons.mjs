import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const outDir = path.join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc ^= byte;
    for (let i = 0; i < 8; i += 1) {
      crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, pixels) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function roundedRectInside(x, y, cx, cy, halfW, halfH, radius) {
  const dx = Math.abs(x - cx) - (halfW - radius);
  const dy = Math.abs(y - cy) - (halfH - radius);
  if (dx <= 0 && dy <= 0) return true;
  const ax = Math.max(dx, 0);
  const ay = Math.max(dy, 0);
  return ax * ax + ay * ay <= radius * radius;
}

function rectInside(x, y, x1, y1, x2, y2) {
  return x >= x1 && x <= x2 && y >= y1 && y <= y2;
}

function sampleColor(x, y) {
  if (!roundedRectInside(x, y, 0.5, 0.5, 0.5, 0.5, 0.235)) return [0, 0, 0, 0];

  const t = Math.min(1, Math.max(0, x * 0.45 + y * 0.55));
  let r = Math.round(15 + (20 - 15) * t);
  let g = Math.round(118 + (184 - 118) * t);
  let b = Math.round(110 + (166 - 110) * t);
  let a = 255;

  const inF =
    rectInside(x, y, 0.28, 0.22, 0.4, 0.78) ||
    rectInside(x, y, 0.28, 0.22, 0.68, 0.335) ||
    rectInside(x, y, 0.28, 0.43, 0.61, 0.545);
  if (inF) {
    r = 255;
    g = 255;
    b = 255;
  }

  const dotDx = x - 0.72;
  const dotDy = y - 0.73;
  const dotDist = Math.sqrt(dotDx * dotDx + dotDy * dotDy);
  if (dotDist <= 0.145) {
    r = 255;
    g = 255;
    b = 255;
  }
  if (dotDist <= 0.1) {
    r = 251;
    g = 191;
    b = 36;
  }

  return [r, g, b, a];
}

function renderIcon(size) {
  const ss = 4;
  const pixels = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < ss; sy += 1) {
        for (let sx = 0; sx < ss; sx += 1) {
          const nx = (x + (sx + 0.5) / ss) / size;
          const ny = (y + (sy + 0.5) / ss) / size;
          const [sr, sg, sb, sa] = sampleColor(nx, ny);
          r += (sr * sa) / 255;
          g += (sg * sa) / 255;
          b += (sb * sa) / 255;
          a += sa;
        }
      }
      const total = ss * ss;
      const offset = (y * size + x) * 4;
      const alpha = a / total;
      if (alpha > 0) {
        pixels[offset] = Math.round(r / (a / 255));
        pixels[offset + 1] = Math.round(g / (a / 255));
        pixels[offset + 2] = Math.round(b / (a / 255));
        pixels[offset + 3] = Math.round(alpha);
      }
    }
  }
  return encodePng(size, size, pixels);
}

for (const size of [16, 32, 48, 128]) {
  const file = path.join(outDir, `icon${size}.png`);
  writeFileSync(file, renderIcon(size));
  console.log(`generated ${path.relative(root, file)}`);
}
