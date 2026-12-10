'use strict';
// ================= 人物 / 怪物 精细绘制 =================
// 局部坐标：原点在脚底，向上为负，面朝 +x；标准人形高约 56 单位
// 绘制先进入离屏缓冲，再做整体明暗、描边后合成到主画布
const FIG_K = 1.2;
const LOOK = {
  zombie: { t: 'human', skin: '#7d8c5c', cloth: '#4a4232', pants: '#3a3426', zombie: 1, tatter: 1, eyes: '#ffee40', hair: '#2a2a1a', lean: 0.32 },
  bonearcher: { t: 'skel', bone: '#d8d0b8', weapon: 'bow', eyes: '#ff5020', quiver: 1 },
  imp: { t: 'human', skin: '#b03828', cloth: '#5a1810', pants: '#5a1810', horns: '#e8d8b0', tail: 1, weapon: 'claw', wcol: '#bbb', eyes: '#ffee00', scale: 0.85, bare: 1, hoof: 1, lean: 0.22, ears: 1 },
  cultist: { t: 'human', robe: 1, cloth: '#3a2060', trim: '#c8a040', helm: 'hood', hcol: '#2a1848', eyes: '#ff8800', weapon: 'wand', glow: '#ff8800', skin: '#c8a888' },
  raider: { t: 'human', skin: '#a07850', cloth: '#c0a070', pants: '#7a6040', helm: 'turban', hcol: '#e0d0b0', weapon: 'sword', wcol: '#c8c8c8', shield: '#7a5a30', shieldShape: 'round', leather: 1, sash: '#8a2a1a' },
  scarab: { t: 'beetle', shell: '#2a7a7a' },
  mummy: { t: 'human', skin: '#c8b890', cloth: '#c0b088', pants: '#b0a078', bandage: 1, zombie: 1, eyes: '#80ff80', lean: 0.12 },
  sandmage: { t: 'human', robe: 1, cloth: '#b08a30', trim: '#5a3010', helm: 'turban', hcol: '#e8d8b0', weapon: 'staff', glow: '#ffff60', skin: '#a07850', beard: '#2a1a10' },
  lizard: { t: 'human', skin: '#5a9a40', cloth: '#4a3a20', pants: '#4a7a30', snout: 1, tail: 'lizard', weapon: 'spear', wcol: '#aaaaaa', eyes: '#ffee00', bare: 1, scales: 1, lean: 0.25, hoof: 1 },
  spider: { t: 'spider', shell: '#4a304a' },
  shaman: { t: 'human', robe: 1, cloth: '#8a4020', trim: '#e0c060', helm: 'mask', hcol: '#c0a060', weapon: 'staff', staffTop: 'skull', glow: '#ff6000', skin: '#7a5030', tribal: 1, lean: 0.1 },
  blowgun: { t: 'human', skin: '#6a5030', cloth: '#5a7030', pants: '#4a5a28', helm: 'hood', hcol: '#4a6028', weapon: 'wand', scale: 0.9, eyes: '#ccff60', leather: 1, lean: 0.15 },
  fiend: { t: 'human', skin: '#a02818', cloth: '#3a1008', pants: '#3a1008', horns: '#d8c8a0', tail: 1, weapon: 'axe', wcol: '#888888', eyes: '#ffee00', bulk: 1.1, bare: 1, hoof: 1, lean: 0.12, ears: 1 },
  bomber: { t: 'human', skin: '#ff7020', cloth: '#a03000', pants: '#a03000', glowBody: '#ffc040', eyes: '#ffffff', scale: 0.85, horns: '#402010', bare: 1, hoof: 1, lean: 0.2 },
  doomknight: { t: 'human', skin: '#555555', cloth: '#38323e', pants: '#2a2430', metal: '#6a6478', mail: 1, pads: 1, spikes: 1, helm: 'helm', hcol: '#5a5468', weapon: 'great', wcol: '#9a96a8', cape: '#3a0808', eyes: '#ff2000', bulk: 1.2 },
  abyssmage: { t: 'human', robe: 1, cloth: '#203a80', trim: '#80c0ff', helm: 'hood', hcol: '#182a60', weapon: 'staff', glow: '#90d0ff', eyes: '#99eeff', skin: '#8090a0' },
  frostgiant: { t: 'human', skin: '#a8c4d8', cloth: '#d8e0e8', pants: '#6a7a88', fur: 1, weapon: 'club', wcol: '#6a5a4a', bulk: 1.35, hair: '#e8f0ff', beard: '#e8f0ff', eyes: '#66ccff', bare: 1, lean: 0.08 },
  icewolf: { t: 'beast', fur: '#d8e4f0', eyes: '#66ccff' },
  frostmage: { t: 'ghost', cloth: '#4070b0', trim: '#b0e0ff', helm: 'crown', hcol: '#c0e8ff', glow: '#a0e0ff', eyes: '#aaeeff', skull: 1, weapon: 'staff' },
  hunter: { t: 'human', skin: '#c0a080', cloth: '#8a7a68', pants: '#5a4a3a', helm: 'hood', hcol: '#d8d0c0', weapon: 'bow', cape: '#c8c0b0', leather: 1, quiver: 1 },
  gravecaller: { t: 'human', robe: 1, cloth: '#4a4438', trim: '#a0c0a0', helm: 'hood', hcol: '#2a2620', weapon: 'staff', staffTop: 'skull', glow: '#a0ffa0', eyes: '#a0ffa0', skin: '#b0a890', lean: 0.15 },
  ghoul: { t: 'human', skin: '#7a7a5a', cloth: '#3a3428', pants: '#3a3428', bare: 1, zombie: 1, weapon: 'claw', wcol: '#d8d0b0', eyes: '#ff4020', lean: 0.35, tatter: 1, ears: 1 },
  skelwar: { t: 'skel', bone: '#d0c8b0', weapon: 'sword', wcol: '#8a8a8a', eyes: '#80ff80', scale: 0.9 },
  sandwraith: { t: 'ghost', cloth: '#b09860', trim: '#ffe0a0', glow: '#ffe080', eyes: '#ffffff', skull: 1 },
  broodbeetle: { t: 'beetle', shell: '#4a6a2a', scale: 1.3 },
  scarabling: { t: 'beetle', shell: '#6a8a3a', scale: 0.6 },
  witchdoctor: { t: 'human', robe: 1, cloth: '#5a2a6a', trim: '#e0c060', helm: 'mask', hcol: '#d0c0a0', weapon: 'staff', staffTop: 'skull', glow: '#c080ff', skin: '#5a3a28', tribal: 1, lean: 0.15 },
  mirestalker: { t: 'human', skin: '#3a5a3a', cloth: '#2a3020', pants: '#2a4a28', snout: 1, tail: 'lizard', weapon: 'claw', wcol: '#d0d0c0', eyes: '#ff3030', bare: 1, scales: 1, lean: 0.3, hoof: 1 },
  hellcaller: { t: 'human', robe: 1, cloth: '#5a1020', trim: '#ff8040', horns: '#d8c8a0', weapon: 'staff', glow: '#ff5030', skin: '#902030', eyes: '#ffee00' },
  hellhound: { t: 'beast', fur: '#6a1a08', eyes: '#ffcc00', glow: '#ff6020' },
  frostcaller: { t: 'human', robe: 1, cloth: '#2a4080', trim: '#c0e8ff', helm: 'crown', hcol: '#c0e0ff', weapon: 'staff', staffTop: 'skull', glow: '#a0e0ff', skin: '#8098b0', beard: '#e0f0ff' },
  iceelem: { t: 'human', skin: '#a8e0ff', cloth: '#80c0e8', pants: '#80c0e8', bare: 1, glowBody: '#c0f0ff', bulk: 1.3, eyes: '#ffffff', hair: null },
  iceshard: { t: 'human', skin: '#b8e8ff', cloth: '#90d0f0', pants: '#90d0f0', bare: 1, glowBody: '#d0f8ff', scale: 0.7, eyes: '#ffffff', hair: null },
  grim: { t: 'human', skin: '#6a7a4a', cloth: '#3a3428', pants: '#2a2418', weapon: 'axe', wcol: '#777777', bulk: 1.3, eyes: '#ffee00', helm: 'hood', hcol: '#2a2418', tatter: 1, zombie: 1, lean: 0.25 },
  sekhet: { t: 'human', skin: '#c8b890', cloth: '#c0b088', pants: '#b0a078', bandage: 1, zombie: 1, eyes: '#ffd040', lean: 0.1, helm: 'crown', hcol: '#d8b040', weapon: 'staff', staffTop: 'skull', glow: '#80ff60', cape: '#2a4a8a', bulk: 1.2 },
  ishara: { t: 'spider', shell: '#7a2a7a' },
  hrothgar: { t: 'human', skin: '#b8d0e8', cloth: '#d8e0e8', pants: '#5a6a7a', fur: 1, weapon: 'great', wcol: '#c0e0ff', wglow: 1, bulk: 1.4, hair: '#f0f8ff', beard: '#f0f8ff', eyes: '#88ddff', helm: 'horned', hcol: '#8aa0b8', horns: '#e8f0ff', metal: '#8aa0b8', pads: 1, cape: '#2a3a5a' },
  ironbone: { t: 'human', skin: '#444444', cloth: '#58586a', pants: '#3a3a48', metal: '#8a8aa0', mail: 1, pads: 1, spikes: 1, helm: 'horned', hcol: '#7a7a90', horns: '#d8d0b8', weapon: 'great', wcol: '#c0c0d0', cape: '#5a0a0a', eyes: '#ff4000', bulk: 1.3 },
  morna: { t: 'human', skin: '#8a2a50', cloth: '#4a1028', robe: 1, trim: '#c08040', horns: '#e0d0c0', wings: '#5a1030', eyes: '#ff40ff', glow: '#ff40c0', hair: '#1a0810', long: 1, weapon: 'claw', wcol: '#e0d0c0' },
  kazra: { t: 'scorpion', shell: '#c09030' },
  veros: { t: 'human', robe: 1, cloth: '#2a5a2a', trim: '#c8e060', helm: 'crown', hcol: '#c8b040', weapon: 'staff', staffTop: 'skull', glow: '#80ff40', skin: '#8aa070', eyes: '#88ff44', beard: '#c8d8b0', tribal: 1 },
  azmos: { t: 'human', skin: '#b02010', cloth: '#3a0a04', pants: '#3a0a04', horns: '#e8d8b0', wings: '#5a0a04', tail: 1, weapon: 'great', wcol: '#ff7030', wglow: 1, eyes: '#ffee00', bulk: 1.3, metal: '#4a2010', pads: 1, spikes: 1, bare: 1, hoof: 1, glowBody: '#ff8030' },
  zeras: { t: 'ghost', cloth: '#3a1a6a', trim: '#c080ff', helm: 'crown', hcol: '#d0a0ff', glow: '#b060ff', eyes: '#ffffff', wings: '#2a1050', skull: 1 },
};
const ALLY_LOOK = {
  skeleton: { t: 'skel', bone: '#e8e0d0', weapon: 'sword', wcol: '#b0b0b0', shield: '#6a5a40', shieldShape: 'round', eyes: '#40ff40' },
  wolf: { t: 'beast', fur: '#90a8c0', spirit: 1, eyes: '#88ffff' },
  bear: { t: 'beast', fur: '#7a5a3a', bear: 1, eyes: '#ffee88' },
  skelmage: { t: 'skel', bone: '#e0d8f0', weapon: 'staff', glow: '#a080ff', eyes: '#b080ff', helm: 'hood', hcol: '#3a2a5a' },
  golem: { t: 'human', skin: '#a85a48', cloth: '#6a2a20', pants: '#5a2018', bare: 1, bulk: 1.45, eyes: '#ff6030', zombie: 1, lean: 0.18, scales: 0, hair: null },
};
const MERC_LOOK = {
  archer: { t: 'human', skin: '#e8c4a0', cloth: '#6a5a3a', pants: '#4a3a24', helm: 'hood', hcol: '#5a4a2a', weapon: 'bow', cape: '#4a3a20', leather: 1, quiver: 1, hair: '#8a5a2a', long: 1 },
  guard: { t: 'human', skin: '#b08860', cloth: '#c8b080', pants: '#7a6040', helm: 'turban', hcol: '#e8e0c8', weapon: 'spear', wcol: '#c8c8c8', metal: '#a89870', pads: 1, sash: '#8a2a1a', beard: '#2a1a10' },
  mage: { t: 'human', robe: 1, cloth: '#2a5a5a', trim: '#e0c060', helm: 'hood', hcol: '#1a3a3a', weapon: 'staff', glow: '#a0e0ff', skin: '#d8b898' },
  blade: { t: 'human', skin: '#d8b090', cloth: '#5a2a2a', pants: '#3a1a1a', metal: '#8a7a80', mail: 1, pads: 1, weapon: 'sword', wcol: '#d0d0d8', cape: '#6a1010', hair: '#1a1a1a', helm: 'helm', hcol: '#7a7080' },
  barb: { t: 'human', skin: '#d8a888', cloth: '#7a6a5a', pants: '#4a3a2a', fur: 1, bare: 1, weapon: 'great', wcol: '#a0a8b0', hair: '#d8c090', beard: '#d8c090', helm: 'horned', hcol: '#8a8a90', horns: '#e8dcc0', bulk: 1.2 },
};
const MERC_WEAPON = { bow: 'bow', staff: 'staff', wand: 'wand', great: 'great', sword: 'sword', axe: 'axe', mace: 'mace', dagger: 'sword' };
function mercLook(type) {
  const L = Object.assign({}, MERC_LOOK[type]); const p = G.p, w = p && p.merc && p.merc.eq.weapon;
  if (w && MERC_WEAPON[w.fam] && !(type === 'guard' && w.fam === 'great')) { L.weapon = MERC_WEAPON[w.fam]; L.wcol = TIER_METAL ? TIER_METAL[w.tier || 0] : L.wcol; if (w.rarity === 'unique' || w.rarity === 'set' || w.rarity === 'runeword') L.wglow = 1; }
  return L;
}
const CLASS_LOOK = {
  templar: { t: 'human', skin: '#e0b898', cloth: '#a8acb8', pants: '#6a6e78', metal: '#c8ccd8', mail: 1, pads: 1, tabard: '#e8e0d0', trim: '#d0a840', cape: '#8a1414', hair: '#6a4a2a', helmStyle: 'helm', plume: '#b01818', boot: '#4a4a52' },
  ranger: { t: 'human', skin: '#e8c4a0', cloth: '#4a6a32', pants: '#5a4428', trim: '#a08040', cape: '#2e4a22', hair: '#c89040', long: 1, helmStyle: 'hood', hcol: '#3a5a2a', boot: '#3a2a18', leather: 1, quiver: 1 },
  elementalist: { t: 'human', skin: '#f0d0b0', robe: 1, cloth: '#2a4a90', trim: '#d8b048', hair: '#e8e0f0', long: 1, helmStyle: 'circlet', hcol: '#d8b048', mantle: '#1a2a60' },
  bonecaller: { t: 'human', skin: '#d8d0c8', robe: 1, cloth: '#24222a', trim: '#d8d0b8', pads: 1, bonePads: 1, metal: '#d8d0b8', hair: '#1a1a1a', helmStyle: 'hood', hcol: '#1a1820' },
  berserker: { t: 'human', skin: '#d8a078', cloth: '#7a5a3a', pants: '#4a3420', fur: 1, bare: 1, warpaint: '#2050a0', trim: '#b08040', hair: '#a04020', beard: '#a04020', helmStyle: 'horned', hcol: '#8a8a90', horns: '#e8dcc0', bulk: 1.12, boot: '#3a2818' },
  wildshaper: { t: 'human', skin: '#d0a888', cloth: '#5a4a2a', pants: '#4a3a22', fur: 1, cape: '#6a5030', trim: '#8a9a40', hair: '#5a3a1a', beard: '#5a3a1a', helmStyle: 'antler', hcol: '#7a5a3a', boot: '#3a2a18', leather: 1 },
  shadowblade: { t: 'human', skin: '#e0c0a8', cloth: '#2e2438', pants: '#221a2a', trim: '#a060d0', cape: '#1e1428', hair: '#101010', helmStyle: 'mask', hcol: '#1a1420', boot: '#1a1418', leather: 1 },
};
const NPC_LOOK = {
  merc: { t: 'human', skin: '#c89878', cloth: '#5a4a3a', pants: '#3a3024', metal: '#8a8070', mail: 1, pads: 1, weapon: 'sword', wcol: '#b0b0b0', shield: '#6a4a2a', shieldShape: 'round', cape: '#4a2a1a', beard: '#4a3020', hair: '#4a3020' },
  quest: { t: 'human', skin: '#e0c0a0', robe: 1, cloth: '#c8c0b0', trim: '#c8a040', helm: 'hood', hcol: '#8a8070', beard: '#e8e8e8', weapon: 'staff', glow: '#ffe8a0', lean: 0.08 },
  shop: { t: 'human', skin: '#f0d0b0', robe: 1, cloth: '#3a6a8a', trim: '#e0c070', hair: '#8a3a1a', long: 1, sash: '#a03030' },
  smith: { t: 'human', skin: '#c89070', cloth: '#5a3a22', pants: '#3a2a1a', bare: 1, apron: '#4a3a2a', hair: '#2a1a10', beard: '#3a2a1a', weapon: 'mace', wcol: '#808080', bulk: 1.15 },
  gamble: { t: 'human', skin: '#e0c0a0', robe: 1, cloth: '#5a2a6a', trim: '#e0c060', helm: 'hood', hcol: '#4a1a5a', cape: '#3a1a4a' },
};
const TIER_METAL = ['#8a8a8e', '#a8acb4', '#9a8a78', '#a8b4d0', '#8ab0a0', '#e0c878'];
function playerLook(p) {
  const L = Object.assign({}, CLASS_LOOK[p.cls]);
  const w = p.eq.weapon;
  L.weapon = w ? w.fam : null;
  if (w) { L.wcol = w.rarity === 'unique' ? '#d8b868' : w.rarity === 'set' ? '#90e090' : TIER_METAL[w.tier || 0]; L.wglow = w.rarity === 'unique' || w.rarity === 'set'; L.glow = L.glow || CLASSES[p.cls].c; }
  if (p.eq.offhand) L.shield = p.eq.offhand.rarity === 'unique' ? '#8a6a20' : p.eq.offhand.rarity === 'set' ? '#2a6a2a' : ['#6a4a2a', '#5a5a6a', '#6a3a2a', '#3a4a7a', '#2a5a4a', '#8a7020'][p.eq.offhand.tier || 0];
  if (p.eq.helm) { L.helm = L.helmStyle; if (L.helm === 'helm' || L.helm === 'horned') L.hcol = TIER_METAL[p.eq.helm.tier || 0]; if (L.helm !== 'helm') L.plume = null; }
  else { L.plume = null; if (L.helmStyle === 'hood' || L.helmStyle === 'mask' || L.helmStyle === 'circlet') L.helm = L.helmStyle; }
  if (p.eq.armor) { const a = p.eq.armor; L.trimGlow = a.rarity === 'unique' || a.rarity === 'set' ? RAR[a.rarity].c : null; if (!L.robe && !L.metal) { L.metal = TIER_METAL[a.tier || 0]; L.mail = (a.tier || 0) >= 2; } else if (L.metal) L.metal = TIER_METAL[a.tier || 0]; }
  else if (p.cls !== 'templar' && !L.robe) L.metal = null;
  if (p.eq.gloves) L.glove = TIER_METAL[p.eq.gloves.tier || 0];
  if (p.eq.boots) L.boot = shade(TIER_METAL[p.eq.boots.tier || 0], -40);
  return L;
}

