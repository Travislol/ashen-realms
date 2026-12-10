'use strict';
// ================= 暗金 / 套装 / 符文之语 装备外观 =================
// 主题：决定配色、发光与粒子风格
const GEAR_THEME = {
  fire:   { c: '#ff6a1a', c2: '#ffd060', m: '#a0502a', pt: 'ember' },
  cold:   { c: '#7ad0ff', c2: '#effaff', m: '#a8c4e0', pt: 'frost' },
  light:  { c: '#ffe85a', c2: '#ffffff', m: '#c8b868', pt: 'spark' },
  poison: { c: '#7aff3a', c2: '#d8ffa0', m: '#5a8a42', pt: 'bubble' },
  blood:  { c: '#ff2a2a', c2: '#ffa090', m: '#8a2a26', pt: 'drip' },
  bone:   { c: '#a8ff90', c2: '#f8f0dc', m: '#d8d0b8', pt: 'wisp' },
  nature: { c: '#6adc4a', c2: '#d8ff90', m: '#6a8a42', pt: 'leaf' },
  shadow: { c: '#a050ff', c2: '#e0b0ff', m: '#4a3a5e', pt: 'smoke' },
  holy:   { c: '#ffe0a0', c2: '#ffffff', m: '#e8dcb0', pt: 'mote' },
  arcane: { c: '#6a8aff', c2: '#d8e4ff', m: '#6a78b8', pt: 'orbit' },
  gold:   { c: '#ffc040', c2: '#fff0b0', m: '#d8b058', pt: 'mote' },
  wind:   { c: '#90ffe0', c2: '#ffffff', m: '#a8ccc4', pt: 'gust' },
  chaos:  { c: '#ff3080', c2: '#ffb0d0', m: '#6a2a46', pt: 'spark' },
};
for (const k in GEAR_THEME) { GEAR_THEME[k].rgb = rgbOf(GEAR_THEME[k].c); GEAR_THEME[k].rgb2 = rgbOf(gearMixPre(GEAR_THEME[k].c, GEAR_THEME[k].c2, 0.45)); }
function gearMixPre(a, b, t) { const A = parseC(a), B = parseC(b); const h = v => Math.round(v).toString(16).padStart(2, "0"); return "#" + h(A[0] + (B[0] - A[0]) * t) + h(A[1] + (B[1] - A[1]) * t) + h(A[2] + (B[2] - A[2]) * t); }
const SET_THEME = { frostwolf: 'cold', infernal: 'fire', starfall: 'arcane', wanderer: 'wind', bonepact: 'bone', sanctum: 'holy', thunderhunt: 'light', shadowdance: 'shadow', bloodrage: 'blood', sylvan: 'nature', stormlord: 'light', eternal: 'gold' };
const UNIQ_THEME = { '碎颅者': 'blood', '血月弯刃': 'blood', '夜语': 'shadow', '风语者': 'wind', '铁卫': 'gold', '旅者之靴': 'wind', '蛇鳞甲': 'poison', '战神之握': 'blood', '誓约壁垒': 'holy', '混沌之刃': 'chaos', '不朽战甲': 'gold', '疾风之足': 'wind', '泰坦之握': 'gold', '亡者低语': 'bone', '万象之冠': 'arcane', '亡灵君主之冠': 'bone', '圣辉之锤': 'holy', '末日审判': 'light', '世界之泪': 'poison' };
// 武器造型变体（按物品名哈希挑选，同名物品外形固定）
const GEAR_WSH = { sword: ['flame', 'rune', 'curve'], great: ['winged', 'cleaver'], dagger: ['kris', 'fang'], axe: ['double', 'crescent'], mace: ['star', 'orb'], club: ['star'], bow: ['ornate', 'feather'], staff: ['crystal', 'ring', 'skullx'], wand: ['crystal', 'bonewand'] };
// 头盔造型（按主题）
const GEAR_HELM = {
  gold: { helm: 'helm', wings: 1 }, holy: { helm: 'helm', wings: 1, halo: 1 }, arcane: { helm: 'crown', halo: 1, gem: 1 },
  bone: { helm: 'crown', spikes: 1, gem: 1, hc: '#d8d0b8' }, cold: { helm: 'horned', horns: '#dff4ff', gem: 1 }, fire: { helm: 'crown', spikes: 1, gem: 1 },
  light: { helm: 'helm', spikes: 1, gem: 1 }, shadow: { helm: 'mask', horns: '#5a4a70', gem: 1 }, nature: { helm: 'antler', gem: 1 },
  wind: { helm: 'circlet', wings: 1 }, blood: { helm: 'horned', horns: '#9a2a2a', gem: 1 }, poison: { helm: 'hood', gem: 1 }, chaos: { helm: 'horned', horns: '#2a1a1a', spikes: 1, gem: 1 },
};
function gearHash(s) { let h = 7; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) | 0; return Math.abs(h); }
function gearVar(it, n) { return (gearHash(it.name) + (it.rarity === 'set' ? 1 : it.rarity === 'runeword' ? 2 : 0)) % n; }
function gearMix(a, b, t) { const A = parseC(a), B = parseC(b); const h = v => Math.round(v).toString(16).padStart(2, '0'); return '#' + h(A[0] + (B[0] - A[0]) * t) + h(A[1] + (B[1] - A[1]) * t) + h(A[2] + (B[2] - A[2]) * t); }
function gearTheme(it) {
  if (!it || !it.rarity) return null;
  if (it.rarity === 'set') return SET_THEME[it.set] || 'gold';
  if (it.rarity !== 'unique' && it.rarity !== 'runeword') return null;
  if (UNIQ_THEME[it.name]) return UNIQ_THEME[it.name];
  const s = it.stats || {}, has = (...ks) => ks.some(k => s[k]);
  if (has('fireDmg', 'fireMast')) return 'fire';
  if (has('coldDmg', 'coldMast')) return 'cold';
  if (has('lightDmg', 'lightMast')) return 'light';
  if (has('poisonDmg')) return 'poison';
  if (has('sk_bonecaller', 'minionDmg', 'minionHp')) return 'bone';
  if (has('sk_wildshaper', 'sk_ranger')) return 'nature';
  if (has('sk_shadowblade')) return 'shadow';
  if (has('sk_templar', 'magicMast')) return 'holy';
  if (has('sk_berserker') || (s.ls || 0) >= 6) return 'blood';
  if (has('spellPct', 'allSkills', 'fcr')) return 'arcane';
  return 'gold';
}
const GEAR_SPIKY = ['fire', 'blood', 'chaos', 'bone', 'shadow', 'light'];
function gearSets(eq) {
  const cnt = {}; for (const k in eq) { const it = eq[k]; if (it && it.rarity === 'set' && it.set) cnt[it.set] = (cnt[it.set] || 0) + 1; }
  let best = null, bn = 0; for (const k in cnt) if (cnt[k] > bn) { bn = cnt[k]; best = k; }
  return best && bn >= 2 && SETS[best] ? { k: best, n: bn, full: bn >= SETS[best].pieces.length, th: SET_THEME[best] || 'gold' } : null;
}

