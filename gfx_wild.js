'use strict';
// ================= 野外细节：幕1 荒原/黑木林、幕2 沙丘/峡谷 =================
// 新道具：仙人掌、断柱、倒木、蘑菇圈、破篱笆、稻草人；按区域额外点缀；沙地加沙丘起伏明暗与风脊。
const WILD_PROPS = {
  cactus(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.32)'; g.beginPath(); g.ellipse(3, 0.5, 11, 3.6, 0, 0, 6.283); g.fill();
    const green = col('#5a7a34', rng() * 16 - 8);
    const limb = (x0, y0, x1, y1, w) => {
      g.strokeStyle = shade(green, -45); g.lineWidth = w + 1.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = green; g.lineWidth = w; g.stroke();
      g.strokeStyle = shade(green, 30); g.lineWidth = w * 0.3; g.beginPath(); g.moveTo(x0 - w * 0.22, y0); g.lineTo(x1 - w * 0.22, y1); g.stroke();
      g.strokeStyle = 'rgba(20,40,10,0.45)'; g.lineWidth = 0.3; for (const k of [-0.25, 0.2]) { g.beginPath(); g.moveTo(x0 + w * k, y0); g.lineTo(x1 + w * k, y1); g.stroke(); }
    };
    const H = 34 + rng() * 10;
    limb(0, 0, 0, -H, 6.4);
    const arms = rng() < 0.5 ? [[-1, 0.42], [1, 0.6]] : [[1, 0.5]];
    for (const [s, k] of arms) { const y = -H * k, ex = s * 8, ey = y - 3; g.lineCap = 'round'; limb(s * 2.4, y, ex, ey, 4); limb(ex, ey, ex, ey - 9 - rng() * 6, 4); }
    g.fillStyle = 'rgba(240,230,190,0.8)'; for (let i = 0; i < 26; i++) g.fillRect((rng() - 0.5) * 6, -rng() * H, 0.4, 0.4);
    if (rng() < 0.6) { g.fillStyle = '#e8508a'; g.beginPath(); g.arc(0, -H - 1, 1.6, 0, 6.283); g.fill(); g.fillStyle = '#ffd070'; g.beginPath(); g.arc(0, -H - 1, 0.6, 0, 6.283); g.fill(); }
    g.fillStyle = 'rgba(220,190,130,0.7)'; g.beginPath(); g.ellipse(0, 0, 6, 1.8, 0, 0, 6.283); g.fill();
  },
  pillar(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(5, 1, 17, 6, 0, 0, 6.283); g.fill();
    const s = '#c0a272', H = 26 + rng() * 22;
    isoBox(g, 15, 15, 5, shade(s, 6), shade(s, -18), shade(s, -40), 0.5);
    g.fillStyle = lg(g, -6, 0, 6, 0, [shade(s, 20), s, shade(s, -30), shade(s, -50)]); g.fillRect(-5.5, -H, 11, H - 4);
    g.strokeStyle = 'rgba(70,46,20,0.35)'; g.lineWidth = 0.5; for (let x = -4; x <= 4; x += 2) { g.beginPath(); g.moveTo(x, -5); g.lineTo(x, -H); g.stroke(); }
    // 断口
    g.fillStyle = shade(s, 10); g.beginPath(); g.moveTo(-5.5, -H); for (let i = 0; i <= 6; i++) g.lineTo(-5.5 + i * 11 / 6, -H - (i % 2 ? 3 : 0) - rng() * 2.4); g.lineTo(5.5, -H + 2); g.ellipse(0, -H + 2, 5.5, 2, 0, 0, Math.PI); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.4; g.stroke();
    g.strokeStyle = 'rgba(50,30,10,0.55)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(2, -H + 4); g.lineTo(0.5, -H * 0.6); g.lineTo(2.4, -H * 0.35); g.stroke();
    // 倒下的柱段
    g.save(); g.translate(13, -2); g.rotate(0.3); g.fillStyle = lg(g, 0, -5, 0, 5, [shade(s, 15), shade(s, -35)]); g.fillRect(-1, -4, 10, 8); g.fillStyle = shade(s, 18); g.beginPath(); g.ellipse(9, 0, 2, 4, 0, 0, 6.283); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.4; g.stroke(); g.restore();
    g.fillStyle = 'rgba(214,186,130,0.85)'; g.beginPath(); g.ellipse(-3, 0, 11, 3, 0, 0, 6.283); g.fill();
    for (let i = 0; i < 4; i++) pebble(g, (rng() - 0.5) * 24, (rng() - 0.3) * 5, 0.8 + rng(), shade(s, -10), rng);
  },
  log(g, rng) {
    const P = (x, y, z) => [x - y, (x + y) / 2 - z], L = 18 + rng() * 6;
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 1, L + 6, 7, 0.45, 0, 6.283); g.fill();
    const bark = col('#4a3622', rng() * 16 - 8), r0 = 5;
    const a0 = P(-L, 0, r0), a1 = P(L, 0, r0);
    g.lineCap = 'butt'; g.strokeStyle = shade(bark, -30); g.lineWidth = r0 * 2 + 1; g.beginPath(); g.moveTo(a0[0], a0[1]); g.lineTo(a1[0], a1[1]); g.stroke();
    g.strokeStyle = bark; g.lineWidth = r0 * 2 - 1; g.stroke();
    g.strokeStyle = shade(bark, 25); g.lineWidth = 2; g.beginPath(); g.moveTo(a0[0], a0[1] - 3); g.lineTo(a1[0], a1[1] - 3); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.4; for (let i = 0; i < 12; i++) { const k = rng(), p = [lerp(a0[0], a1[0], k), lerp(a0[1], a1[1], k)]; g.beginPath(); g.moveTo(p[0] - 1, p[1] - 4); g.lineTo(p[0] + 1, p[1] + 3); g.stroke(); }
    g.lineCap = 'round';
    // 苔藓
    for (let i = 0; i < 6; i++) { const k = rng(), p = [lerp(a0[0], a1[0], k), lerp(a0[1], a1[1], k) - 3.5]; g.fillStyle = col(rng() < 0.5 ? '#4a6a24' : '#5a7a2a', 0, 0.85); g.beginPath(); g.ellipse(p[0], p[1], 2 + rng() * 2.4, 1, -0.45, 0, 6.283); g.fill(); }
    // 断面年轮
    g.fillStyle = rg(g, a1[0], a1[1], 0.3, r0, ['#c8a070', '#9a7044', '#5a3a1c']); g.beginPath(); g.ellipse(a1[0], a1[1], r0 * 0.75, r0, -0.45, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(70,40,16,0.6)'; g.lineWidth = 0.3; for (const k of [0.3, 0.6]) { g.beginPath(); g.ellipse(a1[0], a1[1], r0 * 0.75 * k, r0 * k, -0.45, 0, 6.283); g.stroke(); } g.strokeStyle = OL; g.lineWidth = 0.5; g.beginPath(); g.ellipse(a1[0], a1[1], r0 * 0.75, r0, -0.45, 0, 6.283); g.stroke();
    // 枝桩 + 菌
    const b = P(-L * 0.3, 0, r0 * 1.6); g.strokeStyle = bark; g.lineWidth = 2; g.beginPath(); g.moveTo(b[0], b[1] + 3); g.lineTo(b[0] - 3, b[1] - 5); g.stroke();
    for (let i = 0; i < 3; i++) { const k = 0.4 + i * 0.12, p = [lerp(a0[0], a1[0], k), lerp(a0[1], a1[1], k) + 2]; g.fillStyle = '#d8c098'; g.beginPath(); g.ellipse(p[0], p[1], 2, 0.9, 0, Math.PI, 0); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.3; g.stroke(); }
  },
  shrooms(g, rng) {
    const red = rng() < 0.5;
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * 6.283 + rng() * 0.3, x = Math.cos(a) * 11, y = Math.sin(a) * 4.2, s = 0.7 + rng() * 0.6;
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 1, y + 0.5, 2.6 * s, 1 * s, 0, 0, 6.283); g.fill();
      g.fillStyle = '#e8dcc0'; g.fillRect(x - 0.6 * s, y - 3.6 * s, 1.2 * s, 3.6 * s);
      const cap = red ? '#c0281c' : col('#8a5a30', rng() * 20);
      g.fillStyle = rg(g, x - s, y - 4.4 * s, 0.2, 3 * s, [shade(cap, 40), cap, shade(cap, -40)]); g.beginPath(); g.ellipse(x, y - 3.6 * s, 2.6 * s, 1.8 * s, 0, Math.PI, 0); g.closePath(); g.fill();
      if (red) { g.fillStyle = '#fff4e0'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + (k - 1) * 1.1 * s, y - 4.4 * s + (k % 2) * 0.6, 0.35 * s, 0, 6.283); g.fill(); } }
    }
    g.fillStyle = 'rgba(120,160,90,0.18)'; g.beginPath(); g.ellipse(0, 0, 12, 4.6, 0, 0, 6.283); g.fill();
  },
  fence(g, rng) {
    const P = (x, y, z) => [x - y, (x + y) / 2 - z];
    g.fillStyle = 'rgba(0,0,0,0.28)'; g.beginPath(); g.ellipse(2, 0, 26, 9, 0.46, 0, 6.283); g.fill();
    const wood = col('#6a5038', rng() * 20 - 10), posts = [-18, -6, 6, 18], broken = Math.floor(rng() * 3);
    const beam = (x0, z0, x1, z1) => { const a = P(x0, 0, z0), b = P(x1, 0, z1); g.strokeStyle = shade(wood, -40); g.lineWidth = 2.4; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = wood; g.lineWidth = 1.5; g.stroke(); };
    for (let i = 0; i < 3; i++) {
      if (i === broken) { beam(posts[i], 12, posts[i] + 6, 3); const d = P(posts[i] + 8, 5, 0); g.strokeStyle = wood; g.lineWidth = 1.6; g.beginPath(); g.moveTo(d[0] - 5, d[1]); g.lineTo(d[0] + 4, d[1] + 1); g.stroke(); continue; }
      beam(posts[i], 13, posts[i + 1], 13); beam(posts[i], 6, posts[i + 1], 6.5);
    }
    posts.forEach((x, i) => { const h = i === 3 && rng() < 0.5 ? 9 : 17 + rng() * 3, a = P(x, 0, 0), b = P(x, 0, h), lean = (rng() - 0.5) * 2; g.strokeStyle = shade(wood, -45); g.lineWidth = 3; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0] + lean, b[1]); g.stroke(); g.strokeStyle = shade(wood, 10); g.lineWidth = 2; g.stroke(); g.fillStyle = shade(wood, 25); g.beginPath(); g.ellipse(b[0] + lean, b[1], 1.1, 0.6, 0, 0, 6.283); g.fill(); });
    for (let i = 0; i < 6; i++) { const p = P(-20 + rng() * 40, (rng() - 0.5) * 4, 0); g.strokeStyle = rng() < 0.5 ? '#8a8040' : '#6a6a30'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + (rng() - 0.5) * 2, p[1] - 3 - rng() * 3); g.stroke(); }
  },
  scarecrow(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.32)'; g.beginPath(); g.ellipse(2, 0.5, 9, 3, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#3a2614'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -44); g.moveTo(-13, -31); g.lineTo(13, -33); g.stroke();
    // 破外套
    g.fillStyle = lg(g, -8, 0, 8, 0, ['#6a5a3a', '#4a3e28', '#2e2618']); g.beginPath(); g.moveTo(-6, -33); g.lineTo(6, -34); g.lineTo(7, -18); g.lineTo(4, -15); g.lineTo(2, -17); g.lineTo(-1, -14); g.lineTo(-4, -17); g.lineTo(-7, -16); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.5; g.stroke();
    for (const s of [-1, 1]) { g.fillStyle = '#5a4a30'; g.beginPath(); g.moveTo(s * 5, -33.5); g.lineTo(s * 12, -33 + (s > 0 ? -1 : 1)); g.lineTo(s * 12, -29); g.lineTo(s * 5, -29); g.closePath(); g.fill(); g.strokeStyle = '#d8b860'; g.lineWidth = 0.4; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(s * 12, -31 + k); g.lineTo(s * (13.5 + rng()), -31.5 + k * 1.3); g.stroke(); } }
    g.fillStyle = '#8a3a2a'; g.fillRect(-2.2, -26, 4.4, 4); g.strokeStyle = '#2a2010'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(-6, -24); g.lineTo(6, -25); g.stroke();
    // 麻布头 + 草帽
    g.fillStyle = rg(g, -1, -39, 0.5, 5, ['#d8c498', '#b09a6a', '#6a5a38']); g.beginPath(); g.arc(0, -38, 4.4, 0, 6.283); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.5; g.stroke();
    g.fillStyle = '#1a1008'; g.fillRect(-2.2, -39.5, 1.2, 1.2); g.fillRect(1, -39.5, 1.2, 1.2); g.strokeStyle = '#1a1008'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-2, -36); for (let k = 0; k < 4; k++) g.lineTo(-2 + k + 0.5, -36 + (k % 2 ? 0.6 : -0.4)); g.stroke();
    g.fillStyle = '#c0a050'; g.beginPath(); g.ellipse(0, -42, 8, 2, -0.08, 0, 6.283); g.fill(); g.fillStyle = '#a88a40'; g.beginPath(); g.moveTo(-4, -42); g.lineTo(-3, -47); g.lineTo(3, -47.4); g.lineTo(4, -42); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.4; g.stroke(); g.fillStyle = '#5a2a1a'; g.fillRect(-4, -43.4, 8, 1);
    if (rng() < 0.6) { g.fillStyle = '#141014'; g.beginPath(); g.ellipse(10, -34.8, 2.2, 1.4, 0.2, 0, 6.283); g.fill(); g.beginPath(); g.arc(11.8, -36, 1, 0, 6.283); g.fill(); g.fillStyle = '#d0a030'; g.beginPath(); g.moveTo(12.6, -36.2); g.lineTo(14, -35.9); g.lineTo(12.6, -35.6); g.fill(); }
  },
};
Object.assign(PROP_DRAW, WILD_PROPS);
Object.assign(PROP_META, { cactus: [34, 58, 16, 54, 1], pillar: [44, 66, 18, 58, 1], log: [72, 40, 36, 24, 0], shrooms: [34, 18, 17, 12, 0], fence: [64, 46, 32, 30, 0], scarecrow: [34, 54, 16, 50, 1] });
PROP_SET.sand.push(['cactus', 2.2], ['pillar', 0.7]);
PROP_SET.dirt.push(['log', 0.8], ['shrooms', 0.5], ['fence', 0.5]);

