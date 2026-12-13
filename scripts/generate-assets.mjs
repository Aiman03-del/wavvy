// Generates binary assets (PWA icons, favicon, keepalive.wav) at build time
// so the GitHub repo can stay text-only. Skips files that already exist
// unless FORCE_ASSETS=1.
import { deflateSync } from "node:zlib";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const force = process.env.FORCE_ASSETS === "1";

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
// Navy background with a blue sine-wave ribbon (Wavvy mark, simplified).
function makePng(size) {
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
function makeWav() {
  const rate = 11025, seconds = 12, n = rate * seconds;
  const data = Buffer.alloc(44 + n * 2);
  data.write("RIFF", 0); data.writeUInt32LE(36 + n * 2, 4);
  data.write("WAVEfmt ", 8); data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); data.writeUInt16LE(1, 22);
  data.writeUInt32LE(rate, 24); data.writeUInt32LE(rate * 2, 28);
  data.writeUInt16LE(2, 32); data.writeUInt16LE(16, 34);
  data.write("data", 36); data.writeUInt32LE(n * 2, 40);
  for (let i = 0; i < n; i++) {
    // 25 Hz near-inaudible tone, keeps the media session alive.
    data.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 25 * i) / rate) * 8000), 44 + i * 2);
  }
  return data;
}
const assets = [
  ["public/icon-192.png", () => makePng(192)],
  ["public/icon-512.png", () => makePng(512)],
  ["public/icon-maskable-512.png", () => makePng(512)],
  ["public/apple-touch-icon.png", () => makePng(180)],
  ["app/icon.png", () => makePng(64)],
  ["public/keepalive.wav", makeWav],
];
for (const [rel, make] of assets) {
  const path = join(root, rel);
  if (existsSync(path) && !force) continue;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, make());
  console.log("generated", rel);
}