// ---------- 着色工具 ----------
let LX = -0.55; // 光源方向（局部坐标 x 分量，随左右翻转）
const LY = -0.83;
function shadeG(c, cx, cy, r, base, hi = 42, lo = -62) {
  const g = c.createLinearGradient(cx + LX * r, cy + LY * r, cx - LX * r, cy - LY * r);
  g.addColorStop(0, shade(base, hi * 0.55)); g.addColorStop(0.22, shade(base, hi)); g.addColorStop(0.5, base); g.addColorStop(1, shade(base, lo));
  return g;
}
function metalF(c, cx, cy, r, base) {
  const g = c.createLinearGradient(cx + LX * r, cy + LY * r, cx - LX * r, cy - LY * r);
  g.addColorStop(0, shade(base, 25)); g.addColorStop(0.22, shade(base, 115)); g.addColorStop(0.36, shade(base, 25)); g.addColorStop(0.68, shade(base, -58)); g.addColorStop(0.86, shade(base, -18)); g.addColorStop(1, shade(base, -75));
  return g;
}
// 圆柱体肢段（锥形胶囊），沿法线方向做体积明暗
function seg(c, x0, y0, x1, y1, r0, r1, base, metal) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1e-3, a = Math.atan2(dy, dx);
  const nx = -dy / L, ny = dx / L;
  c.beginPath(); c.arc(x0, y0, r0, a + Math.PI / 2, a + Math.PI * 1.5); c.arc(x1, y1, r1, a - Math.PI / 2, a + Math.PI / 2); c.closePath();
  const lit = nx * LX + ny * LY > 0 ? 1 : -1, R = Math.max(r0, r1), mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const g = c.createLinearGradient(mx + nx * R * lit, my + ny * R * lit, mx - nx * R * lit, my - ny * R * lit);
  if (metal) { g.addColorStop(0, shade(base, 20)); g.addColorStop(0.2, shade(base, 110)); g.addColorStop(0.38, shade(base, 10)); g.addColorStop(0.8, shade(base, -60)); g.addColorStop(1, shade(base, -25)); }
  else { g.addColorStop(0, shade(base, 18)); g.addColorStop(0.24, shade(base, 40)); g.addColorStop(0.52, base); g.addColorStop(1, shade(base, -62)); }
  c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.32)'; c.lineWidth = 0.4; c.stroke();
}
function pathFill(c, fill, ol = 0.45) { c.fillStyle = fill; c.fill(); if (ol) { c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = ol; c.stroke(); } }
function fdot(c, x, y, r, f) { c.fillStyle = f; c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); }
function glowDot(c, x, y, r, color, a = 0.6) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, x, y, 0, r, [col(color, 60, a), col(color, 0, a * 0.5), col(color, 0, 0)]); c.beginPath(); c.arc(x, y, r, 0, 6.283); c.fill(); c.restore(); }
let _mailPat = null;
function mailPattern(c) {
  if (!_mailPat) {
    const p = mkC(8, 8), g = p.getContext('2d');
    g.strokeStyle = 'rgba(0,0,0,0.55)'; g.lineWidth = 1;
    for (const [x, y] of [[0, 0], [4, 4], [8, 0], [0, 8], [8, 8]]) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.7;
    for (const [x, y] of [[0, 0], [4, 4], [8, 0], [0, 8], [8, 8]]) { g.beginPath(); g.arc(x, y - 0.6, 2, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    _mailPat = p;
  }
  const pat = c.createPattern(_mailPat, 'repeat'); pat.setTransform(new DOMMatrix().scale(0.22)); return pat;
}

// ---------- 骨架与姿势 ----------
const HIP = -27, THL = 12.6, SHL = 12.4, SHY = -43.5, UAL = 9.6, FAL = 9.2;
function legGeo(L, s, back) {
  const b = L.bulk || 1, ph = s.walk + (back ? Math.PI : 0), mv = s.moving;
  const th = mv ? Math.sin(ph) * 0.52 : (back ? -0.07 : 0.1);
  const bend = mv ? 0.1 + Math.max(0, Math.cos(ph)) * 0.95 : 0.12;
  const hx = (back ? -1.4 : 1.3) * b, hy = HIP;
  const kx = hx + Math.sin(th) * THL, ky = hy + Math.cos(th) * THL;
  const sa = th - bend;
  return { hx, hy, kx, ky, fx: kx + Math.sin(sa) * SHL, fy: ky + Math.cos(sa) * SHL, sa, th };
}
function armPose(L, s) {
  const sw = s.moving ? Math.sin(s.walk) : 0;
  let f1 = 0.12 - sw * 0.5, f2 = 0.4 + Math.max(0, -sw) * 0.3, b1 = 0.1 + sw * 0.5, b2 = 0.35, wOff = 1.9;
  const w = L.weapon;
  if (L.zombie) { f1 = 1.35 + Math.sin(s.t * 3) * 0.06; f2 = 0.12; b1 = 1.25 + Math.sin(s.t * 3 + 1) * 0.06; b2 = 0.12; }
  if (w === 'bow') { f1 = 1.4; f2 = 0.08; b1 = BOW_A[0]; b2 = bowArm(BOW_A[0], BOW_A[1], BOW_A[2])[1]; }
  if (w === 'staff' || w === 'spear') { f1 = 0.45; f2 = 1.05; wOff = 2.9; }
  if (w === 'great') { f1 = 0.55; f2 = 0.9; wOff = 2.5; }
  if (L.shield) { b1 = 0.85; b2 = 0.75; }
  if (s.atk > 0) {
    const k = 1 - s.atk;
    if (w === 'bow') { const bp = bowPose(k); b1 = bp[0]; b2 = bp[1]; f1 = 1.4 + bp[2]; }
    else { const P = atkPose(w, k, [f1, f2, wOff], !!L.shield, b1, b2); f1 = P[0]; f2 = P[1]; wOff = P[2]; b1 = P[3]; b2 = P[4]; }
  }
  if (s.hit > 0) { const h = Math.sin(s.hit * Math.PI); f1 -= h * 0.9; f2 += h * 0.5; b1 -= h * 1.1; b2 += h * 0.4; }
  if (s.cast > 0) { // 施法：快速向前推出，再缓缓收回
    const e = castEnv(1 - s.cast); f1 = lerp(f1, 1.8, e); f2 = lerp(f2, 0.1, e); b1 = lerp(b1, 1.45, e * 0.9); b2 = lerp(b2, -0.35, e * 0.9);
    if (w === 'staff' || w === 'spear') wOff = lerp(wOff, 0.6, e); else if (w === 'wand') wOff = lerp(wOff, -0.1, e);
  }
  return { front: [f1, f2, wOff], back: [b1, b2, 0] };
}
// 拉弓动作：k 0→0.5 拉满弓（后手从弦位拉到脸侧），0.5 放箭（手向后甩），之后收回待机姿势
function bowArm(a1, tx, ty) { // 肘部角度给定，前臂指向目标点
  const ex = 0.2 + Math.sin(a1) * UAL, ey = SHY + 0.6 + Math.cos(a1) * UAL;
  return [a1, Math.atan2(tx - ex, ty - ey) - a1];
}
const BOW_A = [0.95, 16.6, -40.4], BOW_F = [-1.75, 0.2, -43.8], BOW_K = [-1.9, -3.2, -45.2]; // 搭弦 / 满弓 / 放箭后
function bowPose(k) {
  const ease = u => 1 - (1 - u) * (1 - u), mix = (P, Q, e) => bowArm(lerp(P[0], Q[0], e), lerp(P[1], Q[1], e), lerp(P[2], Q[2], e));
  if (k < 0.5) { const e = ease(k / 0.5), r = mix(BOW_A, BOW_F, e); return [r[0], r[1], e * 0.1]; }
  if (k < 0.6) { const r = mix(BOW_F, BOW_K, (k - 0.5) / 0.1); return [r[0], r[1], 0.1]; }
  const e = (k - 0.6) / 0.4, r = mix(BOW_K, BOW_A, e * e * (3 - 2 * e)); return [r[0], r[1], 0.1 * (1 - e)];
}
// ---------- 近战攻击动作 ----------
// 劈砍（剑斧锤等）：0→0.4 高举蓄力，0.4→0.54 猛劈，停顿，0.7 后收回；命中点约 0.5
// 突刺（匕首 / 法杖 / 魔杖 / 长矛）：0→0.35 回收蓄力，0.35→0.48 刺出，停顿后收回
const ATK_STAB = { dagger: 1, staff: 1, wand: 1, spear: 1 };
const WLEN = { sword: 18, great: 28, dagger: 9.5, axe: 18, mace: 16, club: 18, spear: 26, staff: 19, wand: 10 };
const smst = u => u * u * (3 - 2 * u);
function castEnv(k) { return k < 0.22 ? smst(k / 0.22) : k < 0.4 ? 1 : 1 - smst((k - 0.4) / 0.6); }
function atkStrike(k, stab) { // 出手后的力度包络（0→1→0）
  const a = stab ? 0.33 : 0.38, b = stab ? 0.46 : 0.5;
  return k < a ? 0 : k < b ? smst((k - a) / (b - a)) : k < 0.7 ? 1 : 1 - smst((k - 0.7) / 0.3);
}
function atkPose(w, k, rest, shield, b1, b2) {
  const stab = !!ATK_STAB[w], mix = (P, Q, e) => [lerp(P[0], Q[0], e), lerp(P[1], Q[1], e), lerp(P[2], Q[2], e)];
  let c1, c2, k1, k2;
  if (stab) { c1 = w === 'dagger' ? [0.1, 2.05, -0.55] : [0.5, 1.3, -0.25]; c2 = [1.58, 0.02, 0.02]; k1 = 0.35; k2 = 0.48; }
  else { c1 = [3.55, 0.8, 0.35]; c2 = [0.9, 0.15, 0.6]; k1 = 0.4; k2 = 0.54; } // 劈砍从头后上方越过头顶向前下方
  let F;
  if (k < k1) F = mix(rest, c1, smst(k / k1));
  else if (k < k2) { const e = (k - k1) / (k2 - k1); F = mix(c1, c2, e * e); }
  else if (k < 0.7) F = mix(c2, [c2[0] - 0.08, c2[1] + 0.05, c2[2]], (k - k2) / (0.7 - k2));
  else F = mix([c2[0] - 0.08, c2[1] + 0.05, c2[2]], rest, smst((k - 0.7) / 0.3));
  const g = shield ? 0 : atkStrike(k, stab); // 没有盾时，副手向后摆保持平衡
  return [F[0], F[1], F[2], lerp(b1, -0.6, g), lerp(b2, 0.6, g)];
}
function atkBody(w, k) { // [前倾, 前冲距离]
  if (w === 'bow') return [0, 0];
  const stab = !!ATK_STAB[w], back = stab ? -0.06 : -0.11, fwd = stab ? 0.15 : 0.24, k1 = stab ? 0.35 : 0.4, k2 = stab ? 0.48 : 0.54;
  const lean = k < k1 ? back * smst(k / k1) : k < k2 ? lerp(back, fwd, (k - k1) / (k2 - k1)) : k < 0.7 ? fwd : fwd * (1 - smst((k - 0.7) / 0.3));
  return [lean, atkStrike(k, stab) * (stab ? 3.4 : 2.6)];
}
// 武器拖影：取最近一小段时间里武器尖端的轨迹
function atkTrail(L, s) {
  const w = L.weapon, len = WLEN[w]; if (!len || w === 'bow') return null;
  const stab = !!ATK_STAB[w], k = 1 - s.atk, a = stab ? 0.35 : 0.4, b = stab ? 0.62 : 0.7;
  if (k < a + 0.02 || k > b) return null;
  const k0 = Math.max(a, k - (stab ? 0.12 : 0.2)), pts = [];
  for (let i = 0; i <= 6; i++) {
    const kk = lerp(k0, k, i / 6), ap = armPose(L, Object.assign({}, s, { atk: 1 - kk })), J = armJoints(L, ap.front, 1);
    const wd = ap.front[0] + ap.front[1] + ap.front[2], wx = Math.sin(wd) * VC, wy = Math.cos(wd) + Math.sin(wd) * VS * 0.5, ws = Math.max(0.3, Math.hypot(wx, wy)) / (Math.hypot(wx, wy) || 1);
    pts.push([J.H[0] + wx * ws * len, J.H[1] + wy * ws * len, J.H[0] + wx * ws * len * (stab ? 0.35 : 0.66), J.H[1] + wy * ws * len * (stab ? 0.35 : 0.66)]);
  }
  return { pts, fade: k > b - 0.12 ? (b - k) / 0.12 : 1, c: L.wglow ? (L.wcol || '#fff0c0') : '#fff4e0' };
}
function drawWTrail(c, tr) {
  const P = tr.pts, n = P.length; c.save(); c.globalCompositeOperation = 'lighter';
  for (let i = 1; i < n; i++) {
    const A = P[i - 1], B = P[i], al = Math.pow(i / n, 1.6) * 0.5 * tr.fade;
    c.beginPath(); c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(B[2], B[3]); c.lineTo(A[2], A[3]); c.closePath(); c.fillStyle = col(tr.c, 0, al); c.fill();
  }
  c.strokeStyle = col(tr.c, 40, 0.8 * tr.fade); c.lineWidth = 0.8; c.beginPath(); c.moveTo(P[0][0], P[0][1]); for (let i = 1; i < n; i++) c.lineTo(P[i][0], P[i][1]); c.stroke();
  c.restore();
}
function armGeo(L, ang, front) {
  const b = L.bulk || 1, sx = front ? 1.6 * b : -2.8 * b, sy = SHY + 0.6;
  const [a1, a2] = ang;
  const ex = sx + Math.sin(a1) * UAL, ey = sy + Math.cos(a1) * UAL;
  const hx = ex + Math.sin(a1 + a2) * FAL, hy = ey + Math.cos(a1 + a2) * FAL;
  return { sx, sy, ex, ey, hx, hy };
}


function drawPauldron(c, L, x, y, far) {
  const b = L.bulk || 1, m = shade(L.metal || '#999999', far ? -40 : 0);
  if (L.bonePads) {
    c.beginPath(); c.ellipse(x, y, 3.6 * b, 2.8, 0.1, 0, 6.283); pathFill(c, shadeG(c, x, y, 4, m, 40, -70));
    for (let i = 0; i < 3; i++) { const sx = x - 2.4 + i * 2.4; c.beginPath(); c.moveTo(sx - 0.8, y - 1.6); c.quadraticCurveTo(sx - 1.6, y - 4.8, sx - 0.4, y - 6.4 + i * 0.6); c.lineTo(sx + 0.8, y - 1.8); pathFill(c, shadeG(c, sx, y - 4, 2, '#e8e0c8'), 0.3); }
    fdot(c, x + 0.6, y + 0.2, 1.3, '#d8d0b8'); fdot(c, x + 1.1, y, 0.35, '#000'); fdot(c, x + 0.1, y, 0.35, '#000');
    return;
  }
  for (let i = 2; i >= 0; i--) {
    const yy = y + 1.7 + i * 1.7, w = (4.3 - i * 0.4) * b * (1 - 0.14 * Math.abs(VS));
    c.beginPath(); c.moveTo(x - w, yy + 1.6); c.quadraticCurveTo(x - w * 0.95, yy - 3.6, x + 0.3, yy - 4.1); c.quadraticCurveTo(x + w * 0.98, yy - 3.4, x + w, yy + 1.4); c.quadraticCurveTo(x, yy + 0.2, x - w, yy + 1.6); c.closePath();
    pathFill(c, metalF(c, x, yy - 1.5, w, shade(m, -i * 10)), 0.5);
    c.strokeStyle = col(m, 90, 0.5); c.lineWidth = 0.4; c.beginPath(); c.moveTo(x - w * 0.8, yy - 1.4); c.quadraticCurveTo(x - 0.5, yy - 3.8, x + w * 0.7, yy - 2.4); c.stroke();
  }
  if (L.spikes) { c.beginPath(); c.moveTo(x - 1.4, y - 1.9); c.lineTo(x - 0.6, y - 7.3); c.lineTo(x + 1, y - 2.1); pathFill(c, metalF(c, x, y - 6, 2, m), 0.3); }
  else fdot(c, x + 0.4, y + 0.3, 0.5, shade(m, 100));
}

// ---------- 武器与盾 ----------
function drawWeapon(c, L, s, hx, hy, ang, k) {
  const w = L.weapon, m = L.wcol || '#b8bcc8';
  c.save(); c.translate(hx, hy);
  if (w === 'bow') { const bsx = Math.abs(VC) < 0.25 ? (VC < 0 ? -0.25 : 0.25) : VC; c.scale(bsx, 1);
    const bk = s.atk > 0 ? 1 - s.atk : -1, drawn = bk >= 0 && bk < 0.5 && s._bh;
    const nx = drawn ? (s._bh[0] - hx) / bsx : -1.8, ny = drawn ? s._bh[1] - hy : 0;
    const bc = L.wcol && L.wcol !== '#b8bcc8' ? shade(L.wcol, -40) : '#6a4420';
    c.beginPath(); c.moveTo(-1.6, -15); c.quadraticCurveTo(1, -14, 2.6, -10); c.quadraticCurveTo(5, -4, 3.6, 0); c.quadraticCurveTo(5, 4, 2.6, 10); c.quadraticCurveTo(1, 14, -1.6, 15);
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 2.6; c.stroke(); c.strokeStyle = bc; c.lineWidth = 1.7; c.stroke(); c.strokeStyle = col(bc, 70, 0.6); c.lineWidth = 0.5; c.stroke();
    c.fillStyle = '#2a1a0e'; c.fillRect(2.6, -1.8, 2, 3.6);
    c.strokeStyle = 'rgba(235,230,215,0.85)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-1.6, -15); c.lineTo(nx, ny); c.lineTo(-1.6, 15); c.stroke();
    if (drawn) { // 搭在弦上的箭：从搭箭点穿过弓把
      const gx = 3.6 - nx, gy = -ny, gl = Math.hypot(gx, gy) || 1, ux = gx / gl, uy = gy / gl, Lr = gl + 5, tx = nx + ux * Lr, ty = ny + uy * Lr;
      c.strokeStyle = '#8a6a40'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(nx, ny); c.lineTo(tx, ty); c.stroke();
      poly(c, [[tx - ux * 2.5 - uy, ty - uy * 2.5 + ux], [tx, ty], [tx - ux * 2.5 + uy, ty - uy * 2.5 - ux]], '#d0d0d8');
      poly(c, [[nx, ny], [nx - ux * 2.2 - uy * 1.3, ny - uy * 2.2 + ux * 1.3], [nx + ux * 1.2, ny + uy * 1.2], [nx - ux * 2.2 + uy * 1.3, ny - uy * 2.2 - ux * 1.3]], '#e8e0d0');
    }
    c.restore(); return;
  }
  c.rotate(ang); c.scale(Math.max(0.3, k), 1);
  const mg = (y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, shade(m, 40)); g.addColorStop(0.3, shade(m, 110)); g.addColorStop(0.5, m); g.addColorStop(1, shade(m, -65)); return g; };
  const grip = (x0, x1, r) => { seg(c, x0, 0, x1, 0, r, r, '#3a2414'); c.strokeStyle = 'rgba(200,170,120,0.45)'; c.lineWidth = 0.35; for (let x = x0 + 0.4; x < x1; x += 1.1) { c.beginPath(); c.moveTo(x, -r); c.lineTo(x + 0.7, r); c.stroke(); } };
  switch (w) {
    case 'sword': case 'great': case 'dagger': {
      const len = w === 'great' ? 28 : w === 'dagger' ? 9.5 : 18, wd = w === 'great' ? 1.9 : w === 'dagger' ? 1.1 : 1.35, gl = w === 'great' ? 6 : 3.4;
      grip(-gl, 0.8, 0.85); fdot(c, -gl - 0.9, 0, 1.15, '#c8a850'); fdot(c, -gl - 1.1, -0.3, 0.4, '#fff0b0');
      c.beginPath(); c.moveTo(0.8, -3.8 * wd / 1.35); c.quadraticCurveTo(2.4, -2, 1.8, 0); c.quadraticCurveTo(2.4, 2, 0.8, 3.8 * wd / 1.35); c.lineTo(2.2, 3.4 * wd / 1.35); c.quadraticCurveTo(3, 0, 2.2, -3.4 * wd / 1.35); c.closePath(); pathFill(c, lg(c, 0, -4, 0, 4, ['#f8e8a0', '#b08830', '#4a3410']), 0.35);
      poly(c, [[2.4, -wd], [len - 2.6, -wd * 0.82], [len, 0], [len - 2.6, wd * 0.82], [2.4, wd]], mg(-wd, wd), 'rgba(0,0,0,0.5)', 0.4);
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(3.4, 0); c.lineTo(len * 0.72, 0); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(3, -wd * 0.7); c.lineTo(len - 2.4, -wd * 0.5); c.stroke();
      if (L.wglow) { c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(m, 0, 0.32); c.lineWidth = wd * 3.4; c.beginPath(); c.moveTo(3, 0); c.lineTo(len, 0); c.stroke(); }
      break;
    }
    case 'axe': {
      seg(c, -4, 0, 16, 0, 0.95, 0.85, '#6a4426'); grip(-4, 1.5, 1);
      c.beginPath(); c.moveTo(11, -0.9); c.lineTo(12.6, -2.6); c.quadraticCurveTo(15.8, -5.2, 17.6, -9); c.quadraticCurveTo(19.4, -2.5, 17.8, 3.8); c.quadraticCurveTo(15.2, 1.6, 12.8, 1.2); c.lineTo(11, 1); c.closePath();
      pathFill(c, mg(-9, 4), 0.45);
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 0.45; c.beginPath(); c.moveTo(17.4, -8.4); c.quadraticCurveTo(19, -2.5, 17.6, 3.2); c.stroke();
      poly(c, [[11, -0.8], [8.4, -2.6], [9.8, 0], [11, 0.8]], mg(-3, 1), 'rgba(0,0,0,0.5)', 0.3);
      break;
    }
    case 'mace': {
      seg(c, -4, 0, 12, 0, 0.9, 0.9, '#4a3018'); grip(-4, 1, 1);
      for (let i = 0; i < 6; i++) { const aa = i / 6 * 6.283; poly(c, [[13.5 + Math.cos(aa) * 1.8, Math.sin(aa) * 1.8], [13.5 + Math.cos(aa + 0.28) * 4.6, Math.sin(aa + 0.28) * 4.6], [13.5 + Math.cos(aa + 0.56) * 1.8, Math.sin(aa + 0.56) * 1.8]], shade(m, -10 + (i % 2) * 30), 'rgba(0,0,0,0.45)', 0.3); }
      c.beginPath(); c.arc(13.5, 0, 2.6, 0, 6.283); pathFill(c, rg(c, 12.6, -1, 0.3, 3, [shade(m, 100), m, shade(m, -60)]), 0.4);
      break;
    }
    case 'club': {
      c.beginPath(); c.moveTo(-3, -1); c.quadraticCurveTo(8, -1.8, 14, -3.4); c.quadraticCurveTo(18.4, -2.6, 18, 0.6); c.quadraticCurveTo(17, 3.6, 13.6, 3); c.quadraticCurveTo(7, 1.6, -3, 1); c.closePath();
      pathFill(c, lg(c, 0, -3, 0, 3, ['#a88a60', '#6a4a2a', '#2e1c0c']), 0.5);
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 0.4; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(8 + i * 2.6, (i % 2) - 0.5, 0.8, 0, 6.283); c.stroke(); }
      for (const [x, y] of [[13, -3.2], [16, -2.6], [17.6, 0.6], [14.6, 2.8]]) poly(c, [[x - 0.6, y], [x, y + (y < 0 ? -1.8 : 1.8)], [x + 0.6, y]], '#b8b8c0');
      break;
    }
    case 'spear': {
      seg(c, -13, 0, 19, 0, 0.8, 0.75, '#6a4a28');
      c.beginPath(); c.moveTo(18.4, -1.8); c.quadraticCurveTo(22, -2.2, 26, 0); c.quadraticCurveTo(22, 2.2, 18.4, 1.8); c.closePath(); pathFill(c, mg(-2, 2), 0.35);
      c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(19, 0); c.lineTo(25, 0); c.stroke();
      c.strokeStyle = '#a02018'; c.lineWidth = 0.6; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(18, 0); c.quadraticCurveTo(16.6, 2 + i, 15.2 + i * 0.3, 3.6 + i * 0.6); c.stroke(); }
      break;
    }
    case 'staff': {
      c.beginPath(); c.moveTo(-15, -0.8); for (let x = -15; x <= 19; x += 2.5) c.lineTo(x, -0.95 + Math.sin(x * 0.9) * 0.3); for (let x = 19; x >= -15; x -= 2.5) c.lineTo(x, 0.95 + Math.sin(x * 1.3) * 0.3); c.closePath();
      pathFill(c, lg(c, 0, -1.2, 0, 1.2, ['#a07850', '#5a3a1e', '#2a180a']), 0.4);
      c.fillStyle = '#c0a060'; c.fillRect(-1, -1.15, 1.2, 2.3); c.fillRect(15, -1.15, 1.2, 2.3);
      if (L.staffTop === 'skull') { c.beginPath(); c.ellipse(21.4, 0, 3, 2.7, 0, 0, 6.283); pathFill(c, rg(c, 20.6, -1, 0.3, 3.4, ['#f8f0dc', '#c8c0a0', '#6a6450']), 0.4); fdot(c, 22.4, -1, 0.7, '#100808'); fdot(c, 22.4, 1, 0.7, '#100808'); c.fillStyle = '#d8d0b8'; c.fillRect(23.4, -0.8, 0.9, 1.6); }
      else { c.strokeStyle = '#3a2412'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(18, -2.6); c.quadraticCurveTo(21.6, -3.8, 23, 0); c.quadraticCurveTo(21.6, 3.8, 18, 2.6); c.stroke(); const gc = L.glow || '#9cf'; c.beginPath(); c.moveTo(19.4, 0); c.lineTo(21, -1.6); c.lineTo(22.6, 0); c.lineTo(21, 1.6); c.closePath(); pathFill(c, lg(c, 19, -2, 23, 2, ['#ffffff', col(gc, 0, 1), col(gc, -80, 1)]), 0.3); }
      const gc = L.glow || '#9cf'; c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, 21, 0, 0, 7.5, [col(gc, 60, 0.85), col(gc, 0, 0.3), col(gc, 0, 0)]); c.beginPath(); c.arc(21, 0, 7.5 + Math.sin(s.t * 6) * 0.8, 0, 6.283); c.fill();
      break;
    }
    case 'wand': {
      seg(c, -2, 0, 10, 0, 0.75, 0.5, '#d8d0b8'); c.fillStyle = '#a08850'; c.fillRect(-0.5, -0.9, 1, 1.8); c.fillRect(8.8, -0.8, 0.9, 1.6);
      const gc = L.glow || '#c8f'; fdot(c, 10.8, 0, 1.2, col(gc, 60, 1)); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, 10.8, 0, 0, 5, [col(gc, 80, 1), col(gc, 0, 0.4), col(gc, 0, 0)]); c.beginPath(); c.arc(10.8, 0, 5, 0, 6.283); c.fill();
      break;
    }
    case 'claw': for (const y of [-1.6, 0, 1.6]) { c.beginPath(); c.moveTo(0, y * 0.6 - 0.4); c.quadraticCurveTo(4, y * 1.2 - 0.8, 7.6, y * 1.6 + 0.6); c.quadraticCurveTo(4, y * 1.2 + 0.6, 0, y * 0.6 + 0.4); pathFill(c, mg(-1, 1), 0.3); } break;
  }
  c.restore();
}
function drawShield(c, L, x, y, kx, backSide) {
  const sc = backSide ? '#4a3420' : L.shield; c.save(); c.translate(x, y - 1); c.scale(0.82 * kx, 1);
  if (L.shieldShape === 'round') {
    c.beginPath(); c.arc(0, 0, 6.6, 0, 6.283); pathFill(c, shadeG(c, 0, 0, 6.6, sc, 35, -60), 0.6);
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.4; for (let i = -5; i <= 5; i += 2.2) { c.beginPath(); c.moveTo(i, -Math.sqrt(Math.max(0, 43 - i * i))); c.lineTo(i, Math.sqrt(Math.max(0, 43 - i * i))); c.stroke(); }
    c.beginPath(); c.arc(0, 0, 6.6, 0, 6.283); c.strokeStyle = '#8a8a90'; c.lineWidth = 1; c.stroke();
    c.beginPath(); c.arc(0, 0, 2.1, 0, 6.283); pathFill(c, metalF(c, 0, 0, 2.2, '#a0a0a8'), 0.4);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; fdot(c, Math.cos(a) * 5.4, Math.sin(a) * 5.4, 0.35, '#d0d0d8'); }
  } else {
    c.beginPath(); c.moveTo(-5.2, -7.4); c.quadraticCurveTo(0, -9, 5.2, -7.4); c.lineTo(5, 1); c.quadraticCurveTo(3.4, 6.6, 0, 10); c.quadraticCurveTo(-3.4, 6.6, -5, 1); c.closePath();
    pathFill(c, shadeG(c, 0, 0, 9, sc, 40, -62), 0.6);
    c.strokeStyle = '#b8a880'; c.lineWidth = 0.9; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 0.35; c.beginPath(); c.moveTo(-4.4, -6.6); c.quadraticCurveTo(0, -8, 4.4, -6.6); c.stroke();
    c.strokeStyle = L.trim || '#d0b060'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -5.6); c.lineTo(0, 7); c.moveTo(-3.4, -2); c.lineTo(3.4, -2); c.stroke();
    for (const [px, py] of [[-4.4, -6.4], [4.4, -6.4], [-4.2, 1.2], [4.2, 1.2], [0, 8.6]]) fdot(c, px, py, 0.45, '#e0d8c0');
  }
  c.restore();
}


