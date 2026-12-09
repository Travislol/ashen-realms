'use strict';
// ================= 地牢与首领房细节：墙挂火把 / 墓室道具 / 首领法阵 / 元素火盆 / 王座 / 登场演出 =================

// ---------- 元素色火焰（seed ≥ 1000 时按 seed/1000 取色） ----------
const DUN_FLAME = [null,
  ['rgba(140,40,255,0.75)', 'rgba(200,120,255,0.8)', 'rgba(245,225,255,0.9)', 'rgba(160,60,255,0.35)', '170,90,255'],   // 1 虚空 / 魔法
  ['rgba(60,200,40,0.75)', 'rgba(150,255,90,0.8)', 'rgba(230,255,200,0.9)', 'rgba(80,220,40,0.35)', '120,255,70'],     // 2 剧毒
  ['rgba(255,200,40,0.75)', 'rgba(255,240,120,0.8)', 'rgba(255,255,230,0.9)', 'rgba(255,220,60,0.35)', '255,235,120'], // 3 闪电
  ['rgba(255,60,10,0.8)', 'rgba(255,140,30,0.85)', 'rgba(255,230,160,0.9)', 'rgba(255,60,0,0.4)', '255,110,40'],       // 4 火焰
  ['rgba(60,140,255,0.75)', 'rgba(130,200,255,0.8)', 'rgba(230,245,255,0.9)', 'rgba(60,140,255,0.35)', '120,190,255'], // 5 冰霜
];
const DUN_ELEM_IDX = { magic: 1, poison: 2, light: 3, fire: 4, cold: 5, phys: 4 };
{
  const baseFlame = drawFlame;
  drawFlame = function (sx, sy, size, t, seed) {
    const k = Math.floor(seed / 1000), P = DUN_FLAME[k];
    if (!P) return baseFlame(sx, sy, size, t, seed);
    const z = R.z * size; ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const fl = 1 + Math.sin(t * 13 + seed) * 0.12 + Math.sin(t * 23 + seed * 2) * 0.08;
    ctx.fillStyle = rg(ctx, sx, sy - 6 * z, 0, 26 * z, [P[3], 'rgba(0,0,0,0)']); ctx.beginPath(); ctx.arc(sx, sy - 6 * z, 26 * z, 0, 6.283); ctx.fill();
    for (let i = 0; i < 3; i++) {
      const h = (12 - i * 3) * z * fl, w = (5 - i * 1.2) * z, wob = Math.sin(t * (9 + i * 4) + seed + i) * 1.5 * z;
      ctx.fillStyle = P[i]; ctx.beginPath(); ctx.moveTo(sx - w, sy); ctx.quadraticCurveTo(sx - w * 1.1 + wob, sy - h * 0.6, sx + wob * 1.5, sy - h); ctx.quadraticCurveTo(sx + w * 1.1 + wob, sy - h * 0.6, sx + w, sy); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  };
  const baseCL = collectLights;
  collectLights = function () {
    const L = baseCL();
    // 光源列表中 [1 .. 1+torches] 对应 R.torches
    R.torches.forEach((t, i) => { const P = DUN_FLAME[Math.floor(t.seed / 1000)]; if (P && L[1 + i]) L[1 + i].c = P[4]; });
    const A = R.arena; if (A && !A.bossDead) L.push({ x: A.x, y: A.y, r: A.r * 1.3, i: 0.45 + Math.sin(R.t * 2.4) * 0.08, c: DUN_FLAME[A.ci][4] });
    return L;
  };
}

// ---------- 道具 ----------
const DUN_PROPS = {
  sconce(g) { // 墙挂火把（贴在身后墙面上）
    g.strokeStyle = '#1a1a1e'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -26); g.lineTo(0, -32); g.lineTo(3, -36); g.stroke();
    g.fillStyle = '#2a2a30'; g.fillRect(-2.2, -27, 4.4, 2.4); g.fillStyle = '#3a3a42'; g.fillRect(-1.2, -30, 2.4, 2);
    g.strokeStyle = OL; g.lineWidth = 2.6; g.beginPath(); g.moveTo(2, -34); g.lineTo(4.4, -40); g.stroke(); g.strokeStyle = '#5a3a1e'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#3a2a1a'; g.beginPath(); g.ellipse(4.6, -40.6, 1.8, 1.1, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(4, -46, 4, 6, 0, 0, 6.283); g.fill(); // 墙上烟熏
  },
  coffin(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(2, 1, 18, 6, 0, 0, 6.283); g.fill();
    const P = (x, y, z) => [x - y, (x + y) / 2 - z], sh = [[-12, -3], [-14, 0], [-12, 3.5], [12, 2.5], [14, 0], [12, -2.5]];
    const open = rng() < 0.4, wood = col('#5a3a24', rng() * 20 - 10);
    poly(g, sh.map(([x, y]) => P(x, y, 0)).concat([]), null);
    // 侧面
    for (let i = 0; i < sh.length; i++) { const a = sh[i], b = sh[(i + 1) % sh.length]; if (a[1] + b[1] < -1) continue; poly(g, [P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], 6), P(a[0], a[1], 6)], shade(wood, i % 2 ? -30 : -10), OL, 0.5); }
    if (open) {
      poly(g, sh.map(([x, y]) => P(x, y, 6)), '#140c08', OL, 0.6);
      for (let i = 0; i < 4; i++) { const a = P(-8 + i * 4, (rng() - 0.5) * 2, 6.2), L = 2; g.strokeStyle = '#d8ccb0'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(a[0] - L, a[1]); g.lineTo(a[0] + L, a[1] - 0.4); g.stroke(); }
      const s = P(-10, 0, 6.5); g.fillStyle = '#e0d4b8'; g.beginPath(); g.arc(s[0], s[1] - 0.6, 1.8, 0, 6.283); g.fill(); g.fillStyle = '#100a08'; g.fillRect(s[0] - 1, s[1] - 1, 0.7, 0.7); g.fillRect(s[0] + 0.3, s[1] - 1, 0.7, 0.7);
      // 掀开的棺盖
      g.save(); g.translate(10, 6); g.rotate(0.25); poly(g, sh.map(([x, y]) => { const p = P(x * 0.95, y + 7, 0.6); return [p[0] - 10, p[1] - 6]; }), lg(g, -14, 0, 14, 0, [shade(wood, 20), wood]), OL, 0.6); g.restore();
    } else {
      poly(g, sh.map(([x, y]) => P(x, y, 6.5)), lg(g, -14, -10, 14, 0, [shade(wood, 25), wood, shade(wood, -25)]), OL, 0.6);
      const c0 = P(-7, 0, 6.6), c1 = P(7, 0, 6.6), m0 = P(-3, -2.2, 6.6), m1 = P(-3, 2.2, 6.6);
      g.strokeStyle = '#a08850'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(c0[0], c0[1]); g.lineTo(c1[0], c1[1]); g.moveTo(m0[0], m0[1]); g.lineTo(m1[0], m1[1]); g.stroke();
    }
  },
  statue(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(3, 1, 16, 5.5, 0, 0, 6.283); g.fill();
    isoBox(g, 14, 14, 10, '#7a7680', '#5a5660', '#3a3840');
    g.translate(0, -10); const st = '#8a8690';
    // 长袍身躯
    g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(-7, -14, -4.5, -26); g.lineTo(4.5, -26); g.quadraticCurveTo(7, -14, 6, 0); g.closePath(); g.fillStyle = lg(g, -6, 0, 6, 0, [shade(st, 30), st, shade(st, -45)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.6; g.stroke();
    g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.5; for (const x of [-3, 0, 3]) { g.beginPath(); g.moveTo(x * 0.8, -24); g.quadraticCurveTo(x, -12, x * 1.4, -1); g.stroke(); }
    // 兜帽头
    g.fillStyle = lg(g, -4, -32, 4, -26, [shade(st, 30), shade(st, -30)]); g.beginPath(); g.ellipse(0, -29.5, 4, 4.6, 0, 0, 6.283); g.fill(); g.stroke(); g.fillStyle = '#1a1820'; g.beginPath(); g.ellipse(0.8, -29, 2.4, 2.8, 0, 0, 6.283); g.fill();
    // 双手拄剑
    g.strokeStyle = shade(st, -10); g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 1); g.stroke(); g.strokeStyle = shade(st, 20); g.lineWidth = 0.6; g.stroke(); g.strokeStyle = shade(st, -20); g.lineWidth = 1.4; g.beginPath(); g.moveTo(-3, -18); g.lineTo(3, -18); g.stroke();
    g.fillStyle = shade(st, 10); g.beginPath(); g.ellipse(0, -20, 3, 1.8, 0, 0, 6.283); g.fill();
    // 苔藓与裂纹
    for (let i = 0; i < 6; i++) blot(g, (rng() - 0.5) * 10, -rng() * 20, 1.5 + rng() * 2, '#4a5a30', 0.5);
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(-3, -24); g.lineTo(-1.5, -18); g.lineTo(-3, -12); g.stroke();
  },
  cage(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 1, 14, 5, 0, 0, 6.283); g.fill();
    const P = (x, y, z) => [x - y, (x + y) / 2 - z], R0 = 8, H0 = 34;
    const ring = (z, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.283, p = P(Math.cos(a) * R0, Math.sin(a) * R0, z); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); };
    const bars = (front) => { for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; if ((Math.sin(a) + Math.cos(a) > 0) !== front) continue; const p0 = P(Math.cos(a) * R0, Math.sin(a) * R0, 0), p1 = P(Math.cos(a) * R0, Math.sin(a) * R0, H0); g.strokeStyle = front ? '#4a4a52' : '#2a2a30'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(p0[0], p0[1]); g.lineTo(p1[0], p1[1]); g.stroke(); } };
    ring(0, '#2a2a30', 1.4); bars(false);
    // 笼中骸骨
    const s = P(0, 0, 4); g.fillStyle = '#d8ccb0'; g.beginPath(); g.arc(s[0] - 2, s[1] - 1, 2, 0, 6.283); g.fill(); g.fillStyle = '#100a08'; g.fillRect(s[0] - 3, s[1] - 1.6, 0.8, 0.8); g.fillRect(s[0] - 1.6, s[1] - 1.6, 0.8, 0.8);
    g.strokeStyle = '#c8bca0'; g.lineWidth = 0.7; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(s[0] - 1 + i, s[1] + 1); g.lineTo(s[0] + 2 + i, s[1] + 2.6); g.stroke(); }
    bars(true); ring(H0, '#4a4a52', 1.4); ring(H0 * 0.5, '#3a3a42', 0.8);
    const top = P(0, 0, H0 + 6); g.strokeStyle = '#3a3a42'; g.lineWidth = 0.8; for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283, p = P(Math.cos(a) * R0, Math.sin(a) * R0, H0); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(top[0], top[1]); g.stroke(); }
    for (let z = H0 + 6; z < H0 + 14; z += 2.4) { const p = P(0, 0, z); g.strokeStyle = '#5a5a62'; g.lineWidth = 0.6; g.beginPath(); g.ellipse(p[0], p[1], 0.6, 1.2, 0, 0, 6.283); g.stroke(); }
  },
  bonepile(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.ellipse(2, 0.5, 16, 5, 0, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(60,40,30,0.5)'; g.beginPath(); g.ellipse(0, -1, 13, 4, 0, 0, 6.283); g.fill();
    for (let i = 0; i < 18; i++) { const x = (rng() - 0.5) * 22 * (1 - i / 30), y = -rng() * 7 * (1 - Math.abs(x) / 14) - 1, a = rng() * 3.14, L = 2.4 + rng() * 2.2; g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L * 0.5 + 0.4); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.5 + 0.4); g.stroke(); g.strokeStyle = col('#d8ccb0', rng() * 30 - 15); g.lineWidth = 1; g.beginPath(); g.moveTo(x - Math.cos(a) * L, y - Math.sin(a) * L * 0.5); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L * 0.5); g.stroke(); }
    for (let i = 0; i < 4; i++) { const x = (rng() - 0.5) * 14, y = -2 - rng() * 6; g.fillStyle = rg(g, x - 0.6, y - 1, 0.2, 2.6, ['#f0e8d0', '#c8bea0', '#6a604a']); g.beginPath(); g.arc(x, y, 2.3, 0, 6.283); g.fill(); g.fillStyle = '#140e0a'; g.fillRect(x - 1.3, y - 0.6, 0.9, 0.9); g.fillRect(x + 0.3, y - 0.6, 0.9, 0.9); }
  },
  altar(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(2, 1, 20, 6.5, 0, 0, 6.283); g.fill();
    const b = isoBox(g, 22, 12, 10, '#6a6470', '#4e4a56', '#34323a');
    g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(lerp(b.dd[0], b.d0[0], 0.3), lerp(b.dd[1], b.d0[1], 0.3)); g.lineTo(lerp(b.cc[0], b.c0[0], 0.3), lerp(b.cc[1], b.c0[1], 0.3)); g.stroke();
    // 血迹从台面流下
    const t = [(b.a[0] + b.cc[0]) / 2, (b.a[1] + b.cc[1]) / 2]; blot(g, t[0], t[1], 6, '#5a0606', 0.8);
    g.fillStyle = 'rgba(90,6,6,0.8)'; for (let i = 0; i < 3; i++) { const x = lerp(b.dd[0], b.cc[0], 0.3 + i * 0.2), y = lerp(b.dd[1], b.cc[1], 0.3 + i * 0.2); g.fillRect(x, y, 0.8, 2 + rng() * 5); }
    // 烛台
    for (const [x, y] of [[-8, -12.5], [8, -15], [-3, -15.5]]) { g.fillStyle = '#e8dcc0'; g.fillRect(x - 0.6, y - 3, 1.2, 3); g.fillStyle = 'rgba(230,220,190,0.8)'; g.beginPath(); g.ellipse(x, y, 1.2, 0.5, 0, 0, 6.283); g.fill(); }
    // 骷髅祭品
    g.fillStyle = rg(g, 2, -14.5, 0.2, 2.6, ['#f0e8d0', '#c8bea0', '#6a604a']); g.beginPath(); g.arc(3, -14, 2.3, 0, 6.283); g.fill(); g.fillStyle = '#140e0a'; g.fillRect(2, -14.6, 0.8, 0.8); g.fillRect(3.4, -14.6, 0.8, 0.8);
  },
  bossbrazier(g) { // 高石柱火盆
    g.fillStyle = 'rgba(0,0,0,0.42)'; g.beginPath(); g.ellipse(3, 1, 14, 5, 0, 0, 6.283); g.fill();
    isoBox(g, 12, 12, 5, '#5a5660', '#44404a', '#2c2a32');
    g.translate(0, -5); isoBox(g, 7, 7, 40, '#6a6670', '#4a4650', '#302e36');
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.5; for (let z = 8; z < 40; z += 8) { g.beginPath(); g.moveTo(-7, 3.5 - z + 3.5); g.lineTo(0, 7 - z); g.lineTo(7, 3.5 - z + 3.5 - 3.5); g.stroke(); }
    g.translate(0, -40);
    g.fillStyle = lg(g, -9, 0, 9, 0, ['#7a7680', '#3a3840', '#1a1a1e']); g.beginPath(); g.ellipse(0, 0, 9, 3.8, 0, 0, Math.PI); g.lineTo(-9, 0); g.lineTo(-6, 4); g.quadraticCurveTo(0, 7, 6, 4); g.lineTo(9, 0); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.6; g.stroke();
    g.fillStyle = '#1a1210'; g.beginPath(); g.ellipse(0, 0, 8, 3.2, 0, 0, 6.283); g.fill();
    for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + 0.4; poly(g, [[Math.cos(a) * 8 - 1, Math.sin(a) * 3.3], [Math.cos(a) * 10, Math.sin(a) * 3.8 - 3.4], [Math.cos(a) * 8 + 1, Math.sin(a) * 3.3]], '#3a3840'); }
  },
  throne(g, rng) {
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(4, 2, 34, 11, 0, 0, 6.283); g.fill();
    // 台阶
    isoBox(g, 40, 30, 4, '#5a5662', '#46424e', '#2e2c34'); g.translate(0, -4); isoBox(g, 32, 24, 4, '#646070', '#4c4856', '#34323c'); g.translate(0, -4);
    const st = '#4a4654';
    // 高椅背（尖拱 + 骷髅）
    g.beginPath(); g.moveTo(-14, -14); g.lineTo(-14, -48); g.lineTo(-8, -58); g.lineTo(-4, -50); g.lineTo(0, -66); g.lineTo(4, -50); g.lineTo(8, -58); g.lineTo(14, -48); g.lineTo(14, -14); g.closePath();
    g.fillStyle = lg(g, -14, -60, 14, -14, [shade(st, 35), st, shade(st, -40)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.8; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(-12, -16); g.lineTo(-12, -47); g.lineTo(-8, -54); g.stroke();
    // 椅背上的布幔
    g.fillStyle = lg(g, -8, 0, 8, 0, ['#5a0a10', '#8a1a20', '#4a0810']); g.beginPath(); g.moveTo(-8, -48); g.lineTo(8, -48); g.lineTo(8, -20); g.lineTo(0, -24); g.lineTo(-8, -20); g.closePath(); g.fill(); g.strokeStyle = '#c8a040'; g.lineWidth = 0.6; g.stroke();
    // 椅座 + 扶手
    poly(g, [[-16, -14], [16, -14], [18, -8], [-18, -8]], lg(g, 0, -14, 0, -8, [shade(st, 30), shade(st, -20)]), OL, 0.7);
    poly(g, [[-18, -8], [18, -8], [18, 0], [-18, 0]], shade(st, -25), OL, 0.7);
    for (const sd of [-1, 1]) { poly(g, [[sd * 14, -22], [sd * 20, -20], [sd * 20, -6], [sd * 14, -8]], shade(st, sd > 0 ? -35 : 5), OL, 0.6); g.fillStyle = rg(g, sd * 17 - 0.6, -24, 0.2, 3, ['#f0e8d0', '#c8bea0', '#6a604a']); g.beginPath(); g.arc(sd * 17, -23, 2.6, 0, 6.283); g.fill(); g.fillStyle = '#140e0a'; g.fillRect(sd * 17 - 1.5, -23.6, 1, 1); g.fillRect(sd * 17 + 0.5, -23.6, 1, 1); }
    // 顶端骷髅
    g.fillStyle = rg(g, -0.6, -61, 0.2, 3.4, ['#f0e8d0', '#c8bea0', '#6a604a']); g.beginPath(); g.arc(0, -60, 3, 0, 6.283); g.fill(); g.fillRect(-1.6, -58, 3.2, 1.6); g.fillStyle = '#140e0a'; g.fillRect(-1.8, -60.6, 1.2, 1.2); g.fillRect(0.6, -60.6, 1.2, 1.2);
    // 散落骨头
    for (let i = 0; i < 6; i++) { const x = (rng() - 0.5) * 50, y = 4 + rng() * 6; g.strokeStyle = '#d8ccb0'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 2, y); g.lineTo(x + 2, y + (rng() - 0.5) * 2); g.stroke(); }
  },
};
Object.assign(PROP_DRAW, DUN_PROPS);
Object.assign(PROP_META, {
  sconce: [18, 54, 6, 50, 0], coffin: [44, 30, 22, 20, 0], statue: [36, 70, 18, 64, 1], cage: [32, 58, 16, 52, 1], bonepile: [36, 18, 18, 13, 0],
  altar: [48, 34, 24, 24, 0], bossbrazier: [34, 70, 17, 64, 1], throne: [86, 96, 43, 82, 1],
});
Object.assign(FIRE_PROPS, { sconce: [43, 190], bossbrazier: [50, 240], altar: [15, 100] });
// 墓室里随机出现的新道具
PROP_SET.slab.push(['coffin', 1.2], ['statue', 0.5], ['cage', 0.6], ['bonepile', 1.2], ['altar', 0.35]);
PROP_SET.hell.push(['bonepile', 1.2], ['cage', 0.5]);
PROP_SET.dirt.push(['bonepile', 0.4]);

