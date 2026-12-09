'use strict';
// ================= 细节增强：人物质感 / 怪物特征 / 眼睛辉光 / 地面细节 / 低空雾气 =================

// ---------- 1. 人物与怪物：左上边缘光 + 材质颗粒（只在烘焙帧时处理一次） ----------
let DT_TMP = null, DT_GRAIN = null, DT_EYES = null;
const DT_EYEQ = []; let DT_CUR = null;
function dtGrainPat(g) {
  if (!DT_GRAIN) {
    const N = 128, c = mkC(N, N), x = c.getContext('2d'), id = x.createImageData(N, N), rng = mulberry32(4242);
    for (let i = 0; i < N * N; i++) { const v = rng() < 0.5 ? 30 : 225; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 18 + rng() * 46; }
    x.putImageData(id, 0, 0); DT_GRAIN = c;
  }
  return g.createPattern(DT_GRAIN, 'repeat');
}
function dtPost(f, sc, L) {
  const W = f.w, H = f.h; if (W < 4 || H < 4) return;
  if (!DT_TMP) DT_TMP = mkC(W, H);
  if (DT_TMP.width < W || DT_TMP.height < H) { DT_TMP.width = Math.max(W, DT_TMP.width); DT_TMP.height = Math.max(H, DT_TMP.height); }
  const t = DT_TMP.getContext('2d'), d = f.c.getContext('2d');
  const o = Math.max(1, Math.round(sc * 0.75));
  // 边缘光：剪影减去向右下错开的剪影 → 左上边缘带
  t.setTransform(1, 0, 0, 1, 0, 0); t.globalAlpha = 1; t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H);
  t.drawImage(f.c, 0, 0, W, H, 0, 0, W, H);
  t.globalCompositeOperation = 'destination-out'; t.drawImage(f.c, 0, 0, W, H, o, o, W, H);
  t.globalCompositeOperation = 'source-in'; t.fillStyle = L.ghost || L.t === 'ghost' ? 'rgba(220,240,255,1)' : 'rgba(255,236,200,1)'; t.fillRect(0, 0, W, H);
  d.save(); d.setTransform(1, 0, 0, 1, 0, 0); d.globalCompositeOperation = 'source-atop'; d.globalAlpha = 0.42; d.drawImage(DT_TMP, 0, 0, W, H, 0, 0, W, H);
  // 背光侧（右下）冷色反光
  t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H); t.drawImage(f.c, 0, 0, W, H, 0, 0, W, H);
  t.globalCompositeOperation = 'destination-out'; t.drawImage(f.c, 0, 0, W, H, -o, -o * 0.5, W, H);
  t.globalCompositeOperation = 'source-in'; t.fillStyle = 'rgba(120,150,210,1)'; t.fillRect(0, 0, W, H);
  d.globalAlpha = 0.16; d.drawImage(DT_TMP, 0, 0, W, H, 0, 0, W, H);
  // 材质颗粒：叠加在剪影内
  t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, W, H); t.drawImage(f.c, 0, 0, W, H, 0, 0, W, H);
  t.globalCompositeOperation = 'source-in'; t.fillStyle = dtGrainPat(t); t.fillRect(0, 0, W, H);
  d.globalCompositeOperation = 'overlay'; d.globalAlpha = 0.42; d.drawImage(DT_TMP, 0, 0, W, H, 0, 0, W, H);
  d.restore(); t.globalCompositeOperation = 'source-over';
}
{
  const baseRF = renderFig;
  renderFig = function (L, st, sc, opts, out) {
    const prev = DT_EYES; DT_EYES = [];
    const r = baseRF(L, st, sc, opts, out);
    r.eyes = DT_EYES.length ? DT_EYES.map(p => [p.x, p.y]) : null; DT_EYES = prev;
    try { dtPost(r, sc, L); } catch (e) {}
    return r;
  };
}
// 记录眼睛在烘焙帧里的像素位置（用于暗处辉光）
function dtEye(c, x, y) { if (DT_EYES) DT_EYES.push(c.getTransform().transformPoint(new DOMPoint(x, y))); }