// ---------- 8 方向视角投影 ----------
// 侧视坐标 (x 向前, y 向上为负) + 横向 r（身体右侧为正），按朝向角 θ 投影：
// θ=0 面向屏幕右，θ=π/2 面向镜头，θ=-π/2 背对镜头
let VC = 1, VS = 0;
function setView(th) { VC = Math.cos(th); VS = Math.sin(th); if (Math.abs(VC) < 1e-6) VC = 0; if (Math.abs(VS) < 1e-6) VS = 0; }
function PP(x, y, r) { return [x * VC - r * VS, y + (x * VS + r * VC) * 0.5]; }
function DP(x, r) { return x * VS + r * VC; }
function visA(phi) { return Math.sin(phi) * VC + Math.cos(phi) * VS; } // 方位角表面朝向镜头程度（φ=0 正前方，φ=π/2 右侧）
function segP(c, a, b2, r0, r1, colr, metal) { seg(c, a[0], a[1], b2[0], b2[1], r0, r1, colr, metal); }
function smoothTo(c, pts, start) {
  if (start) c.moveTo(pts[0][0], pts[0][1]); else c.lineTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); }
  const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]);
}
let _scalePat = null;
function scalePattern(c) {
  if (!_scalePat) { const p = mkC(8, 8), g = p.getContext('2d'); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 0.8; for (const [x, y] of [[0, 0], [4, 4], [8, 0], [0, 8], [8, 8]]) { g.beginPath(); g.arc(x, y, 3, 0.2, Math.PI - 0.2); g.stroke(); } _scalePat = p; }
  const pat = c.createPattern(_scalePat, 'repeat'); pat.setTransform(new DOMMatrix().scale(0.25)); return pat;
}

