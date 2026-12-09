'use strict';
// ================= 地牢主题：每个地牢独立的墙面装饰 / 地面细节 / 专属道具 / 地缝辉光 =================
const DUN_THEME = { '0:1': 'crypt', '0:3': 'chapel', '1:1': 'temple', '1:3': 'tomb', '2:1': 'nest', '2:2': 'sunken', '3:2': 'despair', '3:3': 'chaos', '4:3': 'void' };
function dunTheme() { const z = G.zone, m = G.map; if (!z || !m || m.kind !== 'dungeon') return null; return DUN_THEME[z.act + ':' + z.zi] || null; }
const DT_P = (x, y, z) => [x - y, (x + y) / 2 - z];

// ---------- 道具 ----------
const DUN2_PROPS = {
  sarco(g, rng) { // 石棺：盖上浮雕卧像
    g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.ellipse(3, 1, 22, 7, 0, 0, 6.283); g.fill();
    const st = col('#7a7880', rng() * 16 - 8);
    isoBox(g, 30, 14, 9, shade(st, 0), shade(st, -22), shade(st, -45), 0.6);
    g.translate(0, -9); const b = isoBox(g, 32, 16, 2.5, shade(st, 18), shade(st, -10), shade(st, -35), 0.6); g.translate(0, -2.5);
    const e = (x, y, rx, ry, c) => { const p = DT_P(x, y, 0.6); g.beginPath(); g.ellipse(p[0], p[1], rx, ry, 0.46, 0, 6.283); g.fillStyle = c; g.fill(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.4; g.stroke(); };
    e(-11, 0, 3, 2, shade(st, 30)); e(-2, 0, 8, 3.2, shade(st, 22)); e(8, 0, 5, 2.4, shade(st, 16));
    const h = DT_P(-4, 0, 1.2); g.strokeStyle = shade(st, -20); g.lineWidth = 0.8; g.beginPath(); g.moveTo(h[0] - 2, h[1] - 1); g.lineTo(h[0] + 2, h[1] + 1); g.stroke(); // 交叠双手
    for (let i = 0; i < 5; i++) { const p = DT_P((rng() - 0.5) * 26, (rng() - 0.5) * 12, 0); blot(g, p[0], p[1], 1.5 + rng() * 2, '#4a5a30', 0.45); }
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(b.cc[0] - 8, b.cc[1] + 3); g.lineTo(b.cc[0] - 5, b.cc[1] + 7); g.lineTo(b.cc[0] - 7, b.cc[1] + 10); g.stroke();
  },
  pew(g, rng) { // 教堂长椅（部分断裂）
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 1, 20, 6, 0, 0, 6.283); g.fill();
    const wd = col('#5a3a22', rng() * 16 - 8), broken = rng() < 0.4;
    for (const x of [-11, 0, 11]) { if (broken && x > 5) continue; g.save(); g.translate(...DT_P(x, 0, 0)); isoBox(g, 1.6, 7, 6, shade(wd, 10), shade(wd, -25), shade(wd, -45), 0.4); g.restore(); }
    g.save(); g.translate(...DT_P(broken ? -3 : 0, 0, 6)); isoBox(g, broken ? 18 : 26, 8, 1.4, shade(wd, 20), shade(wd, -15), shade(wd, -40), 0.5); g.restore();
    g.save(); g.translate(...DT_P(broken ? -3 : 0, -3.6, 7.4)); isoBox(g, broken ? 18 : 26, 1.2, 8, shade(wd, 5), shade(wd, -20), shade(wd, -50), 0.5); g.restore();
    if (broken) { g.save(); g.translate(...DT_P(12, 3, 0)); g.rotate(0.5); isoBox(g, 9, 6, 1.2, shade(wd, 10), shade(wd, -25), shade(wd, -45), 0.4); g.restore(); }
  },
  obelisk(g, rng) { // 方尖碑 + 刻纹
    g.fillStyle = 'rgba(0,0,0,0.38)'; g.beginPath(); g.ellipse(5, 1, 16, 5.5, 0, 0, 6.283); g.fill();
    const s = col('#b89868', rng() * 14 - 7); isoBox(g, 14, 14, 4, shade(s, 8), shade(s, -18), shade(s, -42), 0.5);
    const H = 46 + rng() * 10, w0 = 5, w1 = 2.8;
    poly(g, [[-w0, -4 + w0 / 2], [0, -4 + w0], [0, -H + w1], [-w1, -H + w1 / 2]], shade(s, 6), OL, 0.5);
    poly(g, [[0, -4 + w0], [w0, -4 + w0 / 2], [w1, -H + w1 / 2], [0, -H + w1]], shade(s, -32), OL, 0.5);
    poly(g, [[-w1, -H + w1 / 2], [0, -H + w1], [w1, -H + w1 / 2], [0, -H - 6]], '#d8b048', OL, 0.5);
    g.fillStyle = 'rgba(60,36,12,0.6)'; for (let i = 0; i < 9; i++) { const y = -10 - i * (H - 16) / 9, k = 1 - i / 12; const t = Math.floor(rng() * 4); const x = -2.6 * k;
      if (t === 0) g.fillRect(x - 0.8, y, 1.6, 1.6); else if (t === 1) { g.beginPath(); g.arc(x, y + 0.8, 0.9, 0, 6.283); g.fill(); } else if (t === 2) g.fillRect(x - 1.2, y + 0.6, 2.4, 0.5); else { g.fillRect(x - 0.25, y - 0.4, 0.5, 2.2); g.fillRect(x - 1, y + 0.4, 2, 0.5); } }
  },
  jars(g, rng) { // 一组彩绘陶罐
    g.fillStyle = 'rgba(0,0,0,0.32)'; g.beginPath(); g.ellipse(2, 1, 13, 4.5, 0, 0, 6.283); g.fill();
    const n = 3 + Math.floor(rng() * 2), pts = []; for (let i = 0; i < n; i++) pts.push([(i - (n - 1) / 2) * 6 + (rng() - 0.5) * 2, (rng() - 0.5) * 4]);
    pts.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of pts) { const h = 9 + rng() * 4, c = col(['#a85a30', '#b08048', '#6a8a8a'][Math.floor(rng() * 3)], rng() * 16 - 8);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 1, y + 0.5, 3.4, 1.4, 0, 0, 6.283); g.fill();
      g.beginPath(); g.moveTo(x - 1.6, y); g.quadraticCurveTo(x - 4.2, y - h * 0.4, x - 1.8, y - h); g.lineTo(x + 1.8, y - h); g.quadraticCurveTo(x + 4.2, y - h * 0.4, x + 1.6, y); g.closePath(); g.fillStyle = lg(g, x - 3.5, 0, x + 3.5, 0, [shade(c, 30), c, shade(c, -45)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.4; g.stroke();
      g.fillStyle = '#d8b048'; g.fillRect(x - 3.2, y - h * 0.5, 6.4, 0.7); g.fillStyle = '#1a2a5a'; g.fillRect(x - 3, y - h * 0.5 + 0.8, 6, 0.5);
      g.fillStyle = shade(c, 20); g.beginPath(); g.ellipse(x, y - h - 0.8, 2.2, 1.6, 0, 0, 6.283); g.fill(); g.stroke(); }
  },
  eggsac(g, rng) { // 蛛卵簇
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(2, 1, 13, 4.5, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(220,220,210,0.25)'; g.beginPath(); g.ellipse(0, -1, 12, 4, 0, 0, 6.283); g.fill();
    const n = 5 + Math.floor(rng() * 4), E = []; for (let i = 0; i < n; i++) E.push([(rng() - 0.5) * 16, (rng() - 0.5) * 5 - 1, 2.6 + rng() * 2]); E.sort((a, b) => a[1] - b[1]);
    for (const [x, y, r] of E) { g.fillStyle = rg(g, x - r * 0.3, y - r * 0.9, 0.2, r * 1.3, ['#f8f4e0', '#d8d0b0', '#8a8068']); g.beginPath(); g.ellipse(x, y - r * 0.6, r * 0.9, r, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.35; g.stroke(); g.fillStyle = 'rgba(120,150,60,0.4)'; g.beginPath(); g.ellipse(x + r * 0.2, y - r * 0.5, r * 0.35, r * 0.45, 0, 0, 6.283); g.fill(); }
    g.strokeStyle = 'rgba(240,240,235,0.5)'; g.lineWidth = 0.3; for (let i = 0; i < 10; i++) { const a = E[Math.floor(rng() * n)], b = E[Math.floor(rng() * n)]; g.beginPath(); g.moveTo(a[0], a[1] - a[2]); g.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 6, b[0], b[1] - b[2]); g.stroke(); }
  },
  cocoon(g, rng) { // 蛛丝裹尸
    g.fillStyle = 'rgba(0,0,0,0.32)'; g.beginPath(); g.ellipse(2, 1, 15, 5, 0, 0, 6.283); g.fill();
    g.save(); g.rotate(-0.42 + rng() * 0.2);
    g.fillStyle = lg(g, 0, -6, 0, 3, ['#f0ece0', '#c8c0a8', '#7a7260']); g.beginPath(); g.ellipse(0, -2.4, 13, 4.2, 0, 0, 6.283); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.5; g.stroke();
    g.beginPath(); g.ellipse(-11, -3, 3.6, 3.4, 0, 0, 6.283); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(90,80,60,0.5)'; g.lineWidth = 0.4; for (let x = -12; x < 13; x += 1.8) { g.beginPath(); g.moveTo(x, -6.4); g.quadraticCurveTo(x + 1.5, -2.4, x - 0.5, 1.6); g.stroke(); }
    g.fillStyle = 'rgba(90,10,10,0.4)'; g.beginPath(); g.ellipse(2, -1, 3, 1.4, 0, 0, 6.283); g.fill();
    g.restore();
    g.fillStyle = 'rgba(235,235,225,0.18)'; g.beginPath(); g.ellipse(0, 0, 15, 4.5, 0, 0, 6.283); g.fill();
  },
  brokecol(g, rng) { // 倾倒的石柱段（覆青苔）
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(3, 1, 22, 7, 0, 0, 6.283); g.fill();
    const s = col('#6a8080', rng() * 14 - 7);
    g.save(); g.translate(-9, -1); isoBox(g, 11, 11, 4, shade(s, 6), shade(s, -18), shade(s, -40), 0.5); g.fillStyle = lg(g, -4.5, 0, 4.5, 0, [shade(s, 20), s, shade(s, -40)]); g.fillRect(-4.5, -14, 9, 10); g.fillStyle = shade(s, 12); g.beginPath(); g.moveTo(-4.5, -14); g.lineTo(-1, -16.5); g.lineTo(1.5, -13.8); g.lineTo(4.5, -15.5); g.lineTo(4.5, -12); g.lineTo(-4.5, -12); g.fill(); g.restore();
    for (let k = 0; k < 2; k++) { const x0 = 2 + k * 11, y0 = 2 + k * 1.5; g.save(); g.translate(x0, y0); g.rotate(0.46);
      g.fillStyle = lg(g, 0, -4.5, 0, 4.5, [shade(s, 25), s, shade(s, -45)]); g.fillRect(-5, -4.5, 10, 9); g.strokeStyle = OL; g.lineWidth = 0.5; g.strokeRect(-5, -4.5, 10, 9);
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.4; for (let y = -3; y <= 3; y += 2) { g.beginPath(); g.moveTo(-5, y); g.lineTo(5, y); g.stroke(); }
      g.fillStyle = shade(s, 10); g.beginPath(); g.ellipse(5, 0, 1.8, 4.5, 0, 0, 6.283); g.fill(); g.stroke(); g.restore(); }
    for (let i = 0; i < 7; i++) blot(g, (rng() - 0.5) * 26, -rng() * 5, 1.5 + rng() * 2, '#3a6a3a', 0.5);
  },
  kelp(g, rng) { // 积水中的水草
    g.fillStyle = 'rgba(20,60,70,0.45)'; g.beginPath(); g.ellipse(0, 0, 12, 4, 0, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(150,210,220,0.35)'; g.lineWidth = 0.4; g.beginPath(); g.ellipse(0, 0, 11, 3.6, 0, 3.4, 5.8); g.stroke();
    g.lineCap = 'round'; for (let i = 0; i < 7; i++) { const x = (rng() - 0.5) * 14, H = 8 + rng() * 10, c = col('#3a6a30', rng() * 30 - 15); g.strokeStyle = c; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 3, -H * 0.3, x - 3, -H * 0.7, x + (rng() - 0.5) * 4, -H); g.stroke(); g.strokeStyle = shade(c, 35); g.lineWidth = 0.4; g.stroke(); }
  },
  vcrystal(g, rng) { // 虚空晶簇
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 1, 13, 4.5, 0, 0, 6.283); g.fill();
    g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = rg(g, 0, -8, 0, 16, ['rgba(170,90,255,0.35)', 'rgba(170,90,255,0)']); g.beginPath(); g.arc(0, -8, 16, 0, 6.283); g.fill(); g.restore();
    const n = 4 + Math.floor(rng() * 3), C = []; for (let i = 0; i < n; i++) C.push([(rng() - 0.5) * 14, (rng() - 0.5) * 4, 7 + rng() * 14, (rng() - 0.5) * 0.7]); C.sort((a, b) => a[1] - b[1]);
    for (const [x, y, H, a] of C) { const w = 1.6 + H * 0.12, tx = x + Math.sin(a) * H, ty = y - Math.cos(a) * H;
      poly(g, [[x - w, y], [tx - w * 0.3, ty + 2], [tx, ty], [x, y + 0.8]], '#6a38b0', 'rgba(20,0,40,0.7)', 0.4);
      poly(g, [[x, y + 0.8], [tx, ty], [tx + w * 0.3, ty + 2], [x + w, y]], '#a070f0', 'rgba(20,0,40,0.7)', 0.4);
      g.strokeStyle = 'rgba(240,220,255,0.75)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x - w * 0.4, y); g.lineTo(tx - 0.2, ty + 1); g.stroke(); }
  },
  skullwall(g, rng) { // 骷髅堆砌的矮墙/祭坛（混沌王座/绝望之城）
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(2, 1, 16, 5.5, 0, 0, 6.283); g.fill();
    for (let row = 0; row < 4; row++) { const n = 5 - row; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 4.4 + (rng() - 0.5), y = -2.4 - row * 3.6;
      g.fillStyle = rg(g, x - 0.6, y - 1, 0.2, 2.6, ['#f0e8d0', '#c8bea0', '#5a5040']); g.beginPath(); g.arc(x, y, 2.3, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.35; g.stroke();
      g.fillStyle = '#140e0a'; g.fillRect(x - 1.3, y - 0.6, 0.9, 0.9); g.fillRect(x + 0.3, y - 0.6, 0.9, 0.9); g.fillRect(x - 0.2, y + 0.6, 0.4, 0.6); } }
    g.fillStyle = 'rgba(90,8,4,0.5)'; for (let i = 0; i < 3; i++) g.fillRect((rng() - 0.5) * 12, -10 + rng() * 6, 0.7, 3 + rng() * 4);
  },
};
Object.assign(PROP_DRAW, DUN2_PROPS);
Object.assign(PROP_META, {
  sarco: [56, 42, 28, 30, 0], pew: [48, 38, 24, 30, 0], obelisk: [36, 74, 18, 66, 1], jars: [32, 22, 16, 18, 0], eggsac: [32, 20, 16, 15, 0],
  cocoon: [36, 20, 18, 13, 0], brokecol: [56, 30, 24, 20, 0], kelp: [30, 26, 15, 19, 0], vcrystal: [36, 40, 18, 32, 0], skullwall: [40, 26, 20, 21, 0],
});
// 主题道具 [类型, 每100格数量, 成簇]
const DUN_ZONE = {
  crypt: [['sarco', 0.9, 0], ['coffin', 0.8, 0], ['candles', 1.4, 0], ['bonepile', 0.8, 0], ['urn', 1, 1], ['skulls', 0.8, 0]],
  chapel: [['pew', 1.8, 1], ['candles', 1.2, 0], ['altar', 0.25, 0], ['statue', 0.35, 0], ['brokecol', 0.4, 0], ['bones', 0.8, 0]],
  temple: [['obelisk', 0.45, 0], ['jars', 1.2, 0], ['pillar', 0.6, 0], ['urn', 1, 1], ['skulls', 0.4, 0]],
  tomb: [['sarco', 0.6, 0], ['jars', 1.4, 0], ['obelisk', 0.35, 0], ['urn', 0.8, 1], ['statue', 0.3, 0]],
  nest: [['eggsac', 1.6, 1], ['cocoon', 1.0, 0], ['bonepile', 0.6, 0], ['skulls', 0.6, 0]],
  sunken: [['kelp', 1.6, 1], ['brokecol', 0.8, 0], ['urn', 0.6, 0], ['statue', 0.25, 0]],
  despair: [['spike', 1.0, 1], ['skullwall', 0.5, 0], ['cage', 0.5, 0], ['skulls', 1, 0], ['firepit', 0.4, 0]],
  chaos: [['skullwall', 0.7, 0], ['spike', 1.0, 1], ['bonepile', 0.7, 0], ['firepit', 0.5, 0]],
  void: [['vcrystal', 1.4, 1], ['brokecol', 0.4, 0], ['skulls', 0.4, 0]],
};
// 地缝辉光颜色（dglow 光源）
const DUN_GLOW = { despair: ['255,90,20', '#ff6a18', '#ffd090'], chaos: ['255,60,20', '#ff4a10', '#ffc080'], void: ['170,90,255', '#a050ff', '#f0d8ff'] };

{
  const basePM = prepareMap;
  prepareMap = function () {
    const before = R.mapRef; basePM();
    const m = G.map; if (R.mapRef === before || !m) return;
    R.dglow = []; R.dcracks = null;
    const th = dunTheme(); if (!th) return;
    try {
      // 地缝（预生成折线，烘焙时按块绘制；中点作为辉光光源）
      if (DUN_GLOW[th]) {
        const rng = mulberry32(((G.p.seed || 1) * 17 + G.zone.act * 313 + G.zone.zi * 71) >>> 0), cr = [];
        let open = 0; for (let i = 0; i < m.t.length; i++) if (m.t[i] === 0) open++;
        const n = Math.round(open / 100 * (th === 'void' ? 3.2 : 4));
        for (let k = 0, tries = 0; k < n && tries < n * 8; tries++) {
          const tx = 1 + Math.floor(rng() * (m.w - 2)), ty = 1 + Math.floor(rng() * (m.h - 2)); if (m.t[ty * m.w + tx] !== 0) continue;
          let x = tx * TILE + rng() * TILE, y = ty * TILE + rng() * TILE, a = rng() * 6.283; const pts = [[x, y]], seg = 5 + Math.floor(rng() * 6);
          for (let s = 0; s < seg; s++) { a += (rng() - 0.5) * 1.2; x += Math.cos(a) * (5 + rng() * 6); y += Math.sin(a) * (5 + rng() * 6); if (solidPx(x, y)) break; pts.push([x, y]); if (rng() < 0.2) { const b = a + (rng() < 0.5 ? 1 : -1) * (0.8 + rng() * 0.5); pts.push(null, [x, y], [x + Math.cos(b) * 8, y + Math.sin(b) * 8], null, [x, y]); } }
          if (pts.length < 3) continue; cr.push(pts); k++;
          const mid = pts[Math.floor(pts.length / 2)] || pts[0]; if (k % 2 === 0) R.dglow.push({ x: mid[0], y: mid[1], r: 80 + rng() * 40, i: 0.42, ph: rng() * 6 });
        }
        R.dcracks = cr;
      }
      wildScatter(m, DUN_ZONE[th]);
      for (const p of R.props) if (p.type === 'vcrystal') R.dglow.push({ x: p.x, y: p.y, r: 110, i: 0.55, ph: p.x * 0.01 });
    } catch (e) { console.error(e); }
  };
  const baseCL = collectLights;
  collectLights = function () {
    const L = baseCL(); const th = dunTheme(); if (!th || !R.dglow || !R.dglow.length) return L;
    const c = (DUN_GLOW[th] || DUN_GLOW.void)[0], p = G.p; let n = 0;
    for (const d of R.dglow) { if (Math.abs(d.x - p.x) + Math.abs(d.y - p.y) > 900) continue; L.push({ x: d.x, y: d.y, r: d.r, i: d.i * (0.85 + Math.sin(R.t * 1.7 + d.ph) * 0.15), c }); if (++n > 24) break; }
    return L;
  };
}

// ---------- 地面细节 ----------
{
  const baseBE = bakeExtra;
  bakeExtra = function (g, style, each, base, act) {
    baseBE(g, style, each, base, act);
    if (style !== 'slab') return; const th = dunTheme(); if (!th) return;
    const crack = (x, y, r, n, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); let a = r() * 6.283; for (let k = 0; k < n; k++) { a += (r() - 0.5) * 1.3; x += Math.cos(a) * (3 + r() * 4); y += Math.sin(a) * (3 + r() * 4); g.lineTo(x, y); } g.stroke(); };
    if (th === 'crypt') {
      each(80, 600, (x, y, r) => blot(g, x, y, 8 + r() * 14, '#a8a090', 0.1));                                    // 积尘
      each(81, 1500, (x, y, r) => dtBone(g, x, y, r, '#c8bea4'));
      each(82, 2600, (x, y, r) => { for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(230,220,190,0.55)'; g.beginPath(); g.ellipse(x + (r() - 0.5) * 8, y + (r() - 0.5) * 5, 0.8 + r(), 0.5 + r() * 0.6, 0, 0, 6.283); g.fill(); } });  // 蜡泪
      each(83, 1300, (x, y, r) => crack(x, y, r, 4, 0.6, 'rgba(0,0,0,0.45)'));
      each(84, 70, (x, y, r) => blot(g, x, y, 6 + r() * 8, '#000000', 0.18), true);                              // 墙根阴影
    } else if (th === 'chapel') {
      each(80, 2400, (x, y, r) => { blot(g, x, y, 10 + r() * 10, '#4a0408', 0.55); for (let i = 0; i < 5; i++) blot(g, x + (r() - 0.5) * 30, y + (r() - 0.5) * 20, 1.5 + r() * 2.5, '#5a0608', 0.6); });
      each(81, 1700, (x, y, r) => { crack(x, y, r, 6, 1.6, 'rgba(60,10,50,0.4)'); crack(x, y, r, 5, 0.6, 'rgba(190,70,170,0.4)'); });   // 腐化脉络
      each(82, 2600, (x, y, r) => { for (let i = 0; i < 4; i++) { const px = x + (r() - 0.5) * 12, py = y + (r() - 0.5) * 8; g.fillStyle = ['rgba(200,40,40,0.7)', 'rgba(60,80,200,0.7)', 'rgba(220,180,60,0.7)'][Math.floor(r() * 3)]; poly(g, [[px, py], [px + 1.6, py + 0.4], [px + 0.4, py + 1.4]], g.fillStyle); } });  // 彩窗碎片
      each(83, 900, (x, y, r) => blot(g, x, y, 8 + r() * 12, '#000000', 0.12));
    } else if (th === 'temple' || th === 'tomb') {
      const sand = th === 'tomb' ? '#c0a070' : '#c8a870';
      each(80, 60, (x, y, r) => blot(g, x, y, 8 + r() * 14, sand, 0.32), true);                                  // 墙根积沙
      each(81, 420, (x, y, r) => blot(g, x, y, 3 + r() * 6, sand, 0.2));
      each(82, 900, (x, y, r) => { g.fillStyle = 'rgba(230,200,140,0.35)'; for (let i = 0; i < 3; i++) g.fillRect(x + i * 3, y + Math.sin(i + x) * 1.2, 2.4, 0.6); });   // 沙纹
      if (th === 'tomb') each(83, 4200, (x, y, r) => { for (let i = 0; i < 6; i++) { const px = x + (r() - 0.5) * 10, py = y + (r() - 0.5) * 6; g.fillStyle = '#5a4010'; g.beginPath(); g.ellipse(px + 0.3, py + 0.3, 1.2, 0.7, 0, 0, 6.283); g.fill(); g.fillStyle = '#e8c050'; g.beginPath(); g.ellipse(px, py, 1.2, 0.7, 0, 0, 6.283); g.fill(); } });  // 散落金币
      else each(83, 2600, (x, y, r) => { for (let i = 0; i < 4; i++) { const px = x + (r() - 0.5) * 10, py = y + (r() - 0.5) * 6; poly(g, [[px, py], [px + 2.2, py + 0.6], [px + 0.6, py + 1.8]], col('#a85a30', r() * 20 - 10)); } });  // 陶片
    } else if (th === 'nest') {
      each(80, 5200, (x, y, r) => { const R0 = 12 + r() * 14, n = 7 + Math.floor(r() * 4), a0 = r() * 6.283; g.strokeStyle = 'rgba(235,235,225,0.24)'; g.lineWidth = 0.35; g.beginPath(); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R0, y + Math.sin(a) * R0); } g.stroke(); for (let rr = 3; rr < R0; rr += 3) { g.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + i / n * 6.283, px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); } });
      each(81, 700, (x, y, r) => { g.strokeStyle = 'rgba(230,230,220,0.22)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 20, y + (r() - 0.5) * 20, x + (r() - 0.5) * 40, y + (r() - 0.5) * 30); g.stroke(); });
      each(82, 1800, (x, y, r) => { g.fillStyle = 'rgba(50,30,20,0.6)'; g.beginPath(); g.ellipse(x, y, 2.4, 1.4, r() * 3, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(30,20,10,0.6)'; g.lineWidth = 0.4; for (let i = 0; i < 4; i++) { const a = r() * 6.283; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 3); g.stroke(); } });  // 蛛壳
      each(83, 1500, (x, y, r) => dtBone(g, x, y, r, '#c8bea4'));
      each(84, 80, (x, y, r) => blot(g, x, y, 6 + r() * 9, '#e8e8e0', 0.1), true);
    } else if (th === 'sunken') {
      each(80, 2000, (x, y, r) => { const rx = 10 + r() * 18, ry = rx * (0.45 + r() * 0.2); g.fillStyle = 'rgba(20,70,80,0.5)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); g.fill(); g.fillStyle = 'rgba(40,110,120,0.35)'; g.beginPath(); g.ellipse(x - rx * 0.1, y - ry * 0.1, rx * 0.75, ry * 0.7, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(170,230,235,0.35)'; g.lineWidth = 0.5; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 3.5, 5.6); g.stroke(); g.fillStyle = 'rgba(210,245,250,0.3)'; g.fillRect(x - rx * 0.3, y - ry * 0.3, rx * 0.35, 0.6); });  // 积水
      each(81, 500, (x, y, r) => blot(g, x, y, 4 + r() * 8, '#3a6a30', 0.28));
      each(82, 60, (x, y, r) => blot(g, x, y, 6 + r() * 10, '#1e4a28', 0.3), true);                               // 墙根藻类
      each(83, 2000, (x, y, r) => { for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(220,210,190,0.55)'; g.beginPath(); g.arc(x + (r() - 0.5) * 8, y + (r() - 0.5) * 5, 0.5 + r() * 0.7, 0, 6.283); g.fill(); } });  // 贝壳
    } else if (DUN_GLOW[th]) {
      const [, mid, core] = DUN_GLOW[th];
      each(80, 500, (x, y, r) => blot(g, x, y, 5 + r() * 10, th === 'void' ? '#000000' : '#2a2420', 0.25));    // 灰烬 / 暗斑
      if (th === 'chaos') each(81, 1800, (x, y, r) => dtBone(g, x, y, r, '#c8bea4'));
      if (th === 'void') each(81, 260, (x, y, r) => { g.fillStyle = r() < 0.5 ? 'rgba(200,160,255,0.6)' : 'rgba(255,255,255,0.45)'; g.fillRect(x, y, 0.6, 0.6); });
      // 预生成的发光地缝（只画落在本块内的）
      const T = g.getTransform(), x0 = -T.e / T.a, y0 = -T.f / T.d, x1 = x0 + g.canvas.width / T.a, y1 = y0 + g.canvas.height / T.d;
      for (const pts of R.dcracks || []) {
        const p0 = pts[0]; if (p0[0] < x0 - 80 || p0[0] > x1 + 80 || p0[1] < y0 - 80 || p0[1] > y1 + 80) continue;
        const path = () => { g.beginPath(); let mv = true; for (const p of pts) { if (!p) { mv = true; continue; } mv ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]); mv = false; } };
        g.lineCap = 'round'; g.lineJoin = 'round';
        path(); g.strokeStyle = 'rgba(0,0,0,0.65)'; g.lineWidth = 3.2; g.stroke();
        path(); g.strokeStyle = col(mid, 0, 0.35); g.lineWidth = 2.4; g.stroke();
        path(); g.strokeStyle = col(mid, 0, 0.9); g.lineWidth = 1.1; g.stroke();
        path(); g.strokeStyle = col(core, 0, 0.95); g.lineWidth = 0.4; g.stroke();
        for (const p of pts) if (p) blot(g, p[0], p[1], 6, mid, 0.12);
      }
    }
  };
}

// ---------- 墙面主题装饰 ----------
function dunWallFace(g, th, h, r, lit) {
  const W = 32, bot = h - 8;
  if (th === 'crypt') {
    if (r() < 0.32) for (const v of [12, 34]) for (const u of [3, 18]) { // 壁龛墓穴
      g.fillStyle = '#060506'; g.beginPath(); g.moveTo(u, v + 11); g.lineTo(u, v + 3); g.quadraticCurveTo(u + 5.5, v - 2, u + 11, v + 3); g.lineTo(u + 11, v + 11); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 0.7; g.stroke();
      const k = r(); if (k < 0.5) { g.fillStyle = rg(g, u + 5, v + 7, 0.2, 2.8, ['#e8dcc0', '#a89878', '#4a4030']); g.beginPath(); g.arc(u + 5.5, v + 7.5, 2.4, 0, 6.283); g.fill(); g.fillStyle = '#100a08'; g.fillRect(u + 4.2, v + 7, 0.9, 0.9); g.fillRect(u + 6, v + 7, 0.9, 0.9); }
      else if (k < 0.8) { g.strokeStyle = '#b8ac90'; g.lineWidth = 0.9; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(u + 2, v + 10 - i * 1.4); g.lineTo(u + 9, v + 9.6 - i * 1.4); g.stroke(); } }
    }
    g.fillStyle = lg(g, 0, bot - 10, 0, h, ['rgba(160,150,130,0)', 'rgba(160,150,130,0.18)']); g.fillRect(0, bot - 10, W, 18);
  } else if (th === 'chapel') {
    if (lit && r() < 0.22) { // 尖拱彩窗
      const u0 = 10, u1 = 22, v0 = 12, v1 = 46, uc = (u0 + u1) / 2;
      const arch = () => { g.beginPath(); g.moveTo(u0, v1); g.lineTo(u0, v0 + 7); g.quadraticCurveTo(u0, v0, uc, v0 - 3); g.quadraticCurveTo(u1, v0, u1, v0 + 7); g.lineTo(u1, v1); g.closePath(); };
      arch(); g.fillStyle = '#1a1010'; g.fill(); g.save(); arch(); g.clip();
      const C = ['#a01818', '#2a3a9a', '#c89a28', '#6a1a7a', '#a01818'];
      for (let v = v0 - 4, i = 0; v < v1; v += 4.2, i++) for (let u = u0, j = 0; u < u1; u += 4, j++) { g.fillStyle = col(C[(i + j * 2) % C.length], r() * 30 - 15, 0.9); g.fillRect(u, v, 4, 4.2); }
      g.fillStyle = 'rgba(255,230,200,0.18)'; g.fillRect(u0, v0, 3, v1 - v0);
      g.strokeStyle = '#1a1210'; g.lineWidth = 0.6; for (let v = v0 - 4; v < v1; v += 4.2) { g.beginPath(); g.moveTo(u0, v); g.lineTo(u1, v); g.stroke(); } g.beginPath(); g.moveTo(uc, v0 - 3); g.lineTo(uc, v1); g.stroke();
      if (r() < 0.5) { g.fillStyle = '#0a0606'; poly(g, [[uc + 1, v0 + 10], [u1, v0 + 6], [u1, v0 + 18], [uc + 3, v0 + 16]], '#0a0606'); }  // 碎窗
      g.restore(); arch(); g.strokeStyle = shade('#5a4a50', 20); g.lineWidth = 1.2; g.stroke();
    }
    for (let i = 0; i < 2; i++) { const u = r() * W; g.fillStyle = 'rgba(90,6,10,0.5)'; g.fillRect(u, 6, 0.8 + r() * 0.6, 6 + r() * 18); }
    g.strokeStyle = 'rgba(150,40,130,0.35)'; g.lineWidth = 0.7; for (let i = 0; i < 2; i++) { let u = r() * W, v = bot; g.beginPath(); g.moveTo(u, v); for (let k = 0; k < 6; k++) { u += (r() - 0.5) * 6; v -= 2 + r() * 4; g.lineTo(u, v); } g.stroke(); }
  } else if (th === 'temple' || th === 'tomb') {
    const tomb = th === 'tomb', c1 = tomb ? '#d8b048' : '#b08840', c2 = tomb ? '#2a4a9a' : '#3a8a80', c3 = tomb ? '#a02a20' : '#a04a2a';
    g.fillStyle = shade(c1, lit ? 0 : -35); g.fillRect(0, 12, W, 8);                                       // 彩绘饰带
    for (let u = 0; u < W; u += 8) { poly(g, [[u, 20], [u + 4, 13], [u + 8, 20]], shade(c2, lit ? 0 : -35)); g.fillStyle = shade(c3, lit ? 0 : -35); g.fillRect(u + 3.2, 16.5, 1.6, 1.6); }
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, 11.4, W, 0.7); g.fillRect(0, 20, W, 0.7);
    if (tomb) { g.fillStyle = shade('#d8b048', lit ? 10 : -30); g.fillRect(0, 4, W, 1.4); }
    if (r() < 0.45) { const u = 9 + r() * 10; g.fillStyle = 'rgba(30,16,4,0.35)'; g.fillRect(u - 3.4, 24, 6.8, 32); g.strokeStyle = shade(c1, -20); g.lineWidth = 0.6; g.strokeRect(u - 3.4, 24, 6.8, 32);   // 象形文字竖框
      for (let v = 27; v < 54; v += 4.4) { const t = Math.floor(r() * 5), cc = tomb ? [c1, c2, c3][Math.floor(r() * 3)] : 'rgba(30,16,4,0.75)'; g.fillStyle = cc; g.strokeStyle = cc; g.lineWidth = 0.6;
        if (t === 0) { g.beginPath(); g.ellipse(u, v, 2, 1.1, 0, 0, 6.283); g.stroke(); g.fillRect(u - 0.4, v - 0.4, 0.8, 0.8); } else if (t === 1) { g.beginPath(); g.moveTo(u - 2, v); for (let k = 0; k < 4; k++) g.lineTo(u - 2 + (k + 1), v + (k % 2 ? 0 : -1)); g.stroke(); } else if (t === 2) { g.fillRect(u - 0.3, v - 1.6, 0.6, 3.2); g.beginPath(); g.arc(u, v - 1.8, 0.9, 0, 6.283); g.stroke(); g.fillRect(u - 1.4, v - 0.6, 2.8, 0.5); } else if (t === 3) { g.beginPath(); g.moveTo(u - 1.8, v + 1.4); g.lineTo(u, v - 1.6); g.lineTo(u + 1.8, v + 1.4); g.stroke(); } else { g.beginPath(); g.ellipse(u, v, 1.6, 1.3, 0, 0, 6.283); g.fill(); } } }
    const ph = r() * 6, amp = 1.5 + r() * 2.5; g.fillStyle = lit ? 'rgba(150,122,80,0.8)' : 'rgba(96,76,48,0.8)'; g.beginPath(); g.moveTo(0, h); for (let u = 0; u <= W; u += 2) g.lineTo(u, bot + 2 - (Math.sin(u * 0.25 + ph) * 0.5 + 0.7) * amp); g.lineTo(W, h); g.closePath(); g.fill();  // 墙根积沙
  } else if (th === 'nest') {
    g.strokeStyle = 'rgba(235,235,225,0.4)'; g.lineWidth = 0.35;
    for (let n = 0; n < (r() < 0.45 ? 1 : 0); n++) { const u = r() < 0.5 ? 0 : W, v = 6 + r() * (h * 0.5), sg = u ? -1 : 1, R0 = 12 + r() * 10;
      for (let a = -1.2; a <= 1.2; a += 0.3) { g.beginPath(); g.moveTo(u, v); g.lineTo(u + sg * Math.cos(a) * R0, v + Math.sin(a) * R0); g.stroke(); }
      for (let rr = 3; rr < R0; rr += 3) { g.beginPath(); for (let a = -1.2; a <= 1.21; a += 0.3) { const x = u + sg * Math.cos(a) * rr, y = v + Math.sin(a) * rr; a > -1.2 ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } }
    for (let i = 0, ns = Math.floor(r() * 3); i < ns; i++) { const u = r() * W; g.beginPath(); g.moveTo(u, 4); g.quadraticCurveTo(u + 2, h * 0.4, u - 1, h * 0.3 + r() * h * 0.5); g.stroke(); }
    if (r() < 0.3) { const u = 6 + r() * 20, v = 20 + r() * 30; for (let i = 0; i < 6; i++) { const x = u + (r() - 0.5) * 9, y = v + (r() - 0.5) * 7; g.fillStyle = rg(g, x - 0.5, y - 0.6, 0.2, 2.4, ['#f8f4e0', '#c8c0a0', '#6a6050']); g.beginPath(); g.ellipse(x, y, 1.8, 2.1, 0, 0, 6.283); g.fill(); } }
  } else if (th === 'sunken') {
    const wl = h * 0.56 + (r() - 0.5) * 3;
    g.fillStyle = 'rgba(10,40,40,0.38)'; g.fillRect(0, wl, W, h - wl);                                   // 水渍线以下
    g.strokeStyle = 'rgba(120,150,100,0.45)'; g.lineWidth = 1; g.beginPath(); for (let u = 0; u <= W; u += 2) g.lineTo(u, wl + Math.sin(u * 0.6) * 0.5); g.stroke();
    for (let i = 0; i < 5; i++) { const u = r() * W, L = 6 + r() * 16; g.fillStyle = 'rgba(40,90,40,0.45)'; g.fillRect(u, wl - 2, 1 + r(), L); }
    for (let i = 0; i < 3; i++) { const u = r() * W, v = 8 + r() * (h * 0.4); g.fillStyle = 'rgba(220,245,250,0.25)'; g.fillRect(u, v, 0.5, 6 + r() * 10); }
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(200,200,180,0.45)'; g.beginPath(); g.arc(r() * W, wl + 4 + r() * (bot - wl - 4), 0.6 + r() * 0.5, 0, 6.283); g.fill(); }
  } else if (DUN_GLOW[th]) {
    const [, mid, core] = DUN_GLOW[th];
    g.fillStyle = lg(g, 0, 0, 0, 20, ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']); g.fillRect(0, 0, W, 20);     // 顶部烟熏
    for (let n = 0; n < (r() < 0.4 ? 1 : 0); n++) { // 发光裂缝：沿砖缝阶梯状蔓延
      const rows = []; for (let v = 6; v < bot; v += 8.5) rows.push(v);
      let ri = th === 'void' ? 1 + Math.floor(r() * 3) : rows.length - 1, u = 3 + r() * 26, v = rows[ri]; const pts = [[u, v]], dir = th === 'void' ? 1 : -1;
      for (let k = 0; k < 4 + Math.floor(r() * 3); k++) { u = clamp(u + (r() < 0.5 ? -1 : 1) * (3 + r() * 6), 1, W - 1); pts.push([u, v]); ri += dir; if (ri < 0 || ri >= rows.length) break; v = rows[ri]; pts.push([u + (r() - 0.5), v]); }
      for (const [w, c] of [[2.6, col(mid, 0, 0.3)], [1, col(mid, 0, 0.9)], [0.4, col(core, 0, 0.95)]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); }
    }
    if (th === 'chaos' && r() < 0.28) { const u = 10 + r() * 12, v = 22 + r() * 20; g.fillStyle = rg(g, u - 0.8, v - 1, 0.2, 4, ['#e8dcc0', '#a89878', '#3a3028']); g.beginPath(); g.arc(u, v, 3.4, 0, 6.283); g.fill(); g.fillRect(u - 2, v + 2, 4, 2); g.fillStyle = '#1a0604'; g.fillRect(u - 2, v - 0.8, 1.4, 1.4); g.fillRect(u + 0.6, v - 0.8, 1.4, 1.4); g.fillStyle = col(mid, 0, 0.8); g.fillRect(u - 1.6, v - 0.4, 0.6, 0.6); g.fillRect(u + 1, v - 0.4, 0.6, 0.6); }
    if (th === 'void' && r() < 0.35) { const u = 16, v = 30; g.strokeStyle = col(mid, 0, 0.75); g.lineWidth = 0.7; g.beginPath(); g.arc(u, v, 6, 0, 6.283); g.stroke(); for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 - 1.57; g.beginPath(); g.moveTo(u, v); g.lineTo(u + Math.cos(a) * 6, v + Math.sin(a) * 6); g.stroke(); } g.fillStyle = col(core, 0, 0.9); g.beginPath(); g.arc(u, v, 1.1, 0, 6.283); g.fill(); }
  }
}
{
  const baseBW = makeBrickWall;
  makeBrickWall = function (topC, rng, deco, act) {
    const s = baseBW(topC, rng, deco, act), th = dunTheme(); if (!th) return s;
    const g = s.c.getContext('2d'), r = mulberry32(Math.floor(rng() * 1e9));
    for (const side of ['L', 'R']) { faceXf(g, side, s.T); g.save(); g.beginPath(); g.rect(0, 0, 32, s.h); g.clip(); dunWallFace(g, th, s.h, r, side === 'L'); g.restore(); }
    g.setTransform(1, 0, 0, 1, 0, 0); return s;
  };
}