// ---------- 2. 怪物特征细节 ----------
{
  const baseDH = drawHead;
  drawHead = function (c, L, s) {
    baseDH(c, L, s);
    const skull = L.t === 'skel' || L.skull;
    // 骷髅头骨裂纹
    if (skull && visA(0.7) > 0.05) { const a = headPt(0.75, 0.95, 0.05), b = headPt(0.55, 0.5, 0.05), e = headPt(0.8, 0.25, 0.05); c.strokeStyle = 'rgba(40,30,20,0.7)'; c.lineWidth = 0.32; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(e[0], e[1]); c.moveTo(b[0], b[1]); c.lineTo(b[0] + 0.9, b[1] + 0.2); c.stroke(); }
    // 僵尸：脸上缝线与淤斑
    if (L.zombie && !L.bandage && !skull && VS > -0.4 && L.helm !== 'hood') {
      const p0 = headPt(-0.6, 0.55, 0.05), p1 = headPt(-0.25, 0.1, 0.05);
      if (visA(-0.45) > 0.1) { c.strokeStyle = 'rgba(30,20,10,0.75)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); for (let k = 0.15; k < 1; k += 0.25) { const x = lerp(p0[0], p1[0], k), y = lerp(p0[1], p1[1], k); c.moveTo(x - 0.45, y - 0.25); c.lineTo(x + 0.45, y + 0.25); } c.stroke(); }
      if (visA(0.5) > 0.1) { const q = headPt(0.55, -0.2, 0.05); c.fillStyle = 'rgba(60,20,40,0.35)'; c.beginPath(); c.ellipse(q[0], q[1], 1, 0.7, 0, 0, 6.283); c.fill(); }
    }
    // 眼睛位置
    if (L.eyes && VS > -0.75) for (const sd of [-1, 1]) { const p = sd * 0.42; if (visA(p) < 0.15) continue; const E = L.snout ? headPt(p * 1.3, 0.35, 0) : headPt(p, 0.08, 0.1); dtEye(c, E[0], E[1]); }
  };
  const baseDT = drawTorso;
  drawTorso = function (c, L, s) {
    baseDT(c, L, s);
    const b = L.bulk || 1, sk = L.skin || '#c8c0b0';
    if (L.zombie && !L.bandage) {
      // 撕裂伤口 + 外露肋骨
      for (const [p, y, rx, ry] of [[0.45, -38.5, 1.6, 1.2], [-0.35, -31.5, 1.2, 0.9]]) {
        if (visA(p) < 0.2) continue; const q = surf(p, y, b, 0.2), k = Math.min(1, visA(p) * 1.3);
        c.fillStyle = '#2a0806'; c.beginPath(); c.ellipse(q[0], q[1], rx * k + 0.2, ry, 0.3, 0, 6.283); c.fill();
        c.fillStyle = 'rgba(140,20,16,0.85)'; c.beginPath(); c.ellipse(q[0] - 0.2, q[1] - 0.15, rx * k * 0.7, ry * 0.6, 0.3, 0, 6.283); c.fill();
        c.strokeStyle = '#d8ccb0'; c.lineWidth = 0.32; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(q[0] - rx * k * 0.6, q[1] + i * 0.45); c.quadraticCurveTo(q[0], q[1] + i * 0.45 - 0.35, q[0] + rx * k * 0.6, q[1] + i * 0.45); c.stroke(); }
      }
      if (visA(0) > 0.2) { const q = surf(-0.1, -35, b, 0.25); c.fillStyle = 'rgba(70,10,8,0.5)'; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[0] + 0.5, q[1] + 3.2); c.lineTo(q[0] - 0.3, q[1] + 2.6); c.closePath(); c.fill(); }
    } else if (L.bare && !L.glowBody) {
      // 肌肉线条：胸肌、腹肌
      const dk = col(sk, -70, 0.45), hi = col(sk, 55, 0.28);
      surfLine(c, [[-0.95, -40.8, b], [-0.5, -39.6, b], [-0.08, -40.4, b]], 0.4, dk); surfLine(c, [[0.08, -40.4, b], [0.5, -39.6, b], [0.95, -40.8, b]], 0.4, dk);
      surfLine(c, [[-0.8, -42, b], [-0.4, -41.6, b]], 0.35, hi); surfLine(c, [[0.4, -41.6, b], [0.8, -42, b]], 0.35, hi);
      surfLine(c, [[0, -39.4, b], [0, -36, b], [0, -32.5, b], [0, -29.6, b]], 0.35, dk);
      for (const y of [-36.4, -33.6, -31]) { surfLine(c, [[-0.38, y, b], [-0.12, y + 0.3, b]], 0.3, dk); surfLine(c, [[0.12, y + 0.3, b], [0.38, y, b]], 0.3, dk); }
      if (L.scales) for (const y of [-44, -37, -30]) surfLine(c, [[1.2, y, b], [1.6, y + 1.5, b], [2.0, y + 3, b]], 0.3, col(sk, 60, 0.4));
    } else if (L.glowBody) {
      // 熔岩 / 寒冰身体：发光裂纹
      c.save(); c.globalCompositeOperation = 'lighter';
      surfLine(c, [[-0.6, -44, b], [-0.2, -40, b], [-0.45, -36, b], [0, -32, b], [0.3, -28, b]], 0.55, col(L.glowBody, 40, 0.9));
      surfLine(c, [[0.7, -42, b], [0.3, -38, b], [0.6, -34, b]], 0.45, col(L.glowBody, 40, 0.8));
      c.restore();
    }
    // 服装细节：板甲铆钉与划痕 / 皮甲缝线 / 布衣褶皱
    if (!L.bare && !L.zombie && !L.robe && L.t !== 'ghost') {
      if (L.metal) {
        const mt = L.metal;
        for (const p of [-1.05, 1.05]) for (let y = -44; y <= -30; y += 3.5) { if (visA(p) < 0.1) continue; const q = surf(p, y, b, 0.35); fdot(c, q[0] + 0.15, q[1] + 0.15, 0.42, 'rgba(0,0,0,0.5)'); fdot(c, q[0], q[1], 0.32, shade(mt, 80)); }
        c.strokeStyle = col(mt, 90, 0.35); c.lineWidth = 0.22;
        for (const [p, y] of [[0.35, -41], [-0.5, -35], [0.6, -32]]) { if (visA(p) < 0.2) continue; const q = surf(p, y, b, 0.3); c.beginPath(); c.moveTo(q[0] - 0.8, q[1] - 0.5); c.lineTo(q[0] + 0.9, q[1] + 0.4); c.stroke(); }
      } else if (L.leather) {
        c.save(); c.setLineDash([0.5, 0.45]); surfLine(c, [[0.55, -45, b], [0.6, -38, b], [0.55, -30, b]], 0.25, 'rgba(240,220,180,0.45)'); surfLine(c, [[-0.55, -45, b], [-0.6, -38, b], [-0.55, -30, b]], 0.25, 'rgba(240,220,180,0.45)'); c.restore();
      } else if (L.cloth) {
        const dk = col(L.cloth, -60, 0.4), hi = col(L.cloth, 45, 0.25);
        for (const p of [-0.75, 0.2, 0.85]) { surfLine(c, [[p, -29, b], [p + 0.12, -33, b], [p + 0.05, -37, b]], 0.4, dk); surfLine(c, [[p + 0.12, -29.5, b], [p + 0.24, -33, b]], 0.3, hi); }
      }
    }
    if (L.bandage) {
      // 松脱垂下的绷带
      c.strokeStyle = shade(L.cloth || '#c0b088', -10); c.lineCap = 'round';
      for (const [p, y, len] of [[0.6, -30, 6], [-0.7, -34, 4.5], [1.5, -27, 5]]) { if (visA(p) < -0.1) continue; const q = surf(p, y, b, 0.3), sw = Math.sin(s.t * 3 + p * 4) * 0.8; c.lineWidth = 0.9; c.beginPath(); c.moveTo(q[0], q[1]); c.quadraticCurveTo(q[0] + 0.8 + sw * 0.5, q[1] + len * 0.5, q[0] + sw, q[1] + len); c.stroke(); c.strokeStyle = 'rgba(60,50,30,0.4)'; c.lineWidth = 0.25; c.stroke(); c.strokeStyle = shade(L.cloth || '#c0b088', -10); }
    }
  };
  const baseSK = skelTorso;
  skelTorso = function (c, L, b) {
    baseSK(c, L, b);
    // 骨缝发黑 + 几处缺口
    if (visA(0.3) > 0.1) { const q = PP(-1.2 + 3.8 * Math.cos(0.4) + 1.2, -39 + 0.24, 4.4 * Math.sin(0.4)); c.fillStyle = 'rgba(20,14,10,0.8)'; c.fillRect(q[0] - 0.3, q[1] - 0.5, 0.7, 1); }
    const pv = PP(0, -26, 0); c.strokeStyle = 'rgba(40,30,20,0.6)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(pv[0] - 1.2, pv[1] - 0.6); c.lineTo(pv[0] - 0.2, pv[1] + 0.4); c.stroke();
  };
  const baseBug = drawBug;
  drawBug = function (c, L, s) {
    baseBug(c, L, s);
    const sh = L.shell, spider = L.t === 'spider', scorp = L.t === 'scorpion';
    c.save(); c.lineCap = 'round';
    if (spider) {
      // 腹部刚毛与环纹
      const P = PP(-7.5, -12, 0); c.strokeStyle = col(sh, 50, 0.6); c.lineWidth = 0.4;
      for (let a = -2.8; a <= -0.3; a += 0.22) { const x = P[0] + Math.cos(a) * 8.6, y = P[1] + Math.sin(a) * 7.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * 1.5, y + Math.sin(a) * 1.5); c.stroke(); }
      c.strokeStyle = col(sh, -50, 0.5); c.lineWidth = 0.5; for (const k of [0.45, 0.7]) { c.beginPath(); c.ellipse(P[0], P[1] + 1, 8.6 * k, 7 * k, 0, Math.PI * 1.15, Math.PI * 1.85); c.stroke(); }
      if (DP(8, 0) >= -2) for (const [x, y, rr] of [[8, -12, 1], [8.6, -10.8, -1.2]]) { const E = PP(x, y, rr); dtEye(c, E[0], E[1]); }
    } else {
      // 甲壳虹彩高光 + 斑点
      const P = PP(-1, -8.5, 0), RX = Math.sqrt(((scorp ? 13.5 : 12) * VC) ** 2 + (7.8 * 1.05 * VS) ** 2);
      c.globalCompositeOperation = 'lighter';
      c.strokeStyle = 'rgba(120,255,230,0.22)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(P[0], P[1] - 0.5, RX * 0.8, 5.8, 0, Math.PI * 1.15, Math.PI * 1.55); c.stroke();
      c.strokeStyle = 'rgba(255,140,255,0.16)'; c.lineWidth = 0.9; c.beginPath(); c.ellipse(P[0], P[1] - 0.3, RX * 0.7, 5, 0, Math.PI * 1.5, Math.PI * 1.85); c.stroke();
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = col(sh, -60, 0.5); for (const [dx, dy, r] of [[-0.35, -3, 1.1], [0.2, -4.2, 0.8], [0.45, -2, 0.9]]) { c.beginPath(); c.ellipse(P[0] + RX * dx, P[1] + dy, r * 1.3, r * 0.8, 0, 0, 6.283); c.fill(); }
    }
    c.restore();
  };
  const baseBeast = drawBeast;
  drawBeast = function (c, L, s) {
    baseBeast(c, L, s);
    const k = L.bear ? 1.28 : 1, fur = L.fur, atk = s.atk > 0 ? Math.sin((1 - s.atk) * Math.PI) : 0;
    // 背脊鬃毛
    c.save(); c.lineCap = 'round'; c.strokeStyle = shade(fur, -35); c.lineWidth = 0.7;
    for (let x = -10; x <= 11; x += 1.6) { const y = -16 - 5.6 - (x > 4 ? (x - 4) * 0.25 : 0), P = PP(x * k, y * k, 0), sw = Math.sin(s.t * 3 + x) * 0.3; c.beginPath(); c.moveTo(P[0], P[1] + 1.4); c.lineTo(P[0] - 1.2 * Math.sign(VC || 1) + sw, P[1] - 1.4); c.stroke(); }
    c.strokeStyle = col(fur, 70, 0.4); c.lineWidth = 0.35;
    for (let x = -8; x <= 9; x += 3.2) { const P = PP(x * k, -21 * k, 0); c.beginPath(); c.moveTo(P[0], P[1] + 2); c.lineTo(P[0] - Math.sign(VC || 1) * 1.6, P[1] + 3.6); c.stroke(); }
    c.restore();
    if (L.eyes) { const hx = 17.5 * k + atk * 3.5, hy = -19.5 * k + atk * 2.5 + (L.bear ? 1.5 : 0); for (const sd of [-1, 1]) { if (DP(hx + 2.4 * k, sd * 2.2 * k) - DP(hx, 0) < -1.2) continue; const E = PP(hx + 2.4 * k, hy - 1.3 * k, sd * 2.2 * k); dtEye(c, E[0], E[1]); } }
  };
}