// ---------- 外观数据 ----------
function gearDecorate(L, eq) {
  if (!eq) return L;
  const w = eq.weapon, wt = gearTheme(w);
  if (wt && L.weapon) {
    const T = GEAR_THEME[wt]; L.wth = wt; L.wglow = true; L.glow = T.c;
    L.wcol = gearMix('#c8ccd8', T.m, 0.55);
    { const vs = GEAR_WSH[L.weapon]; if (vs) L.wsh = vs[gearVar(w, vs.length)]; }
  }
  const sh = eq.offhand, st = sh && sh.fam === 'shield' ? gearTheme(sh) : null;
  if (st && L.shield) { const T = GEAR_THEME[st]; L.shth = st; L.shsh = gearHash(sh.name) % 2 ? 'tower' : 'spiked'; L.shield = gearMix(T.m, '#2a2a30', 0.35); }
  const hm = eq.helm, ht = gearTheme(hm);
  if (ht) {
    const T = GEAR_THEME[ht], H = GEAR_HELM[ht] || GEAR_HELM.gold;
    {
      L.helm = H.helm; L.hcol = H.hc || T.m; if (H.horns) L.horns = H.horns; else if (H.helm !== 'horned') L.horns = null;
      L.plume = null; if (H.wings) L.hWings = T.m; if (H.halo) L.hHalo = T.c; if (H.spikes) L.hSpikes = T.c; if (H.gem) L.hGem = T.c;
    }
  }
  const ar = eq.armor, at = gearTheme(ar);
  if (at) {
    const T = GEAR_THEME[at]; L.trimGlow = T.c; L.emblem = T.c; L.ath = at;
    {
      L.pads = 1; L.padGlow = T.c;
      if (['fire', 'blood', 'chaos', 'bone', 'shadow', 'light'].includes(at)) L.spikes = 1;
      if (L.robe) { L.trim = gearMix(L.trim || T.c2, T.c, 0.6); L.robeRunes = T.c; L.cloth = gearMix(L.cloth, T.m, 0.3); if (L.mantle) L.mantle = gearMix(L.mantle, T.m, 0.45); }
      else if (L.metal) L.metal = gearMix(L.metal, T.m, 0.5);
      L.cape = L.cape ? gearMix(L.cape, T.m, 0.55) : gearMix(T.m, '#140c0a', 0.45); L.capeTrim = T.c;
    }
  }
  const gl = eq.gloves, gt = gearTheme(gl); if (gt) { const T = GEAR_THEME[gt]; L.glove = gearMix(L.glove || '#8a8a90', T.m, 0.6); L.gloveGlow = T.c; L.gloveSp = GEAR_SPIKY.includes(gt) ? 1 : 0; }
  const bo = eq.boots, bt = gearTheme(bo); if (bt) { const T = GEAR_THEME[bt]; L.boot = shade(gearMix(L.boot || '#5a5a60', T.m, 0.6), -25); L.bootGlow = T.c; L.bootMetal = gearMix('#b4b8c4', T.m, 0.55); L.bootSp = GEAR_SPIKY.includes(bt) ? 1 : 0; L.bootWing = ['wind', 'holy', 'gold'].includes(bt) ? 1 : 0; }
  // 戒指：戒指 1 戴在持武器的手上，戒指 2 戴在另一只手上
  const rg2 = it => { if (!it) return 0; const th = gearTheme(it); return th ? [GEAR_THEME[th].c, 1] : [it.rarity === 'rare' ? '#ffe066' : '#7b8cff', 0]; };
  const r1 = rg2(eq.ring1), r2 = rg2(eq.ring2); if (r1 || r2) L.rings = [r1, r2];
  const am = eq.amulet, amt = gearTheme(am); if (amt) L.amulet = GEAR_THEME[amt].c;
  return L;
}
{
  const basePL = playerLook; playerLook = function (p) { return gearDecorate(basePL(p), p.eq); };
  const baseML = mercLook; mercLook = function (type) { const L = baseML(type); const m = G.p && G.p.merc; return m && m.eq ? gearDecorate(L, m.eq) : L; };
}

