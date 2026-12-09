'use strict';
// ================= 五幕城镇主题：地面 / 房屋墙体 / 屋顶 / 围墙 / 道具 / 天气 =================
// 幕1 保持原样（灰烬营地）；幕2 绿洲土坯城、幕3 丛林竹木码头、幕4 黑石要塞、幕5 雪原木屋村。
const TOWN_THEME = {
  1: { key: 'oasis', ground: '#9a8258', weather: ['dust', 45], grade: 'rgba(255,226,182,0.42)', hut: 'adobe', wall: 'adobe', roof: 'flat', nat: 'sand',
    swap: { lamppost: 'brazier', well: 'pool', hay: 'urn', woodpile: 'urn', torch: 'brazier' },
    extra: [['palm', 11, 0], ['drybush', 6, 0], ['urn', 7, 0], ['rug', 4, 0], ['palm', 3, 1]] },
  2: { key: 'dock', ground: '#33402a', weather: ['fly', 55], grade: 'rgba(196,255,206,0.42)', hut: 'bamboo', wall: 'bamboo', roof: 'palm', nat: 'jungle',
    swap: { lamppost: 'lantern', hay: 'nets', woodpile: 'crate', torch: 'lantern' },
    extra: [['tree', 6, 0], ['fern', 16, 0], ['bush', 6, 0], ['boat', 3, 0], ['nets', 2, 0], ['lantern', 4, 0]] },
  3: { key: 'fort', ground: '#2a2424', weather: ['ember', 75], grade: 'rgba(255,172,142,0.5)', hut: 'stone', wall: 'brick', roof: 'slate', nat: 'hell',
    swap: { lamppost: 'brazier', hay: 'rack', flowers: 'skulls', woodpile: 'crate', torch: 'brazier' },
    extra: [['spike', 9, 0], ['banner', 4, 0], ['skulls', 5, 0], ['brazier', 3, 0], ['cage', 2, 0], ['bonepile', 3, 0]] },
  4: { key: 'frost', ground: '#b4bec8', weather: ['snow', 170], grade: 'rgba(206,224,255,0.46)', hut: 'log', wall: 'palisade', roof: 'snow', nat: 'snow', snow: true,
    swap: { flowers: 'woodpile', hay: 'woodpile' },
    extra: [['pine', 13, 0], ['snowrock', 9, 0], ['woodpile', 2, 0], ['campfire', 1, 0]] },
};
function townTheme() { return G.map && G.map.kind === 'town' && G.zone ? TOWN_THEME[G.zone.act] || null : null; }
const NAT_PROPS = new Set(['palm', 'tree', 'fern', 'pine', 'snowrock', 'drybush', 'spike', 'rock', 'bush', 'deadtree']);

// ---------- 雪帽：所有朝上的边缘堆一层雪（像素扫描，适用于任意精灵） ----------
function ttSnowCap(c, th = 2.4, amt = 1) {
  const g = c.getContext('2d'), W = c.width, H = c.height, d = g.getImageData(0, 0, W, H), a = d.data, L = Math.round(th * RS);
  const al = (x, y) => (y < 0 ? 0 : a[(y * W + x) * 4 + 3]);
  for (let x = 0; x < W; x++) {
    const n = hash2(x, 77) < 0.5 ? 0 : 1;
    for (let y = 0; y < H; y++) {
      if (al(x, y) < 110 || al(x, y - 1) > 40) continue;
      const len = L + n + Math.round(Math.sin(x * 0.4) * 0.8 * RS);
      for (let k = 0; k < len && y + k < H; k++) {
        const i = ((y + k) * W + x) * 4; if (a[i + 3] < 60) break;
        const s = (k === 0 ? 1 : k < len - 1 ? 0.92 : 0.55) * amt, sh = k / len;
        a[i] = lerp(a[i], 236 - sh * 26, s); a[i + 1] = lerp(a[i + 1], 242 - sh * 20, s); a[i + 2] = lerp(a[i + 2], 252 - sh * 8, s);
      }
      y += len;
    }
  }
  g.putImageData(d, 0, 0); return c;
}
// 精灵整体换色（保留明暗）
function ttTint(c, color, a = 0.7, mode = 'color') {
  const t = mkC(c.width, c.height), g = t.getContext('2d'); g.drawImage(c, 0, 0);
  g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = color; g.fillRect(0, 0, t.width, t.height);
  g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; g.drawImage(c, 0, 0);
  const cg = c.getContext('2d'); cg.save(); cg.setTransform(1, 0, 0, 1, 0, 0); cg.clearRect(0, 0, c.width, c.height); cg.drawImage(t, 0, 0); cg.restore(); return c;
}