// ---------- 3. 眼睛在黑暗中的辉光（光照之后叠加，被墙挡住时不画） ----------
{
  const baseDF = drawFigure;
  drawFigure = function (L, st, sx, sy, scale, opts = {}) {
    baseDF(L, st, sx, sy, scale, opts);
    const f = FIG_LAST, e = DT_CUR;
    if (!f || !f.eyes || !e || opts.fall != null || opts.lying || (opts.alpha != null && opts.alpha < 0.5)) return;
    const col0 = L.eyes || (L.t === 'spider' ? '#ff5028' : null); if (!col0) return;
    const X = Math.round(sx - f.ax), Y = Math.round(sy - f.ay);
    for (const p of f.eyes) DT_EYEQ.push([X + p[0], Y + p[1], col0, scale]);
  };
  const baseDE = drawEntity;
  drawEntity = function (e, kind) {
    if (kind !== 'm') return baseDE(e, kind);
    const m = G.map, tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE);
    const wallAt = (a, b) => a >= 0 && b >= 0 && a < m.w && b < m.h && m.t[b * m.w + a] !== 0;
    const hid = wallAt(tx + 1, ty + 1) || wallAt(tx + 1, ty) || wallAt(tx, ty + 1);
    DT_CUR = hid ? null : e; baseDE(e, kind); DT_CUR = null;
  };
  const baseDL = drawLighting;
  drawLighting = function (lights) {
    baseDL(lights);
    if (!DT_EYEQ.length) return;
    screenT(ctx); ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const pu = 0.85 + Math.sin(R.t * 3) * 0.15;
    for (const [x, y, c, s] of DT_EYEQ) {
      const r = Math.max(3, 3.2 * s);
      ctx.fillStyle = rg(ctx, x, y, 0, r, [col(c, 60, 0.55 * pu), col(c, 0, 0.18 * pu), col(c, 0, 0)]); ctx.fillRect(x - r, y - r, r * 2, r * 2);
      ctx.fillStyle = col(c, 100, 0.8); ctx.fillRect(x - 0.6, y - 0.6, 1.2, 1.2);
    }
    ctx.restore(); DT_EYEQ.length = 0;
  };
  const baseDW = drawWorld;
  drawWorld = function () { DT_EYEQ.length = 0; return baseDW(); };
}