// ---------- 躯干截面 ----------
const TSEC = [[-47.2, 1.7, 2.1, 0.6], [-45.6, 3.3, 5.1, 0.1], [-42.6, 4.7, 6.4, 0.5], [-38.2, 5.4, 6.0, 1.1], [-33.5, 4.6, 5.2, 0.7], [-30, 4.1, 4.8, 0.3], [-26.5, 4.6, 5.6, -0.2], [-24.2, 3.9, 5.1, -0.1]];
function secAt(y, b) {
  if (y <= TSEC[0][0]) return [TSEC[0][1] * b, TSEC[0][2] * b, TSEC[0][3]];
  for (let i = 1; i < TSEC.length; i++) if (y <= TSEC[i][0]) { const A = TSEC[i - 1], B = TSEC[i], k = (y - A[0]) / (B[0] - A[0]); return [lerp(A[1], B[1], k) * b, lerp(A[2], B[2], k) * b, lerp(A[3], B[3], k)]; }
  const l = TSEC[TSEC.length - 1]; return [l[1] * b, l[2] * b, l[3]];
}
function surf(phi, y, b, out = 0) { const [a, w, fo] = secAt(y, b); return PP(fo + (a + out) * Math.cos(phi), y, (w + out) * Math.sin(phi)); }
function torsoOutline(c, b) {
  const Lp = [], Rp = [];
  for (const [y, a0, w0, fo] of TSEC) { const a = a0 * b, w = w0 * b; const hx = Math.sqrt((a * VC) ** 2 + (w * VS) ** 2), cx = fo * VC, cy = y + fo * VS * 0.5; Rp.push([cx + hx, cy]); Lp.push([cx - hx, cy]); }
  const lb = Rp[Rp.length - 1], lb2 = Lp[Lp.length - 1];
  c.beginPath(); smoothTo(c, Rp, true);
  c.quadraticCurveTo((lb[0] + lb2[0]) / 2, lb[1] + 1.6, lb2[0], lb2[1]);
  smoothTo(c, Lp.slice().reverse(), false);
  c.quadraticCurveTo((Lp[0][0] + Rp[0][0]) / 2, Lp[0][1] - 1.2, Rp[0][0], Rp[0][1]);
  c.closePath();
}
// 环绕躯干的条带（只绘制朝向镜头的部分）
function band(c, b, y0, y1, phi0, phi1, fill, ol = 0.4, out = 0.12) {
  const N = 22; let run = [];
  const flush = () => {
    if (run.length >= 2) { c.beginPath(); run.forEach((p, i) => { const q = surf(p, y0, b, out); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }); for (let i = run.length - 1; i >= 0; i--) { const q = surf(run[i], y1, b, out); c.lineTo(q[0], q[1]); } c.closePath(); pathFill(c, typeof fill === 'function' ? fill() : fill, ol); }
    run = [];
  };
  for (let i = 0; i <= N; i++) { const p = lerp(phi0, phi1, i / N); if (visA(p) > -0.04) run.push(p); else flush(); }
  flush();
}
function surfLine(c, pts, w, colr) { c.strokeStyle = colr; c.lineWidth = w; let on = false; c.beginPath(); for (const [p, y, b] of pts) { if (visA(p) > 0.02) { const q = surf(p, y, b, 0.2); on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } else on = false; } c.stroke(); }

// ---------- 腿 ----------
function drawLeg(c, L, g, r, dk) {
  const b = L.bulk || 1;
  const H = PP(g.hx * 0.3, g.hy, r), K = PP(g.kx, g.ky, r), A = PP(g.fx, g.fy, r);
  if (L.t === 'skel') {
    const bc = shade(L.bone, dk); segP(c, H, K, 1.05, 0.85, bc); segP(c, K, A, 0.85, 0.7, bc);
    c.beginPath(); c.arc(K[0], K[1], 1.45, 0, 6.283); pathFill(c, shadeG(c, K[0], K[1], 1.5, bc), 0.3);
    segP(c, PP(g.fx - 1, g.fy + 1, r), PP(g.fx + 3.4, g.fy + 1.6, r), 0.8, 0.6, bc); return;
  }
  const pc = shade(L.pants || L.cloth, dk);
  segP(c, H, K, 3.2 * b, 2.5 * b, pc);
  const shinC = L.zombie && !L.bandage ? shade(L.skin, dk) : pc;
  segP(c, K, A, 2.45 * b, 1.7 * b, shinC);
  if (L.scales) { c.save(); c.fillStyle = scalePattern(c); segP(c, H, K, 3.2 * b, 2.5 * b, 'rgba(0,0,0,0)'); c.fill(); c.restore(); }
  if (L.bandage) { c.strokeStyle = 'rgba(80,60,30,0.55)'; c.lineWidth = 0.5; for (let k = 0.1; k < 1.9; k += 0.22) { const kk = k % 1, P0 = k < 1 ? H : K, P1 = k < 1 ? K : A; const x = lerp(P0[0], P1[0], kk), y = lerp(P0[1], P1[1], kk); c.beginPath(); c.moveTo(x - 2.4 * b, y - 0.4); c.lineTo(x + 2.4 * b, y + 0.6); c.stroke(); } }
  if (L.metal && !L.robe) {
    const m = shade(L.metal, dk);
    segP(c, [lerp(K[0], A[0], 0.12), lerp(K[1], A[1], 0.12)], [lerp(K[0], A[0], 0.78), lerp(K[1], A[1], 0.78)], 2.25 * b, 1.85 * b, m, true);
    const KP = PP(g.kx + 0.8, g.ky - 0.2, r); c.beginPath(); c.ellipse(KP[0], KP[1], 2.5 * b, 2.1 * b, 0, 0, 6.283); pathFill(c, metalF(c, KP[0], KP[1], 2.5, m));
  }
  const tilt = -g.sa * 0.45, toe = [Math.cos(tilt), Math.sin(tilt)];
  if (L.hoof) { segP(c, PP(g.fx - 1, g.fy + 0.8, r), PP(g.fx + toe[0] * 2.6, g.fy + 0.8 + toe[1] * 2.6, r), 1.8 * b, 1.5 * b, shade('#2a1a14', dk)); return; }
  const bc = shade(L.boot || '#3a2818', dk);
  const S0 = [lerp(K[0], A[0], 0.55), lerp(K[1], A[1], 0.55)];
  segP(c, S0, A, 2.3 * b, 2.1 * b, bc);
  segP(c, PP(g.fx - 1.4, g.fy + 1, r), PP(g.fx + toe[0] * 4.2, g.fy + 1 + toe[1] * 4.2, r), 2.1 * b, 1.6 * b, bc);
  c.beginPath(); c.ellipse(S0[0], S0[1], 2.6 * b, 1.1, 0, 0, 6.283); pathFill(c, shade(bc, 25), 0.3);
}