// ---------- 首领房布置 ----------
function dunArenaRune(r, color) {
  // 外圈：双环 + 符文字 + 刻度；内圈：六芒星 + 节点
  const S = 2, N = Math.ceil(r * 2 * S) + 8, c1 = mkC(N, N), c2 = mkC(N, N), o = N / 2;
  const g1 = c1.getContext('2d'), g2 = c2.getContext('2d');
  for (const g of [g1, g2]) { g.setTransform(S, 0, 0, S, o, o); g.lineCap = 'round'; g.strokeStyle = color; g.fillStyle = color; g.shadowColor = color; g.shadowBlur = 6; }
  g1.lineWidth = 2.2; g1.beginPath(); g1.arc(0, 0, r, 0, 6.283); g1.stroke(); g1.lineWidth = 1.2; g1.beginPath(); g1.arc(0, 0, r - 14, 0, 6.283); g1.stroke();
  g1.lineWidth = 0.8; for (let i = 0; i < 72; i++) { const a = i / 72 * 6.283, l = i % 3 ? 3 : 6; g1.beginPath(); g1.moveTo(Math.cos(a) * (r - 14), Math.sin(a) * (r - 14)); g1.lineTo(Math.cos(a) * (r - 14 + l), Math.sin(a) * (r - 14 + l)); g1.stroke(); }
  const glyphs = Object.values(RUNES).map(E => E.n); g1.font = 'bold 9px ' + SERIF; g1.textAlign = 'center'; g1.textBaseline = 'middle';
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g1.save(); g1.translate(Math.cos(a) * (r - 7), Math.sin(a) * (r - 7)); g1.rotate(a + Math.PI / 2); g1.fillText(glyphs[i % glyphs.length], 0, 0); g1.restore(); }
  const ri = r * 0.62; g2.lineWidth = 1.6; g2.beginPath(); g2.arc(0, 0, ri, 0, 6.283); g2.stroke();
  g2.lineWidth = 1.2; for (const off of [0, Math.PI / 3]) { g2.beginPath(); for (let i = 0; i <= 3; i++) { const a = off - Math.PI / 2 + i / 3 * 6.283; i ? g2.lineTo(Math.cos(a) * ri, Math.sin(a) * ri) : g2.moveTo(Math.cos(a) * ri, Math.sin(a) * ri); } g2.stroke(); }
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + i / 6 * 6.283; g2.beginPath(); g2.arc(Math.cos(a) * ri, Math.sin(a) * ri, 5, 0, 6.283); g2.stroke(); g2.beginPath(); g2.arc(Math.cos(a) * ri, Math.sin(a) * ri, 1.8, 0, 6.283); g2.fill(); }
  g2.lineWidth = 1; g2.beginPath(); g2.arc(0, 0, ri * 0.32, 0, 6.283); g2.stroke(); g2.beginPath(); g2.arc(0, 0, ri * 0.18, 0, 6.283); g2.fill();
  return { c1, c2, N, S };
}
function dunArena(m, bossKind) {
  const B = G.mobs.find(o => o.elite === 3) || null, M = MONSTERS[bossKind] || {};
  const x = B ? (B.home ? B.home.x : B.x) : tcx(m.exit.tx), y = B ? (B.home ? B.home.y : B.y) : tcx(m.exit.ty);
  const ci = DUN_ELEM_IDX[B ? B.elem : M.elem] || 4, color = 'rgb(' + DUN_FLAME[ci][4] + ')';
  // 估算可用半径：向 16 个方向探测到墙的距离
  let rmin = 1e9; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; let d = 0; while (d < 260 && !solidPx(x + Math.cos(a) * d, y + Math.sin(a) * d)) d += 8; rmin = Math.min(rmin, d); }
  const r = clamp(rmin * 0.9 + 40, 110, 190);
  return { x, y, r, ci, color, boss: B, tex: dunArenaRune(r, color), intro: !B, bossDead: !B };
}
function dunDecorate(m) {
  const style = R.style, A = R.arena;
  const used = G.objs.map(o => [o.x, o.y, 36]).concat(R.props.map(p => [p.x, p.y, 14]));
  const okAt = (x, y, r, nb) => (nb || !blocked(x, y, 10)) && used.every(([ax, ay, rr]) => Math.hypot(ax - x, ay - y) > Math.max(r, rr));
  const put = (type, x, y, v, r = 22, ci) => { if (!okAt(x, y, r, type === 'sconce')) return null; addProp(type, x, y, v || 0); used.push([x, y, r]); const t = R.torches[R.torches.length - 1]; if (FIRE_PROPS[type] && t && t.kind === type) { if (type === 'sconce') t.size = 0.5; if (type === 'bossbrazier') t.size = 1.05; if (type === 'altar') { t.offs = [[-8, 15.5], [8, 18], [-3, 18.5]]; t.size = 0.3; } if (ci) t.seed = ci * 1000 + (t.seed % 100); } return t; };
  // 墙挂火把：只挂在看得见的墙面（墙的南侧 / 东侧是地面）
  if (style === 'slab' || style === 'hell') {
    const rng = mulberry32((G.p.seed ^ (G.zone.act * 131 + G.zone.zi * 977)) >>> 0); let n = 0;
    for (const w of R.walls) {
      if (n > 46 || rng() > 0.09) continue;
      const fS = w.ty + 1 < m.h && m.t[(w.ty + 1) * m.w + w.tx] === 0, fE = w.tx + 1 < m.w && m.t[w.ty * m.w + w.tx + 1] === 0;
      if (fS && !fE) { if (put('sconce', w.tx * TILE + 16, (w.ty + 1) * TILE + 3, 0, 90)) n++; }
      else if (fE && !fS) { if (put('sconce', (w.tx + 1) * TILE + 3, w.ty * TILE + 16, 0, 90)) n++; }
    }
  }
  if (!A) return;
  // 首领房：元素火盆柱环绕法阵
  const n = 6, a0 = Math.random() * 6.283;
  for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; for (const rr of [A.r + 30, A.r + 10, A.r - 10]) if (put('bossbrazier', A.x + Math.cos(a) * rr, A.y + Math.sin(a) * rr, 0, 40, A.ci)) break; }
  // 王座：放在背离入口的一侧
  const st = m.start, dx = A.x - tcx(st.tx), dy = A.y - tcx(st.ty), dl = Math.hypot(dx, dy) || 1;
  for (const k of [1, 0.75, 0.5]) { const tx = A.x + dx / dl * (A.r * 0.55 + 30) * k, ty = A.y + dy / dl * (A.r * 0.55 + 30) * k; if (put('throne', tx, ty, 0, 50)) break; }
  // 骸骨、囚笼、祭坛点缀在法阵外缘
  const rng = mulberry32(31337 + G.zone.act);
  for (const [type, cnt] of [['bonepile', 5], ['cage', 2], ['altar', 1], ['skulls', 3], ['bones', 4]]) for (let i = 0; i < cnt; i++) { for (let k = 0; k < 8; k++) { const a = rng() * 6.283, rr = A.r * (0.85 + rng() * 0.6); const t = put(type, A.x + Math.cos(a) * rr, A.y + Math.sin(a) * rr, Math.floor(rng() * 5), 30, type === 'altar' ? A.ci : 0); if (t !== null) break; } }
}
{
  const basePM = prepareMap;
  prepareMap = function () {
    const before = R.mapRef; basePM();
    if (R.mapRef === before || !G.map || G.map.kind === 'town' || !G.zone || G.zone.zi < 0) return;
    try { const Z = ACTS[G.zone.act].zones[G.zone.zi]; R.arena = Z.boss ? dunArena(G.map, Z.boss) : null; dunDecorate(G.map); } catch (e) { console.error(e); R.arena = null; }
  };
  // 法阵（地面层，动画）
  const baseDG = drawGround;
  drawGround = function () {
    baseDG();
    const A = R.arena; if (!A || G.zone.zi < 0) return;
    const B = A.boss; A.bossDead = !B || B.dead || !G.mobs.includes(B) || B.hp <= 0;
    const enr = !A.bossDead && B.hp < B.maxhp * 0.4, pu = A.bossDead ? 0.18 : (0.55 + Math.sin(R.t * (enr ? 6 : 2.4)) * 0.2);
    groundT(ctx); ctx.save(); ctx.globalCompositeOperation = A.bossDead ? 'source-over' : 'lighter';
    const T = A.tex, half = T.N / T.S / 2;
    ctx.translate(A.x, A.y);
    ctx.globalAlpha = pu * (A.bossDead ? 0.6 : 0.85); ctx.save(); ctx.rotate(R.t * 0.08); ctx.drawImage(T.c1, -half, -half, half * 2, half * 2); ctx.restore();
    ctx.globalAlpha = pu; ctx.save(); ctx.rotate(-R.t * (enr ? 0.5 : 0.18)); ctx.drawImage(T.c2, -half, -half, half * 2, half * 2); ctx.restore();
    if (!A.bossDead) { ctx.globalAlpha = 0.22 + pu * 0.15; ctx.fillStyle = rg(ctx, 0, 0, 0, A.r, [col(A.color, 0, 0.5), col(A.color, 0, 0.12), col(A.color, 0, 0)]); ctx.fillRect(-A.r, -A.r, A.r * 2, A.r * 2); }
    ctx.restore(); screenT(ctx);
    if (!A.bossDead && !G.paused) {
      // 法阵边缘升起元素雾
      if (Math.random() < 0.5) { const a = Math.random() * 6.283; part({ x: A.x + Math.cos(a) * A.r, y: A.y + Math.sin(a) * A.r, z: 2, vz: 10 + Math.random() * 14, t: 2.4, s: 6, c: col(A.color, -40, 0.18), smoke: true, grow: 1.4, add: false, drag: 0.98 }); }
      // 首领登场
      if (!A.intro && Math.hypot(G.p.x - A.x, G.p.y - A.y) < A.r + 260) { A.intro = true; banner(B.n, '— 首 领 —'); R.shake = Math.max(R.shake, 7); G.fx.push({ type: 'ring', x: A.x, y: A.y, r: 10, maxR: A.r, t: 0.7, life: 0.7, c: A.color, w: 5 }); }
    }
  };
  // 首领战暗角：靠近存活首领时，屏幕边缘泛起元素色
  const baseGr = drawGrade;
  drawGrade = function () {
    baseGr();
    const A = R.arena; if (!A || A.bossDead || G.zone.zi < 0) return;
    const d = Math.hypot(G.p.x - A.boss.x, G.p.y - A.boss.y); if (d > 520) return;
    const k = (1 - d / 520) * (0.55 + Math.sin(R.t * 3) * 0.12) * (A.boss.hp < A.boss.maxhp * 0.4 ? 1.35 : 1);
    const key = VW + 'x' + VH + '|' + A.color;
    if (!R.bossVign || R.bossVign.key !== key) { const c = mkC(VW, VH), g = c.getContext('2d'); g.fillStyle = rg(g, VW / 2, VH / 2, Math.min(VW, VH) * 0.38, Math.max(VW, VH) * 0.72, [col(A.color, 0, 0), col(A.color, -60, 0.55)]); g.fillRect(0, 0, VW, VH); R.bossVign = { key, c }; }
    ctx.save(); ctx.globalAlpha = Math.min(0.85, k); ctx.drawImage(R.bossVign.c, 0, 0); ctx.restore();
  };
}
// 地面烘焙：首领房一带的焦痕、血迹与放射裂纹
{
  const baseBE = bakeExtra;
  bakeExtra = function (g, style, each, base, act) {
    baseBE(g, style, each, base, act);
    const A = R.arena; if (!A) return;
    const near = (x, y, k) => Math.hypot(x - A.x, y - A.y) < A.r * k;
    each(60, 900, (x, y, r) => { if (!near(x, y, 1.5)) return; blot(g, x, y, 6 + r() * 12, r() < 0.6 ? '#4a0606' : '#000000', 0.35); });
    each(61, 1400, (x, y, r) => { if (!near(x, y, 1.3)) return; const a = Math.atan2(y - A.y, x - A.x); let px = x, py = y; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(px, py); for (let k = 0; k < 5; k++) { px += Math.cos(a + (r() - 0.5) * 0.8) * 5; py += Math.sin(a + (r() - 0.5) * 0.8) * 5; g.lineTo(px, py); } g.stroke(); });
    each(62, 2600, (x, y, r) => { if (!near(x, y, 1.6) || near(x, y, 0.5)) return; dtBone(g, x, y, r, '#c8bea4'); });
  };
}