// 区域专属点缀：[类型, 数量（每百块空地）, 是否成簇]
const WILD_ZONE = {
  '0:0': [['fence', 1.4, 0], ['scarecrow', 0.3, 0], ['cart', 0.25, 0], ['grave', 0.6, 1], ['drybush', 2.5, 0], ['deadtree', 0.9, 0], ['bones', 0.5, 0]],
  '0:2': [['tree', 4.2, 1], ['deadtree', 1.6, 1], ['log', 1.1, 0], ['shrooms', 1, 0], ['bush', 3, 1], ['fern', 2.4, 1]],
  '1:0': [['cactus', 1.4, 0], ['pillar', 0.5, 1], ['skulls', 0.4, 0], ['bones', 0.6, 0], ['palm', 0.25, 1]],
  '1:2': [['cactus', 0.8, 0], ['pillar', 0.35, 0], ['rock', 1.6, 1], ['bones', 0.8, 0], ['skulls', 0.4, 0]],
};
{
  const basePM = prepareMap;
  prepareMap = function () {
    const before = R.mapRef; basePM();
    const m = G.map; if (R.mapRef === before || !m || m.kind === 'town' || !G.zone) return;
    const list = WILD_ZONE[G.zone.act + ':' + G.zone.zi]; if (!list) return;
    try { wildScatter(m, list); } catch (e) { console.error(e); }
  };
}
function wildScatter(m, list) {
  const rng = mulberry32(((G.p.seed || 1) * 31 + G.zone.act * 977 + G.zone.zi * 131 + 7) >>> 0);
  const used = G.objs.map(o => [o.x, o.y, 60]).concat(R.props.map(p => [p.x, p.y, 22]));
  if (m.start) used.push([tcx(m.start.tx), tcx(m.start.ty), 110]); if (m.exit) used.push([tcx(m.exit.tx), tcx(m.exit.ty), 110]);
  // 简单空间网格加速
  const CELL = 64, grid = new Map(), key = (x, y) => (Math.floor(x / CELL) * 4099 + Math.floor(y / CELL));
  const add = (x, y, r) => { const k = key(x, y); (grid.get(k) || grid.set(k, []).get(k)).push([x, y, r]); };
  const big = []; for (const u of used) if (u[2] > 60) big.push(u); else add(...u);
  const free = (x, y, r) => { if (!big.every(([a, b, rr]) => Math.hypot(a - x, b - y) > Math.max(rr, r))) return false; const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const [a, b, rr] of grid.get((cx + dx) * 4099 + cy + dy) || []) if (Math.hypot(a - x, b - y) < Math.max(rr, r)) return false; return true; };
  let open = 0; for (let i = 0; i < m.t.length; i++) if (m.t[i] === 0) open++;
  const isF = (tx, ty) => tx > 0 && ty > 0 && tx < m.w - 1 && ty < m.h - 1 && m.t[ty * m.w + tx] === 0;
  for (const [type, per100, cluster] of list) {
    const n = Math.round(open / 100 * per100), tall = PROP_META[type][4], rr = tall ? 30 : 22;
    let k = 0;
    for (let tries = 0; tries < n * 12 && k < n; tries++) {
      let tx = 1 + Math.floor(rng() * (m.w - 2)), ty = 1 + Math.floor(rng() * (m.h - 2)); if (!isF(tx, ty)) continue;
      const spots = cluster ? 3 + Math.floor(rng() * 3) : 1;
      for (let s = 0; s < spots && k < n; s++) {
        const x = tx * TILE + 16 + (s ? (rng() - 0.5) * 90 : (rng() - 0.5) * 20), y = ty * TILE + 16 + (s ? (rng() - 0.5) * 90 : (rng() - 0.5) * 20);
        if (!isF(Math.floor(x / TILE), Math.floor(y / TILE)) || !free(x, y, rr)) continue;
        addProp(type, x, y, Math.floor(rng() * 5)); add(x, y, rr); k++;
      }
    }
  }
}

