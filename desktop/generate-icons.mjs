// Zero-dependency RGBA icon generator for Steklo Clipboard (1024x1024 PNG32).
// Renders a round sapphire-blue Windows Glass badge with a clipboard symbol and
// warm amber paste badge, matching the sidebar header logo.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function clamp(v, lo = 0, hi = 1) {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixRgb(c1, c2, t) {
  return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}

// Signed distance to a rounded rectangle centered at (cx, cy) with half-extents (hx, hy) and radius r
function sdRoundRect(px, py, cx, cy, hx, hy, r, angleRad = 0) {
  let dx = px - cx;
  let dy = py - cy;
  if (angleRad !== 0) {
    const c = Math.cos(-angleRad);
    const s = Math.sin(-angleRad);
    const rx = dx * c - dy * s;
    const ry = dx * s + dy * c;
    dx = rx;
    dy = ry;
  }
  const qx = Math.abs(dx) - (hx - r);
  const qy = Math.abs(dy) - (hy - r);
  const outDist = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inDist = Math.min(Math.max(qx, qy), 0);
  return outDist + inDist - r;
}

function sdCircle(px, py, cx, cy, r) {
  return Math.hypot(px - cx, py - cy) - r;
}

// Signed distance from point P to segment A->B
function sdSegment(px, py, ax, ay, bx, by) {
  const vx = bx - ax;
  const vy = by - ay;
  const wx = px - ax;
  const wy = py - ay;
  const h = clamp((wx * vx + wy * vy) / (vx * vx + vy * vy), 0, 1);
  return Math.hypot(wx - vx * h, wy - vy * h);
}

// Alpha coverage from signed distance (1.5px smooth anti-aliasing feather)
function aa(sd, feather = 1.4) {
  return clamp(0.5 - sd / feather, 0, 1);
}

