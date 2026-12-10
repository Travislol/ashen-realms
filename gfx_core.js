'use strict';
// ================= 灰烬国度 · 图形核心（等距 2.5D） =================
const cv = $('cv'), ctx = cv.getContext('2d');
let VW = 0, VH = 0;
const RS = 2; // 预渲染精灵分辨率倍数
const R = {
  z: 1.5, ox: 0, oy: 0, mapRef: null, floor: null, walls: [], props: [], torches: [], parts: [], decals: [], weather: [],
  shake: 0, t: 0, dt: 0.016, last: performance.now(), spr: new Map(), style: 'dirt', amb: 0.8, light: null, lctx: null,
  hudBg: null, vign: null, floorCache: new Map(), seen: new WeakSet(),
};
function resize() { VW = innerWidth; VH = innerHeight; cv.width = VW; cv.height = VH; R.hudBg = null; R.vign = null; }
addEventListener('resize', resize); resize();

// ---------- 工具 ----------
function mkC(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
const _pc = new Map(), _cc = new Map();
function parseC(c) {
  let v = _pc.get(c); if (v) return v; v = [128, 128, 128];
  if (c[0] === '#') { const h = c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1, 7); const n = parseInt(h, 16); v = [n >> 16, (n >> 8) & 255, n & 255]; }
  else { const m = c.match(/[\d.]+/g); if (m) v = [+m[0], +m[1], +m[2]]; }
  _pc.set(c, v); return v;
}
function col(c, amt = 0, a = 1) {
  const k = c + '|' + amt + '|' + a; let s = _cc.get(k); if (s) return s;
  const [r, g, b] = parseC(c); const f = v => Math.max(0, Math.min(255, Math.round(v + amt)));
  s = `rgba(${f(r)},${f(g)},${f(b)},${a})`; if (_cc.size < 20000) _cc.set(k, s); return s;
}
function shade(c, amt) { return col(c, amt, 1); }
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
const lerp = (a, b, k) => a + (b - a) * k;
function lg(c, x0, y0, x1, y1, stops) { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function rg(c, x, y, r0, r1, stops) { const g = c.createRadialGradient(x, y, r0, x, y, r1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; }
function poly(c, pts, fill, stroke, lw) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
}
const OL = 'rgba(0,0,0,0.6)';

// ---------- 等距投影 ----------
function iso(x, y) { return [(x - y) * R.z + R.ox, (x + y) * 0.5 * R.z + R.oy]; }
function unIso(sx, sy) { const X = (sx - R.ox) / R.z, Y = (sy - R.oy) / R.z; return { x: Y + X / 2, y: Y - X / 2 }; }
function groundT(c) { c.setTransform(R.z, R.z / 2, -R.z, R.z / 2, R.ox, R.oy); }
function screenT(c) { c.setTransform(1, 0, 0, 1, 0, 0); }

// 等距方盒（原点在底面中心，w 沿世界x，d 沿世界y）
function isoBox(c, w, d, h, top, left, right, lw = 0.8) {
  const P = (x, y, z) => [x - y, (x + y) / 2 - z];
  const a = P(-w / 2, -d / 2, h), b = P(w / 2, -d / 2, h), cc = P(w / 2, d / 2, h), dd = P(-w / 2, d / 2, h);
  const b0 = P(w / 2, -d / 2, 0), c0 = P(w / 2, d / 2, 0), d0 = P(-w / 2, d / 2, 0);
  poly(c, [dd, cc, c0, d0], left, OL, lw); poly(c, [cc, b, b0, c0], right, OL, lw); poly(c, [a, b, cc, dd], top, OL, lw);
  return { a, b, cc, dd, b0, c0, d0 };
}

// ---------- 噪声与斑点 ----------
function noiseC(w, h, rng) {
  const c = mkC(w, h), g = c.getContext('2d'); const d = g.createImageData(c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) { const v = rng() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
}
const BLOT = new Map();
function blotSpr(c) {
  let s = BLOT.get(c); if (s) return s;
  if (BLOT.size > 96) BLOT.clear();
  s = document.createElement('canvas'); s.width = s.height = 128; const g = s.getContext('2d');
  g.fillStyle = rg(g, 64, 64, 0, 64, [col(c, 0, 1), col(c, 0, 0)]); g.fillRect(0, 0, 128, 128); BLOT.set(c, s); return s;
}
function blot(g, x, y, r, c, a) { if (r <= 0 || a <= 0) return; const ga = g.globalAlpha; g.globalAlpha = ga * Math.min(1, a); g.drawImage(blotSpr(c), x - r, y - r, r * 2, r * 2); g.globalAlpha = ga; }
function pebble(g, x, y, r, c, rng) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + r * 0.4, y + r * 0.4, r * 1.1, r * 0.8, 0, 0, 6.283); g.fill();
  g.fillStyle = col(c, rng() * 30 - 15); g.beginPath(); g.ellipse(x, y, r, r * 0.75, rng() * 3, 0, 6.283); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.3, 0, 0, 6.283); g.fill();
}
function tuft(g, x, y, rng, cols) {
  const n = 4 + Math.floor(rng() * 6); g.lineWidth = 1; g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rng() - 0.5) * 1.8, L = 3 + rng() * 6;
    g.strokeStyle = cols[Math.floor(rng() * cols.length)]; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.5 + 1, y + Math.sin(a) * L * 0.5, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke();
  }
}

// ---------- 区域风格 ----------
function styleOf(m, act) {
  if (m.kind === 'town') return 'town';
  if (m.kind === 'dungeon') return 'slab';
  return ['dirt', 'sand', 'jungle', 'hell', 'snow'][act];
}
const AMB = { slab: 0.93, dirt: 0.8, sand: 0.58, jungle: 0.84, hell: 0.82, snow: 0.64, town: 0.32 };


