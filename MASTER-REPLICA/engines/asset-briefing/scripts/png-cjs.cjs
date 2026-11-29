// MRE PNG — minimal PNG decoder (Node zlib only, zero deps) for evidence screenshots.
// Supports the PNGs adb screencap produces: 8-bit depth, color types 2 (RGB),
// 6 (RGBA), non-interlaced, filters 0-4. Anything else → explicit error (honest).

const zlib = require('zlib');
const crypto = require('crypto');

function decode(buf) {
  // chunks
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let pos = 8;
  let ihdr = null;
  const idat = [];
  while (pos + 8 <= buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.slice(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      ihdr = {
        width: data.readUInt32BE(0), height: data.readUInt32BE(4),
        depth: data[8], colorType: data[9], interlace: data[12],
      };
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  if (!ihdr) throw new Error('IHDR manquant');
  const { width, height, depth, colorType, interlace } = ihdr;
  if (depth !== 8) throw new Error(`profondeur non supportée : ${depth} (8 attendu)`);
  if (interlace !== 0) throw new Error('entrelacement non supporté');
  const channels = colorType === 2 ? 3 : colorType === 6 ? 4 : 0;
  if (!channels) throw new Error(`color type non supporté : ${colorType} (2=RGB ou 6=RGBA attendu)`);

  const raw = zlib.inflateSync(Buffer.concat(idat));
  const bpp = channels; // bytes per pixel
  const stride = width * bpp;
  const out = Buffer.alloc(height * stride);
  // unfilter
  let p = 0;
  for (let y = 0; y < height; y++) {
    if (p >= raw.length) throw new Error('données tronquées');
    const filter = raw[p++];
    const row = raw.slice(p, p + stride);
    p += stride;
    const outRow = out.slice(y * stride, (y + 1) * stride);
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? outRow[x - bpp] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
      let v = row[x];
      if (filter === 1) { /* Sub: v déjà relatif à a */ outRow[x] = (v + a) & 0xff; }
      else if (filter === 2) outRow[x] = (v + b) & 0xff;
      else if (filter === 3) outRow[x] = (v + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) {
        const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c);
        const pred = (pa <= pb && pa <= pc) ? a : (pb <= pc) ? b : c;
        outRow[x] = (v + pred) & 0xff;
      } else if (filter === 0) outRow[x] = v;
      else throw new Error(`filtre inconnu : ${filter}`);
      v = outRow[x];
    }
  }
  return { width, height, channels, data: out };
}

/** Average RGB of a small centered patch (default 3×3) — avoids edge antialiasing. */
function sampleAt(img, x, y, patch = 1) {
  const { width, height, channels, data } = img;
  const cx = Math.max(0, Math.min(width - 1, Math.round(x)));
  const cy = Math.max(0, Math.min(height - 1, Math.round(y)));
  let r = 0, g = 0, b = 0, n = 0;
  for (let dy = -patch; dy <= patch; dy++) {
    for (let dx = -patch; dx <= patch; dx++) {
      const px = Math.max(0, Math.min(width - 1, cx + dx));
      const py = Math.max(0, Math.min(height - 1, cy + dy));
      const i = (py * width + px) * channels;
      r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
    }
  }
  return { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n) };
}

const hex = ({ r, g, b }) => '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');

/** Dominant colors of a rect (quantized to /24 buckets, top N by count) — measured. */
function dominantColors(img, rect, maxStep = 6, topN = 5) {
  const { width, height, channels, data } = img;
  const x0 = Math.max(0, Math.round(rect.x)), y0 = Math.max(0, Math.round(rect.y));
  const x1 = Math.min(width, Math.round(rect.x + rect.w)), y1 = Math.min(height, Math.round(rect.y + rect.h));
  const counts = new Map();
  let samples = 0;
  for (let y = y0 + 2; y < y1 - 2; y += maxStep) {
    for (let x = x0 + 2; x < x1 - 2; x += maxStep) {
      const i = (y * width + x) * channels;
      const key = `${data[i] >> 4}_${data[i + 1] >> 4}_${data[i + 2] >> 4}`; // /16 buckets
      counts.set(key, (counts.get(key) || 0) + 1);
      samples++;
    }
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1]).slice(0, topN)
    .map(([key, count]) => {
      const [r, g, b] = key.split('_').map((v) => (parseInt(v, 10) << 4) + 8);
      return { hex: hex({ r, g, b }), coverage: Number((count / samples).toFixed(3)) };
    });
}

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

module.exports = { decode, sampleAt, hex, dominantColors, sha256 };
