'use strict';
// ================= 城镇细节：圆石广场 / 人字形茅草屋顶 / 生活道具 / NPC 细节与铁匠打铁 =================

// ---------- 1. 圆石广场（gfx_core 的 bakeChunk 调用） ----------
// pass 0 铺灰缝底；pass 1 铺不规则石块。d2 为到广场中心的归一化距离²，越靠边越稀疏。
function townCobble(g, x, y, r, d2, tone, pass) {
  if (d2 > 0.8 && r() < (d2 - 0.8) * 3.5) return;           // 边缘缺石，与泥地自然过渡（两遍判定一致）
  if (pass === 0) {
    g.fillStyle = col('#3a342a', tone * 0.25, d2 > 0.75 ? 0.6 : 0.95); g.beginPath(); g.ellipse(x + 4, y + 4, 5.6, 5.3, 0, 0, 6.283); g.fill();
    return;
  }
  const cx = x + 4, cy = y + 4;
  if (r() < 0.012) { // 缺失的石块：泥坑 + 碎石
    g.fillStyle = 'rgba(74,58,38,0.85)'; g.beginPath(); g.ellipse(cx, cy, 3.4, 3, 0, 0, 6.283); g.fill();
    for (let i = 0; i < 3; i++) pebble(g, cx + (r() - 0.5) * 4, cy + (r() - 0.5) * 3, 0.6 + r() * 0.6, '#7a7266', r);
    return;
  }
  const worn = d2 < 0.25 ? 1 : d2 < 0.5 ? 0.5 : 0;              // 中心人流磨得更亮更圆
  const n = 7, pts = [], R0 = 2.9 + r() * 1.1, ax = 0.82 + r() * 0.4, rot = r() * 6.283;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + r() * 0.35, rr = R0 * (0.72 + r() * (0.4 - worn * 0.15)), ux = Math.cos(a) * rr * ax, uy = Math.sin(a) * rr / ax; pts.push([cx + ux * Math.cos(rot) - uy * Math.sin(rot), cy + ux * Math.sin(rot) + uy * Math.cos(rot)]); }
  const base = '#857d70', t2 = tone + worn * 14;
  poly(g, pts.map(p => [p[0] + 0.7, p[1] + 0.8]), 'rgba(0,0,0,0.5)');
  poly(g, pts, lg(g, cx - 3, cy - 3, cx + 3, cy + 3, [col(base, t2 + 26), col(base, t2), col(base, t2 - 28)]));
  g.strokeStyle = 'rgba(255,250,235,0.16)'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(pts[4][0], pts[4][1]); g.lineTo(pts[5][0], pts[5][1]); g.lineTo(pts[6][0], pts[6][1]); g.stroke();
  for (let i = 0; i < 3; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.1)'; g.fillRect(cx + (r() - 0.5) * 4, cy + (r() - 0.5) * 4, 0.5, 0.5); }
  if (r() < 0.06) { g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(cx - 2, cy - 1.5 + r()); g.lineTo(cx + r() - 0.5, cy + r() - 0.5); g.lineTo(cx + 2, cy + 1.6); g.stroke(); }
  if (d2 > 0.35 && r() < 0.12) for (let i = 0; i < 3; i++) { const p = pts[Math.floor(r() * n)]; g.fillStyle = col(r() < 0.5 ? '#4a6a2a' : '#5a7a30', 0, 0.6); g.beginPath(); g.ellipse(p[0], p[1], 0.9, 0.5, r() * 3, 0, 6.283); g.fill(); }
  if (r() < 0.015) { g.fillStyle = 'rgba(10,14,18,0.5)'; g.beginPath(); g.ellipse(cx, cy, 4.5, 2.6, 0.2, 0, 6.283); g.fill(); g.fillStyle = 'rgba(200,220,240,0.14)'; g.beginPath(); g.ellipse(cx - 1, cy - 0.6, 2, 0.6, 0.2, 0, 6.283); g.fill(); }
}