// ---------- 4. 地面额外细节（烘焙进地面块） ----------
function dtBone(g, x, y, rng, c) {
  const a = rng() * 6.283, L = 2 + rng() * 2.5, dx = Math.cos(a) * L, dy = Math.sin(a) * L;
  g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - dx + 0.4, y - dy + 0.4); g.lineTo(x + dx + 0.4, y + dy + 0.4); g.stroke();
  g.strokeStyle = c; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke();
  g.fillStyle = c; for (const s of [-1, 1]) { g.beginPath(); g.arc(x + dx * s + Math.sin(a) * 0.5, y + dy * s - Math.cos(a) * 0.5, 0.65, 0, 6.283); g.arc(x + dx * s - Math.sin(a) * 0.5, y + dy * s + Math.cos(a) * 0.5, 0.65, 0, 6.283); g.fill(); }
}
function dtSkull(g, x, y, rng, c) {
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x + 0.8, y + 0.8, 2.6, 2.2, 0, 0, 6.283); g.fill();
  g.fillStyle = rg(g, x - 0.6, y - 0.6, 0.2, 3, [shade(c, 30), c, shade(c, -50)]); g.beginPath(); g.ellipse(x, y, 2.4, 2, 0, 0, 6.283); g.fill(); g.fillRect(x - 1.1, y + 1, 2.2, 1.3);
  g.fillStyle = '#0a0806'; g.beginPath(); g.arc(x - 0.85, y + 0.1, 0.55, 0, 6.283); g.arc(x + 0.85, y + 0.1, 0.55, 0, 6.283); g.fill();
}
function dtRubble(g, x, y, rng, c) {
  for (let k = 0; k < 3; k++) {
    const cx = x + (rng() - 0.5) * 6, cy = y + (rng() - 0.5) * 6, r = 0.9 + rng() * 1.8, n = 5, pts = [];
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rng(); pts.push([cx + Math.cos(a) * r * (0.7 + rng() * 0.5), cy + Math.sin(a) * r * (0.7 + rng() * 0.5)]); }
    poly(g, pts.map(p => [p[0] + 0.6, p[1] + 0.6]), 'rgba(0,0,0,0.4)'); poly(g, pts, lg(g, cx - r, cy - r, cx + r, cy + r, [shade(c, 35), c, shade(c, -40)]), 'rgba(0,0,0,0.35)', 0.25);
  }
}
function dtSteps(g, x, y, rng, c) { // 一串脚印
  const a = rng() * 6.283; for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, px = x + Math.cos(a) * i * 4.5 - Math.sin(a) * s * 1.2, py = y + Math.sin(a) * i * 4.5 + Math.cos(a) * s * 1.2; g.fillStyle = c; g.beginPath(); g.ellipse(px, py, 1.4, 0.8, a, 0, 6.283); g.fill(); }
}
function bakeExtra(g, style, each, base, act) {
  if (style === 'town') { each(40, 9000, (x, y, r) => dtSteps(g, x, y, r, 'rgba(30,24,16,0.18)')); return; }
  const boneC = style === 'hell' ? '#6a5a50' : style === 'sand' ? '#e8dcc0' : '#c8bea4';
  each(41, 7000, (x, y, r) => dtBone(g, x, y, r, boneC));
  each(42, 36000, (x, y, r) => { dtSkull(g, x, y, r, boneC); dtBone(g, x + 4, y + 2, r, boneC); });
  each(43, 1400, (x, y, r) => dtRubble(g, x, y, r, shade(base, 18)), true);
  if (style === 'dirt') {
    each(44, 5200, (x, y, r) => { for (let k = 0; k < 3; k++) { const mx = x + (r() - 0.5) * 6, my = y + (r() - 0.5) * 5, s = 0.8 + r() * 1.1; g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(mx + 0.5, my + 0.5, s * 1.3, s * 0.8, 0, 0, 6.283); g.fill(); g.fillStyle = '#d8ccb0'; g.fillRect(mx - 0.25, my - 0.2, 0.5, s); g.fillStyle = rg(g, mx - 0.3, my - 0.4, 0.1, s * 1.3, ['#c8a070', '#8a5a30', '#4a2a14']); g.beginPath(); g.ellipse(mx, my, s * 1.2, s * 0.7, 0, 0, 6.283); g.fill(); } });
    each(45, 3600, (x, y, r) => blot(g, x, y, 6 + r() * 10, r() < 0.5 ? '#8a8a40' : '#3a3a1a', 0.16));
    each(46, 14000, (x, y, r) => dtSteps(g, x, y, r, 'rgba(10,8,4,0.22)'));
  } else if (style === 'slab') {
    each(44, 1800, (x, y, r) => { const tx = Math.floor(x / 32) * 32; g.fillStyle = col(act === 2 ? '#4a7a2a' : '#4a5a30', 0, 0.35 + r() * 0.2); for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(tx + 0.8 + (r() - 0.5) * 1.2, y + (r() - 0.5) * 7, 0.9 + r() * 0.9, 1.4 + r(), 0, 0, 6.283); g.fill(); } });
    each(45, 1300, (x, y, r) => { g.strokeStyle = 'rgba(220,220,230,0.16)'; g.lineWidth = 0.25; const R0 = 5 + r() * 4; for (let i = 0; i < 6; i++) { const a = i / 6 * 1.6 + r() * 0.1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * R0, y + Math.sin(a) * R0); g.stroke(); } for (let k = 1; k <= 3; k++) { g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * 1.6, rr = R0 * k / 3.4; i ? g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) : g.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.stroke(); } }, true);
    each(46, 30000, (x, y) => { g.strokeStyle = 'rgba(150,40,30,0.28)'; g.lineWidth = 0.7; g.beginPath(); g.arc(x, y, 12, 0, 6.283); g.stroke(); g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.stroke(); for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 - 1.57, b2 = a + 6.283 * 2 / 5; if (i === 0) g.beginPath(); g.moveTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); g.lineTo(x + Math.cos(b2) * 9, y + Math.sin(b2) * 9); } g.stroke(); });
    each(47, 6000, (x, y, r) => { for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(230,220,190,0.5)'; g.beginPath(); g.ellipse(x + (r() - 0.5) * 4, y + (r() - 0.5) * 3, 0.5 + r() * 0.8, 0.4 + r() * 0.5, 0, 0, 6.283); g.fill(); } });
  } else if (style === 'sand') {
    each(44, 24000, (x, y, r) => { const a = r() * 3; g.save(); g.translate(x, y); g.rotate(a); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(-7, 0.5); g.lineTo(7, 0.5); g.stroke(); g.strokeStyle = boneC; g.lineWidth = 0.9; g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.stroke(); g.lineWidth = 0.6; for (let i = -5; i <= 5; i += 2) { g.beginPath(); g.moveTo(i, 0); g.quadraticCurveTo(i + 2, -3, i + 1, -5); g.moveTo(i, 0); g.quadraticCurveTo(i + 2, 3, i + 1, 5); g.stroke(); } g.restore(); });
    each(45, 7000, (x, y, r) => { g.strokeStyle = 'rgba(70,46,20,0.35)'; g.lineWidth = 0.4; const R0 = 8 + r() * 8; for (let k = 0; k < 9; k++) { let px = x + (r() - 0.5) * R0 * 2, py = y + (r() - 0.5) * R0; g.beginPath(); g.moveTo(px, py); for (let j = 0; j < 3; j++) { px += (r() - 0.5) * 6; py += (r() - 0.5) * 4; g.lineTo(px, py); } g.stroke(); } });
    each(46, 9000, (x, y, r) => { const a = r() * 6.283; for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1; g.fillStyle = 'rgba(60,40,15,0.3)'; g.fillRect(x + Math.cos(a) * i * 2 - Math.sin(a) * s, y + Math.sin(a) * i * 2 + Math.cos(a) * s, 0.6, 0.6); } });
  } else if (style === 'jungle') {
    each(44, 2600, (x, y, r) => { const n = 5 + Math.floor(r() * 3), a0 = r() * 6.283; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, L = 4 + r() * 3; g.strokeStyle = r() < 0.5 ? '#3a7a28' : '#2a5a1a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * L * 0.6, y + Math.sin(a) * L * 0.6 - 1, x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); g.lineWidth = 0.3; for (let k = 0.3; k < 1; k += 0.18) { const px = x + Math.cos(a) * L * k, py = y + Math.sin(a) * L * k; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + 1) * 1.2, py + Math.sin(a + 1) * 1.2); g.moveTo(px, py); g.lineTo(px + Math.cos(a - 1) * 1.2, py + Math.sin(a - 1) * 1.2); g.stroke(); } } });
    each(45, 8000, (x, y, r) => { blot(g, x, y, 6, '#60ffd0', 0.18); for (let k = 0; k < 3; k++) { const mx = x + (r() - 0.5) * 5, my = y + (r() - 0.5) * 4, s = 0.6 + r() * 0.8; g.fillStyle = rg(g, mx, my, 0, s * 1.4, ['#e0fff0', '#60e0c0', '#2a6a5a']); g.beginPath(); g.ellipse(mx, my, s * 1.3, s * 0.8, 0, 0, 6.283); g.fill(); } });
  } else if (style === 'hell') {
    each(44, 6500, (x, y, r) => { blot(g, x, y, 5, '#ffe040', 0.12); for (let k = 0; k < 4; k++) { const cx = x + (r() - 0.5) * 5, cy = y + (r() - 0.5) * 4, h = 1 + r() * 2; poly(g, [[cx - 0.7, cy], [cx, cy - h], [cx + 0.7, cy]], lg(g, cx, cy - h, cx, cy, ['#fff8a0', '#d8b020', '#6a5010']), 'rgba(0,0,0,0.4)', 0.2); } });
    each(45, 3800, (x, y, r) => blot(g, x, y, 4 + r() * 8, '#b0a8a0', 0.14));
  } else if (style === 'snow') {
    each(44, 8000, (x, y, r) => dtSteps(g, x, y, r, 'rgba(90,120,160,0.28)'));
    each(45, 11000, (x, y, r) => { let px = x, py = y; g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 6; k++) { px += (r() - 0.5) * 7; py += (r() - 0.5) * 5; g.lineTo(px, py); } g.stroke(); g.strokeStyle = 'rgba(60,100,150,0.35)'; g.lineWidth = 0.25; g.stroke(); });
  }
}

