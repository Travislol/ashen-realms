'use strict';
// ================= 细节增强 2：墙体 / 树木 / 岩石 =================
// 全部在精灵烘焙时执行一次，运行时无额外开销。额外细节使用独立随机数，不打乱原有造型。
let DT2_SEED = 1;
const dt2Rng = () => mulberry32((DT2_SEED++ * 2654435761) >>> 0);

// ---------- 墙面通用细节（在墙面局部坐标 u∈[0,32], v∈[0,h] 内绘制，source-atop 保证不出界） ----------
function dt2Streaks(g, w, h, v0, rng, n, a) {
  for (let i = 0; i < n; i++) {
    const u = 2 + rng() * (w - 4), L = 10 + rng() * (h * 0.55), ww = 0.8 + rng() * 1.4;
    g.fillStyle = lg(g, 0, v0, 0, v0 + L, [`rgba(0,0,0,${a})`, `rgba(0,0,0,${a * 0.6})`, 'rgba(0,0,0,0)']);
    g.beginPath(); g.moveTo(u - ww / 2, v0); g.lineTo(u + ww / 2, v0); g.lineTo(u + ww * 0.2 + (rng() - 0.5), v0 + L); g.lineTo(u - ww * 0.2, v0 + L); g.closePath(); g.fill();
  }
}
function dt2Grime(g, w, h, rng, c) {
  g.fillStyle = lg(g, 0, h - 14, 0, h, ['rgba(0,0,0,0)', col(c, 0, 0.35), col(c, -20, 0.6)]); g.fillRect(0, h - 14, w, 14);
  for (let i = 0; i < 14; i++) { g.fillStyle = col(c, rng() * 20 - 10, 0.35 + rng() * 0.3); g.beginPath(); g.ellipse(rng() * w, h - rng() * 9, 0.4 + rng() * 1.2, 0.3 + rng() * 0.8, 0, 0, 6.283); g.fill(); }
}
function dt2Crack(g, u, v, rng, len) {
  const pts = [[u, v]]; for (let k = 0; k < len; k++) { const p = pts[pts.length - 1]; pts.push([p[0] + (rng() - 0.5) * 5, p[1] + 2 + rng() * 3.5]); }
  g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.strokeStyle = 'rgba(0,0,0,0.6)'; g.lineWidth = 0.55; g.stroke();
  g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a + 0.5, b + 0.3) : g.moveTo(a + 0.5, b + 0.3)); g.strokeStyle = 'rgba(255,255,255,0.1)'; g.lineWidth = 0.35; g.stroke();
  if (rng() < 0.6) { const p = pts[1 + Math.floor(rng() * (pts.length - 1))]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + (rng() - 0.5) * 7, p[1] + 2 + rng() * 3); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.4; g.stroke(); }
}
function dt2Lichen(g, x, y, rng, cols, n) {
  for (let i = 0; i < n; i++) { g.fillStyle = col(cols[Math.floor(rng() * cols.length)], rng() * 20 - 10, 0.55 + rng() * 0.3); g.beginPath(); g.ellipse(x + (rng() - 0.5) * 4, y + (rng() - 0.5) * 3, 0.4 + rng() * 0.9, 0.3 + rng() * 0.6, rng() * 3, 0, 6.283); g.fill(); }
}
function dt2Face(g, side, T, h, rng, fn) { g.save(); g.globalCompositeOperation = 'source-atop'; faceXf(g, side, T); fn(side === 'L'); g.restore(); }