// ---------- 武器造型 ----------
let GEAR_TIP = null;
function gearWeaponShape(c, L, s) {
  const T = GEAR_THEME[L.wth] || GEAR_THEME.gold, m = L.wcol || '#b8bcc8', gc = T.c, gc2 = T.c2;
  const mg = (y0, y1) => lg(c, 0, y0, 0, y1, [shade(m, 40), shade(m, 110), m, shade(m, -65)]);
  const gold = (y0, y1) => lg(c, 0, y0, 0, y1, ['#fff0b0', '#d8a840', '#5a3a10']);
  const grip = (x0, x1, r) => { seg(c, x0, 0, x1, 0, r, r, '#2a1a10'); c.strokeStyle = col(gc, 20, 0.55); c.lineWidth = 0.35; for (let x = x0 + 0.4; x < x1; x += 1.1) { c.beginPath(); c.moveTo(x, -r); c.lineTo(x + 0.7, r); c.stroke(); } };
  const gem = (x, y, r) => { fdot(c, x, y, r * 1.25, '#3a2a10'); fdot(c, x, y, r, shade(gc, -25)); fdot(c, x - r * 0.3, y - r * 0.3, r * 0.42, gc2); glowDot(c, x, y, r * 3.4, gc, 0.65); };
  const glowLine = (pts, wd, a = 0.4) => { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(gc, 0, a); c.lineWidth = wd; c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); c.restore(); };
  const pulse = 0.75 + Math.sin(s.t * 5) * 0.25;
  let tip = 16;
  switch (L.wsh) {
    case 'flame': case 'kris': {
      const len = L.wsh === 'flame' ? 21 : 12, wd = L.wsh === 'flame' ? 1.5 : 1.0, amp = L.wsh === 'flame' ? 0.5 : 0.45;
      grip(L.wsh === 'flame' ? -4 : -3, 1, 0.8); gem(L.wsh === 'flame' ? -4.9 : -3.8, 0, 0.9);
      c.beginPath(); c.moveTo(1, -1.2); c.quadraticCurveTo(1.2, -4, 3.8, -5.2); c.quadraticCurveTo(2.6, -2.6, 2.6, -1.1); c.lineTo(2.6, 1.1); c.quadraticCurveTo(2.6, 2.6, 3.8, 5.2); c.quadraticCurveTo(1.2, 4, 1, 1.2); c.closePath(); pathFill(c, gold(-5, 5), 0.35);
      c.beginPath(); c.moveTo(2.6, -wd); for (let x = 3; x < len - 2.5; x += 0.6) c.lineTo(x, -(wd + Math.sin(x * 1.1) * amp) * (1 - x / len * 0.35)); c.lineTo(len, 0);
      for (let x = len - 2.5; x >= 3; x -= 0.6) c.lineTo(x, (wd + Math.sin(x * 1.1 + 1.4) * amp) * (1 - x / len * 0.35)); c.lineTo(2.6, wd); c.closePath(); pathFill(c, mg(-wd - 0.6, wd + 0.6), 0.4);
      glowLine([[3.4, 0], [len - 2.4, 0]], 1.5 * pulse, 0.55); glowLine([[3.4, 0], [len - 2.4, 0]], 0.35, 0.9);
      gem(1.8, 0, 0.7); tip = len; break;
    }
    case 'rune': {
      const len = 20, wd = 1.9; grip(-4.2, 1, 0.85); gem(-5.1, 0, 0.9);
      poly(c, [[0.8, -5.6], [2.8, -4.6], [2.6, -1.2], [2.6, 1.2], [2.8, 4.6], [0.8, 5.6], [1.6, 0]], gold(-5.6, 5.6), 'rgba(0,0,0,0.5)', 0.35);
      poly(c, [[2.6, -wd], [len - 3, -wd * 0.92], [len, 0], [len - 3, wd * 0.92], [2.6, wd]], mg(-wd, wd), 'rgba(0,0,0,0.5)', 0.4);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(gc, 30, 0.95 * pulse); c.lineWidth = 0.45;
      for (let i = 0; i < 5; i++) { const x = 4.2 + i * 2.8; c.beginPath(); c.moveTo(x, -0.8); c.lineTo(x + 1, 0.8); c.moveTo(x + 1, -0.8); c.lineTo(x + 0.3, 0); c.moveTo(x - 0.2, 0.5); c.lineTo(x + 0.6, 0.5); c.stroke(); }
      c.restore(); glowLine([[3.6, 0], [len - 3, 0]], 2.6, 0.22); gem(1.9, 0, 0.75); tip = len; break;
    }
    case 'curve': {
      grip(-4, 1, 0.8); gem(-4.8, 0, 0.85); c.beginPath(); c.ellipse(1.8, 0, 0.9, 3.4, 0, 0, 6.283); pathFill(c, gold(-3.4, 3.4), 0.35);
      c.beginPath(); c.moveTo(2.4, -1.1); c.quadraticCurveTo(11, -1.6, 19.4, -4.8); c.quadraticCurveTo(17.4, -0.6, 11, 1.6); c.quadraticCurveTo(6, 2, 2.4, 1.1); c.closePath(); pathFill(c, mg(-4, 2), 0.4);
      c.fillStyle = shade(m, -40); for (let x = 6; x < 16; x += 2.2) { const y = -1.3 - (x - 2) * (x - 2) * 0.012; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 0.7, y - 1); c.lineTo(x + 1.4, y - 0.1); c.fill(); }
      glowLine([[3, 0.9], [10, 1.2], [17, -1.6], [19.2, -4.5]], 1.2 * pulse, 0.6); tip = 18.5; break;
    }
    case 'winged': {
      const len = 30; grip(-7, 1.2, 0.95); gem(-8.1, 0, 1.2);
      for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(1.6, sd * 1.4); c.quadraticCurveTo(-0.5, sd * 6.5, 5.8, sd * 9); c.quadraticCurveTo(4.8, sd * 5, 3.6, sd * 2); c.closePath(); pathFill(c, gold(-9, 9), 0.4); c.strokeStyle = 'rgba(90,60,10,0.6)'; c.lineWidth = 0.3; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(2.2, sd * 1.6); c.lineTo(2 + i * 1.1, sd * (3 + i * 1.6)); c.stroke(); } }
      poly(c, [[3, -2.3], [len - 4.5, -2], [len, 0], [len - 4.5, 2], [3, 2.3]], mg(-2.3, 2.3), 'rgba(0,0,0,0.5)', 0.45);
      c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.4; c.beginPath(); c.moveTo(4, 0); c.lineTo(len * 0.75, 0); c.stroke();
      glowLine([[4, 0], [len - 3, 0]], 2.2 * pulse, 0.5); glowLine([[3, -2.2], [len - 4.5, -1.9], [len, 0]], 0.5, 0.7); gem(2.6, 0, 1.2); tip = len; break;
    }
    case 'cleaver': {
      const len = 27; grip(-7, 1.4, 1); gem(-8, 0, 1.1); poly(c, [[1.2, -4.4], [3, -4.4], [3, 4.4], [1.2, 4.4]], gold(-4.4, 4.4), 'rgba(0,0,0,0.5)', 0.35);
      c.beginPath(); c.moveTo(3, -2.4); c.lineTo(len - 5, -2.8); c.lineTo(len, -4); c.lineTo(len, -0.6); c.lineTo(len - 2.4, 3.6); c.lineTo(3, 2.8); c.closePath(); pathFill(c, mg(-4, 3.6), 0.45);
      for (const x of [8, 12, 16]) fdot(c, x, -2.7, 0.75, '#160c08');
      fdot(c, len - 6, 0.2, 1.5, '#100808'); glowDot(c, len - 6, 0.2, 4.5 * pulse, gc, 0.8); fdot(c, len - 6, 0.2, 0.7, gc2);
      glowLine([[3.4, 2.6], [len - 2.6, 3.3], [len, -0.4]], 1.1 * pulse, 0.65); tip = len - 2; break;
    }
    case 'fang': {
      grip(-3, 1, 0.75); fdot(c, 1.5, 0, 1.6, '#e8e0c8'); fdot(c, 1.5, 0, 0.8, shade(gc, -20));
      c.beginPath(); c.moveTo(1.8, -1.2); c.quadraticCurveTo(8, -1.8, 12.4, 2); c.quadraticCurveTo(7, 0.6, 1.8, 1.2); c.closePath(); pathFill(c, mg(-2, 2), 0.35);
      glowLine([[2.4, -0.6], [8, -0.9], [12.2, 1.8]], 0.9 * pulse, 0.7); glowDot(c, 12, 1.8, 3.6 * pulse, gc, 0.8); tip = 12; break;
    }
    case 'double': case 'crescent': {
      seg(c, -4, 0, 18, 0, 0.95, 0.85, '#3a2414'); grip(-4, 1.5, 1);
      for (let x = 3; x < 11; x += 2.4) { c.fillStyle = '#c8a050'; c.fillRect(x, -1, 0.6, 2); }
      const sides = L.wsh === 'double' ? [-1, 1] : [-1];
      for (const sd of sides) {
        c.beginPath();
        if (L.wsh === 'double') { c.moveTo(11.5, sd * 0.9); c.lineTo(9.8, sd * 7); c.quadraticCurveTo(14.2, sd * 10.4, 18.8, sd * 7.2); c.quadraticCurveTo(15.8, sd * 3.6, 16.2, sd * 0.9); }
        else { c.moveTo(11, -1); c.quadraticCurveTo(12, -6, 8.6, -10.4); c.quadraticCurveTo(19.6, -9.6, 21.4, 1); c.quadraticCurveTo(19.4, 7, 12, 8.4); c.quadraticCurveTo(14, 4, 12, 1); }
        c.closePath(); pathFill(c, mg(-10, 8), 0.45);
        if (L.wsh === 'double') glowLine([[9.8, sd * 7], [14.2, sd * 9.2], [18.8, sd * 7.2]], 1.2 * pulse, 0.65);
        else { glowLine([[8.6, -10.4], [15, -9], [21.4, 1], [19.4, 6], [12, 8.4]], 1.3 * pulse, 0.65); c.strokeStyle = col(gc, 40, 0.8); c.lineWidth = 0.35; c.beginPath(); c.arc(14.6, -0.6, 2.4, 0, 6.283); c.stroke(); }
      }
      poly(c, [[17.6, -0.8], [22.4, 0], [17.6, 0.8]], mg(-1, 1), 'rgba(0,0,0,0.5)', 0.3); gem(14, 0, 0.95); tip = 19; break;
    }
    case 'star': {
      seg(c, -4, 0, 13, 0, 0.9, 0.9, '#2e1c0e'); grip(-4, 1, 1);
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; const bx = 16.4 + Math.cos(a) * 3.1, by = Math.sin(a) * 3.1, tx = 16.4 + Math.cos(a) * 6.4, ty = Math.sin(a) * 6.4; poly(c, [[bx - Math.sin(a) * 0.9, by + Math.cos(a) * 0.9], [tx, ty], [bx + Math.sin(a) * 0.9, by - Math.cos(a) * 0.9]], shade(m, (i % 2) * 30 - 10), 'rgba(0,0,0,0.45)', 0.3); }
      c.beginPath(); c.arc(16.4, 0, 3.4, 0, 6.283); pathFill(c, rg(c, 15.4, -1.2, 0.3, 3.8, [shade(m, 100), m, shade(m, -70)]), 0.45);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(gc, 20, 0.8 * pulse); c.lineWidth = 0.5; c.beginPath(); c.arc(16.4, 0, 2.4, 0, 6.283); c.stroke(); c.restore();
      glowDot(c, 16.4, 0, 8 * pulse, gc, 0.45); tip = 16.4; break;
    }
    case 'orb': {
      seg(c, -4, 0, 14, 0, 0.9, 0.9, '#3a2414'); grip(-4, 1, 1);
      for (let i = 0; i < 6; i++) { const aa = i / 6 * 6.283; poly(c, [[12.6 + Math.cos(aa) * 1.6, Math.sin(aa) * 1.6], [14.2 + Math.cos(aa + 0.3) * 5, Math.sin(aa + 0.3) * 5], [16 + Math.cos(aa + 0.6) * 1.6, Math.sin(aa + 0.6) * 1.6]], gold(-5, 5), 'rgba(0,0,0,0.45)', 0.3); }
      const ox = 20.6 + Math.sin(s.t * 3) * 0.5;
      glowDot(c, ox, 0, 7 * pulse, gc, 0.7); fdot(c, ox, 0, 1.8, gc); fdot(c, ox - 0.5, -0.5, 0.7, gc2);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(gc2, 0, 0.7); c.lineWidth = 0.35; c.beginPath(); c.ellipse(ox, 0, 3.2, 1.2, s.t * 2, 0, 6.283); c.stroke(); c.restore(); tip = ox; break;
    }
    case 'crystal': case 'ring': case 'skullx': {
      const staff = L.weapon === 'staff';
      if (staff) { c.beginPath(); c.moveTo(-15, -0.85); for (let x = -15; x <= 19; x += 2.5) c.lineTo(x, -0.95 + Math.sin(x * 0.9) * 0.3); for (let x = 19; x >= -15; x -= 2.5) c.lineTo(x, 0.95 + Math.sin(x * 1.3) * 0.3); c.closePath(); pathFill(c, lg(c, 0, -1.2, 0, 1.2, ['#6a5040', '#3a2418', '#1a0e06']), 0.4); for (const x of [-8, -1, 6, 15]) { c.fillStyle = '#d8b050'; c.fillRect(x, -1.2, 1.1, 2.4); } }
      else { seg(c, -2, 0, 9.5, 0, 0.8, 0.55, '#3a2a1a'); c.fillStyle = '#d8b050'; c.fillRect(-0.5, -0.95, 1, 1.9); c.fillRect(8.4, -0.85, 0.9, 1.7); }
      const hx = staff ? 22 : 12;
      if (L.wsh === 'crystal') {
        const shards = staff ? [[0, 4.2, 1.5], [-0.9, 3, 1], [0.9, 3, 1]] : [[0, 3, 1.2]];
        for (const [a, ln, wd] of shards) { c.save(); c.translate(hx - (staff ? 2.4 : 1.6), 0); c.rotate(a); poly(c, [[0, 0], [ln * 0.5, -wd], [ln, 0], [ln * 0.5, wd]], lg(c, 0, -wd, ln, wd, [gc2, gc, shade(gc, -90)]), col(gc, -60, 0.8), 0.3); c.restore(); }
        for (let i = 0; i < 3; i++) { const a = s.t * 3 + i * 2.094, r = staff ? 4.6 : 3.2; fdot(c, hx + Math.cos(a) * r, Math.sin(a) * r * 0.6, 0.45, gc2); }
      } else if (L.wsh === 'ring') {
        c.beginPath(); c.ellipse(hx, 0, 3.8, 3.8, 0, 0, 6.283); c.strokeStyle = '#4a3010'; c.lineWidth = 1.6; c.stroke(); c.strokeStyle = '#e0b850'; c.lineWidth = 0.9; c.stroke();
        for (const a of [0.6, -0.6, 2.5, -2.5]) poly(c, [[hx + Math.cos(a) * 3.6, Math.sin(a) * 3.6], [hx + Math.cos(a) * 5.6, Math.sin(a) * 5.6], [hx + Math.cos(a + 0.2) * 3.8, Math.sin(a + 0.2) * 3.8]], '#e0b850');
        fdot(c, hx, 0, 1.7, gc); fdot(c, hx - 0.5, -0.5, 0.6, gc2);
      } else {
        const sx = hx - 0.6; c.beginPath(); c.ellipse(sx, 0, 3, 2.7, 0, 0, 6.283); pathFill(c, rg(c, sx - 0.8, -1, 0.3, 3.4, ['#f8f0dc', '#c8c0a0', '#6a6450']), 0.4);
        for (const sd of [-1, 1]) { c.beginPath(); c.moveTo(sx - 1.6, sd * 1.8); c.quadraticCurveTo(sx - 4.6, sd * 5.6, sx - 1.2, sd * 7.2); c.quadraticCurveTo(sx - 2.6, sd * 4.6, sx - 0.2, sd * 2.2); c.closePath(); pathFill(c, lg(c, sx, 0, sx, sd * 7, ['#e8dcc0', '#8a7a5a']), 0.3); }
        for (const y of [-1, 1]) { fdot(c, sx + 1, y, 0.75, '#100808'); glowDot(c, sx + 1, y, 2, gc, 0.9); }
        c.fillStyle = '#d8d0b8'; c.fillRect(sx + 2.2, -0.8, 0.9, 1.6);
      }
      glowDot(c, hx, 0, (staff ? 9 : 6) * pulse, gc, 0.6); tip = hx; break;
    }
    case 'bonewand': {
      seg(c, -2, 0, 10, 0, 0.8, 0.6, '#e8e0c8'); for (const x of [1.5, 4.5, 7.5]) fdot(c, x, 0, 1, '#d8d0b8');
      c.beginPath(); c.ellipse(12, 0, 2.1, 1.9, 0, 0, 6.283); pathFill(c, rg(c, 11.4, -0.6, 0.2, 2.4, ['#f8f0dc', '#c8c0a0', '#6a6450']), 0.35);
      for (const y of [-0.7, 0.7]) { fdot(c, 12.6, y, 0.5, '#100808'); glowDot(c, 12.6, y, 1.8, gc, 0.9); }
      glowDot(c, 12, 0, 6 * pulse, gc, 0.5); tip = 12; break;
    }
  }
  return tip;
}
{
  const baseDW = drawWeapon;
  drawWeapon = function (c, L, s, hx, hy, ang, k) {
    if (L.wsh === 'ornate' || L.wsh === 'feather') {
      baseDW(c, L, s, hx, hy, ang, k);
      const T = GEAR_THEME[L.wth] || GEAR_THEME.gold, gc = T.c;
      c.save(); c.translate(hx, hy); c.scale(Math.abs(VC) < 0.25 ? (VC < 0 ? -0.25 : 0.25) : VC, 1);
      for (const sd of [-1, 1]) {
        if (L.wsh === 'ornate') { c.strokeStyle = '#d8b050'; c.lineWidth = 0.8; c.beginPath(); c.arc(-2.6, sd * 15.4, 1.3, 0, 6.283); c.stroke(); poly(c, [[3.6, sd * 3], [7.4, sd * 5.4], [4, sd * 6.2]], '#c8ccd8', 'rgba(0,0,0,0.5)', 0.3); }
        else for (let i = 0; i < 3; i++) { const y = sd * (6 + i * 3), x = 4.4 - i * 0.7; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 3.4, y + sd * 0.6, x + 4.6, y + sd * 2.4); c.quadraticCurveTo(x + 2, y + sd * 2, x, y + sd * 1.2); c.closePath(); pathFill(c, lg(c, x, y, x + 4, y, [T.c2, gc]), 0.25); }
      }
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(gc, 30, 0.75); c.lineWidth = 0.7; c.beginPath(); c.moveTo(-1.6, -15); c.lineTo(-1.8, 0); c.lineTo(-1.6, 15); c.stroke(); c.restore();
      fdot(c, 3.6, 0, 1.2, shade(gc, -20)); glowDot(c, 3.6, 0, 4, gc, 0.7);
      GEAR_TIP = c.getTransform().transformPoint(new DOMPoint(3.6, 0));
      c.restore(); return;
    }
    if (!L.wsh || L.weapon === 'bow') {
      baseDW(c, L, s, hx, hy, ang, k);
      if (L.wth) { const T = GEAR_THEME[L.wth]; const len = L.weapon === 'great' ? 24 : L.weapon === 'dagger' ? 8 : L.weapon === 'bow' ? 2 : L.weapon === 'staff' ? 21 : 14; const kk = Math.max(0.3, k); GEAR_TIP = c.getTransform().transformPoint(new DOMPoint(hx + Math.cos(ang) * len * kk, hy + Math.sin(ang) * len * kk)); }
      return;
    }
    c.save(); c.translate(hx, hy); c.rotate(ang); c.scale(Math.max(0.3, k), 1);
    const tip = gearWeaponShape(c, L, s);
    GEAR_TIP = c.getTransform().transformPoint(new DOMPoint(tip, 0));
    c.restore();
  };
  const baseRF = renderFig;
  renderFig = function (L, st, sc, opts, out) {
    GEAR_TIP = null; const r = baseRF(L, st, sc, opts, out);
    r.tipOff = GEAR_TIP && L.wth ? [GEAR_TIP.x - r.ax, GEAR_TIP.y - r.ay] : null;
    return r;
  };
}