// ---------- 2. 人字形茅草屋顶（按屏幕竖条切片排序，保证与人物前后遮挡正确） ----------
function townHuts(m) {
  const seen = new Uint8Array(m.w * m.h), huts = [];
  for (let ty = 0; ty < m.h; ty++) for (let tx = 0; tx < m.w; tx++) {
    const i = ty * m.w + tx; if (m.t[i] !== 2 || seen[i]) continue;
    let x1 = tx; while (x1 + 1 < m.w && m.t[ty * m.w + x1 + 1] === 2) x1++;
    let y1 = ty; while (y1 + 1 < m.h && m.t[(y1 + 1) * m.w + tx] === 2) y1++;
    for (let y = ty; y <= y1; y++) for (let x = tx; x <= x1; x++) seen[y * m.w + x] = 1;
    huts.push({ X0: tx * TILE, Y0: ty * TILE, X1: (x1 + 1) * TILE, Y1: (y1 + 1) * TILE });
  }
  return huts;
}
function townThatch(g, A, B, C, D, base, r, lit) {
  // 面 A-B 为屋脊，D-C 为屋檐（A→D、B→C 为下坡方向）
  const at = (u, v) => [lerp(lerp(A[0], B[0], u), lerp(D[0], C[0], u), v), lerp(lerp(A[1], B[1], u), lerp(D[1], C[1], u), v)];
  g.save(); poly(g, [A, B, C, D]); g.clip();
  g.fillStyle = lg(g, A[0], A[1], D[0], D[1], [col(base, 18 + lit), col(base, lit), col(base, -22 + lit)]); g.fillRect(-400, -400, 800, 800);
  // 一排排草束
  for (let v = 0.06; v < 1; v += 0.11) {
    const p0 = at(0, v), p1 = at(1, v), q0 = at(0, v + 0.035), q1 = at(1, v + 0.035);
    g.strokeStyle = 'rgba(30,18,6,0.45)'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke();
    g.strokeStyle = col(base, 50, 0.3); g.lineWidth = 0.6; g.beginPath(); g.moveTo(q0[0], q0[1]); g.lineTo(q1[0], q1[1]); g.stroke();
  }
  // 草秆
  const dx = (D[0] - A[0]), dy = (D[1] - A[1]), dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl;
  const area = Math.hypot(B[0] - A[0], B[1] - A[1]) * dl;
  for (let i = 0, N = Math.min(900, area * 0.5); i < N; i++) {
    const p = at(r(), r()), L = 2 + r() * 3;
    g.strokeStyle = r() < 0.55 ? col(base, 40 + r() * 30, 0.5) : col(base, -40 - r() * 20, 0.45); g.lineWidth = 0.35;
    g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + ux * L + (r() - 0.5) * 0.6, p[1] + uy * L); g.stroke();
  }
  // 苔藓与修补的新草
  for (let i = 0; i < 5; i++) { const p = at(r(), 0.3 + r() * 0.65); blot(g, p[0], p[1], 3 + r() * 5, r() < 0.6 ? '#4a5a24' : '#3a4a1c', 0.45); }
  if (r() < 0.7) { const p = at(0.2 + r() * 0.6, 0.2 + r() * 0.5); g.fillStyle = 'rgba(220,190,110,0.22)'; g.beginPath(); g.ellipse(p[0], p[1], 6, 3, Math.atan2(B[1] - A[1], B[0] - A[0]), 0, 6.283); g.fill(); }
  g.restore();
  // 屋檐垂草边
  g.strokeStyle = col(base, -30, 0.85); g.lineWidth = 0.5;
  for (let u = 0; u <= 1; u += 0.012) { const p = at(u, 1); g.beginPath(); g.moveTo(p[0], p[1] - 0.5); g.lineTo(p[0] + (r() - 0.5) * 0.8, p[1] + 1.4 + r() * 1.6); g.stroke(); }
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(D[0], D[1]); g.lineTo(C[0], C[1]); g.stroke();
}
function townRoof(h, idx) {
  const r = mulberry32(9137 + idx * 131), o = 6, Hw = 58, He = 54;
  const { X0, Y0, X1, Y1 } = h, cx = (X0 + X1) / 2, cy = (Y0 + Y1) / 2, alongX = (X1 - X0) >= (Y1 - Y0);
  const half = alongX ? (Y1 - Y0) / 2 : (X1 - X0) / 2, rise = Math.min(36, half * 0.55 + 8), Hr = Hw + rise;
  const P = (x, y, H) => [(x - cx) - (y - cy), ((x - cx) + (y - cy)) / 2 - H];
  const thatch = ['#8a6a34', '#7a5e30', '#94743c'][idx % 3];
  // 计算包围盒
  const all = [P(X0 - o, Y0 - o, He), P(X1 + o, Y0 - o, He), P(X0 - o, Y1 + o, He), P(X1 + o, Y1 + o, He), P(X0 - o, cy, Hr), P(X1 + o, cy, Hr), P(cx, Y0 - o, Hr), P(cx, Y1 + o, Hr)];
  const chim = idx === 0 || idx === 2 ? (alongX ? { x: lerp(X0, X1, 0.72), y: lerp(cy, Y1, 0.28), H: lerp(Hr, He, 0.28) } : { x: lerp(cx, X1, 0.28), y: lerp(Y0, Y1, 0.3), H: lerp(Hr, He, 0.28) }) : null;
  if (chim) all.push(P(chim.x, chim.y, chim.H + 20));
  const minx = Math.min(...all.map(p => p[0])) - 6, maxx = Math.max(...all.map(p => p[0])) + 6, miny = Math.min(...all.map(p => p[1])) - 6, maxy = Math.max(...all.map(p => p[1])) + 8;
  const W = Math.ceil(maxx - minx), H = Math.ceil(maxy - miny), c = mkC(W * RS, H * RS), g = c.getContext('2d');
  g.setTransform(RS, 0, 0, RS, -minx * RS, -miny * RS); g.lineCap = 'round'; g.lineJoin = 'round';
  // 屋檐在墙上的投影
  const band = (pts, a) => { g.fillStyle = `rgba(0,0,0,${a})`; poly(g, pts); g.fill(); };
  band([P(X0, Y1, Hw), P(X1, Y1, Hw), P(X1, Y1, Hw - 9), P(X0, Y1, Hw - 9)], 0.32);
  band([P(X1, Y0, Hw), P(X1, Y1, Hw), P(X1, Y1, Hw - 9), P(X1, Y0, Hw - 9)], 0.32);
  // 山墙（木板）
  const gable = (pts) => {
    g.save(); poly(g, pts, lg(g, pts[0][0], pts[2][1], pts[0][0], pts[0][1], ['#5a3e22', '#4a321c', '#3a2614']), 'rgba(0,0,0,0.5)', 0.6); poly(g, pts); g.clip();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.5; const [a, b, t] = pts; for (let k = 0.1; k < 1; k += 0.12) { const p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0], p[1] - 40); g.stroke(); }
    const m = [lerp(a[0], b[0], 0.5), lerp(a[1], b[1], 0.5)]; g.fillStyle = '#1a1008'; g.beginPath(); g.arc(lerp(m[0], t[0], 0.45), lerp(m[1], t[1], 0.45), 2.2, 0, 6.283); g.fill(); g.strokeStyle = '#6a4a28'; g.lineWidth = 0.6; g.stroke();
    g.restore();
  };
  if (alongX) {
    const R0 = P(X0 - o, cy, Hr), R1 = P(X1 + o, cy, Hr);
    townThatch(g, R1, R0, P(X0 - o, Y0 - o, He), P(X1 + o, Y0 - o, He), thatch, r, 6);   // 北坡（背面，多半被屋脊挡住）
    gable([P(X1, Y0, Hw - 1), P(X1, Y1, Hw - 1), P(X1, cy, Hr - 3)]);
    townThatch(g, R0, R1, P(X1 + o, Y1 + o, He), P(X0 - o, Y1 + o, He), thatch, r, 0);   // 南坡
    // 东侧檐边封板
    g.strokeStyle = '#3a2614'; g.lineWidth = 1.2; g.beginPath(); const e0 = P(X1 + o, Y0 - o, He), e1 = P(X1 + o, cy, Hr), e2 = P(X1 + o, Y1 + o, He); g.moveTo(e0[0], e0[1]); g.lineTo(e1[0], e1[1]); g.lineTo(e2[0], e2[1]); g.stroke();
  } else {
    const R0 = P(cx, Y0 - o, Hr), R1 = P(cx, Y1 + o, Hr);
    townThatch(g, R0, R1, P(X0 - o, Y1 + o, He), P(X0 - o, Y0 - o, He), thatch, r, 10);  // 西坡（受光）
    gable([P(X0, Y1, Hw - 1), P(X1, Y1, Hw - 1), P(cx, Y1, Hr - 3)]);
    townThatch(g, R1, R0, P(X1 + o, Y0 - o, He), P(X1 + o, Y1 + o, He), thatch, r, -14); // 东坡（背光）
    g.strokeStyle = '#3a2614'; g.lineWidth = 1.2; g.beginPath(); const e0 = P(X0 - o, Y1 + o, He), e1 = P(cx, Y1 + o, Hr), e2 = P(X1 + o, Y1 + o, He); g.moveTo(e0[0], e0[1]); g.lineTo(e1[0], e1[1]); g.lineTo(e2[0], e2[1]); g.stroke();
  }
  // 屋脊压草 + 绑绳
  { const a = alongX ? P(X0 - o, cy, Hr) : P(cx, Y0 - o, Hr), b = alongX ? P(X1 + o, cy, Hr) : P(cx, Y1 + o, Hr);
    g.strokeStyle = shade(thatch, -35); g.lineWidth = 3.4; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    g.strokeStyle = shade(thatch, 15); g.lineWidth = 1.2; g.beginPath(); g.moveTo(a[0], a[1] - 1); g.lineTo(b[0], b[1] - 1); g.stroke();
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); g.strokeStyle = '#3a2410'; g.lineWidth = 0.7; for (let d = 6; d < L - 4; d += 9) { const k = d / L, p = [lerp(a[0], b[0], k), lerp(a[1], b[1], k)]; g.beginPath(); g.moveTo(p[0] - 0.8, p[1] - 2); g.lineTo(p[0] + 0.8, p[1] + 2); g.stroke(); } }
  // 烟囱
  if (chim) {
    const s = 4, base = chim.H - 3, top = chim.H + 14;
    const q = (dx, dy, Hh) => P(chim.x + dx, chim.y + dy, Hh);
    poly(g, [q(-s, s, top), q(s, s, top), q(s, s, base), q(-s, s, base)], lg(g, 0, 0, 0, 1, ['#6a625a', '#6a625a']), 'rgba(0,0,0,0.6)', 0.6);
    poly(g, [q(s, -s, top), q(s, s, top), q(s, s, base), q(s, -s, base)], '#46403a', 'rgba(0,0,0,0.6)', 0.6);
    poly(g, [q(-s, -s, top), q(s, -s, top), q(s, s, top), q(-s, s, top)], '#7a726a', 'rgba(0,0,0,0.6)', 0.6);
    const t0 = q(0, 0, top); g.fillStyle = '#100a08'; g.beginPath(); g.ellipse(t0[0], t0[1], 3.2, 1.6, 0, 0, 6.283); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.4; for (let k = 1; k < 4; k++) { const a = q(-s, s, base + (top - base) * k / 4), b = q(s, s, base + (top - base) * k / 4), b2 = q(s, -s, base + (top - base) * k / 4); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(b2[0], b2[1]); g.stroke(); }
  }
  return { c, w: W, h: H, ax: -minx, ay: -miny, cx, cy, hut: h, chim: chim ? { x: chim.x, y: chim.y, z: chim.H + 14 } : null };
}
// 屏幕竖条切片：每条取该竖线上房子最靠前的深度
function townRoofStrips(S) {
  const { X0, Y0, X1, Y1 } = S.hut, out = [], SW = 8;
  for (let sx0 = 0; sx0 < S.w; sx0 += SW) {
    const kRel = (sx0 + SW / 2) - S.ax; // 相对中心的 x - y
    const k = kRel + (S.cx - S.cy);
    let x = Math.min(X1, Y1 + k), y = x - k; if (y < Y0) { y = Y0; x = Y0 + k; } x = clamp(x, X0, X1); y = clamp(y, Y0, Y1);
    out.push({ type: 'roof', x: S.cx, y: S.cy, v: 0, tall: 0, d: x + y + 0.5, s: { c: S.c, w: S.w, h: S.h, ax: S.ax, ay: S.ay, strip: [sx0, Math.min(SW, S.w - sx0)], roof: S } });
  }
  return out;
}
{
  const baseDS = drawSpr;
  drawSpr = function (s, sx, sy, alpha) {
    if (!s.strip) return baseDS(s, sx, sy, alpha);
    const z = R.z, S = s.roof, [a, w] = s.strip;
    // 玩家在屋后时整片屋顶半透明
    if (S._ft !== R.t) {
      S._ft = R.t; const p = G.p, [px, py] = iso(p.x, p.y), [hx, hy] = iso(S.cx, S.cy), rx = (px - hx) / z + S.ax, ry = (py - 40 * z - hy) / z + S.ay;
      const { X0, Y0, X1, Y1 } = S.hut, k = p.x - p.y; let fx = Math.min(X1, Y1 + k), fy = fx - k; if (fy < Y0) { fy = Y0; fx = Y0 + k; }
      S._fade = rx > 0 && rx < S.w && ry > 0 && ry < S.h && p.x + p.y < fx + fy + 10 ? 0.3 : 1;
    }
    ctx.globalAlpha = S._fade;
    const dx = Math.round(sx - (S.ax - a) * z), dx2 = Math.round(sx - (S.ax - a - w) * z), dy = sy - S.ay * z;
    if (dx2 > dx) ctx.drawImage(s.c, a * RS, 0, w * RS, S.h * RS, dx, dy, dx2 - dx, S.h * z);
    ctx.globalAlpha = 1;
    if (S.chim && a === 0 && !G.paused && Math.random() < 0.18) part({ x: S.chim.x + (Math.random() - 0.5) * 3, y: S.chim.y, z: S.chim.z, vz: 14 + Math.random() * 8, vx: 5 + Math.random() * 4, vy: -3, t: 3.2, s: 4, c: 'rgba(150,140,130,0.3)', smoke: true, grow: 1.6, add: false, drag: 0.99 });
  };
}