{
  const baseBrick = makeBrickWall;
  makeBrickWall = function (topC, rng, deco, act) {
    const s = baseBrick(topC, rng, deco, act), g = s.c.getContext('2d'), r = dt2Rng(), h = s.h, T = s.T;
    const mossC = act === 2 ? ['#4a7a2a', '#3a6a1c'] : act === 3 ? ['#5a3a2a', '#3a2418'] : ['#4a5a30', '#5a6a3a'];
    for (const side of ['L', 'R']) dt2Face(g, side, T, h, r, (left) => {
      // 砖角磕损
      for (let v = 6, row = 0; v < h - 8; v += 8.5, row++) for (let u = (row % 2) * -7; u < 32; u += 14) {
        if (r() < 0.22) { const cu = u + (r() < 0.5 ? 0.6 : 13.8), cv = v + (r() < 0.5 ? 0.6 : 8.2), sx = cu > u + 7 ? -1 : 1, sy = cv > v + 4 ? -1 : 1, k = 1.2 + r() * 1.8; g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.moveTo(cu, cv); g.lineTo(cu + sx * k, cv); g.lineTo(cu, cv + sy * k * 0.8); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(cu + sx * k * 0.2, cv + sy * k * 0.5, sx * k * 0.6, 0.4); }
        if (r() < 0.05) { g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(u + 1.5 + r() * 9, v + 7.6, 2 + r() * 3, 1); } // 灰缝脱落
      }
      // 水渍 / 渗水痕
      dt2Streaks(g, 32, h, 6, r, 3 + Math.floor(r() * 3), 0.22);
      if (act === 2 || r() < 0.4) { g.fillStyle = act === 2 ? 'rgba(60,110,40,0.18)' : 'rgba(40,60,50,0.12)'; for (let i = 0; i < 2; i++) { const u = 3 + r() * 26; g.fillRect(u, 6, 0.9, 12 + r() * 30); } }
      // 发丝裂纹
      for (let i = 0; i < 2; i++) if (r() < 0.6) dt2Crack(g, 3 + r() * 26, 10 + r() * (h * 0.5), r, 3 + Math.floor(r() * 3));
      // 墙脚苔藓 + 污渍
      dt2Grime(g, 32, h, r, '#140e0a');
      for (let i = 0; i < 6; i++) dt2Lichen(g, r() * 32, h - 9 - r() * 8, r, mossC, 5);
      // 偶尔：烛烟熏黑
      if (r() < 0.12) { const u = 6 + r() * 20; g.fillStyle = rg(g, u, h * 0.35, 0, 12, ['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']); g.beginPath(); g.ellipse(u, h * 0.35, 6, 14, 0, 0, 6.283); g.fill(); }
      // 前棱高光
      g.fillStyle = left ? 'rgba(255,240,220,0.12)' : 'rgba(255,240,220,0.05)'; g.fillRect(left ? 31 : 0, 0, 1, h);
    });
    return s;
  };
  const baseRock = makeRockWall;
  makeRockWall = function (style, rng, mask) {
    const s = baseRock(style, rng, mask), g = s.c.getContext('2d'), r = dt2Rng(), h = s.h, T = s.T;
    const lich = { dirt: ['#9a9a5a', '#b08a48', '#6a7a40'], jungle: ['#4a8a30', '#6aa040', '#2e5a20'], sand: ['#e0c890', '#c8a870'], hell: ['#5a2a1a', '#3a1a10'], snow: ['#e8f0f8', '#c0d0e0'] }[style] || ['#9a9a5a'];
    for (const side of ['L', 'R']) dt2Face(g, side, T, h, r, (left) => {
      dt2Streaks(g, 32, h, 2, r, 2 + Math.floor(r() * 3), style === 'snow' ? 0.12 : 0.2);
      for (let i = 0; i < 2; i++) if (r() < 0.55) dt2Crack(g, 3 + r() * 26, 6 + r() * h * 0.5, r, 3 + Math.floor(r() * 4));
      for (let i = 0; i < 5; i++) dt2Lichen(g, 2 + r() * 28, 4 + r() * (h - 14), r, lich, 6);
      // 矿物闪点
      const glint = style === 'sand' ? 'rgba(255,250,220,0.8)' : style === 'snow' ? 'rgba(230,245,255,0.9)' : style === 'hell' ? null : 'rgba(220,220,200,0.55)';
      if (glint) for (let i = 0; i < 10; i++) { g.fillStyle = glint; g.fillRect(r() * 32, r() * h, 0.45, 0.45); }
      if (style === 'hell') { g.save(); g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const u = r() * 32, v = r() * h; g.fillStyle = rg(g, u, v, 0, 1.6, ['rgba(255,150,50,0.9)', 'rgba(255,60,0,0)']); g.fillRect(u - 1.6, v - 1.6, 3.2, 3.2); } g.restore(); }
      if (style === 'sand') { g.strokeStyle = 'rgba(255,240,200,0.12)'; g.lineWidth = 0.6; for (let i = 0; i < 4; i++) { const v = 6 + r() * (h - 14); g.beginPath(); g.moveTo(0, v); g.quadraticCurveTo(16, v + (r() - 0.5) * 3, 32, v + (r() - 0.5) * 2); g.stroke(); } }
      // 垂根（荒原 / 丛林）
      if (style === 'dirt' || style === 'jungle') for (let i = 0; i < 3; i++) { if (r() > 0.7) continue; let u = 3 + r() * 26, v = 1; const L = 6 + r() * 16; g.strokeStyle = style === 'jungle' ? '#2a3a14' : '#3a2a18'; g.lineWidth = 0.7; g.beginPath(); g.moveTo(u, v); for (let k = 0; k < L; k += 2) { u += (r() - 0.5) * 1.4; g.lineTo(u, v + k); } g.stroke(); g.strokeStyle = 'rgba(200,170,120,0.18)'; g.lineWidth = 0.3; g.stroke(); }
      // 墙脚：从石缝长出的小草 / 蕨
      if (style === 'dirt' || style === 'jungle') for (let i = 0; i < 4; i++) { const u = 2 + r() * 28, v = h - 2 - r() * 6; g.strokeStyle = style === 'jungle' ? '#4a8a2a' : '#6a7030'; g.lineWidth = 0.5; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(u, v); g.quadraticCurveTo(u + (k - 1.5) * 1.2, v - 2.5, u + (k - 1.5) * 2.2, v - 3.5 - r() * 2); g.stroke(); } }
      dt2Grime(g, 32, h, r, style === 'snow' ? '#2a3440' : '#0e0a08');
      g.fillStyle = left ? 'rgba(255,240,220,0.08)' : 'rgba(0,0,0,0.12)'; g.fillRect(left ? 31 : 0, 0, 1, h);
    });
    return s;
  };
  const basePal = makePalisade;
  makePalisade = function (rng) {
    const s = basePal(rng), g = s.c.getContext('2d'), r = dt2Rng();
    g.save(); g.globalCompositeOperation = 'source-atop'; g.setTransform(RS, 0, 0, RS, 0, 0);
    const by = 16 + s.T + s.h;
    for (let i = 0; i < 40; i++) { const x = r() * 64, y = by - 6 + r() * 22; g.fillStyle = col('#2a1c10', r() * 16, 0.35 + r() * 0.3); g.beginPath(); g.ellipse(x, y, 0.8 + r() * 1.6, 0.5 + r(), 0, 0, 6.283); g.fill(); }
    for (let i = 0; i < 18; i++) { const x = r() * 64, y = s.T + 6 + r() * (s.h - 10); g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(x, y, 0.5, 0.9, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.3; g.beginPath(); g.ellipse(x, y, 1, 1.6, 0, 0, 6.283); g.stroke(); }
    g.restore(); return s;
  };
  const baseHut = makeHutWall;
  makeHutWall = function (rng, variant) {
    const s = baseHut(rng, variant), g = s.c.getContext('2d'), r = dt2Rng();
    for (const side of ['L', 'R']) dt2Face(g, side, s.T, s.h, r, () => {
      for (let i = 0; i < 8; i++) { const u = r() * 30; g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(u, 8 + r() * 20); g.lineTo(u + (r() - 0.5) * 0.8, 18 + r() * 30); g.stroke(); }
      dt2Grime(g, 32, s.h, r, '#20140a');
    });
    return s;
  };
}

