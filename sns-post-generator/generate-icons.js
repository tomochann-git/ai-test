// アイコンPNG生成スクリプト（Node.js標準ライブラリのみ使用）
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

function createPNG(size) {
  const w = size, h = size;
  const pixels = new Uint8Array(w * h * 4);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const cx = x - w / 2;
      const cy = y - h / 2;
      const dist = Math.sqrt(cx * cx + cy * cy);
      const maxDist = w / 2;

      // パープルグラデーション
      const t = (x / w + y / h) / 2;
      let r = Math.round(124 + (167 - 124) * t);
      let g = Math.round(58 + (139 - 58) * t);
      let b = Math.round(237 + (250 - 237) * t);
      let a = 255;

      // 角丸クリッピング (radius = size/8)
      const cr = Math.max(2, w / 8);
      const isCorner = (
        (x < cr && y < cr && Math.sqrt((x-cr)**2 + (y-cr)**2) > cr) ||
        (x > w-1-cr && y < cr && Math.sqrt((x-(w-1-cr))**2 + (y-cr)**2) > cr) ||
        (x < cr && y > h-1-cr && Math.sqrt((x-cr)**2 + (y-(h-1-cr))**2) > cr) ||
        (x > w-1-cr && y > h-1-cr && Math.sqrt((x-(w-1-cr))**2 + (y-(h-1-cr))**2) > cr)
      );
      if (isCorner) { a = 0; }

      // スパークル（4点星形）
      if (a > 0) {
        const angle = Math.atan2(cy, cx);
        const starR = (Math.abs(Math.cos(2 * angle)) * 0.5 + 0.08) * maxDist * 0.7;
        if (dist < starR) {
          const blend = Math.min(1, (starR - dist) / Math.max(1, maxDist * 0.08));
          r = Math.round(r + (255 - r) * blend);
          g = Math.round(g + (255 - g) * blend);
          b = Math.round(b + (255 - b) * blend);
        }
      }

      pixels[idx]     = r;
      pixels[idx + 1] = g;
      pixels[idx + 2] = b;
      pixels[idx + 3] = a;
    }
  }

  // PNG エンコード
  function uint32BE(n) {
    const buf = Buffer.alloc(4);
    buf.writeUInt32BE(n, 0);
    return buf;
  }

  function makeChunk(type, data) {
    const typeBytes = Buffer.from(type, 'ascii');
    const crcData = Buffer.concat([typeBytes, data]);
    const crc = crc32(crcData);
    return Buffer.concat([uint32BE(data.length), typeBytes, data, uint32BE(crc)]);
  }

  // CRC32
  function crc32(buf) {
    let crc = 0xFFFFFFFF;
    const table = crc32.table || (crc32.table = (() => {
      const t = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
        t[i] = c;
      }
      return t;
    })());
    for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  // IHDRチャンク (width, height, bitDepth=8, colorType=6=RGBA, compressionMethod=0, filterMethod=0, interlaceMethod=0)
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // color type: RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  // IDATデータ: フィルタバイト0を各行の先頭に挿入
  const rawRows = [];
  for (let y = 0; y < h; y++) {
    rawRows.push(Buffer.from([0])); // filter type None
    rawRows.push(Buffer.from(pixels.buffer, y * w * 4, w * 4));
  }
  const rawData = Buffer.concat(rawRows);
  const compressed = zlib.deflateSync(rawData);

  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);
}

const outDir = path.join(__dirname, 'icons');
for (const size of [16, 48, 128]) {
  const png = createPNG(size);
  const outPath = path.join(outDir, `icon${size}.png`);
  fs.writeFileSync(outPath, png);
  console.log(`✅ icon${size}.png created (${png.length} bytes)`);
}
console.log('🎉 All icons generated!');
