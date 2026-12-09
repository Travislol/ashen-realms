'use strict';
// ================= 暗金 / 套装 专属物品图标 =================
// 每件暗金 / 套装物品按名字生成独立图标：造型与人物身上的外观变体一致，配色取装备主题。
function gearIconWeapon(g, fam, v, T, tier, it) {
  const wm = gearMix('#c8ccd8', T.m, 0.55), wood = ['#6a4a28', '#7a5a34', '#5a3a20', '#4a3a3a', '#3a4a3a', '#5a4020'][tier] || '#5a3a20';
  const gold = gearMix('#e0c060', T.c, 0.3);
  const blade = (x0, x1) => metalG(g, x0, 0, x1, 0, wm);
  const grip = (y0, y1, w) => { g.strokeStyle = '#1a0e06'; g.lineWidth = (w || 3) + 1.4; g.beginPath(); g.moveTo(0, y0); g.lineTo(0, y1); g.stroke(); g.strokeStyle = wood; g.lineWidth = w || 3; g.stroke(); g.strokeStyle = 'rgba(0,0,0,0.45)'; g.lineWidth = 0.8; for (let y = y1 + 2; y < y0 - 1; y += 2.6) { g.beginPath(); g.moveTo(-1.5, y); g.lineTo(1.5, y + 1); g.stroke(); } };
  const pommel = (y, r) => { g.fillStyle = rg(g, -0.8, y - 0.8, 0.4, r, [col(T.c2, 0, 1), T.c, shade(T.c, -90)]); g.beginPath(); g.arc(0, y, r, 0, 6.283); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.8; g.stroke(); };
  const glowLine = (pts, w) => { g.save(); g.shadowColor = T.c; g.shadowBlur = 5; g.strokeStyle = col(T.c2, 0, 0.95); g.lineWidth = w || 1.1; g.beginPath(); g.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]); g.stroke(); g.restore(); };
  const gem = (x, y, r) => { g.save(); g.shadowColor = T.c; g.shadowBlur = 6; g.fillStyle = rg(g, x - r * 0.3, y - r * 0.3, 0.3, r, [T.c2, T.c, shade(T.c, -80)]); g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.8, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.8, y); g.closePath(); g.fill(); g.restore(); g.strokeStyle = OL; g.lineWidth = 0.6; g.stroke(); };
  g.translate(32, 32); g.rotate(-Math.PI / 4);
  switch (v) {
    // ---- 单手剑 ----
    case 'flame': { // 焰形波刃
      grip(24, 10); pommel(25, 2.8);
      const L = [], Rr = []; for (let i = 0; i <= 10; i++) { const y = 8 - i * 3.4, w = 3.8 - i * 0.12, s = Math.sin(i * 1.6) * 1.5; L.push([-w + s, y]); Rr.push([w + s, y]); }
      poly(g, [...L, [0, -31], ...Rr.reverse()], blade(-4, 4), OL, 1);
      glowLine([[0, 6], [0.6, -8], [-0.4, -18], [0.4, -27]]);
      poly(g, [[-9, 8], [-6, 11], [6, 11], [9, 8], [5, 9], [-5, 9]], metalG(g, 0, 8, 0, 11, gold), OL, 0.8); gem(0, 9.6, 2.2); break;
    }
    case 'rune': { // 宽刃符文剑
      grip(24, 10); pommel(25, 2.8);
      poly(g, [[-4.6, 8], [-4.4, -22], [0, -30], [4.4, -22], [4.6, 8]], blade(-5, 5), OL, 1);
      g.save(); g.shadowColor = T.c; g.shadowBlur = 5; g.strokeStyle = T.c2; g.lineWidth = 1;
      for (let i = 0; i < 4; i++) { const y = 3 - i * 6.5; g.beginPath(); if (i % 2) { g.moveTo(-1.6, y); g.lineTo(1.6, y - 2.4); g.moveTo(0, y + 0.6); g.lineTo(0, y - 3); } else { g.moveTo(-1.6, y - 2.6); g.lineTo(0, y); g.lineTo(1.6, y - 2.6); } g.stroke(); }
      g.restore();
      poly(g, [[-10, 7], [-10, 10.5], [10, 10.5], [10, 7]], metalG(g, 0, 7, 0, 11, gold), OL, 0.8); gem(0, 8.8, 2.4); break;
    }
    case 'curve': { // 弯刀
      grip(24, 10); pommel(25, 2.8);
      g.beginPath(); g.moveTo(-3.6, 8); g.quadraticCurveTo(-5.5, -12, 8, -29); g.quadraticCurveTo(3.8, -10, 3.4, 8); g.closePath(); g.fillStyle = blade(-5, 6); g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
      g.save(); g.shadowColor = T.c; g.shadowBlur = 5; g.strokeStyle = col(T.c2, 0, 0.9); g.lineWidth = 1.1; g.beginPath(); g.moveTo(-2.8, 5); g.quadraticCurveTo(-4.4, -12, 7, -27); g.stroke(); g.restore();
      g.beginPath(); g.moveTo(-8, 10); g.quadraticCurveTo(0, 6, 8, 10); g.lineWidth = 2.6; g.strokeStyle = gold; g.stroke(); gem(0, 8.6, 2.2); break;
    }
    // ---- 双手剑 ----
    case 'winged': { // 翼格巨剑
      grip(27, 12, 3.2); pommel(28, 3);
      for (const sd of [-1, 1]) { // 护手双翼
        g.beginPath(); g.moveTo(0, 10); g.quadraticCurveTo(sd * 8, 5, sd * 16, 1); g.lineTo(sd * 14.5, 5); g.lineTo(sd * 15.5, 7); g.lineTo(sd * 12, 8.6); g.lineTo(sd * 12.4, 10.6); g.lineTo(sd * 7, 11.4); g.lineTo(sd * 6, 13); g.closePath();
        g.fillStyle = metalG(g, 0, 2, sd * 16, 12, gold); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.9; g.stroke();
      }
      poly(g, [[-5.2, 9], [-4.8, -26], [0, -33], [4.8, -26], [5.2, 9]], blade(-5.5, 5.5), OL, 1);
      glowLine([[0, 7], [0, -28]], 1.3); gem(0, 10.5, 2.8); break;
    }
    case 'cleaver': { // 斩首大刀
      grip(27, 12, 3.2); pommel(28, 3);
      poly(g, [[-4.2, 9], [-4.6, -25], [1, -31], [9, -27], [8.4, -12], [6, -9], [8, -6], [5, 9]], blade(-5, 9), OL, 1);
      g.fillStyle = 'rgba(0,0,0,0.55)'; g.beginPath(); g.arc(4.2, -18, 1.6, 0, 6.283); g.arc(4.2, -6, 1.6, 0, 6.283); g.fill();
      glowLine([[8.6, -26], [8, -12]], 1.2); glowLine([[7.6, -6], [5.2, 7]], 1.2);
      poly(g, [[-9, 9], [-9, 12.5], [10, 12.5], [10, 9]], metalG(g, 0, 9, 0, 13, gold), OL, 0.8); gem(0.5, 10.8, 2.4); break;
    }
    // ---- 匕首 ----
    case 'kris': { // 波纹短剑
      grip(20, 8, 3); pommel(21, 2.6);
      const L = [], Rr = []; for (let i = 0; i <= 7; i++) { const y = 5 - i * 3, w = 3 - i * 0.16, s = Math.sin(i * 1.9) * 1.4; L.push([-w + s, y]); Rr.push([w + s, y]); }
      poly(g, [...L, [0.6, -21], ...Rr.reverse()], blade(-3.5, 3.5), OL, 1);
      glowLine([[0, 3], [0.6, -8], [0, -17]]);
      poly(g, [[-6, 5], [-7, 8], [7, 8], [6, 5]], metalG(g, 0, 5, 0, 8, gold), OL, 0.7); gem(0, 6.4, 1.8); break;
    }
    case 'fang': { // 兽牙弯匕
      grip(20, 8, 3); pommel(21, 2.6);
      g.beginPath(); g.moveTo(-3.4, 6); g.quadraticCurveTo(-4.2, -8, 5, -21); g.quadraticCurveTo(2.6, -6, 3.2, 6); g.closePath(); g.fillStyle = rg(g, -1, -4, 1, 16, [gearMix('#fff8e8', T.c2, 0.3), gearMix('#d8d0b8', T.m, 0.4), shade(T.m, -40)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.7; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-2.6 + i * 0.3, 2 - i * 5); g.lineTo(2.4, 1 - i * 5); g.stroke(); }
      glowLine([[-2.8, 4], [-3.4, -7], [4, -19]], 1);
      g.strokeStyle = gold; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-6, 7); g.lineTo(6, 7); g.stroke(); break;
    }
    // ---- 斧 ----
    case 'double': { // 双刃战斧
      grip(28, -24, 3.2);
      for (const sd of [-1, 1]) poly(g, [[sd * 1.5, -21], [sd * 12, -28], [sd * 16, -16], [sd * 12, -4], [sd * 1.5, -10]], metalG(g, 0, -28, sd * 16, -4, wm), OL, 1);
      for (const sd of [-1, 1]) glowLine([[sd * 12.4, -27], [sd * 15.6, -16], [sd * 12.4, -5]], 1.2);
      poly(g, [[-2, -24], [0, -32], [2, -24]], metalG(g, -2, 0, 2, 0, wm), OL, 0.8); gem(0, -16, 2.8); break;
    }
    case 'crescent': { // 新月斧
      grip(28, -22, 3.2);
      g.beginPath(); g.arc(1, -15, 16, -1.45, 1.45); g.arc(-6, -15, 13, 1.1, -1.1, true); g.closePath(); g.fillStyle = metalG(g, 0, -30, 17, 0, wm); g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
      g.save(); g.shadowColor = T.c; g.shadowBlur = 5; g.strokeStyle = col(T.c2, 0, 0.95); g.lineWidth = 1.2; g.beginPath(); g.arc(1, -15, 15, -1.3, 1.3); g.stroke(); g.restore();
      poly(g, [[-3, -14], [-9, -18], [-9, -11]], metalG(g, -9, 0, 0, 0, wm), OL, 0.8); gem(0.5, -15, 2.6); break;
    }
    // ---- 锤 ----
    case 'star': { // 晨星
      grip(28, -10, 3);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 + 0.2, l = i % 2 ? 11 : 14; poly(g, [[Math.cos(a - 0.28) * 6, -18 + Math.sin(a - 0.28) * 6], [Math.cos(a) * l, -18 + Math.sin(a) * l], [Math.cos(a + 0.28) * 6, -18 + Math.sin(a + 0.28) * 6]], metalG(g, -10, -28, 10, -8, wm), OL, 0.6); }
      g.fillStyle = rg(g, -2, -20, 1, 8, [shade(wm, 80), wm, shade(wm, -60)]); g.beginPath(); g.arc(0, -18, 7, 0, 6.283); g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
      g.save(); g.shadowColor = T.c; g.shadowBlur = 7; g.fillStyle = T.c; g.beginPath(); g.arc(0, -18, 3, 0, 6.283); g.fill(); g.fillStyle = T.c2; g.beginPath(); g.arc(-0.6, -18.6, 1.3, 0, 6.283); g.fill(); g.restore(); break;
    }
    case 'orb': { // 法球锤（翼片环绕发光核心）
      grip(28, -10, 3);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; g.save(); g.translate(0, -19); g.rotate(a); poly(g, [[-1.6, 4], [-2.4, 12], [2.4, 12], [1.6, 4]], metalG(g, -2, 0, 2, 0, wm), OL, 0.7); g.restore(); }
      g.save(); g.shadowColor = T.c; g.shadowBlur = 10; g.fillStyle = rg(g, -2, -21, 0.5, 7, [T.c2, T.c, shade(T.c, -90)]); g.beginPath(); g.arc(0, -19, 6.4, 0, 6.283); g.fill(); g.restore();
      g.strokeStyle = gold; g.lineWidth = 1.4; g.beginPath(); g.ellipse(0, -19, 8.5, 3, 0.4, 0, 6.283); g.stroke(); break;
    }
    // ---- 弓 ----
    case 'ornate': case 'feather': {
      const lim = v === 'ornate' ? wm : gearMix(wood, T.m, 0.35);
      g.strokeStyle = '#1a0e06'; g.lineWidth = 5; g.beginPath(); g.moveTo(-3, -27); g.quadraticCurveTo(10, -22, 8, -10); g.quadraticCurveTo(7, -3, 5, 0); g.quadraticCurveTo(7, 3, 8, 10); g.quadraticCurveTo(10, 22, -3, 27); g.stroke();
      g.strokeStyle = lim; g.lineWidth = 3.2; g.stroke();
      g.save(); g.shadowColor = T.c; g.shadowBlur = 6; g.strokeStyle = col(T.c2, 0, 0.9); g.lineWidth = 0.9; g.beginPath(); g.moveTo(-1, -25); g.quadraticCurveTo(11, -21, 9, -10); g.moveTo(9, 10); g.quadraticCurveTo(11, 21, -1, 25); g.stroke(); g.restore();
      g.strokeStyle = 'rgba(240,235,220,0.9)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-3, -27); g.lineTo(-3, 27); g.stroke();
      if (v === 'ornate') { for (const sd of [-1, 1]) { g.strokeStyle = gold; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-3, sd * 27); g.quadraticCurveTo(-8, sd * 30, -6, sd * 23); g.stroke(); } }
      else { for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { g.save(); g.translate(-3 - i * 0.6, sd * (24 - i * 3)); g.rotate(sd * (0.4 + i * 0.25) + Math.PI); g.beginPath(); g.ellipse(0, 4, 1.6, 4.6, 0, 0, 6.283); g.fillStyle = i === 1 ? T.c : gearMix(T.c2, T.m, 0.5); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.5; g.stroke(); g.restore(); } }
      g.fillStyle = '#3a2412'; g.fillRect(3.6, -3.4, 5, 6.8); gem(6, 0, 2.8); break;
    }
    // ---- 法杖 ----
    case 'crystal': case 'ring': case 'skullx': {
      if (fam === 'wand') { // 水晶魔杖
        grip(24, -10, 2.6); g.strokeStyle = gold; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-3, -10); g.lineTo(3, -10); g.stroke();
        g.save(); g.shadowColor = T.c; g.shadowBlur = 10; poly(g, [[0, -29], [3.6, -20], [2, -11], [-2, -11], [-3.6, -20]], lg(g, -3, -29, 3, -11, [T.c2, T.c, shade(T.c, -70)]), null); g.restore();
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, -28); g.lineTo(0, -12); g.stroke(); break;
      }
      g.strokeStyle = '#1a0e06'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(0, 31); g.quadraticCurveTo(2, 4, 0, -17); g.stroke(); g.strokeStyle = gearMix(wood, T.m, 0.25); g.lineWidth = 3.1; g.stroke();
      g.strokeStyle = gold; g.lineWidth = 3.8; for (const y of [8, -14]) { g.beginPath(); g.moveTo(-2.2, y); g.lineTo(2.4, y); g.stroke(); }
      if (v === 'crystal') {
        g.strokeStyle = gold; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -16); g.quadraticCurveTo(-8, -20, -4, -30); g.moveTo(0, -16); g.quadraticCurveTo(8, -20, 4, -30); g.stroke();
        g.save(); g.shadowColor = T.c; g.shadowBlur = 12; poly(g, [[0, -34], [4.4, -26], [2.6, -17], [-2.6, -17], [-4.4, -26]], lg(g, -4, -34, 4, -17, [T.c2, T.c, shade(T.c, -70)]), null); g.restore();
        g.strokeStyle = 'rgba(255,255,255,0.65)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, -33); g.lineTo(-1.2, -18); g.stroke();
      } else if (v === 'ring') {
        g.strokeStyle = '#1a0e06'; g.lineWidth = 3.6; g.beginPath(); g.arc(0, -25, 8, 0, 6.283); g.stroke(); g.strokeStyle = gold; g.lineWidth = 2.2; g.stroke();
        g.save(); g.shadowColor = T.c; g.shadowBlur = 10; g.fillStyle = rg(g, -1, -26, 0.4, 5, [T.c2, T.c, col(T.c, 0, 0)]); g.beginPath(); g.arc(0, -25, 5, 0, 6.283); g.fill(); g.restore();
        for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.5; g.fillStyle = T.c2; g.beginPath(); g.arc(Math.cos(a) * 11, -25 + Math.sin(a) * 11, 1, 0, 6.283); g.fill(); }
      } else { // 骷髅杖
        for (const sd of [-1, 1]) { g.strokeStyle = '#e8e0c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(-sd * 8, -32); g.lineTo(sd * 8, -16); g.stroke(); }
        g.fillStyle = rg(g, -2, -27, 1, 9, ['#fffaf0', '#d8d0b8', '#6a6450']); g.beginPath(); g.arc(0, -25, 7, 0, 6.283); g.fill(); g.fillRect(-4, -21, 8, 5); g.strokeStyle = OL; g.lineWidth = 0.8; g.stroke();
        g.save(); g.shadowColor = T.c; g.shadowBlur = 6; g.fillStyle = T.c; g.beginPath(); g.arc(-2.6, -25, 1.8, 0, 6.283); g.arc(2.6, -25, 1.8, 0, 6.283); g.fill(); g.restore();
      }
      break;
    }
    case 'bonewand': {
      g.strokeStyle = '#3a3020'; g.lineWidth = 4.2; g.beginPath(); g.moveTo(0, 24); g.lineTo(0, -13); g.stroke(); g.strokeStyle = '#e8e0c8'; g.lineWidth = 2.8; g.stroke();
      for (const y of [18, 6, -6]) { g.fillStyle = '#f0e8d0'; g.beginPath(); g.ellipse(0, y, 3, 1.8, 0, 0, 6.283); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.5; g.stroke(); }
      g.fillStyle = rg(g, -1.5, -20, 1, 7, ['#fffaf0', '#d8d0b8', '#6a6450']); g.beginPath(); g.arc(0, -18, 5.4, 0, 6.283); g.fill(); g.fillRect(-3, -15, 6, 4); g.strokeStyle = OL; g.lineWidth = 0.7; g.stroke();
      g.save(); g.shadowColor = T.c; g.shadowBlur = 6; g.fillStyle = T.c; g.beginPath(); g.arc(-2, -18.4, 1.4, 0, 6.283); g.arc(2, -18.4, 1.4, 0, 6.283); g.fill(); g.restore(); break;
    }
    default: return false;
  }
  return true;
}
// 防具 / 首饰：在基础图标上叠加主题部件
function gearIconArmor(g, it, T, th) {
  const fam = it.fam, tier = it.tier || 0, m = gearMix(TIER_METAL[tier] || '#a8acb4', T.m, 0.6);
  const glow = (fn, b) => { g.save(); g.shadowColor = T.c; g.shadowBlur = b || 6; fn(); g.restore(); };
  if (fam === 'helm') {
    const H = GEAR_HELM[th] || GEAR_HELM.gold;
    g.save(); g.translate(32, 36);
    if (H.wings) for (const sd of [-1, 1]) { // 横向展翼
      g.beginPath(); g.moveTo(sd * 14, -6); g.quadraticCurveTo(sd * 20, -16, sd * 30, -15); g.lineTo(sd * 27, -11); g.lineTo(sd * 29, -9); g.lineTo(sd * 24, -6.5); g.lineTo(sd * 25.5, -4); g.lineTo(sd * 19, -2.5); g.lineTo(sd * 15, 0); g.closePath();
      g.fillStyle = metalG(g, sd * 14, -16, sd * 30, 0, gearMix(T.m, '#fff4d0', 0.25)); g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
      glow(() => { g.strokeStyle = col(T.c2, 0, 0.9); g.lineWidth = 0.9; g.beginPath(); g.moveTo(sd * 15, -7); g.quadraticCurveTo(sd * 20, -15, sd * 29, -14.4); g.stroke(); }, 4);
    }
    if (H.horns) for (const sd of [-1, 1]) {
      g.beginPath(); g.moveTo(sd * 12, -14); g.quadraticCurveTo(sd * 26, -16, sd * 24, -31); g.quadraticCurveTo(sd * 22, -20, sd * 15, -9); g.closePath();
      g.fillStyle = lg(g, sd * 12, -10, sd * 24, -30, [shade(H.horns, -40), H.horns, shade(H.horns, 70)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.9; g.stroke();
    }
    if (H.helm === 'antler') for (const sd of [-1, 1]) { g.strokeStyle = '#3a2a14'; g.lineWidth = 3.2; g.beginPath(); g.moveTo(sd * 8, -18); g.quadraticCurveTo(sd * 16, -26, sd * 22, -32); g.moveTo(sd * 13, -23); g.lineTo(sd * 12, -32); g.moveTo(sd * 18, -27); g.lineTo(sd * 26, -26); g.stroke(); g.strokeStyle = '#a08050'; g.lineWidth = 1.8; g.stroke(); }
    if (H.helm === 'crown' || H.spikes) { const n = H.spikes ? 5 : 3; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.42, bx = Math.cos(a) * 17, by = -4 + Math.sin(a) * 17, tx = Math.cos(a) * 26, ty = -4 + Math.sin(a) * 26; poly(g, [[bx - Math.sin(a) * 3, by + Math.cos(a) * 3], [tx, ty], [bx + Math.sin(a) * 3, by - Math.cos(a) * 3]], lg(g, bx, by, tx, ty, [H.spikes ? shade(m, -20) : '#c8a040', H.spikes ? T.c : '#fff0b0']), OL, 0.7); } }
    if (H.halo) glow(() => { g.strokeStyle = T.c2; g.lineWidth = 2; g.beginPath(); g.ellipse(0, -28, 12, 3.4, 0, 0, 6.283); g.stroke(); g.strokeStyle = T.c; g.lineWidth = 1; g.stroke(); }, 8);
    glow(() => { g.fillStyle = rg(g, -0.8, -12, 0.3, 4, [T.c2, T.c, shade(T.c, -80)]); g.beginPath(); g.moveTo(0, -16); g.lineTo(3, -11.5); g.lineTo(0, -7); g.lineTo(-3, -11.5); g.closePath(); g.fill(); }, 7);
    g.fillStyle = col(T.c, 0, 0.75); g.fillRect(-12, -4, 9, 3); g.fillRect(3, -4, 9, 3); // 发光眼缝
    g.restore(); return;
  }
  if (fam === 'armor') {
    g.save(); g.translate(32, 32);
    if (['fire', 'blood', 'chaos', 'bone', 'shadow', 'light'].includes(th)) for (const sd of [-1, 1]) for (let i = 0; i < 2; i++) { const x = sd * (16 + i * 5); poly(g, [[x - 2.4, -17 + i * 2], [x + sd * 2, -28 + i * 3], [x + 2.4, -17 + i * 2]], lg(g, x, -17, x, -28, [shade(m, -30), T.c2]), OL, 0.7); }
    glow(() => { g.strokeStyle = T.c; g.lineWidth = 1.1; g.beginPath(); g.moveTo(0, 1); g.lineTo(0, 22); for (let y = 5; y < 22; y += 6) { g.moveTo(-6, y); g.lineTo(0, y + 3); g.lineTo(6, y); } g.stroke(); }, 6);
    glow(() => { g.strokeStyle = col(T.c, 0, 0.8); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-14, 23); g.lineTo(14, 23); g.moveTo(-23, -15); g.lineTo(-21, -1); g.moveTo(23, -15); g.lineTo(21, -1); g.stroke(); }, 5);
    g.restore(); return;
  }
  if (fam === 'shield') {
    g.save(); g.translate(32, 32);
    if (gearHash(it.name) % 2 === 0) for (let i = 0; i < 6; i++) { const P = [[-17, -20], [17, -20], [16, 2], [-16, 2], [9, 17], [-9, 17]][i], a = Math.atan2(P[1] + 2, P[0]); poly(g, [[P[0] - Math.sin(a) * 2.4, P[1] + Math.cos(a) * 2.4], [P[0] + Math.cos(a) * 6, P[1] + Math.sin(a) * 6], [P[0] + Math.sin(a) * 2.4, P[1] - Math.cos(a) * 2.4]], lg(g, P[0], P[1], P[0] + Math.cos(a) * 6, P[1] + Math.sin(a) * 6, [shade(m, -20), T.c2]), OL, 0.6); }
    glow(() => { g.strokeStyle = T.c; g.lineWidth = 1.4; g.beginPath(); g.arc(0, -6, 9, 0, 6.283); g.stroke(); g.beginPath(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.moveTo(Math.cos(a) * 9, -6 + Math.sin(a) * 9); g.lineTo(Math.cos(a) * 13, -6 + Math.sin(a) * 13); } g.stroke(); }, 7);
    glow(() => { g.fillStyle = rg(g, -1, -7, 0.3, 4.5, [T.c2, T.c, shade(T.c, -80)]); g.beginPath(); g.arc(0, -6, 4, 0, 6.283); g.fill(); }, 8);
    g.restore(); return;
  }
  if (fam === 'gloves') {
    g.save(); g.translate(32, 34);
    glow(() => { g.strokeStyle = T.c; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-11, 14.5); g.lineTo(11, 14.5); g.stroke(); for (const x of [-6, -1, 4, 8.6]) { g.fillStyle = T.c2; g.beginPath(); g.arc(x, -6, 1.5, 0, 6.283); g.fill(); } }, 6);
    if (['fire', 'blood', 'chaos', 'bone', 'shadow'].includes(th)) for (const x of [-6, -1, 4]) poly(g, [[x - 1.6, -12], [x + 0.4, -17], [x + 1.6, -11]], lg(g, x, -11, x, -17, [shade(m, -20), T.c2]), OL, 0.5);
    g.restore(); return;
  }
  if (fam === 'boots') {
    g.save(); g.translate(30, 34);
    glow(() => { g.strokeStyle = T.c; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-9, -17); g.lineTo(8, -17); g.moveTo(-10, 14.5); g.lineTo(20, 14.5); g.stroke(); }, 6);
    if (th === 'wind' || th === 'arcane' || th === 'holy') { // 足踝小翼
      g.beginPath(); g.moveTo(-9, -10); g.quadraticCurveTo(-18, -16, -24, -24); g.lineTo(-21, -17); g.lineTo(-24, -15); g.lineTo(-19, -11); g.lineTo(-21, -7); g.lineTo(-10, -4); g.closePath();
      g.fillStyle = metalG(g, -24, -24, -9, -4, gearMix(T.m, '#ffffff', 0.4)); g.fill(); g.strokeStyle = OL; g.lineWidth = 0.8; g.stroke();
    }
    glow(() => { g.fillStyle = T.c2; g.beginPath(); g.arc(0, -10, 2, 0, 6.283); g.fill(); }, 6);
    g.restore(); return;
  }
  if (fam === 'belt') { g.save(); g.translate(32, 32); glow(() => { g.strokeStyle = T.c; g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, -1, 25, 8, 0, 0.15, Math.PI - 0.15); g.stroke(); g.fillStyle = T.c; g.beginPath(); g.arc(0, 3, 2.4, 0, 6.283); g.fill(); }, 7); g.restore(); return; }
  if (fam === 'ring') { g.save(); g.translate(32, 34); glow(() => { g.strokeStyle = col(T.c, 0, 0.7); g.lineWidth = 1; g.beginPath(); g.ellipse(0, 4, 14, 11, 0, 0.3, Math.PI - 0.3); g.stroke(); }, 6); g.restore(); return; }
  if (fam === 'amulet') { g.save(); g.translate(32, 30); glow(() => { g.strokeStyle = T.c2; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 2); g.lineTo(8, 10); g.lineTo(0, 22); g.lineTo(-8, 10); g.closePath(); g.stroke(); }, 6); g.restore(); }
}
// 物品造型（与人物身上一致）：武器按名字挑变体，防具叠加主题部件
function gearIconArt(a, it, T, th) {
  const tier = it.tier || 0, vs = GEAR_WSH[it.fam]; let drawn = false;
  if (vs) { a.save(); drawn = gearIconWeapon(a, it.fam, vs[gearVar(it, vs.length)], T, tier, it); a.restore(); }
  if (!drawn) { drawEquipIcon(a, it.fam, tier, it.rarity, { m: gearMix(TIER_METAL[tier] || '#a8acb4', T.m, 0.6), gem: T.c, noPlume: !!(GEAR_HELM[th] || {}).wings }); gearIconArmor(a, it, T, th); }
}
function gearStar(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.quadraticCurveTo(x, y, x + r, y); g.quadraticCurveTo(x, y, x, y + r); g.quadraticCurveTo(x, y, x - r, y); g.quadraticCurveTo(x, y, x, y - r); g.fill(); }
function gearIconC(it) {
  const th = gearTheme(it) || 'gold', T = GEAR_THEME[th], S = 64, tier = it.tier || 0, h = gearHash(it.name || it.fam);
  const uniq = it.rarity === 'unique', frameC = uniq ? '#e0a040' : '#40e040';
  const c = mkC(S, S), g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  // 背景：主题光晕 + 暗金放射光 / 套装符文环
  g.fillStyle = rg(g, 32, 32, 2, 34, [col(T.c, 0, 0.42), col(T.c, 0, 0.12), col(T.c, 0, 0)]); g.fillRect(0, 0, S, S);
  g.save(); g.translate(32, 32);
  if (uniq) { g.rotate(h % 7 * 0.2); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = lg(g, 0, 0, 0, -32, [col(T.c2, 0, 0.22), col(T.c2, 0, 0)]); g.beginPath(); g.moveTo(-2.2, 0); g.lineTo(0, -32); g.lineTo(2.2, 0); g.fill(); } }
  else { g.strokeStyle = col(frameC, 0, 0.28); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 26, 0, 6.283); g.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + 0.26; g.save(); g.translate(Math.cos(a) * 26, Math.sin(a) * 26); g.rotate(a); g.fillStyle = col(T.c, 40, 0.55); g.fillRect(-1.6, -1.6, 3.2, 3.2); g.restore(); } }
  g.restore();
  // 物品本体：先画在独立画布，再带主题色外发光贴上
  const A = mkC(S, S), a = A.getContext('2d'); a.lineCap = 'round'; a.lineJoin = 'round';
  gearIconArt(a, it, T, th);
  g.save(); g.shadowColor = T.c; g.shadowBlur = 7; g.drawImage(A, 0, 0); g.shadowBlur = 3; g.shadowColor = col(T.c2, 0, 0.8); g.drawImage(A, 0, 0); g.restore();
  // 闪光点
  for (let i = 0; i < 3; i++) { const k = gearHash(it.name + i); gearStar(g, 10 + k % 44, 10 + (k >> 6) % 44, 2.4 + (k >> 3) % 3, col(T.c2, 0, 0.9)); }
  // 边角饰框：暗金为金橙色花角，套装为绿色角括 + 主题色菱形徽记
  g.save(); g.strokeStyle = frameC; g.lineWidth = 2; g.shadowColor = frameC; g.shadowBlur = 4;
  for (let i = 0; i < 4; i++) { g.save(); g.translate(32, 32); g.rotate(i * Math.PI / 2); g.translate(-30, -30); g.beginPath();
    if (uniq) { g.moveTo(0, 12); g.lineTo(0, 0); g.lineTo(12, 0); g.moveTo(3, 7); g.quadraticCurveTo(3, 3, 7, 3); }
    else { g.moveTo(0, 9); g.lineTo(0, 0); g.lineTo(9, 0); }
    g.stroke(); g.restore(); }
  g.restore();
  g.save(); g.translate(7, 7); g.shadowColor = T.c; g.shadowBlur = 5;
  if (uniq) gearStar(g, 0, 0, 5, '#ffd070');
  else { g.fillStyle = T.c; g.beginPath(); g.moveTo(0, -4.4); g.lineTo(4.4, 0); g.lineTo(0, 4.4); g.lineTo(-4.4, 0); g.closePath(); g.fill(); g.strokeStyle = '#40e040'; g.lineWidth = 1; g.stroke(); }
  g.restore();
  return c;
}
// ---------- 符文之语：底材 + 刻入符文 + 符文法阵 ----------
function gearRwRunes(it) {
  const r = (it.gems || []).map(g => g && g.gem).filter(k => RUNES[k]);
  if (r.length) return r;
  const W = RUNEWORDS.find(w => w.n === (it.rw || it.name)); return W ? W.r.slice() : [];
}
function gearRwIconC(it) {
  const th = gearTheme(it) || 'gold', T = GEAR_THEME[th], S = 64, tier = it.tier || 0, runes = gearRwRunes(it), amber = '#e8b84a';
  const c = mkC(S, S), g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  // 背景：琥珀底光 + 主题色内晕
  g.fillStyle = rg(g, 32, 32, 2, 34, [col(T.c, 0, 0.36), col(amber, 0, 0.16), col(amber, 0, 0)]); g.fillRect(0, 0, S, S);
  // 符文法阵：双圈 + 刻度 + 每颗符文的字形
  g.save(); g.translate(32, 32);
  g.strokeStyle = col(amber, 0, 0.45); g.lineWidth = 1; g.beginPath(); g.arc(0, 0, 27, 0, 6.283); g.stroke();
  g.strokeStyle = col(amber, 0, 0.25); g.beginPath(); g.arc(0, 0, 21, 0, 6.283); g.stroke();
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; g.beginPath(); g.moveTo(Math.cos(a) * 21, Math.sin(a) * 21); g.lineTo(Math.cos(a) * (i % 2 ? 23 : 25), Math.sin(a) * (i % 2 ? 23 : 25)); g.stroke(); }
  g.font = 'bold 11px ' + SERIF; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = runes.length || 1, a0 = Math.PI / 4; // 沿右下圆弧排开，避开武器斜线
  runes.forEach((k, i) => {
    const E = RUNES[k], a = a0 + (i - (n - 1) / 2) * 0.62, x = Math.cos(a) * 24, y = Math.sin(a) * 24;
    g.fillStyle = 'rgba(10,8,6,0.85)'; g.beginPath(); g.arc(x, y, 6.4, 0, 6.283); g.fill(); g.strokeStyle = col(amber, 0, 0.8); g.lineWidth = 0.9; g.stroke();
    g.save(); g.shadowColor = E.c; g.shadowBlur = 5; g.fillStyle = E.c; g.fillText(E.n, x, y + 0.5); g.restore();
  });
  g.restore();
  // 物品本体：按名字的专属造型，再把符文刻在物品表面发光
  const A = mkC(S, S), a = A.getContext('2d'); a.lineCap = 'round'; a.lineJoin = 'round';
  gearIconArt(a, it, T, th);
  a.save(); a.globalCompositeOperation = 'source-atop'; a.translate(32, 32);
  const diag = !!GEAR_WSH[it.fam]; if (diag) a.rotate(-Math.PI / 4);
  a.font = 'bold 9px ' + SERIF; a.textAlign = 'center'; a.textBaseline = 'middle'; a.shadowColor = T.c; a.shadowBlur = 4;
  const seq = runes.length ? runes : ['r_hui'], step = diag ? 8 : 9;
  seq.forEach((k, i) => { const off = (i - (seq.length - 1) / 2) * step; a.fillStyle = col(RUNES[k].c, 60, 0.95); a.fillText(RUNES[k].n, 0, diag ? off - 8 : it.fam === 'helm' ? off - 10 : off + 4); });
  a.restore();
  g.save(); g.shadowColor = T.c; g.shadowBlur = 6; g.drawImage(A, 0, 0); g.shadowColor = col(amber, 0, 0.9); g.shadowBlur = 2; g.drawImage(A, 0, 0); g.restore();
  // 八角形琥珀边框 + 左上角符文石徽记
  g.save(); g.strokeStyle = amber; g.lineWidth = 1.6; g.shadowColor = amber; g.shadowBlur = 4; const e = 1.5, q = 10;
  g.beginPath(); g.moveTo(e + q, e); g.lineTo(S - e - q, e); g.lineTo(S - e, e + q); g.lineTo(S - e, S - e - q); g.lineTo(S - e - q, S - e); g.lineTo(e + q, S - e); g.lineTo(e, S - e - q); g.lineTo(e, e + q); g.closePath(); g.stroke();
  g.restore();
  g.save(); g.translate(8, 8); poly(g, [[-5, -3], [0, -6], [5, -3], [5, 3], [0, 6], [-5, 3]], lg(g, -5, -6, 5, 6, ['#6a5a48', '#3a3028']), amber, 1);
  g.font = 'bold 7px ' + SERIF; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = T.c; g.shadowBlur = 4; g.fillStyle = T.c2; g.fillText(runes.length ? RUNES[runes[0]].n : '符', 0, 0.5); g.restore();
  return c;
}
{
  const baseKey = iconKey, baseIcon = itemIconC;
  const special = it => it && it.kind !== 'gem' && (it.rarity === 'unique' || it.rarity === 'set' || it.rarity === 'runeword');
  iconKey = function (it) { return special(it) ? 'G|' + it.rarity + '|' + it.name + '|' + it.fam + '|' + (it.tier || 0) : baseKey(it); };
  itemIconC = function (it) {
    if (!special(it)) return baseIcon(it);
    const k = iconKey(it); if (ICON.has(k)) return ICON.get(k);
    const c = it.rarity === 'runeword' ? gearRwIconC(it) : gearIconC(it); ICON.set(k, c); return c;
  };
}