// ---------- 盾牌 ----------
{
  const baseDS = drawShield;
  drawShield = function (c, L, x, y, kx, backSide) {
    if (!L.shsh) return baseDS(c, L, x, y, kx, backSide);
    const T = GEAR_THEME[L.shth] || GEAR_THEME.gold, sc = backSide ? '#3a2a1a' : L.shield, rim = gearMix(T.m, '#e0c060', 0.35);
    c.save(); c.translate(x, y - 1); c.scale(0.82 * kx, 1);
    if (L.shsh === 'tower') {
      const path = () => { c.beginPath(); c.moveTo(-5.8, -9.8); c.quadraticCurveTo(0, -11.4, 5.8, -9.8); c.lineTo(5.8, 3); c.quadraticCurveTo(5.4, 8.4, 0, 12); c.quadraticCurveTo(-5.4, 8.4, -5.8, 3); c.closePath(); };
      path(); pathFill(c, shadeG(c, 0, 0, 10, sc, 40, -62), 0.6); c.strokeStyle = rim; c.lineWidth = 1.2; c.stroke();
      if (!backSide) {
        c.save(); path(); c.clip(); c.strokeStyle = col(rim, -40, 0.7); c.lineWidth = 0.5; c.beginPath(); c.moveTo(-4.6, -8.4); c.quadraticCurveTo(0, -9.8, 4.6, -8.4); c.lineTo(4.6, 2.6); c.quadraticCurveTo(4.2, 7.2, 0, 10.4); c.quadraticCurveTo(-4.2, 7.2, -4.6, 2.6); c.closePath(); c.stroke(); c.restore();
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(T.c, 20, 0.85); c.lineWidth = 0.6;
        for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; c.beginPath(); c.moveTo(Math.cos(a) * 1.8, -0.5 + Math.sin(a) * 1.8); c.lineTo(Math.cos(a) * (i % 2 ? 3.2 : 4.6), -0.5 + Math.sin(a) * (i % 2 ? 3.2 : 4.6)); c.stroke(); }
        c.restore(); fdot(c, 0, -0.5, 1.4, shade(T.c, -30)); fdot(c, -0.4, -0.9, 0.5, T.c2); glowDot(c, 0, -0.5, 5, T.c, 0.6);
      }
    } else {
      for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; poly(c, [[Math.cos(a - 0.2) * 6.6, Math.sin(a - 0.2) * 6.6], [Math.cos(a) * 9, Math.sin(a) * 9], [Math.cos(a + 0.2) * 6.6, Math.sin(a + 0.2) * 6.6]], rim, 'rgba(0,0,0,0.5)', 0.3); }
      c.beginPath(); c.arc(0, 0, 7, 0, 6.283); pathFill(c, shadeG(c, 0, 0, 7, sc, 35, -60), 0.6); c.strokeStyle = rim; c.lineWidth = 1.1; c.stroke();
      if (!backSide) {
        c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(T.c, 20, 0.8); c.lineWidth = 0.6; c.beginPath(); c.arc(0, 0, 4.4, 0, 6.283); c.stroke(); c.restore();
        poly(c, [[-1.4, 0], [0, -1.4], [1.4, 0], [0, 1.4]], shade(rim, 30)); fdot(c, 0, 0, 0.8, T.c); glowDot(c, 0, 0, 5, T.c, 0.55);
      }
    }
    c.restore();
  };
}