// ---------- 1. 地面铺装 ----------
{
  const baseTC = townCobble;
  townCobble = function (g, x, y, r, d2, tone, pass, ci, cj) {
    const th = townTheme(); if (!th || ci == null) return baseTC(g, x, y, r, d2, tone, pass);
    if (th.key === 'oasis') return ttSlab(g, r, d2, tone, pass, ci, cj);
    if (th.key === 'dock') return ttPlank(g, r, d2, pass, ci, cj);
    return ttStone(g, x, y, r, d2, tone, pass, ci, cj, th);
  };
}
// 绿洲：砂岩大方石（2×2 格一块，错缝），中心一圈彩色马赛克
function ttSlab(g, r, d2, tone, pass, ci, cj) {
  const by = Math.floor(cj / 2), off = by % 2; if ((ci + off) % 2 || cj % 2) return;
  if (d2 > 0.75 && hash2(ci * 3 + 1, cj * 5 + 2) < (d2 - 0.75) * 3) return;
  const x = ci * 8, y = cj * 8, s = 16;
  if (pass === 0) { g.fillStyle = col('#5a4628', 0, d2 > 0.7 ? 0.5 : 0.85); g.fillRect(x - 0.4, y - 0.4, s + 0.8, s + 0.8); return; }
  const h = hash2(ci, cj), t = tone * 0.6 + (h - 0.5) * 14, mosaic = d2 > 0.012 && d2 < 0.024;
  const base = mosaic ? (((ci >> 1) + (cj >> 1)) % 2 ? '#3a8a8a' : '#b8643a') : '#c4a674';
  g.fillStyle = lg(g, x, y, x + s, y + s, [col(base, t + 20), col(base, t), col(base, t - 24)]); g.fillRect(x + 0.7, y + 0.7, s - 1.4, s - 1.4);
  g.fillStyle = 'rgba(255,246,220,0.18)'; g.fillRect(x + 0.7, y + 0.7, s - 1.4, 0.9); g.fillRect(x + 0.7, y + 0.7, 0.9, s - 1.4);
  g.fillStyle = 'rgba(60,40,16,0.35)'; g.fillRect(x + 0.7, y + s - 1.5, s - 1.4, 0.8); g.fillRect(x + s - 1.5, y + 0.7, 0.8, s - 1.4);
  if (mosaic) { g.strokeStyle = 'rgba(240,220,160,0.6)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(x + s / 2, y + 2); g.lineTo(x + s - 2, y + s / 2); g.lineTo(x + s / 2, y + s - 2); g.lineTo(x + 2, y + s / 2); g.closePath(); g.stroke(); }
  for (let i = 0; i < 4; i++) { g.fillStyle = r() < 0.5 ? 'rgba(80,56,24,0.2)' : 'rgba(255,240,200,0.14)'; g.beginPath(); g.ellipse(x + 2 + r() * (s - 4), y + 2 + r() * (s - 4), 0.6 + r() * 1.6, 0.5 + r(), r() * 3, 0, 6.283); g.fill(); }
  if (r() < 0.18) { g.strokeStyle = 'rgba(50,32,12,0.5)'; g.lineWidth = 0.35; g.beginPath(); let px = x + r() * s, py = y + 1; g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (r() - 0.5) * 5; py += 3 + r() * 2; g.lineTo(px, Math.min(py, y + s - 1)); } g.stroke(); }
  if (r() < 0.35 || d2 > 0.5) blot(g, x + r() * s, y + r() * s, 4 + r() * 6, '#e0c890', 0.25 + Math.min(0.3, d2 * 0.3));  // 吹进来的细沙
}
// 码头：长条木板（沿 x 方向，接缝错开），边缘长青苔、受潮发黑
function ttPlank(g, r, d2, pass, ci, cj) {
  if (d2 > 0.78 && hash2(ci * 7 + 3, cj) < (d2 - 0.78) * 4) return;
  const x = ci * 8, y = cj * 8, k = (ci + (cj * 7) % 5), pid = Math.floor(k / 5), end = k % 5 === 0;
  if (pass === 0) { g.fillStyle = 'rgba(12,16,10,0.9)'; g.fillRect(x - 0.3, y - 0.3, 8.6, 8.6); return; }
  const t = hash2(pid, cj) * 30 - 15, wet = Math.max(0, d2 - 0.4) * 50, wood = col('#7a5a36', t - wet);
  for (const [y0, hh] of [[0.5, 3.4], [4.3, 3.2]]) {
    g.fillStyle = lg(g, x, y + y0, x, y + y0 + hh, [shade(wood, 16), wood, shade(wood, -22)]); g.fillRect(x + (end ? 0.6 : 0), y + y0, end ? 7.4 : 8, hh);
    g.strokeStyle = 'rgba(40,24,10,0.35)'; g.lineWidth = 0.22; g.beginPath(); g.moveTo(x, y + y0 + hh * (0.3 + r() * 0.4)); g.lineTo(x + 8, y + y0 + hh * (0.3 + r() * 0.4)); g.stroke();
  }
  if (end) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(x, y + 0.5, 0.6, 7); for (const yy of [2.2, 5.9]) { g.fillStyle = '#2a2a2e'; g.beginPath(); g.arc(x + 1.6, y + yy, 0.45, 0, 6.283); g.fill(); g.fillStyle = 'rgba(200,200,210,0.35)'; g.fillRect(x + 1.4, y + yy - 0.4, 0.3, 0.3); } }
  if (r() < 0.05) { g.fillStyle = 'rgba(20,12,4,0.8)'; g.beginPath(); g.ellipse(x + 2 + r() * 4, y + 2 + r() * 4, 0.9, 0.6, 0, 0, 6.283); g.fill(); }
  if (d2 > 0.35 && r() < 0.35) blot(g, x + r() * 8, y + r() * 8, 2 + r() * 4, r() < 0.5 ? '#4a7a2a' : '#2e5a1c', 0.35);
}
// 要塞 / 雪原：块石路（复用圆石造型，换色），要塞地面带熔岩沟，雪原被积雪覆盖
function ttStone(g, x, y, r, d2, tone, pass, ci, cj, th) {
  const fort = th.key === 'fort';
  if (d2 > 0.8 && r() < (d2 - 0.8) * 3.5) return;
  const lava = false;
  const snowN = !fort ? Math.sin(ci * 0.17 + cj * 0.05) * Math.cos(cj * 0.13 - ci * 0.09) * 0.5 + d2 * 0.9 : 0;
  if (pass === 0) {
    if (lava) { g.fillStyle = 'rgba(20,8,4,0.95)'; g.beginPath(); g.ellipse(x + 4, y + 4, 7.4, 7, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,100,24,0.85)'; g.beginPath(); g.ellipse(x + 4, y + 4, 5.6, 5.2, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,214,120,0.6)'; g.beginPath(); g.ellipse(x + 4, y + 4, 2.8, 2.4, 0, 0, 6.283); g.fill(); return; }
    if (!fort && snowN > 0.55) { g.fillStyle = col('#e6edf6', tone * 0.2); g.beginPath(); g.ellipse(x + 4, y + 4, 6.6, 6.2, 0, 0, 6.283); g.fill(); return; }
    g.fillStyle = col(fort ? '#140e0e' : '#4a5058', tone * 0.25, d2 > 0.75 ? 0.6 : 0.95); g.beginPath(); g.ellipse(x + 4, y + 4, 5.6, 5.3, 0, 0, 6.283); g.fill(); return;
  }
  if (lava) { g.fillStyle = 'rgba(255,120,30,0.75)'; g.beginPath(); g.ellipse(x + 4, y + 4, 4.6, 4.2, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(255,230,150,0.55)'; g.beginPath(); g.ellipse(x + 4, y + 4, 1.8, 1.5, 0, 0, 6.283); g.fill(); return; }
  const cx = x + 4, cy = y + 4;
  if (!fort && snowN > 0.55) { // 积雪盖住的石块
    if (r() < 0.25) { g.fillStyle = 'rgba(150,170,200,0.18)'; g.beginPath(); g.ellipse(cx, cy, 4 + r() * 3, 1.4, 0, 0, 6.283); g.fill(); }
    if (r() < 0.1) { g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(cx + (r() - 0.5) * 6, cy + (r() - 0.5) * 6, 0.5, 0.5); }
    return;
  }
  const n = 7, pts = [], R0 = 2.9 + r() * 1.1, ax = 0.82 + r() * 0.4, rot = r() * 6.283;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.35, rr = R0 * (0.72 + r() * 0.4), ux = Math.cos(a) * rr * ax, uy = Math.sin(a) * rr / ax; pts.push([cx + ux * Math.cos(rot) - uy * Math.sin(rot), cy + ux * Math.sin(rot) + uy * Math.cos(rot)]); }
  const base = fort ? '#4e474c' : '#7e8890';
  poly(g, pts.map(p => [p[0] + 0.7, p[1] + 0.8]), 'rgba(0,0,0,0.5)');
  poly(g, pts, lg(g, cx - 3, cy - 3, cx + 3, cy + 3, [col(base, tone + 24), col(base, tone), col(base, tone - 26)]));
  g.strokeStyle = fort ? 'rgba(255,190,150,0.12)' : 'rgba(255,255,255,0.22)'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(pts[4][0], pts[4][1]); g.lineTo(pts[5][0], pts[5][1]); g.lineTo(pts[6][0], pts[6][1]); g.stroke();
  if (!fort && snowN > 0.25) { g.fillStyle = 'rgba(240,246,255,0.85)'; g.beginPath(); g.ellipse(cx - 0.8, cy - 1.2, 2.6, 1.6, rot, 0, 6.283); g.fill(); }   // 石面残雪
  if (fort && r() < 0.06) { g.fillStyle = 'rgba(255,120,40,0.55)'; g.fillRect(cx - 1.5 + r() * 3, cy - 1.5 + r() * 3, 0.6, 0.6); }
}
// 广场外的地面氛围（在 bakeExtra 里叠加）
{
  const baseBE = bakeExtra;
  bakeExtra = function (g, style, each, base, act) {
    baseBE(g, style, each, base, act);
    const th = style === 'town' ? TOWN_THEME[act] : null; if (!th || !G.map) return;
    const W = G.map.w * 32, H = G.map.h * 32, D = (x, y) => { const dx = (x - W / 2) / (W * 0.36), dy = (y - H / 2) / (H * 0.34); return dx * dx + dy * dy; };
    if (th.key === 'oasis') {
      each(60, 1500, (x, y, r) => { if (D(x, y) > 0.55) blot(g, x, y, 10 + r() * 22, r() < 0.7 ? '#d8bc84' : '#7a5a30', 0.22 + r() * 0.15); });
      each(61, 900, (x, y, r) => { if (D(x, y) < 0.7) return; const L = 20 + r() * 30, ph = r() * 6; for (const [o, c] of [[0, 'rgba(255,240,205,0.22)'], [1.6, 'rgba(90,60,20,0.18)']]) { g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); for (let k = 0; k <= L; k += 3) { const yy = y + o + Math.sin(k / 9 + ph) * 1.6; k ? g.lineTo(x + k - L / 2, yy) : g.moveTo(x + k - L / 2, yy); } g.stroke(); } });
    } else if (th.key === 'dock') {
      each(60, 1400, (x, y, r) => { if (D(x, y) > 0.6) blot(g, x, y, 8 + r() * 20, r() < 0.6 ? '#3e6a22' : '#1a2a12', 0.3 + r() * 0.2); });
      each(61, 9000, (x, y, r) => { if (D(x, y) < 0.8) return; g.fillStyle = 'rgba(10,22,24,0.75)'; g.beginPath(); g.ellipse(x, y, 7 + r() * 9, 3.5 + r() * 4, r() * 3, 0, 6.283); g.fill(); g.fillStyle = 'rgba(150,210,200,0.16)'; g.beginPath(); g.ellipse(x - 2, y - 1, 4, 1, 0.2, 0, 6.283); g.fill(); if (r() < 0.6) { g.fillStyle = '#3a7a3a'; g.beginPath(); g.ellipse(x + 3, y + 1, 1.8, 1, 0, 0.4, 6.0); g.fill(); } });
      each(62, 2600, (x, y, r) => { if (D(x, y) < 0.7) return; for (let k = 0; k < 5; k++) { g.strokeStyle = col(r() < 0.5 ? '#5a8a2a' : '#3a6a1e', 0, 0.8); g.lineWidth = 0.5; const a = -1.57 + (r() - 0.5) * 1.2, L = 3 + r() * 5, bx = x + (r() - 0.5) * 6; g.beginPath(); g.moveTo(bx, y); g.lineTo(bx + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } });
    } else if (th.key === 'fort') {
      each(60, 1300, (x, y, r) => blot(g, x, y, 8 + r() * 18, r() < 0.7 ? '#000000' : '#5a4a44', 0.2 + r() * 0.15));
      each(61, 3200, (x, y, r) => { if (D(x, y) < 0.6) return; g.strokeStyle = 'rgba(255,100,30,0.55)'; g.lineWidth = 0.6; g.beginPath(); let px = x, py = y, a = r() * 6.283; g.moveTo(px, py); for (let k = 0; k < 6; k++) { a += (r() - 0.5) * 1.3; px += Math.cos(a) * 4; py += Math.sin(a) * 4; g.lineTo(px, py); } g.stroke(); g.strokeStyle = 'rgba(255,220,140,0.5)'; g.lineWidth = 0.25; g.stroke(); });
      // 熔岩沟：隐式曲线密集采样，画成连续的发光沟渠
      const F = (x, y) => Math.sin(x / 8 * 0.11 + Math.cos(y / 8 * 0.06) * 2.2) + Math.cos(y / 8 * 0.09 + x / 8 * 0.03) * 0.6;
      const pts = []; each(63, 5, (x, y) => { if (D(x, y) < 0.08) return; const f = Math.abs(F(x, y)); if (f < 0.09) pts.push([x, y, f]); });
      for (const [x, y, f] of pts) { g.fillStyle = 'rgba(14,6,4,0.9)'; g.beginPath(); g.arc(x, y, 2.2, 0, 6.283); g.fill(); }
      for (const [x, y, f] of pts) if (f < 0.055) { g.fillStyle = f < 0.02 ? 'rgba(255,226,140,0.9)' : 'rgba(255,104,26,0.85)'; g.beginPath(); g.arc(x, y, f < 0.02 ? 1.1 : 1.7, 0, 6.283); g.fill(); }
      each(62, 1800, (x, y, r) => { g.fillStyle = r() < 0.3 ? 'rgba(255,120,40,0.7)' : 'rgba(150,140,130,0.4)'; g.fillRect(x, y, 0.7, 0.7); });
    } else if (th.key === 'frost') {
      each(60, 600, (x, y, r) => { const d = D(x, y); if (d < 0.35) return; blot(g, x, y, 12 + r() * 26, '#f2f6fc', Math.min(0.85, 0.35 + (d - 0.35) * 0.9) * (0.6 + r() * 0.4)); });
      each(61, 1200, (x, y, r) => { if (D(x, y) < 0.25) return; g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x, y, 0.5, 0.5); });
      each(62, 5000, (x, y, r) => { if (D(x, y) < 0.5) return; g.strokeStyle = 'rgba(120,140,170,0.35)'; g.lineWidth = 0.8; g.beginPath(); g.arc(x, y, 10 + r() * 10, 3.6, 5.8); g.stroke(); });
    }
  };
}