// ---------- 5. 贴地雾气（世界坐标锚定，两层视差缓慢漂移） ----------
const DT_FOG = { dirt: ['#8a8070', 0.06], slab: ['#70707e', 0.08], jungle: ['#7aa878', 0.10], hell: ['#b04020', 0.05], sand: ['#d0b080', 0.04], snow: ['#e8f4ff', 0.08], town: ['#a09080', 0.03] };
let DT_FOGC = null;
function dtFogTex() {
  if (DT_FOGC) return DT_FOGC;
  const N = 512, c = mkC(N, N), g = c.getContext('2d'), rng = mulberry32(777);
  for (let i = 0; i < 70; i++) { const x = rng() * N, y = rng() * N, r = 30 + rng() * 90, a = 0.25 + rng() * 0.4; for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { g.save(); g.translate(x + dx, y + dy); g.scale(1.8, 0.7); blot(g, 0, 0, r, '#ffffff', a); g.restore(); } }
  DT_FOGC = c; return c;
}
{
  const baseDG = drawGround;
  drawGround = function () { baseDG(); try { drawFogTint(); } catch (e) {} };
}
// 雾纹理染成场景色后平铺
function drawFogTint() {
  const F = DT_FOG[R.style]; if (!F) return;
  if (!R.fogTint || R.fogTint.k !== R.style) {
    const src = dtFogTex(), c = mkC(src.width, src.height), g = c.getContext('2d');
    g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = F[0]; g.fillRect(0, 0, c.width, c.height);
    R.fogTint = { k: R.style, pat: ctx.createPattern(c, 'repeat') };
  }
  const P = R.fogTint.pat; screenT(ctx); ctx.save();
  for (const [k, sp, sc, a] of [[1, 9, 1.6, 1], [1, -6, 2.5, 0.7]]) {
    P.setTransform(new DOMMatrix().translate(R.ox * k + R.t * sp, R.oy * k + R.t * sp * 0.3).scale(sc * R.z / 2, sc * R.z / 2));
    ctx.globalAlpha = F[1] * a; ctx.fillStyle = P; ctx.fillRect(0, 0, VW, VH);
  }
  ctx.restore();
}