// ---------- 头盔装饰 ----------
function gearHelmWing(c, L, sd, far) {
  const wc = far ? shade(L.hWings, -45) : L.hWings;
  // 横向展开的翼：根部贴在头盔两侧，向外平伸并略向后掠，下缘为三片羽
  const B = headPt(sd * Math.PI / 2, 0.45, 0.6), B2 = headPt(sd * Math.PI / 2, -0.1, 0.6);
  const P1 = PP(HX - 1.4, HY - 3.4, sd * (HR + 4.6)), P2 = PP(HX - 4.2, HY - 3.8, sd * (HR + 9));
  const F = [PP(HX - 4.4, HY - 1.6, sd * (HR + 8)), PP(HX - 3.8, HY - 0.6, sd * (HR + 6.2)), PP(HX - 3, HY + 0.2, sd * (HR + 4.2))];
  const M = [PP(HX - 3.4, HY - 2.2, sd * (HR + 7.2)), PP(HX - 3, HY - 1.4, sd * (HR + 5.4)), PP(HX - 2, HY - 0.6, sd * (HR + 2.8))];
  c.beginPath(); c.moveTo(B[0], B[1]); c.quadraticCurveTo(P1[0], P1[1], P2[0], P2[1]);
  for (let i = 0; i < 3; i++) { c.lineTo(F[i][0], F[i][1]); c.lineTo(M[i][0], M[i][1]); }
  c.lineTo(B2[0], B2[1]); c.closePath();
  pathFill(c, metalF(c, (B[0] + P2[0]) / 2, (B[1] + P2[1]) / 2, 6, wc), 0.45);
  c.strokeStyle = col(wc, 90, far ? 0.25 : 0.6); c.lineWidth = 0.4; c.beginPath(); c.moveTo(B[0], B[1]); c.quadraticCurveTo(P1[0], P1[1] + 0.4, P2[0], P2[1] + 0.4); c.stroke();
  c.strokeStyle = col(wc, -60, 0.6); c.lineWidth = 0.35; for (const P of M) { const R0 = [lerp(B[0], B2[0], 0.5), lerp(B[1], B2[1], 0.5)]; c.beginPath(); c.moveTo(R0[0], R0[1]); c.lineTo(lerp(R0[0], P[0], 0.92), lerp(R0[1], P[1], 0.92)); c.stroke(); }
}
function gearHelmSpikes(c, L) {
  const C = PP(HX, HY, 0), hc = L.hcol || '#a0a0a8', pts = [];
  for (let i = 0; i < 9; i++) pts.push(-Math.PI + i * (2 * Math.PI / 9) + 0.2);
  pts.sort((a, b) => visA(a) - visA(b));
  for (const p of pts) {
    const q = headPt(p, 0.72, 0.6), far = visA(p) < 0, h = 3.4 + (Math.abs(Math.cos(p)) > 0.9 ? 1.2 : 0);
    const tx = q[0] + (q[0] - C[0]) * 0.3, ty = q[1] - h;
    poly(c, [[q[0] - 0.75, q[1] + 0.3], [tx, ty], [q[0] + 0.75, q[1] + 0.3]], far ? shade(hc, -50) : metalF(c, q[0], q[1] - 2, 2, hc), 'rgba(0,0,0,0.5)', 0.3);
    if (!far) glowDot(c, tx, ty + 0.6, 1.6, L.hSpikes, 0.6);
  }
}
{
  const baseDH = drawHead;
  drawHead = function (c, L, s) {
    if (L.hWings) for (const sd of [-1, 1]) if (DP(0, sd) < 0) gearHelmWing(c, L, sd, true);
    baseDH(c, L, s);
    if (L.hSpikes) gearHelmSpikes(c, L);
    if (L.hWings) for (const sd of [-1, 1]) if (DP(0, sd) >= 0) gearHelmWing(c, L, sd, false);
    if (L.hGem && visA(0) > 0.12) { const q = headPt(0, L.helm === 'crown' ? 0.62 : 0.5, L.helm === 'crown' ? 0.5 : 0.95); fdot(c, q[0], q[1], 0.95, '#2a1a08'); fdot(c, q[0], q[1], 0.72, L.hGem); fdot(c, q[0] - 0.25, q[1] - 0.25, 0.28, '#ffffff'); glowDot(c, q[0], q[1], 3.2, L.hGem, 0.75); }
    if (L.hHalo) {
      const C = PP(HX - 0.6, HY - HR - 3.8, 0), pu = 0.8 + Math.sin(s.t * 4) * 0.2;
      c.save(); c.globalCompositeOperation = 'lighter';
      c.strokeStyle = col(L.hHalo, 0, 0.3 * pu); c.lineWidth = 2.6; c.beginPath(); c.ellipse(C[0], C[1], 4.4, 1.5, 0, 0, 6.283); c.stroke();
      c.strokeStyle = col(L.hHalo, 70, 0.95); c.lineWidth = 0.7; c.stroke(); c.restore();
    }
  };
}