// ---------- 躯干 ----------
function drawTorso(c, L, s) {
  const b = L.bulk || 1, cl = L.cloth, base = L.bare ? L.skin : cl;
  const armN = L.helm === 'helm' && L.metal;
  segP(c, PP(0.4, -45, 0), PP(0.9, -48.8, 0), 2.0 * b, 1.75, armN ? shade(L.metal, -35) : L.skin, !!armN);
  if (armN) { c.fillStyle = mailPattern(c); c.fill(); }
  const ctr = PP(0.6, -37, 0);
  torsoOutline(c, b); pathFill(c, shadeG(c, ctr[0], ctr[1], 12 * b, base, 45, -65), 0.5);
  c.save(); torsoOutline(c, b); c.clip();
  if (L.bare) {
    const ms = col(L.skin, -70, 0.5);
    for (const sd of [-1, 1]) surfLine(c, [[sd * 0.1, -42.4, b], [sd * 0.55, -39.4, b], [sd * 1.15, -40.4, b]], 0.6, ms);
    surfLine(c, [[0, -37, b], [0, -28, b]], 0.55, ms);
    for (const y of [-34, -31.2]) surfLine(c, [[-0.5, y, b], [0, y + 0.5, b], [0.5, y, b]], 0.5, ms);
    if (L.warpaint) for (let i = 0; i < 3; i++) surfLine(c, [[-0.9 + i * 0.45, -43, b], [-0.7 + i * 0.5, -35, b]], 1, col(L.warpaint, 0, 0.75));
    if (L.scales) { c.fillStyle = scalePattern(c); c.fillRect(-12, -50, 24, 28); }
  } else {
    for (const p of [-0.9, 0.9, 2.3]) surfLine(c, [[p, -42, b], [p * 0.85, -35, b], [p, -28, b]], 0.55, col(cl, -60, 0.5));
  }
  if (L.mail) { c.fillStyle = metalF(c, ctr[0], ctr[1], 12, shade(L.metal || '#888', -20)); c.fillRect(-12, -50, 24, 28); c.fillStyle = mailPattern(c); c.fillRect(-12, -50, 24, 28); }
  if (L.bandage) { c.strokeStyle = 'rgba(70,50,20,0.5)'; c.lineWidth = 0.5; for (let y = -46; y < -24; y += 1.9) { c.beginPath(); c.moveTo(-10, y); c.lineTo(10, y - 1.3); c.stroke(); } c.strokeStyle = 'rgba(255,250,230,0.25)'; for (let y = -45.3; y < -24; y += 3.8) { c.beginPath(); c.moveTo(-10, y); c.lineTo(10, y - 1.3); c.stroke(); } }
  if (L.zombie && !L.bandage && visA(0.5) > 0) {
    const W = surf(0.5, -35, b, 0); c.fillStyle = 'rgba(40,10,10,0.7)'; c.beginPath(); c.ellipse(W[0], W[1], 2.4 * Math.max(0.3, visA(0.5)), 3.2, 0.3, 0, 6.283); c.fill();
    c.strokeStyle = '#d8d0b0'; c.lineWidth = 0.5; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(W[0] - 1.5, W[1] - 2 + i * 1.6); c.quadraticCurveTo(W[0], W[1] - 1.4 + i * 1.6, W[0] + 1.5, W[1] - 2.2 + i * 1.6); c.stroke(); }
  }
  if (L.glowBody) { c.save(); c.globalCompositeOperation = 'lighter'; c.shadowColor = L.glowBody; c.shadowBlur = 3; for (const p of [-0.8, 0.2, 2.6]) surfLine(c, [[p, -44, b], [p + 0.3, -39, b], [p - 0.2, -34, b], [p + 0.2, -28, b]], 0.8, L.glowBody); c.restore(); }
  c.restore();
  if (L.metal && !L.robe) {
    const m = L.metal;
    band(c, b, -45.4, -30.8, -Math.PI, Math.PI, () => metalF(c, ctr[0], ctr[1], 10 * b, m), 0.6, 0.25);
    if (visA(0) > 0.05) { c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 0.6; c.beginPath(); const a1 = surf(0, -44.6, b, 0.4), a2 = surf(0, -38, b, 0.5), a3 = surf(0, -31.4, b, 0.4); c.moveTo(a1[0], a1[1]); c.quadraticCurveTo(a2[0], a2[1], a3[0], a3[1]); c.stroke(); }
    for (const p of [-1.2, -0.4, 0.4, 1.2, 2.6, -2.6]) if (visA(p) > 0.1) { const q = surf(p, -31.2, b, 0.3); fdot(c, q[0], q[1], 0.38, shade(m, 80)); }
    for (let i = 0; i < 2; i++) band(c, b, -30.4 + i * 2.6, -28 + i * 2.6, -Math.PI, Math.PI, () => metalF(c, ctr[0], -29, 6, shade(m, -10 - i * 8)), 0.45, 0.3);
  }
  if (armN) { // 护颈：两层弧形甲片，衔接头盔与胸甲
    for (let i = 1; i >= 0; i--) { const q = PP(0.7, -45.9 + i * 1.1, 0), w = (3.5 + i * 0.7) * b, hh = 1.5 + Math.abs(VC) * 0.2;
      c.beginPath(); c.ellipse(q[0], q[1], w * (0.75 + 0.25 * Math.abs(VS)), hh, 0, 0, 6.283); pathFill(c, metalF(c, q[0], q[1] - 0.6, w, shade(L.metal, -6 - i * 10)), 0.5); }
  }
  if (L.fur) {
    const pts = []; for (let p = -Math.PI; p < Math.PI; p += 0.42) pts.push(p);
    pts.sort((p1, p2) => visA(p1) - visA(p2));
    for (const p of pts) { if (visA(p) < -0.25) continue; const q = surf(p, -45.6, b, 0.6); c.beginPath(); c.ellipse(q[0], q[1], 1.9, 1.6, p, 0, 6.283); pathFill(c, shadeG(c, q[0], q[1], 2, Math.round(p * 3) % 2 ? '#c8b898' : '#a89878'), 0); }
  }
  if (L.leather && !L.metal) {
    const pts = []; for (let t = 0; t <= 1.001; t += 0.06) pts.push([lerp(0.8, -2.5, t), lerp(-45.6, -26.6, t), b]);
    surfLine(c, pts, 1.8, '#3e2818'); surfLine(c, pts, 0.5, 'rgba(200,160,110,0.35)');
    for (const [p, y] of pts.filter((_, i) => i % 3 === 1)) if (visA(p) > 0.1) { const q = surf(p, y, b, 0.4); fdot(c, q[0], q[1], 0.36, '#d8c080'); }
  }
  if (L.apron) band(c, b, -43, -12, -0.65, 0.65, () => shadeG(c, ctr[0], -28, 9, L.apron), 0.5, 0.5);
  if (L.tabard) {
    band(c, b, -44.6, -13.5, -0.55, 0.55, () => shadeG(c, ctr[0], -30, 10, L.tabard, 30, -55), 0.5, 0.5);
    const v = visA(0); if (v > 0.15) { const p1 = surf(0, -40, b, 0.6), p2 = surf(0, -32, b, 0.6), q1 = surf(-0.3, -37.6, b, 0.6), q2 = surf(0.3, -37.6, b, 0.6); c.strokeStyle = '#a01010'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.moveTo(q1[0], q1[1]); c.lineTo(q2[0], q2[1]); c.stroke(); }
  }
  if (L.trimGlow) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(L.trimGlow, 0, 0.75); c.lineWidth = 0.7; torsoOutline(c, b); c.stroke(); c.restore(); }
  if (!L.robe || L.sash) {
    const bc = L.sash || '#2e1e10';
    band(c, b, -27.6, -25, -Math.PI, Math.PI, () => shadeG(c, ctr[0], -26, 6, bc), 0.4, 0.35);
    if (!L.sash && visA(0) > 0.15) { const q = surf(0, -26.3, b, 0.5), k = visA(0); c.fillStyle = lg(c, 0, q[1] - 1.7, 0, q[1] + 1.7, ['#f8e090', '#b08830', '#5a4010']); c.fillRect(q[0] - 1.05 * k, q[1] - 1.6, 2.1 * k, 3.2); }
    if (L.sash && visA(0.5) > 0) { const q = surf(0.5, -26, b, 0.5); c.beginPath(); c.moveTo(q[0] - 0.8, q[1]); c.quadraticCurveTo(q[0] + 1, q[1] + 5, q[0] + 0.2, q[1] + 9); c.lineTo(q[0] - 1.2, q[1] + 8.4); c.quadraticCurveTo(q[0] - 0.4, q[1] + 5, q[0] - 1.8, q[1] + 0.4); pathFill(c, shadeG(c, q[0], q[1] + 4, 4, bc), 0.3); }
    if (visA(-2) > 0.05) { const q = surf(-2, -25.8, b, 0.9), k = Math.max(0.35, visA(-2)); c.beginPath(); c.rect(q[0] - 1.2 * k, q[1] - 1.8, 2.4 * k, 3.8); pathFill(c, shadeG(c, q[0], q[1], 3, '#5a3a20'), 0.35); }
  }
  if (L.metal && !L.robe) band(c, b, -25.2, -19.4, -1.35, 1.35, () => metalF(c, ctr[0], -22, 5, shade(L.metal, -8)), 0.45, 0.6);
  if (L.robe) drawRobeTop(c, L, s);
}
function drawRobeTop(c, L, s) {
  const b = L.bulk || 1;
  if (L.mantle) band(c, b, -46, -37, -Math.PI, Math.PI, () => shadeG(c, 0, -41, 8, L.mantle), 0.5, 0.7);
  if (L.trim) {
    surfLine(c, [[-0.6, -46, b], [-0.25, -42, b], [0, -38, b], [0.15, -31, b]], 0.9, L.trim);
    surfLine(c, [[0.6, -46, b], [0.25, -42, b], [0.02, -38, b]], 0.9, L.trim);
    band(c, b, -27.6, -26.2, -Math.PI, Math.PI, L.trim, 0, 0.3);
  }
  if (L.tribal) for (let i = 0; i < 6; i++) { const p = -0.9 + i * 0.36; if (visA(p) < 0.1) continue; const q = surf(p, -44.6, b, 0.4); c.fillStyle = '#e8e0c8'; c.beginPath(); c.moveTo(q[0] - 0.5, q[1]); c.lineTo(q[0], q[1] + 2.2); c.lineTo(q[0] + 0.5, q[1]); c.fill(); }
}
// 长袍下摆：腰部截面 → 下摆截面
function drawRobe(c, L, s) {
  const b = L.bulk || 1, cl = L.cloth, ghost = L.t === 'ghost';
  const sway = s.moving ? Math.sin(s.walk) * 1.6 : Math.sin(s.t * 1.5) * 0.4;
  const yb = ghost ? -4 : -0.4;
  const top = (p) => PP(0.2 + 4.6 * b * Math.cos(p), -28, 5.4 * b * Math.sin(p));
  const hem = (p, up = 0) => { const wv = (L.tatter || ghost) ? (Math.round(p * 4) % 2 ? (ghost ? 3.5 + Math.sin(s.t * 4 + p * 3) * 1.6 : 2) : 0) : 0; return PP(0.4 + sway + 7.6 * b * Math.cos(p), yb - up - wv, 8.4 * b * Math.sin(p)); };
  const th = Math.atan2(VS, VC), p0 = -th, p1 = Math.PI - th, N = 16;
  const path = () => { c.beginPath(); const t0 = top(p0); c.moveTo(t0[0], t0[1]); for (let i = 0; i <= N; i++) { const q = hem(lerp(p0, p1, i / N)); c.lineTo(q[0], q[1]); } const t1 = top(p1); c.lineTo(t1[0], t1[1]); for (let i = N; i >= 0; i--) { const q = top(lerp(p0, p1, i / N)); c.lineTo(q[0], q[1]); } c.closePath(); };
  const cc = PP(0.3, -16, 0);
  path(); pathFill(c, shadeG(c, cc[0], cc[1], 13 * b, cl, 38, -62), 0.5);
  c.save(); path(); c.clip();
  for (let i = 1; i < 7; i++) { const p = lerp(p0, p1, i / 7), a = top(p), q = hem(p); c.strokeStyle = col(cl, -65, 0.5); c.lineWidth = 0.9; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(q[0], q[1]); c.stroke(); c.strokeStyle = col(cl, 45, 0.25); c.lineWidth = 0.6; c.beginPath(); c.moveTo(a[0] + 0.9, a[1]); c.lineTo(q[0] + 1, q[1]); c.stroke(); }
  if (ghost) { c.fillStyle = lg(c, 0, -16, 0, yb, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.6)']); c.fillRect(-14, -30, 28, 34); }
  if (L.trim && !ghost) {
    c.beginPath(); for (let i = 0; i <= N; i++) { const q = hem(lerp(p0, p1, i / N), 2.2); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } for (let i = N; i >= 0; i--) { const q = hem(lerp(p0, p1, i / N), 0); c.lineTo(q[0], q[1]); } c.closePath(); c.fillStyle = L.trim; c.fill();
    if (visA(0) > 0.05) { const a = top(0), q = hem(0); c.strokeStyle = L.trim; c.lineWidth = 0.9; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(q[0], q[1]); c.stroke(); }
  }
  c.restore();
}

// ---------- 头部（球面放置五官） ----------
const HX = 1.0, HY = -51.8, HR = 4.1;
function headPt(phi, e, out = 0) { const R = HR + out; return PP(HX + R * Math.cos(e) * Math.cos(phi), HY - R * Math.sin(e) * 1.05, R * Math.cos(e) * Math.sin(phi)); }
function drawHorn(c, L, side, hn, big) {
  const k = big ? 1 : 0.75;
  const B1 = headPt(side * 1.25, 0.55, -0.3), B2 = headPt(side * 1.6, 0.35, -0.3);
  const T = PP(HX - 2 * k, HY - 9 * k, side * (HR + 5.5 * k)), C = PP(HX + 0.5, HY - 4 * k, side * (HR + 4 * k));
  c.beginPath(); c.moveTo(B1[0], B1[1]); c.quadraticCurveTo(C[0], C[1] - 1.4, T[0], T[1]); c.quadraticCurveTo(C[0], C[1] + 1, B2[0], B2[1]); c.closePath();
  pathFill(c, lg(c, T[0], T[1], B1[0], B1[1], ['#fff8e8', hn, shade(hn, -65)]), 0.45);
}
function drawHead(c, L, s) {
  const skull = L.t === 'skel' || L.skull, sk = skull ? (L.bone || '#d8d0b8') : L.skin;
  const covered = L.helm === 'helm' || L.helm === 'hood' || L.helm === 'turban';
  const C = PP(HX, HY, 0), v = (1 + VS) / 2, fx = HR * (1 - v) * Math.sign(VC || 0) * 1.0, frx = HR * v * 1.05;
  const faceVis = VS > -0.75;
  const faceRegion = () => { c.beginPath(); c.ellipse(C[0] + fx, C[1] + 0.6, Math.max(0.01, frx), HR * 0.95, 0, 0, 6.283); };
  const headPath = () => { c.beginPath(); c.ellipse(C[0], C[1], HR * 0.96, HR * 1.06, 0, 0, 6.283); };
  // 远侧的角
  if (L.horns && L.helm !== 'horned') for (const sd of [-1, 1]) if (DP(0, sd) < 0) drawHorn(c, L, sd, L.horns, false);
  if (L.helm === 'horned') for (const sd of [-1, 1]) if (DP(0, sd) < 0) drawHorn(c, L, sd, L.horns || '#e0d4b8', true);
  if (L.plume && L.helm === 'helm' && VS > 0) drawPlume(c, L);
  // 下颌（面向远离时在头后）
  const J = PP(HX + HR * 0.55, HY + 2.7, 0);
  const jaw = () => { const hm = L.helm === 'helm'; c.beginPath(); c.ellipse(J[0], J[1] + (hm ? 0.3 : 0), 2.3 + 0.5 * Math.abs(VS) + (hm ? 0.4 : 0), hm ? 2.2 : 1.9, 0, 0, 6.283); pathFill(c, hm ? metalF(c, J[0], J[1], 3, shade(L.hcol || L.cloth, -15)) : shadeG(c, J[0], J[1], 3, shade(sk, -6), 30, -55), 0.4); };
  if (!faceVis || VS < -0.3) jaw();
  headPath(); pathFill(c, shadeG(c, C[0], C[1] - 1, 4.8, (L.hair && !covered && !skull) ? L.hair : sk, 40, -60), 0.5);
  if (L.hair && !covered && !skull && faceVis) {
    c.save(); headPath(); c.clip(); faceRegion(); c.rect(C[0] - 10, C[1] - HR * 0.45, 20, 20); c.restore();
    c.save(); headPath(); c.clip(); c.beginPath(); c.rect(C[0] - 10, C[1] - HR * 0.42, 20, 20); c.clip(); faceRegion(); c.fillStyle = shadeG(c, C[0] + fx, C[1], 4.5, sk, 35, -55); c.fill(); c.restore();
  }
  if (L.hair && !covered && !skull) { c.strokeStyle = col(L.hair, 60, 0.35); c.lineWidth = 0.35; for (let i = 0; i < 5; i++) { const a = headPt(Math.PI + (i - 2) * 0.5, 1.1), b2 = headPt(Math.PI + (i - 2) * 0.55, -0.1, 0.1); c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo((a[0] + b2[0]) / 2 + 0.5, (a[1] + b2[1]) / 2, b2[0], b2[1]); c.stroke(); } }
  if (faceVis && VS >= -0.3) jaw();
  // 耳
  if (!skull) for (const sd of [-1, 1]) { const vv = DP(0, sd); if (vv < -0.2 || covered) continue; const E = headPt(sd * Math.PI / 2, -0.05, -0.2); c.beginPath(); c.ellipse(E[0], E[1], 0.95 * Math.max(0.3, Math.abs(VS * 0.5 + 0.3)), 1.5, 0, 0, 6.283); pathFill(c, shade(sk, -25), 0.3); if (L.ears) { const T = PP(HX - 2, HY - 2.6, sd * (HR + 3.4)); c.beginPath(); c.moveTo(E[0], E[1] - 1); c.lineTo(T[0], T[1]); c.lineTo(E[0], E[1] + 1.2); c.closePath(); pathFill(c, shade(sk, -10), 0.3); } }
  // 五官
  if (faceVis) {
    if (L.snout) {
      const S0 = headPt(0, -0.2, -1.5), S1 = PP(HX + HR + 5, HY + 0.6, 0);
      segP(c, S0, S1, 2.7, 1.3, sk); const J1 = PP(HX + HR + 4.2, HY + 2.2, 0); segP(c, headPt(0, -0.5, -1.5), J1, 2.0, 0.9, shade(sk, -15));
      c.fillStyle = '#fff'; for (let k = 0.3; k < 0.95; k += 0.16) { const x = lerp(S0[0], S1[0], k), y = lerp(S0[1], S1[1], k) + 1.6; c.beginPath(); c.moveTo(x - 0.3, y); c.lineTo(x, y + 0.8); c.lineTo(x + 0.3, y); c.fill(); }
      fdot(c, S1[0], S1[1] - 0.4, 0.35, '#000');
    } else if (!skull && L.helm !== 'helm') {
      const N = headPt(0, -0.12, 0.55); if (VS > -0.2) { c.beginPath(); c.ellipse(N[0], N[1], 0.7 + 0.2 * Math.abs(VC), 1.0, 0, 0, 6.283); pathFill(c, shadeG(c, N[0], N[1], 1.2, shade(sk, 8), 40, -40), 0.3); }
      const M1 = headPt(-0.25, -0.5, 0.1), M2 = headPt(0.25, -0.5, 0.1); if (VS > -0.1) { c.strokeStyle = col(sk, -70, 0.6); c.lineWidth = 0.4; c.beginPath(); c.moveTo(M1[0], M1[1]); c.lineTo(M2[0], M2[1]); c.stroke(); }
    }
    for (const sd of [-1, 1]) {
      const p = sd * 0.42, vv = visA(p); if (vv < 0.18) continue;
      const E = headPt(p, 0.08, 0.05), k = Math.min(1, vv * 1.3);
      if (skull) { c.fillStyle = '#0a0606'; c.beginPath(); c.ellipse(E[0], E[1], 1.25 * k + 0.2, 1.15, 0, 0, 6.283); c.fill(); continue; }
      if (L.helm === 'helm') continue;
      c.strokeStyle = col(sk, -80, 0.7); c.lineWidth = 0.45; c.beginPath(); c.moveTo(E[0] - 1 * k, E[1] - 1); c.lineTo(E[0] + 1 * k, E[1] - 1.1); c.stroke();
      c.fillStyle = L.zombie ? '#1a1008' : '#f0e8e0'; c.beginPath(); c.ellipse(E[0], E[1], 0.75 * k, 0.48, 0, 0, 6.283); c.fill();
      fdot(c, E[0] + 0.25 * VC * k, E[1], 0.34, L.zombie ? '#ffee40' : '#2a1a10');
    }
    if (skull && VS > -0.2) { const N = headPt(0, -0.25, 0); c.fillStyle = '#0a0606'; c.beginPath(); c.moveTo(N[0], N[1] - 0.6); c.lineTo(N[0] + 0.5, N[1] + 0.6); c.lineTo(N[0] - 0.5, N[1] + 0.6); c.fill(); c.strokeStyle = '#2a2420'; c.lineWidth = 0.35; for (let p = -0.5; p <= 0.5; p += 0.2) { if (visA(p) < 0) continue; const a = headPt(p, -0.52, 0.1); c.beginPath(); c.moveTo(a[0], a[1] - 0.5); c.lineTo(a[0], a[1] + 0.5); c.stroke(); } }
    if (L.beard && !skull && VS > -0.4) { const B = PP(HX + HR * 0.6, HY + 4, 0), w = 2.2 + 1.4 * Math.abs(VS); c.beginPath(); c.moveTo(B[0] - w, B[1] - 2.2); c.quadraticCurveTo(B[0] - w * 0.8, B[1] + 3, B[0], B[1] + 4.2); c.quadraticCurveTo(B[0] + w * 0.8, B[1] + 3, B[0] + w, B[1] - 2.2); c.quadraticCurveTo(B[0], B[1] - 0.6, B[0] - w, B[1] - 2.2); pathFill(c, shadeG(c, B[0], B[1], 3.5, L.beard, 40, -45), 0.4); c.strokeStyle = col(L.beard, -50, 0.5); c.lineWidth = 0.3; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(B[0] + i * w * 0.3, B[1] - 1); c.lineTo(B[0] + i * w * 0.25, B[1] + 2.6 - Math.abs(i) * 0.6); c.stroke(); } }
  }
  const hc = L.hcol || L.cloth;
  switch (L.helm) {
    case 'helm': {
      c.beginPath(); c.ellipse(C[0], C[1] - 0.3, HR + 0.7, HR * 1.06 + 0.9, 0, 0, 6.283); pathFill(c, metalF(c, C[0], C[1] - 1, 5.5, hc), 0.6);
      c.strokeStyle = col(hc, 100, 0.55); c.lineWidth = 0.45; c.beginPath(); c.ellipse(C[0], C[1] - 0.3, HR - 0.3, HR, 0, Math.PI * 1.1, Math.PI * 1.6); c.stroke();
      if (faceVis) { c.save(); c.beginPath(); c.ellipse(C[0], C[1] - 0.3, HR + 0.7, HR * 1.06 + 0.9, 0, 0, 6.283); c.clip(); faceRegion(); c.clip(); c.fillStyle = '#050505'; c.fillRect(C[0] - 8, C[1] - 1.2, 16, 0.95); for (let p = -0.5; p <= 0.51; p += 0.25) if (visA(p) > 0.1) for (let j = 0; j < 3; j++) { const q = headPt(p, -0.35 - j * 0.2, 0.7); fdot(c, q[0], q[1], 0.25, '#080808'); } c.restore(); if (visA(0) > 0.05) { const a = headPt(0, 0.9, 0.7), b2 = headPt(0, -0.9, 0.7); c.strokeStyle = col(hc, 60, 0.6); c.lineWidth = 0.8; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke(); } }
      if (L.plume && VS <= 0) drawPlume(c, L);
      break;
    }
    case 'horned': {
      c.save(); c.beginPath(); c.rect(C[0] - 10, C[1] - 10, 20, 9.6); c.clip(); c.beginPath(); c.ellipse(C[0], C[1] - 0.2, HR + 0.6, HR * 1.06 + 0.6, 0, 0, 6.283); pathFill(c, metalF(c, C[0], C[1] - 2, 5, hc), 0.6); c.restore();
      c.strokeStyle = col(hc, -60, 0.8); c.lineWidth = 0.7; c.beginPath(); c.ellipse(C[0], C[1] - 0.4, HR + 0.6, 1.2, 0, 0, Math.PI); c.stroke();
      for (let p = -Math.PI; p < Math.PI; p += 0.6) if (visA(p) > 0.1) { const q = headPt(p, 0.12, 0.6); fdot(c, q[0], q[1], 0.3, shade(hc, 90)); }
      if (visA(0) > 0.1) { const a = headPt(0, 0.1, 0.6), b2 = headPt(0, -0.35, 0.9); segP(c, a, b2, 0.6, 0.5, hc, true); }
      break;
    }
    case 'hood': {
      c.beginPath(); c.ellipse(C[0] - VC * 0.4, C[1] - 0.6, HR + 1.5, HR * 1.06 + 1.6, 0, 0, 6.283); pathFill(c, shadeG(c, C[0], C[1] - 1, 6.5, hc, 38, -62), 0.55);
      c.strokeStyle = col(hc, -60, 0.6); c.lineWidth = 0.5; for (const p of [Math.PI - 0.6, Math.PI + 0.6, Math.PI]) if (visA(p) > 0) { const a = headPt(p, 1.0, 1.4), b2 = headPt(p, -0.6, 1.4); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b2[0], b2[1]); c.stroke(); }
      if (faceVis) { c.beginPath(); c.ellipse(C[0] + fx * 1.05, C[1] + 0.8, Math.max(0.01, frx * 0.8), HR * 0.82, 0, 0, 6.283); c.fillStyle = 'rgba(0,0,0,0.8)'; c.fill(); if (L.beard && VS > -0.3) { const B = PP(HX + HR * 0.7, HY + 3.4, 0); c.beginPath(); c.ellipse(B[0], B[1], 1.4 + Math.abs(VS), 2.6, 0, 0, 6.283); pathFill(c, shadeG(c, B[0], B[1], 3, L.beard), 0.3); } }
      break;
    }
    case 'turban': {
      for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(C[0], C[1] - 2.4 - i * 1.25, HR + 0.8 - i * 0.9, 1.8, 0, 0, 6.283); pathFill(c, shadeG(c, C[0], C[1] - 3 - i, 5, shade(hc, -i * 6), 30, -50), 0.4); }
      if (visA(0) > 0.1) { const q = headPt(0, 0.62, 0.9); fdot(c, q[0], q[1], 0.7, '#c02020'); fdot(c, q[0] - 0.2, q[1] - 0.2, 0.25, '#ffb0b0'); }
      break;
    }
    case 'mask':
      if (faceVis) { c.save(); headPath(); c.clip(); c.beginPath(); c.rect(C[0] - 10, C[1] + 0.6, 20, 10); c.clip(); faceRegion(); pathFill(c, shadeG(c, C[0], C[1] + 2, 3.5, hc, 30, -40), 0.4); c.restore(); }
      c.save(); c.beginPath(); c.rect(C[0] - 10, C[1] - 10, 20, 8.4); c.clip(); headPath(); pathFill(c, shadeG(c, C[0], C[1] - 3, 4.5, hc, 25, -45), 0.4); c.restore();
      { const K = PP(HX - HR - 0.5, HY - 1, 0), K2 = PP(HX - HR - 3.5, HY + 3, 0); segP(c, K, K2, 0.8, 0.5, shade(L.trim || hc, -10)); }
      break;
    case 'crown': { const w = HR * 0.98; c.beginPath(); c.moveTo(C[0] - w, C[1] - 3.2); for (let i = 0; i <= 6; i++) c.lineTo(C[0] - w + i * (2 * w / 6), C[1] - 3.2 - (i % 2 ? 1 : 4.2)); c.lineTo(C[0] + w, C[1] - 1.8); c.lineTo(C[0] - w, C[1] - 1.8); c.closePath(); pathFill(c, metalF(c, C[0], C[1] - 4, 4.5, hc), 0.4); for (let i = 0; i < 3; i++) fdot(c, C[0] - w * 0.6 + i * w * 0.6, C[1] - 2.5, 0.5, ['#ff3040', '#40a0ff', '#40ff80'][i]); break; }
    case 'circlet': { c.strokeStyle = hc; c.lineWidth = 0.9; let on = false; c.beginPath(); for (let p = -Math.PI; p <= Math.PI; p += 0.2) { if (visA(p) > -0.05) { const q = headPt(p, 0.45, 0.1); on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } else on = false; } c.stroke(); if (visA(0) > 0.1) { const q = headPt(0, 0.45, 0.3); fdot(c, q[0], q[1], 0.8, '#60c0ff'); glowDot(c, q[0], q[1], 2.4, '#60c0ff', 0.5); } break; }
    case 'antler': {
      c.save(); c.beginPath(); c.rect(C[0] - 10, C[1] - 10, 20, 8.8); c.clip(); c.beginPath(); c.ellipse(C[0], C[1] - 0.5, HR + 0.7, HR * 1.06 + 0.6, 0, 0, 6.283); pathFill(c, shadeG(c, C[0], C[1] - 2, 5, hc, 30, -50), 0.4); c.restore();
      c.lineCap = 'round';
      for (const sd of [-1, 1]) { const B = headPt(sd * 1.2, 0.7, 0), T = PP(HX - 2.4, HY - 12, sd * 6.5), M = PP(HX - 0.5, HY - 8, sd * 4), T2 = PP(HX + 1.6, HY - 11, sd * 4.4), T3 = PP(HX - 3.6, HY - 7.8, sd * 7.6); const dk = DP(0, sd) < 0; c.strokeStyle = dk ? '#a89870' : '#e0d0a8'; c.lineWidth = dk ? 0.8 : 1; c.beginPath(); c.moveTo(B[0], B[1]); c.quadraticCurveTo(M[0], M[1], T[0], T[1]); c.moveTo(M[0], M[1]); c.lineTo(T2[0], T2[1]); c.moveTo(lerp(B[0], M[0], 0.6), lerp(B[1], M[1], 0.6)); c.lineTo(T3[0], T3[1]); c.stroke(); }
      break;
    }
  }
  if (L.horns && L.helm !== 'horned') for (const sd of [-1, 1]) if (DP(0, sd) >= 0) drawHorn(c, L, sd, L.horns, false);
  if (L.helm === 'horned') for (const sd of [-1, 1]) if (DP(0, sd) >= 0) drawHorn(c, L, sd, L.horns || '#e0d4b8', true);
  if (L.eyes && faceVis && !(L.helm === 'helm' && !L.eyes)) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const sd of [-1, 1]) { const p = sd * 0.42, vv = visA(p); if (vv < 0.15) continue; const E = L.snout ? headPt(p * 1.3, 0.35, 0) : headPt(p, 0.08, 0.1); c.fillStyle = rg(c, E[0], E[1], 0, 2.4, [col(L.eyes, 80, 0.95), col(L.eyes, 0, 0.4), col(L.eyes, 0, 0)]); c.beginPath(); c.arc(E[0], E[1], 2.4, 0, 6.283); c.fill(); c.fillStyle = '#fff'; c.fillRect(E[0] - 0.4, E[1] - 0.3, 0.8, 0.6); }
    c.restore();
  }
}
function drawPlume(c, L) {
  const A = PP(HX - 0.5, HY - HR - 1.2, 0);
  for (let i = 0; i < 5; i++) { const T = PP(HX - 7 - i * 0.8, HY - 1 + i * 1.6, 0), M = PP(HX - 3 - i * 0.8, HY - HR - 4 + i * 0.6, 0); c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo(M[0], M[1], T[0], T[1]); c.strokeStyle = shade(L.plume, 40 - i * 18); c.lineWidth = 1.5 - i * 0.12; c.stroke(); }
}
function drawLongHair(c, L) {
  const A = PP(HX - HR * 0.6, HY - 1, 0), B = PP(HX - HR - 0.6, HY + 10, 0), w = 1.8 + 2.2 * Math.abs(VS);
  c.beginPath(); c.moveTo(A[0] - w * 0.9, A[1]); c.quadraticCurveTo(B[0] - w * 1.15, (A[1] + B[1]) / 2, B[0] - w * 0.5, B[1]); c.quadraticCurveTo(B[0], B[1] + 1.6, B[0] + w * 0.5, B[1]); c.quadraticCurveTo(B[0] + w * 1.15, (A[1] + B[1]) / 2, A[0] + w * 0.9, A[1]); c.closePath();
  pathFill(c, shadeG(c, A[0], (A[1] + B[1]) / 2, 5, L.hair, 40, -50), 0.4);
  c.strokeStyle = col(L.hair, -50, 0.45); c.lineWidth = 0.35; for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(A[0] + i * w * 0.4, A[1] + 1); c.quadraticCurveTo(B[0] + i * w * 0.55, (A[1] + B[1]) / 2, B[0] + i * w * 0.3, B[1] - 0.5); c.stroke(); }
}