// Blend straight source color [r,g,b] with opacity a over premultiplied accumulator [pr,pg,pb,pa]
function blendOver(dst, rgb, a) {
  if (a <= 0) return;
  const inv = 1 - a;
  dst[0] = dst[0] * inv + rgb[0] * a;
  dst[1] = dst[1] * inv + rgb[1] * a;
  dst[2] = dst[2] * inv + rgb[2] * a;
  dst[3] = dst[3] * inv + a;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePngRgba(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filter: None
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8-bit depth
  ihdr[9] = 6; // RGBA color type = 6 (required by Tauri bundler)
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function renderMasterIcon(size = 1024) {
  const s = size / 1024;
  const out = Buffer.alloc(size * size * 4);
  const acc = [0, 0, 0, 0];

  for (let y = 0; y < size; y++) {
    const py = (y + 0.5) / s;
    for (let x = 0; x < size; x++) {
      const px = (x + 0.5) / s;
      acc[0] = 0;
      acc[1] = 0;
      acc[2] = 0;
      acc[3] = 0;

      // 1. Round sapphire-blue badge background
      const dBadge = sdCircle(px, py, 512, 512, 468);
      if (dBadge < 2) {
        const radT = clamp(Math.hypot(px - 340, py - 260) / 760, 0, 1);
        const bgCol =
          radT < 0.48
            ? mixRgb([56, 189, 248], [29, 78, 216], radT / 0.48)
            : mixRgb([29, 78, 216], [11, 25, 48], (radT - 0.48) / 0.52);
        blendOver(acc, bgCol, aa(dBadge));

        // Inner specular glass rim
        const dRim = Math.abs(sdCircle(px, py, 512, 512, 456)) - 8;
        if (dRim < 2) {
          const rimT = clamp((px + py - 220) / 1400, 0, 1);
          const rimCol = mixRgb([186, 230, 253], [255, 184, 107], rimT);
          blendOver(acc, rimCol, aa(dRim) * 0.55);
        }
      }

      // 2. Tilted frosted back sheet
      const dBack = sdRoundRect(px, py, 468, 508, 206, 252, 76, -0.12);
      if (dBack < 2) {
        blendOver(acc, [125, 211, 252], aa(dBack) * 0.28);
        const dBackStroke = Math.abs(dBack) - 5.5;
        if (dBackStroke < 2) {
          blendOver(acc, [224, 242, 254], aa(dBackStroke) * 0.42);
        }
      }

      // 3. Main clipboard card body
      const dBoard = sdRoundRect(px, py, 512, 510, 210, 262, 80, 0);
      if (dBoard < 16) {
        // Soft drop shadow
        const dShadow = sdRoundRect(px, py, 512, 528, 212, 264, 82, 0);
        if (dShadow < 24 && dBoard > -2) {
          const sh = clamp(1 - (dShadow + 8) / 32, 0, 1);
          blendOver(acc, [5, 12, 26], sh * sh * 0.35);
        }
      }
      if (dBoard < 2) {
        const bt = clamp((py - 248) / 524, 0, 1);
        const boardCol = mixRgb([244, 250, 255], [196, 232, 253], bt);
        blendOver(acc, boardCol, aa(dBoard) * 0.96);
        const dBoardStroke = Math.abs(dBoard) - 6.5;
        if (dBoardStroke < 2) {
          blendOver(acc, [255, 255, 255], aa(dBoardStroke) * 0.9);
        }
      }

      // 4. Content lines inside clipboard
      const lines = [
        [512, 398, 134, 20, [15, 40, 71], 0.85],
        [490, 478, 112, 20, [29, 78, 216], 0.76],
        [466, 558, 88, 20, [2, 132, 199], 0.7],
        [444, 638, 66, 20, [14, 165, 233], 0.5],
      ];
      for (const [lx, ly, lhx, lhy, lcol, lop] of lines) {
        const dl = sdRoundRect(px, py, lx, ly, lhx, lhy, 20, 0);
        if (dl < 2) {
          blendOver(acc, lcol, aa(dl) * lop);
        }
      }

      // 5. Top amber clipboard clasp
      const dClaspOuter = sdRoundRect(px, py, 512, 240, 112, 50, 44, 0);
      if (dClaspOuter < 9) {
        blendOver(acc, [15, 35, 66], aa(dClaspOuter - 7));
      }
      if (dClaspOuter < 2) {
        const ct = clamp((py - 190) / 100, 0, 1);
        blendOver(acc, mixRgb([255, 224, 178], [245, 158, 11], ct), aa(dClaspOuter));
        const dHole = sdRoundRect(px, py, 512, 240, 50, 14, 14, 0);
        if (dHole < 2) {
          blendOver(acc, [15, 35, 66], aa(dHole) * 0.82);
        }
      }

      // 6. Bottom-right warm amber paste circle + arrow
      const dAmberRing = sdCircle(px, py, 706, 702, 122);
      if (dAmberRing < 2) {
        blendOver(acc, [11, 25, 48], aa(dAmberRing));
      }
      const dAmber = sdCircle(px, py, 706, 702, 102);
      if (dAmber < 2) {
        const at = clamp((px - 604 + py - 600) / 204, 0, 1);
        blendOver(acc, mixRgb([255, 214, 158], [245, 158, 11], at), aa(dAmber));

        // Downward arrow symbol inside badge
        const dStem = sdSegment(px, py, 706, 648, 706, 748) - 14.5;
        const dLeft = sdSegment(px, py, 662, 710, 706, 754) - 14.5;
        const dRight = sdSegment(px, py, 750, 710, 706, 754) - 14.5;
        const dArrow = Math.min(dStem, dLeft, dRight);
        if (dArrow < 2) {
          blendOver(acc, [11, 25, 48], aa(dArrow));
        }
      }

      const idx = (y * size + x) * 4;
      const a = clamp(acc[3], 0, 1);
      if (a > 0.0001) {
        out[idx] = Math.round(clamp(acc[0] / a, 0, 255));
        out[idx + 1] = Math.round(clamp(acc[1] / a, 0, 255));
        out[idx + 2] = Math.round(clamp(acc[2] / a, 0, 255));
        out[idx + 3] = Math.round(a * 255);
      }
    }
  }
  return encodePngRgba(size, size, out);
}

const outPath = path.join(__dirname, 'icon-1024.png');
const pngBuffer = renderMasterIcon(1024);
fs.writeFileSync(outPath, pngBuffer);
console.log(`Generated ${outPath} (${(pngBuffer.length / 1024).toFixed(1)} KB, 1024x1024 RGBA)`);