// ---------- 护甲 / 披风 / 手套 / 项链 ----------
{
  const baseDT = drawTorso;
  drawTorso = function (c, L, s) {
    baseDT(c, L, s);
    const b = L.bulk || 1;
    if (L.robeRunes) { c.save(); c.globalCompositeOperation = 'lighter'; surfLine(c, [[-0.55, -45.5, b], [-0.25, -41, b], [0, -36, b], [0.12, -29, b]], 0.55, col(L.robeRunes, 30, 0.85)); surfLine(c, [[-1.6, -36, b], [-1.2, -33, b], [-1.5, -30, b]], 0.45, col(L.robeRunes, 0, 0.6)); surfLine(c, [[1.6, -36, b], [1.2, -33, b], [1.5, -30, b]], 0.45, col(L.robeRunes, 0, 0.6)); c.restore(); }
    if (L.amulet && visA(0) > 0.1) { surfLine(c, [[-0.95, -46.6, b], [-0.4, -44.9, b], [0, -44.4, b], [0.4, -44.9, b], [0.95, -46.6, b]], 0.3, '#d8b050'); const q = surf(0, -43.6, b, 0.6); fdot(c, q[0], q[1], 0.85, '#3a2a10'); fdot(c, q[0], q[1], 0.6, L.amulet); glowDot(c, q[0], q[1], 2.6, L.amulet, 0.7); }
    if (L.emblem) {
      const v = visA(0);
      if (v > 0.2) {
        const q = surf(0, -38.6, b, 0.9), k = Math.min(1, v * 1.2), pu = 0.8 + Math.sin(s.t * 4) * 0.2;
        poly(c, [[q[0], q[1] - 2.6], [q[0] + 1.8 * k, q[1]], [q[0], q[1] + 2.6], [q[0] - 1.8 * k, q[1]]], '#3a2a10');
        poly(c, [[q[0], q[1] - 1.9], [q[0] + 1.25 * k, q[1]], [q[0], q[1] + 1.9], [q[0] - 1.25 * k, q[1]]], lg(c, q[0], q[1] - 2, q[0], q[1] + 2, ['#ffffff', L.emblem, shade(L.emblem, -70)]));
        glowDot(c, q[0], q[1], 5 * pu, L.emblem, 0.6);
      } else if (v < -0.3 && !L.cape) { const q = surf(Math.PI, -38, b, 0.9); glowDot(c, q[0], q[1], 3.4, L.emblem, 0.4); }
    }
  };
  const basePD = drawPauldron;
  drawPauldron = function (c, L, x, y, far) {
    basePD(c, L, x, y, far);
    if (!L.padGlow) return;
    const b = L.bulk || 1;
    if (L.bonePads) { glowDot(c, x + 0.6, y + 0.2, 2.6, L.padGlow, far ? 0.35 : 0.8); return; }
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(L.padGlow, 20, far ? 0.35 : 0.85); c.lineWidth = 0.5;
    const w = 4.7 * b; c.beginPath(); c.moveTo(x - w, y + 1.6); c.quadraticCurveTo(x - w * 0.95, y - 3.6, x + 0.3, y - 4.1); c.quadraticCurveTo(x + w * 0.98, y - 3.4, x + w, y + 1.4); c.stroke(); c.restore();
    if (!far) { fdot(c, x + 0.4, y - 0.6, 0.75, L.padGlow); glowDot(c, x + 0.4, y - 0.6, 2.4, L.padGlow, 0.6); }
    if (L.spikes) for (const dx of [-2.6, 2.2]) poly(c, [[x + dx - 0.8, y - 2.6], [x + dx * 1.3, y - 6.4], [x + dx + 0.8, y - 2.8]], metalF(c, x + dx, y - 4, 2, shade(L.metal || '#999', far ? -40 : 0)), 'rgba(0,0,0,0.4)', 0.3);
  };
  const baseDC = drawCape;
  drawCape = function (c, L, s) {
    baseDC(c, L, s);
    if (!L.capeTrim) return;
    const sw = s.moving ? 3 : 1, wv = Math.sin(s.t * 3) * 0.8 * sw, b = L.bulk || 1;
    const botP = (k) => { const r = lerp(-7.2, 7.2, k) * b; return PP(-6.5 - sw * 1.8 + wv * 0.5 + 2.6 * (r / (7.2 * b)) ** 2, -5.8 + Math.sin(k * 9 + s.t * 3) * 0.6, r); };
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(L.capeTrim, 0, 0.55); c.lineWidth = 0.9; c.beginPath();
    for (let i = 0; i <= 10; i++) { const q = botP(i / 10); i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke(); c.restore();
    if (VS < -0.2) {
      const q = PP(-6.2, -30, 0), k = Math.min(1, -VS);
      c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(L.capeTrim, 20, 0.75 * k); c.lineWidth = 0.6;
      c.beginPath(); c.ellipse(q[0], q[1], 3.4, 3.4, 0, 0, 6.283); c.stroke();
      c.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; const a2 = a + 2.094 * 1; c.moveTo(q[0] + Math.cos(a) * 3.4, q[1] + Math.sin(a) * 3.4); c.lineTo(q[0] + Math.cos(a2) * 3.4, q[1] + Math.sin(a2) * 3.4); } c.stroke(); c.restore();
    }
  };
  // 手套：前臂上的喇叭形护手（发光边 + 符文点），指节护板，部分主题带尖刺
  let FT = 0; const s_t = () => FT; // 手部绘制拿不到动画时间：由紧挨着先画的手臂记下
  const baseArm = drawArm;
  drawArm = function (c, L, s, J, side, dk) {
    FT = s.t || 0;
    baseArm(c, L, s, J, side, dk);
    if (!L.gloveGlow || L.t === 'skel' || L.robe) return;
    const b = L.bulk || 1, P = k => [lerp(J.E[0], J.H[0], k), lerp(J.E[1], J.H[1], k)], far = dk < -20, gc = L.gloveGlow;
    const m = shade(L.glove, dk);
    segP(c, P(0.5), P(0.9), 2.75 * b, 2.05 * b, m, true); // 护手主体：靠肘一端张开
    const R0 = P(0.5), ex = J.H[0] - J.E[0], ey = J.H[1] - J.E[1], el = Math.hypot(ex, ey) || 1, nx = -ey / el, ny = ex / el;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.strokeStyle = col(gc, 30, far ? 0.35 : 0.9); c.lineWidth = 0.55; c.beginPath(); c.moveTo(R0[0] + nx * 2.7 * b, R0[1] + ny * 2.7 * b); c.lineTo(R0[0] - nx * 2.7 * b, R0[1] - ny * 2.7 * b); c.stroke();
    const R1 = P(0.7); fdot(c, R1[0], R1[1], 0.65, col(gc, 60, 0.95)); glowDot(c, R1[0], R1[1], 2.6, gc, far ? 0.2 : 0.45);
    c.restore();
    if (L.gloveSp && !far) for (const sd of [1, -1]) { const q = P(0.6); poly(c, [[q[0] + nx * sd * 2.4, q[1] + ny * sd * 2.4], [q[0] + nx * sd * 4.6 - ex / el * 0.8, q[1] + ny * sd * 4.6 - ey / el * 0.8], [q[0] + nx * sd * 2.2 + ex / el * 1.6, q[1] + ny * sd * 2.2 + ey / el * 1.6]], metalF(c, q[0], q[1], 2, m), 'rgba(0,0,0,0.45)', 0.25); }
  };
  const baseHand = drawHand;
  drawHand = function (c, L, J, dk) {
    baseHand(c, L, J, dk);
    const far = dk < -20, b = L.bulk || 1;
    if (L.gloveGlow) {
      c.beginPath(); c.ellipse(J.H[0], J.H[1] - 0.3, 1.5 * b, 0.75 * b, 0, 0, 6.283); pathFill(c, metalF(c, J.H[0], J.H[1], 1.6, shade(L.glove, dk + 30)), 0.25); // 指节护板
      glowDot(c, J.H[0], J.H[1], 3.6, L.gloveGlow, far ? 0.3 : 0.65);
    }
    const rg = L.rings && L.rings[J.side === 1 ? 0 : 1];
    if (rg) { // 戒指：手指上的一圈金环 + 宝石；暗金 / 套装戒指会发光、偶尔闪一下星芒
      const x = J.H[0] + 0.9 * VC, y = J.H[1] + 0.9;
      c.strokeStyle = far ? '#7a6230' : '#e8c060'; c.lineWidth = 0.55; c.beginPath(); c.ellipse(x, y, 0.95, 0.55, 0, 0, 6.283); c.stroke();
      fdot(c, x, y - 0.5, 0.55, rg[0]);
      if (rg[1]) {
        glowDot(c, x, y - 0.5, far ? 2.4 : 3.6, rg[0], far ? 0.35 : 0.8);
        const tw = Math.max(0, Math.sin(s_t() * 2.6 + J.side * 1.7)); if (tw > 0.75 && !far) { const k = (tw - 0.75) * 4 * 2.6; c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(rg[0], 80, 0.9); c.lineWidth = 0.35; c.beginPath(); c.moveTo(x - k, y - 0.5); c.lineTo(x + k, y - 0.5); c.moveTo(x, y - 0.5 - k); c.lineTo(x, y - 0.5 + k); c.stroke(); c.restore(); }
      }
    }
  };
  // 战靴：主题护胫（发光边线）、护膝（宝石）、发光靴尖；部分主题带尖刺或脚踝小翼
  const baseLeg = drawLeg;
  drawLeg = function (c, L, g, r, dk) {
    baseLeg(c, L, g, r, dk);
    if (!L.bootGlow || L.t === 'skel' || L.hoof) return;
    const b = L.bulk || 1, far = dk < -20, gc = L.bootGlow, m = shade(L.bootMetal, dk);
    const K = PP(g.kx, g.ky, r), A = PP(g.fx, g.fy, r), at = k => [lerp(K[0], A[0], k), lerp(K[1], A[1], k)];
    segP(c, at(0.22), at(0.92), 2.15 * b, 2.35 * b, m, true); // 护胫
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(gc, 20, far ? 0.3 : 0.8); c.lineWidth = 0.45;
    const p0 = at(0.28), p1 = at(0.88); c.beginPath(); c.moveTo(p0[0] + 0.6 * VC, p0[1]); c.lineTo(p1[0] + 0.6 * VC, p1[1]); c.stroke(); c.restore();
    const KP = PP(g.kx + 0.9, g.ky - 0.4, r); c.beginPath(); c.ellipse(KP[0], KP[1], 2.4 * b, 2.2 * b, 0, 0, 6.283); pathFill(c, metalF(c, KP[0], KP[1], 2.6, m), 0.35);
    fdot(c, KP[0], KP[1], 0.8, col(gc, 50, 1)); glowDot(c, KP[0], KP[1], 2.8, gc, far ? 0.25 : 0.6);
    if (L.bootSp && !far) poly(c, [[KP[0] - 1, KP[1] - 1.4], [KP[0] + 1.4 * VC, KP[1] - 4.4], [KP[0] + 1.2, KP[1] - 1]], metalF(c, KP[0], KP[1] - 3, 2, m), 'rgba(0,0,0,0.45)', 0.25);
    const tilt = -g.sa * 0.45, toe = [Math.cos(tilt), Math.sin(tilt)], T0 = PP(g.fx + toe[0] * 4, g.fy + 1 + toe[1] * 4, r);
    // 金属靴面 + 发光的靴尖边线
    const F0 = PP(g.fx + toe[0] * 0.6, g.fy + 0.6 + toe[1] * 0.6, r); segP(c, F0, T0, 1.75 * b, 1.35 * b, m, true);
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = col(gc, 30, far ? 0.3 : 0.85); c.lineWidth = 0.45; c.beginPath(); c.moveTo(F0[0], F0[1] - 1.2); c.lineTo(T0[0], T0[1] - 0.9); c.stroke(); c.restore();
    glowDot(c, T0[0], T0[1], 2.6, gc, far ? 0.25 : 0.6);
    if (L.bootWing) { const W0 = PP(g.fx - 1, g.fy - 0.4, r), dir = -Math.sign(VC || 1); c.beginPath(); c.moveTo(W0[0], W0[1]); c.quadraticCurveTo(W0[0] + dir * 3.2, W0[1] - 3.6, W0[0] + dir * 4.8, W0[1] - 2.2); c.quadraticCurveTo(W0[0] + dir * 3, W0[1] - 1.2, W0[0] + dir * 3.6, W0[1] + 0.2); c.quadraticCurveTo(W0[0] + dir * 1.8, W0[1] - 0.2, W0[0], W0[1] + 0.6); c.closePath(); pathFill(c, lg(c, W0[0], W0[1] - 3, W0[0], W0[1] + 1, ['#ffffff', shade(gc, 20), shade(gc, -50)]), 0.3); }
  };
}