// ---------- 披风 / 翅膀 / 尾巴 / 箭袋 ----------
function drawCape(c, L, s) {
  const sw = s.moving ? 3 : 1, wv = Math.sin(s.t * 3) * 0.8 * sw, b = L.bulk || 1, inner = VS > 0.05;
  const cl = inner ? shade(L.cape, -28) : L.cape, N = 7;
  const topP = (k) => { const r = lerp(-5.2, 5.2, k) * b; return PP(-3.6 + 2.2 * (r / (5.2 * b)) ** 2, -45, r); };
  const botP = (k) => { const r = lerp(-7.2, 7.2, k) * b; return PP(-6.5 - sw * 1.8 + wv * 0.5 + 2.6 * (r / (7.2 * b)) ** 2, -5 + Math.sin(k * 9 + s.t * 3) * 0.6, r); };
  const path = () => { c.beginPath(); const T = [], B = []; for (let i = 0; i <= N; i++) { T.push(topP(i / N)); B.push(botP(i / N)); } smoothTo(c, T, true); smoothTo(c, B.reverse(), false); c.closePath(); };
  const cc = PP(-5, -25, 0);
  path(); pathFill(c, shadeG(c, cc[0], cc[1], 18, cl, 30, -62), 0.55);
  c.save(); path(); c.clip();
  for (let i = 1; i < N; i++) { const a = topP(i / N), q = botP(i / N); c.strokeStyle = col(cl, -70, 0.45); c.lineWidth = 1.1; c.beginPath(); c.moveTo(a[0], a[1]); c.quadraticCurveTo(lerp(a[0], q[0], 0.5) - 0.5, (a[1] + q[1]) / 2, q[0], q[1]); c.stroke(); c.strokeStyle = col(cl, 40, 0.22); c.lineWidth = 0.6; c.beginPath(); c.moveTo(a[0] + 0.9, a[1]); c.lineTo(q[0] + 1, q[1]); c.stroke(); }
  c.fillStyle = lg(c, 0, -46, 0, -36, ['rgba(0,0,0,0.4)', 'rgba(0,0,0,0)']); c.fillRect(-16, -47, 32, 12);
  c.restore();
}
function drawWing(c, L, s, sd) {
  const f = Math.sin(s.t * 5) * 0.25, wc = DP(-3, sd * 8) < 0 ? shade(L.wings, -35) : L.wings;
  const lift = f * 6;
  const R0 = PP(-3, -41, sd * 2), E = PP(-6, -52 - lift * 0.5, sd * 9), T = PP(-10, -60 - lift, sd * 22);
  const F = [PP(-11, -47 - lift * 0.4, sd * 23), PP(-9, -38 - lift * 0.2, sd * 16), PP(-6, -33, sd * 9)];
  c.beginPath(); c.moveTo(R0[0], R0[1]); c.lineTo(E[0], E[1]); c.lineTo(T[0], T[1]);
  let prev = T; for (const P of F) { c.quadraticCurveTo((prev[0] + P[0]) / 2 + (R0[0] - (prev[0] + P[0]) / 2) * 0.25, (prev[1] + P[1]) / 2 + 2.5, P[0], P[1]); prev = P; }
  c.quadraticCurveTo((prev[0] + R0[0]) / 2, (prev[1] + R0[1]) / 2 + 2, R0[0], R0[1] + 3); c.closePath();
  c.fillStyle = lg(c, T[0], T[1], R0[0], R0[1], [col(wc, 25, 0.93), col(wc, -10, 0.9), col(wc, -45, 0.92)]); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 0.5; c.stroke();
  c.lineCap = 'round'; c.strokeStyle = shade(wc, -55); c.lineWidth = 1; for (const P of F) { c.beginPath(); c.moveTo(E[0], E[1]); c.lineTo(P[0], P[1]); c.stroke(); }
  c.strokeStyle = shade(wc, 10); c.lineWidth = 1.6; c.beginPath(); c.moveTo(R0[0], R0[1]); c.lineTo(E[0], E[1]); c.lineTo(T[0], T[1]); c.stroke();
  poly(c, [E, [E[0] - 0.5, E[1] - 3.5], [E[0] + 1, E[1] - 0.5]], '#e8d8c0');
}
function drawTail(c, L, s) {
  const w = Math.sin(s.t * 3) * 1.6;
  if (L.tail === 'lizard') { const pts = [PP(-3.5, -27, 0), PP(-10, -20, w * 0.5), PP(-16, -9, w), PP(-20, -2, w * 1.3)]; const rs = [2.6, 2.1, 1.4, 0.5]; for (let i = 0; i < 3; i++) segP(c, pts[i], pts[i + 1], rs[i], rs[i + 1], L.skin); return; }
  const pts = [PP(-3.4, -26, 0), PP(-9, -24, w * 0.4), PP(-13, -17, w), PP(-15, -9, w * 0.6)];
  for (let i = 0; i < 3; i++) segP(c, pts[i], pts[i + 1], 1.3 - i * 0.3, 1 - i * 0.25, shade(L.skin, -15));
  const [tx, ty] = pts[3]; poly(c, [[tx - 0.6, ty - 0.5], [tx - 2.4, ty + 2], [tx, ty + 4.4], [tx + 1.6, ty + 1.6]], shade(L.skin, -35), 'rgba(0,0,0,0.5)', 0.35);
}
function drawQuiver(c, L) {
  const A = PP(-5, -44, -1.2), B = PP(-4.4, -31, 1.4);
  segP(c, A, B, 1.9, 1.7, '#5a3a20');
  for (let i = 0; i < 4; i++) { const q = PP(-5 + (i - 1.5) * 0.4, -46.5 - (i % 2), -1.6 + i * 0.5); c.strokeStyle = '#7a5a30'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(A[0] + (i - 1.5) * 0.6, A[1]); c.lineTo(q[0], q[1] - 1); c.stroke(); poly(c, [[q[0], q[1] - 1], [q[0] - 0.7, q[1] - 2.8], [q[0] + 0.5, q[1] - 2.8]], i % 2 ? '#e0d8c8' : '#b02020'); }
}

// ---------- 手臂 ----------
function armJoints(L, ang, side) {
  const b = L.bulk || 1, [a1, a2] = ang;
  const sy = SHY + 0.6, sx = 0.2;
  const ex = sx + Math.sin(a1) * UAL, ey = sy + Math.cos(a1) * UAL;
  const hx = ex + Math.sin(a1 + a2) * FAL, hy = ey + Math.cos(a1 + a2) * FAL;
  const rs = side * 5.0 * b, re = side * 5.7 * b, rh = side * (5.4 - Math.max(0, Math.sin(a1 + a2)) * 1.6) * b;
  return { S: PP(sx, sy, rs), E: PP(ex, ey, re), H: PP(hx, hy, rh), d: (DP(sx, rs) + DP(hx, rh)) / 2, hx, hy, rh, side };
}
function drawArm(c, L, s, J, side, dk) {
  const b = L.bulk || 1;
  if (L.t === 'skel') {
    const bc = shade(L.bone, dk); segP(c, J.S, J.E, 1, 0.8, bc); segP(c, J.E, J.H, 0.6, 0.5, bc); segP(c, [J.E[0] + 0.6, J.E[1]], [J.H[0] + 0.5, J.H[1]], 0.45, 0.4, shade(bc, -20));
    c.beginPath(); c.arc(J.E[0], J.E[1], 1.1, 0, 6.283); pathFill(c, bc, 0.3); c.beginPath(); c.arc(J.H[0], J.H[1], 1.2, 0, 6.283); pathFill(c, bc, 0.3); return;
  }
  const sleeve = shade(L.bare ? L.skin : L.cloth, dk), skinC = shade(L.skin, dk);
  if (J.skipUpper) { }
  else if (L.mail && !L.bare) { segP(c, J.S, J.E, 2.5 * b, 2.05 * b, shade(L.metal || '#888', dk - 25), true); c.fillStyle = mailPattern(c); c.fill(); }
  else segP(c, J.S, J.E, 2.5 * b, 2.05 * b, sleeve);
  if (L.robe) {
    const W = [lerp(J.E[0], J.H[0], 0.78), lerp(J.E[1], J.H[1], 0.78)];
    segP(c, J.E, W, 2.2, 3.4, sleeve);
    if (L.trim) { c.beginPath(); c.arc(W[0], W[1], 3.1, 0, 6.283); c.strokeStyle = shade(L.trim, dk); c.lineWidth = 0.7; c.stroke(); }
    segP(c, W, J.H, 1.3, 1.2, skinC);
  } else {
    segP(c, J.E, J.H, 2.05 * b, 1.6 * b, L.bare || L.zombie ? skinC : sleeve);
    const P = (k) => [lerp(J.E[0], J.H[0], k), lerp(J.E[1], J.H[1], k)];
    if (L.metal || L.glove) segP(c, P(0.3), P(0.92), 2.05 * b, 1.8 * b, shade(L.glove || L.metal, dk), true);
    else if (L.leather || L.bare) segP(c, P(0.45), P(0.9), 1.85 * b, 1.7 * b, shade('#4a3020', dk));
    if (L.bandage) { c.strokeStyle = 'rgba(80,60,30,0.5)'; c.lineWidth = 0.4; for (let k = 0.1; k < 1; k += 0.15) { const x = lerp(J.S[0], J.H[0], k), y = lerp(J.S[1], J.H[1], k); c.beginPath(); c.moveTo(x - 2, y - 0.5); c.lineTo(x + 2, y + 0.5); c.stroke(); } }
    if (L.metal && !L.bare) { c.beginPath(); c.arc(J.E[0], J.E[1], 1.9 * b, 0, 6.283); pathFill(c, metalF(c, J.E[0], J.E[1], 2, shade(L.metal, dk)), 0.35); }
  }
  if (L.pads && !J.padSep) drawPauldron(c, L, J.S[0], J.S[1] - 0.4, dk < -20);
}
function drawHand(c, L, J, dk) {
  const b = L.bulk || 1, hc = shade(L.t === 'skel' ? L.bone : L.glove || (L.metal && !L.robe && !L.bare ? L.metal : null) || L.skin, dk);
  c.beginPath(); c.ellipse(J.H[0], J.H[1], 1.75 * b, 1.55 * b, 0, 0, 6.283); pathFill(c, shadeG(c, J.H[0], J.H[1], 1.9, hc, 50, -60), 0.4);
  if (L.weapon === 'claw') { c.strokeStyle = '#e8e0d0'; c.lineWidth = 0.4; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(J.H[0], J.H[1] - 0.8 + i * 0.8); c.lineTo(J.H[0] + 3 * VC, J.H[1] + i * 0.9 + 1.2 * VS); c.stroke(); } }
}
function skelTorso(c, L, b) {
  const bc = L.bone;
  // 远侧肋骨
  const rib = (y, front) => { let on = false; c.beginPath(); for (let p = -2.6; p <= 2.61; p += 0.2) { const vv = visA(p); if ((vv > 0) === front) { const q = PP(-1.2 + 3.8 * Math.cos(p) + 1.2, y + Math.abs(p) * 0.6, 4.4 * Math.sin(p)); on ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); on = true; } else on = false; } c.strokeStyle = 'rgba(0,0,0,0.55)'; c.lineWidth = 1.5; c.stroke(); c.strokeStyle = front ? bc : shade(bc, -45); c.lineWidth = 0.9; c.stroke(); };
  for (let i = 0; i < 6; i++) rib(-43 + i * 2, false);
  const pv = PP(0, -26, 0); c.beginPath(); c.ellipse(pv[0], pv[1], 2.4 + 1.4 * Math.abs(VS), 1.8, 0, 0, 6.283); pathFill(c, shadeG(c, pv[0], pv[1], 4, bc), 0.4);
  for (let i = 0; i < 9; i++) { const q = PP(-1.8, -28.5 - i * 1.95, 0); c.beginPath(); c.ellipse(q[0], q[1], 1, 0.8, 0, 0, 6.283); pathFill(c, shade(bc, -10 - (i % 2) * 15), 0.25); }
  for (let i = 0; i < 6; i++) rib(-43 + i * 2, true);
  if (visA(0) > 0) segP(c, PP(3.6, -43, 0), PP(3.4, -34, 0), 0.6, 0.5, bc);
  segP(c, PP(0, -45, -5), PP(0, -45, 5), 0.7, 0.7, bc);
  segP(c, PP(-1.2, -44, 0), PP(-0.6, -48.4, 0), 0.8, 0.7, bc);
}