// ---------- 树木 ----------
let DT2_STYLE = null;
{
  const basePS = propSprite;
  propSprite = function (type, v, style) { const prev = DT2_STYLE; DT2_STYLE = style; try { return basePS(type, v, style); } finally { DT2_STYLE = prev; } };
}
function dt2Roots(g, r, w, c) {
  for (const sd of [-1, 1, -1, 1]) { const x0 = sd * w * (0.5 + r() * 0.4), L = w * (1.8 + r() * 1.6), x1 = x0 + sd * L; g.fillStyle = lg(g, 0, -3, 0, 2, [shade(c, 15), shade(c, -40)]); g.beginPath(); g.moveTo(x0 - sd * 1.2, -2.5 - r() * 2); g.quadraticCurveTo(x0 + sd * L * 0.4, -1.5, x1, 1 + r() * 1.5); g.quadraticCurveTo(x0 + sd * L * 0.35, 1.2, x0 + sd * 0.8, 1); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.4; g.stroke(); }
}
function dt2Litter(g, r, n, cols, R0) {
  for (let i = 0; i < n; i++) { const a = r() * 6.283, d = R0 * (0.4 + r() * 0.8), x = Math.cos(a) * d * 1.4 + 4, y = Math.sin(a) * d * 0.45 + 1; g.fillStyle = col(cols[Math.floor(r() * cols.length)], r() * 24 - 12, 0.85); g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.beginPath(); g.ellipse(0, 0, 1.3 + r() * 0.8, 0.6, 0, 0, 6.283); g.fill(); g.restore(); }
}
function dt2Fungus(g, x, y, r, s) { for (let i = 0; i < 3; i++) { const yy = y + i * 2.2, ww = s * (1 - i * 0.2); g.fillStyle = lg(g, x, yy - 1, x, yy + 1, ['#d8c098', '#9a7a4a', '#4a3418']); g.beginPath(); g.ellipse(x + ww * 0.6, yy, ww, ww * 0.38, 0, Math.PI, 0); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.3; g.stroke(); } }
{
  const baseTree = PROP_DRAW.tree;
  PROP_DRAW.tree = function (g, rng, kind) {
    const r = dt2Rng(), jungle = kind === 'jungle';
    baseTree(g, rng, kind);
    dt2Roots(g, r, 5.2, '#4a3420');
    // 树皮：树结 + 背光面苔藓
    for (const [x, y] of [[-1.5, -20 - r() * 10], [1.6, -36 - r() * 6]]) { g.fillStyle = '#1e140a'; g.beginPath(); g.ellipse(x, y, 1.3, 1.9, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(255,230,190,0.18)'; g.lineWidth = 0.4; g.beginPath(); g.ellipse(x, y, 2, 2.7, 0, Math.PI * 0.9, Math.PI * 1.6); g.stroke(); }
    for (let i = 0; i < (jungle ? 14 : 8); i++) blot(g, 1 + r() * 4, -2 - r() * 22, 1.2 + r() * 2, jungle ? '#3a7a24' : '#4a6028', 0.55);
    // 树冠：受光面光斑 + 背光面深色空洞（source-atop：只落在树冠像素上）
    g.save(); g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 26; i++) { const a = -2.4 + (r() - 0.5) * 1.6, d = 10 + r() * 24, x = Math.cos(a) * d * 1.15, y = -80 + Math.sin(a) * d * 0.72; g.fillStyle = col(jungle ? '#c0f080' : '#d8d890', r() * 20 - 10, 0.35 + r() * 0.25); g.beginPath(); g.ellipse(x, y, 1.2 + r() * 1.2, 0.7 + r() * 0.5, r() * 3, 0, 6.283); g.fill(); }
    for (let i = 0; i < 7; i++) { const a = 0.6 + (r() - 0.5) * 1.4, d = 12 + r() * 16, x = Math.cos(a) * d * 1.15, y = -80 + Math.sin(a) * d * 0.72; g.fillStyle = 'rgba(6,14,4,0.45)'; g.beginPath(); g.ellipse(x, y, 2 + r() * 2.5, 1.4 + r() * 1.5, r() * 3, 0, 6.283); g.fill(); }
    if (!jungle) for (let i = 0; i < 12; i++) { const a = r() * 6.283, d = r() * 28, x = Math.cos(a) * d * 1.15, y = -80 + Math.sin(a) * d * 0.72; g.fillStyle = col(r() < 0.5 ? '#c08a30' : '#a85a20', r() * 20, 0.85); g.beginPath(); g.ellipse(x, y, 1.4, 0.8, r() * 3, 0, 6.283); g.fill(); }
    else for (let i = 0; i < 5; i++) { const x = (r() - 0.5) * 50, y = -72 + r() * 16; g.fillStyle = r() < 0.5 ? '#e05080' : '#f0d040'; g.beginPath(); g.arc(x, y, 1, 0, 6.283); g.fill(); }
    g.restore();
    dt2Litter(g, r, 16, jungle ? ['#3a6a20', '#5a8a2a', '#6a5a24'] : ['#8a6a2a', '#a85a20', '#6a5028', '#c08a30'], 22);
  };
  const baseDead = PROP_DRAW.deadtree;
  PROP_DRAW.deadtree = function (g, rng) {
    const r = dt2Rng();
    baseDead(g, rng);
    dt2Roots(g, r, 4.6, '#3a2c20');
    // 树皮剥落露出浅色木质 + 支架真菌 + 垂挂枯苔
    for (let i = 0; i < 3; i++) { const x = (r() - 0.5) * 4, y = -6 - r() * 28; g.fillStyle = '#7a6a54'; g.beginPath(); g.ellipse(x, y, 0.9, 2.2 + r() * 2, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.3; g.stroke(); }
    dt2Fungus(g, 2.6, -14 - r() * 8, r, 2.6 + r());
    if (r() < 0.6) dt2Fungus(g, -2.4 - 2.6 * 2, -24 - r() * 6, r, 2);
    for (const [x, y] of [[-8, -46], [1, -52], [8, -45], [-6, -30]]) { if (r() < 0.35) continue; g.strokeStyle = 'rgba(150,150,120,0.55)'; g.lineWidth = 0.5; for (let k = 0; k < 3; k++) { const xx = x + (k - 1) * 0.8; g.beginPath(); g.moveTo(xx, y); g.quadraticCurveTo(xx + 0.8, y + 4, xx - 0.4, y + 6 + r() * 5); g.stroke(); } }
    dt2Litter(g, r, 8, ['#4a3a26', '#6a5a3a', '#2e2418'], 16);
  };
  const basePine = PROP_DRAW.pine;
  PROP_DRAW.pine = function (g, rng, snow) {
    const r = dt2Rng();
    basePine(g, rng, snow);
    dt2Roots(g, r, 3, '#3a2816');
    // 针叶质感 + 松果
    for (let k = 0; k < 6; k++) { const y = -12 - k * 12, w = 24 - k * 3.4; g.strokeStyle = 'rgba(10,30,16,0.5)'; g.lineWidth = 0.35; for (let i = 0; i < 10; i++) { const x = (r() - 0.5) * w * 1.6; g.beginPath(); g.moveTo(x, y - 2 - r() * 8); g.lineTo(x + (x > 0 ? 1.2 : -1.2), y - r() * 2); g.stroke(); } g.strokeStyle = 'rgba(150,210,150,0.2)'; for (let i = 0; i < 5; i++) { const x = -w * 0.7 + r() * w * 0.7; g.beginPath(); g.moveTo(x, y - 6 - r() * 8); g.lineTo(x - 1, y - 3); g.stroke(); } if (r() < 0.6 && !snow) { const x = (r() - 0.5) * w; g.fillStyle = '#5a3a1a'; g.beginPath(); g.ellipse(x, y + 1, 0.9, 1.4, 0, 0, 6.283); g.fill(); } }
    dt2Litter(g, r, 10, snow ? ['#e8f0f8', '#c8d4e0'] : ['#5a4a2a', '#3a4a2a', '#6a5030'], 14);
  };
}

// ---------- 岩石（重绘，带裂纹 / 地衣 / 风格细节） ----------
function dt2RockDetail(g, pts, ox, rr, r, style) {
  g.save(); g.beginPath(); pts.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.clip();
  // 细颗粒
  for (let i = 0; i < 26; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.16)'; g.fillRect(ox + (r() - 0.5) * rr * 2.2, -r() * rr * 1.1, 0.5, 0.5); }
  // 裂纹（暗线 + 下方亮边）
  const cx = ox + (r() - 0.5) * rr * 0.6; let x = cx, y = -rr * 0.9; g.beginPath(); g.moveTo(x, y); const cp = [[x, y]]; for (let k = 0; k < 4; k++) { x += (r() - 0.5) * rr * 0.5; y += rr * 0.24; g.lineTo(x, y); cp.push([x, y]); }
  g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 0.6; g.stroke();
  g.beginPath(); cp.forEach(([a, b], i) => i ? g.lineTo(a + 0.5, b + 0.2) : g.moveTo(a + 0.5, b + 0.2)); g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 0.4; g.stroke();
  if (style === 'sand') { g.strokeStyle = 'rgba(255,240,200,0.18)'; g.lineWidth = 0.7; for (let i = 0; i < 3; i++) { const yy = -rr * (0.2 + i * 0.25); g.beginPath(); g.moveTo(ox - rr * 1.3, yy); g.quadraticCurveTo(ox, yy - 1 + r() * 2, ox + rr * 1.3, yy + r()); g.stroke(); g.strokeStyle = 'rgba(80,50,20,0.18)'; g.beginPath(); g.moveTo(ox - rr * 1.3, yy + 1); g.quadraticCurveTo(ox, yy + r() * 2, ox + rr * 1.3, yy + 1 + r()); g.stroke(); g.strokeStyle = 'rgba(255,240,200,0.18)'; } }
  if (style === 'hell') { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = 'rgba(255,100,20,0.8)'; g.lineWidth = 0.6; g.shadowColor = '#ff5010'; g.shadowBlur = 3; g.beginPath(); cp.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.stroke(); g.restore(); }
  // 顶部：苔藓 / 地衣 / 积雪
  const topY = -rr * 0.8;
  if (style === 'dirt' || style === 'jungle') { for (let i = 0; i < 14; i++) blot(g, ox + (r() - 0.6) * rr * 1.4, topY + r() * rr * 0.35, 1.2 + r() * 2.2, style === 'jungle' ? '#3a7a24' : '#5a6a2a', 0.6); }
  if (style !== 'snow' && style !== 'hell') for (let i = 0; i < 3; i++) dt2Lichen(g, ox + (r() - 0.5) * rr * 1.4, -r() * rr * 0.8, r, style === 'sand' ? ['#c8b070', '#a89058'] : ['#b8b070', '#c08848', '#90a070'], 5);
  if (style === 'snow') { g.fillStyle = 'rgba(245,250,255,0.9)'; g.beginPath(); g.ellipse(ox - rr * 0.2, topY - rr * 0.05, rr * 0.9, rr * 0.28, -0.1, 0, 6.283); g.fill(); g.fillStyle = 'rgba(150,180,215,0.4)'; g.fillRect(ox - rr * 0.8, topY + rr * 0.18, rr * 1.2, 0.6); }
  // 底部接地暗化
  g.fillStyle = lg(g, 0, -rr * 0.25, 0, 1.5, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.35)']); g.fillRect(ox - rr * 2, -rr * 0.25, rr * 4, rr);
  g.restore();
}
PROP_DRAW.rock = function (g, rng, c) {
  const r = dt2Rng(), style = DT2_STYLE || 'dirt';
  c = c || '#6a6458';
  const rr0 = 9 + rng() * 7, n = 2 + Math.floor(rng() * 2);
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(4, 1, rr0 * 1.6, rr0 * 0.5, 0, 0, 6.283); g.fill();
  // 周围碎石
  for (let i = 0; i < 6; i++) { const a = r() * 6.283; pebble(g, Math.cos(a) * rr0 * (1.3 + r() * 0.5), Math.sin(a) * rr0 * 0.35 + 1.5, 0.6 + r() * 1.3, shade(c, -10), r); }
  for (let j = 0; j < n; j++) {
    const ox = (j - (n - 1) / 2) * rr0 * 0.9 + (rng() - 0.5) * 3, rr = rr0 * (j === 0 ? 1 : 0.55 + rng() * 0.3);
    const pts = []; for (let k = 0; k <= 7; k++) { const a = Math.PI + k / 7 * Math.PI; pts.push([ox + Math.cos(a) * rr * (0.85 + rng() * 0.25) * 1.15, Math.sin(a) * rr * (0.75 + rng() * 0.35)]); }
    pts.push([ox + rr * 1.1, 1.5]); pts.push([ox - rr * 1.1, 1.5]);
    poly(g, pts, lg(g, ox - rr, -rr, ox + rr, 0, [shade(c, 55), shade(c, 15), shade(c, -25), shade(c, -60)]), 'rgba(0,0,0,0.55)', 0.6);
    g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(pts[1][0], pts[1][1]); g.lineTo(pts[3][0], pts[3][1]); g.lineTo(ox, -rr * 0.2); g.closePath(); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.moveTo(pts[5][0], pts[5][1]); g.lineTo(pts[7][0], pts[7][1]); g.lineTo(ox + rr, 1.5); g.lineTo(ox + rr * 0.1, -rr * 0.1); g.closePath(); g.fill();
    rng(); // 保持原随机序列长度（原版苔藓判定）
    dt2RockDetail(g, pts, ox, rr, r, style);
    // 受光棱边
    g.strokeStyle = 'rgba(255,245,225,0.22)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k <= 3; k++) g.lineTo(pts[k][0], pts[k][1]); g.stroke();
  }
};
{
  const baseBoulder = boulder;
  boulder = function (g, rng, rad, c, snow) {
    const r = dt2Rng();
    baseBoulder(g, rng, rad, c, snow);
    // 补一圈碎石 + 颗粒 + 裂纹
    for (let i = 0; i < 4; i++) { const a = r() * 6.283; pebble(g, Math.cos(a) * rad * 1.4, Math.sin(a) * rad * 0.35 + 1.5, 0.5 + r(), shade(c, -10), r); }
    g.save(); g.beginPath(); g.ellipse(0, -rad * 0.45, rad * 1.1, rad * 0.5, 0, 0, 6.283); g.clip();
    for (let i = 0; i < 18; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,255,255,0.18)'; g.fillRect((r() - 0.5) * rad * 2, -r() * rad, 0.5, 0.5); }
    dt2Crack(g, (r() - 0.5) * rad * 0.6, -rad * 0.85, r, 2);
    g.restore();
  };
}