// ---------- 2. 房屋墙体与围墙 ----------
function ttFace(th, side, h, rng, variant) {
  return g => {
    const L = side === 'L';
    if (th === 'adobe') {
      const base = L ? '#c29c6e' : '#94724a';
      g.fillStyle = lg(g, 0, 0, 0, h, [shade(base, 8), base, shade(base, -16)]); g.fillRect(0, 0, 32, h);
      for (let y = 8, row = 0; y < h; y += 5.5, row++) for (let x = (row % 2) * 4 - 4; x < 32; x += 8) { g.strokeStyle = 'rgba(80,52,22,0.16)'; g.lineWidth = 0.35; g.strokeRect(x + 0.4, y, 7.4, 5.2); }
      for (let i = 0; i < 6; i++) blot(g, rng() * 32, 8 + rng() * (h - 10), 3 + rng() * 6, rng() < 0.5 ? '#f0d8a8' : '#6a4a24', 0.22);
      for (let x = 3; x < 32; x += 7) { g.fillStyle = '#3a2412'; g.beginPath(); g.ellipse(x, 6.5, 1.3, 1.1, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 1, 7.6, 2.4, 2.6); }
      if (rng() < 0.6) { g.strokeStyle = 'rgba(60,36,14,0.45)'; g.lineWidth = 0.4; g.beginPath(); let px = 4 + rng() * 24, py = 10; g.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (rng() - 0.5) * 4; py += 4 + rng() * 4; g.lineTo(px, py); } g.stroke(); }
      if (L && variant === 1) { const u = 16, v = h * 0.3; g.fillStyle = '#1a0e06'; g.beginPath(); g.moveTo(u - 5, v + 9); g.lineTo(u - 5, v + 2); g.arc(u, v + 2, 5, Math.PI, 0); g.lineTo(u + 5, v + 9); g.fill(); g.fillStyle = 'rgba(255,190,100,0.5)'; g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = 0.5; for (let k = -3; k <= 3; k += 2) { g.beginPath(); g.moveTo(u + k, v - 2); g.lineTo(u + k, v + 9); g.stroke(); } g.beginPath(); g.moveTo(u - 5, v + 4); g.lineTo(u + 5, v + 4); g.stroke(); }
      if (L && variant === 2) { const u = 16, v = h * 0.4; g.fillStyle = '#140a04'; g.beginPath(); g.moveTo(u - 6, h); g.lineTo(u - 6, v + 5); g.arc(u, v + 5, 6, Math.PI, 0); g.lineTo(u + 6, h); g.fill(); for (let k = 0; k < 4; k++) { g.fillStyle = k % 2 ? '#c8b48a' : '#a83a24'; g.fillRect(u - 5.6 + k * 2.8, v + 3, 2.8, h - v - 4); } g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(u - 6, v + 3, 12, 2); }
    } else if (th === 'bamboo') {
      const base = L ? '#a8a056' : '#7a7438';
      g.fillStyle = shade(base, -40); g.fillRect(0, 0, 32, h);
      for (let x = 0; x < 32; x += 3.2) { const c = col(base, rng() * 24 - 12); g.fillStyle = lg(g, x, 0, x + 3.2, 0, [shade(c, 25), c, shade(c, -30)]); g.fillRect(x + 0.2, 4, 2.9, h - 4); for (let y = 6 + rng() * 6; y < h; y += 8 + rng() * 3) { g.fillStyle = shade(c, -40); g.fillRect(x + 0.2, y, 2.9, 0.7); g.fillStyle = shade(c, 30); g.fillRect(x + 0.2, y + 0.7, 2.9, 0.35); } }
      for (const y of [10, h * 0.6]) { g.fillStyle = '#5a3a1c'; g.fillRect(0, y, 32, 1.4); for (let x = 1; x < 32; x += 3.2) { g.fillStyle = '#7a5a2a'; g.fillRect(x, y - 0.4, 1, 2.2); } }
      for (let i = 0; i < 3; i++) { g.strokeStyle = 'rgba(50,110,30,0.8)'; g.lineWidth = 0.8; g.beginPath(); let px = rng() * 32, py = 3; g.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (rng() - 0.5) * 4; py += 3 + rng() * 3; g.lineTo(px, py); } g.stroke(); for (let k = 0; k < 4; k++) { g.fillStyle = '#3a8a2a'; g.beginPath(); g.ellipse(px + (rng() - 0.5) * 6, 4 + rng() * py, 1.4, 0.7, rng() * 3, 0, 6.283); g.fill(); } }
      if (L && variant === 1) { const u = 16, v = h * 0.28; g.fillStyle = '#1a1408'; g.fillRect(u - 5, v, 10, 8); g.fillStyle = 'rgba(255,210,120,0.45)'; g.fillRect(u - 4.4, v + 0.6, 8.8, 6.8); g.strokeStyle = '#8a7040'; g.lineWidth = 0.4; for (let k = -4; k < 5; k += 1.6) { g.beginPath(); g.moveTo(u + k, v); g.lineTo(u + k, v + 8); g.stroke(); } }
      if (L && variant === 2) { const u = 16, v = h * 0.4; g.fillStyle = '#100c04'; g.fillRect(u - 6, v, 12, h - v); for (let k = 0; k < 7; k++) { g.strokeStyle = k % 2 ? '#c0a060' : '#8a7040'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(u - 5 + k * 1.7, v + 1); g.lineTo(u - 5 + k * 1.7 + 0.4, h - 1); g.stroke(); } }
    } else if (th === 'stone') {
      const base = L ? '#57505a' : '#3a3540';
      g.fillStyle = shade(base, -30); g.fillRect(0, 0, 32, h);
      for (let y = 2, row = 0; y < h; y += 7, row++) for (let x = (row % 2) * 5 - 5; x < 32; x += 10) { const c = col(base, rng() * 18 - 9); g.fillStyle = lg(g, x, y, x, y + 6.4, [shade(c, 14), c, shade(c, -18)]); g.fillRect(x + 0.5, y + 0.4, 9.2, 6.2); if (rng() < 0.1) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + 2, y + 2, 3, 1); } }
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, h - 4, 32, 4);
      if (L && variant === 1) { const u = 16, v = h * 0.25; g.fillStyle = '#080404'; g.fillRect(u - 1.8, v, 3.6, 11); g.fillStyle = 'rgba(255,120,40,0.6)'; g.fillRect(u - 1.2, v + 1, 2.4, 9); g.fillStyle = '#6a6470'; g.fillRect(u - 3, v - 1.2, 6, 1.2); }
      if (L && variant === 2) { const u = 16, v = h * 0.42; g.fillStyle = '#0c0806'; g.fillRect(u - 6.4, v - 0.6, 12.8, h - v + 0.6); g.fillStyle = lg(g, u - 6, 0, u + 6, 0, ['#4a3020', '#3a2414']); g.fillRect(u - 5.6, v, 11.2, h - v); for (const y of [v + 3, h - 5]) { g.fillStyle = '#2a2a30'; g.fillRect(u - 5.6, y, 11.2, 1.4); for (let x = u - 4.6; x < u + 5; x += 3) { g.fillStyle = '#8a8a90'; g.fillRect(x, y + 0.4, 0.6, 0.6); } } }
    } else if (th === 'log') {
      const base = L ? '#6e4e32' : '#4a3220';
      g.fillStyle = shade(base, -30); g.fillRect(0, 0, 32, h);
      for (let y = 3; y < h; y += 5) { const c = col(base, rng() * 18 - 9); g.fillStyle = lg(g, 0, y, 0, y + 5, [shade(c, 22), c, shade(c, -34)]); g.fillRect(-1, y, 34, 4.8); g.strokeStyle = 'rgba(30,18,8,0.4)'; g.lineWidth = 0.25; g.beginPath(); g.moveTo(0, y + 2 + rng()); g.lineTo(32, y + 2 + rng()); g.stroke();
        for (const ex of [1.6, 30.4]) { g.fillStyle = rg(g, ex, y + 2.4, 0.2, 2.4, ['#c8a070', '#8a6038', '#4a3018']); g.beginPath(); g.ellipse(ex, y + 2.4, 2, 2.3, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(70,40,16,0.6)'; g.lineWidth = 0.2; g.beginPath(); g.ellipse(ex, y + 2.4, 1, 1.2, 0, 0, 6.283); g.stroke(); } }
      g.fillStyle = lg(g, 0, h - 9, 0, h, ['rgba(240,246,255,0)', 'rgba(240,246,255,0.95)']); g.fillRect(0, h - 9, 32, 9);   // 墙根积雪
      if (L && variant === 1) { const u = 16, v = h * 0.28; g.fillStyle = '#1a1006'; g.fillRect(u - 5, v, 10, 9); g.fillStyle = 'rgba(255,200,110,0.55)'; g.fillRect(u - 4.3, v + 0.7, 8.6, 7.6); g.fillStyle = '#3a2614'; g.fillRect(u - 0.4, v, 0.8, 9); g.fillRect(u - 5, v + 4.1, 10, 0.8); g.fillStyle = '#eef4fc'; g.fillRect(u - 6, v + 9, 12, 1.4); g.fillStyle = 'rgba(255,255,255,0.4)'; g.fillRect(u - 4.3, v + 6.4, 8.6, 1.9); }
      if (L && variant === 2) { const u = 16, v = h * 0.4; g.fillStyle = '#100804'; g.fillRect(u - 6, v, 12, h - v); g.fillStyle = '#5a3a20'; for (let x = u - 5.4; x < u + 5.6; x += 2.7) g.fillRect(x, v + 0.6, 2.2, h - v); g.fillStyle = '#2a2a30'; g.fillRect(u - 5.6, v + 4, 11.2, 1); g.fillRect(u - 5.6, h - 7, 11.2, 1); }
    }
    g.fillStyle = lg(g, 0, 0, 0, h, ['rgba(0,0,0,0.6)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.08)', 'rgba(0,0,0,0.45)']); g.fillRect(0, 0, 32, h);
  };
}
function ttWall(th, rng, variant, h, T, topC) {
  const c = mkC(64 * RS, (32 + h + T) * RS), g = c.getContext('2d');
  for (const side of ['L', 'R']) { faceXf(g, side, T); g.save(); g.beginPath(); g.rect(0, 0, 32, h); g.clip(); ttFace(th, side, h, rng, side === 'L' ? variant : 0)(g); g.restore(); }
  g.setTransform(RS, 0, 0, RS, 0, 0);
  const top = [[32, T], [64, 16 + T], [32, 32 + T], [0, 16 + T]];
  poly(g, top, lg(g, 0, T, 64, 32 + T, [shade(topC, 10), topC, shade(topC, -25)]), 'rgba(0,0,0,0.5)', 0.6);
  if (th === 'adobe') { g.strokeStyle = shade(topC, 25); g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, 16 + T); g.lineTo(32, 32 + T); g.lineTo(64, 16 + T); g.stroke(); for (let i = 0; i < 5; i++) blot(g, 16 + rng() * 32, T + 8 + rng() * 16, 3 + rng() * 4, '#6a4a24', 0.2); }
  g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(32, 32 + T + 0.5); g.lineTo(32, 32 + T + h); g.stroke();
  return { c, h, T };
}
{
  const baseWS = wallSet;
  wallSet = function (kind, topC, seed, act) {
    const th = townTheme(); if (!th || (kind !== 'hut' && kind !== 'palisade')) return baseWS(kind, topC, seed, act);
    if (kind === 'palisade' && th.wall === 'brick') return baseWS('brick', '#3c363c', seed, 3);
    const key = 'W|' + kind + '|T' + th.key; if (R.spr.has(key)) return R.spr.get(key);
    const rng = mulberry32(seed + 17); let arr;
    if (kind === 'hut') {
      const topH = { adobe: '#b8946a', bamboo: '#6a6a30', stone: '#3a343a', log: '#e8eef6' }[th.hut];
      arr = [[0, 4], [1, 1], [2, 0.6]].map(([v, w]) => Object.assign(ttWall(th.hut, rng, v, 58, 8, topH), { w }));
    } else if (th.wall === 'adobe') arr = [0, 1, 2].map(() => Object.assign(ttWall('adobe', rng, 0, 46, 2, '#c8a676'), { w: 1 }));
    else {
      arr = [0, 1, 2].map(() => { const s = makePalisade(rng); if (th.wall === 'bamboo') ttTint(s.c, '#b8b048', 0.75); if (th.snow) ttSnowCap(s.c, 2.6); return Object.assign(s, { w: 1 }); });
    }
    if (th.snow && kind === 'hut') arr.forEach(s => ttSnowCap(s.c, 1.6, 0.9));
    arr.tot = arr.reduce((a, b) => a + b.w, 0); R.spr.set(key, arr); return arr;
  };
}