// ---------- 沙地：沙丘起伏明暗 + 风脊高光 ----------
{
  const baseBE = bakeExtra;
  bakeExtra = function (g, style, each, base, act) {
    baseBE(g, style, each, base, act);
    if (style !== 'sand') return;
    const dune = (x, y) => Math.sin(x * 0.0062 + Math.sin(y * 0.0041) * 2.4 + y * 0.0022) + Math.sin(y * 0.0093 - x * 0.0017) * 0.35;
    each(70, 1400, (x, y, r) => { const v = dune(x, y), dv = dune(x + 6, y + 3) - v; blot(g, x, y, 28 + r() * 24, dv > 0 ? '#fff0c8' : '#4a2e10', Math.min(0.3, Math.abs(dv) * 4)); });
    each(71, 12, (x, y, r) => { const v = dune(x, y); if (Math.abs(v - 0.9) > 0.03) return; const dv = dune(x + 6, y + 3) - v; g.fillStyle = dv > 0 ? 'rgba(255,248,226,0.5)' : 'rgba(60,36,12,0.4)'; g.fillRect(x - 1, y, 3, 1); });
    each(73, 30, (x, y, r) => { const v = dune(x, y); if (v < 0.9 || v > 1.05) return; g.fillStyle = 'rgba(40,24,8,0.22)'; g.fillRect(x - 1, y, 3, 1.2); });   // 风脊背风面阴影
    each(72, 5200, (x, y, r) => { g.fillStyle = 'rgba(60,40,16,0.3)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(x + i * 2.4, y + Math.sin(i) * 1.2, 0.5, 0.35, 0, 0, 6.283); g.fill(); } });  // 蝎/蜥蜴足迹
  };
}

// ---------- 岩壁：沙地分层岩纹（峡谷更红更明显）/ 雪地冰柱与墙根积雪 ----------
{
  const baseRW = makeRockWall;
  makeRockWall = function (style, rng, mask) {
    const s = baseRW(style, rng, mask);
    if (style !== 'sand' && style !== 'snow') return s;
    const g = s.c.getContext('2d'), h = s.h, T = s.T, r = mulberry32(Math.floor(rng() * 1e9));
    const canyon = G.zone && G.zone.act === 1 && G.zone.zi === 2;
    g.save(); g.setTransform(RS, 0, 0, RS, 0, 0);
    const faces = [
      { pts: [[0, 16 + T + 2], [32, 32 + T + 2], [32, 32 + T + h], [0, 16 + T + h]], y0: x => 16 + T + x / 2, x0: 0, x1: 32, lit: 1 },
      { pts: [[32, 32 + T + 2], [64, 16 + T + 2], [64, 16 + T + h], [32, 32 + T + h]], y0: x => 32 + T - (x - 32) / 2, x0: 32, x1: 64, lit: 0 },
    ];
    for (const F of faces) {
      g.save(); poly(g, F.pts); g.clip(); g.globalCompositeOperation = 'source-atop';
      const line = (d, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let x = F.x0; x <= F.x1; x += 2) { const y = F.y0(x) + d + Math.sin(x * 0.35 + d) * 0.7; x === F.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); };
      if (style === 'sand') {
        const pal = canyon ? ['#b0583a', '#d89058', '#8a4028', '#e0b078', '#9a5030'] : ['#c8a070', '#a88050', '#d8b888', '#987048'];
        let d = 3; const seed = Math.floor(r() * 3);
        while (d < h) { const w = 3 + r() * 6; line(d + w / 2, w, col(pal[(Math.floor(d / 5) + seed) % pal.length], 0, canyon ? 0.42 : 0.26)); line(d + w, 0.5, 'rgba(50,24,8,0.45)'); if (r() < 0.35) line(d + w + 0.8, 1.2, 'rgba(0,0,0,0.25)'); d += w + 0.6; }
        for (let i = 0; i < 6; i++) { const x = F.x0 + 3 + r() * 26, y = F.y0(x) + 6 + r() * (h - 14); g.fillStyle = 'rgba(40,20,6,0.35)'; g.beginPath(); g.ellipse(x, y, 1 + r() * 1.6, 0.6 + r() * 0.8, 0, 0, 6.283); g.fill(); }
        if (!F.lit) { g.fillStyle = 'rgba(30,12,4,0.15)'; g.fillRect(0, 0, 64, 32 + h + T); }
      } else {
        for (let i = 0; i < 4; i++) { const x = F.x0 + r() * 32, y = F.y0(x) + 4 + r() * (h - 16); g.strokeStyle = 'rgba(230,242,255,0.35)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 3, y + 6 + r() * 10); g.stroke(); }
        const ph1 = r() * 6, ph2 = r() * 6, amp = 3 + r() * 4; g.fillStyle = 'rgba(240,246,255,0.95)'; g.beginPath(); for (let x = F.x0; x <= F.x1; x += 1.5) { const y = F.y0(x) + h - 3 - (Math.sin(x * 0.19 + ph1) * 0.6 + Math.sin(x * 0.53 + ph2) * 0.3 + 0.9) * amp; x === F.x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.lineTo(F.x1, F.y0(F.x1) + h + 2); g.lineTo(F.x0, F.y0(F.x0) + h + 2); g.closePath(); g.fill();
        g.fillStyle = 'rgba(150,175,210,0.35)'; g.fillRect(0, 0, 0, 0);
      }
      g.restore();
      if (style === 'snow') { // 冰柱（顶边垂下）
        for (let x = F.x0 + 2; x < F.x1 - 1; x += 2.2 + r() * 3) { if (r() < 0.35) continue; const y = F.y0(x) + 1.5, L = 3 + r() * (r() < 0.2 ? 12 : 6), w = 0.7 + r() * 0.7;
          g.fillStyle = lg(g, 0, y, 0, y + L, ['rgba(255,255,255,0.95)', 'rgba(200,225,255,0.85)', 'rgba(170,205,245,0.4)']); g.beginPath(); g.moveTo(x - w, y); g.lineTo(x + w, y); g.lineTo(x + 0.15, y + L); g.closePath(); g.fill(); }
      }
    }
    g.restore(); return s;
    function i0(F) { return F.lit * 2.1; }
  };
}
