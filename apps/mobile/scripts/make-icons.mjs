// Renders Worn's app icons from scratch: a paper hang tag, tilted a little,
// with a punched hole and an oxblood string. No image tools needed, so the
// mark can be tweaked here and rebuilt with `node scripts/make-icons.mjs`.
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { deflateSync } from "node:zlib";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "assets");
mkdirSync(out, { recursive: true });

const INK = [0x0f, 0x12, 0x16];
const PAPER = [0xfd, 0xfd, 0xfb];
const OXBLOOD = [0x7d, 0x1d, 0x2c];
const SOFT = [0x9a, 0x9c, 0xa0];
const WHITE = [0xff, 0xff, 0xff];

// ---- PNG encoding ---------------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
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

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---- Shapes as signed distance functions (negative inside) -----------------

const roundBox = (px, py, cx, cy, hw, hh, r) => {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
};
const circle = (px, py, cx, cy, r) => Math.hypot(px - cx, py - cy) - r;
const capsule = (px, py, ax, ay, bx, by, r) => {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const h = Math.min(1, Math.max(0, (pax * bax + pay * bay) / (bax * bax + bay * bay)));
  return Math.hypot(pax - bax * h, pay - bay * h) - r;
};
/** Half plane bounded by the line a→b; the outside is to the left of the direction of travel. */
const halfPlane = (px, py, ax, ay, bx, by) => {
  const nx = by - ay;
  const ny = ax - bx;
  const len = Math.hypot(nx, ny);
  return ((px - ax) * nx + (py - ay) * ny) / len;
};
const intersect = (...d) => Math.max(...d);
const subtract = (a, b) => Math.max(a, -b);

// ---- The mark --------------------------------------------------------------

/**
 * The tag in unit space: 1 unit = 1/1000 of the canvas, centred on (500, 500)
 * before rotation. Returns layers drawn bottom to top.
 */
function tagLayers({ paper, string, detail, scale = 1, tilt = -10, withString = true, withDetail = true, shift = 40 * scale }) {
  const w = 300 * scale;
  const h = 450 * scale;
  const top = 500 - h / 2;
  const chamfer = 95 * scale;
  const holeY = top + 92 * scale;
  const holeR = 30 * scale;
  const rad = (tilt * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  // The string reads as part of the mark, so the tag sits a little low to balance it.
  const rot = (x, y) => {
    const dx = x - 500;
    const dy = y - shift - 500;
    return [500 + dx * cos + dy * sin, 500 - dx * sin + dy * cos];
  };

  const body = (x, y) => {
    const [px, py] = rot(x, y);
    const box = roundBox(px, py, 500, 500, w / 2, h / 2, 26 * scale);
    const left = halfPlane(px, py, 500 - w / 2, top + chamfer, 500 - w / 2 + chamfer, top);
    const right = halfPlane(px, py, 500 + w / 2 - chamfer, top, 500 + w / 2, top + chamfer);
    return subtract(intersect(box, left, right), circle(px, py, 500, holeY, holeR));
  };

  const layers = [{ sdf: body, color: paper }];

  if (withDetail) {
    const rows = [
      [-0.32, 0.18, 0.34],
      [-0.32, 0.28, 0.16],
      [-0.32, 0.38, 0.26],
    ];
    layers.push({
      color: detail,
      sdf: (x, y) => {
        const [px, py] = rot(x, y);
        let d = Number.POSITIVE_INFINITY;
        // Printed rows on the tag.
        for (const [x0, y0, len] of rows) {
          const ax = 500 + x0 * w * 1.0;
          const ay = 500 + y0 * h;
          d = Math.min(d, capsule(px, py, ax, ay, ax + len * w * 1.5, ay, 9 * scale));
        }
        // The perforation, dashed.
        const py0 = 500 + 0.03 * h;
        const dash = 22 * scale;
        for (let i = 0; i < 7; i++) {
          const ax = 500 - w / 2 + 34 * scale + i * dash * 1.75;
          d = Math.min(d, capsule(px, py, ax, py0, ax + dash * 0.6, py0, 4.5 * scale));
        }
        return d;
      },
    });
  }

  if (withString) {
    layers.push({
      color: string,
      sdf: (x, y) => {
        const [px, py] = rot(x, y);
        const loop = capsule(px, py, 500, holeY, 500 + 70 * scale, top - 150 * scale, 9 * scale);
        const eyelet = Math.abs(circle(px, py, 500, holeY, holeR + 2 * scale)) - 6 * scale;
        return Math.min(loop, eyelet);
      },
    });
  }

  return layers;
}

// ---- Rasterizer ------------------------------------------------------------

function render(size, { background = null, corner = 0, layers }) {
  const buf = Buffer.alloc(size * size * 4);
  const unit = 1000 / size;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const ux = (x + 0.5) * unit;
      const uy = (y + 0.5) * unit;
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      if (background) {
        const cov = corner > 0 ? coverage(roundBox(ux, uy, 500, 500, 500, 500, corner), unit) : 1;
        [r, g, b] = background;
        a = cov;
      }
      for (const layer of layers) {
        const cov = coverage(layer.sdf(ux, uy), unit);
        if (cov <= 0) continue;
        const [lr, lg, lb] = layer.color;
        const outA = cov + a * (1 - cov);
        r = (lr * cov + r * a * (1 - cov)) / outA;
        g = (lg * cov + g * a * (1 - cov)) / outA;
        b = (lb * cov + b * a * (1 - cov)) / outA;
        a = outA;
      }
      const i = (y * size + x) * 4;
      buf[i] = Math.round(r);
      buf[i + 1] = Math.round(g);
      buf[i + 2] = Math.round(b);
      buf[i + 3] = Math.round(a * 255);
    }
  }
  return encodePng(size, size, buf);
}

/** Anti-aliased coverage from a distance in unit space. */
function coverage(d, unit) {
  return Math.min(1, Math.max(0, 0.5 - d / unit));
}

function write(name, png) {
  writeFileSync(join(out, name), png);
  console.log(`wrote assets/${name} (${png.length} bytes)`);
}

const full = tagLayers({ paper: PAPER, string: OXBLOOD, detail: SOFT });

// iOS and the store listing: opaque ink square, the OS rounds the corners.
write("icon.png", render(1024, { background: INK, layers: tagLayers({ paper: PAPER, string: OXBLOOD, detail: SOFT, scale: 1.08 }) }));
// Android adaptive foreground: the mark only, inside the 66% safe zone.
write(
  "adaptive-icon.png",
  render(1024, { layers: tagLayers({ paper: PAPER, string: OXBLOOD, detail: SOFT, scale: 0.86 }) }),
);
// Android 13 themed icons: one flat silhouette, the system tints it.
write(
  "adaptive-icon-monochrome.png",
  render(1024, {
    layers: tagLayers({ paper: WHITE, string: WHITE, detail: WHITE, scale: 0.86, withDetail: false }),
  }),
);
// Splash: the icon as a rounded tile, readable on white and on graphite.
write("splash-icon.png", render(512, { background: INK, corner: 220, layers: full }));
write("favicon.png", render(48, { background: INK, corner: 220, layers: tagLayers({ paper: PAPER, string: OXBLOOD, detail: SOFT, withDetail: false, scale: 1.25 }) }));
// Notification tray: white on transparent, no detail at 96px.
write(
  "notification-icon.png",
  render(96, {
    layers: tagLayers({ paper: WHITE, string: WHITE, detail: WHITE, withDetail: false, scale: 1.4, tilt: 0, withString: false }),
  }),
);