// ---- 首领地面毒池/熔池：敌对边缘（脉动描边 + 内部翻滚斑块）
(function () {
  const base = drawGroundFx;
  drawGroundFx = function () {
    base();
    ctx.save();
    for (const g of G.grounds) {
      if (g.kind !== 'bosspool') continue;
      const a = Math.min(1, g.t / 0.5, (g.max - g.t + 0.05) / 0.3), rgb = EC[g.elem] || '255,80,40';
      ctx.globalCompositeOperation = 'lighter';
      shockRing(g.x, g.y, g.r * (0.96 + Math.sin(R.t * 7 + g.x) * 0.03), 3, rgb, 0.55 * a);
      if (!g.blobs) { g.blobs = []; for (let i = 0; i < 6; i++) g.blobs.push([Math.random() * 6.283, Math.random() * 0.75, Math.random() * 6]); }
      for (const [an, dd, ph] of g.blobs) { const s = 0.5 + 0.5 * Math.sin(R.t * 3 + ph); glowAt(g.x + Math.cos(an + R.t * 0.3) * dd * g.r, g.y + Math.sin(an + R.t * 0.3) * dd * g.r, g.r * (0.18 + s * 0.12), rgb, 0.35 * a * s, true); }
    }
    ctx.restore();
  };
})();