// ---------- 3. 城镇生活道具 ----------
const TOWN_PROPS = {
  anvil(g) {
    g.fillStyle = 'rgba(0,0,0,0.38)'; g.beginPath(); g.ellipse(2, 0.5, 12, 4.5, 0, 0, 6.283); g.fill();
    // 木墩
    g.fillStyle = lg(g, -6, 0, 6, 0, ['#7a5430', '#5a3c22', '#3a2412']); g.beginPath(); g.moveTo(-6, 0); g.lineTo(-6, -8); g.lineTo(6, -8); g.lineTo(6, 0); g.quadraticCurveTo(0, 2.4, -6, 0); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.6; g.stroke();
    g.fillStyle = '#8a6a44'; g.beginPath(); g.ellipse(0, -8, 6, 2.2, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(0, -8, 3.4, 1.2, 0, 0, 6.283); g.stroke();
    // 铁砧
    poly(g, [[-4.5, -9], [4.5, -9], [3, -12], [6, -13], [12, -13.4], [6.5, -15.6], [-6, -15.6], [-7.5, -13.6], [-3, -12]], lg(g, 0, -16, 0, -9, ['#8a8c94', '#4a4c54', '#24262c']), OL, 0.7);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(-5.5, -15.8, 11.5, 0.7);
    // 锤子 + 火钳
    g.strokeStyle = '#4a3018'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-3, -16); g.lineTo(-9, -19); g.stroke(); g.fillStyle = '#5a5c64'; g.fillRect(-11, -21, 3, 3.4);
    g.strokeStyle = '#3a3a40'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(7, -1); g.lineTo(10, -16); g.moveTo(8, -1); g.lineTo(10.6, -16); g.stroke();
  },
  forge(g) {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(3, 1, 20, 7, 0, 0, 6.283); g.fill();
    const b = isoBox(g, 16, 14, 13, '#6a6058', '#55504a', '#3a3632');
    // 石缝
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.5; for (const k of [0.33, 0.66]) { g.beginPath(); g.moveTo(lerp(b.dd[0], b.d0[0], k), lerp(b.dd[1], b.d0[1], k)); g.lineTo(lerp(b.cc[0], b.c0[0], k), lerp(b.cc[1], b.c0[1], k)); g.lineTo(lerp(b.b[0], b.b0[0], k), lerp(b.b[1], b.b0[1], k)); g.stroke(); }
    // 炉膛 + 炭火
    const t = [(b.a[0] + b.cc[0]) / 2, (b.a[1] + b.cc[1]) / 2];
    g.fillStyle = '#1a0e08'; g.beginPath(); g.ellipse(t[0], t[1], 6, 3, 0, 0, 6.283); g.fill();
    g.fillStyle = rg(g, t[0], t[1], 0, 6, ['#fff0a0', '#ff8a20', '#a02a08', 'rgba(60,10,0,0)']); g.beginPath(); g.ellipse(t[0], t[1], 5.4, 2.6, 0, 0, 6.283); g.fill();
    for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#2a1a10' : '#ffb040'; g.beginPath(); g.arc(t[0] + (i - 2.5) * 1.6, t[1] + ((i * 7) % 3 - 1) * 0.6, 0.7, 0, 6.283); g.fill(); }
    // 炉门透光
    const f = [lerp(b.dd[0], b.cc[0], 0.5), lerp(b.dd[1], b.cc[1], 0.5) + 6]; g.fillStyle = '#140804'; g.beginPath(); g.moveTo(f[0] - 3, f[1] + 1.5); g.lineTo(f[0] - 3, f[1] - 2.5); g.arc(f[0], f[1] - 2.5, 3, Math.PI, 0); g.lineTo(f[0] + 3, f[1] + 3); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,120,30,0.55)'; g.fill();
    // 风箱
    g.fillStyle = '#5a3a20'; g.beginPath(); g.moveTo(b.b0[0] + 1, b.b0[1] - 4); g.lineTo(b.b0[0] + 9, b.b0[1] - 8); g.lineTo(b.b0[0] + 9, b.b0[1] - 4); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.5; g.stroke();
  },
  stall(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.38)'; g.beginPath(); g.ellipse(4, 1, 30, 9, 0, 0, 6.283); g.fill();
    const P = (x, y, z) => [x - y, (x + y) / 2 - z];
    // 柱子
    for (const [x, y] of [[-14, -6], [14, -6], [-14, 6], [14, 6]]) { const a = P(x, y, 0), b = P(x, y, 30); g.strokeStyle = '#3a2614'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    // 柜台
    const bx = isoBox(g, 26, 10, 9, '#8a6a40', '#6a4a28', '#4a3018');
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.5; for (let k = 0.25; k < 1; k += 0.25) { g.beginPath(); g.moveTo(lerp(bx.dd[0], bx.cc[0], k), lerp(bx.dd[1], bx.cc[1], k)); g.lineTo(lerp(bx.d0[0], bx.c0[0], k), lerp(bx.d0[1], bx.c0[1], k)); g.stroke(); }
    // 货物：药水 / 卷轴 / 布匹
    const cols = ['#d02020', '#2040e0', '#a020c0', '#20a040', '#e0a020'];
    for (let i = 0; i < 7; i++) { const p = P(-11 + i * 3.4, -2 + (i % 2) * 3, 9); const c = cols[i % cols.length]; g.fillStyle = rg(g, p[0] - 0.5, p[1] - 2, 0.2, 2.4, [shade(c, 80), c, shade(c, -60)]); g.beginPath(); g.ellipse(p[0], p[1] - 1.6, 1.4, 1.6, 0, 0, 6.283); g.fill(); g.fillStyle = '#c8b090'; g.fillRect(p[0] - 0.5, p[1] - 4.4, 1, 1.4); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(p[0] - 0.8, p[1] - 2.4, 0.5, 0.6); }
    { const p = P(9, 2, 9); g.fillStyle = '#e8dcc0'; g.fillRect(p[0] - 3, p[1] - 1.4, 5, 1.6); g.fillStyle = '#c03020'; g.fillRect(p[0] - 0.6, p[1] - 1.5, 0.9, 1.8); }
    // 条纹布篷
    const c0 = P(-16, -8, 30), c1 = P(16, -8, 30), c2 = P(16, 8, 27), c3 = P(-16, 8, 27), stripes = 8;
    for (let i = 0; i < stripes; i++) { const k0 = i / stripes, k1 = (i + 1) / stripes; poly(g, [[lerp(c0[0], c1[0], k0), lerp(c0[1], c1[1], k0)], [lerp(c0[0], c1[0], k1), lerp(c0[1], c1[1], k1)], [lerp(c3[0], c2[0], k1), lerp(c3[1], c2[1], k1)], [lerp(c3[0], c2[0], k0), lerp(c3[1], c2[1], k0)]], i % 2 ? '#e8dcc0' : '#a83020'); }
    poly(g, [c0, c1, c2, c3], null, OL, 0.7);
    for (let i = 0; i <= stripes; i++) { const k = i / stripes, p = [lerp(c3[0], c2[0], k), lerp(c3[1], c2[1], k)]; g.fillStyle = i % 2 ? '#e8dcc0' : '#a83020'; g.beginPath(); g.moveTo(p[0] - 2.2, p[1]); g.quadraticCurveTo(p[0], p[1] + 3.6, p[0] + 2.2, p[1] + 1); g.fill(); }
    g.fillStyle = 'rgba(0,0,0,0.18)'; poly(g, [c0, c1, c2, c3]); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.12)'; poly(g, [c0, c1, [lerp(c1[0], c2[0], 0.3), lerp(c1[1], c2[1], 0.3)], [lerp(c0[0], c3[0], 0.3), lerp(c0[1], c3[1], 0.3)]]); g.fill();
  },
  gtable(g) {
    g.fillStyle = 'rgba(0,0,0,0.38)'; g.beginPath(); g.ellipse(2, 0.5, 15, 5.5, 0, 0, 6.283); g.fill();
    g.strokeStyle = '#3a2614'; g.lineWidth = 1.4; for (const x of [-8, 8]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x * 0.8, -9); g.stroke(); }
    // 桌布
    g.fillStyle = lg(g, -13, 0, 13, 0, ['#6a2a7a', '#4a1a5a', '#2a0a34']); g.beginPath(); g.ellipse(0, -10, 13, 5, 0, 0, Math.PI); g.lineTo(-13, -10); g.lineTo(-12, -5); g.quadraticCurveTo(0, 0, 12, -5); g.lineTo(13, -10); g.fill();
    g.fillStyle = '#5a2068'; g.beginPath(); g.ellipse(0, -10, 13, 5, 0, 0, 6.283); g.fill(); g.strokeStyle = '#d0a040'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(0, -10, 12.4, 4.6, 0, 0, Math.PI); g.stroke();
    for (let x = -11; x <= 11; x += 2) { g.fillStyle = '#d0a040'; g.beginPath(); g.arc(x, -5 - (1 - Math.abs(x) / 12) * 2.6, 0.45, 0, 6.283); g.fill(); }
    // 骰子、纸牌、金币
    for (const [x, y] of [[-5, -11], [-3, -9.4]]) { g.fillStyle = '#f0ece0'; g.fillRect(x - 1.1, y - 1.1, 2.2, 2.2); g.fillStyle = '#1a1010'; g.fillRect(x - 0.3, y - 0.3, 0.6, 0.6); }
    for (let i = 0; i < 4; i++) { g.save(); g.translate(3, -10.5); g.rotate(-0.6 + i * 0.3); g.fillStyle = '#f4f0e4'; g.fillRect(-0.9, -3.2, 1.8, 2.8); g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.2; g.strokeRect(-0.9, -3.2, 1.8, 2.8); g.fillStyle = i % 2 ? '#c02020' : '#202020'; g.fillRect(-0.3, -2.2, 0.6, 0.6); g.restore(); }
    for (let i = 0; i < 4; i++) { g.fillStyle = rg(g, 8, -11 - i * 0.7, 0.2, 1.8, ['#fff2a0', '#d8a830', '#6a4a10']); g.beginPath(); g.ellipse(8, -10.6 - i * 0.7, 1.6, 0.7, 0, 0, 6.283); g.fill(); }
    // 蜡烛
    g.fillStyle = '#e8dcc0'; g.fillRect(-9, -15, 1.4, 4.4); g.fillStyle = 'rgba(230,220,190,0.8)'; g.beginPath(); g.ellipse(-8.3, -10.8, 1.6, 0.6, 0, 0, 6.283); g.fill();
  },
  lectern(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0.5, 9, 3.5, 0, 0, 6.283); g.fill();
    g.fillStyle = lg(g, -2, 0, 2, 0, ['#7a5430', '#5a3c22', '#3a2412']); g.fillRect(-1.6, -18, 3.2, 18); g.fillRect(-5, -1.5, 10, 1.8);
    poly(g, [[-8, -18], [8, -22], [9, -19], [-7, -15]], lg(g, 0, -22, 0, -15, ['#8a6034', '#5a3c22']), OL, 0.6);
    // 打开的书
    poly(g, [[-6.4, -18.6], [0, -20.2], [0.4, -17.6], [-5.8, -16.2]], '#f0e8d4', 'rgba(0,0,0,0.4)', 0.3);
    poly(g, [[0, -20.2], [6.6, -21.8], [7, -19.3], [0.4, -17.6]], '#e8dcc4', 'rgba(0,0,0,0.4)', 0.3);
    g.strokeStyle = 'rgba(60,40,20,0.5)'; g.lineWidth = 0.25; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-5.4, -17.4 - i * 0.55 + i * 0.05); g.lineTo(-0.8, -18.5 - i * 0.55); g.moveTo(1, -18.7 - i * 0.55); g.lineTo(6, -19.9 - i * 0.55); g.stroke(); }
    g.fillStyle = '#a02018'; g.fillRect(0, -18, 0.5, 4);
    g.fillStyle = '#e8dcc0'; g.fillRect(6, -24, 1.2, 3.4);
  },
  rack(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(3, 0.5, 18, 5, 0, 0, 6.283); g.fill();
    const P = (x, y, z) => [x - y, (x + y) / 2 - z];
    for (const x of [-10, 10]) { const a = P(x, 0, 0), b = P(x, 0, 24); g.strokeStyle = '#4a3018'; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    for (const z of [8, 20]) { const a = P(-11, 0, z), b = P(11, 0, z); g.strokeStyle = '#5a3c22'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    // 武器：剑、长矛、斧
    const wpn = (x, len, kind) => { const a = P(x, -1, 1), b = P(x, -1, len); g.strokeStyle = '#2a1a0e'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      if (kind === 'sword') { g.strokeStyle = '#c0c4cc'; g.lineWidth = 1.4; const c = P(x, -1, 9); g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(b[0], b[1]); g.stroke(); g.strokeStyle = '#a08040'; g.lineWidth = 1; g.beginPath(); g.moveTo(c[0] - 2.2, c[1]); g.lineTo(c[0] + 2.2, c[1]); g.stroke(); }
      if (kind === 'spear') poly(g, [[b[0] - 1, b[1] + 1], [b[0], b[1] - 4], [b[0] + 1, b[1] + 1]], '#c0c4cc', OL, 0.3);
      if (kind === 'axe') poly(g, [[b[0], b[1] + 1], [b[0] + 4, b[1] - 1], [b[0] + 4.4, b[1] + 4], [b[0], b[1] + 3]], '#a0a4ac', OL, 0.4); };
    wpn(-6, 27, 'spear'); wpn(-1.5, 23, 'sword'); wpn(3, 22, 'axe'); wpn(7.5, 24, 'sword');
    // 靠着的圆盾
    const s = P(12, 6, 7); g.fillStyle = lg(g, s[0] - 6, 0, s[0] + 6, 0, ['#8a6a40', '#5a3a20']); g.beginPath(); g.ellipse(s[0], s[1], 5, 6.2, 0, 0, 6.283); g.fill(); g.strokeStyle = '#8a8c94'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#a0a4ac'; g.beginPath(); g.arc(s[0], s[1], 1.4, 0, 6.283); g.fill();
  },
  well(g) {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(3, 1, 22, 8, 0, 0, 6.283); g.fill();
    // 石砌井圈
    g.fillStyle = lg(g, -14, 0, 14, 0, ['#8a8278', '#6a645a', '#3a3630']); g.beginPath(); g.ellipse(0, -9, 14, 6.5, 0, 0, Math.PI); g.lineTo(-14, -9); g.lineTo(-14, -1); g.ellipse(0, -1, 14, 6.5, 0, Math.PI, 0, true); g.closePath(); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.7; g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.5; for (const z of [-4, -7]) { g.beginPath(); g.ellipse(0, z, 14, 6.5, 0, 0.1, Math.PI - 0.1); g.stroke(); } for (let a = 0.3; a < 3; a += 0.55) { const x = Math.cos(a) * 14, y = Math.sin(a) * 6.5; g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x, y - 6); g.moveTo(x * 0.96 + 2, y - 6); g.lineTo(x * 0.96 + 2, y - 3); g.stroke(); }
    g.fillStyle = '#7a746a'; g.beginPath(); g.ellipse(0, -9, 14, 6.5, 0, 0, 6.283); g.fill(); g.fillStyle = '#0a0c10'; g.beginPath(); g.ellipse(0, -9, 10.5, 4.6, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(120,150,180,0.25)'; g.beginPath(); g.ellipse(-2, -8.4, 5, 1.4, 0, 0, 6.283); g.fill();
    // 木架 + 小顶棚 + 吊桶
    for (const x of [-12, 12]) { g.strokeStyle = '#4a3018'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x, -8); g.lineTo(x, -34); g.stroke(); }
    g.strokeStyle = '#5a3c22'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-13, -31); g.lineTo(13, -31); g.stroke();
    poly(g, [[-17, -32], [0, -42], [17, -32], [15, -30], [0, -39], [-15, -30]], lg(g, 0, -42, 0, -30, ['#8a5a30', '#5a3a20']), OL, 0.6);
    g.strokeStyle = '#8a7a5a'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(2, -31); g.lineTo(2, -18); g.stroke();
    g.fillStyle = lg(g, -1, 0, 5, 0, ['#7a5430', '#4a3018']); g.fillRect(-0.4, -18, 4.8, 4.2); g.strokeStyle = '#3a3a40'; g.lineWidth = 0.5; g.strokeRect(-0.4, -17, 4.8, 0.1);
  },
  hay(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0.5, 13, 4.5, 0, 0, 6.283); g.fill();
    const b = isoBox(g, 14, 8, 7, '#d0b060', '#b09040', '#8a6a28', 0.5);
    g.strokeStyle = 'rgba(90,60,20,0.5)'; g.lineWidth = 0.3; for (let i = 0; i < 26; i++) { const k = (i * 37 % 26) / 26, p = [lerp(b.dd[0], b.c0[0], k), lerp(b.dd[1], b.c0[1], (i * 13 % 10) / 10)]; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[0] + 1.4, p[1] + 0.6); g.stroke(); }
    g.strokeStyle = '#6a4a20'; g.lineWidth = 0.6; for (const k of [0.3, 0.7]) { g.beginPath(); g.moveTo(lerp(b.dd[0], b.cc[0], k), lerp(b.dd[1], b.cc[1], k)); g.lineTo(lerp(b.d0[0], b.c0[0], k), lerp(b.d0[1], b.c0[1], k)); g.stroke(); }
    g.strokeStyle = 'rgba(230,200,120,0.7)'; g.lineWidth = 0.4; for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4; g.beginPath(); g.moveTo(x, -7 + (i % 2)); g.lineTo(x + 1, -9 - (i % 3)); g.stroke(); }
  },
  woodpile(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0.5, 15, 5, 0, 0, 6.283); g.fill();
    const logs = [[-6, -2.4], [-1.2, -2.4], [3.6, -2.4], [8.4, -2.4], [-3.6, -6.4], [1.2, -6.4], [6, -6.4], [-1.2, -10.4], [3.6, -10.4]];
    for (const [x, y] of logs) { g.fillStyle = '#4a3018'; g.beginPath(); g.ellipse(x - 2.6, y + 1.2, 2.5, 2.3, 0, 0, 6.283); g.fill(); g.fillStyle = rg(g, x, y, 0.2, 2.6, ['#d8b880', '#b08a58', '#6a4a28']); g.beginPath(); g.ellipse(x, y, 2.4, 2.2, 0, 0, 6.283); g.fill(); g.strokeStyle = 'rgba(90,60,30,0.6)'; g.lineWidth = 0.25; g.beginPath(); g.ellipse(x, y, 1.3, 1.2, 0, 0, 6.283); g.stroke(); g.beginPath(); g.ellipse(x, y, 0.5, 0.45, 0, 0, 6.283); g.stroke(); g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.35; g.beginPath(); g.ellipse(x, y, 2.4, 2.2, 0, 0, 6.283); g.stroke(); }
    g.strokeStyle = '#3a2410'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(10, -1); g.lineTo(13, -9); g.stroke(); g.fillStyle = '#8a8c94'; poly(g, [[12, -10], [15.4, -10.6], [14.6, -7.4]], '#8a8c94', OL, 0.3);
  },
  sacks(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0.5, 12, 4, 0, 0, 6.283); g.fill();
    for (const [x, y, s] of [[-5, 0, 1], [4, 1, 0.95], [-0.5, -7, 0.9]]) { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = lg(g, -5, 0, 5, 0, ['#c8b088', '#a08a64', '#6a5a40']); g.beginPath(); g.moveTo(-5, 0); g.quadraticCurveTo(-6.5, -6, -2.5, -9); g.lineTo(2.5, -9); g.quadraticCurveTo(6.5, -6, 5, 0); g.quadraticCurveTo(0, 1.6, -5, 0); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.5; g.stroke(); g.fillStyle = '#8a7650'; g.beginPath(); g.ellipse(0, -9.6, 2, 1.2, 0, 0, 6.283); g.fill(); g.strokeStyle = '#5a4020'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-2.2, -8.4); g.lineTo(2.2, -8.4); g.stroke(); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 0.3; g.beginPath(); g.moveTo(-2, -2); g.quadraticCurveTo(0, -1, 2, -3); g.stroke(); g.restore(); }
    g.fillStyle = '#e8d8a0'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(8 + i * 0.8, 2 - (i % 2) * 0.6, 0.5, 0.3, 0, 0, 6.283); g.fill(); }
  },
  lamppost(g) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(1, 0.5, 5, 2, 0, 0, 6.283); g.fill();
    g.strokeStyle = OL; g.lineWidth = 2.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -38); g.lineTo(6, -38); g.stroke();
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -38); g.lineTo(6, -38); g.stroke();
    g.strokeStyle = '#3a3a40'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(6, -38); g.lineTo(6, -35); g.stroke();
    g.fillStyle = '#2a2a30'; poly(g, [[3.6, -35], [8.4, -35], [7.6, -28], [4.4, -28]], 'rgba(255,200,110,0.55)', '#2a2a30', 0.6); poly(g, [[3.2, -35.6], [8.8, -35.6], [6, -37.6]], '#2a2a30');
    g.fillRect(3.8, -28.4, 4.4, 0.8);
  },
  flowers(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(2, 0.5, 13, 4, 0, 0, 6.283); g.fill();
    isoBox(g, 18, 6, 5, '#6a4a28', '#5a3c22', '#3a2614', 0.5);
    const cols = ['#e04040', '#f0d040', '#e080c0', '#f0f0f0', '#a060e0'];
    for (let i = 0; i < 16; i++) { const x = -8 + rng() * 16, y = -5 - rng() * 5 + (x * 0.25); g.strokeStyle = '#3a6a24'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(x, -4.5 + x * 0.25); g.lineTo(x, y); g.stroke(); g.fillStyle = cols[Math.floor(rng() * cols.length)]; g.beginPath(); g.arc(x, y, 0.9 + rng() * 0.5, 0, 6.283); g.fill(); }
    for (let i = 0; i < 8; i++) { g.fillStyle = '#4a7a2a'; g.beginPath(); g.ellipse(-8 + rng() * 16, -5 - rng() * 2, 1.4, 0.7, rng() * 3, 0, 6.283); g.fill(); }
  },
};
Object.assign(PROP_DRAW, TOWN_PROPS);
Object.assign(PROP_META, {
  anvil: [38, 30, 17, 24, 0], forge: [48, 46, 22, 34, 1], stall: [76, 62, 38, 44, 1], gtable: [36, 26, 18, 20, 0], lectern: [24, 30, 12, 26, 0],
  rack: [44, 40, 22, 34, 1], well: [48, 52, 24, 44, 1], hay: [32, 20, 16, 14, 0], woodpile: [36, 20, 17, 15, 0], sacks: [30, 18, 14, 14, 0], lamppost: [16, 44, 4, 42, 1], flowers: [30, 18, 15, 13, 0],
});
Object.assign(FIRE_PROPS, { forge: [12, 230], lamppost: [31, 170], gtable: [15, 110], lectern: [23, 90] });