// ---------- 3. 屋顶 ----------
{
  const baseTh = townThatch;
  townThatch = function (g, A, B, C, D, base, r, lit) {
    const th = townTheme(); if (!th) return baseTh(g, A, B, C, D, base, r, lit);
    const at = (u, v) => [lerp(lerp(A[0], B[0], u), lerp(D[0], C[0], u), v), lerp(lerp(A[1], B[1], u), lerp(D[1], C[1], u), v)];
    if (th.roof === 'slate') {
      g.save(); poly(g, [A, B, C, D]); g.clip();
      g.fillStyle = lg(g, A[0], A[1], D[0], D[1], [col('#4a4652', lit + 6), col('#36323c', lit), col('#24202a', lit)]); g.fillRect(-400, -400, 800, 800);
      for (let v = 0, row = 0; v < 1; v += 0.085, row++) for (let u = (row % 2) * 0.035 - 0.035; u < 1; u += 0.07) {
        const p0 = at(u, v), p1 = at(u + 0.066, v), p2 = at(u + 0.066, v + 0.09), p3 = at(u, v + 0.09), t = r() * 20 - 10;
        poly(g, [p0, p1, [p2[0], p2[1]], [lerp(p3[0], p2[0], 0.5), lerp(p3[1], p2[1], 0.5) + 0.8], p3], col('#423e48', t + lit), 'rgba(0,0,0,0.55)', 0.35);
        if (r() < 0.08) { g.fillStyle = 'rgba(255,120,50,0.12)'; poly(g, [p0, p1, p2, p3]); g.fill(); }
      }
      g.restore(); g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(D[0], D[1]); g.lineTo(C[0], C[1]); g.stroke();
      return;
    }
    if (th.roof === 'palm') {
      baseTh(g, A, B, C, D, '#6e6a34', r, lit);
      g.save(); poly(g, [A, B, C, D]); g.clip();
      for (let v = 0.04; v < 1.05; v += 0.13) for (let u = 0; u < 1.02; u += 0.09) {
        const p = at(u + (r() - 0.5) * 0.04, v), q = at(u + (r() - 0.5) * 0.06, Math.min(1.08, v + 0.2)), c = col(r() < 0.5 ? '#6a8a2e' : '#8a8a3a', lit + r() * 20 - 10);
        g.strokeStyle = shade(c, -40); g.lineWidth = 0.5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke();
        for (let k = 0.15; k < 1; k += 0.17) { const m = [lerp(p[0], q[0], k), lerp(p[1], q[1], k)]; g.strokeStyle = c; g.lineWidth = 0.8; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(m[0], m[1]); g.lineTo(m[0] + s * 2.2, m[1] + 1.6); g.stroke(); } }
      }
      g.restore();
      for (let u = 0; u <= 1; u += 0.05) { const p = at(u, 1); g.strokeStyle = col('#5a7a24', r() * 20 - 10, 0.9); g.lineWidth = 0.7; g.beginPath(); g.moveTo(p[0], p[1] - 1); g.lineTo(p[0] + (r() - 0.5) * 2, p[1] + 2.5 + r() * 2.5); g.stroke(); }
      return;
    }
    if (th.roof === 'snow') {
      baseTh(g, A, B, C, D, base, r, lit);
      g.save(); poly(g, [A, B, C, D]); g.clip();
      g.fillStyle = lg(g, A[0], A[1], D[0], D[1], [col('#ffffff', lit), col('#eaf1fa', lit), col('#c8d6e8', lit)]);
      g.beginPath(); const N = 24; for (let i = 0; i <= N; i++) { const p = at(i / N, 0); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } for (let i = N; i >= 0; i--) { const p = at(i / N, 0.78 + Math.sin(i * 1.7) * 0.06 + r() * 0.04); g.lineTo(p[0], p[1]); } g.closePath(); g.fill();
      for (let i = 0; i < 30; i++) { const p = at(r(), r() * 0.75); g.fillStyle = 'rgba(160,180,210,0.25)'; g.beginPath(); g.ellipse(p[0], p[1], 2 + r() * 3, 0.8, 0, 0, 6.283); g.fill(); }
      g.restore();
      for (let u = 0.03; u < 1; u += 0.06 + r() * 0.05) { const p = at(u, 1), L = 1.5 + r() * 4; g.fillStyle = 'rgba(220,236,255,0.85)'; g.beginPath(); g.moveTo(p[0] - 0.6, p[1]); g.lineTo(p[0] + 0.6, p[1]); g.lineTo(p[0], p[1] + L); g.closePath(); g.fill(); }
      return;
    }
    return baseTh(g, A, B, C, D, base, r, lit);
  };
  const baseRoof = townRoof;
  townRoof = function (h, idx) {
    const th = townTheme();
    if (th && th.roof === 'flat') return ttFlatRoof(h, idx);
    const S = baseRoof(h, idx);
    if (th && th.snow) ttSnowCap(S.c, 2, 1);
    return S;
  };
}
// 绿洲平顶：女儿墙 + 外露木梁 + 屋顶杂物（地毯、陶罐、晾布）
function ttFlatRoof(h, idx) {
  const r = mulberry32(5101 + idx * 97), Hw = 58, Ht = Hw + 1, Hp = Ht + 5, o = 2;
  const { X0, Y0, X1, Y1 } = h, cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2;
  const P = (x, y, H) => [(x - cx) - (y - cy), ((x - cx) + (y - cy)) / 2 - H];
  const all = [P(X0 - o, Y0 - o, Hp + 12), P(X1 + o, Y0 - o, Hp + 12), P(X0 - o, Y1 + o, Hp), P(X1 + o, Y1 + o, Hp), P(X0, Y1, Hw - 10), P(X1, Y1, Hw - 10), P(X1, Y0, Hw - 10)];
  const minx = Math.min(...all.map(p => p[0])) - 6, maxx = Math.max(...all.map(p => p[0])) + 6, miny = Math.min(...all.map(p => p[1])) - 6, maxy = Math.max(...all.map(p => p[1])) + 6;
  const W = Math.ceil(maxx - minx), H = Math.ceil(maxy - miny), c = mkC(W * RS, H * RS), g = c.getContext('2d');
  g.setTransform(RS, 0, 0, RS, -minx * RS, -miny * RS); g.lineCap = 'round'; g.lineJoin = 'round';
  const sand = ['#c8a676', '#bc9a6c', '#d0b082'][idx % 3];
  // 墙顶阴影 + 木梁头
  g.fillStyle = 'rgba(0,0,0,0.25)'; poly(g, [P(X0, Y1, Hw), P(X1, Y1, Hw), P(X1, Y1, Hw - 6), P(X0, Y1, Hw - 6)]); g.fill(); poly(g, [P(X1, Y0, Hw), P(X1, Y1, Hw), P(X1, Y1, Hw - 6), P(X1, Y0, Hw - 6)]); g.fill();
  for (let x = X0 + 10; x < X1 - 4; x += 16) { const p = P(x, Y1 + 1, Hw - 3); g.fillStyle = '#3a2412'; g.beginPath(); g.ellipse(p[0], p[1], 1.6, 1.3, 0, 0, 6.283); g.fill(); g.fillStyle = '#7a5430'; g.beginPath(); g.ellipse(p[0] - 0.3, p[1] - 0.3, 0.9, 0.7, 0, 0, 6.283); g.fill(); }
  for (let y = Y0 + 10; y < Y1 - 4; y += 16) { const p = P(X1 + 1, y, Hw - 3); g.fillStyle = '#3a2412'; g.beginPath(); g.ellipse(p[0], p[1], 1.6, 1.3, 0, 0, 6.283); g.fill(); }
  // 屋面
  const roof = [P(X0 - o, Y0 - o, Ht), P(X1 + o, Y0 - o, Ht), P(X1 + o, Y1 + o, Ht), P(X0 - o, Y1 + o, Ht)];
  poly(g, roof, lg(g, roof[0][0], roof[0][1], roof[2][0], roof[2][1], [shade(sand, 10), sand, shade(sand, -14)]));
  g.save(); poly(g, roof); g.clip();
  for (let i = 0; i < 14; i++) { const p = P(lerp(X0, X1, r()), lerp(Y0, Y1, r()), Ht); blot(g, p[0], p[1], 4 + r() * 8, r() < 0.5 ? '#f0d8a8' : '#6a4a24', 0.2); }
  // 地毯
  { const ux = lerp(X0, X1, 0.2 + r() * 0.3), uy = lerp(Y0, Y1, 0.25 + r() * 0.3), w = 22, d = 14, cc = ['#a02a24', '#2a4a8a', '#8a2a6a'][idx % 3];
    poly(g, [P(ux, uy, Ht), P(ux + w, uy, Ht), P(ux + w, uy + d, Ht), P(ux, uy + d, Ht)], cc, 'rgba(0,0,0,0.4)', 0.4);
    poly(g, [P(ux + 2.5, uy + 2.5, Ht), P(ux + w - 2.5, uy + 2.5, Ht), P(ux + w - 2.5, uy + d - 2.5, Ht), P(ux + 2.5, uy + d - 2.5, Ht)], null, '#e0c060', 0.6);
    const m = P(ux + w / 2, uy + d / 2, Ht); g.fillStyle = '#e0c060'; g.beginPath(); g.moveTo(m[0], m[1] - 2.4); g.lineTo(m[0] + 4, m[1]); g.lineTo(m[0], m[1] + 2.4); g.lineTo(m[0] - 4, m[1]); g.closePath(); g.fill(); }
  g.restore();
  // 女儿墙（四边；南、东两边可见外侧面）
  const rim = (a, b, face) => { const a1 = [a[0], a[1] - (Hp - Ht)], b1 = [b[0], b[1] - (Hp - Ht)]; if (face) poly(g, [a, b, b1, a1], lg(g, 0, a1[1], 0, a[1], [shade(sand, -8), shade(sand, -30)]), 'rgba(0,0,0,0.4)', 0.4); g.strokeStyle = shade(sand, 26); g.lineWidth = 2.2; g.beginPath(); g.moveTo(a1[0], a1[1]); g.lineTo(b1[0], b1[1]); g.stroke(); };
  rim(P(X0 - o, Y0 - o, Ht), P(X1 + o, Y0 - o, Ht), false); rim(P(X0 - o, Y0 - o, Ht), P(X0 - o, Y1 + o, Ht), false);
  // 陶罐、晾布杆
  for (let i = 0; i < 3; i++) { const p = P(lerp(X0 + 6, X1 - 6, r()), lerp(Y0 + 6, Y0 + 16, r()), Ht); g.fillStyle = rg(g, p[0] - 1, p[1] - 4, 0.5, 4, ['#e0a070', '#b0603a', '#5a2a14']); g.beginPath(); g.ellipse(p[0], p[1] - 2.6, 2.6, 3, 0, 0, 6.283); g.fill(); g.fillStyle = '#3a1a0a'; g.beginPath(); g.ellipse(p[0], p[1] - 5.4, 1.2, 0.5, 0, 0, 6.283); g.fill(); }
  if (idx % 2 === 0) { const a = P(X0 + 6, Y0 + 8, Ht), b = P(X0 + 6, Y1 - 8, Ht); for (const q of [a, b]) { g.strokeStyle = '#4a3018'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] - 12); g.stroke(); } g.strokeStyle = '#8a7a5a'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(a[0], a[1] - 12); g.lineTo(b[0], b[1] - 12); g.stroke(); for (let k = 0.15; k < 0.85; k += 0.25) { const m = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - 12]; g.fillStyle = ['#c03a2a', '#e8dcc0', '#2a6aa0'][Math.floor(k * 4) % 3]; g.beginPath(); g.moveTo(m[0] - 3, m[1]); g.lineTo(m[0] + 3, m[1] + 1.4); g.lineTo(m[0] + 2.6, m[1] + 8); g.lineTo(m[0] - 3.2, m[1] + 6.4); g.closePath(); g.fill(); } }
  rim(P(X0 - o, Y1 + o, Ht), P(X1 + o, Y1 + o, Ht), true); rim(P(X1 + o, Y0 - o, Ht), P(X1 + o, Y1 + o, Ht), true);
  return { c, w: W, h: H, ax: -minx, ay: -miny, cx, cy, hut: h, chim: null };
}