// ---------- 人形（深度排序） ----------
function drawHuman(c, L, s) {
  setView(s.th); LX = -0.55;
  const ghost = L.t === 'ghost', skel = L.t === 'skel', b = L.bulk || 1;
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  let bob = 0, lb = null, lf = null;
  if (!L.robe && !ghost) { lb = legGeo(L, s, true); lf = legGeo(L, s, false); bob = -(Math.max(lb.fy, lf.fy) + 2.1); }
  else if (s.moving) bob = -Math.abs(Math.cos(s.walk)) * 1;
  if (ghost) c.translate(0, -6 + Math.sin(s.t * 2.5) * 2.2); else c.translate(0, bob);
  const AB = s.atk > 0 ? atkBody(L.weapon, 1 - s.atk) : null;
  if (AB && AB[1]) c.translate(VC * AB[1], VS * 0.5 * AB[1]);
  const lean = ((L.lean || 0) + (AB ? AB[0] : 0) + (s.cast > 0 ? castEnv(1 - s.cast) * 0.1 : 0) + (s.moving ? 0.05 : 0) - (s.hit > 0 ? Math.sin(s.hit * Math.PI) * 0.6 : 0));
  const leanRot = lean * VC, leanDrop = lean * Math.abs(VS) * 6;
  const upper = (fn) => { c.save(); c.translate(0, HIP); c.rotate(leanRot); c.translate(0, -HIP + leanDrop * 0.3); fn(); c.restore(); };
  // 腿（总在躯干之前绘制，彼此按深度）
  if (lb) {
    const legs = [[lb, -2.4 * b], [lf, 2.4 * b]].map(([g, r]) => ({ g, r, d: DP(g.fx * 0.5, r) }));
    legs.sort((x, y) => x.d - y.d);
    for (const l of legs) drawLeg(c, L, l.g, l.r, l.d < -0.2 ? -32 : 0);
  }
  const ap = armPose(L, s);
  const JR = armJoints(L, ap.front, 1), JL = armJoints(L, ap.back, -1); s._bh = JL.H;
  const ops = [];
  const add = (d, fn) => ops.push([d, fn]);
  if (L.wings) for (const sd of [-1, 1]) add(DP(-3, sd * 8) - 2, () => drawWing(c, L, s, sd));
  if (L.cape) add(DP(-4, 0) - 1, () => drawCape(c, L, s));
  if (L.quiver) add(DP(-4.6, -0.8) - 0.6, () => drawQuiver(c, L));
  if (L.tail) add(DP(-6, 0) - 0.8, () => { c.restore(); c.save(); drawTail(c, L, s); });
  if (L.long && L.hair && L.helm !== 'hood' && L.helm !== 'helm') add(DP(-3, 0) - 0.3, () => drawLongHair(c, L));
  if (L.robe || ghost) add(-0.05, () => { c.restore(); c.save(); drawRobe(c, L, s); });
  add(0, () => { if (skel) skelTorso(c, L, b); else drawTorso(c, L, s); });
  // 带大肩甲的人形：头略抬高放大，避免缩进肩甲之间
  const hk = L.pads && !L.bonePads && !skel ? 1.08 : 1, hl = hk > 1 ? 1.1 : 0;
  add(0.45, () => { if (hk > 1) { c.translate(HX, HY + HR - hl); c.scale(hk, hk); c.translate(-HX, -HY - HR); } drawHead(c, L, s); });
  const armOp = (J, side, ang, isR) => {
    const dk = J.d < -0.8 ? -40 : J.d < 0.3 ? -15 : 0;
    const wDir = ang[0] + ang[1] + ang[2], wx = Math.sin(wDir) * VC, wy = Math.cos(wDir) + Math.sin(wDir) * VS * 0.5;
    const shieldV = Math.sin(-1.1) * VC + Math.cos(-1.1) * VS;
    return () => {
      if (!isR && L.shield && shieldV <= 0) drawShield(c, L, J.H[0], J.H[1], Math.max(0.28, Math.abs(shieldV)), true);
      drawArm(c, L, s, J, side, dk);
      if (isR && L.weapon) drawWeapon(c, L, s, J.H[0], J.H[1], Math.atan2(wy, wx), Math.hypot(wx, wy));
      drawHand(c, L, J, dk);
      if (!isR && L.shield && shieldV > 0) drawShield(c, L, J.H[0], J.H[1], Math.max(0.28, shieldV), false);
      if (isR && s.cast > 0) glowDot(c, J.H[0], J.H[1], 6 + castEnv(1 - s.cast) * 9, L.glow || '#a0c0ff', 0.95);
      if (!isR && s.cast > 0) glowDot(c, J.H[0], J.H[1], 7, L.glow || '#a0c0ff', 0.6);
    };
  };
  // 肩甲按肩膀自身深度排序：手臂前伸时整条手臂会排到躯干前，但远侧肩甲仍应在躯干后
  for (const [J, sd] of [[JR, 1], [JL, -1]]) { const pd = DP(0.2, sd * 5.0 * b); if (J.d + 0.3 > 0 && pd < 0 && !skel) { const JB = Object.assign({}, J); J.padSep = true; J.skipUpper = true; add(pd + 0.3, () => drawArm(c, L, s, JB, sd, -40)); } }
  add(JR.d + 0.3, armOp(JR, 1, ap.front, true));
  if (s.atk > 0 && L.weapon) { const tr = atkTrail(L, s); if (tr) add(JR.d + 0.32, () => drawWTrail(c, tr)); }
  add(JL.d + 0.3, armOp(JL, -1, ap.back, false));
  ops.sort((x, y) => x[0] - y[0]);
  // 上半身前倾；尾巴和长袍不受影响（在 op 内部重置变换）
  for (const [, fn] of ops) { c.save(); c.translate(0, HIP); c.rotate(leanRot); c.translate(0, -HIP + leanDrop * 0.3); fn(); c.restore(); }
  c.restore();
}

// ---------- 野兽（深度排序） ----------
function drawBeast(c, L, s) {
  setView(s.th); LX = -0.55;
  const k = L.bear ? 1.28 : 1, fur = L.fur, ph = s.walk * 1.15, mv = s.moving;
  const atk = s.atk > 0 ? Math.sin((1 - s.atk) * Math.PI) : 0;
  c.save(); c.translate(0, mv ? -Math.abs(Math.sin(ph)) * 1.4 : Math.sin(s.t * 2) * 0.3);
  if (s.hit > 0) { const h = Math.sin(s.hit * Math.PI); c.translate(-h * 3 * VC, -h * 2.5); c.rotate(-h * 0.16 * (VC || 0.3)); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  const ops = []; const add = (d, fn) => ops.push([d, fn]);
  const fleg = (x, r, phase) => {
    const a = mv ? Math.sin(ph + phase) * 0.6 : 0.05, lift = mv ? Math.max(0, Math.cos(ph + phase)) * 2.6 : 0;
    const P0 = PP(x, -13 * k, r), ex = x + Math.sin(a) * 3 * k, P1 = PP(ex, -6.8 * k - lift * 0.4, r), P2 = PP(ex + Math.sin(a * 1.3) * 3.4 * k + 0.5, -0.9 - lift, r);
    add(DP(x, r), (far) => { const colr = shade(fur, DP(x, r) < -1 ? -45 : -10); segP(c, P0, P1, 3.4 * k, 2.1 * k, colr); segP(c, P1, P2, 2 * k, 1.6 * k, colr); const T = PP(ex + Math.sin(a * 1.3) * 3.4 * k + 2.2 * k, -0.6 - lift, r); segP(c, P2, T, 1.5 * k, 1.2 * k, shade(colr, -25)); });
  };
  const hleg = (x, r, phase) => {
    const a = mv ? Math.sin(ph + phase) * 0.55 : -0.05, lift = mv ? Math.max(0, Math.cos(ph + phase)) * 2.6 : 0;
    const kx = x + 3 * k + Math.sin(a) * 3 * k, jx = kx - 4.2 * k + Math.sin(a) * 2 * k, px = jx + 1.2 * k + Math.sin(a) * 1.5;
    const P0 = PP(x, -14.5 * k, r), P1 = PP(kx, -9 * k, r), P2 = PP(jx, -4 * k - lift * 0.6, r), P3 = PP(px, -0.9 - lift, r), T = PP(px + 2.2 * k, -0.6 - lift, r);
    add(DP(x, r), () => { const colr = shade(fur, DP(x, r) < -1 ? -45 : -10); segP(c, P0, P1, 5 * k, 2.8 * k, colr); segP(c, P1, P2, 2.4 * k, 1.5 * k, colr); segP(c, P2, P3, 1.5 * k, 1.5 * k, colr); segP(c, P3, T, 1.5 * k, 1.2 * k, shade(colr, -25)); });
  };
  const lr = 3.2 * k;
  fleg(9.5 * k, -lr, Math.PI); fleg(9.5 * k, lr, 0); hleg(-9.5 * k, -lr, 0); hleg(-9.5 * k, lr, Math.PI);
  // 躯干：沿脊柱的球体串
  const spine = L.bear ? [[-13, -15.5, 6.4], [-9, -16, 7.4], [-3, -16.2, 7], [3, -17.4, 7.6], [7.5, -19.2, 7.8], [11.5, -18.6, 6]] : [[-12.5, -16, 5], [-9, -16, 6], [-4, -15.6, 5.2], [1, -15.6, 5.4], [6, -16.6, 6.6], [10, -17.4, 6.2], [13, -18.6, 4.6]];
  const topY = PP(0, -26 * k, 0)[1], botY = PP(0, -8 * k, 0)[1];
  const bodyG = lg(c, 0, topY, 0, botY, [shade(fur, 45), fur, shade(fur, -40), shade(fur, -70)]);
  for (let i = 0; i < spine.length - 1; i++) for (let t = 0; t < 1; t += 0.34) {
    const A = spine[i], B = spine[i + 1], x = lerp(A[0], B[0], t) * k, y = lerp(A[1], B[1], t) * k, r = lerp(A[2], B[2], t) * k;
    add(DP(x, 0) - 0.01, () => { const P = PP(x, y, 0); c.beginPath(); c.ellipse(P[0], P[1], r * (0.9 + 0.1 * Math.abs(VS)), r, 0, 0, 6.283); c.fillStyle = bodyG; c.fill(); c.strokeStyle = col(fur, 60, 0.35); c.lineWidth = 0.45; c.beginPath(); for (let j = -1; j <= 1; j++) { c.moveTo(P[0] + j * r * 0.4, P[1] - r * 0.9); c.lineTo(P[0] + j * r * 0.4 - 1.2, P[1] - r * 0.6); } c.stroke(); });
  }
  // 尾
  if (!L.bear) { const tw = Math.sin(s.t * 4) * 2; const T0 = PP(-13, -18, 0), T1 = PP(-19, -17 + tw, tw * 0.5), T2 = PP(-25, -10 + tw, tw); add(DP(-18, 0), () => { segP(c, T0, T1, 2.4, 2.8, fur); segP(c, T1, T2, 2.8, 0.8, shade(fur, 15)); }); }
  // 头
  const hx = 17.5 * k + atk * 3.5, hy = -19.5 * k + atk * 2.5 + (L.bear ? 1.5 : 0);
  add(DP(hx, 0), () => {
    const N0 = PP(11 * k, -18.5 * k, 0), H = PP(hx, hy, 0);
    segP(c, N0, H, 5 * k, 3.8 * k, fur);
    const M0 = PP(hx + 1.5 * k, hy - 0.2 * k, 0), M1 = PP(hx + 8 * k, hy + 0.6 * k, 0), J0 = PP(hx + 1 * k, hy + 2 * k, 0), J1 = PP(hx + 7 * k, hy + 2.4 * k + atk * 2.8 * k, 0);
    const skullF = () => { c.beginPath(); c.ellipse(H[0], H[1], 4.4 * k, 3.9 * k, 0, 0, 6.283); pathFill(c, shadeG(c, H[0], H[1], 5 * k, fur, 45, -55), 0.45); };
    const ears = (front) => { for (const sd of [-1, 1]) { const dd = DP(0, sd); if ((dd >= 0) !== front) continue; const E0 = PP(hx - 1.6 * k, hy - 2.8 * k, sd * 2.2 * k), E1 = PP(hx - 1.2 * k, hy - (L.bear ? 5.4 : 8.6) * k, sd * 2.6 * k); if (L.bear) { c.beginPath(); c.arc(E1[0], E1[1] + 1.6 * k, 1.7 * k, 0, 6.283); pathFill(c, shade(fur, front ? -10 : -40), 0.4); } else { c.beginPath(); c.moveTo(E0[0] - 1.4 * k, E0[1]); c.lineTo(E1[0], E1[1]); c.lineTo(E0[0] + 1.4 * k, E0[1]); c.closePath(); pathFill(c, shadeG(c, E1[0], E1[1], 3 * k, shade(fur, front ? 0 : -40)), 0.4); } } };
    const muzzle = () => {
      segP(c, J0, J1, 1.6 * k, 0.9 * k, shade(fur, -25));
      if (atk > 0.15) { c.fillStyle = '#f8f0e0'; for (let i = 0; i < 4; i++) { const q = [lerp(J0[0], J1[0], 0.3 + i * 0.17), lerp(J0[1], J1[1], 0.3 + i * 0.17)]; poly(c, [[q[0] - 0.35 * k, q[1] - 0.8 * k], [q[0], q[1] - 1.8 * k], [q[0] + 0.35 * k, q[1] - 0.8 * k]], '#f8f0e0'); } }
      segP(c, M0, M1, 2.6 * k, 1.4 * k, shade(fur, 5));
      c.beginPath(); c.ellipse(M1[0], M1[1], 1.2 * k, 0.9 * k, 0, 0, 6.283); pathFill(c, '#141010', 0);
    };
    ears(false);
    if (VS < -0.3) { muzzle(); skullF(); } else { skullF(); muzzle(); }
    for (const sd of [-1, 1]) { const E = PP(hx + 2.4 * k, hy - 1.3 * k, sd * 2.2 * k); if (DP(hx + 2.4 * k, sd * 2.2 * k) - DP(hx, 0) < -1.2) continue; if (L.eyes) { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, E[0], E[1], 0, 2.1 * k, [col(L.eyes, 80, 1), col(L.eyes, 0, 0.4), col(L.eyes, 0, 0)]); c.beginPath(); c.arc(E[0], E[1], 2.1 * k, 0, 6.283); c.fill(); c.restore(); } else fdot(c, E[0], E[1], 0.6 * k, '#100800'); }
    ears(true);
  });
  ops.sort((x, y) => x[0] - y[0]);
  for (const [, fn] of ops) fn();
  c.restore();
}