function townDecorate(m) {
  // 屋顶
  const huts = townHuts(m);
  huts.forEach((h, i) => { const S = townRoof(h, i); R.props.push(...townRoofStrips(S)); });
  // 道具
  const used = G.objs.map(o => [o.x, o.y, o.type === 'npc' ? 18 : 40]).concat(R.props.filter(p => p.type !== 'roof').map(p => [p.x, p.y, 18]));
  const okAt = (x, y, r) => !blocked(x, y, 8) && used.every(([ax, ay, rr]) => Math.hypot(ax - x, ay - y) > Math.max(r, rr));
  const put = (type, x, y, v, r = 24) => { if (!okAt(x, y, r)) return false; addProp(type, x, y, v || 0); used.push([x, y, r]); const t = R.torches[R.torches.length - 1]; if (FIRE_PROPS[type] && t && t.kind === type) { t.size = type === 'forge' ? 0.7 : type === 'lamppost' ? 0.32 : 0.26; if (type === 'lectern') t.offs = [[3, 24]]; if (type === 'gtable') t.offs = [[-8.3, 15]]; } return true; };
  const npc = role => G.objs.find(o => o.type === 'npc' && o.role === role);
  const N = (role, list) => { const o = npc(role); if (!o) return; for (const [t, dx, dy] of list) { if (!put(t, o.x + dx, o.y + dy)) put(t, o.x + dx * 1.3 - 10, o.y + dy * 1.3 - 10); } };
  N('smith', [['anvil', 22, -12], ['forge', -16, -46], ['woodpile', -46, -10]]);
  N('shop', [['stall', -8, -42], ['sacks', 34, -20], ['flowers', -40, 4]]);
  N('gamble', [['gtable', 24, -14], ['lamppost', -28, -30]]);
  N('quest', [['lectern', 22, -12], ['flowers', -30, -26]]);
  N('merc', [['rack', -32, -22], ['hay', 34, -26]]);
  const sm = npc('smith'), av = R.props.find(p => p.type === 'anvil'); if (sm && av) sm._anvil = av;
  // 广场：水井 + 路灯
  const cx = tcx(m.start.tx), cy = tcx(m.start.ty);
  for (const [dx, dy] of [[80, -70], [-70, 80], [120, 60], [-120, -40]]) if (put('well', cx + dx, cy + dy, 0, 60)) break;
  for (const [dx, dy] of [[-150, 10], [150, -20], [20, 150], [-20, -150], [200, 140], [-200, -140]]) put('lamppost', cx + dx, cy + dy, 0, 40);
  // 房前屋后杂物（只放在看得见的南侧、东侧）
  const rng = mulberry32(4711), junk = ['hay', 'woodpile', 'sacks', 'flowers', 'barrel', 'crate', 'barrel'];
  for (const h of huts) {
    for (let i = 0; i < 3; i++) { const t = junk[Math.floor(rng() * junk.length)]; if (rng() < 0.5) put(t, lerp(h.X0 + 12, h.X1 - 12, rng()), h.Y1 + 14, Math.floor(rng() * 5), 26); else put(t, h.X1 + 14, lerp(h.Y0 + 12, h.Y1 - 12, rng()), Math.floor(rng() * 5), 26); }
  }
}
{
  const basePM = prepareMap;
  prepareMap = function () {
    const before = R.mapRef; basePM();
    if (R.mapRef !== before && G.map && G.map.kind === 'town') { try { townDecorate(G.map); } catch (e) { console.error(e); } }
  };
}

