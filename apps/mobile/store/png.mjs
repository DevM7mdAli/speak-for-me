/**
 * Just enough PNG to enforce the stores' rules: read the header, decode the
 * 8-bit RGB/RGBA files we handle, and write them back with or without alpha.
 * Pixels are never altered. Dropping alpha throws unless it was fully opaque.
 */
import { Buffer } from 'node:buffer';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const RGB = 2;
const RGBA = 6;

export function readHeader(png) {
  if (!png.subarray(0, 8).equals(SIGNATURE)) throw new Error('not a PNG');
  const hasTransparencyChunk = [...chunks(png)].some((c) => c.type === 'tRNS');
  return {
    width: png.readUInt32BE(16),
    height: png.readUInt32BE(20),
    bitDepth: png[24],
    colourType: png[25],
    alpha: png[25] === RGBA || png[25] === 4 || hasTransparencyChunk,
  };
}

function* chunks(png) {
  let at = 8;
  while (at < png.length) {
    const length = png.readUInt32BE(at);
    if (at + 12 + length > png.length) throw new Error('truncated PNG');
    yield { type: png.toString('latin1', at + 4, at + 8), data: png.subarray(at + 8, at + 8 + length) };
    at += 12 + length;
  }
}

/** Throws on a file that is still being written. */
export function assertComplete(png) {
  let last;
  for (const { type } of chunks(png)) last = type;
  if (last !== 'IEND') throw new Error('incomplete PNG');
}

const paeth = (a, b, c) => {
  const p = a + b - c;
  const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

export function decode(png) {
  const { width, height, bitDepth, colourType } = readHeader(png);
  if (bitDepth !== 8 || png[28] !== 0 || (colourType !== RGB && colourType !== RGBA)) {
    throw new Error(`unsupported PNG: depth ${bitDepth}, colour type ${colourType}`);
  }
  const bpp = colourType === RGBA ? 4 : 3;
  const stride = width * bpp;
  const raw = inflateSync(Buffer.concat([...chunks(png)].filter((c) => c.type === 'IDAT').map((c) => c.data)));
  const data = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const from = y * (stride + 1) + 1;
    const to = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? data[to + x - bpp] : 0;
      const b = y ? data[to - stride + x] : 0;
      const c = y && x >= bpp ? data[to - stride + x - bpp] : 0;
      const guess = [0, a, b, (a + b) >> 1, filter === 4 ? paeth(a, b, c) : 0][filter];
      data[to + x] = raw[from + x] + guess;
    }
  }
  return { width, height, bpp, data };
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

export function encode({ width, height, bpp, data }, { alpha }) {
  const outBpp = alpha ? 4 : 3;
  const stride = width * outBpp;
  const raw = Buffer.alloc((stride + 1) * height);
  const row = Buffer.alloc(stride);
  const previous = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * bpp;
      row[x * outBpp] = data[from];
      row[x * outBpp + 1] = data[from + 1];
      row[x * outBpp + 2] = data[from + 2];
      const a = bpp === 4 ? data[from + 3] : 255;
      if (alpha) row[x * outBpp + 3] = a;
      else if (a !== 255) throw new Error(`pixel ${x},${y} is not opaque`);
    }
    const at = y * (stride + 1);
    raw[at] = 2; // "up": flat grounds compress to almost nothing
    for (let i = 0; i < stride; i++) raw[at + 1 + i] = row[i] - previous[i];
    row.copy(previous);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, alpha ? RGBA : RGB, 0, 0, 0], 8);
  return Buffer.concat([
    SIGNATURE,
    chunk('IHDR', header),
    chunk('sRGB', Buffer.from([0])),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
