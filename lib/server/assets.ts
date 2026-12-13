/**
 * Binary assets generated in code and served by route handlers.
 *
 * Why: public/keepalive.wav and the PWA icons were produced by a
 * prebuild script that Vercel's build does not run, so in production
 * they all 404'd — the background-playback keepalive never played and
 * the PWA was not installable (manifest icons missing). Serving them
 * from route handlers makes them exist on every deploy, text-only repo.
 */
import { deflateSync } from "node:zlib";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf: Buffer) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Navy background with a blue sine-wave ribbon (Wavvy mark). */
export function makeIconPng(size: number): Buffer {
  const raw = Buffer.alloc(size * (size * 3 + 1));
  const bg = [7, 24, 47];
  const fg = [56, 150, 255];
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x++) {
      const waveY = size / 2 + Math.sin((x / size) * Math.PI * 4) * size * 0.16;
      const onWave = Math.abs(y - waveY) < size * 0.045;
      const [r, g, b] = onWave ? fg : bg;
      const i = row + 1 + x * 3;
      raw[i] = r; raw[i + 1] = g; raw[i + 2] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** 12 s, 25 Hz near-inaudible loop (background-playback keepalive). */
export function makeKeepaliveWav(): Buffer {
  const rate = 11025, seconds = 12, n = rate * seconds;
  const data = Buffer.alloc(44 + n * 2);
  data.write("RIFF", 0); data.writeUInt32LE(36 + n * 2, 4);
  data.write("WAVEfmt ", 8); data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write("data", 36); data.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 25 * i) / rate) * 8000), 44 + i * 2);
  }
  return data;
}

export const ASSET_HEADERS = {
  "Cache-Control": "public, max-age=31536000, immutable",
};