// ---------- 虫类（深度排序） ----------
function drawBug(c, L, s) {
  setView(s.th); LX = -0.55;
  const sh = L.shell, ph = s.walk, mv = s.moving, spider = L.t === 'spider', scorp = L.t === 'scorpion';
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if (s.hit > 0) { const h = Math.sin(s.hit * Math.PI); c.translate(0, -h * 3); c.scale(1 + h * 0.08, 1 - h * 0.1); }
  const ops = []; const add = (d, fn) => ops.push([d, fn]);
  const n = spider ? 4 : 3;
  for (const sd of [-1, 1]) for (let i = 0; i < n; i++) {
    const base = spider ? 4 + (i - 1.5) * 1.8 : (i - 1) * 5, o = mv ? Math.sin(ph * 1.5 + i * 2 + (sd > 0 ? 0 : 3)) * 2.4 : 0, lift = mv ? Math.max(0, Math.cos(ph * 1.5 + i * 2 + (sd > 0 ? 0 : 3))) * 1.6 : 0;
    const kx = base + (spider ? (i - 1.5) * 4 : (i - 1) * 2) + o, fx = base + (spider ? (i - 1.5) * 8 : (i - 1) * 3.5) + o * 1.4;
    const P0 = PP(base, spider ? -10 : -6, sd * (spider ? 2.5 : 4)), P1 = PP(kx, spider ? -19 : -12, sd * (spider ? 9 : 8)), P2 = PP(fx, -lift, sd * (spider ? 15 : 12));
    add(DP(kx, sd * 9), () => { const lc = shade(sh, DP(kx, sd * 9) < 0 ? -70 : -40); segP(c, P0, P1, spider ? 1.1 : 1.3, spider ? 0.9 : 1, lc); segP(c, P1, P2, spider ? 0.9 : 1, 0.5, lc); fdot(c, P1[0], P1[1], spider ? 1.1 : 1.2, shade(lc, 20)); });
  }
  const blob = (x, y, rx, ry, colr, hi, extra) => add(DP(x, 0), () => { const P = PP(x, y, 0), RX = Math.sqrt((rx * VC) ** 2 + (ry * 1.05 * VS) ** 2); c.beginPath(); c.ellipse(P[0], P[1], Math.max(RX, ry * 0.8), ry, 0, 0, 6.283); pathFill(c, shadeG(c, P[0], P[1], Math.max(rx, ry), colr, hi, -65), 0.6); if (extra) extra(P, RX); });
  if (spider) {
    blob(-7.5, -12, 9.5, 8, sh, 60, (P, RX) => { c.fillStyle = '#c02010'; c.beginPath(); c.moveTo(P[0] - 0.5, P[1] - 5.5); c.lineTo(P[0] + 1.8, P[1] - 1); c.lineTo(P[0] - 0.5, P[1] + 1.5); c.lineTo(P[0] - 2.6, P[1] - 1); c.closePath(); c.fill(); });
    blob(4.5, -10, 5.2, 4.3, shade(sh, -10), 50, () => { if (DP(8, 0) < -2) return; c.save(); c.globalCompositeOperation = 'lighter'; for (const [x, y, r, rr] of [[8, -12, 0.9, 1], [8.6, -10.8, 0.75, -1.2], [8.2, -11, 0.6, 1.4], [8.4, -13, 0.5, -0.6]]) { const E = PP(x, y, rr); c.fillStyle = rg(c, E[0], E[1], 0, r * 2.4, ['rgba(255,80,40,1)', 'rgba(255,40,20,0)']); c.beginPath(); c.arc(E[0], E[1], r * 2.4, 0, 6.283); c.fill(); } c.restore(); });
  } else {
    blob(-1, -8.5, scorp ? 13.5 : 12, 7.8, sh, 80, (P, RX) => { c.fillStyle = 'rgba(255,255,255,0.4)'; c.beginPath(); c.ellipse(P[0] - RX * 0.3, P[1] - 4.5, RX * 0.35, 1.6, -0.2, 0, 6.283); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.5; c.beginPath(); c.ellipse(P[0], P[1], RX * 0.98, 7.6, 0, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); c.beginPath(); const a = PP(-10, -15.6, 0), b2 = PP(9, -15.6, 0); c.moveTo(a[0], P[1] - 7.4); c.quadraticCurveTo(P[0], P[1] - 7.8, b2[0], P[1] - 7.4); c.stroke(); });
    blob(11, -6.5, 4.4, 3.6, shade(sh, -45), 50, (P) => { if (!scorp && DP(14, 0) > -1) { c.strokeStyle = shade(sh, 30); c.lineWidth = 1.2; const op = s.atk > 0 ? Math.sin((1 - s.atk) * Math.PI) * 2.4 : 0; for (const sd of [-1, 1]) { const A = PP(14, -6.5, sd * 1.5), B = PP(18, -6, sd * (2.6 + op)); c.beginPath(); c.moveTo(A[0], A[1]); c.quadraticCurveTo((A[0] + B[0]) / 2, A[1] - 2, B[0], B[1]); c.stroke(); } const E = PP(13.4, -8, 0); fdot(c, E[0], E[1], 0.7, '#ffee60'); } });
    if (scorp) {
      const op = s.atk > 0 ? Math.sin((1 - s.atk) * Math.PI) * 2.4 : 0;
      for (const sd of [-1, 1]) add(DP(17, sd * 4), () => { const A = PP(12, -6, sd * 3), B = PP(16, -6, sd * 5), C = PP(19.5, -6, sd * 5.5); segP(c, A, B, 1.4, 1.2, shade(sh, -20)); c.beginPath(); c.ellipse(C[0], C[1], 3.8 * Math.max(0.5, Math.abs(VC)) + 1, 2.2, 0, 0, 6.283); pathFill(c, shadeG(c, C[0], C[1], 4, sh, 60, -50), 0.4); const D = PP(23, -6, sd * (5 + op)); c.strokeStyle = shade(sh, -50); c.lineWidth = 0.8; c.beginPath(); c.moveTo(C[0], C[1]); c.lineTo(D[0], D[1]); c.stroke(); });
      const tw = Math.sin(s.t * 2) * 1.5 + (s.atk > 0 ? Math.sin((1 - s.atk) * Math.PI) * 7 : 0);
      let px = -12, py = -8; const segs = [];
      for (let i = 0; i < 7; i++) { const a = -Math.PI * 0.92 + i * 0.3; const nx = px + Math.cos(a) * 4.2, ny = py + Math.sin(a) * 4.2 - (i > 3 ? tw * 0.3 : 0); segs.push([nx, ny, 2.9 - i * 0.18]); px = nx; py = ny; }
      for (const [x, y, r] of segs) add(DP(x, 0) + 0.02, () => { const P = PP(x, y, 0); c.beginPath(); c.arc(P[0], P[1], r, 0, 6.283); pathFill(c, shadeG(c, P[0], P[1], 3, sh, 60, -60), 0.45); });
      add(DP(px, 0) + 0.05, () => { const P = PP(px, py, 0), T = PP(px + 5.6, py + 3.6, 0); c.beginPath(); c.moveTo(P[0] - 1, P[1]); c.quadraticCurveTo(T[0], P[1] - 1 + tw * 0.2, T[0], T[1]); c.quadraticCurveTo((P[0] + T[0]) / 2, P[1] + 1.6, P[0], P[1] + 2.6); c.closePath(); pathFill(c, lg(c, P[0], P[1], T[0], T[1], ['#fff8d0', '#d0b060', '#5a4010']), 0.4); glowDot(c, T[0], T[1], 2.4, '#ff8040', 0.4); });
    }
  }
  ops.sort((x, y) => x[0] - y[0]);
  for (const [, fn] of ops) fn();
  c.restore();
}

// ---------- 离屏合成 + 帧缓存 ----------
const FB = { c: null, g: null, s: null, sg: null, w: 0, h: 0 };
function fbEnsure(w, h) {
  if (FB.c && FB.w >= w && FB.h >= h) return;
  FB.w = Math.max(FB.w, w, 256); FB.h = Math.max(FB.h, h, 256);
  FB.c = mkC(FB.w, FB.h); FB.g = FB.c.getContext('2d'); FB.s = mkC(FB.w, FB.h); FB.sg = FB.s.getContext('2d');
}
const FCACHE = new Map(); let FC_BYTES = 0;
const FC_MAX = (('ontouchstart' in window) || navigator.maxTouchPoints > 0 ? 40 : 110) * 1048576;
function lookKey(L) { if (L._k) return L._k; const k = JSON.stringify(L); try { Object.defineProperty(L, '_k', { value: k, enumerable: false }); } catch (e) { } return k; }
// 渲染一帧到画布：返回 {c, ax, ay, w, h}
function renderFig(L, st, sc, opts, out) {
  const t = L.t;
  const wide = (L.wings ? 40 : t === 'beast' ? (L.bear ? 46 : 40) : 32) + (st.atk > 0 && t !== 'beast' ? 12 : 0);
  const up = L.wings ? 98 : L.t === 'ghost' ? 84 : t === 'beast' || t === 'beetle' || t === 'spider' || t === 'scorpion' ? 40 : 76 + (st.atk > 0 ? 22 : 0), down = 8;
  let bw, bh, ax, ay;
  if (opts.lying || opts.fall != null) { const S = Math.ceil(Math.max(wide * 2, up + down) * sc * 1.15); bw = bh = S; ax = S / 2; ay = S * 0.62; }
  else { bw = Math.ceil(wide * 2 * sc); bh = Math.ceil((up + down) * sc); ax = bw / 2; ay = up * sc; }
  bw = Math.min(bw, 1200); bh = Math.min(bh, 1200);
  fbEnsure(bw + 4, bh + 4);
  const g = FB.g;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.clearRect(0, 0, bw + 4, bh + 4);
  g.setTransform(sc, 0, 0, sc, ax + 2, ay + 2);
  if (opts.lying) { g.rotate(st.left ? 1.45 : -1.45); g.translate(0, 8); }
  else if (opts.fall != null) {
    const k = opts.fall, side = opts.fallSide || 1;
    if (t === 'beetle' || t === 'spider' || t === 'scorpion') {
      // 翻倒：腿朝天
      const f = k < 0.5 ? (k / 0.5) ** 2 : 1, hop = Math.sin(Math.min(1, k * 1.4) * Math.PI) * 8;
      g.translate(0, -8 - hop); g.rotate(side * f * 0.35 * Math.sin(f * Math.PI)); g.scale(1, lerp(1, -0.8, f)); g.translate(0, 8);
    } else {
      // 先屈膝，再向受击方向的反面倒下，落地回弹
      const fk = Math.max(0, (k - 0.12) / 0.88), e = fk < 0.82 ? (fk / 0.82) ** 2 : 1 - Math.sin((fk - 0.82) / 0.18 * Math.PI) * 0.07;
      const buckle = Math.sin(Math.min(1, k / 0.35) * Math.PI) * 0.14;
      if (t === 'beast') { g.rotate(side * 0.1 * e); g.scale(1 + 0.05 * e, 1 - buckle * 0.6 - 0.48 * e); g.translate(0, 2 * e); }
      else { g.scale(1, 1 - buckle); g.rotate(side * 1.48 * e); g.translate(0, 8 * e); }
    }
  }
  if (t === 'beast') drawBeast(g, L, st);
  else if (t === 'beetle' || t === 'spider' || t === 'scorpion') drawBug(g, L, st);
  else drawHuman(g, L, st);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop';
  const top = ay - (up - 10) * sc;
  g.fillStyle = lg(g, 0, top, 0, ay + down * sc, ['rgba(255,236,205,0.14)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.12)', 'rgba(0,0,0,0.42)']); g.fillRect(0, 0, bw + 4, bh + 4);
  if (opts.flash) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 0, bw + 4, bh + 4); }
  if (opts.chill) { g.fillStyle = 'rgba(90,170,255,0.38)'; g.fillRect(0, 0, bw + 4, bh + 4); }
  else if (opts.poison) { g.fillStyle = 'rgba(80,230,40,0.32)'; g.fillRect(0, 0, bw + 4, bh + 4); }
  if (opts.char) { g.fillStyle = `rgba(28,12,6,${0.72 * opts.char})`; g.fillRect(0, 0, bw + 4, bh + 4); }
  if (opts.frozen) { g.fillStyle = `rgba(150,210,255,${0.5 * opts.frozen})`; g.fillRect(0, 0, bw + 4, bh + 4); }
  if (opts.rot) { g.fillStyle = `rgba(70,150,30,${0.42 * opts.rot})`; g.fillRect(0, 0, bw + 4, bh + 4); }
  if (opts.jolt) { g.fillStyle = 'rgba(255,255,210,0.7)'; g.fillRect(0, 0, bw + 4, bh + 4); }
  if (opts.dark) { g.fillStyle = 'rgba(16,10,8,0.55)'; g.fillRect(0, 0, bw + 4, bh + 4); }
  g.globalCompositeOperation = 'source-over';
  const W = bw + 4, H = bh + 4;
  const sg = FB.sg; sg.setTransform(1, 0, 0, 1, 0, 0); sg.globalCompositeOperation = 'source-over'; sg.clearRect(0, 0, W, H); sg.drawImage(FB.c, 0, 0, W, H, 0, 0, W, H);
  sg.globalCompositeOperation = 'source-in'; sg.fillStyle = 'rgba(6,4,3,0.85)'; sg.fillRect(0, 0, W, H); sg.globalCompositeOperation = 'source-over';
  // 合成描边 + 本体
  const dst = out || mkC(W, H), d = dst.getContext('2d');
  if (out) { if (out.width < W || out.height < H) { out.width = Math.max(out.width, W); out.height = Math.max(out.height, H); } d.setTransform(1, 0, 0, 1, 0, 0); d.clearRect(0, 0, W, H); }
  const o = sc > 2.6 ? 1.5 : 1;
  for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o]]) d.drawImage(FB.s, 0, 0, W, H, dx, dy, W, H);
  d.drawImage(FB.c, 0, 0, W, H, 0, 0, W, H);
  return { c: dst, ax: ax + 2, ay: ay + 2, w: W, h: H };
}
let FTMP = null, FIG_LAST = null;
const TCH_PINCH = () => typeof TCH !== 'undefined' && !!TCH.pinch;
// sx/sy 为脚底屏幕坐标，scale 为整体缩放
function drawFigure(L, st, sx, sy, scale, opts = {}) {
  if (!L.skin) L = Object.assign({}, L, { skin: L.bone || '#c8c0b0' });
  if (st.th == null) st = Object.assign({}, st, { th: st.left ? Math.PI : 0 });
  if (opts.lying) st = Object.assign({}, st, { th: st.left ? Math.PI : 0 });
  const sc0 = Math.round(scale * FIG_K * 40) / 40, sc = TCH_PINCH() ? Math.round(sc0 * 6) / 6 : sc0, sk = sc0 / sc; FIG_LAST = null;
  const reach = 90 * sc; if (sx < -reach || sx > VW + reach || sy < -20 || sy > VH + reach * 1.2) return;
  let f;
  {
    // 动画帧量化（类似经典 2.5D 的序列帧）
    const P2 = Math.PI * 2;
    const wq = st.moving ? Math.round(((st.walk % P2) + P2) % P2 / P2 * 12) % 12 : -1;
    const aq = st.atk > 0 ? Math.round(st.atk * 20) : 0, cq = st.cast > 0 ? Math.round(st.cast * 8) : 0;
    const tq = st.moving || aq || cq ? 0 : Math.floor(st.t * 8) % 32; // 走动/攻击时不需要待机呼吸帧
    const key = lookKey(L) + '|' + sc + '|' + Math.round(st.th / (Math.PI / 4)) + '|' + wq + '|' + aq + '|' + cq + '|' + tq + (opts.lying ? 'L' : '') + (opts.dark ? 'D' : '') + '|h' + (st.hit > 0 ? Math.round(st.hit * 5) : 0) + (opts.fall != null ? '|f' + Math.round(opts.fall * 14) + (opts.fallSide || 1) : '') + (opts.char ? 'C' + Math.round(opts.char * 4) : '') + (opts.frozen ? 'F' + Math.round(opts.frozen * 4) : '') + (opts.rot ? 'R' + Math.round(opts.rot * 4) : '') + (opts.flash ? 'w' : '') + (opts.chill ? 'c' : opts.poison ? 'p' : '') + (opts.jolt ? 'j' : '');
    f = FCACHE.get(key);
    if (f) { FCACHE.delete(key); FCACHE.set(key, f); }
    else {
      const qs = { hit: st.hit > 0 ? Math.round(st.hit * 5) / 5 : 0, th: Math.round(st.th / (Math.PI / 4)) * (Math.PI / 4), left: st.left, back: st.back, moving: st.moving, walk: wq < 0 ? st.walk : wq / 12 * P2, atk: aq / 20, cast: cq / 8, t: tq / 8 };
      f = renderFig(L, qs, sc, opts.fall != null ? Object.assign({}, opts, { fall: Math.round(opts.fall * 14) / 14, char: opts.char && Math.round(opts.char * 4) / 4, frozen: opts.frozen && Math.round(opts.frozen * 4) / 4, rot: opts.rot && Math.round(opts.rot * 4) / 4 }) : opts, null); FCACHE.set(key, f); FC_BYTES += f.c.width * f.c.height * 4;
      // 按内存上限淘汰（手机约 40MB），淘汰时把画布尺寸置 0，让 Safari 立即释放
      if (FC_BYTES > FC_MAX || FCACHE.size > 1400) for (const [k, o] of FCACHE) { if (o === f) continue; FCACHE.delete(k); FC_BYTES -= o.c.width * o.c.height * 4; o.c.width = o.c.height = 0; if (FC_BYTES < FC_MAX * 0.85 && FCACHE.size <= 1200) break; }
    }
  }
  const X = Math.round(sx - f.ax * sk), Y = Math.round(sy - f.ay * sk), DW = f.w * sk, DH = f.h * sk; FIG_LAST = f;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
  ctx.drawImage(f.c, 0, 0, f.w, f.h, X, Y, DW, DH);
  if (opts.hover) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (opts.alpha ?? 1) * 0.35; ctx.drawImage(f.c, 0, 0, f.w, f.h, X, Y, DW, DH); }
  ctx.restore();
}
function figHeight(L) { return (L.t === 'beast' ? (L.bear ? 32 : 26) : L.t === 'beetle' || L.t === 'scorpion' ? 18 : L.t === 'spider' ? 22 : 58) * FIG_K; }
// 世界朝向 → 8 方向视角角度 θ（0=屏幕右，π/2=面向镜头）
function faceDir(face) { const c = Math.cos(face), s = Math.sin(face); const dx = c - s, dy = (c + s) / 2; const th = Math.round(Math.atan2(dy * 2, dx) / (Math.PI / 4)) * (Math.PI / 4); return { left: dx < 0, back: dy < -0.2, th }; }
