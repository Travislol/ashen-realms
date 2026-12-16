'use strict';
// ================= 界面美术：图标 / HUD / 纹理 =================
const SERIF = '"Noto Serif SC","Songti SC","SimSun",Georgia,serif';
const FONT = '"Microsoft YaHei","PingFang SC","Noto Sans SC",sans-serif';
// ---------- 物品图标 ----------
const ICON = new Map(), ICON_URL = new Map();
function iconKey(it) { return it.kind === 'gem' ? 'g|' + it.gem + '|' + it.grade : it.fam + '|' + (it.tier || 0) + '|' + it.rarity; }
function itemIconC(it) {
  const key = iconKey(it); if (ICON.has(key)) return ICON.get(key);
  const S = 64, c = mkC(S, S), g = c.getContext('2d'); g.lineCap = 'round'; g.lineJoin = 'round';
  const glowC = { magic: '#5060ff', rare: '#e0c040', set: '#30d030', unique: '#d0a040', runeword: '#e8b84a' }[it.rarity];
  if (glowC) { g.fillStyle = rg(g, 32, 32, 2, 32, [col(glowC, 0, 0.28), col(glowC, 0, 0)]); g.fillRect(0, 0, S, S); }
  if (it.kind === 'gem') drawGemIcon(g, it);
  else drawEquipIcon(g, it.fam, it.tier || 0, it.rarity);
  ICON.set(key, c); return c;
}
function itemIconURL(it) { const k = iconKey(it); if (!ICON_URL.has(k)) ICON_URL.set(k, itemIconC(it).toDataURL()); return ICON_URL.get(k); }
function metalG(g, x0, y0, x1, y1, m) { return lg(g, x0, y0, x1, y1, [shade(m, 90), shade(m, 20), m, shade(m, -60)]); }
function drawRuneIcon(g, it) {
  const E = RUNES[it.gem], tier = RUNE_ORDER.indexOf(it.gem);
  g.translate(32, 32);
  const stone = tier >= 12 ? '#3a3448' : tier >= 6 ? '#4a4038' : '#5a5248';
  const pts = [[-13, -17], [11, -19], [16, -4], [13, 17], [-10, 19], [-16, 3]];
  if (tier >= 8) { g.fillStyle = rg(g, 0, 0, 2, 30, [col(E.c, 0, 0.45), col(E.c, 0, 0)]); g.fillRect(-32, -32, 64, 64); }
  poly(g, pts, rg(g, -5, -8, 2, 26, [shade(stone, 50), stone, shade(stone, -45)]), 'rgba(0,0,0,0.8)', 1.4);
  g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, -15); g.lineTo(10, -17); g.stroke();
  g.font = 'bold 22px ' + SERIF; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = E.c; g.shadowBlur = 8; g.fillStyle = E.c; g.fillText(E.n, 0, 1);
  g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillText(E.n, -0.6, 0.4);
}
function drawGemIcon(g, it) {
  if (it.rune) return drawRuneIcon(g, it);
  const E = GEMS[it.gem], r = 10 + it.grade * 4;
  g.translate(32, 32);
  if (it.gem === 'skull') {
    g.fillStyle = rg(g, -3, -4, 1, r + 2, ['#fffaf0', '#d8d0b8', '#6a6450']); g.beginPath(); g.arc(0, -2, r, 0, 6.283); g.fill(); g.fillRect(-r * 0.55, r * 0.4, r * 1.1, r * 0.6);
    g.fillStyle = '#1a1410'; g.beginPath(); g.arc(-r * 0.38, -2, r * 0.25, 0, 6.283); g.arc(r * 0.38, -2, r * 0.25, 0, 6.283); g.fill(); return;
  }
  const n = it.gem === 'diamond' ? 8 : it.gem === 'emerald' ? 4 : 6; const pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 - Math.PI / 2; pts.push([Math.cos(a) * r, Math.sin(a) * r * (it.gem === 'emerald' ? 1.25 : 1)]); }
  poly(g, pts, rg(g, -r * 0.3, -r * 0.4, 1, r * 1.2, [shade(E.c, 120), E.c, shade(E.c, -80)]), 'rgba(0,0,0,0.7)', 1.2);
  g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.8;
  for (const p of pts) { g.beginPath(); g.moveTo(p[0] * 0.45, p[1] * 0.45); g.lineTo(p[0], p[1]); g.stroke(); }
  poly(g, pts.map(p => [p[0] * 0.45, p[1] * 0.45]), col(E.c, 60, 0.6), 'rgba(255,255,255,0.4)', 0.6);
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(-r * 0.35, -r * 0.45, r * 0.18, r * 0.1, -0.6, 0, 6.283); g.fill();
}
function drawEquipIcon(g, fam, tier, rar, o) {
  o = o || {};
  const m = o.m ? o.m : rar === 'unique' ? '#d8b868' : rar === 'set' ? '#98d098' : TIER_METAL[tier];
  const wood = ['#6a4a28', '#7a5a34', '#5a3a20', '#4a3a3a', '#3a4a3a', '#5a4020'][tier];
  const gemC = o.gem || ['#c03030', '#3060d0', '#30a040', '#a040d0', '#30c0c0', '#ffd040'][tier];
  const S = 64; g.save();
  const diag = () => { g.translate(32, 32); g.rotate(-Math.PI / 4); };
  switch (fam) {
    case 'sword': case 'great': case 'dagger': {
      diag(); const L = fam === 'great' ? 28 : fam === 'dagger' ? 14 : 22, W = fam === 'great' ? 4.5 : fam === 'dagger' ? 3 : 3.4, base = fam === 'dagger' ? -4 : -8;
      g.strokeStyle = '#2a1a0e'; g.lineWidth = 4; g.beginPath(); g.moveTo(-2, 22); g.lineTo(-2, base + 18); g.stroke(); g.strokeStyle = wood; g.lineWidth = 2.6; g.stroke();
      g.fillStyle = metalG(g, -4, 0, 4, 0, '#c8a050'); g.beginPath(); g.arc(-2, 24, 2.6, 0, 6.283); g.fill();
      poly(g, [[-2 - 8, base + 16], [-2 + 8, base + 16], [-2 + 7, base + 19], [-2 - 7, base + 19]], metalG(g, 0, base + 15, 0, base + 20, tier > 3 ? '#e0c060' : '#a08040'), OL, 0.8);
      poly(g, [[-2 - W, base + 15], [-2 - W * 0.8, base + 15 - L], [-2, base + 11 - L], [-2 + W * 0.8, base + 15 - L], [-2 + W, base + 15]], metalG(g, -2 - W, 0, -2 + W, 0, m), OL, 1);
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2, base + 13); g.lineTo(-2, base + 18 - L); g.stroke();
      if (tier >= 3) { g.fillStyle = gemC; g.beginPath(); g.arc(-2, base + 17.5, 1.6, 0, 6.283); g.fill(); }
      break;
    }
    case 'axe': diag(); g.strokeStyle = '#1a0e06'; g.lineWidth = 4.4; g.beginPath(); g.moveTo(0, 26); g.lineTo(0, -24); g.stroke(); g.strokeStyle = wood; g.lineWidth = 3; g.stroke();
      poly(g, [[0, -20], [12, -26], [16, -14], [14, -4], [0, -10]], metalG(g, 0, -26, 16, -4, m), OL, 1); if (tier >= 2) poly(g, [[0, -18], [-7, -21], [-6, -13], [0, -12]], metalG(g, -7, 0, 0, 0, m), OL, 0.8); break;
    case 'mace': diag(); g.strokeStyle = '#1a0e06'; g.lineWidth = 4.2; g.beginPath(); g.moveTo(0, 26); g.lineTo(0, -12); g.stroke(); g.strokeStyle = wood; g.lineWidth = 2.8; g.stroke();
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; poly(g, [[Math.cos(a) * 5, -18 + Math.sin(a) * 5], [Math.cos(a + 0.2) * 11, -18 + Math.sin(a + 0.2) * 11], [Math.cos(a + 0.4) * 5, -18 + Math.sin(a + 0.4) * 5]], shade(m, -20), OL, 0.6); }
      g.fillStyle = rg(g, -2, -20, 1, 8, [shade(m, 90), m, shade(m, -60)]); g.beginPath(); g.arc(0, -18, 7, 0, 6.283); g.fill(); g.strokeStyle = OL; g.stroke(); break;
    case 'wand': diag(); g.strokeStyle = '#2a1a0e'; g.lineWidth = 3.6; g.beginPath(); g.moveTo(0, 22); g.lineTo(0, -16); g.stroke(); g.strokeStyle = '#e0d8c0'; g.lineWidth = 2.2; g.stroke();
      g.fillStyle = rg(g, 0, -20, 0, 10, [col(gemC, 120, 1), col(gemC, 0, 0.7), col(gemC, 0, 0)]); g.beginPath(); g.arc(0, -20, 10, 0, 6.283); g.fill(); g.fillStyle = gemC; g.beginPath(); g.arc(0, -20, 3.5, 0, 6.283); g.fill(); break;
    case 'staff': diag(); g.strokeStyle = '#1a0e06'; g.lineWidth = 4.4; g.beginPath(); g.moveTo(0, 30); g.quadraticCurveTo(2, 0, 0, -22); g.stroke(); g.strokeStyle = wood; g.lineWidth = 3; g.stroke();
      g.strokeStyle = wood; g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(-7, -26, -2, -31); g.moveTo(0, -20); g.quadraticCurveTo(7, -26, 2, -31); g.stroke();
      g.fillStyle = rg(g, 0, -27, 0, 11, [col(gemC, 140, 1), col(gemC, 20, 0.8), col(gemC, 0, 0)]); g.beginPath(); g.arc(0, -27, 11, 0, 6.283); g.fill(); break;
    case 'bow': diag(); g.strokeStyle = '#1a0e06'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(-2, -27); g.quadraticCurveTo(16, -12, 6, 0); g.quadraticCurveTo(16, 12, -2, 27); g.stroke(); g.strokeStyle = tier >= 3 ? shade(m, -30) : wood; g.lineWidth = 3; g.stroke();
      g.strokeStyle = 'rgba(240,235,220,0.9)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-2, -27); g.lineTo(-2, 27); g.stroke(); g.fillStyle = '#3a2412'; g.fillRect(4, -3, 5, 6); break;
    case 'shield': {
      g.translate(32, 32); const sc = ['#6a4a2a', '#5a5a6a', '#6a3a2a', '#3a4a7a', '#2a5a4a', '#8a7020'][tier];
      g.beginPath(); g.moveTo(-17, -20); g.quadraticCurveTo(0, -25, 17, -20); g.lineTo(16, 2); g.quadraticCurveTo(10, 18, 0, 26); g.quadraticCurveTo(-10, 18, -16, 2); g.closePath();
      g.fillStyle = lg(g, -16, -20, 16, 24, [shade(sc, 60), sc, shade(sc, -60)]); g.fill(); g.strokeStyle = metalG(g, -16, 0, 16, 0, m); g.lineWidth = 3; g.stroke(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
      g.strokeStyle = tier >= 3 ? '#e0c060' : shade(m, -20); g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, -18); g.lineTo(0, 20); g.moveTo(-12, -6); g.lineTo(12, -6); g.stroke();
      g.fillStyle = rg(g, -1, -7, 0.5, 5, [shade(m, 90), m, shade(m, -60)]); g.beginPath(); g.arc(0, -6, 4, 0, 6.283); g.fill(); break;
    }
    case 'helm': {
      g.translate(32, 36); g.beginPath(); g.moveTo(-17, 6); g.quadraticCurveTo(-19, -20, 0, -22); g.quadraticCurveTo(19, -20, 17, 6); g.lineTo(13, 12); g.lineTo(5, 12); g.lineTo(4, 0); g.lineTo(-4, 0); g.lineTo(-5, 12); g.lineTo(-13, 12); g.closePath();
      g.fillStyle = rg(g, -6, -12, 2, 26, [shade(m, 100), m, shade(m, -70)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = '#0a0806'; g.fillRect(-12, -4, 9, 3); g.fillRect(3, -4, 9, 3);
      g.strokeStyle = shade(m, 60); g.lineWidth = 1.4; g.beginPath(); g.moveTo(0, -21); g.lineTo(0, -2); g.stroke();
      if (tier >= 2 && !o.noPlume) { g.fillStyle = tier >= 4 ? '#c02020' : '#a08040'; g.beginPath(); g.moveTo(0, -22); g.quadraticCurveTo(14, -32, 18, -18); g.quadraticCurveTo(8, -24, 0, -20); g.fill(); }
      break;
    }
    case 'armor': {
      g.translate(32, 32); const cl = tier >= 3 ? m : ['#6a5034', '#5a5a64', '#7a6448'][tier] || m;
      g.beginPath(); g.moveTo(-12, -22); g.lineTo(-24, -16); g.lineTo(-22, 0); g.lineTo(-15, -2); g.lineTo(-14, 24); g.lineTo(14, 24); g.lineTo(15, -2); g.lineTo(22, 0); g.lineTo(24, -16); g.lineTo(12, -22); g.quadraticCurveTo(0, -14, -12, -22); g.closePath();
      g.fillStyle = lg(g, -24, -22, 24, 24, [shade(cl, 80), cl, shade(cl, -70)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.4)'; g.lineWidth = 1; for (let y = 2; y < 22; y += 5) { g.beginPath(); g.moveTo(-13, y); g.lineTo(13, y); g.stroke(); }
      g.fillStyle = rg(g, -6, -14, 1, 14, [shade(m, 100), m, shade(m, -50)]); g.beginPath(); g.ellipse(0, -8, 11, 8, 0, 0, 6.283); g.fill(); g.strokeStyle = OL; g.stroke();
      if (tier >= 3) { g.fillStyle = gemC; g.beginPath(); g.arc(0, -8, 2.5, 0, 6.283); g.fill(); }
      break;
    }
    case 'gloves': g.translate(32, 34); g.beginPath(); g.moveTo(-10, 20); g.lineTo(-11, 2); g.lineTo(-14, -4); g.lineTo(-12, -8); g.lineTo(-7, -4); g.lineTo(-8, -20); g.lineTo(-4, -22); g.lineTo(-1, -10); g.lineTo(1, -23); g.lineTo(5, -22); g.lineTo(5, -10); g.lineTo(9, -20); g.lineTo(12, -18); g.lineTo(10, 2); g.lineTo(11, 20); g.closePath();
      g.fillStyle = lg(g, -14, -20, 12, 20, [shade(m, 80), m, shade(m, -70)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 1.2; g.stroke(); g.fillStyle = shade(m, -40); g.fillRect(-11, 12, 22, 5); break;
    case 'boots': g.translate(30, 34); g.beginPath(); g.moveTo(-8, -24); g.lineTo(8, -24); g.lineTo(8, 6); g.lineTo(20, 12); g.lineTo(20, 20); g.lineTo(-10, 20); g.lineTo(-10, 4); g.closePath();
      g.fillStyle = lg(g, -10, -24, 20, 20, [shade(m, 70), tier < 2 ? '#6a4a2a' : m, shade(m, -70)]); g.fill(); g.strokeStyle = OL; g.lineWidth = 1.2; g.stroke(); g.fillStyle = shade(m, -50); g.fillRect(-10, 16, 30, 4); g.fillRect(-9, -24, 18, 5); break;
    case 'belt': g.translate(32, 32); g.fillStyle = lg(g, 0, -6, 0, 6, ['#8a6a44', '#5a3a1e', '#2a1a0a']); g.beginPath(); g.ellipse(0, 0, 26, 9, 0, 0, Math.PI); g.lineTo(-26, -4); g.ellipse(0, -4, 26, 9, 0, Math.PI, 0, true); g.closePath(); g.fill(); g.strokeStyle = OL; g.stroke();
      g.fillStyle = metalG(g, -6, 0, 6, 0, m); g.fillRect(-6, -2, 12, 10); g.fillStyle = '#1a0e06'; g.fillRect(-3, 1, 6, 4);
      for (const x of [-18, 16]) { g.fillStyle = '#6a4a28'; g.fillRect(x - 4, 4, 8, 9); g.strokeStyle = OL; g.strokeRect(x - 4, 4, 8, 9); } break;
    case 'ring': g.translate(32, 34); g.strokeStyle = '#3a2a10'; g.lineWidth = 7; g.beginPath(); g.ellipse(0, 4, 14, 11, 0, 0, 6.283); g.stroke(); g.strokeStyle = metalG(g, -14, -8, 14, 14, '#d8b050'); g.lineWidth = 4.6; g.stroke();
      g.fillStyle = rg(g, -2, -9, 0.5, 7, [col(gemC, 140, 1), gemC, shade(gemC, -60)]); g.beginPath(); g.arc(0, -7, 6, 0, 6.283); g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke(); break;
    case 'amulet': g.translate(32, 30); g.strokeStyle = '#d8b050'; g.lineWidth = 1.8; g.setLineDash([2.4, 1.6]); g.beginPath(); g.moveTo(-16, -22); g.quadraticCurveTo(0, 4, 16, -22); g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(10, 10); g.lineTo(0, 24); g.lineTo(-10, 10); g.closePath(); g.fillStyle = metalG(g, -10, 0, 10, 24, '#d8b050'); g.fill(); g.strokeStyle = OL; g.lineWidth = 1; g.stroke();
      g.fillStyle = rg(g, -1, 9, 0.5, 6, [col(gemC, 140, 1), gemC, shade(gemC, -60)]); g.beginPath(); g.arc(0, 11, 5, 0, 6.283); g.fill(); break;
  }
  g.restore();
}
// 药水图标
function drawPotion(g, x, y, s, c, empty) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.beginPath(); g.moveTo(-3, -12); g.lineTo(3, -12); g.lineTo(3, -6); g.quadraticCurveTo(10, -3, 10, 5); g.quadraticCurveTo(10, 13, 0, 13); g.quadraticCurveTo(-10, 13, -10, 5); g.quadraticCurveTo(-10, -3, -3, -6); g.closePath();
  g.fillStyle = 'rgba(200,220,230,0.18)'; g.fill(); g.strokeStyle = 'rgba(220,230,240,0.6)'; g.lineWidth = 1; g.stroke();
  if (!empty) { g.save(); g.clip(); g.fillStyle = rg(g, -3, 4, 1, 12, [shade(c, 80), c, shade(c, -70)]); g.fillRect(-11, -1, 22, 15); g.restore(); }
  g.fillStyle = '#8a6a40'; g.fillRect(-3.4, -15, 6.8, 4); g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(-6, 0, 2, 6);
  g.restore();
}
// ---------- 石质纹理（CSS 用） ----------
function stoneTexURL(base, size) {
  const c = mkC(size, size), g = c.getContext('2d'); const rng = mulberry32(1234);
  g.fillStyle = base; g.fillRect(0, 0, size, size);
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.5; g.drawImage(noiseC(size / 16, size / 16, rng), 0, 0, size, size); g.globalAlpha = 0.35; g.drawImage(noiseC(size / 3, size / 3, rng), 0, 0, size, size);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (let i = 0; i < size * 1.5; i++) blot(g, rng() * size, rng() * size, 2 + rng() * 10, rng() < 0.6 ? '#000000' : '#a09070', 0.08);
  for (let i = 0; i < size * 4; i++) { g.fillStyle = rng() < 0.5 ? 'rgba(0,0,0,0.25)' : 'rgba(255,240,210,0.06)'; g.fillRect(rng() * size, rng() * size, 1, 1); }
  return c.toDataURL();
}
function initUiArt() {
  const root = document.documentElement.style;
  root.setProperty('--stone', `url(${stoneTexURL('#211c16', 256)})`);
  root.setProperty('--stone2', `url(${stoneTexURL('#2e2820', 128)})`);
  // 光标：金属手甲指针
  const c = mkC(32, 32), g = c.getContext('2d');
  g.beginPath(); g.moveTo(2, 2); g.lineTo(22, 12); g.lineTo(13, 14); g.lineTo(18, 26); g.lineTo(14, 28); g.lineTo(9, 16); g.lineTo(3, 21); g.closePath();
  g.fillStyle = lg(g, 2, 2, 20, 26, ['#fff4c8', '#c8a050', '#6a4a18']); g.fill(); g.strokeStyle = '#1a0e04'; g.lineWidth = 1.5; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(4, 5); g.lineTo(16, 11); g.stroke();
  const url = c.toDataURL(); cv.style.cursor = `url(${url}) 2 2, crosshair`; document.body.style.cursor = `url(${url}) 2 2, default`;
}
initUiArt();

// ---------- HUD ----------
function makeHudBg() {
  const h = 104, c = mkC(VW, h), g = c.getContext('2d'); const rng = mulberry32(77);
  g.fillStyle = '#1e1913'; g.fillRect(0, 18, VW, h - 18);
  g.globalCompositeOperation = 'overlay'; g.globalAlpha = 0.6; g.drawImage(noiseC(Math.ceil(VW / 10), 10, rng), 0, 18, VW, h - 18); g.globalAlpha = 0.4; g.drawImage(noiseC(Math.ceil(VW / 3), 30, rng), 0, 18, VW, h - 18);
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (let i = 0; i < VW / 4; i++) blot(g, rng() * VW, 18 + rng() * (h - 18), 3 + rng() * 9, rng() < 0.6 ? '#000000' : '#a89070', 0.1);
  // 石块分缝
  g.strokeStyle = 'rgba(0,0,0,0.5)'; g.lineWidth = 1;
  for (let x = 40 + rng() * 40; x < VW; x += 70 + rng() * 60) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x + (rng() - 0.5) * 6, h); g.stroke(); g.strokeStyle = 'rgba(255,240,200,0.05)'; g.beginPath(); g.moveTo(x + 1.5, 22); g.lineTo(x + 1.5, h); g.stroke(); g.strokeStyle = 'rgba(0,0,0,0.5)'; }
  // 顶部铜边
  g.fillStyle = lg(g, 0, 12, 0, 24, ['#2a1e10', '#a8864a', '#e0c080', '#7a5a28', '#1a1008']); g.fillRect(0, 14, VW, 9);
  g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, 23, VW, 3);
  for (let x = 30; x < VW; x += 60) { g.fillStyle = rg(g, x - 1, 17.5, 0.3, 3.5, ['#fff0c0', '#a08040', '#3a2810']); g.beginPath(); g.arc(x, 18.5, 2.6, 0, 6.283); g.fill(); }
  // 中央凸起面板
  const cw = 560, cx = VW / 2 - cw / 2;
  g.fillStyle = lg(g, 0, 0, 0, 20, ['#0e0a06', '#3a2e1e']); g.beginPath(); g.moveTo(cx - 30, 16); g.lineTo(cx, 0); g.lineTo(cx + cw, 0); g.lineTo(cx + cw + 30, 16); g.closePath(); g.fill();
  g.strokeStyle = '#a8864a'; g.lineWidth = 2; g.stroke();
  return c;
}
const ORB = new Map();
// 以球心为原点的精灵（石座 + 尖角 / 玻璃高光 + 金属环）
function orbSpr(k, R0, fn) { const key = k + R0; let s = ORB.get(key); if (s) return s; const H = Math.ceil(R0 * 1.62), c = mkC(H * 2, H * 2), g = c.getContext('2d'); g.translate(H, H); fn(g); s = { c, H }; ORB.set(key, s); return s; }
function drawOrb(cx, cy, R0, frac, c1, label, sub, t) {
  const f = clamp(frac, 0, 1);
  // 石座与装饰尖角（原创纹样）
  const base = orbSpr('b', R0, g => {
    g.fillStyle = rg(g, 0, 0, R0 * 0.9, R0 * 1.42, ['#3a3024', '#1a140e', 'rgba(10,8,6,0)']); g.beginPath(); g.arc(0, 0, R0 * 1.42, 0, 6.283); g.fill();
    for (const s of [-1, 1]) {
      g.save(); g.translate(s * R0 * 0.78, -R0 * 0.82); g.scale(s, 1);
      g.beginPath(); g.moveTo(-8, 10); g.quadraticCurveTo(4, -6, 22, -18); g.quadraticCurveTo(10, -2, 10, 14); g.closePath();
      g.fillStyle = lg(g, -8, -18, 22, 14, ['#d8b878', '#7a5a2a', '#2a1a08']); g.fill(); g.strokeStyle = '#120a04'; g.lineWidth = 1.2; g.stroke();
      g.restore();
    }
  });
  ctx.drawImage(base.c, cx - base.H, cy - base.H);
  // 液体（每帧）
  ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R0, 0, 6.283); ctx.clip();
  ctx.fillStyle = '#080404'; ctx.fillRect(cx - R0, cy - R0, R0 * 2, R0 * 2);
  const top = cy + R0 - 2 * R0 * f;
  ctx.beginPath(); ctx.moveTo(cx - R0, cy + R0);
  for (let x = -R0; x <= R0; x += 4) ctx.lineTo(cx + x, top + Math.sin(x / 9 + t * 2.4) * 2 + Math.sin(x / 5 - t * 3.1) * 1.2);
  ctx.lineTo(cx + R0, cy + R0); ctx.closePath();
  const gk = c1 + '|' + cx + '|' + cy + '|' + R0; let lgr = ORB.get(gk); if (!lgr) { lgr = rg(ctx, cx - R0 * 0.25, cy - R0 * 0.1, R0 * 0.1, R0 * 1.15, [shade(c1, 70), c1, shade(c1, -120)]); ORB.set(gk, lgr); if (ORB.size > 40) ORB.clear(); }
  ctx.fillStyle = lgr; ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.18; ctx.strokeStyle = shade(c1, 80); ctx.lineWidth = 6;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx + Math.sin(t * 0.7 + i * 2) * R0 * 0.3, cy + R0 * 0.2, R0 * (0.35 + i * 0.18), t * (0.5 + i * 0.2), t * (0.5 + i * 0.2) + 1.4); ctx.stroke(); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
  // 玻璃暗角、高光与金属环
  const glass = orbSpr('g', R0, g => {
    g.save(); g.beginPath(); g.arc(0, 0, R0, 0, 6.283); g.clip();
    g.fillStyle = rg(g, 0, 0, R0 * 0.55, R0, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.65)']); g.fillRect(-R0, -R0, R0 * 2, R0 * 2);
    g.fillStyle = lg(g, -R0 * 0.6, -R0 * 0.85, -R0 * 0.1, -R0 * 0.2, ['rgba(255,255,255,0.45)', 'rgba(255,255,255,0)']); g.beginPath(); g.ellipse(-R0 * 0.28, -R0 * 0.45, R0 * 0.42, R0 * 0.26, -0.5, 0, 6.283); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(-R0 * 0.42, -R0 * 0.55, R0 * 0.08, R0 * 0.05, -0.5, 0, 6.283); g.fill();
    g.restore();
    g.lineWidth = 7; g.strokeStyle = lg(g, -R0, -R0, R0, R0, ['#f0d898', '#8a6a30', '#3a2810', '#b89050']); g.beginPath(); g.arc(0, 0, R0 + 3, 0, 6.283); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = '#120a04'; g.beginPath(); g.arc(0, 0, R0 + 7, 0, 6.283); g.stroke(); g.beginPath(); g.arc(0, 0, R0 - 0.5, 0, 6.283); g.stroke();
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; g.fillStyle = rg(g, Math.cos(a) * (R0 + 3) - 0.8, Math.sin(a) * (R0 + 3) - 0.8, 0.2, 3, ['#fff0c0', '#8a6a30']); g.beginPath(); g.arc(Math.cos(a) * (R0 + 3), Math.sin(a) * (R0 + 3), 2.4, 0, 6.283); g.fill(); }
  });
  ctx.drawImage(glass.c, cx - glass.H, cy - glass.H);
  ctx.textAlign = 'center'; ctx.font = 'bold 13px ' + FONT; ctx.fillStyle = '#000'; ctx.fillText(label, cx + 1, cy + 5); ctx.fillStyle = '#f4ead8'; ctx.fillText(label, cx, cy + 4);
  ctx.font = '11px ' + SERIF; ctx.fillStyle = '#c8b890'; ctx.fillText(sub, cx, cy + 20);
}
function stoneFrame(x, y, w, h, lit, g) {
  g = g || ctx;
  g.fillStyle = '#0c0906'; g.fillRect(x - 3, y - 3, w + 6, h + 6);
  g.fillStyle = lg(g, x - 2, y - 2, x + w + 2, y + h + 2, lit ? ['#fff0b0', '#c8a050', '#5a3a10'] : ['#8a7a5a', '#4a3e2a', '#1a140c']); g.fillRect(x - 2, y - 2, w + 4, h + 4);
  g.fillStyle = lg(g, x, y, x, y + h, ['#16110c', '#221a12']); g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(x, y, w, 3); g.fillRect(x, y, 3, h);
}
// 底部面板（技能栏、经验条、药水、菜单按钮）：内容不变时直接贴缓存图
// 网页字体加载完成后重画一次（否则缓存里留着后备字体）
if (document.fonts) { const rb = () => { R.hudKey = null; }; document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', rb); document.fonts.ready.then(rb); }
function hudPanelKey(p, mana) {
  let k = VW + '|' + VH + '|' + (window.TOUCH ? 1 : 0) + '|' + p.rskill + '|' + p.lvl + '|' + p.xp + '|' + p.pots.hp + ',' + p.pots.mp + ',' + p.pots.rj + '|' + (p.statPts > 0 ? 1 : 0) + (p.skillPts > 0 ? 1 : 0);
  for (let i = 0; i < 6; i++) { const id = p.bar && p.bar[i]; if (!id || !SKILLS[id]) { k += '|-'; continue; } const l = skLvl(id); k += '|' + id + l + (l && mana < skMana(SKILLS[id], l) ? 'x' : ''); }
  return k;
}
function bakeHudPanel(p) {
  const PH = 130, cv2 = R.hudPanel && R.hudPanel.width === VW ? R.hudPanel : mkC(VW, PH), c = cv2.getContext('2d'), list = [];
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv2.width, cv2.height); c.translate(0, PH - VH);
  const btn = (x, y, w, h, act, arg) => list.push({ x, y, w, h, act, arg });
  const C = CLASSES[p.cls], S = 46, gap = 9, tw = 6 * S + 5 * gap, x0 = Math.round(VW / 2 - tw / 2), y0 = VH - S - 16;
  for (let i = 0; i < 6; i++) {
    const id = p.bar && p.bar[i], x = x0 + i * (S + gap);
    if (!id || !SKILLS[id]) { stoneFrame(x, y0, S, S, false, c); c.font = 'bold 10px ' + FONT; c.textAlign = 'left'; c.fillStyle = '#6a5a40'; c.fillText(String(i + 1), x + 3, y0 + 11); btn(x, y0, S, S, 'rskill', ''); continue; }
    const sk = SKILLS[id], l = skLvl(id), sel = p.rskill === id;
    stoneFrame(x, y0, S, S, sel, c);
    const ec = sk.color || ELEM[sk.elem || 'phys'].c;
    if (l) { c.fillStyle = rg(c, x + S * 0.4, y0 + S * 0.38, 2, S * 0.55, [shade(ec, 40), shade(ec, -60), shade(ec, -130)]); c.beginPath(); c.arc(x + S / 2, y0 + S / 2, S * 0.42, 0, 6.283); c.fill(); c.strokeStyle = '#0a0604'; c.lineWidth = 1.5; c.stroke(); }
    c.font = '24px ' + FONT; c.textAlign = 'center'; c.fillStyle = '#000'; c.fillText(sk.icon, x + S / 2 + 1, y0 + S / 2 + 10);
    c.fillStyle = !l ? '#3a342a' : p.mana < skMana(sk, l) ? '#a05050' : '#fff8e8'; c.fillText(sk.icon, x + S / 2, y0 + S / 2 + 9);
    c.font = 'bold 10px ' + FONT; c.textAlign = 'left'; c.fillStyle = '#c8b890'; c.fillText(String(i + 1), x + 3, y0 + 11);
    if (l) { c.textAlign = 'right'; c.fillStyle = '#ffd060'; c.fillText(String(l), x + S - 3, y0 + S - 4); }
    btn(x, y0, S, S, 'rskill', id);
  }
  // 经验条
  const xpy = y0 - 16;
  c.fillStyle = '#070504'; c.fillRect(x0 - 2, xpy - 1, tw + 4, 8);
  c.fillStyle = lg(c, 0, xpy, 0, xpy + 6, ['#fff0a0', '#c89830', '#6a4a10']); c.fillRect(x0, xpy, tw * Math.min(1, p.xp / xpNext(p.lvl)), 6);
  c.fillStyle = 'rgba(0,0,0,0.6)'; for (let i = 1; i < 10; i++) c.fillRect(x0 + tw * i / 10, xpy, 1, 6);
  c.font = '11px ' + SERIF; c.textAlign = 'center'; c.fillStyle = '#d8c8a0';
  c.fillText(`等级 ${p.lvl}  ·  经验 ${p.xp} / ${xpNext(p.lvl)}${p.rskill && !window.TOUCH ? '  ·  右键：' + SKILLS[p.rskill].n : ''}`, VW / 2, xpy - 5);
  // 药水
  const pots = [['hp', 'Q', '#d01818'], ['mp', 'E', '#2040e0'], ['rj', 'R', '#a020c0']];
  const px0 = x0 - 3 * 44 - 22;
  pots.forEach(([k, key, pc], i) => {
    const x = px0 + i * 44; stoneFrame(x, y0 + 6, 38, 40, false, c);
    drawPotion(c, x + 19, y0 + 27, 1.15, pc, !p.pots[k]);
    c.font = 'bold 10px ' + FONT; c.textAlign = 'left'; c.fillStyle = '#c8b890'; c.fillText(key, x + 3, y0 + 17);
    c.textAlign = 'right'; c.fillStyle = '#fff'; c.fillText(String(p.pots[k]), x + 36, y0 + 44);
    btn(x, y0 + 6, 38, 40, 'pot', k);
  });
  const btns = [['角色', 'char', 'C'], ['物品', 'inv', 'I'], ['技能', 'skills', 'K'], ['任务', 'quests', 'J'], ['地图', 'map', 'M'], ['菜单', 'menu', 'Esc']];
  const tch = !!window.TOUCH, bx0 = x0 + tw + (tch ? 18 : 22);
  // 手机：按钮更大、不显示快捷键；电脑：右侧显示快捷键
  const BW = tch ? 60 : 54, BH = tch ? 31 : 19, GX = tch ? 64 : 58, GY = tch ? 35 : 24, by0 = tch ? y0 - 10 : y0 + 4;
  btns.forEach(([n, act, key], i) => {
    const x = bx0 + (i % 3) * GX, y = by0 + Math.floor(i / 3) * GY;
    const alert = (act === 'char' && p.statPts > 0) || (act === 'skills' && p.skillPts > 0);
    stoneFrame(x, y, BW, BH, alert, c);
    c.textAlign = 'center'; c.fillStyle = alert ? '#ffe080' : '#d8c8a0';
    if (tch) { c.font = '15px ' + SERIF; c.fillText(n, x + BW / 2, y + BH / 2 + 5.5); }
    else {
      c.font = '12px ' + SERIF; c.fillText(n, x + 18, y + 14);
      c.font = 'bold 9px ' + FONT; c.textAlign = 'right'; c.fillStyle = alert ? '#ffd060' : '#9a8250'; c.fillText(key, x + BW - 4, y + 13);
    }
    btn(x, y, BW, BH, 'menu', act);
  });
  R.hudPanel = cv2; R.hudBtns = list;
}
function hudBtn(x, y, w, h, act, arg) { G.hud.push({ x, y, w, h, act, arg }); }
function drawHUD() {
  const p = G.p, d = p.d; G.hud = [];
  if (!R.hudBg || R.hudBg.width !== VW) R.hudBg = makeHudBg();
  ctx.drawImage(R.hudBg, 0, VH - 104);
  const R0 = Math.round(clamp(VH * 0.07, 46, 62));
  drawOrb(R0 + 30, VH - R0 - 18, R0, p.hp / d.maxLife, p.poison ? '#3cb01c' : '#c81414', `${Math.ceil(p.hp)}/${d.maxLife}`, '生命', R.t);
  drawOrb(VW - R0 - 30, VH - R0 - 18, R0, p.mana / d.maxMana, '#2040e0', `${Math.floor(p.mana)}/${d.maxMana}`, '法力', R.t + 1.7);
  const S = 46, gap = 9, tw = 6 * S + 5 * gap, x0 = Math.round(VW / 2 - tw / 2), y0 = VH - S - 16;
  const hk = hudPanelKey(p, p.mana); if (R.hudKey !== hk || !R.hudPanel) { bakeHudPanel(p); R.hudKey = hk; }
  ctx.drawImage(R.hudPanel, 0, VH - R.hudPanel.height);
  for (const b of R.hudBtns) G.hud.push({ ...b });
  for (let i = 0; i < 6; i++) { const id = p.bar && p.bar[i], sk = id && SKILLS[id]; if (!sk || !sk.cd || !skLvl(id)) continue; const cd = p.cd[id] || 0; if (cd > 0) { const x = x0 + i * (S + gap); ctx.fillStyle = 'rgba(0,0,0,0.65)'; ctx.fillRect(x, y0 + S * (1 - cd / sk.cd), S, S * cd / sk.cd); } }
  // 左上角区域信息
  ctx.textAlign = 'left'; ctx.font = 'bold 16px ' + SERIF;
  const zn = inAbyss() ? zoneName(G.zone.act, G.zone.zi) : `${ACTS[G.zone.act].n} · ${zoneName(G.zone.act, G.zone.zi)}`;
  ctx.fillStyle = '#000'; ctx.fillText(zn, 15, 27); ctx.fillStyle = '#e0c890'; ctx.fillText(zn, 14, 26);
  ctx.font = '12px ' + FONT; ctx.fillStyle = '#a89878';
  ctx.fillText(`${DIFFS[p.diff]}难度${G.zone.zi >= 0 ? ' · 怪物等级 ' + zoneLvl(G.zone.act, G.zone.zi) : ''} · 金币 ${p.gold}`, 14, 44);
  let by = 56;
  for (const b of p.buffs) {
    stoneFrame(16, by, 140, 16, false);
    ctx.fillStyle = 'rgba(80,160,80,0.7)'; ctx.fillRect(16, by + 13, 140 * (b.t / b.max), 3);
    ctx.font = '11px ' + FONT; ctx.fillStyle = '#d8ecc8'; ctx.fillText(`${b.n}${b.pool != null ? '（' + Math.round(b.pool) + '）' : ''}  ${Math.ceil(b.t)}秒`, 20, by + 11);
    by += 22;
  }
  if (p.poison) { ctx.fillStyle = '#80ff40'; ctx.font = 'bold 12px ' + FONT; ctx.fillText('中毒！', 16, by + 12); }
  if (p.poison) by += 20;
  drawAllyPanel(16, by + 4);
  // 悬停目标
  const hm = G.hoverMob;
  if (hm) {
    const w = 320, x = VW / 2 - w / 2, y = 10; stoneFrame(x, y, w, hm.mods.length ? 40 : 24, false);
    ctx.fillStyle = lg(ctx, 0, y, 0, y + 24, ['#c02020', '#600808']); ctx.fillRect(x + 2, y + 2, (w - 4) * Math.max(0, hm.hp / hm.maxhp), 20);
    ctx.font = 'bold 14px ' + SERIF; ctx.textAlign = 'center'; ctx.fillStyle = '#000'; ctx.fillText(hm.n, VW / 2 + 1, y + 18);
    ctx.fillStyle = hm.elite === 3 ? '#ff7050' : hm.elite === 2 ? '#e8c070' : hm.elite === 1 ? '#90a8ff' : '#f4ecdc'; ctx.fillText(hm.n, VW / 2, y + 17);
    if (hm.mods.length) { ctx.font = '11px ' + FONT; ctx.fillStyle = '#c8a8ff'; ctx.fillText(hm.mods.map(m => MODS[m]).join(' · '), VW / 2, y + 35); }
  }
  if (G.banner) {
    const a = Math.min(1, G.banner.time); ctx.globalAlpha = a; ctx.textAlign = 'center';
    ctx.font = 'bold 38px ' + SERIF; ctx.fillStyle = '#000'; ctx.fillText(G.banner.t, VW / 2 + 2, VH * 0.22 + 2);
    ctx.fillStyle = lg(ctx, 0, VH * 0.22 - 34, 0, VH * 0.22, ['#fff0c0', '#d8a850', '#8a5a20']); ctx.fillText(G.banner.t, VW / 2, VH * 0.22);
    if (G.banner.sub) { ctx.font = '17px ' + SERIF; ctx.fillStyle = '#c0a878'; ctx.fillText(G.banner.sub, VW / 2, VH * 0.22 + 30); }
    ctx.globalAlpha = 1;
  }
  drawMinimap();
  if (typeof drawTracker === 'function') try { drawTracker(); } catch (e) { console.error(e); }
  if (G.pendingGem != null) { ctx.textAlign = 'center'; ctx.font = '14px ' + FONT; ctx.fillStyle = '#ffd060'; ctx.fillText('镶嵌模式：点击一件带有空孔的装备（物品栏或已装备）', VW / 2, VH - 128); }
}
// 召唤物面板：按种类分组，头像 + 数量 + 每只的血条
let PORTRAIT_H = 1.7, PORTRAIT_B = 0.62;
function drawAllyPanel(x, y) {
  const groups = [], byK = {};
  const pm = G.p.merc;
  if (pm && pm.dead) groups.push({ a: { n: pm.name, mercType: pm.type, merc: true, deadMerc: true, maxhp: 1, hp: 0 }, list: [] });
  for (const a of G.allies) { if (a.hp <= 0) continue; const k = a.merc ? '_merc' : a.mirror ? '_mirror_' + a.kind : a.kind; if (!byK[k]) { byK[k] = { a, list: [] }; groups.push(byK[k]); } byK[k].list.push(a); }
  if (!groups.length) return;
  const P = 38, maxY = VH - 150;
  for (const g of groups) {
    const a0 = g.a, n = Math.max(1, g.list.length), perRow = 6, rows = n > 1 ? Math.ceil(n / perRow) : 1;
    const h = Math.max(P, 18 + rows * 8 + 2);
    if (y + h > maxY) break;
    stoneFrame(x, y, P, P, false);
    // 头像（实时绘制，裁剪在框内）
    const L = a0.merc ? mercLook(a0.mercType) : a0.mirror ? Object.assign({}, playerLook(G.p), { cloth: '#3a2050', cape: '#1a0a2a', metal: null }) : ALLY_LOOK[a0.kind];
    if (a0.merc) { ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 1.5; ctx.strokeRect(x + 0.5, y + 0.5, P - 1, P - 1); }
    if (L) {
      ctx.save(); ctx.beginPath(); ctx.rect(x + 2, y + 2, P - 4, P - 4); ctx.clip();
      ctx.fillStyle = rg(ctx, x + P / 2, y + P * 0.45, 2, P * 0.7, ['#3a3040', '#141018']); ctx.fillRect(x + 2, y + 2, P - 4, P - 4);
      const fh = figHeight(L), beast = L.t && L.t !== 'humanoid' && fh < 40;
      const fd = faceDir(beast ? 0 : Math.PI / 4);
      const st = { th: fd.th, left: fd.left, back: false, moving: false, walk: 0, atk: 0, cast: 0, t: R.t, hit: 0 };
      if (beast) { const sc = P * PORTRAIT_B / fh; drawFigure(L, st, x + P / 2, y + P - 5, sc, { alpha: a0.mirror || L.spirit ? 0.85 : null }); }
      else { const sc = P * PORTRAIT_H / fh; drawFigure(L, st, x + P / 2, y + 4 + fh * sc, sc, { alpha: a0.mirror || L.spirit ? 0.85 : null }); }
      ctx.restore();
    }
    if (a0.deadMerc) { ctx.fillStyle = 'rgba(20,0,0,0.65)'; ctx.fillRect(x + 2, y + 2, P - 4, P - 4); ctx.font = 'bold 18px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = '#ff5040'; ctx.fillText('✝', x + P / 2, y + P / 2 + 6); }
    const low = g.list.some(a => a.hp / a.maxhp < 0.3);
    if (low) { ctx.strokeStyle = 'rgba(255,60,40,' + (0.5 + Math.sin(R.t * 8) * 0.4) + ')'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, P - 2, P - 2); }
    // 名称与数量
    const tx = x + P + 6;
    ctx.textAlign = 'left'; ctx.font = 'bold 11px ' + FONT; ctx.fillStyle = '#000'; const label = a0.merc ? a0.n + ' · ' + MERCS[a0.mercType].n + ' Lv' + G.p.lvl : a0.n + (n > 1 ? ' ×' + n : '');
    ctx.fillText(label, tx + 1, y + 12);
    ctx.fillStyle = a0.merc ? '#f0d890' : '#d8ecc8'; ctx.fillText(label, tx, y + 11);
    if (a0.deadMerc) { ctx.font = '10px ' + FONT; ctx.fillStyle = '#ff7060'; ctx.fillText('已阵亡 · 回城找佣兵首领复活', tx, y + 26); y += P + 5; continue; }
    const hpc = f => f > 0.6 ? ['#60e050', '#1a6010'] : f > 0.3 ? ['#e8c040', '#6a5010'] : ['#ff4030', '#6a1008'];
    if (n === 1) {
      const a = a0, f = Math.max(0, a.hp / a.maxhp), W = 110;
      ctx.fillStyle = '#070504'; ctx.fillRect(tx - 1, y + 16, W + 2, 10);
      ctx.fillStyle = lg(ctx, 0, y + 17, 0, y + 25, hpc(f)); ctx.fillRect(tx, y + 17, W * f, 8);
      ctx.font = '10px ' + FONT; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(Math.ceil(a.hp) + ' / ' + a.maxhp, tx + W / 2, y + 25);
      if (a.life != null && a.maxLife) { ctx.fillStyle = '#8080ff'; ctx.fillRect(tx, y + 28, W * Math.max(0, a.life / a.maxLife), 2); }
    } else {
      g.list.forEach((a, i) => {
        const bx = tx + (i % perRow) * 19, byy = y + 16 + Math.floor(i / perRow) * 8, f = Math.max(0, a.hp / a.maxhp);
        ctx.fillStyle = '#070504'; ctx.fillRect(bx - 1, byy - 1, 18, 6);
        ctx.fillStyle = hpc(f)[0]; ctx.fillRect(bx, byy, 16 * f, 4);
      });
    }
    y += h + 5;
  }
}
function drawMinimap() {
  const m = G.map, p = G.p, big = G.bigMap;
  const sc = big ? 4 * R.z : 2.2;
  let bx, by, bw, bh;
  if (big) { bx = 0; by = 0; bw = VW; bh = VH - 104; } else { bw = 200; bh = 150; bx = VW - bw - 12; by = 12; stoneFrame(bx, by, bw, bh, false); }
  ctx.save(); ctx.beginPath(); ctx.rect(bx, by, bw, bh); ctx.clip();
  const cx = bx + bw / 2, cy = by + bh / 2; const ptx = p.x / TILE, pty = p.y / TILE;
  ctx.setTransform(sc, sc / 2, -sc, sc / 2, cx + HUD_X - (ptx - pty) * sc, cy - (ptx + pty) * sc / 2);
  ctx.globalAlpha = big ? 0.75 : 0.9; ctx.imageSmoothingEnabled = false; ctx.drawImage(m.mm, 0, 0); ctx.imageSmoothingEnabled = true; ctx.globalAlpha = 1;
  const dot = (x, y, c, r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x / TILE, y / TILE, r / sc * 2, 0, 6.283); ctx.fill(); };
  for (const o of G.objs) {
    if (!m.explored[Math.floor(o.y / TILE) * m.w + Math.floor(o.x / TILE)]) continue;
    const c = { abyssnext: '#c060ff', wp: '#60a0ff', exit: '#ffd060', back: '#b0b0b0', tp: '#4080ff', bossportal: '#ff6020', quest: '#ffd700', npc: '#f0e0b0', stash: '#c08040' }[o.type];
    if (c) dot(o.x, o.y, c, 3);
  }
  for (const gi of G.items) if (gi.it && (gi.it.rarity === 'unique' || gi.it.rarity === 'set')) dot(gi.x, gi.y, RAR[gi.it.rarity].c, 2.4);
  for (const mm of G.mobs) if (mm.elite && !mm.hidden && m.explored[Math.floor(mm.y / TILE) * m.w + Math.floor(mm.x / TILE)]) dot(mm.x, mm.y, mm.elite === 3 ? '#ff2020' : mm.elite === 2 ? '#e8b840' : '#5878ff', mm.elite === 1 ? 1.8 : 2.6);
  dot(p.x, p.y, '#ffffff', 3);
  ctx.restore(); screenT(ctx);
}
// ---------- 标题背景 ----------
const TITLE = { em: [], t: 0 };
function drawTitleBg() {
  const now = performance.now(); const dt = Math.min(0.05, (now - R.last) / 1000); R.last = now; TITLE.t += dt;
  screenT(ctx);
  ctx.fillStyle = lg(ctx, 0, 0, 0, VH, ['#050302', '#140806', '#2a0e06']); ctx.fillRect(0, 0, VW, VH);
  const fl = 0.85 + Math.sin(TITLE.t * 7) * 0.05 + Math.random() * 0.05;
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rg(ctx, VW / 2, VH * 1.05, 10, VH * 0.75 * fl, ['rgba(255,110,30,0.55)', 'rgba(180,40,10,0.2)', 'rgba(0,0,0,0)']); ctx.fillRect(0, 0, VW, VH);
  while (TITLE.em.length < 140) TITLE.em.push({ x: VW / 2 + (Math.random() - 0.5) * VW, y: VH + Math.random() * 40, vy: 30 + Math.random() * 80, ph: Math.random() * 6, s: 1 + Math.random() * 2.2, t: 3 + Math.random() * 5 });
  for (const e of TITLE.em) { e.y -= e.vy * dt; e.x += Math.sin(e.ph += dt * 2) * 20 * dt; e.t -= dt; ctx.fillStyle = `rgba(255,${120 + Math.random() * 80 | 0},40,${Math.min(1, e.t / 2)})`; ctx.fillRect(e.x, e.y, e.s, e.s); }
  TITLE.em = TITLE.em.filter(e => e.t > 0 && e.y > -10);
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = '#000'; ctx.beginPath(); ctx.moveTo(0, VH);
  for (let x = 0; x <= VW; x += 40) ctx.lineTo(x, VH - 60 - Math.abs(Math.sin(x * 0.013) * 70) - Math.abs(Math.sin(x * 0.041)) * 30); ctx.lineTo(VW, VH); ctx.fill();
}