// ---------- 地面烘焙（分块高清） ----------
const FS = 2;            // 地面纹理：每世界单位像素
const CHT = 8;           // 每块瓦片数
const CHW = CHT * 32;    // 每块世界尺寸
function tileRng(seed, tx, ty, pass) { return mulberry32((seed ^ Math.imul(tx + 1013, 73856093) ^ Math.imul(ty + 7919, 19349663) ^ Math.imul(pass + 1, 83492791)) >>> 0); }
function floorInfo(m, style, seed, act) {
  if (m._fi && m._fi.style === style && m._fi.seed === seed) return m._fi;
  const rng = mulberry32(seed);
  const fi = { style, seed, act, chunks: new Map() };
  fi.n1 = noiseC(Math.ceil(m.w / 4) + 1, Math.ceil(m.h / 4) + 1, rng);
  fi.n2 = noiseC(m.w, m.h, rng);
  fi.n3 = noiseC(m.w * 6, m.h * 6, rng);
  fi.n4 = noiseC(m.w * 14, m.h * 14, rng);
  if (style === 'slab') {
    const L = new Uint8Array(m.w * m.h);
    for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
      const i = ty * m.w + tx; if (m.t[i] !== 0 || L[i]) continue;
      if (rng() < 0.25 && tx + 1 < m.w && ty + 1 < m.h && [i + 1, i + m.w, i + m.w + 1].every(j => m.t[j] === 0 && !L[j])) { L[i] = 2; L[i + 1] = L[i + m.w] = L[i + m.w + 1] = 3; }
      else L[i] = 1;
    }
    fi.slab = L;
  }
  m._fi = fi; return fi;
}
function bakeChunk(m, fi, cx, cy) {
  const style = fi.style, act = fi.act, seed = fi.seed, S = 32;
  const x0 = cx * CHW - 1, y0 = cy * CHW - 1, CW = CHW + 2;
  const c = mkC(CW * FS, CW * FS), g = c.getContext('2d');
  g.setTransform(FS, 0, 0, FS, -x0 * FS, -y0 * FS);
  const pal = m.pal, base = style === 'town' ? pal.town : pal.floor, W = m.w * S, H = m.h * S;
  const isF = (tx, ty) => tx >= 0 && ty >= 0 && tx < m.w && ty < m.h && m.t[ty * m.w + tx] === 0;
  const fl = (px, py) => isF(Math.floor(px / S), Math.floor(py / S));
  const t0x = cx * CHT - 3, t1x = cx * CHT + CHT + 3, t0y = cy * CHT - 3, t1y = cy * CHT + CHT + 3;
  let rng = Math.random;
  // pass: 每瓦片独立种子，跨块无缝
  const each = (pass, k, fn, nearWall) => {
    const rate = 1024 / k;
    for (let ty = t0y; ty < t1y; ty++) for (let tx = t0x; tx < t1x; tx++) {
      if (!isF(tx, ty)) continue;
      if (nearWall && !D8.some(([dx, dy]) => !isF(tx + dx, ty + dy))) continue;
      rng = tileRng(seed, tx, ty, pass);
      const n = Math.floor(rate) + (rng() < rate % 1 ? 1 : 0);
      for (let i = 0; i < n; i++) { const x = tx * S + rng() * S, y = ty * S + rng() * S; fn(x, y, rng); }
    }
  };
  g.fillStyle = base; g.fillRect(x0, y0, CW, CW);
  g.imageSmoothingEnabled = true; g.globalCompositeOperation = 'overlay';
  g.globalAlpha = 0.55; g.drawImage(fi.n1, 0, 0, W, H);
  g.globalAlpha = 0.35; g.drawImage(fi.n2, 0, 0, W, H);
  g.globalAlpha = 0.26; g.drawImage(fi.n3, 0, 0, W, H);
  g.globalAlpha = 0.16; g.drawImage(fi.n4, 0, 0, W, H);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  const crack = (x, y, len, a, w) => { g.strokeStyle = `rgba(0,0,0,${a})`; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let ang = rng() * 6.283; for (let k = 0; k < len; k++) { ang += (rng() - 0.5) * 1.4; x += Math.cos(ang) * (2 + rng() * 4); y += Math.sin(ang) * (2 + rng() * 4); g.lineTo(x, y); } g.stroke(); };
  const leaf = (x, y, c1) => { g.fillStyle = col(c1, rng() * 40 - 20, 0.85); g.save(); g.translate(x, y); g.rotate(rng() * 6.283); g.beginPath(); g.ellipse(0, 0, 1.8 + rng(), 0.8, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(-1.8, 0); g.lineTo(1.8, 0); g.stroke(); g.restore(); };
  if (style === 'slab') {
    for (let ty = t0y; ty < t1y; ty++) for (let tx = t0x; tx < t1x; tx++) {
      if (!isF(tx, ty)) continue; const i = ty * m.w + tx, L = fi.slab[i]; if (L === 3 || !L) continue;
      rng = tileRng(seed, tx, ty, 99);
      const s = L === 2 ? 2 : 1, x = tx * S, y = ty * S, w = s * S; const tone = rng() * 34 - 17;
      g.fillStyle = col(base, tone, 0.6); g.fillRect(x + 1, y + 1, w - 2, w - 2);
      g.fillStyle = lg(g, x, y, x + w, y + w, ['rgba(255,255,255,0.08)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.18)']); g.fillRect(x + 1, y + 1, w - 2, w - 2);
      g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(x + 1, y + 1, w - 2, 1.2); g.fillRect(x + 1, y + 1, 1.2, w - 2);
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x + 1, y + w - 2.2, w - 2, 1.2); g.fillRect(x + w - 2.2, y + 1, 1.2, w - 2);
      g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(x, y, w, 1); g.fillRect(x, y, 1, w);
      for (let k = 0; k < 3; k++) blot(g, x + rng() * w, y + rng() * w, 3 + rng() * 6, rng() < 0.6 ? '#000000' : '#ffffff', 0.06);
      if (rng() < 0.2) crack(x + rng() * w, y + rng() * w, 4 + rng() * 5, 0.5, 0.5);
      if (rng() < 0.08) { const cx2 = x + 4 + rng() * (w - 8), cy2 = y + 4 + rng() * (w - 8); for (let k = 0; k < 4; k++) { g.fillStyle = col(base, -30 - rng() * 20); g.beginPath(); g.moveTo(cx2, cy2); g.lineTo(cx2 + (rng() - 0.5) * 8, cy2 + (rng() - 0.5) * 8); g.lineTo(cx2 + (rng() - 0.5) * 8, cy2 + (rng() - 0.5) * 8); g.fill(); } }
      if (rng() < 0.035) blot(g, x + w / 2, y + w / 2, 10 + rng() * 12, '#3a0404', 0.45);
      if (rng() < 0.03) { g.fillStyle = 'rgba(10,14,18,0.55)'; g.beginPath(); g.ellipse(x + w / 2, y + w / 2, 6 + rng() * 6, 3 + rng() * 3, rng() * 3, 0, 6.283); g.fill(); g.fillStyle = 'rgba(200,220,255,0.12)'; g.beginPath(); g.ellipse(x + w / 2 - 2, y + w / 2 - 1, 3, 1, 0.3, 0, 6.283); g.fill(); }
      if (act === 2 && rng() < 0.15) blot(g, x + rng() * w, y + rng() * w, 8 + rng() * 10, '#3a5a20', 0.3);
    }
    each(1, 1600, (x, y) => pebble(g, x, y, 0.5 + rng() * 1.2, shade(base, 10), rng));
    each(2, 700, (x, y) => { for (let k = 0; k < 5; k++) pebble(g, x + (rng() - 0.5) * 10, y + (rng() - 0.5) * 10, 0.6 + rng() * 1.8, shade(base, 5), rng); }, true);
    each(3, 6000, (x, y) => { g.strokeStyle = 'rgba(220,210,190,0.55)'; g.lineWidth = 0.6; const a = rng() * 3, L = 2 + rng() * 2.5; g.beginPath(); g.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); });
  } else if (style === 'dirt' || style === 'town') {
    each(1, 1300, (x, y) => blot(g, x, y, 4 + rng() * 16, rng() < 0.55 ? '#000000' : '#c8b088', 0.05 + rng() * 0.1));
    each(2, 2200, (x, y) => crack(x, y, 3 + rng() * 5, 0.28, 0.45));
    each(3, 1800, (x, y) => pebble(g, x, y, 0.6 + rng() * 2.4, '#8a8070', rng));
    each(4, 260, (x, y) => pebble(g, x, y, 0.4 + rng() * 0.8, '#8a8070', rng));
    each(5, style === 'town' ? 5000 : 1500, (x, y) => tuft(g, x, y, rng, ['#5f6a2c', '#7a7040', '#4c5424', '#8a7a48', '#6a6030']));
    each(6, 3000, (x, y) => { for (let k = 0; k < 4; k++) leaf(x + (rng() - 0.5) * 8, y + (rng() - 0.5) * 8, rng() < 0.5 ? '#6a4a24' : '#5a5028'); });
    each(7, 700, (x, y) => { for (let k = 0; k < 6; k++) pebble(g, x + (rng() - 0.5) * 12, y + (rng() - 0.5) * 12, 0.8 + rng() * 2.6, '#7a7266', rng); }, true);
    if (style === 'dirt') each(8, 20000, (x, y) => { g.fillStyle = 'rgba(12,10,6,0.55)'; g.beginPath(); g.ellipse(x, y, 5 + rng() * 7, 2.6 + rng() * 3, rng() * 3, 0, 6.283); g.fill(); g.fillStyle = 'rgba(180,190,200,0.12)'; g.beginPath(); g.ellipse(x - 1.5, y - 1, 2.6, 0.8, 0.2, 0, 6.283); g.fill(); });
    if (style === 'town') {
      const cxm = W / 2, cym = H / 2;
      // 两遍：先铺灰缝底，再铺石块（错缝排列，边缘渐稀）
      for (const pass of [0, 1]) for (let ty = t0y; ty < t1y; ty++) for (let tx = t0x; tx < t1x; tx++) {
        if (!isF(tx, ty)) continue; rng = tileRng(seed, tx, ty, 50);
        for (let yy = 0; yy < 32; yy += 8) for (let xx = 0; xx < 32; xx += 8) {
          const x = tx * S + xx + ((ty * 4 + yy / 8) % 2) * 4, y = ty * S + yy;
          const dx = (x - cxm) / (W * 0.36), dy = (y - cym) / (H * 0.34), d2 = dx * dx + dy * dy, cut = 1 - rng() * 0.15;
          const jx = x + (rng() - 0.5) * 1.5, jy = y + (rng() - 0.5) * 1.5, tone = rng() * 36 - 22;
          if (d2 > cut) continue;
          if (typeof townCobble === 'function') { townCobble(g, jx, jy, tileRng(seed, tx * 4 + xx / 8, ty * 4 + yy / 8, 51), d2, tone, pass, tx * 4 + xx / 8, ty * 4 + yy / 8); continue; }
          if (pass === 0) continue;
          g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(jx + 4.3, jy + 4.3, 3.9, 3.6, 0, 0, 6.283); g.fill();
          g.fillStyle = lg(g, jx, jy, jx + 7, jy + 7, [col('#8a837a', tone + 20), col('#77706a', tone), col('#5a544e', tone)]); g.beginPath(); g.ellipse(jx + 3.8, jy + 3.8, 3.6, 3.3, rng(), 0, 6.283); g.fill();
          g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.ellipse(jx + 2.8, jy + 2.6, 1.6, 0.9, -0.6, 0, 6.283); g.fill();
        }
      }
    }
  } else if (style === 'sand') {
    each(1, 300, (x, y) => {
      const L = 30 + rng() * 50, ph = rng() * 6;
      for (const [off, cc] of [[0, 'rgba(255,245,215,0.12)'], [1.8, 'rgba(60,40,10,0.12)']]) {
        g.strokeStyle = cc; g.lineWidth = 1.2; g.beginPath();
        for (let k = 0; k <= L; k += 4) { const yy = y + off + Math.sin(k / 14 + ph) * 2; k ? g.lineTo(x + k - L / 2, yy) : g.moveTo(x + k - L / 2, yy); } g.stroke();
      }
    });
    each(2, 1600, (x, y) => blot(g, x, y, 6 + rng() * 20, rng() < 0.5 ? '#5a4020' : '#fff0c8', 0.06 + rng() * 0.08));
    each(3, 5000, (x, y) => pebble(g, x, y, 1 + rng() * 3, '#9a8058', rng));
    each(4, 220, (x, y) => { g.fillStyle = rng() < 0.5 ? 'rgba(255,240,210,0.35)' : 'rgba(80,60,30,0.3)'; g.fillRect(x, y, 0.6, 0.6); });
    each(5, 9000, (x, y) => { for (let k = 0; k < 7; k++) pebble(g, x + (rng() - 0.5) * 14, y + (rng() - 0.5) * 14, 1 + rng() * 3, '#8a7050', rng); });
    each(6, 700, (x, y) => { for (let k = 0; k < 4; k++) pebble(g, x + (rng() - 0.5) * 10, y + (rng() - 0.5) * 10, 1 + rng() * 2.4, '#8a7050', rng); }, true);
  } else if (style === 'jungle') {
    each(1, 1200, (x, y) => blot(g, x, y, 5 + rng() * 18, '#000000', 0.12 + rng() * 0.1));
    each(2, 2200, (x, y) => blot(g, x, y, 8 + rng() * 20, rng() < 0.6 ? '#3a6a1c' : '#5a8a2a', 0.18 + rng() * 0.15));
    each(3, 500, (x, y) => tuft(g, x, y, rng, ['#3e7a24', '#5a9a30', '#2a5a1a', '#6aaa3a']));
    each(4, 420, (x, y) => leaf(x, y, rng() < 0.5 ? '#3a6a20' : '#6a6a28'));
    each(5, 9000, (x, y) => { g.strokeStyle = '#3a2a16'; g.lineWidth = 1.4 + rng(); g.beginPath(); g.moveTo(x, y); let a = rng() * 6.283; let px = x, py = y; for (let k = 0; k < 6; k++) { a += (rng() - 0.5) * 0.8; px += Math.cos(a) * 5; py += Math.sin(a) * 5; g.lineTo(px, py); } g.stroke(); g.strokeStyle = 'rgba(150,120,80,0.3)'; g.lineWidth = 0.4; g.stroke(); });
    each(6, 26000, (x, y) => {
      const rx = 12 + rng() * 18, ry = rx * (0.5 + rng() * 0.3);
      g.fillStyle = 'rgba(10,30,25,0.7)'; g.beginPath(); g.ellipse(x, y, rx, ry, rng() * 3, 0, 6.283); g.fill();
      g.strokeStyle = 'rgba(120,180,160,0.25)'; g.lineWidth = 0.8; g.stroke();
      g.fillStyle = 'rgba(200,240,230,0.15)'; g.beginPath(); g.ellipse(x - rx * 0.3, y - ry * 0.3, rx * 0.35, ry * 0.2, 0, 0, 6.283); g.fill();
      for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(70,130,50,0.8)'; g.beginPath(); g.ellipse(x + (rng() - 0.5) * rx, y + (rng() - 0.5) * ry, 2.4, 1.6, rng() * 3, 0, 6.283); g.fill(); }
    });
  } else if (style === 'hell') {
    each(1, 1400, (x, y) => blot(g, x, y, 5 + rng() * 18, rng() < 0.6 ? '#000000' : '#6a2010', 0.12 + rng() * 0.12));
    each(2, 5000, (x, y) => {
      const glow = rng() < 0.4; const pts = [[x, y]];
      for (let k = 0; k < 5 + rng() * 6; k++) { x += (rng() - 0.5) * 18; y += (rng() - 0.5) * 18; pts.push([x, y]); }
      g.beginPath(); pts.forEach(([a, b], k) => k ? g.lineTo(a, b) : g.moveTo(a, b));
      g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = 2.6; g.stroke();
      if (glow) { g.shadowColor = '#ff4000'; g.shadowBlur = 6; g.strokeStyle = '#ff6a14'; g.lineWidth = 1; g.stroke(); g.shadowBlur = 0; g.strokeStyle = '#ffd080'; g.lineWidth = 0.35; g.stroke(); }
    });
    each(3, 2500, (x, y) => pebble(g, x, y, 1 + rng() * 2.5, '#3a2a26', rng));
    each(4, 1200, (x, y) => crack(x, y, 3 + rng() * 4, 0.45, 0.5));
    each(5, 700, (x, y) => { for (let k = 0; k < 5; k++) pebble(g, x + (rng() - 0.5) * 12, y + (rng() - 0.5) * 12, 1 + rng() * 2.8, '#2a201e', rng); }, true);
    each(6, 40000, (x, y) => { const blob = (r, f) => { g.fillStyle = f; g.beginPath(); for (let k = 0; k < 9; k++) { const an = k / 9 * 6.283, rr = r * (0.6 + rng() * 0.6); g.lineTo(x + Math.cos(an) * rr * 1.5, y + Math.sin(an) * rr); } g.closePath(); g.fill(); }; blot(g, x, y, 22, '#ff5010', 0.22); blot(g, x, y, 10, '#ff8020', 0.35); blot(g, x, y, 5, '#ffd080', 0.4); blot(g, x, y, 3, '#ffffff', 0.2); blob(8, 'rgba(26,8,6,0.35)'); });
  } else if (style === 'snow') {
    each(1, 1200, (x, y) => blot(g, x, y, 6 + rng() * 20, rng() < 0.55 ? '#ffffff' : '#6a80a0', 0.12 + rng() * 0.12));
    each(2, 22000, (x, y) => {
      const rx = 14 + rng() * 26, ry = rx * 0.55;
      g.fillStyle = 'rgba(190,225,255,0.35)'; g.beginPath(); g.ellipse(x, y, rx, ry, rng() * 3, 0, 6.283); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - rx * 0.5, y); g.lineTo(x + rx * 0.3, y - ry * 0.4); g.stroke();
    });
    each(3, 9000, (x, y) => { pebble(g, x, y, 1.5 + rng() * 3, '#4a5058', rng); g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(x - 0.5, y - 1, 2, 1, 0, 0, 6.283); g.fill(); });
    each(4, 900, (x, y) => { g.fillStyle = 'rgba(80,110,150,0.18)'; g.beginPath(); g.ellipse(x, y, 4 + rng() * 6, 2 + rng() * 3, rng() * 3, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.ellipse(x - 1, y - 1, 3, 1.2, rng() * 3, 0, 6.283); g.fill(); });
    each(5, 180, (x, y) => { g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(x, y, 0.5, 0.5); });
    each(6, 4000, (x, y) => tuft(g, x, y, rng, ['#6a7060', '#8a8a78', '#5a6050']));
  }
  if (typeof bakeExtra === 'function') bakeExtra(g, style, each, base, act);
  // 墙脚环境光遮蔽
  for (let ty = t0y + 2; ty < t1y - 2; ty++) for (let tx = t0x + 2; tx < t1x - 2; tx++) {
    if (!isF(tx, ty)) continue; const x = tx * S, y = ty * S;
    const sol = (dx, dy) => !isF(tx + dx, ty + dy);
    const A = 0.66, D = 20;
    if (sol(-1, 0)) { g.fillStyle = lg(g, x, 0, x + D, 0, [`rgba(0,0,0,${A})`, 'rgba(0,0,0,0)']); g.fillRect(x, y, D, S); }
    if (sol(1, 0)) { g.fillStyle = lg(g, x + S, 0, x + S - D, 0, [`rgba(0,0,0,${A})`, 'rgba(0,0,0,0)']); g.fillRect(x + S - D, y, D, S); }
    if (sol(0, -1)) { g.fillStyle = lg(g, 0, y, 0, y + D, [`rgba(0,0,0,${A})`, 'rgba(0,0,0,0)']); g.fillRect(x, y, S, D); }
    if (sol(0, 1)) { g.fillStyle = lg(g, 0, y + S, 0, y + S - D, [`rgba(0,0,0,${A})`, 'rgba(0,0,0,0)']); g.fillRect(x, y + S - D, S, D); }
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (sol(dx, dy) && !sol(dx, 0) && !sol(0, dy)) { const px = dx < 0 ? x : x + S, py = dy < 0 ? y : y + S; g.fillStyle = rg(g, px, py, 0, D, [`rgba(0,0,0,${A})`, 'rgba(0,0,0,0)']); g.fillRect(px - D, py - D, D * 2, D * 2); }
  }
  g.fillStyle = '#050404';
  for (let ty = t0y; ty < t1y; ty++) for (let tx = t0x; tx < t1x; tx++) if (!isF(tx, ty)) g.fillRect(tx * S, ty * S, S, S);
  return c;
}
// 绘制可见地面块（在 groundT 变换下调用）
function drawFloorChunks(m, minX, minY, maxX, maxY) {
  const fi = R.fi; if (!fi) return;
  const ncx = Math.ceil(m.w / CHT), ncy = Math.ceil(m.h / CHT);
  const c0x = Math.max(0, Math.floor(minX / CHW)), c1x = Math.min(ncx - 1, Math.floor(maxX / CHW));
  const c0y = Math.max(0, Math.floor(minY / CHW)), c1y = Math.min(ncy - 1, Math.floor(maxY / CHW));
  let baked = 0;
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
    const key = cy * 1000 + cx; let ch = fi.chunks.get(key);
    if (!ch) { ch = bakeChunk(m, fi, cx, cy); baked++; }
    else fi.chunks.delete(key);
    fi.chunks.set(key, ch);
    ctx.drawImage(ch, cx * CHW - 1, cy * CHW - 1, CHW + 2, CHW + 2);
  }
  // 预烘焙周围一圈
  if (!baked) {
    outer: for (let cy = c0y - 1; cy <= c1y + 1; cy++) for (let cx = c0x - 1; cx <= c1x + 1; cx++) {
      if (cx < 0 || cy < 0 || cx >= ncx || cy >= ncy) continue; const key = cy * 1000 + cx;
      if (!fi.chunks.has(key)) { fi.chunks.set(key, bakeChunk(m, fi, cx, cy)); break outer; }
    }
  }
  const cap = Math.max(26, (c1x - c0x + 3) * (c1y - c0y + 3) + 4);
  while (fi.chunks.size > cap) { const k = fi.chunks.keys().next().value, ch = fi.chunks.get(k); fi.chunks.delete(k); if (ch) ch.width = ch.height = 0; }
}