// ---------- 实时效果：粒子 + 套装光环 ----------
function gearPart(th, x, y, z, sp) {
  const T = GEAR_THEME[th]; if (!T) return;
  const r = () => (Math.random() - 0.5) * sp, q = Math.random();
  const o = { x: x + r(), y: y + r(), z: z + r() * 0.7 };
  switch (T.pt) {
    case 'ember': part({ ...o, vx: r() * 3, vy: r() * 3, vz: 35 + q * 40, t: 0.55 + q * 0.4, s: 2.6, c: T.c, glow: T.rgb, drag: 0.97 }); if (q < 0.3) part({ ...o, vz: 50, t: 0.4, s: 1.2, c: T.c2, drag: 0.97 }); break;
    case 'frost': part({ ...o, vx: r() * 3, vy: r() * 3, vz: -8 - q * 14, t: 0.8, s: 1.3, c: T.c2, shard: true, spin: 3, rot: q * 6, drag: 0.98 }); if (q < 0.4) part({ ...o, vz: 6, t: 0.7, s: 2.4, c: T.c, glow: T.rgb, drag: 1 }); break;
    case 'spark': part({ ...o, vx: r() * 14, vy: r() * 14, vz: r() * 14, t: 0.22, s: 2.2, c: T.c2, streak: 0.04, drag: 0.9 }); if (q < 0.35) part({ ...o, t: 0.18, s: 4, c: T.c, glow: T.rgb }); break;
    case 'bubble': part({ ...o, vz: 16 + q * 18, vx: r() * 2, vy: r() * 2, t: 0.9, s: 2.4, c: T.c, glow: T.rgb, drag: 1 }); break;
    case 'drip': part({ ...o, vz: -6, grav: 150, t: 0.9, s: 1.7, c: '#d01818', add: false, drag: 1 }); if (q < 0.4) part({ ...o, vz: 10, t: 0.5, s: 2.6, c: T.c, glow: T.rgb }); break;
    case 'wisp': part({ ...o, vz: 18 + q * 12, vx: r() * 3, vy: r() * 3, t: 1.1, s: 2.8, c: T.c, glow: T.rgb, drag: 0.95, grow: 0.6 }); break;
    case 'leaf': part({ ...o, vz: 6, vx: r() * 6, vy: r() * 6, grav: 18, t: 1.2, s: 1.4, c: q < 0.5 ? T.c : T.c2, shard: true, spin: 4, rot: q * 6, add: false, drag: 0.98 }); break;
    case 'smoke': part({ ...o, vz: 14, t: 1, s: 4.5, c: '#2a1636', smoke: true, add: false, sa: 0.45, grow: 1.2, drag: 0.96 }); if (q < 0.4) part({ ...o, vz: 20, t: 0.6, s: 2.2, c: T.c, glow: T.rgb }); break;
    case 'orbit': { const a = q * 6.283; part({ ...o, vx: Math.cos(a) * 16, vy: Math.sin(a) * 16, vz: 12, t: 0.9, s: 2.4, c: T.c, glow: T.rgb, drag: 0.95 }); break; }
    case 'gust': part({ ...o, vx: 30 + q * 30, vy: -(30 + q * 30), vz: 4, t: 0.4, s: 1.6, c: T.c, streak: 0.06, drag: 0.97 }); break;
    default: part({ ...o, vz: 18 + q * 22, t: 0.9 + q * 0.4, s: 2.4, c: T.c, glow: T.rgb, drag: 1 });
  }
}
function gearEmit(e, key, rate, fn) { const dt = Math.min(0.05, R.dt || 0); e[key] = (e[key] || 0) + dt * rate; while (e[key] >= 1) { e[key] -= 1; fn(); } }
// 角色脚下：套装光环（绘制在人物之前）
function gearUnder(e, eq, sx, sy) {
  const S = gearSets(eq); if (!S) return;
  const T = GEAR_THEME[S.th], z = R.z, t = R.t, pu = 0.8 + Math.sin(t * 3) * 0.2;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter';
  ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.5); glowAt(0, 0, (S.full ? 34 : 24) * z, T.rgb, (S.full ? 0.32 : 0.16) * pu); ctx.restore();
  ctx.globalAlpha = 1;
  const rx = (S.full ? 22 : 18) * z, ry = rx * 0.5;
  ctx.strokeStyle = `rgba(${T.rgb2},${(S.full ? 0.85 : 0.45) * pu})`; ctx.lineWidth = S.full ? 1.6 : 1.1; ctx.beginPath(); ctx.ellipse(sx, sy, rx, ry, 0, 0, 6.283); ctx.stroke();
  if (S.full) {
    ctx.strokeStyle = `rgba(${T.rgb2},0.5)`; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.ellipse(sx, sy, rx * 1.22, ry * 1.22, 0, 0, 6.283); ctx.stroke();
    ctx.fillStyle = `rgba(${T.rgb2},0.95)`;
    for (let i = 0; i < 6; i++) { const a = t * 0.9 + i * Math.PI / 3, x = sx + Math.cos(a) * rx * 1.11, y = sy + Math.sin(a) * ry * 1.11, w = 2.2 * z; ctx.beginPath(); ctx.moveTo(x, y - w); ctx.lineTo(x + w * 0.6, y); ctx.lineTo(x, y + w); ctx.lineTo(x - w * 0.6, y); ctx.closePath(); ctx.fill(); }
  } else {
    ctx.fillStyle = `rgba(${T.rgb},0.7)`; for (let i = 0; i < S.n; i++) { const a = t * 0.7 + i * 6.283 / S.n; ctx.fillRect(sx + Math.cos(a) * rx - 1.2, sy + Math.sin(a) * ry - 1.2, 2.4, 2.4); }
  }
  ctx.restore();
}
// 人物之后：粒子
function gearOver(e, eq) {
  if (G.paused || !eq) return;
  const z = R.z, f = FIG_LAST;
  const wt = gearTheme(eq.weapon);
  if (wt && f && f.tipOff) {
    const tx = f.tipOff[0], ty = f.tipOff[1];
    const wx = e.x + tx / (2 * z), wy = e.y - tx / (2 * z), wz = -ty / z + (e.z || 0);
    gearEmit(e, '_gW', eq.weapon.rarity === 'runeword' ? 8 : 14, () => gearPart(wt, wx, wy, wz, 4));
  }
  const at = gearTheme(eq.armor); if (at) gearEmit(e, '_gA', 4, () => gearPart(at, e.x, e.y, 20 + Math.random() * 24, 12));
  const bt = gearTheme(eq.boots); if (bt && e.walkT !== undefined) gearEmit(e, '_gB', 2.5, () => gearPart(bt, e.x, e.y, 2, 10));
  const S = gearSets(eq);
  if (S && S.full) gearEmit(e, '_gS', 9, () => { const a = Math.random() * 6.283; gearPart(S.th, e.x + Math.cos(a) * 15, e.y + Math.sin(a) * 15, 1, 2); });
}