// ---------- 4. NPC 细节：服饰补强 + 铁匠打铁 ----------
Object.assign(NPC_LOOK.merc, { tabard: '#5a2a1a', trim: '#c0a060', boot: '#3a2a1a' });
Object.assign(NPC_LOOK.quest, { amulet: '#ffe080', mantle: '#8a7a64' });
Object.assign(NPC_LOOK.shop, { amulet: '#40c0ff', mantle: '#24485e', pouch: '#7a5430' });
Object.assign(NPC_LOOK.smith, { soot: 1, glove: '#4a3424', pouch: '#5a3c22' });
Object.assign(NPC_LOOK.gamble, { amulet: '#c060ff', robeRunes: '#c080ff' });
{
  const baseDT = drawTorso;
  drawTorso = function (c, L, s) {
    baseDT(c, L, s);
    const b = L.bulk || 1;
    if (L.soot) { for (const [p, y, rx] of [[0.3, -40, 1.6], [-0.5, -35, 1.2], [0.1, -31, 1.8], [0.7, -44, 1]]) { if (visA(p) < 0.15) continue; const q = surf(p, y, b, 0.3); c.fillStyle = 'rgba(20,14,10,0.28)'; c.beginPath(); c.ellipse(q[0], q[1], rx, rx * 0.6, 0.4, 0, 6.283); c.fill(); } }
    if (L.pouch) for (const p of [0.75, -0.85]) { if (visA(p) < 0.05) continue; const q = surf(p, -27.4, b, 0.7); c.fillStyle = shade(L.pouch, -10); c.beginPath(); c.moveTo(q[0] - 1.3, q[1] - 0.4); c.lineTo(q[0] + 1.3, q[1] - 0.4); c.quadraticCurveTo(q[0] + 1.5, q[1] + 2.6, q[0], q[1] + 2.8); c.quadraticCurveTo(q[0] - 1.5, q[1] + 2.6, q[0] - 1.3, q[1] - 0.4); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 0.3; c.stroke(); c.fillStyle = shade(L.pouch, 25); c.fillRect(q[0] - 1.3, q[1] - 0.5, 2.6, 0.9); fdot(c, q[0], q[1] + 0.6, 0.3, '#c8a040'); }
  };
  const baseOU = drawObjUp;
  drawObjUp = function (o) {
    if (o.type !== 'npc' || o.role !== 'smith' || !o._anvil || dist(o, G.p) < 110) return baseOU(o);
    // 玩家不在跟前时，铁匠对着铁砧打铁
    const [sx, sy] = iso(o.x, o.y), L = NPC_LOOK.smith, face = Math.atan2(o._anvil.y - o.y, o._anvil.x - o.x);
    const T = 1.5, ph = (R.t % T) / T, atk = ph < 0.28 ? 1 - ph / 0.28 : 0;
    if (o._ph != null && o._ph < 0.28 && ph >= 0.28 && !G.paused) {
      const a = o._anvil; for (let i = 0; i < 12; i++) part({ x: a.x - 2 + (Math.random() - 0.5) * 4, y: a.y - 2, z: 16, vx: (Math.random() - 0.5) * 110, vy: (Math.random() - 0.5) * 110, vz: 40 + Math.random() * 90, grav: 300, t: 0.4 + Math.random() * 0.4, s: 1.6, c: Math.random() < 0.5 ? '#ffd070' : '#ff8a30', glow: '255,160,60' });
    }
    o._ph = ph;
    drawFigure(L, { ...faceDir(face), moving: false, walk: 0, atk, cast: 0, t: R.t + o.x }, sx, sy, R.z, { hover: G.hoverObj === o });
  };
}