// ---------- 墙体精灵 ----------
// 返回 {c, h, T}：c 宽 64，高 32+h+T（T 为顶部额外留白）
function faceXf(g, side, T) { if (side === 'L') g.setTransform(RS, 0.5 * RS, 0, RS, 0, (16 + T) * RS); else g.setTransform(RS, -0.5 * RS, 0, RS, 32 * RS, (32 + T) * RS); }
const STYLE_ROCK = {
  dirt: { face: '#4a4236', top: '#4a4a30', cover: ['#5a6030', '#6a6a38', '#4a5028'] },
  jungle: { face: '#2e3a26', top: '#24401c', cover: ['#2e6a20', '#3e8a2a', '#1e4a16'], vines: 1 },
  sand: { face: '#8a6a44', top: '#a88a5a', cover: ['#c0a070', '#b09060'], bands: 1 },
  hell: { face: '#2a1a16', top: '#3a2018', cover: ['#4a2818', '#2a1410'], lava: 1 },
  snow: { face: '#5a6878', top: '#dce8f4', cover: ['#ffffff', '#e8f0fa', '#c8d8ea'], snow: 1 },
};
function rockFaceTex(g, w, h, base, rng, st) {
  g.fillStyle = base; g.fillRect(-4, -12, w + 8, h + 16);
  if (st.bands) {
    let v = -10; while (v < h) { const bh = 3 + rng() * 6; g.fillStyle = col(base, rng() * 40 - 20); g.beginPath(); g.moveTo(-4, v); for (let u = -4; u <= w + 4; u += 4) g.lineTo(u, v + Math.sin(u * 0.3 + v) * 0.8); g.lineTo(w + 4, v + bh); g.lineTo(-4, v + bh); g.fill(); g.fillStyle = 'rgba(255,240,200,0.12)'; g.fillRect(-4, v, w + 8, 0.7); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-4, v + bh - 0.7, w + 8, 0.7); v += bh; }
  }
  let v = -10;
  while (v < h + 4) {
    const rh = 6 + rng() * 10; let u = -6 - rng() * 6;
    while (u < w + 4) {
      const bw = 7 + rng() * 13;
      const pts = [[u + rng() * 2, v + rng() * 2], [u + bw * 0.5, v - rng() * 2], [u + bw - rng() * 2, v + rng() * 2], [u + bw + rng() * 1.5, v + rh * 0.6], [u + bw - rng() * 2, v + rh], [u + bw * 0.4, v + rh + rng() * 1.5], [u + rng() * 2, v + rh - rng()]];
      const tone = rng() * 34 - 16;
      g.globalAlpha = st.bands ? 0.55 : 1;
      g.fillStyle = lg(g, u, v, u + bw * 0.4, v + rh, [col(base, tone + 26), col(base, tone), col(base, tone - 30)]);
      g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = `rgba(255,255,255,${0.1 + rng() * 0.1})`; g.lineWidth = 0.7; g.beginPath(); g.moveTo(pts[6][0], pts[6][1]); g.lineTo(pts[0][0], pts[0][1]); g.lineTo(pts[1][0], pts[1][1]); g.lineTo(pts[2][0], pts[2][1]); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(pts[3][0], pts[3][1]); g.lineTo(pts[4][0], pts[4][1]); g.lineTo(pts[5][0], pts[5][1]); g.lineTo(pts[6][0], pts[6][1]); g.stroke();
      if (st.snow && rng() < 0.75) { g.fillStyle = 'rgba(245,250,255,0.92)'; g.beginPath(); g.moveTo(pts[0][0], pts[0][1] + 0.4); g.quadraticCurveTo(pts[1][0], pts[1][1] - 1.2, pts[2][0], pts[2][1] + 0.4); g.quadraticCurveTo(pts[1][0], pts[1][1] + 1.8, pts[0][0], pts[0][1] + 0.4); g.fill(); }
      if (st.lava && rng() < 0.3) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,90,20,0.75)'; g.lineWidth = 0.8; g.shadowColor = '#ff5010'; g.shadowBlur = 4; g.beginPath(); g.moveTo(pts[3][0], pts[3][1]); g.lineTo(pts[4][0], pts[4][1]); g.lineTo(pts[5][0], pts[5][1]); g.stroke(); g.restore(); }
      if (rng() < 0.15) { g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.5; g.beginPath(); let cx = u + bw * rng(), cy = v + rh * rng(); g.moveTo(cx, cy); for (let k = 0; k < 3; k++) { cx += (rng() - 0.5) * 6; cy += rng() * 4; g.lineTo(cx, cy); } g.stroke(); }
      u += bw;
    }
    v += rh;
  }
  if (st.vines) {
    for (let i = 0; i < 4; i++) { const u = rng() * w, L = 10 + rng() * h * 0.7; g.strokeStyle = '#1e4a14'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(u, -2); g.quadraticCurveTo(u + (rng() - 0.5) * 6, L / 2, u + (rng() - 0.5) * 4, L); g.stroke(); for (let k = 0; k < L; k += 3) { g.fillStyle = col('#3a7a28', rng() * 40 - 20); g.beginPath(); g.ellipse(u + (rng() - 0.5) * 3, k, 1.6, 0.9, rng() * 3, 0, 6.283); g.fill(); } }
    for (let i = 0; i < 6; i++) blot(g, rng() * w, rng() * h * 0.5, 4 + rng() * 6, '#2e6a20', 0.5);
  }
  if (st.snow) { for (let i = 0; i < 3; i++) { const u = 3 + rng() * (w - 6); g.fillStyle = 'rgba(220,240,255,0.85)'; g.beginPath(); g.moveTo(u - 1, -1); g.lineTo(u, 3 + rng() * 6); g.lineTo(u + 1, -1); g.fill(); } }
  // 竖向明暗：顶亮底暗
  g.fillStyle = lg(g, 0, -8, 0, h, ['rgba(255,240,220,0.12)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.25)', 'rgba(0,0,0,0.7)']); g.fillRect(-4, -12, w + 8, h + 16);
}
function makeRockWall(style, rng, mask) {
  const st = STYLE_ROCK[style] || STYLE_ROCK.dirt;
  const h = 54, T = 12;
  const c = mkC(64 * RS, (32 + h + T) * RS), g = c.getContext('2d');
  g.setTransform(RS, 0, 0, RS, 0, 0);
  // 顶面轮廓（四边带起伏）
  const prof = (x0, y0, x1, y1, n, amp) => { const p = []; for (let i = 0; i <= n; i++) { const k = i / n; p.push([lerp(x0, x1, k) + (i && i < n ? (rng() - 0.5) * 2 : 0), lerp(y0, y1, k) - (i && i < n ? rng() * amp : 0)]); } return p; };
  const Lp = [0, 16 + T], Bp = [32, 32 + T], Rp = [64, 16 + T], Tp = [32, T];
  const fl = prof(Lp[0], Lp[1], Bp[0], Bp[1], 6, mask & 1 ? 3.5 : 0), fr = prof(Bp[0], Bp[1], Rp[0], Rp[1], 6, mask & 2 ? 3.5 : 0);
  const br = prof(Rp[0], Rp[1], Tp[0], Tp[1], 5, 0), bl = prof(Tp[0], Tp[1], Lp[0], Lp[1], 5, 0);
  const jx = () => 0;
  // 左面
  const faceL = () => { g.beginPath(); fl.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.lineTo(32, 32 + T + h); g.lineTo(16 + jx(), 24 + T + h); g.lineTo(0, 16 + T + h); for (let k = 1; k < 4; k++) g.lineTo(jx() - 1, 16 + T + h - h * k / 4); g.closePath(); };
  const faceR = () => { g.beginPath(); fr.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let k = 1; k < 4; k++) g.lineTo(64 + jx() + 1, 16 + T + h * k / 4); g.lineTo(64, 16 + T + h); g.lineTo(48 + jx(), 24 + T + h); g.lineTo(32, 32 + T + h); g.closePath(); };
  g.save(); faceL(); g.clip(); faceXf(g, 'L', T); rockFaceTex(g, 32, h, shade(st.face, 6), rng, st); g.restore();
  g.save(); faceR(); g.clip(); faceXf(g, 'R', T); rockFaceTex(g, 32, h, shade(st.face, -30), rng, st); g.setTransform(RS, 0, 0, RS, 0, 0); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, 0, 64, 32 + h + T); g.restore();
  g.setTransform(RS, 0, 0, RS, 0, 0);
  // 中缝阴影
  
  // 顶面
  const top = () => { g.beginPath(); [...fl, ...fr.slice(1), ...br.slice(1), ...bl.slice(1)].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  top(); g.fillStyle = st.top; g.fill(); g.strokeStyle = st.top; g.lineWidth = 1.6; g.stroke();
  g.save(); top(); g.clip();
  for (let i = 0; i < 14; i++) blot(g, rng() * 64, T + rng() * 32, 3 + rng() * 6, rng() < 0.5 ? '#000000' : '#ffffff', 0.12);
  for (let i = 0; i < 22; i++) { const x = 8 + rng() * 48, y = T + 6 + rng() * 20; g.fillStyle = col(st.cover[Math.floor(rng() * st.cover.length)], rng() * 16 - 8, st.snow ? 0.9 : 0.45); g.beginPath(); g.ellipse(x, y, 2 + rng() * 4, 1 + rng() * 2, rng() * 3, 0, 6.283); g.fill(); }
  if (!st.snow && !st.bands && !st.lava) for (let i = 0; i < 10; i++) tuft(g, 6 + rng() * 52, T + 8 + rng() * 18, rng, st.cover);
  if (st.lava) for (let i = 0; i < 3; i++) { const x = 14 + rng() * 36, y = T + 10 + rng() * 12; g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, x, y, 0, 5, ['rgba(255,140,40,0.8)', 'rgba(255,60,0,0)']); g.beginPath(); g.arc(x, y, 5, 0, 6.283); g.fill(); g.restore(); }
  g.restore();
  // 顶部突起岩块
  const nb = mask && !st.bands && rng() < 0.3 ? 1 : 0;
  for (let i = 0; i < nb; i++) {
    const x = 14 + rng() * 36, y = T + 10 + rng() * 12, r = 4 + rng() * 6, hh = r * (0.8 + rng() * 0.6);
    const pts = []; for (let k = 0; k <= 8; k++) { const a = Math.PI + k / 8 * Math.PI; pts.push([x + Math.cos(a) * r * (0.8 + rng() * 0.3), y + Math.sin(a) * hh * (0.8 + rng() * 0.3)]); }
    pts.push([x + r, y + 2]); pts.push([x - r, y + 2]);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x + 1, y + 2, r * 1.1, r * 0.4, 0, 0, 6.283); g.fill();
    poly(g, pts, lg(g, x - r, y - hh, x + r, y, [shade(st.face, 50), shade(st.face, 10), shade(st.face, -40)]), 'rgba(0,0,0,0.5)', 0.6);
    if (st.snow) { g.fillStyle = 'rgba(245,250,255,0.95)'; g.beginPath(); g.moveTo(pts[1][0], pts[1][1] + 1); for (let k = 2; k < 8; k++) g.lineTo(pts[k][0], pts[k][1]); g.quadraticCurveTo(x, y - hh * 0.3, pts[1][0], pts[1][1] + 1); g.fill(); }
    if (style === 'jungle' || style === 'dirt') tuft(g, x - r * 0.3, y - hh * 0.6, rng, st.cover);
  }
  // 丛林顶部植被团
  if (style === 'jungle') for (let i = 0; i < 6; i++) { const x = 8 + rng() * 48, y = T + 4 + rng() * 22, r = 4 + rng() * 5; g.fillStyle = rg(g, x - r * 0.3, y - r * 0.4, 0.5, r, ['#5aa040', '#2e6a20', '#12300c']); g.beginPath(); g.arc(x, y - r * 0.4, r, 0, 6.283); g.fill(); }
  return { c, h, T };
}
function brickFaceTex(g, w, h, base, rng, deco, act) {
  g.fillStyle = shade(base, -30); g.fillRect(0, 0, w, h);
  const top = 6, bot = h - 8;
  for (let v = top, row = 0; v < bot; v += 8.5, row++) {
    for (let u = (row % 2) * -7; u < w; u += 14) {
      const bw = 13.2, bh = Math.min(7.8, bot - v - 0.7), tone = rng() * 26 - 13;
      if (bh <= 1) continue;
      g.fillStyle = lg(g, u, v, u, v + bh, [col(base, tone + 14), col(base, tone), col(base, tone - 16)]); g.fillRect(u + 0.6, v + 0.6, bw, bh);
      g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(u + 0.6, v + 0.6, bw, 0.8); g.fillRect(u + 0.6, v + 0.6, 0.8, bh);
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(u + 0.6, v + bh - 0.2, bw, 0.8); g.fillRect(u + bw - 0.2, v + 0.6, 0.8, bh);
      for (let k = 0; k < 2; k++) blot(g, u + rng() * bw, v + rng() * bh, 1.5 + rng() * 2.5, rng() < 0.6 ? '#000000' : '#ffffff', 0.12);
      if (rng() < 0.1) { g.fillStyle = 'rgba(0,0,0,0.5)'; g.beginPath(); g.moveTo(u + bw * rng(), v + 0.6); g.lineTo(u + bw * rng(), v + bh * 0.6); g.lineTo(u + bw * rng(), v + bh); g.lineTo(u + bw * rng() + 1, v + bh * 0.5); g.fill(); }
    }
  }
  // 檐口与基座
  g.fillStyle = lg(g, 0, 0, 0, top, [shade(base, 38), shade(base, 10), shade(base, -20)]); g.fillRect(0, 0, w, top);
  g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(0, 0, w, 0.8);
  g.fillStyle = lg(g, 0, top, 0, top + 5, ['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)']); g.fillRect(0, top, w, 5);
  for (let u = 2; u < w; u += 6) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(u, top - 2, 2.4, 2); }
  g.fillStyle = lg(g, 0, bot, 0, h, [shade(base, 8), shade(base, -25), shade(base, -50)]); g.fillRect(0, bot, w, h - bot);
  g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(0, bot, w, 0.8);
  for (let u = 0; u < w; u += 11) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(u, bot + 0.8, 0.7, h - bot); }
  // 装饰
  if (deco === 'moss' || act === 2) { for (let i = 0; i < 10; i++) blot(g, rng() * w, bot - rng() * 18, 3 + rng() * 5, '#3a5a1c', 0.45); for (let i = 0; i < 5; i++) { g.strokeStyle = 'rgba(40,70,20,0.5)'; g.lineWidth = 0.8; const u = rng() * w; g.beginPath(); g.moveTo(u, top); g.lineTo(u + (rng() - 0.5) * 2, top + 6 + rng() * 14); g.stroke(); } }
  if (deco === 'crack') { g.strokeStyle = 'rgba(0,0,0,0.75)'; g.lineWidth = 1; g.beginPath(); let u = 6 + rng() * 20, v = top + 2; g.moveTo(u, v); while (v < bot) { u += (rng() - 0.5) * 7; v += 3 + rng() * 5; g.lineTo(u, v); } g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 0.5; g.stroke(); }
  if (deco === 'niche') {
    const u = w / 2, v = h * 0.42;
    g.fillStyle = shade(base, 30); g.beginPath(); g.moveTo(u - 7.5, v + 12); g.lineTo(u - 7.5, v - 4); g.arc(u, v - 4, 7.5, Math.PI, 0); g.lineTo(u + 7.5, v + 12); g.closePath(); g.fill();
    g.fillStyle = '#060404'; g.beginPath(); g.moveTo(u - 6, v + 11); g.lineTo(u - 6, v - 4); g.arc(u, v - 4, 6, Math.PI, 0); g.lineTo(u + 6, v + 11); g.closePath(); g.fill();
    g.fillStyle = lg(g, u - 6, 0, u + 6, 0, ['rgba(0,0,0,0)', 'rgba(255,220,180,0.06)']); g.fill();
    for (const [dx, dy] of [[-2.6, 8], [2.4, 8.4], [0, 4.4]]) { g.fillStyle = rg(g, u + dx - 0.8, v + dy - 1.2, 0.2, 2.6, ['#e8e0c8', '#a89c80', '#4a4434']); g.beginPath(); g.arc(u + dx, v + dy, 2.3, 0, 6.283); g.fill(); g.fillStyle = '#100a08'; g.fillRect(u + dx - 1.2, v + dy - 0.6, 0.9, 0.9); g.fillRect(u + dx + 0.3, v + dy - 0.6, 0.9, 0.9); }
    g.fillStyle = shade(base, 10); g.fillRect(u - 8, v + 11, 16, 2);
  }
  if (deco === 'banner') {
    const u = w / 2, v = top + 1, L = h * 0.58; const bc = ['#7a1010', '#1a2a5a', '#2a4a1a', '#4a1a4a'][Math.floor(rng() * 4)];
    g.fillStyle = '#3a2a1a'; g.fillRect(u - 8, v, 16, 1.4);
    g.beginPath(); g.moveTo(u - 6.5, v + 1); g.lineTo(u + 6.5, v + 1); g.lineTo(u + 6.5, v + L); g.lineTo(u, v + L - 5); g.lineTo(u - 6.5, v + L); g.closePath();
    g.fillStyle = lg(g, u - 6.5, 0, u + 6.5, 0, [shade(bc, -30), shade(bc, 25), bc, shade(bc, -45)]); g.fill();
    g.strokeStyle = '#c8a040'; g.lineWidth = 0.8; g.stroke();
    for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(u - 4 + i * 4, v + 2); g.lineTo(u - 4 + i * 4, v + L - 4); g.stroke(); }
    g.fillStyle = '#d0a848'; g.beginPath(); g.arc(u, v + L * 0.38, 3.2, 0, 6.283); g.fill(); g.fillStyle = shade(bc, -30); g.beginPath(); g.arc(u, v + L * 0.38, 1.8, 0, 6.283); g.fill();
  }
  if (deco === 'chain') {
    for (const u of [w * 0.3, w * 0.7]) { g.fillStyle = '#2a2a2e'; g.fillRect(u - 1.5, top + 1, 3, 2); for (let v = top + 3; v < h * 0.62; v += 2.4) { g.strokeStyle = '#6a6a70'; g.lineWidth = 0.7; g.beginPath(); g.ellipse(u, v, (v / 2.4) % 2 < 1 ? 1 : 0.4, 1.3, 0, 0, 6.283); g.stroke(); } g.strokeStyle = '#7a7a80'; g.lineWidth = 1; g.beginPath(); g.arc(u, h * 0.62 + 2, 2.2, 0, 6.283); g.stroke(); }
  }
  if (deco === 'grate') {
    const u = w / 2, v = top + 8; g.fillStyle = '#050304'; g.fillRect(u - 6, v, 12, 9); g.fillStyle = 'rgba(255,200,120,0.05)'; g.fillRect(u - 6, v, 12, 9);
    g.fillStyle = '#4a4a50'; for (let k = 0; k < 4; k++) g.fillRect(u - 5.5 + k * 3.6, v, 1, 9); g.fillRect(u - 6, v + 4, 12, 0.9); g.strokeStyle = shade(base, 30); g.lineWidth = 1; g.strokeRect(u - 6.5, v - 0.5, 13, 10);
  }
  if (deco === 'web') { g.strokeStyle = 'rgba(230,230,230,0.45)'; g.lineWidth = 0.35; const u = 0, v = top; for (let a = 0; a < 1.6; a += 0.3) { g.beginPath(); g.moveTo(u, v); g.lineTo(u + Math.cos(a) * 16, v + Math.sin(a) * 16); g.stroke(); } for (let r = 4; r < 16; r += 3.5) { g.beginPath(); for (let a = 0; a <= 1.6; a += 0.3) { const x = u + Math.cos(a) * r, y = v + Math.sin(a) * r; a ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
  g.fillStyle = lg(g, 0, 0, 0, h, ['rgba(255,240,220,0.06)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.6)']); g.fillRect(0, 0, w, h);
}
function makeBrickWall(topC, rng, deco, act) {
  const h = 72, T = 2;
  const c = mkC(64 * RS, (32 + h + T) * RS), g = c.getContext('2d');
  const sideL = shade(topC, -10), sideR = shade(topC, -42);
  const decoL = deco, decoR = deco === 'banner' || deco === 'niche' ? 'plain' : deco;
  faceXf(g, 'L', T); brickFaceTex(g, 32, h, sideL, rng, decoL, act);
  faceXf(g, 'R', T); brickFaceTex(g, 32, h, sideR, rng, decoR, act);
  g.setTransform(RS, 0, 0, RS, 0, 0);
  const top = [[32, T], [64, 16 + T], [32, 32 + T], [0, 16 + T]];
  g.save(); g.beginPath(); top.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
  g.fillStyle = lg(g, 0, T, 64, 32 + T, [shade(topC, -5), shade(topC, -25), shade(topC, -45)]); g.fillRect(0, 0, 64, 40);
  // 顶面石板缝
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(16, 8 + T); g.lineTo(48, 24 + T); g.moveTo(16, 24 + T); g.lineTo(48, 8 + T); g.stroke();
  for (let i = 0; i < 8; i++) blot(g, rng() * 64, T + rng() * 32, 3 + rng() * 5, rng() < 0.6 ? '#000000' : '#ffffff', 0.12);
  for (let i = 0; i < 6; i++) pebble(g, 12 + rng() * 40, T + 8 + rng() * 16, 0.8 + rng() * 1.5, shade(topC, -10), rng);
  g.restore();
  g.strokeStyle = 'rgba(255,255,255,0.14)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(0, 16 + T); g.lineTo(32, 32 + T); g.lineTo(64, 16 + T); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(32, 32 + T + 0.5); g.lineTo(32, 32 + T + h); g.stroke();
  return { c, h, T };
}
function makePalisade(rng) {
  const h = 52, T = 14;
  const c = mkC(64 * RS, (32 + h + T) * RS), g = c.getContext('2d'); g.setTransform(RS, 0, 0, RS, 0, 0);
  const by = 16 + T + h; // 底面菱形顶点 y 偏移
  g.fillStyle = '#120c08'; g.beginPath(); g.moveTo(32, T + 6); g.lineTo(62, 21 + T); g.lineTo(32, 36 + T); g.lineTo(2, 21 + T); g.closePath(); g.fill();
  const stakes = [];
  const edge = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; stakes.push([lerp(x0, x1, k), lerp(y0, y1, k)]); } };
  edge(32, by - 16, 64, by, 6); edge(32, by - 16, 0, by, 6); edge(0, by, 32, by + 16, 6); edge(64, by, 32, by + 16, 6);
  stakes.sort((a, b) => a[1] - b[1]);
  for (const [x, y] of stakes) {
    const hh = h + (rng() - 0.5) * 8, w = 2.7 + rng() * 0.6, top = y - hh;
    const wood = col('#6a4a2c', rng() * 24 - 12);
    g.fillStyle = lg(g, x - w, 0, x + w, 0, [shade(wood, 30), shade(wood, 10), wood, shade(wood, -45)]);
    g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w, top + 4); g.lineTo(x + (rng() - 0.5), top - 2); g.lineTo(x + w, top + 4); g.lineTo(x + w, y); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.5; g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.4; for (let k = 0; k < 3; k++) { const yy = top + 8 + rng() * (hh - 12); g.beginPath(); g.moveTo(x - w * 0.6, yy); g.lineTo(x + w * 0.4, yy + 3); g.stroke(); }
    g.fillStyle = '#c0a878'; g.beginPath(); g.moveTo(x - w * 0.7, top + 4); g.lineTo(x, top - 1); g.lineTo(x + w * 0.2, top + 3.4); g.fill();
    for (const yy of [top + hh * 0.3, top + hh * 0.72]) { g.fillStyle = '#8a7a50'; g.fillRect(x - w - 0.2, yy, w * 2 + 0.4, 1.3); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - w - 0.2, yy + 1.1, w * 2 + 0.4, 0.4); }
  }
  g.fillStyle = lg(g, 0, by - 20, 0, by + 16, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.45)']); g.globalCompositeOperation = 'source-atop'; g.fillRect(0, by - 20, 64, 40); g.globalCompositeOperation = 'source-over';
  return { c, h, T };
}
function makeHutWall(rng, variant) {
  const h = 58, T = 8;
  const c = mkC(64 * RS, (32 + h + T) * RS), g = c.getContext('2d');
  for (const side of ['L', 'R']) {
    faceXf(g, side, T);
    const base = side === 'L' ? '#6a4a2c' : '#4a321c';
    g.fillStyle = shade(base, -20); g.fillRect(0, 0, 32, h);
    for (let x = 0; x < 32; x += 4) { g.fillStyle = lg(g, x, 0, x + 4, 0, [col(base, rng() * 20), col(base, rng() * 20 - 20)]); g.fillRect(x + 0.3, 6, 3.6, h - 6); g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x + 3.9, 6, 0.5, h - 6); if (rng() < 0.4) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 2, 10 + rng() * (h - 20), 0.8, 1.4, 0, 0, 6.283); g.fill(); } }
    for (const y of [12, h * 0.55, h - 5]) { g.fillStyle = lg(g, 0, y, 0, y + 3.6, [shade(base, 10), shade(base, -40)]); g.fillRect(0, y, 32, 3.6); g.fillStyle = '#c0b080'; for (let x = 3; x < 32; x += 9) { g.fillRect(x, y + 1.2, 0.9, 0.9); } }
    if (side === 'L' && variant === 1) { g.fillStyle = '#1a1008'; g.fillRect(11, h * 0.25, 10, 9); g.fillStyle = 'rgba(255,190,90,0.45)'; g.fillRect(12, h * 0.25 + 1, 8, 7); g.fillStyle = '#3a2614'; g.fillRect(15.6, h * 0.25, 0.8, 9); g.fillRect(11, h * 0.25 + 4, 10, 0.8); }
    if (side === 'L' && variant === 2) { g.fillStyle = '#20140a'; g.fillRect(10, h * 0.38, 12, h * 0.62); g.fillStyle = '#5a3a20'; for (let x = 10.6; x < 22; x += 2.8) g.fillRect(x, h * 0.38 + 0.6, 2.2, h * 0.62); g.fillStyle = '#c0a050'; g.fillRect(19.6, h * 0.7, 1, 1.6); }
    g.fillStyle = lg(g, 0, 0, 0, h, ['rgba(0,0,0,0.65)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.1)', 'rgba(0,0,0,0.5)']); g.fillRect(0, 0, 32, h);
  }
  g.setTransform(RS, 0, 0, RS, 0, 0);
  // 茅草屋顶（略外挑）
  const top = [[32, T - 0.5], [64.5, 16 + T], [32, 32.5 + T], [-0.5, 16 + T]];
  g.save(); g.beginPath(); top.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.clip();
  g.fillStyle = '#7a5e30'; g.fillRect(-4, 0, 72, 50);
  for (let i = 0; i < 160; i++) { const x = -4 + rng() * 72, y = T - 4 + rng() * 40; g.strokeStyle = rng() < 0.5 ? 'rgba(200,170,100,0.45)' : 'rgba(40,26,10,0.45)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 2 + rng() * 2, y + 1 + rng() * 2); g.stroke(); }
  g.restore();
  return { c, h, T };
}
// 每种风格一组变体，按权重挑选
function wallSet(kind, topC, seed, act) {
  const key = 'W|' + kind + '|' + topC + '|' + act; if (R.spr.has(key)) return R.spr.get(key);
  const rng = mulberry32(seed); let arr;
  if (kind === 'brick') {
    const decos = [['plain', 5], ['plain', 5], ['plain', 5], ['crack', 2], ['moss', 1.5], ['niche', 1], ['banner', 0.8], ['chain', 1], ['grate', 0.8], ['web', 1.2]];
    arr = decos.map(([d, w]) => Object.assign(makeBrickWall(topC, rng, d, act), { w }));
  } else if (kind === 'palisade') arr = [0, 1, 2].map(() => Object.assign(makePalisade(rng), { w: 1 }));
  else if (kind === 'hut') arr = [[0, 4], [1, 1], [2, 0.6]].map(([v, w]) => Object.assign(makeHutWall(rng, v), { w }));
  else { const bm = [0, 1, 2, 3].map(mk => { const a = Array.from({ length: mk ? 4 : 2 }, () => Object.assign(makeRockWall(kind, rng, mk), { w: 1 })); a.tot = a.length; return a; }); R.spr.set(key, { byMask: bm }); return R.spr.get(key); }
  arr.tot = arr.reduce((a, b) => a + b.w, 0);
  R.spr.set(key, arr); return arr;
}
function pickWall(arr, tx, ty, mask) { if (arr.byMask) arr = arr.byMask[mask || 0]; let r = hash2(tx * 7 + 3, ty * 13 + 1) * arr.tot; for (const s of arr) { r -= s.w; if (r <= 0) return s; } return arr[0]; }