// ---------- 4. 主题道具 ----------
const TT_PROPS = {
  pool(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(0, 0, 44, 19, 0, 0, 6.283); g.fill();
    g.fillStyle = lg(g, -40, -16, 40, 16, ['#d0b282', '#a88a5a', '#7a6038']); g.beginPath(); g.ellipse(0, -1, 42, 18, 0, 0, 6.283); g.fill();
    for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283, x = Math.cos(a) * 39, y = Math.sin(a) * 16.4 - 1; g.fillStyle = col('#b49a6c', rng() * 30 - 15); g.beginPath(); g.ellipse(x, y, 3.2, 2, a, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.3; g.stroke(); }
    g.fillStyle = rg(g, -6, -4, 2, 36, ['#4ab0b0', '#1e7080', '#0a3040']); g.beginPath(); g.ellipse(0, -1, 35, 13.6, 0, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(200,255,250,0.3)'; g.lineWidth = 0.5; for (let i = 0; i < 6; i++) { const x = (rng() - 0.5) * 50, y = (rng() - 0.5) * 16; g.beginPath(); g.ellipse(x, y, 4 + rng() * 6, 1 + rng(), 0, 0, Math.PI); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(-10, -6, 12, 2.4, -0.1, 0, 6.283); g.fill();
    for (let i = 0; i < 4; i++) { const x = (rng() - 0.5) * 50, y = (rng() - 0.5) * 14; g.fillStyle = '#3a8a3a'; g.beginPath(); g.ellipse(x, y, 2.6, 1.3, 0, 0.5, 6.0); g.lineTo(x, y); g.fill(); if (rng() < 0.5) { g.fillStyle = '#f0a0c0'; g.beginPath(); g.arc(x + 0.6, y - 0.6, 0.8, 0, 6.283); g.fill(); } }
    for (const [x, y] of [[-36, -4], [34, 2], [-20, 12], [24, -12]]) for (let k = 0; k < 7; k++) { g.strokeStyle = col(k % 2 ? '#6a8a2a' : '#8a9a3a', 0, 0.95); g.lineWidth = 0.7; const a = -1.57 + (k - 3) * 0.16; g.beginPath(); g.moveTo(x + k * 0.5, y); g.quadraticCurveTo(x + k * 0.5 + Math.cos(a) * 4, y - 6, x + k * 0.5 + Math.cos(a) * 8, y - 10 - rng() * 5); g.stroke(); if (k === 3) { g.fillStyle = '#6a4a24'; g.fillRect(x + 1.4, y - 12, 1, 3.4); } }
  },
  rug(g, rng) {
    const P = (x, y) => [x - y, (x + y) / 2], cc = ['#a02a24', '#2a4a8a', '#7a2a6a', '#8a5a1a'][Math.floor(rng() * 4)];
    poly(g, [P(-14, -8), P(14, -8), P(14, 8), P(-14, 8)], cc, 'rgba(0,0,0,0.45)', 0.4);
    poly(g, [P(-11, -5), P(11, -5), P(11, 5), P(-11, 5)], null, '#e0c060', 0.7);
    poly(g, [P(-8, -2.5), P(8, -2.5), P(8, 2.5), P(-8, 2.5)], shade(cc, -25), '#e8dcc0', 0.4);
    const m = P(0, 0); g.fillStyle = '#e0c060'; g.beginPath(); g.moveTo(m[0], m[1] - 2.4); g.lineTo(m[0] + 4.4, m[1]); g.lineTo(m[0], m[1] + 2.4); g.lineTo(m[0] - 4.4, m[1]); g.closePath(); g.fill();
    for (let k = 0; k <= 8; k++) { const a = P(-14 + k * 3.5, 8), b = P(14, -8 + k * 2); g.strokeStyle = '#e8dcc0'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(a[0] - 0.6, a[1] + 1.6); g.moveTo(b[0], b[1]); g.lineTo(b[0] + 1.4, b[1] + 0.8); g.stroke(); }
  },
  lantern(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(1, 0.5, 5, 2, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#6a6a2a'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -40); g.stroke(); g.strokeStyle = '#a8a050'; g.lineWidth = 1; g.beginPath(); g.moveTo(-0.5, 0); g.lineTo(-0.5, -40); g.stroke();
    for (let y = -6; y > -40; y -= 8) { g.fillStyle = '#4a4a1a'; g.fillRect(-1.1, y, 2.2, 0.8); }
    g.strokeStyle = '#4a3018'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, -38); g.quadraticCurveTo(5, -40, 8, -37); g.stroke(); g.strokeStyle = '#2a2a20'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(8, -37); g.lineTo(8, -35); g.stroke();
    const c = rng() < 0.5 ? '#d04a2a' : '#5aa040';
    g.fillStyle = rg(g, 8, -31, 0.5, 5, ['#fff0b0', c, shade(c, -50)]); g.beginPath(); g.ellipse(8, -31, 3.6, 4.4, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.3; for (const k of [-2, 0, 2]) { g.beginPath(); g.ellipse(8, -31, Math.abs(k) + 0.6, 4.4, 0, 0, 6.283); g.stroke(); }
    g.fillStyle = '#2a2018'; g.fillRect(6.4, -35.8, 3.2, 1); g.fillRect(6.4, -27, 3.2, 1); g.strokeStyle = '#d0a040'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(8, -26); g.lineTo(8, -23); g.stroke();
  },
  boat(g, rng) {
    const P = (x, y, z) => [x - y, (x + y) / 2 - z];
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 1, 28, 10, 0.45, 0, 6.283); g.fill();
    const hull = (z, s) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, x = lerp(-22, 22, t), w = Math.sin(t * Math.PI) * 7 * s; pts.push(P(x, -w, z)); } for (let i = 16; i >= 0; i--) { const t = i / 16, x = lerp(-22, 22, t), w = Math.sin(t * Math.PI) * 7 * s; pts.push(P(x, w, z)); } return pts; };
    poly(g, hull(0, 0.7), '#3a2614'); poly(g, hull(7, 1), lg(g, -20, -10, 20, 10, ['#8a6034', '#6a4626', '#4a301a']), 'rgba(0,0,0,0.6)', 0.6);
    poly(g, hull(6.2, 0.82), '#2a1a0c');
    for (const x of [-8, 6]) { const a = P(x, -6, 6.4), b = P(x, 6, 6.4); g.strokeStyle = '#7a5430'; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    g.strokeStyle = '#5a3a1c'; g.lineWidth = 1; const o0 = P(-4, -4, 7), o1 = P(14, -18, 1); g.beginPath(); g.moveTo(o0[0], o0[1]); g.lineTo(o1[0], o1[1]); g.stroke(); poly(g, [[o1[0] - 1, o1[1]], [o1[0] + 3, o1[1] - 1.6], [o1[0] + 4, o1[1] + 1.4], [o1[0], o1[1] + 2]], '#7a5430', OL, 0.3);
    g.strokeStyle = '#a89060'; g.lineWidth = 0.5; const r0 = P(21, 0, 6), r1 = P(30, 8, 0); g.beginPath(); g.moveTo(r0[0], r0[1]); g.quadraticCurveTo(r1[0], r0[1], r1[0], r1[1]); g.stroke();
  },
  nets(g, rng) {
    const P = (x, y, z) => [x - y, (x + y) / 2 - z];
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(2, 0.5, 18, 5, 0, 0, 6.283); g.fill();
    for (const x of [-12, 12]) { const a = P(x, 0, 0), b = P(x, 0, 28); g.strokeStyle = '#5a3a1c'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    const t0 = P(-12, 0, 27), t1 = P(12, 0, 27); g.strokeStyle = '#6a4a24'; g.lineWidth = 1; g.beginPath(); g.moveTo(t0[0], t0[1]); g.lineTo(t1[0], t1[1]); g.stroke();
    g.save(); g.beginPath(); g.moveTo(t0[0], t0[1]); g.lineTo(t1[0], t1[1]); g.quadraticCurveTo(lerp(t0[0], t1[0], 0.5), t1[1] + 34, t0[0], t0[1] + 20); g.closePath(); g.clip();
    g.fillStyle = 'rgba(120,110,80,0.25)'; g.fillRect(-30, -40, 60, 50);
    g.strokeStyle = 'rgba(200,190,150,0.7)'; g.lineWidth = 0.3; for (let k = -40; k < 40; k += 2.4) { g.beginPath(); g.moveTo(k, -40); g.lineTo(k + 30, 10); g.moveTo(k, -40); g.lineTo(k - 30, 10); g.stroke(); }
    g.restore();
    for (let k = 0.15; k < 1; k += 0.22) { const m = [lerp(t0[0], t1[0], k), lerp(t0[1], t1[1], k) + 1.5]; g.fillStyle = '#d0a040'; g.beginPath(); g.ellipse(m[0], m[1], 1.2, 1.6, 0, 0, 6.283); g.fill(); }
    for (let i = 0; i < 3; i++) { const p = P(-6 + i * 6, 6, 1); g.fillStyle = rg(g, p[0], p[1] - 1, 0.2, 3, ['#d0e0e8', '#7a9aa8', '#3a5060']); g.beginPath(); g.ellipse(p[0], p[1], 3.4, 1.2, 0.3, 0, 6.283); g.fill(); }
  },
};
Object.assign(PROP_DRAW, TT_PROPS);
Object.assign(PROP_META, { pool: [100, 50, 50, 26, 0], rug: [46, 30, 23, 15, 0], lantern: [22, 48, 6, 46, 1], boat: [72, 44, 36, 26, 0], nets: [48, 44, 24, 34, 1] });
Object.assign(FIRE_PROPS, { lantern: [31, 150] });
{
  let TT_SWAP = null, TT_NAT = null, TT_SNOW = false;
  const baseAP = addProp;
  addProp = function (type, x, y, v) {
    if (TT_SWAP && TT_SWAP[type]) type = TT_SWAP[type];
    const n0 = R.props.length, t0 = R.torches.length;
    if (TT_NAT && NAT_PROPS.has(type)) { R.style = TT_NAT; try { baseAP(type, x, y, v); } finally { R.style = 'town'; } }
    else baseAP(type, x, y, v);
    const pr = R.props[n0];
    if (pr && TT_SNOW) { const key = 'SNOW|' + type + '|' + v; if (!R.spr.has(key)) { const s = pr.s, c = mkC(s.c.width, s.c.height); c.getContext('2d').drawImage(s.c, 0, 0); ttSnowCap(c, NAT_PROPS.has(type) ? 1.8 : 2.2, 0.95); R.spr.set(key, Object.assign({}, s, { c })); } pr.s = R.spr.get(key); }
    const t = R.torches[t0]; if (t && type === 'lantern') { t.size = 0.3; } if (t && type === 'brazier' && TT_SWAP) t.size = 0.7;
  };
  const basePM = prepareMap;
  prepareMap = function () {
    const before = R.mapRef, m = G.map, th = townTheme();
    if (m && m.kind === 'town' && R.mapRef !== m) {
      m.pal = Object.assign({}, m.pal, th ? { town: th.ground } : {});
      WEATHER.town = th ? th.weather : ['ash', 30]; GRADE.town = th ? th.grade : 'rgba(255,225,190,0.4)';
    }
    if (th && R.mapRef !== m) { TT_SWAP = th.swap; TT_NAT = th.nat; TT_SNOW = !!th.snow; }
    try { basePM(); if (th && R.mapRef !== before) ttScatter(m, th); }
    finally { TT_SWAP = TT_NAT = null; TT_SNOW = false; }
  };
}
// 主题点缀：在空地上撒树木、石头、杂物（避开 NPC、出入口、广场中心与已有道具）
function ttScatter(m, th) {
  const rng = mulberry32(8123 + G.zone.act * 31), cx = tcx(m.start.tx), cy = tcx(m.start.ty);
  const used = G.objs.map(o => [o.x, o.y, 46]).concat(R.props.filter(p => p.type !== 'roof').map(p => [p.x, p.y, 30]));
  used.push([cx, cy, 120], [tcx(m.exit.tx), tcx(m.exit.ty), 90]);
  const huts = typeof townHuts === 'function' ? townHuts(m) : [];
  const inHut = (x, y) => huts.some(h => x > h.X0 - 18 && x < h.X1 + 30 && y > h.Y0 - 18 && y < h.Y1 + 30);
  for (const [type, n, nearWall] of th.extra) {
    let k = 0;
    for (let tries = 0; tries < n * 40 && k < n; tries++) {
      const tx = 2 + Math.floor(rng() * (m.w - 4)), ty = 2 + Math.floor(rng() * (m.h - 4)); if (m.t[ty * m.w + tx] !== 0) continue;
      let near = 0; for (const [dx, dy] of D8) if (m.t[(ty + dy) * m.w + tx + dx] !== 0) near++;
      const tall = PROP_META[type][4];
      if (nearWall && !near) continue;
      if (tall && !nearWall && near === 0 && rng() < 0.6) continue;   // 高大道具更多贴边放，留出通道
      const x = tx * TILE + 8 + rng() * 16, y = ty * TILE + 8 + rng() * 16, rr = tall ? 44 : 30;
      if (inHut(x, y) && tall) continue;
      if (!used.every(([ax, ay, r0]) => Math.hypot(ax - x, ay - y) > Math.max(r0, rr))) continue;
      addProp(type, x, y, Math.floor(rng() * 5)); used.push([x, y, rr]); k++;
    }
  }
}
