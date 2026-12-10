'use strict';
// ================= 场景道具 / 火焰 / 地图准备 =================
// 精灵：在 (ax, ay) 处为底部锚点
function makeSprite(key, w, h, ax, ay, fn) {
  if (R.spr.has(key)) return R.spr.get(key);
  const c = mkC(w * RS, h * RS), g = c.getContext('2d'); g.setTransform(RS, 0, 0, RS, ax * RS, ay * RS);
  g.lineCap = 'round'; g.lineJoin = 'round'; fn(g);
  const s = { c, w, h, ax, ay }; R.spr.set(key, s); return s;
}
function drawSpr(s, sx, sy, alpha) {
  const z = R.z; if (alpha != null) ctx.globalAlpha = alpha;
  ctx.drawImage(s.c, sx - s.ax * z, sy - s.ay * z, s.w * z, s.h * z);
  ctx.globalAlpha = 1;
}
function branch(g, x, y, a, len, w, d, rng, c) {
  const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
  g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + (rng() - 0.5) * 4, (y + y2) / 2, x2, y2); g.stroke();
  if (d > 0) { const n = 2 + (rng() < 0.3 ? 1 : 0); for (let i = 0; i < n; i++) branch(g, x2, y2, a + (rng() - 0.5) * 1.3, len * (0.6 + rng() * 0.2), w * 0.62, d - 1, rng, c); }
}
function boulder(g, rng, r, c, snow) {
  const pts = []; for (let k = 0; k < 8; k++) { const a = Math.PI + k / 7 * Math.PI; const rr = r * (0.75 + rng() * 0.35); pts.push([Math.cos(a) * rr * 1.2, Math.sin(a) * rr * 0.95]); }
  pts.push([r * 1.1, 1]); pts.push([-r * 1.1, 1]);
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 1, r * 1.3, r * 0.45, 0, 0, 6.283); g.fill();
  poly(g, pts, lg(g, -r, -r, r, 0, [shade(c, 45), c, shade(c, -55)]), OL, 0.8);
  g.strokeStyle = 'rgba(255,255,255,0.15)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(pts[1][0], pts[1][1]); g.lineTo(pts[3][0], pts[3][1]); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.moveTo(pts[4][0] * 0.3, pts[4][1] * 0.6); g.lineTo(pts[5][0] * 0.5 + 2, -1); g.stroke();
  if (snow) { g.fillStyle = 'rgba(245,250,255,0.95)'; g.beginPath(); g.moveTo(pts[1][0], pts[1][1] + 1); for (let k = 2; k < 7; k++) g.lineTo(pts[k][0], pts[k][1] + 0.5); g.quadraticCurveTo(0, pts[4][1] + r * 0.5, pts[1][0], pts[1][1] + 1); g.fill(); }
}
const PROP_DRAW = {
  deadtree(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(4, 0, 16, 5, 0, 0, 6.283); g.fill();
    poly(g, [[-4, 0], [4, 0], [1.5, -34], [-1.5, -34]], lg(g, -4, 0, 4, 0, ['#4a3a2a', '#2a1e14', '#140e08']), OL, 0.8);
    branch(g, 0, -32, -Math.PI / 2 - 0.4, 14, 2.4, 3, rng, '#231910'); branch(g, 0, -30, -Math.PI / 2 + 0.5, 13, 2.2, 3, rng, '#231910'); branch(g, 0, -20, -Math.PI / 2 - 1, 10, 1.8, 2, rng, '#231910');
  },
  tree(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(6, 0, 26, 8, 0, 0, 6.283); g.fill();
    poly(g, [[-4.5, 0], [4.5, 0], [2.5, -40], [-2.5, -40]], lg(g, -4, 0, 4, 0, ['#5a4028', '#3a2814', '#1a1008']), OL, 0.8);
    for (let i = 0; i < 11; i++) {
      const a = rng() * 6.283, d = rng() * 14; const x = Math.cos(a) * d * 1.3, y = -56 + Math.sin(a) * d * 0.7, r = 10 + rng() * 9;
      g.fillStyle = rg(g, x - r * 0.35, y - r * 0.4, 1, r, [i > 6 ? '#6aa040' : '#4a8030', '#2e5a1c', '#14280c']); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill();
    }
    g.strokeStyle = '#2a4a18'; g.lineWidth = 0.8; for (let i = 0; i < 5; i++) { const x = (rng() - 0.5) * 30; g.beginPath(); g.moveTo(x, -48); g.quadraticCurveTo(x + 2, -36, x - 1, -24 - rng() * 8); g.stroke(); }
  },
  pine(g, rng, snow) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(4, 0, 16, 5, 0, 0, 6.283); g.fill();
    poly(g, [[-2.5, 0], [2.5, 0], [1.5, -14], [-1.5, -14]], '#3a2816', OL, 0.6);
    for (let k = 0; k < 4; k++) {
      const y = -10 - k * 13, w = 17 - k * 3.6;
      poly(g, [[-w, y], [0, y - 22], [w, y]], lg(g, -w, 0, w, 0, ['#2e5a34', '#1c3c22', '#0c1c10']), OL, 0.7);
      if (snow) poly(g, [[-w * 0.75, y - 4], [0, y - 22], [w * 0.35, y - 7], [w * 0.1, y - 5]], 'rgba(240,248,255,0.95)');
    }
  },
  palm(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(10, 0, 20, 6, 0, 0, 6.283); g.fill();
    let x = 0, y = 0; g.lineWidth = 4;
    for (let k = 0; k < 9; k++) { const nx = x + 1.2 + k * 0.15, ny = y - 6; g.strokeStyle = k % 2 ? '#7a5a34' : '#5a4024'; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; }
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.55; const ex = x + Math.cos(a) * 22, ey = y + Math.sin(a) * 10 + 8;
      g.strokeStyle = '#3a6a24'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 12, y - 8, ex, ey); g.stroke();
      g.strokeStyle = '#5a8a30'; g.lineWidth = 1; for (let k = 1; k < 6; k++) { const t = k / 6; const px = lerp(x, ex, t), py = lerp(y - 4, ey, t) - 4 * Math.sin(t * 3); g.beginPath(); g.moveTo(px, py); g.lineTo(px + 2, py + 4); g.stroke(); }
    }
  },
  bush(g, rng, c) { for (let i = 0; i < 8; i++) { const x = (rng() - 0.5) * 16, y = -5 - rng() * 7, r = 4 + rng() * 4; g.fillStyle = rg(g, x - 1, y - 2, 0.5, r, [shade(c || '#5a6a30', 30), c || '#5a6a30', shade(c || '#5a6a30', -50)]); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); } },
  drybush(g, rng) { g.strokeStyle = '#6a5034'; for (let i = 0; i < 9; i++) branch(g, 0, 0, -Math.PI / 2 + (rng() - 0.5) * 2, 6 + rng() * 6, 1, 1, rng, '#6a5034'); },
  fern(g, rng) { for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * 0.4; g.strokeStyle = i % 2 ? '#3a7a28' : '#4a9030'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a) * 8, -12, Math.cos(a) * 16, Math.sin(a) * 6 - 6); g.stroke(); } },
  rock(g, rng, c) { boulder(g, rng, 7 + rng() * 6, c || '#6a6458', false); },
  snowrock(g, rng) { boulder(g, rng, 8 + rng() * 6, '#5a6270', true); },
  spike(g, rng) {
    g.fillStyle = rg(g, 0, 0, 1, 18, ['rgba(255,90,20,0.55)', 'rgba(255,60,0,0)']); g.beginPath(); g.ellipse(0, 0, 18, 7, 0, 0, 6.283); g.fill();
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 5 + (rng() - 0.5) * 3, h = 14 + rng() * 18; poly(g, [[x - 3.5, 0], [x + (rng() - 0.5) * 4, -h], [x + 3.5, 0]], lg(g, x - 3, 0, x + 3, 0, ['#4a3a38', '#1e1414', '#0a0606']), OL, 0.6); }
  },
  grave(g, rng) {
    g.fillStyle = '#3a3226'; g.beginPath(); g.ellipse(0, 1, 10, 4, 0, 0, 6.283); g.fill();
    g.beginPath(); g.moveTo(-5, 0); g.lineTo(-5, -12); g.arc(0, -12, 5, Math.PI, 0); g.lineTo(5, 0); g.closePath(); g.fillStyle = lg(g, -5, 0, 5, 0, ['#8a8478', '#5a564e', '#2a2824']); g.fill(); g.strokeStyle = OL; g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -14); g.lineTo(0, -6); g.moveTo(-2.5, -11); g.lineTo(2.5, -11); g.stroke();
  },
  bones(g, rng) { for (let i = 0; i < 4; i++) { const x = (rng() - 0.5) * 14, y = (rng() - 0.5) * 5, a = rng() * 3, L = 3 + rng() * 3; g.strokeStyle = '#d8d0b8'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L * 0.5); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.5); g.stroke(); g.fillStyle = '#e8e0c8'; g.beginPath(); g.arc(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.5, 1, 0, 6.283); g.fill(); } },
  skulls(g, rng) {
    const n = 5 + Math.floor(rng() * 4);
    for (let i = 0; i < n; i++) { const x = (rng() - 0.5) * 12, y = -i * 1.4 - rng() * 2; g.fillStyle = rg(g, x - 1, y - 2, 0.3, 3.5, ['#f0e8d0', '#c8bea0', '#7a705a']); g.beginPath(); g.arc(x, y - 2, 2.8, 0, 6.283); g.fill(); g.fillStyle = '#1a1410'; g.fillRect(x - 1.5, y - 2.5, 1, 1); g.fillRect(x + 0.4, y - 2.5, 1, 1); }
  },
  barrel(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0, 9, 3.5, 0, 0, 6.283); g.fill();
    g.fillStyle = lg(g, -6, 0, 6, 0, ['#8a6034', '#6a4626', '#3a2412']); g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-7.5, -8, -6, -16); g.lineTo(6, -16); g.quadraticCurveTo(7.5, -8, 6, 0); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.8; g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; for (const x of [-3, 0, 3]) { g.beginPath(); g.moveTo(x, -1); g.lineTo(x, -15); g.stroke(); }
    g.strokeStyle = '#5a5a5a'; g.lineWidth = 1.3; for (const y of [-3, -13]) { g.beginPath(); g.moveTo(-6.8, y); g.lineTo(6.8, y); g.stroke(); }
    g.fillStyle = '#4a321c'; g.beginPath(); g.ellipse(0, -16, 6, 2.2, 0, 0, 6.283); g.fill(); g.stroke();
  },
  crate(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0, 14, 5, 0, 0, 6.283); g.fill();
    const b = isoBox(g, 12, 12, 12, '#8a6a40', '#6a4a28', '#4a3018');
    g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(b.dd[0], b.dd[1]); g.lineTo(b.c0[0], b.c0[1]); g.moveTo(b.cc[0], b.cc[1]); g.lineTo(b.d0[0], b.d0[1]); g.moveTo(b.cc[0], b.cc[1]); g.lineTo(b.b0[0], b.b0[1]); g.moveTo(b.b[0], b.b[1]); g.lineTo(b.c0[0], b.c0[1]); g.stroke();
  },
  urn(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0, 8, 3, 0, 0, 6.283); g.fill();
    g.beginPath(); g.moveTo(-3, 0); g.quadraticCurveTo(-9, -8, -3, -15); g.lineTo(-2.5, -18); g.lineTo(2.5, -18); g.lineTo(3, -15); g.quadraticCurveTo(9, -8, 3, 0); g.closePath();
    g.fillStyle = lg(g, -7, 0, 7, 0, ['#b07a50', '#7a4a2a', '#3a1e0e']); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.8; g.stroke();
    g.strokeStyle = '#d0a060'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-6, -9); g.lineTo(6, -9); g.stroke();
  },
  brazier(g) {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(2, 0, 10, 4, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#2a2a2e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, 0); g.lineTo(0, -14); g.lineTo(6, 0); g.moveTo(0, 1); g.lineTo(0, -14); g.stroke();
    g.fillStyle = lg(g, -8, -16, 8, -16, ['#7a7a80', '#3a3a40', '#1a1a1e']); g.beginPath(); g.ellipse(0, -16, 8, 3.2, 0, 0, Math.PI); g.lineTo(-8, -16); g.fill(); g.strokeStyle = OL; g.stroke();
    g.fillStyle = '#ff8020'; g.beginPath(); g.ellipse(0, -16.5, 6.5, 2.2, 0, 0, 6.283); g.fill();
  },
  firepit(g, rng) {
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; pebble(g, Math.cos(a) * 9, Math.sin(a) * 4, 2.2, '#5a5048', rng); }
    g.strokeStyle = '#3a2412'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-6, 1); g.lineTo(5, -2); g.moveTo(-5, -2); g.lineTo(6, 1); g.stroke();
    g.fillStyle = rg(g, 0, 0, 0, 7, ['#ffb040', 'rgba(255,80,0,0)']); g.beginPath(); g.ellipse(0, 0, 7, 3, 0, 0, 6.283); g.fill();
  },
  candles(g, rng) {
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 3.5 + (rng() - 0.5), h = 4 + rng() * 6; g.fillStyle = lg(g, x - 1, 0, x + 1, 0, ['#f0e8d0', '#c8bea0']); g.fillRect(x - 1, -h, 2, h); g.fillStyle = 'rgba(200,190,160,0.8)'; g.beginPath(); g.ellipse(x, 0, 2, 0.8, 0, 0, 6.283); g.fill(); }
  },
  tent(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(4, 2, 32, 11, 0, 0, 6.283); g.fill();
    poly(g, [[-26, 4], [0, -34], [8, 14]], lg(g, -26, 0, 8, 0, ['#c8b088', '#a08a64', '#7a6646']), OL, 0.8);
    poly(g, [[8, 14], [0, -34], [28, -8], [34, 6]], lg(g, 8, 0, 34, 0, ['#8a765a', '#5a4a34']), OL, 0.8);
    poly(g, [[-8, 8], [0, -14], [3, 11]], '#1a1208');
    g.strokeStyle = '#4a3a2a'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -34); g.lineTo(0, -38); g.moveTo(-26, 4); g.lineTo(-32, 8); g.moveTo(34, 6); g.lineTo(40, 8); g.stroke();
  },
  cart(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0, 20, 7, 0, 0, 6.283); g.fill();
    const b = isoBox(g, 22, 12, 8, '#7a5a34', '#5a3e22', '#3a2612'); g.save(); g.translate(0, -2);
    for (const [x, y] of [[-4, 6], [10, -1]]) { g.fillStyle = '#3a2410'; g.beginPath(); g.ellipse(x, y, 4.5, 5.5, 0.3, 0, 6.283); g.fill(); g.strokeStyle = '#6a4a28'; g.lineWidth = 1; g.stroke(); g.beginPath(); g.moveTo(x - 3, y - 3); g.lineTo(x + 3, y + 3); g.moveTo(x + 3, y - 3); g.lineTo(x - 3, y + 3); g.stroke(); }
    g.restore(); void b;
  },
  campfire(g, rng) { PROP_DRAW.firepit(g, rng); },
  torch(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(1, 0, 5, 2, 0, 0, 6.283); g.fill();
    g.strokeStyle = OL; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -26); g.stroke(); g.strokeStyle = '#4a3018'; g.lineWidth = 1.8; g.stroke();
    g.fillStyle = '#3a3a3e'; g.beginPath(); g.moveTo(-3, -28); g.lineTo(3, -28); g.lineTo(2, -24); g.lineTo(-2, -24); g.closePath(); g.fill();
  },
  banner(g) {
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.moveTo(-1, -38); g.lineTo(11, -38); g.stroke();
    poly(g, [[0.5, -37], [10.5, -37], [10.5, -16], [5.5, -20], [0.5, -16]], lg(g, 0, -37, 10, -20, ['#a02018', '#6a1008']), OL, 0.6);
    g.fillStyle = '#d0a040'; g.beginPath(); g.arc(5.5, -29, 2.5, 0, 6.283); g.fill();
  },
};
// ---------- 精细植被 ----------
function taperBranch(g, x, y, a, len, w, d, rng, c, out) {
  const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, mx = (x + x2) / 2 + (rng() - 0.5) * len * 0.25, my = (y + y2) / 2 + (rng() - 0.5) * len * 0.15;
  const nx = -Math.sin(a), ny = Math.cos(a), w2 = w * 0.62;
  g.beginPath(); g.moveTo(x + nx * w / 2, y + ny * w / 2); g.quadraticCurveTo(mx + nx * (w + w2) / 4, my + ny * (w + w2) / 4, x2 + nx * w2 / 2, y2 + ny * w2 / 2); g.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); g.quadraticCurveTo(mx - nx * (w + w2) / 4, my - ny * (w + w2) / 4, x - nx * w / 2, y - ny * w / 2); g.closePath();
  g.fillStyle = lg(g, x + nx * w, y + ny * w, x - nx * w, y - ny * w, [shade(c, -30), shade(c, 25), c, shade(c, -45)]); g.fill();
  if (out) out.push([x2, y2, d]);
  if (d > 0) { const n = 2 + (rng() < 0.35 ? 1 : 0); for (let i = 0; i < n; i++) taperBranch(g, x2, y2, a + (rng() - 0.5) * 1.25, len * (0.62 + rng() * 0.18), w2, d - 1, rng, c, out); }
}
function trunk(g, rng, h, w, c) {
  g.beginPath(); g.moveTo(-w * 1.9, 1); g.quadraticCurveTo(-w * 0.8, -2, -w * 0.7, -h * 0.25); g.lineTo(-w * 0.45, -h); g.lineTo(w * 0.45, -h); g.lineTo(w * 0.7, -h * 0.25); g.quadraticCurveTo(w * 0.8, -2, w * 2, 1.5); g.quadraticCurveTo(w * 0.6, 0.4, 0, 2); g.quadraticCurveTo(-w * 0.6, 0.4, -w * 1.9, 1); g.closePath();
  g.fillStyle = lg(g, -w, 0, w, 0, [shade(c, 30), shade(c, 10), c, shade(c, -45), shade(c, -60)]); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.6; g.stroke();
  g.strokeStyle = 'rgba(0,0,0,0.38)'; g.lineWidth = 0.5; for (let i = 0; i < 7; i++) { const x = (rng() - 0.5) * w * 1.1; g.beginPath(); g.moveTo(x, -2 - rng() * 4); g.quadraticCurveTo(x + (rng() - 0.5) * 2, -h * 0.5, x * 0.6, -h * (0.6 + rng() * 0.4)); g.stroke(); }
  g.strokeStyle = 'rgba(255,230,190,0.12)'; for (let i = 0; i < 3; i++) { const x = -w * 0.4 + rng() * w * 0.2; g.beginPath(); g.moveTo(x, -3); g.lineTo(x * 0.7, -h * 0.8); g.stroke(); }
}
function leafClump(g, x, y, r, rng, cols, lit) {
  for (let i = 0; i < 9; i++) {
    const a = rng() * 6.283, d = rng() * r, lx = x + Math.cos(a) * d, ly = y + Math.sin(a) * d * 0.75;
    const k = Math.max(0, Math.min(1, lit + (-(lx - x) - (ly - y)) / (r * 3)));
    g.fillStyle = col(cols[Math.min(cols.length - 1, Math.floor((1 - k) * cols.length))], rng() * 16 - 8);
    g.beginPath(); g.ellipse(lx, ly, 2.2 + rng() * 1.6, 1.3 + rng() * 0.9, rng() * 3, 0, 6.283); g.fill();
  }
}
const PROP_DRAW2 = {
  tree(g, rng, kind) {
    const jungle = kind === 'jungle';
    const cols = jungle ? ['#8ac050', '#5a9a34', '#3a7424', '#24501a', '#122a0c'] : ['#9aa050', '#6a8034', '#4a6026', '#2e4018', '#18220c'];
    g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.ellipse(10, 2, 40, 13, 0, 0, 6.283); g.fill();
    trunk(g, rng, 58, 5.2, '#4a3420');
    const tips = []; for (const a of [-2.1, -1.5, -0.95]) taperBranch(g, 0, -50, a + (rng() - 0.5) * 0.3, 16, 3.6, 2, rng, '#3e2a18', tips);
    // 树冠：后层暗，前层亮
    const cx = 0, cy = -80;
    for (let layer = 0; layer < 3; layer++) {
      const n = 22 - layer * 4;
      for (let i = 0; i < n; i++) {
        const a = rng() * 6.283, d = Math.sqrt(rng()) * (30 - layer * 7);
        const x = cx + Math.cos(a) * d * 1.15, y = cy + Math.sin(a) * d * 0.72 + layer * 6, r = 7 + rng() * 6;
        g.fillStyle = col(cols[4 - layer], 0, 0.95); g.beginPath(); g.arc(x, y, r * 0.95, 0, 6.283); g.fill();
        leafClump(g, x, y, r, rng, cols, 0.15 + layer * 0.3 + (-(x - cx) - (y - cy)) / 90);
      }
    }
    if (jungle) for (let i = 0; i < 6; i++) { const x = (rng() - 0.5) * 56, y0 = -70 + rng() * 14; g.strokeStyle = '#2a4a18'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + 2, y0 + 16, x - 1, y0 + 26 + rng() * 14); g.stroke(); }
  },
  deadtree(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.38)'; g.beginPath(); g.ellipse(8, 1, 26, 8, 0, 0, 6.283); g.fill();
    trunk(g, rng, 40, 4.6, '#3a2c20');
    for (const [a, l, w] of [[-2.2, 20, 3.8], [-1.55, 24, 4], [-0.85, 19, 3.6]]) taperBranch(g, 0, -38, a + (rng() - 0.5) * 0.3, l, w, 3, rng, '#30241a', null);
    taperBranch(g, -1, -24, -2.6, 12, 2.4, 2, rng, '#30241a', null);
  },
  pine(g, rng, snow) {
    g.fillStyle = 'rgba(0,0,0,0.38)'; g.beginPath(); g.ellipse(6, 1, 24, 7, 0, 0, 6.283); g.fill();
    trunk(g, rng, 22, 3, '#3a2816');
    const tiers = 6;
    for (let k = 0; k < tiers; k++) {
      const y = -12 - k * 12, w = 24 - k * 3.4, hh = 20;
      g.beginPath(); g.moveTo(0, y - hh);
      for (let i = 0; i <= 8; i++) { const t = i / 8, x = lerp(-w, w, t), yy = y + Math.sin(t * Math.PI) * 3 + (i % 2 ? 2.5 : 0); g.lineTo(x, yy); }
      g.closePath();
      g.fillStyle = lg(g, -w, y - hh, w, y, ['#3a7048', '#22482c', '#14301c', '#081a0e']); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.6; g.stroke();
      g.strokeStyle = 'rgba(120,180,120,0.25)'; g.lineWidth = 0.5; for (let i = 0; i < 6; i++) { const x = -w * 0.8 + rng() * w; g.beginPath(); g.moveTo(x * 0.3, y - hh + 4 + rng() * 4); g.lineTo(x, y); g.stroke(); }
      if (snow) { g.fillStyle = 'rgba(240,248,255,0.95)'; g.beginPath(); g.moveTo(0, y - hh); g.lineTo(-w * 0.82, y - 1); g.quadraticCurveTo(-w * 0.4, y - 4, -w * 0.1, y - 2); g.quadraticCurveTo(w * 0.2, y - 6, w * 0.45, y - 5); g.closePath(); g.fill(); g.fillStyle = 'rgba(160,190,220,0.6)'; g.fillRect(-w * 0.6, y - 3, w * 0.5, 0.8); }
    }
  },
  rock(g, rng, c) {
    const r = 9 + rng() * 7, n = 2 + Math.floor(rng() * 2);
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(4, 1, r * 1.6, r * 0.5, 0, 0, 6.283); g.fill();
    for (let j = 0; j < n; j++) {
      const ox = (j - (n - 1) / 2) * r * 0.9 + (rng() - 0.5) * 3, rr = r * (j === 0 ? 1 : 0.55 + rng() * 0.3);
      const pts = []; for (let k = 0; k <= 7; k++) { const a = Math.PI + k / 7 * Math.PI; pts.push([ox + Math.cos(a) * rr * (0.85 + rng() * 0.25) * 1.15, Math.sin(a) * rr * (0.75 + rng() * 0.35)]); }
      pts.push([ox + rr * 1.1, 1.5]); pts.push([ox - rr * 1.1, 1.5]);
      poly(g, pts, lg(g, ox - rr, -rr, ox + rr, 0, [shade(c, 55), shade(c, 15), shade(c, -25), shade(c, -60)]), 'rgba(0,0,0,0.55)', 0.6);
      // 棱面
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(pts[1][0], pts[1][1]); g.lineTo(pts[3][0], pts[3][1]); g.lineTo(ox, -rr * 0.2); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(pts[5][0], pts[5][1]); g.lineTo(pts[7][0], pts[7][1]); g.lineTo(ox + rr, 1.5); g.lineTo(ox + rr * 0.1, -rr * 0.1); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(ox - rr * 0.3, -rr * 0.6); g.lineTo(ox + rr * 0.1, -rr * 0.1); g.lineTo(ox - rr * 0.2, 1); g.stroke();
      if (rng() < 0.5) for (let i = 0; i < 5; i++) blot(g, ox + (rng() - 0.5) * rr, -rr * 0.6 + rng() * rr * 0.3, 1.5 + rng() * 2, '#4a5a28', 0.6);
    }
  },
};
Object.assign(PROP_DRAW, PROP_DRAW2);
const PROP_META = {
  deadtree: [100, 100, 50, 94, 1], tree: [130, 150, 65, 144, 1], pine: [64, 130, 32, 124, 1], palm: [56, 76, 18, 72, 1], bush: [26, 18, 13, 14, 0], drybush: [26, 18, 13, 16, 0],
  fern: [36, 22, 18, 18, 0], rock: [64, 40, 32, 32, 0], snowrock: [34, 26, 17, 20, 0], spike: [40, 40, 20, 36, 1], grave: [24, 24, 12, 20, 0], bones: [22, 10, 11, 5, 0],
  skulls: [20, 18, 10, 14, 0], barrel: [20, 22, 10, 19, 0], crate: [30, 26, 15, 20, 0], urn: [20, 22, 10, 20, 0], brazier: [24, 24, 12, 20, 0], firepit: [26, 12, 13, 6, 0],
  candles: [18, 14, 9, 12, 0], tent: [80, 56, 34, 40, 1], cart: [48, 30, 24, 20, 0], campfire: [26, 12, 13, 6, 0], torch: [12, 32, 6, 30, 0], banner: [16, 44, 4, 42, 1],
};
const FIRE_PROPS = { brazier: [18, 230], firepit: [3, 260], campfire: [3, 300], candles: [10, 120], torch: [28, 210] };
const PROP_SET = {
  dirt: [['deadtree', 3], ['tree', 2], ['bush', 4], ['rock', 4], ['grave', 1], ['bones', 1], ['drybush', 2]],
  sand: [['rock', 4], ['drybush', 4], ['bones', 2], ['palm', 1.5], ['skulls', 0.5]],
  jungle: [['tree', 5], ['fern', 5], ['rock', 2], ['bush', 3]],
  hell: [['spike', 4], ['skulls', 2], ['firepit', 0.8], ['bones', 2], ['rock', 1]],
  snow: [['pine', 5], ['snowrock', 3], ['rock', 1]],
  slab: [['barrel', 2], ['crate', 2], ['bones', 2], ['candles', 1], ['brazier', 0.8], ['skulls', 1], ['urn', 1.5]],
  town: [['barrel', 3], ['crate', 3], ['cart', 0.5]],
};
function propSprite(type, v, style) {
  const [w, h, ax, ay] = PROP_META[type];
  return makeSprite('P|' + type + '|' + v + '|' + style, w, h, ax, ay, g => {
    const rng = mulberry32(v * 7919 + type.length * 31);
    const tint = { dirt: '#6a6050', sand: '#9a8060', jungle: '#5a6050', hell: '#3a3030', snow: '#6a7078', slab: '#5a5a5a', town: '#6a6050' }[style];
    if (type === 'tree') PROP_DRAW.tree(g, rng, style);
    else if (type === 'pine') PROP_DRAW.pine(g, rng, style === 'snow');
    else if (type === 'rock') PROP_DRAW.rock(g, rng, tint);
    else if (type === 'bush') PROP_DRAW.bush(g, rng, style === 'jungle' ? '#3a7a28' : '#6a6a34');
    else PROP_DRAW[type](g, rng);
  });
}
// 动态火焰（加色混合）
function drawFlame(sx, sy, size, t, seed) {
  const z = R.z * size; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const fl = 1 + Math.sin(t * 13 + seed) * 0.12 + Math.sin(t * 23 + seed * 2) * 0.08;
  ctx.fillStyle = rg(ctx, sx, sy - 6 * z, 0, 26 * z, ['rgba(255,120,30,0.35)', 'rgba(255,60,0,0)']); ctx.beginPath(); ctx.arc(sx, sy - 6 * z, 26 * z, 0, 6.283); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const h = (12 - i * 3) * z * fl, w = (5 - i * 1.2) * z, wob = Math.sin(t * (9 + i * 4) + seed + i) * 1.5 * z;
    ctx.fillStyle = ['rgba(255,90,20,0.75)', 'rgba(255,170,40,0.8)', 'rgba(255,240,180,0.9)'][i];
    ctx.beginPath(); ctx.moveTo(sx - w, sy); ctx.quadraticCurveTo(sx - w * 1.1 + wob, sy - h * 0.6, sx + wob * 1.5, sy - h); ctx.quadraticCurveTo(sx + w * 1.1 + wob, sy - h * 0.6, sx + w, sy); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// ---------- 地图准备：烘焙地面、墙体与道具 ----------
function prepareMap() {
  const m = G.map; if (R.mapRef === m) return;
  if (R.mapRef && R.mapRef._fi) {
    const fi = R.mapRef._fi; for (const ch of fi.chunks.values()) ch.width = ch.height = 0; fi.chunks.clear();
    for (const k of ['n1', 'n2', 'n3', 'n4']) if (fi[k] && fi[k].width != null) fi[k].width = fi[k].height = 0;
    R.mapRef._fi = null;
  }
  { const sk = G.zone.act + '|' + G.p.diff; if (R.sprKey !== sk) { R.spr.clear(); R.sprKey = sk; } }
  R.mapRef = m; const act = G.zone.act;
  R.style = styleOf(m, act); R.amb = AMB[R.style];
  const seed = (G.p.seed + act * 977 + G.zone.zi * 131 + G.p.diff * 7) >>> 0;
  R.fi = floorInfo(m, R.style, seed, act);
  const outdoorW = R.style !== 'slab' && R.style !== 'town';
  const wkind = R.style === 'slab' ? 'brick' : R.style === 'town' ? 'palisade' : R.style;
  const ws = wallSet(wkind, m.kind === 'town' ? '#5a5244' : m.pal.top, (seed % 7) * 7919 + act, act);
  const huts = wallSet('hut', '#6a3a24', 99, 0);
  R.walls = [];
  const fdist = (tx, ty, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const a = tx + dx, b = ty + dy; if (a >= 0 && b >= 0 && a < m.w && b < m.h && m.t[b * m.w + a] === 0) return true; } return false; };
  for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
    const v = m.t[ty * m.w + tx]; if (v === 0) continue;
    if (v !== 2 && !fdist(tx, ty, outdoorW ? 2 : 1)) continue;
    const arr = v === 2 ? huts : ws;
    const isF = (a, b) => a >= 0 && b >= 0 && a < m.w && b < m.h && m.t[b * m.w + a] === 0;
    let mask = (isF(tx, ty + 1) ? 1 : 0) | (isF(tx + 1, ty) ? 2 : 0); if (!mask && isF(tx + 1, ty + 1)) mask = 3;
    R.walls.push({ tx, ty, s: pickWall(arr, tx, ty, mask), d: (tx + ty + 1) * TILE });
  }
  // 道具
  R.props = []; R.torches = []; R.decals = []; R.parts = [];
  const rng = mulberry32(seed ^ 0x5bd1e995);
  const set = PROP_SET[R.style]; const tot = set.reduce((a, b) => a + b[1], 0);
  const pickP = () => { let r = rng() * tot; for (const [k, w] of set) { r -= w; if (r <= 0) return k; } return set[0][0]; };
  const avoid = G.objs.map(o => [o.x, o.y]);
  if (m.start) avoid.push([tcx(m.start.tx), tcx(m.start.ty)]); if (m.exit) avoid.push([tcx(m.exit.tx), tcx(m.exit.ty)]);
  const free = (x, y, r) => avoid.every(([ax, ay]) => Math.hypot(ax - x, ay - y) > r);
  const outdoor = R.style !== 'slab' && R.style !== 'town';
  for (let ty = 1; ty < m.h - 1; ty++) for (let tx = 1; tx < m.w - 1; tx++) {
    if (m.t[ty * m.w + tx] !== 0) continue;
    let near = 0; for (const [dx, dy] of D8) if (m.t[(ty + dy) * m.w + tx + dx] !== 0) near++;
    const dens = R.style === 'town' ? (near ? 0.05 : 0) : outdoor ? (near ? 0.15 : 0.02) : (near ? 0.04 : 0.003);
    if (rng() > dens) continue;
    const x = tx * TILE + 6 + rng() * 20, y = ty * TILE + 6 + rng() * 20;
    if (!free(x, y, 70)) continue;
    const type = pickP(); addProp(type, x, y, Math.floor(rng() * 5));
  }
  if (m.kind === 'town') {
    const cx = tcx(m.start.tx), cy = tcx(m.start.ty);
    addProp('campfire', cx - 100, cy + 30, 0);
    for (const [dx, dy] of [[-280, -190], [280, -190], [-280, 200], [280, 200], [-40, -200], [120, 210]]) addProp('torch', cx + dx, cy + dy, 0);
    addProp('tent', cx - 330, cy - 20, 0); addProp('tent', cx + 340, cy + 20, 1); addProp('banner', cx + 90, cy - 70, 0); addProp('banner', cx - 220, cy + 60, 1);
    addProp('cart', cx + 250, cy - 40, 0);
  } else if (!outdoor) {
    // 地牢：沿墙放置更多火盆照明
    let k = 0;
    for (const w of R.walls) { if (rng() > 0.025) continue; const x = tcx(w.tx), y = tcx(w.ty + 1); if (w.ty + 1 < m.h && m.t[(w.ty + 1) * m.w + w.tx] === 0 && free(x, y, 50) && k++ < 40) addProp('brazier', x, y - 6, 0); }
  }
}
function addProp(type, x, y, v) {
  const meta = PROP_META[type];
  const pr = { type, x, y, v, s: propSprite(type, v, R.style), tall: meta[4], d: x + y };
  R.props.push(pr);
  if (FIRE_PROPS[type]) R.torches.push({ x, y, h: FIRE_PROPS[type][0], r: FIRE_PROPS[type][1], seed: Math.random() * 100, size: type === 'candles' ? 0.4 : type === 'campfire' ? 1.3 : 0.8, offs: type === 'candles' ? [[-5, 8], [-2, 10], [2, 7], [5, 9]] : null, kind: type });
}
