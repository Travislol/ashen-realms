'use strict';
// ================= 灰烬国度 · 核心逻辑 =================
const TILE = 32;
const $ = id => document.getElementById(id);
const rnd = (a, b) => a + Math.random() * (b - a);
const irnd = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

let G = null;
let ITEM_UID = 1;
let MOB_ID = 1;

// ================= 物品系统 =================
const SLOTS = ['weapon', 'offhand', 'helm', 'armor', 'gloves', 'boots', 'belt', 'amulet', 'ring1', 'ring2'];
const SLOT_N = { weapon: '武器', offhand: '副手', helm: '头部', armor: '躯干', gloves: '手部', boots: '足部', belt: '腰部', amulet: '项链', ring1: '左戒', ring2: '右戒' };
const FOLD = { edPct: 1, defPct: 1, def: 1 };

function famCat(f) { const F = FAMILIES[f]; return F.slot === 'weapon' ? 'w' : F.jewel ? 'j' : 'a'; }
function affixOk(a, it) { const cat = famCat(it.fam); return a.on.some(o => o === it.fam || o === cat); }
function tierFor(ilvl) { let t = 0; for (let i = 0; i < TIERS.length; i++) if (TIERS[i].q <= ilvl) t = i; return t; }
function pickTier(ilvl) {
  let t = tierFor(ilvl);
  if (t > 0 && Math.random() < 0.35) t--;
  if (t > 0 && Math.random() < 0.15) t--;
  return t;
}
function weightedFam() {
  let tot = 0; for (const k in FAMILIES) tot += FAMILIES[k].w;
  let r = Math.random() * tot;
  for (const k in FAMILIES) { r -= FAMILIES[k].w; if (r <= 0) return k; }
  return 'sword';
}
function newBase(fam, tier, ilvl) {
  const F = FAMILIES[fam]; if (F.jewel) tier = 0;
  const T = TIERS[tier];
  const it = { uid: ITEM_UID++, kind: 'eq', fam, tier, ilvl, rarity: 'normal', stats: {}, sockets: 0, gems: [], slot: F.slot };
  it.base = F.jewel ? F.n : T.p + F.n;
  if (F.dmg) {
    it.bdmg = [Math.max(1, Math.round(F.dmg[0] * T.m)), Math.round(F.dmg[1] * T.m)];
    it.spd = F.spd; it.hands = F.hands; if (F.ranged) it.ranged = 1;
  }
  if (F.def) it.bdef = Math.round(rnd(F.def[0], F.def[1]) * T.m * 1.5);
  if (F.block) it.block = F.block + tier * 2;
  if (F.imp) for (const k in F.imp) it.stats[k] = Math.round(F.imp[k][0] + F.imp[k][1] * tier);
  it.req = {
    lvl: F.jewel ? 1 : Math.max(1, Math.floor(T.q * 0.9)),
    str: Math.round((F.str || 0) * (1 + tier * 0.35)),
    dex: Math.round((F.dex || 0) * (1 + tier * 0.35)),
  };
  return it;
}
function addStats(a, b) { const o = { ...a }; for (const k in b) o[k] = (o[k] || 0) + b[k]; return o; }
function finalize(it) {
  if (it.bdmg) { let ge = 0; for (const g of it.gems || []) ge += gemEffect(g, it).edPct || 0; const e = 1 + ((it.stats.edPct || 0) + ge) / 100; it.dmg = [Math.round(it.bdmg[0] * e), Math.max(Math.round(it.bdmg[1] * e), Math.round(it.bdmg[0] * e) + 1)]; }
  if (it.bdef != null) { let gp = 0, gd = 0; for (const g of it.gems || []) { const e = gemEffect(g, it); gp += e.defPct || 0; gd += e.def || 0; } it.def = Math.round(it.bdef * (1 + ((it.stats.defPct || 0) + gp) / 100) + (it.stats.def || 0) + gd); }
  if (!it.name) it.name = it.base;
  return it;
}
function rollAffixVal(a, ilvl) {
  let v = rnd(a.v[0], a.v[1]) * (1 + (ilvl / 25) * a.sc);
  if (a.s === 'allSkills') v = ilvl >= 55 && Math.random() < 0.3 ? 2 : 1;
  if (a.max) v = Math.min(v, a.max);
  return Math.max(1, Math.round(v));
}
function addAffix(it, type) {
  const hasCls = Object.keys(it.stats).some(k => k.startsWith('sk_'));
  const pool = AFFIXES.filter(a => a.t === type && a.lv <= it.ilvl && affixOk(a, it) && !(a.s in it.stats) && !(a.s === 'clsSk' && hasCls));
  if (!pool.length) return false;
  const a = pick(pool);
  let key = a.s, nm = a.n;
  if (a.s === 'clsSk') { const c = G && G.p && Math.random() < 0.5 ? G.p.cls : pick(Object.keys(CLASSES)); key = 'sk_' + c; nm = CLS_AFF[c]; }
  it.stats[key] = a.s === 'clsSk' ? (it.ilvl >= 45 && Math.random() < 0.25 ? 2 : 1) : rollAffixVal(a, it.ilvl);
  if (type === 'p') it.pre = nm; else it.suf = nm;
  it.alv = Math.max(it.alv || 0, a.lv);
  return true;
}
function createItem(ilvl, rarity, fam) {
  ilvl = Math.max(1, Math.min(99, Math.round(ilvl)));
  if (rarity === 'unique') { const u = makeUnique(ilvl, fam); if (u) return u; rarity = 'rare'; }
  if (rarity === 'set') { const s = makeSet(ilvl, fam); if (s) return s; rarity = 'rare'; }
  fam = fam || weightedFam();
  const it = newBase(fam, pickTier(ilvl), ilvl);
  it.rarity = rarity;
  const maxS = FAMILIES[fam].sock || 0;
  if (rarity === 'normal') {
    if (maxS && Math.random() < 0.4) it.sockets = irnd(1, maxS);
  } else if (rarity === 'magic') {
    const r = Math.random();
    let ok = false;
    if (r < 0.7) ok = addAffix(it, 'p') || ok;
    if (r >= 0.3 || !ok) ok = addAffix(it, 's') || ok;
    if (!ok) addAffix(it, 'p');
    if (maxS && Math.random() < 0.2) it.sockets = irnd(1, Math.min(2, maxS));
    it.name = (it.pre || '') + it.base + (it.suf ? '·' + it.suf : '');
  } else if (rarity === 'rare') {
    const n = irnd(3, 6); let pc = 0, sc = 0;
    for (let i = 0; i < 30 && pc + sc < n; i++) {
      if (Math.random() < 0.5) { if (pc < 3 && addAffix(it, 'p')) pc++; }
      else if (sc < 3 && addAffix(it, 's')) sc++;
    }
    if (maxS && Math.random() < 0.1) it.sockets = 1;
    it.name = pick(RARE_A) + pick(RARE_B);
  }
  if (rarity !== 'normal') it.req.lvl = Math.max(it.req.lvl, it.alv || 1, Math.floor(ilvl * 0.5));
  return finalize(it);
}
function rollStats(s) { const o = {}; for (const k in s) o[k] = irnd(s[k][0], s[k][1]); return o; }
function makeUnique(ilvl, fam) {
  const c = UNIQUES.filter(u => u.q <= ilvl && (!fam || u.f === fam));
  if (!c.length) return null;
  // 偏向高等级暗金
  let tot = 0; const ws = c.map(u => { const w = 1 + u.q / 8; tot += w; return w; });
  let r = Math.random() * tot, u = c[0];
  for (let i = 0; i < c.length; i++) { r -= ws[i]; if (r <= 0) { u = c[i]; break; } }
  const it = newBase(u.f, u.t, ilvl);
  it.rarity = 'unique'; it.name = u.n; it.stats = addStats(it.stats, rollStats(u.s)); it.req.lvl = Math.max(it.req.lvl, u.q);
  return finalize(it);
}
function makeSet(ilvl, fam) {
  const c = [];
  for (const k in SETS) SETS[k].pieces.forEach(pc => { if (pc.q <= ilvl && (!fam || pc.f === fam)) c.push([k, pc, ilvl - pc.q <= 25 ? 3 : 1]); });
  if (!c.length) return null;
  // 接近物品等级的套装权重 ×3，避免后期被低级套装稀释
  let tot = 0; for (const e of c) tot += e[2]; let r = Math.random() * tot, sel = c[0]; for (const e of c) { if ((r -= e[2]) <= 0) { sel = e; break; } }
  const [k, pc] = sel;
  const it = newBase(pc.f, pc.t, ilvl);
  it.rarity = 'set'; it.set = k; it.name = pc.n; it.stats = addStats(it.stats, rollStats(pc.s)); it.req.lvl = Math.max(it.req.lvl, pc.q);
  return finalize(it);
}
function createGem(ilvl, type, grade) {
  if (grade == null) { grade = 0; if (ilvl >= 15 && Math.random() < 0.6) grade = 1; if (ilvl >= 35 && Math.random() < 0.4) grade = 2; }
  type = type || pick(Object.keys(GEMS));
  return { uid: ITEM_UID++, kind: 'gem', gem: type, grade, ilvl, rarity: 'gem', name: GEM_GRADE[grade] + GEMS[type].n, base: '宝石' };
}
function gemDef(k) { return GEMS[k] || RUNES[k]; }
function createRune(ilvl, key, bias) {
  if (!key) { const av = RUNE_ORDER.filter(k => RUNES[k].lvl <= ilvl); const q = bias || 0.72; let tot = 0; const ws = av.map((_, i) => (tot += Math.pow(q, i), tot)); const r = Math.random() * tot; key = av[ws.findIndex(w => w >= r)] || 'r_hui'; }
  return { uid: ITEM_UID++, kind: 'gem', rune: true, gem: key, grade: 0, ilvl, rarity: 'gem', name: RUNES[key].n + '之符文', base: '符文' };
}
// 镶嵌后检查：普通底材 + 插孔恰好填满 + 全为符文且顺序匹配
function checkRuneword(it) {
  if (it.kind !== 'eq' || it.rarity !== 'normal' || !it.sockets || it.gems.length !== it.sockets) return null;
  if (!it.gems.every(g => RUNES[g.gem])) return null;
  const seq = it.gems.map(g => g.gem).join(',');
  const W = RUNEWORDS.find(w => w.r.join(',') === seq && w.t.some(c => RW_CATS[c].includes(it.fam)));
  if (!W) return null;
  it.rwBase = { stats: { ...it.stats }, name: it.name, req: it.req.lvl };
  it.rarity = 'runeword'; it.rw = W.n; it.name = W.n;
  const st = rollStats(W.s); for (const k in st) it.stats[k] = (it.stats[k] || 0) + st[k];
  it.req.lvl = Math.max(it.req.lvl, W.lvl);
  finalize(it); return W;
}
function breakRuneword(it) {
  if (it.rarity !== 'runeword' || !it.rwBase) return;
  it.stats = it.rwBase.stats; it.name = it.rwBase.name; it.req.lvl = it.rwBase.req; it.rarity = 'normal'; delete it.rw; delete it.rwBase; finalize(it);
}
function gemEffect(g, it) {
  const cat = famCat(it.fam);
  if (RUNES[g.gem]) { const E = RUNES[g.gem]; return { ...(cat === 'w' ? E.w : it.fam === 'shield' ? E.s : E.a) }; }
  const E = GEMS[g.gem];
  const tbl = cat === 'w' ? E.w : it.fam === 'shield' ? E.s : E.a;
  const o = {}; for (const k in tbl) o[k] = tbl[k][g.grade]; return o;
}
function itemValue(it) {
  if (it.rune) return Math.round(40 * Math.pow(1.5, RUNE_ORDER.indexOf(it.gem)));
  if (it.kind === 'gem') return 60 * (it.grade + 1) * (it.grade + 1);
  let v = 10 + it.ilvl * 4 + (it.tier || 0) * 30;
  v *= { normal: 1, magic: 2.5, rare: 5, set: 8, unique: 10, runeword: 12 }[it.rarity] || 1;
  v *= 1 + it.sockets * 0.2;
  return Math.round(v);
}
function rollRarity(mf, mul) {
  const eff = mf * 250 / (mf + 250); // 递减收益
  const r = Math.random();
  const u = 0.0065 * mul * (1 + eff / 100);
  const s = 0.009 * mul * (1 + eff / 100);
  const ra = 0.09 * mul * (1 + mf / 100);
  const mg = 0.35 * (1 + mf / 150);
  if (r < u) return 'unique';
  if (r < u + s) return 'set';
  if (r < u + s + ra) return 'rare';
  if (r < u + s + ra + mg) return 'magic';
  return 'normal';
}

// ================= 角色 =================
function newProg() { return { q: {}, wps: { '0:-1': 1 }, act: 0 }; }
function slotFor(it) { return it.slot === 'ring' ? 'ring1' : it.slot; }
function newPlayer(name, cls) {
  const C = CLASSES[cls];
  const p = {
    name, cls, lvl: 1, xp: 0, stats: { ...C.stats }, statPts: 0, skillPts: 0, skills: {}, rskill: C.skills[0],
    eq: {}, inv: new Array(40).fill(null), stash: new Array(80).fill(null), gold: 200, pots: { hp: 5, mp: 4, rj: 1 },
    diff: 0, maxDiff: 0, prog: [newProg(), newProg(), newProg()], bonus: { life: 0, res: 0 }, seed: Math.floor(Math.random() * 1e9), lastAct: 0,
  };
  for (const f of C.start) { const it = finalize(newBase(f, 0, 1)); p.eq[slotFor(it)] = it; }
  p.skills[C.skills[0]] = 1; p.bar = [C.skills[0], null, null, null, null, null]; p.skillVer = 2;
  return p;
}
function migrateSkills(p) {
  const C = CLASSES[p.cls];
  if (p.skillVer !== 2 || Object.keys(p.skills || {}).some(id => !SKILLS[id] || SKILLS[id].cls !== p.cls)) {
    let pts = 0; for (const id in p.skills || {}) pts += p.skills[id] || 0;
    p.skills = {}; p.skills[C.skills[0]] = 1; p.skillPts = (p.skillPts || 0) + Math.max(0, pts - 1);
    p.rskill = C.skills[0]; p.bar = [C.skills[0], null, null, null, null, null]; p.skillVer = 2; p._migrated = true;
  }
  if (!Array.isArray(p.bar)) p.bar = [p.rskill || C.skills[0], null, null, null, null, null];
}
function initRuntime(p) {
  migrateSkills(p);
  Object.assign(p, { x: 0, y: 0, r: 12, buffs: [], cd: {}, atkT: 0, act: null, path: null, face: 0, swing: 0, castAnim: 0, dead: false, hpPot: null, mpPot: null, repathT: 0, walkT: 0 });
  recalc();
  p.hp = p.d.maxLife; p.mana = p.d.maxMana;
}
function prog() { return G.p.prog[G.p.diff]; }
function recalc() {
  const p = G.p, C = CLASSES[p.cls];
  const s = {}; const add = (k, v) => { s[k] = (s[k] || 0) + v; };
  let def = 0, block = 0; const setCount = {}, setSeen = {};
  for (const sl of SLOTS) {
    const it = p.eq[sl]; if (!it) continue;
    for (const k in it.stats) if (!FOLD[k]) add(k, it.stats[k]);
    for (const g of it.gems) { const e = gemEffect(g, it); for (const k in e) if (!FOLD[k] || it.bdef == null && k !== 'edPct') add(k, e[k]); }
    if (it.def) def += it.def;
    if (it.block) block += it.block;
    if (it.set && !setSeen[it.name]) { setSeen[it.name] = 1; setCount[it.set] = (setCount[it.set] || 0) + 1; }
  }
  for (const k in setCount) { const B = SETS[k].bonus; for (const n in B) if (setCount[k] >= +n) for (const st in B[n]) add(st, B[n][st]); }
  for (const b of p.buffs) if (b.stats) for (const k in b.stats) add(k, b.stats[k]);
  if (p.merc && !p.merc.dead) { const au = mercAura(p); for (const k in au) add(k, au[k]); }
  for (const id in p.skills) { const sk = SKILLS[id]; if (!sk || sk.type !== 'passive' || !p.skills[id]) continue; const l = p.skills[id] + (s.allSkills || 0) + (s['sk_' + p.cls] || 0); for (const k in sk.pas) add(k, sk.pas[k][0] + sk.pas[k][1] * (l - 1)); }
  const d = {};
  d.setCount = setCount;
  d.str = p.stats.str + (s.str || 0); d.dex = p.stats.dex + (s.dex || 0); d.vit = p.stats.vit + (s.vit || 0); d.ene = p.stats.ene + (s.ene || 0);
  d.maxLife = Math.round((C.life + (p.lvl - 1) * C.lpl + (d.vit - C.stats.vit) * C.lpv + (s.life || 0) + p.bonus.life) * (1 + (s.lifePct || 0) / 100));
  d.maxMana = Math.round((C.mana + (p.lvl - 1) * C.mpl + (d.ene - C.stats.ene) * C.mpe + (s.mana || 0)) * (1 + (s.manaPct || 0) / 100));
  d.def = Math.round((def + d.dex / 4) * (1 + (s.defPct || 0) / 100));
  d.ar = Math.round(50 + d.dex * 5 + p.lvl * 10 + (s.ar || 0));
  d.block = p.eq.offhand ? clamp(block + (s.block || 0), 0, 75) : clamp(s.block || 0, 0, 40);
  const pen = [0, -40, -80][p.diff];
  d.res = {};
  for (const [k, K] of [['fire', 'Fire'], ['cold', 'Cold'], ['light', 'Light'], ['poison', 'Poison']])
    d.res[k] = clamp((s['res' + K] || 0) + (s.resAll || 0) + p.bonus.res + pen, -100, 75);
  d.res.phys = 0; d.res.magic = 0;
  const w = p.eq.weapon;
  d.wdmg = w ? [w.dmg[0], w.dmg[1] + (s.dmgMax || 0)] : [1, 3 + (s.dmgMax || 0)];
  d.wspd = w ? w.spd : 1.1;
  d.ranged = !!(w && w.ranged);
  for (const k of ['dmgPct', 'spellPct', 'ias', 'fcr', 'frw', 'ls', 'ms', 'mf', 'gf', 'crit', 'lifeRegen', 'thorns', 'absorb', 'allSkills', 'xpPct', 'fireMast', 'coldMast', 'lightMast', 'poisonMast', 'magicMast', 'minionHp', 'minionDmg', 'minionCount', 'minionWard', 'minionSpd'])
    d[k] = s[k] || 0;
  d.clsSk = s['sk_' + p.cls] || 0;
  d.ls = Math.min(d.ls, 20); d.ms = Math.min(d.ms, 20); d.crit = Math.min(d.crit, 75); d.absorb = Math.min(d.absorb, 90);
  d.fire = s.fireDmg || 0; d.cold = s.coldDmg || 0; d.light = s.lightDmg || 0; d.poison = s.poisonDmg || 0;
  d.iasEff = d.ias <= 60 ? d.ias : 60 + (d.ias - 60) * 0.5;
  d.atkInterval = Math.max(0.16, 0.6 / d.wspd / (1 + d.iasEff / 100));
  d.castInterval = Math.max(0.18, 0.55 / (1 + d.fcr / 100));
  d.speed = 165 * (1 + Math.min(d.frw, 150) / 100);
  d.manaRegen = 0.4 + d.maxMana * 0.035;
  p.d = d;
  if (p.hp != null) { p.hp = Math.min(p.hp, d.maxLife); p.mana = Math.min(p.mana, d.maxMana); }
}
function meetsReq(it) {
  const p = G.p, d = p.d;
  return p.lvl >= it.req.lvl && d.str >= it.req.str && d.dex >= it.req.dex;
}
function xpNext(l) { return Math.floor(70 * Math.pow(l, 1.8) + 50); }
function gainXp(n) {
  const p = G.p; if (p.lvl >= 99) return;
  p.xp += Math.round(n * (1 + p.d.xpPct / 100));
  let up = false;
  while (p.lvl < 99 && p.xp >= xpNext(p.lvl)) {
    p.xp -= xpNext(p.lvl); p.lvl++; p.statPts += 5; p.skillPts += 1; up = true;
  }
  if (up) {
    recalc(); p.hp = p.d.maxLife; p.mana = p.d.maxMana;
    addMsg(`等级提升！你现在是 ${p.lvl} 级。获得 5 属性点、1 技能点。`, '#ffd700');
    G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 10, maxR: 90, t: 0.8, life: 0.8, c: '#ffd700' });
    banner(`等级 ${p.lvl}`);
    refreshUI();
  }
}
function skLvl(id) { const b = G.p.skills[id] || 0; return b ? b + G.p.d.allSkills + (G.p.d.clsSk || 0) : 0; }
function skMana(sk, l) { return Math.round(sk.mana + (sk.ml || 0) * (l - 1)); }
// 装备上的法术伤害%改为独立乘区（按一半计），让施法者也能从装备获得成长
function spellMul() { const p = G.p; return (1 + (p.lvl * 4 + p.d.ene * 0.5) / 100) * (1 + p.d.spellPct / 200); }
function synMul(sk) { if (!sk || !sk.syn) return 1; let t = 0; for (const id in sk.syn) t += (G.p.skills[id] || 0) * sk.syn[id]; return 1 + t / 100; }
function mastMul(elem) { return 1 + ((elem && G.p.d[elem + 'Mast']) || 0) / 100; }
function spellDmg(sk, l) { return rnd(sk.dmg[0] + sk.dl[0] * (l - 1), sk.dmg[1] + sk.dl[1] * (l - 1)) * spellMul() * synMul(sk) * mastMul(sk.elem); }
function skWMul(sk, l) { return (sk.wMul + (sk.wl || 0) * (l - 1)) * synMul(sk); }
function skEdmg(sk, l) { return rnd(sk.edmg[0] + sk.edl[0] * (l - 1), sk.edmg[1] + sk.edl[1] * (l - 1)) * spellMul() * synMul(sk) * mastMul(sk.elem); }
function skillCount(sk, l) { return Math.min(sk.cmax || 24, Math.floor((sk.count || 1) + (sk.cl || 0) * (l - 1))); }
function skillMaxSummon(sk, l) { const extra = Math.floor(G.p.d.minionCount || 0); return Math.min((sk.cap || 8) + extra, Math.floor(sk.max[0] + sk.max[1] * (l - 1)) + extra); }
function weaponHit(wMul, extra, critB) {
  const d = G.p.d;
  let phys = rnd(d.wdmg[0], d.wdmg[1]) * wMul * (1 + (d.dmgPct + (d.ranged ? d.dex : d.str)) / 100);
  const o = { phys };
  if (d.fire) o.fire = rnd(d.fire / 2, d.fire);
  if (d.cold) o.cold = rnd(d.cold / 2, d.cold);
  if (d.light) o.light = rnd(1, d.light);
  if (d.poison) o.poison = d.poison;
  if (extra) for (const k in extra) o[k] = (o[k] || 0) + extra[k];
  if (Math.random() * 100 < d.crit + (critB || 0)) { o.phys *= 2; o.crit = true; }
  return o;
}
function rollHit(ar, def, al, dl) { return Math.random() < clamp(0.5 + ((ar - def) / (ar + def + 1)) * 0.6 + (al - dl) * 0.01, 0.2, 0.95); }

// ================= 存档 =================
const SAVE_KEY = 'ashen_realms_saves';
function loadSaves() { try { return JSON.parse(localStorage.getItem(SAVE_KEY)) || {}; } catch (e) { return {}; } }
const PERSIST = ['name', 'cls', 'lvl', 'xp', 'stats', 'statPts', 'skillPts', 'skills', 'rskill', 'eq', 'inv', 'stash', 'gold', 'pots', 'diff', 'maxDiff', 'prog', 'bonus', 'seed', 'lastAct', 'bar', 'skillVer', 'respecs', 'merc', 'abyss', 'tally', 'ach'];
function saveGame() {
  if (!G || !G.p) return;
  const o = {}; for (const k of PERSIST) o[k] = G.p[k];
  o.time = Date.now();
  const all = loadSaves(); all[G.p.name] = o;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(all)); } catch (e) { addMsg('存档失败：浏览器存储不可用', '#f66'); }
}
function deleteSave(name) { const all = loadSaves(); delete all[name]; try { localStorage.setItem(SAVE_KEY, JSON.stringify(all)); } catch (e) {} }
function maxUid(p) {
  let m = 0; const f = it => { if (it && it.uid > m) m = it.uid; };
  p.inv.forEach(f); p.stash.forEach(f); for (const k in p.eq) f(p.eq[k]); if (p.merc) for (const k in p.merc.eq) f(p.merc.eq[k]);
  return m;
}

// ================= 地图生成 =================
function bfs(t, w, h, sx, sy) {
  const d = new Int32Array(w * h).fill(-1); const q = new Int32Array(w * h);
  let qh = 0, qt = 0; d[sy * w + sx] = 0; q[qt++] = sy * w + sx;
  while (qh < qt) {
    const i = q[qh++]; const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of D4) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx; if (t[j] !== 0 || d[j] >= 0) continue;
      d[j] = d[i] + 1; q[qt++] = j;
    }
  }
  return { d, last: q[qt - 1], count: qt };
}
function keepLargest(t, w, h) {
  const seen = new Uint8Array(w * h); let best = null, bestN = 0;
  for (let i = 0; i < w * h; i++) {
    if (t[i] !== 0 || seen[i]) continue;
    const r = bfs(t, w, h, i % w, (i / w) | 0);
    for (let j = 0; j < w * h; j++) if (r.d[j] >= 0) seen[j] = 1;
    if (r.count > bestN) { bestN = r.count; best = r.d; }
  }
  if (!best) return 0;
  for (let i = 0; i < w * h; i++) if (t[i] === 0 && best[i] < 0) t[i] = 1;
  return bestN;
}
function genCave(rng) {
  const w = 86, h = 86;
  for (let tries = 0; tries < 20; tries++) {
    const t = new Uint8Array(w * h).fill(1);
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) t[y * w + x] = rng() < 0.43 ? 1 : 0;
    for (let it = 0; it < 5; it++) {
      const n = t.slice();
      for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
        let c = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) c += t[(y + dy) * w + x + dx];
        n[y * w + x] = c >= 5 ? 1 : 0;
      }
      t.set(n);
    }
    const n = keepLargest(t, w, h);
    if (n > w * h * 0.3) return { w, h, t, kind: 'cave' };
  }
  return genDungeon(rng);
}
function genDungeon(rng) {
  const w = 84, h = 84; const t = new Uint8Array(w * h).fill(1); const rooms = [];
  for (let i = 0; i < 200 && rooms.length < 17; i++) {
    const rw = 6 + Math.floor(rng() * 9), rh = 6 + Math.floor(rng() * 9);
    const rx = 2 + Math.floor(rng() * (w - rw - 4)), ry = 2 + Math.floor(rng() * (h - rh - 4));
    if (rooms.some(r => rx < r.x + r.w + 2 && rx + rw + 2 > r.x && ry < r.y + r.h + 2 && ry + rh + 2 > r.y)) continue;
    rooms.push({ x: rx, y: ry, w: rw, h: rh, cx: rx + (rw >> 1), cy: ry + (rh >> 1) });
  }
  const carve = (x, y) => { if (x > 0 && y > 0 && x < w - 1 && y < h - 1) t[y * w + x] = 0; };
  for (const r of rooms) for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) carve(x, y);
  const corridor = (a, b) => {
    const hFirst = rng() < 0.5; let x = a.cx, y = a.cy;
    const stepX = () => { while (x !== b.cx) { carve(x, y); carve(x, y + 1); x += Math.sign(b.cx - x); } };
    const stepY = () => { while (y !== b.cy) { carve(x, y); carve(x + 1, y); y += Math.sign(b.cy - y); } };
    if (hFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
    carve(x, y);
  };
  // 最近邻连接，保证连通
  const conn = [rooms[0]]; const rest = rooms.slice(1);
  while (rest.length) {
    let bi = 0, bj = 0, bd = 1e9;
    for (let i = 0; i < rest.length; i++) for (let j = 0; j < conn.length; j++) {
      const d = Math.abs(rest[i].cx - conn[j].cx) + Math.abs(rest[i].cy - conn[j].cy);
      if (d < bd) { bd = d; bi = i; bj = j; }
    }
    corridor(conn[bj], rest[bi]); conn.push(rest[bi]); rest.splice(bi, 1);
  }
  for (let i = 0; i < 3; i++) corridor(rooms[Math.floor(rng() * rooms.length)], rooms[Math.floor(rng() * rooms.length)]);
  // 大房间里的柱子
  for (const r of rooms) if (r.w >= 11 && r.h >= 11) {
    for (const [px, py] of [[r.x + 2, r.y + 2], [r.x + r.w - 3, r.y + 2], [r.x + 2, r.y + r.h - 3], [r.x + r.w - 3, r.y + r.h - 3]]) t[py * w + px] = 1;
  }
  keepLargest(t, w, h);
  return { w, h, t, kind: 'dungeon' };
}
function finishMap(m) {
  const { w, h, t } = m;
  let sx = 0, sy = 0;
  for (let i = 0; i < w * h; i++) if (t[i] === 0) { sx = i % w; sy = (i / w) | 0; break; }
  const r1 = bfs(t, w, h, sx, sy);
  const a = r1.last; const ax = a % w, ay = (a / w) | 0;
  const r2 = bfs(t, w, h, ax, ay);
  const b = r2.last;
  m.start = { tx: ax, ty: ay }; m.exit = { tx: b % w, ty: (b / w) | 0 };
  m.distA = r2.d; m.maxD = r2.d[b];
  return m;
}
function genTown(act) {
  const w = 50, h = 40; const t = new Uint8Array(w * h).fill(0);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (x < 2 || y < 2 || x >= w - 2 || y >= h - 2) t[y * w + x] = 1;
  const huts = [[6, 5, 6, 4], [20, 4, 5, 4], [36, 5, 7, 4], [6, 28, 6, 5], [36, 28, 6, 5], [20, 31, 8, 3]];
  for (const [hx, hy, hw, hh] of huts) for (let y = hy; y < hy + hh; y++) for (let x = hx; x < hx + hw; x++) t[y * w + x] = 2;
  // 出口缺口
  for (let y = 18; y <= 21; y++) { t[y * w + w - 1] = 1; t[y * w + w - 2] = 0; }
  const m = { w, h, t, kind: 'town', start: { tx: 24, ty: 20 }, exit: { tx: w - 3, ty: 19 } };
  m.distA = bfs(t, w, h, 24, 20).d; m.maxD = 40;
  return m;
}
function getMap(act, zi) {
  const ab = zi === ABYSS_ZI && G.abyss;
  const key = ab ? 'abyss:' + G.abyss.run + ':' + G.abyss.depth : G.p.diff + ':' + act + ':' + zi;
  if (G.mapCache[key]) return G.mapCache[key];
  if (ab) for (const k in G.mapCache) if (k.startsWith('abyss:')) delete G.mapCache[k]; // 深渊每层都是新地图，旧层不再保留
  let m;
  if (zi < 0) m = genTown(act);
  else {
    const Z = zoneDef(act, zi);
    const rng = mulberry32(ab ? (G.abyss.run * 7 + G.abyss.depth * 7919) >>> 0 : (G.p.seed + G.p.diff * 977 + act * 131 + zi * 17) >>> 0);
    m = finishMap(Z.type === 'cave' ? genCave(rng) : genDungeon(rng));
  }
  m.explored = new Uint8Array(m.w * m.h);
  m.mm = document.createElement('canvas'); m.mm.width = m.w; m.mm.height = m.h;
  m.mmctx = m.mm.getContext('2d');
  m.pal = Object.assign({}, ACTS[act].pal, zi >= 0 ? zoneDef(act, zi).pal || {} : {});
  G.mapCache[key] = m;
  return m;
}
function solidT(tx, ty) { const m = G.map; if (tx < 0 || ty < 0 || tx >= m.w || ty >= m.h) return true; return m.t[ty * m.w + tx] !== 0; }
function solidPx(x, y) { return solidT(Math.floor(x / TILE), Math.floor(y / TILE)); }
function blocked(x, y, r) {
  const x0 = Math.floor((x - r) / TILE), x1 = Math.floor((x + r) / TILE), y0 = Math.floor((y - r) / TILE), y1 = Math.floor((y + r) / TILE);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (!solidT(tx, ty)) continue;
    const cx = clamp(x, tx * TILE, tx * TILE + TILE), cy = clamp(y, ty * TILE, ty * TILE + TILE);
    if ((x - cx) * (x - cx) + (y - cy) * (y - cy) < r * r) return true;
  }
  return false;
}
function moveEnt(e, dx, dy) {
  const r = e.r * 0.8;
  let moved = false;
  if (!blocked(e.x + dx, e.y, r)) { e.x += dx; moved = true; }
  if (!blocked(e.x, e.y + dy, r)) { e.y += dy; moved = true; }
  return moved;
}
function los(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y; const L = Math.hypot(dx, dy); const n = Math.ceil(L / 14);
  for (let i = 1; i < n; i++) if (solidPx(a.x + (dx * i) / n, a.y + (dy * i) / n)) return false;
  return true;
}
function clearLine(x0, y0, x1, y1, r) {
  const dx = x1 - x0, dy = y1 - y0; const L = Math.hypot(dx, dy); const n = Math.ceil(L / 8);
  for (let i = 1; i <= n; i++) if (blocked(x0 + (dx * i) / n, y0 + (dy * i) / n, r)) return false;
  return true;
}
function tcx(tx) { return tx * TILE + TILE / 2; }
function nearFloor(tx, ty, minR = 0, maxR = 8) {
  for (let r = minR; r <= maxR; r++) {
    const cand = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = tx + dx, y = ty + dy;
      if (!solidT(x, y) && !solidT(x + 1, y) && !solidT(x - 1, y) && !solidT(x, y + 1) && !solidT(x, y - 1)) cand.push([x, y]);
    }
    if (cand.length) return pick(cand);
  }
  for (let r = 0; r < 30; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!solidT(tx + dx, ty + dy)) return [tx + dx, ty + dy];
  return [tx, ty];
}

// A* 寻路
const FP = {};
function findPath(x0, y0, x1, y1) {
  const m = G.map, w = m.w, h = m.h;
  if (clearLine(x0, y0, x1, y1, G.p.r * 0.8)) return [{ x: x1, y: y1 }];
  let sx = Math.floor(x0 / TILE), sy = Math.floor(y0 / TILE), gx = Math.floor(x1 / TILE), gy = Math.floor(y1 / TILE);
  if (solidT(gx, gy)) {
    let found = false;
    for (let r = 1; r < 4 && !found; r++) for (const [dx, dy] of D8) if (!solidT(gx + dx * r, gy + dy * r)) { gx += dx * r; gy += dy * r; found = true; x1 = tcx(gx); y1 = tcx(gy); break; }
    if (!found) return null;
  }
  const N = w * h; if (!FP.gs || FP.gs.length !== N) { FP.gs = new Float32Array(N); FP.came = new Int32Array(N); FP.closed = new Uint8Array(N); }
  const gs = FP.gs.fill(1e9), came = FP.came.fill(-1), closed = FP.closed.fill(0);
  const heap = []; const push = (i, f) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; [heap[p], heap[c]] = [heap[c], heap[p]]; c = p; } };
  const pop = () => { const top = heap[0]; const last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let s = c; if (l < heap.length && heap[l][0] < heap[s][0]) s = l; if (r < heap.length && heap[r][0] < heap[s][0]) s = r; if (s === c) break; [heap[s], heap[c]] = [heap[c], heap[s]]; c = s; } } return top; };
  const si = sy * w + sx, gi = gy * w + gx; gs[si] = 0; push(si, 0);
  let it = 0, found = false;
  while (heap.length && it++ < 7000) {
    const [, i] = pop(); if (closed[i]) continue; closed[i] = 1;
    if (i === gi) { found = true; break; }
    const x = i % w, y = (i / w) | 0;
    for (const [dx, dy] of D8) {
      const nx = x + dx, ny = y + dy; if (solidT(nx, ny)) continue;
      if (dx && dy && (solidT(x + dx, y) || solidT(x, y + dy))) continue;
      const j = ny * w + nx; if (closed[j]) continue;
      const g = gs[i] + (dx && dy ? 1.414 : 1);
      if (g < gs[j]) { gs[j] = g; came[j] = i; push(j, g + Math.hypot(gx - nx, gy - ny)); }
    }
  }
  if (!found) return null;
  const pts = []; let c = gi;
  while (c !== si && c >= 0) { pts.push({ x: tcx(c % w), y: tcx((c / w) | 0) }); c = came[c]; }
  pts.reverse();
  if (pts.length) pts[pts.length - 1] = { x: x1, y: y1 };
  // 路径平滑
  const out = []; let cx = x0, cy = y0, k = 0;
  while (k < pts.length) {
    let far = k;
    for (let j = pts.length - 1; j > k; j--) if (clearLine(cx, cy, pts[j].x, pts[j].y, G.p.r * 0.8)) { far = j; break; }
    out.push(pts[far]); cx = pts[far].x; cy = pts[far].y; k = far + 1;
  }
  return out;
}
// 怪物流场（以玩家为中心的 BFS）
function updateFlow() {
  const m = G.map, p = G.p; const w = m.w;
  const ptx = Math.floor(p.x / TILE), pty = Math.floor(p.y / TILE);
  if (G.flow && G.flowTx === ptx && G.flowTy === pty) return;
  G.flowTx = ptx; G.flowTy = pty;
  const R = 32; const d = G.flow && G.flow.length === w * m.h ? G.flow : new Int16Array(w * m.h);
  d.fill(-1);
  const q = []; d[pty * w + ptx] = 0; q.push(pty * w + ptx); let qh = 0;
  while (qh < q.length) {
    const i = q[qh++]; const x = i % w, y = (i / w) | 0; if (d[i] > R) continue;
    for (const [dx, dy] of D4) {
      const nx = x + dx, ny = y + dy; if (solidT(nx, ny)) continue;
      const j = ny * w + nx; if (d[j] >= 0) continue; d[j] = d[i] + 1; q.push(j);
    }
  }
  G.flow = d;
}
function flowDir(e) {
  const m = G.map, w = m.w, d = G.flow; if (!d) return null;
  const tx = Math.floor(e.x / TILE), ty = Math.floor(e.y / TILE); const cur = d[ty * w + tx];
  if (cur < 0) return null;
  let best = null, bv = cur;
  for (const [dx, dy] of D8) {
    const nx = tx + dx, ny = ty + dy; if (solidT(nx, ny)) continue;
    if (dx && dy && (solidT(tx + dx, ty) || solidT(tx, ty + dy))) continue;
    const v = d[ny * w + nx]; if (v >= 0 && v < bv) { bv = v; best = [nx, ny]; }
  }
  if (!best) return null;
  const ax = tcx(best[0]) - e.x, ay = tcx(best[1]) - e.y; const L = Math.hypot(ax, ay) || 1;
  return [ax / L, ay / L];
}

// ================= 区域加载 =================
function zoneLvl(act, zi) { if (zi < 0) return 1; if (zi === ABYSS_ZI) return G.abyss ? Math.min(99, 36 + G.p.diff * 30 + G.abyss.depth - 1) : 99; return Math.min(99, ACTS[act].zones[zi].lvl + G.p.diff * 30); }
function zoneName(act, zi) { return zi < 0 ? ACTS[act].town : zi === ABYSS_ZI ? (G.abyss ? G.abyss.Z.n : '无尽深渊') : ACTS[act].zones[zi].n; }
// ================= 无尽深渊（击败最终首领后在传送点开启） =================
// 每层随机地图与词缀，越深怪物越强、掉落越好；击败深渊守卫开启下一层，记录每个难度的最深层数
const ABYSS_ZI = 9;
const ABYSS_MODS = [
  { k: 'hp', n: '怪物生命 +60%' }, { k: 'dmg', n: '怪物伤害 +35%' }, { k: 'fast', n: '怪物移动加快 30%' },
  { k: 'elite', n: '精英怪群大量出现' }, { k: 'res', n: '怪物抗性提高' }, { k: 'boom', n: '怪物死亡时爆炸' },
];
function zoneDef(act, zi) { return zi === ABYSS_ZI ? (G.abyss && G.abyss.Z) : ACTS[act].zones[zi]; }
function inAbyss() { return !!(G && G.abyss && G.zone && G.zone.zi === ABYSS_ZI); }
function abyssOpen() { return (G.p.prog[G.p.diff].q.a5q2 || 0) >= 2; }
function abyssBest() { const a = G.p.abyss; return (a && a[G.p.diff]) || 0; }
function abyssEnter(depth) {
  const p = G.p; depth = Math.max(1, depth | 0);
  const act = irnd(0, 4), A = ACTS[act], src = pick(A.zones);
  const nm = Math.min(3, 1 + Math.floor((depth - 1) / 4)), mods = [];
  while (mods.length < nm) { const k = pick(ABYSS_MODS).k; if (!mods.includes(k)) mods.push(k); }
  const over = Math.max(0, 36 + p.diff * 30 + depth - 1 - 99); // 超过 99 级后改为按倍率继续变强
  G.abyss = {
    depth, run: Math.floor(Math.random() * 1e9), mods, cleared: false,
    hpM: (1 + 0.035 * (depth - 1)) * (1 + over * 0.03) * (mods.includes('hp') ? 1.6 : 1),
    dmgM: (1 + 0.02 * (depth - 1)) * (1 + over * 0.01) * (mods.includes('dmg') ? 1.35 : 1),
    lootM: 1 + 0.15 * nm + Math.min(1, depth * 0.02), xpM: 1 + 0.2 * nm + Math.min(1.5, depth * 0.03),
    Z: { n: '无尽深渊 · 第 ' + depth + ' 层', type: depth % 2 ? 'cave' : 'dungeon', pal: src.pal, abyss: true },
  };
  G.portal = null;
  loadZone(act, ABYSS_ZI, 'start');
}
function abyssMob(m) {
  const A = G.abyss;
  m.hp = m.maxhp = Math.round(m.hp * A.hpM); m.dmg = m.dmg.map(v => v * A.dmgM); m.xp = Math.round(m.xp * A.xpM);
  if (A.mods.includes('fast')) m.spd *= 1.3;
  if (A.mods.includes('res')) { for (const k of ['fire', 'cold', 'light', 'poison']) m.res[k] = Math.min(95, (m.res[k] || 0) + 20); m.res.phys = Math.min(50, (m.res.phys || 0) + 15); }
  if (A.mods.includes('boom')) m.boom = 1;
}
function abyssCleared(m) {
  const A = G.abyss, p = G.p; A.cleared = true;
  if (!p.abyss) p.abyss = [0, 0, 0];
  const rec = A.depth > (p.abyss[p.diff] || 0); if (rec) p.abyss[p.diff] = A.depth;
  banner('第 ' + A.depth + ' 层 已净化', rec ? '新纪录！传送门已开启' : '传送门已开启，可以前往下一层');
  addMsg('深渊第 ' + A.depth + ' 层已净化' + (rec ? '（新纪录）' : '') + '。走进传送门前往第 ' + (A.depth + 1) + ' 层，或开传送门回城。', '#c080ff');
  const lvl = zoneLvl(G.zone.act, ABYSS_ZI);
  dropAt(m, createRune(lvl, null, 0.85));
  if (A.depth % 5 === 0) dropAt(m, lootItem(lvl, Math.random() < 0.5 ? 'unique' : 'set', 0.6));
  const [bx, by] = portalSpot(m.x, m.y);
  addObj({ type: 'abyssnext', n: '深入第 ' + (A.depth + 1) + ' 层', x: bx, y: by, r: 22 });
  G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 10, maxR: 260, t: 1.1, life: 1.1, c: '#b060ff', w: 7 });
  saveGame();
}
// 首领传送门的位置：离首领倒下处（掉落物堆）150~240 远、站得下、走得到，并尽量远离地上的物品，避免捡装备时误点进传送门
function portalSpot(cx, cy) {
  let best = null, bs = -1e9;
  for (const d of [190, 160, 220, 240, 150]) for (let k = 0; k < 16; k++) {
    const a = k / 16 * 6.283, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
    if (blocked(x, y, 18) || !los({ x: cx, y: cy }, { x, y })) continue;
    let near = 1e9; for (const it of G.items) near = Math.min(near, Math.hypot(it.x - x, it.y - y));
    const sc = Math.min(near, 200) - Math.abs(d - 190) * 0.3; if (sc > bs) { bs = sc; best = [x, y]; }
  }
  if (best) return best;
  const [tx, ty] = nearFloor(Math.floor(cx / TILE), Math.floor(cy / TILE), 3, 8); return [tcx(tx), tcx(ty)];
}
function addObj(o) { o.r = o.r || 14; G.objs.push(o); return o; }
function loadZone(act, zi, arrive) {
  const p = G.p;
  if (zi === ABYSS_ZI && !G.abyss) { G.portal = null; act = Math.max(0, Math.min(act, 4)); zi = -1; arrive = 'start'; } // 深渊已失效（例如经传送门返回时）
  if (zi >= 0 && zi !== ABYSS_ZI) G.abyss = null;
  G.zone = { act, zi };
  const m = getMap(act, zi); G.map = m;
  G.mobs = []; G.projs = []; G.items = []; G.corpses = []; G.grounds = []; G.delayed = []; G.traps = []; G.objs = []; G.fx = []; G.texts = [];
  G.flow = null; G.flowTx = -1;
  G.dropsSeen = 0;
  const A = ACTS[act]; const pr = prog();
  p.act = null; p.path = null; p.leap = null; p.dash = null; p.whirl = null; p.z = 0; p.stunT = 0; if (p.shotQ) p.shotQ.length = 0;
  if (zi < 0) {
    const cx = tcx(m.start.tx), cy = tcx(m.start.ty);
    addObj({ type: 'npc', role: 'quest', n: NPC_NAMES.quest[act], x: cx - 160, y: cy - 100, c: '#e0c080' });
    { let mx = cx - 10, my = cy - 175; if (blocked(mx, my, 14)) { mx = cx - 60; my = cy + 40; } addObj({ type: 'npc', role: 'merc', n: NPC_NAMES.merc[act], x: mx, y: my, c: '#c0a070' }); }
    addObj({ type: 'npc', role: 'shop', n: NPC_NAMES.shop[act], x: cx + 170, y: cy - 110, c: '#80c0e0' });
    addObj({ type: 'npc', role: 'smith', n: NPC_NAMES.smith[act], x: cx - 170, y: cy + 140, c: '#c08060' });
    addObj({ type: 'npc', role: 'gamble', n: NPC_NAMES.gamble[act], x: cx + 170, y: cy + 140, c: '#c080e0' });
    addObj({ type: 'stash', n: '储物箱', x: cx - 40, y: cy + 90, r: 16 });
    addObj({ type: 'wp', n: '传送点', x: cx + 60, y: cy - 30, r: 22 });
    addObj({ type: 'exit', n: '前往 ' + A.zones[0].n, x: tcx(m.exit.tx), y: tcx(m.exit.ty), r: 22 });
    if (G.portal && G.portal.act === act && (G.portal.zi !== ABYSS_ZI || G.abyss)) addObj({ type: 'tp', n: '城镇传送门 → ' + zoneName(G.portal.act, G.portal.zi), x: cx + 20, y: cy + 30, r: 18 });
    pr.wps[act + ':-1'] = 1;
  } else {
    G.shopStale = true;
    const Z = zoneDef(act, zi); const lvl = zoneLvl(act, zi), abyss = zi === ABYSS_ZI;
    const st = m.start;
    let [bx, by] = nearFloor(st.tx, st.ty, 0, 4);
    addObj({ type: 'back', n: zi === 0 || abyss ? '返回 ' + A.town : '返回 ' + A.zones[zi - 1].n, x: tcx(bx), y: tcx(by), r: 20 });
    let [wx, wy] = nearFloor(st.tx, st.ty, 3, 8);
    addObj({ type: 'wp', n: '传送点', x: tcx(wx), y: tcx(wy), r: 22 });
    const ex = tcx(m.exit.tx), ey = tcx(m.exit.ty);
    if (!Z.boss && !abyss) addObj({ type: 'exit', n: '前往 ' + A.zones[zi + 1].n, x: ex, y: ey, r: 20 });
    // 箱子与神殿
    const floors = [];
    for (let i = 0; i < m.w * m.h; i++) if (m.distA[i] > 12) floors.push(i);
    const place = (minFrac) => {
      for (let k = 0; k < 60; k++) {
        const i = pick(floors); if (m.distA[i] < m.maxD * (minFrac || 0)) continue;
        const [tx, ty] = nearFloor(i % m.w, (i / m.w) | 0, 0, 3); return [tcx(tx), tcx(ty)];
      }
      const i = pick(floors); return [tcx(i % m.w), tcx((i / m.w) | 0)];
    };
    if (m.loot0) for (const o of m.loot0) G.objs.push(o);
    else {
      for (let i = 0; i < 9; i++) { const [x, y] = place(); addObj({ type: 'chest', n: '宝箱', x, y, r: 13, big: Math.random() < 0.2 }); }
      for (let i = 0; i < 3; i++) { const [x, y] = place(0.2); const S = pick(SHRINES); addObj({ type: 'shrine', n: S.n, x, y, r: 15, s: S }); }
      m.loot0 = G.objs.filter(o => o.type === 'chest' || o.type === 'shrine');
    }
    // 任务物件
    for (const Q of QUESTS) if (Q.act === act && Q.zone === zi && Q.type === 'interact') {
      const [x, y] = place(0.55); addObj({ type: 'quest', n: Q.obj, q: Q.id, x, y, r: 18, used: (pr.q[Q.id] || 0) >= 2 });
    }
    // 怪物
    const packs = Math.floor(floors.length / 85);
    // 精英怪群：每个区域每个难度首次进入时定下精英列表，清掉一群就永久移除一群
    const ezk = act + ':' + zi; pr.ez = pr.ez || {};
    const eMul = abyss ? (G.abyss.mods.includes('elite') ? 4 : 2) : 1;
    let eRoll = []; for (let i = 0; i < packs; i++) { const r = Math.random(); eRoll.push(r < 0.06 * eMul ? 2 : r < 0.15 * eMul ? 1 : 0); }
    if (abyss) {}
    else if (pr.ez[ezk]) { const free = eRoll.map((_, i) => i); eRoll = eRoll.map(() => 0); for (const t of pr.ez[ezk]) { if (!free.length) break; eRoll[free.splice(irnd(0, free.length - 1), 1)[0]] = t; } }
    else pr.ez[ezk] = eRoll.filter(e => e);
    for (let i = 0; i < packs; i++) {
      const idx = pick(floors); const tx = idx % m.w, ty = (idx / m.w) | 0;
      const kind = pick(abyss && Math.random() < 0.3 ? pick(ACTS).mobs : A.mobs); const M = MONSTERS[kind];
      const elite = eRoll[i], pid = elite ? (G.packSeq = (G.packSeq || 0) + 1) : 0;
      const n = elite === 2 ? irnd(2, 4) : irnd(M.group[0], M.group[1]);
      let leader = null;
      for (let j = 0; j < n + (elite === 2 ? 1 : 0); j++) {
        const [fx, fy] = nearFloor(tx, ty, 0, 3);
        const x = tcx(fx) + rnd(-8, 8), y = tcx(fy) + rnd(-8, 8);
        let mm;
        if (elite === 2 && j === 0) mm = leader = spawnMob(kind, x, y, lvl + 2, 2);
        else { mm = spawnMob(kind, x, y, lvl + (elite ? 1 : 0), elite === 2 ? 0 : elite); if (leader) { mm.minionOf = leader.id; mm.mods = leader.mods.slice(); applyMods(mm, true); } }
        if (pid) { mm.pack = pid; mm.packE = elite; }
      }
    }
    // 任务精英
    for (const Q of QUESTS) if (Q.act === act && Q.zone === zi && Q.type === 'kill' && Q.target !== 'boss' && (pr.q[Q.id] || 0) < 2) {
      const [x, y] = place(0.6); const boss = spawnMob(Q.target, x, y, lvl + 2, 2, { named: true, q: Q.id });
      const M = MONSTERS[Q.target];
      for (let j = 0; j < 4; j++) { const mm = spawnMob(M.minion, x + rnd(-40, 40), y + rnd(-40, 40), lvl + 1, 0); mm.minionOf = boss.id; }
    }
    if (Z.boss) {
      const Q = QUESTS.find(q => q.act === act && q.target === 'boss');
      const b = spawnMob(Z.boss, ex, ey, lvl + 3, 3, { q: Q.id });
      b.home = { x: ex, y: ey };
      if ((pr.q[Q.id] || 0) >= 2) { const [bx, by] = portalSpot(ex, ey); addObj({ type: 'bossportal', n: act < 4 ? '前往 ' + ACTS[act + 1].n : '返回 ' + A.town, x: bx, y: by, r: 22 }); }
    }
    if (abyss) {
      if (G.abyss.cleared) { const [bx, by] = portalSpot(ex, ey); addObj({ type: 'abyssnext', n: `深入第 ${G.abyss.depth + 1} 层`, x: bx, y: by, r: 22 }); }
      else {
        const g = spawnMob(pick(A.mobs), ex, ey, lvl + 2, 2); g.abyssG = 1; g.n = '深渊守卫 · ' + g.n; g.hp = g.maxhp = Math.round(g.hp * 2.5); g.xp *= 3;
        for (let j = 0; j < 5; j++) { const mm = spawnMob(MONSTERS[g.kind].minion || g.kind, ex + rnd(-40, 40), ey + rnd(-40, 40), lvl + 1, 0); mm.minionOf = g.id; }
      }
    }
    if (G.portal && G.portal.act === act && G.portal.zi === zi) addObj({ type: 'tp', n: '城镇传送门 → ' + A.town, x: G.portal.x, y: G.portal.y, r: 18 });
    if (!abyss) pr.wps[act + ':' + zi] = 1;
  }
  // 放置玩家
  let px, py;
  if (arrive === 'exit') { const [tx, ty] = nearFloor(m.exit.tx, m.exit.ty, 1, 5); px = tcx(tx); py = tcx(ty); }
  else if (arrive === 'tp' && G.portal) { px = G.portal.x + 30; py = G.portal.y; if (blocked(px, py, 10)) { px = G.portal.x; py = G.portal.y; } }
  else if (arrive === 'wp') { const o = G.objs.find(o => o.type === 'wp'); px = o.x; py = o.y + 36; if (blocked(px, py, 10)) { const [tx, ty] = nearFloor(Math.floor(o.x / TILE), Math.floor(o.y / TILE), 1, 4); px = tcx(tx); py = tcx(ty); } }
  else { const [tx, ty] = nearFloor(m.start.tx, m.start.ty, zi < 0 ? 0 : 1, 5); px = tcx(tx); py = tcx(ty); }
  p.x = px; p.y = py;
  // 召唤物跟随
  for (const a of G.allies) { a.x = px + rnd(-30, 30); a.y = py + rnd(-30, 30); if (blocked(a.x, a.y, a.r * 0.8)) { a.x = px; a.y = py; } a.tg = null; }
  p.lastAct = act;
  banner(zi < 0 ? `${A.n} · ${A.town}` : `${Z_name(act, zi)}`, zi < 0 ? A.title : zi === ABYSS_ZI ? G.abyss.mods.map(k => ABYSS_MODS.find(o => o.k === k).n).join(' · ') : `怪物等级 ${zoneLvl(act, zi)}`);
  if (typeof closeLeft === 'function') closeLeft();
  saveGame();
  refreshUI();
}
function Z_name(act, zi) { return zoneName(act, zi); }

// ================= 怪物 =================
function genUniqName() { return pick(UNQ_A) + pick(UNQ_B) + pick(UNQ_C); }
function applyMods(m, minion) {
  for (const mod of m.mods) {
    if (mod === 'fast') m.spd *= 1.45;
    if (mod === 'strong') { m.dmg[0] *= minion ? 1.2 : 1.6; m.dmg[1] *= minion ? 1.2 : 1.6; }
    if (mod === 'stone') { m.def *= 2; m.res.phys = Math.max(m.res.phys || 0, 40); }
    if (mod === 'tough' && !minion) { m.hp *= 1.5; m.maxhp = m.hp; }
  }
}
// 首领血量倍率（普通/噩梦/地狱），以模拟目标用时校准
const BOSS_HPM = { morna: [3.3, 9, 15.8], kazra: [3.3, 7.9, 12.2], veros: [3.3, 6.9, 10.6], azmos: [3.3, 5.0, 7.4], zeras: [3.3, 3.9, 5.4] };
function spawnMob(kind, x, y, lvl, elite, opts = {}) {
  const M = MONSTERS[kind];
  lvl = Math.min(99, lvl);
  let hpm = elite === 1 ? 2.5 : elite === 2 ? 4 : 1; if (opts.named) hpm = 1; if (M.ai === 'boss') hpm = (BOSS_HPM[kind] || [3.3, 6, 9])[G.p.diff];
  const diffMul = [1, 1.5, 2.2][G.p.diff];
  const hp = Math.round((11 + lvl * 8.6) * M.hp * hpm * diffMul);
  const base = (2 + lvl * 1.6) * M.dmg * (elite === 1 ? 1.25 : elite === 2 ? 1.4 : 1);
  const res = Object.assign({}, M.res || {});
  const dres = [0, 10, 25][G.p.diff];
  for (const k of ['fire', 'cold', 'light', 'poison']) res[k] = Math.min(90, (res[k] || 0) + dres);
  const m = {
    id: MOB_ID++, kind, n: M.n, x, y, r: M.r * (elite === 2 && !opts.named ? 1.15 : elite === 1 ? 1.08 : 1), ai: M.ai, shape: M.shape, c: M.c, lvl, elite,
    hp, maxhp: hp, dmg: [base * 0.7, base * 1.3], ar: (20 + lvl * 10) * (elite ? 1.2 : 1), def: 5 + lvl * 7, res,
    spd: M.spd * (elite ? 1.1 : 1), elem: M.elem || 'phys', atkT: rnd(0.3, 1.2), atkCd: M.ai === 'summoner' || M.ai === 'reviver' ? 2.3 : M.ai === 'caster' ? 1.9 : M.ai === 'ranged' ? 1.6 : M.ai === 'boss' ? 1.0 : 1.15,
    state: 'idle', slowT: 0, stunT: 0, ampT: 0, ampV: 0, poison: null, flash: 0, mods: [], patT: 2.5, patI: 0, face: rnd(0, 6.28), chargeT: 0, swing: 0, walk: 0, q: opts.q,
    named: !!opts.named,
  };
  if (M.ai === 'boss') m.n = M.n;
  if (elite === 1) m.n = '勇士 ' + M.n;
  if (elite === 2) {
    if (!opts.named) m.n = genUniqName();
    const keys = Object.keys(MODS); const cnt = opts.named ? 2 : irnd(1, 3);
    while (m.mods.length < cnt) { const k = pick(keys); if (!m.mods.includes(k)) m.mods.push(k); }
    applyMods(m, false);
  }
  if (elite === 3) { m.mods = []; }
  const xpm = elite === 1 ? 3 : elite === 2 ? (opts.named ? 15 : 5) : elite === 3 ? 40 : 1;
  m.xp = Math.round(10 * Math.pow(lvl, 1.25) * xpm * (M.ai === 'boss' ? 1 : 0.7 + 0.3 * Math.min(M.hp, 3)));
  if (inAbyss()) abyssMob(m);
  G.mobs.push(m);
  return m;
}
function mobDmgObj(m, mul) {
  const base = rnd(m.dmg[0], m.dmg[1]) * mul; const o = {};
  if (m.elem === 'phys') o.phys = base; else { o.phys = base * 0.4; o[m.elem] = base * 0.6; }
  if (m.mods.includes('fire')) o.fire = (o.fire || 0) + base * 0.5;
  if (m.mods.includes('cold')) o.cold = (o.cold || 0) + base * 0.4;
  if (m.mods.includes('light')) o.light = (o.light || 0) + base * 0.6;
  return o;
}
function mobTarget(m) {
  let best = G.p.dead ? null : G.p, bd = best ? dist(m, best) : 1e9;
  for (const a of G.allies) { if (a.dead) continue; const d = dist(m, a); if (d < bd - 40 || d < 150 || (a.taunt && d < a.taunt)) { if (!(best && best !== G.p && best.taunt && !a.taunt)) { best = a; bd = d; } } }
  return [best, bd];
}
function wake(m) {
  if (m.state !== 'idle') return; m.state = 'chase';
  // 唤醒附近同伴
  for (const o of G.mobs) if (o.state === 'idle' && dist(o, m) < 200) o.state = 'chase';
}
function moveMobToward(m, tg, sp) {
  let dx = tg.x - m.x, dy = tg.y - m.y; const L = Math.hypot(dx, dy) || 1;
  dx /= L; dy /= L;
  if (tg === G.p && !(L < 260 && los(m, tg))) { const f = flowDir(m); if (f) { dx = f[0]; dy = f[1]; } }
  m.face = Math.atan2(dy, dx);
  moveEnt(m, dx * sp, dy * sp); m.walk += sp;
}
function updateMob(m, dt) {
  if (m.flash > 0) m.flash -= dt;
  if (m.swing > 0) m.swing -= dt;
  if (m.hitQ) { if (m.stunT > 0) { m.hitQ = null; m.swing = 0; } else if ((m.hitQ.t -= dt) <= 0) { const q = m.hitQ; m.hitQ = null; q.fn(); } }
  if (m.slowT > 0) m.slowT -= dt;
  if (m.ampT > 0) m.ampT -= dt;
  if (m.poison) {
    const dm = m.poison.dps * dt; m.hp -= dm; m.poison.t -= dt;
    m.poisAcc = (m.poisAcc || 0) + dm;
    if (m.poisAcc > 1 && Math.random() < dt * 3) { floatText(m.x, m.y - m.r - 10, Math.round(m.poisAcc), '#80ff40', { dmg: true, sz: 12 }); m.poisAcc = 0; }
    if (m.hp <= 0) { m.hitE = 'poison'; m.hitA = m.hitA ?? m.face + Math.PI; killMob(m); return; }
    if (m.poison.t <= 0) m.poison = null;
  }
  if (m.revealT > 0) m.revealT -= dt;
  m.hidden = m.ai === 'stalker' && !(m.revealT > 0) && !m.leap;
  if (m.leap) { mobLeapStep(m, dt); return; }
  if (m.stunT > 0) { m.stunT -= dt; return; }
  const [tg, d] = mobTarget(m);
  if (!tg) return;
  if (m.state === 'idle') { if (d < 430 && los(m, tg)) wake(m); else return; }
  if (d > 1300 && m.ai !== 'boss') { m.state = 'idle'; return; }
  const slow = m.slowT > 0 ? 0.5 : 1;
  const sp = m.spd * slow * dt;
  m.atkT -= dt * (slow < 1 ? 0.6 : 1);
  if (m.chargeT > 0) {
    m.chargeT -= dt;
    const moved = moveEnt(m, m.cvx * dt, m.cvy * dt);
    if (!moved) m.chargeT = 0;
    if (dist(m, tg) < m.r + tg.r + 6 && !m.chargeHit) { m.chargeHit = true; const hit = mobMelee(m, tg, 1.4); if (tg === G.p && hit) { G.p.stunT = 0.3; } }
    return;
  }
  const range = m.r + tg.r + 8;
  switch (m.ai) {
    case 'melee': case 'exploder': case 'charger':
      if (d > range) {
        if (m.ai === 'charger' && d < 260 && d > 90 && m.atkT <= 0 && los(m, tg)) {
          const a = Math.atan2(tg.y - m.y, tg.x - m.x); m.cvx = Math.cos(a) * m.spd * 4; m.cvy = Math.sin(a) * m.spd * 4; m.chargeT = 0.45; m.chargeHit = false; m.atkT = 2.5; m.face = a; G.fx.push({ type: 'mcharge', x: m.x, y: m.y, a, c: m.elem ? ELEM[m.elem].c : '#c0a080', t: 0.3, life: 0.3 });
        } else moveMobToward(m, tg, sp);
      } else if (m.atkT <= 0) {
        m.face = Math.atan2(tg.y - m.y, tg.x - m.x);
        if (m.ai === 'exploder') { mobExplode(m); return; }
        mobStrike(m, tg, 1); m.atkT = m.atkCd * rnd(0.85, 1.15);
      }
      break;
    case 'leaper':
      m.leapCd = (m.leapCd ?? rnd(0, 0.5)) - dt;
      if (d > range) {
        if (m.leapCd <= 0 && d > 95 && d < 340 && los(m, tg)) mobLeapStart(m, tg);
        else moveMobToward(m, tg, sp);
      } else if (m.atkT <= 0) { m.face = Math.atan2(tg.y - m.y, tg.x - m.x); mobStrike(m, tg, 1); m.atkT = m.atkCd * rnd(0.85, 1.15); }
      break;
    case 'stalker':
      if (d > range) moveMobToward(m, tg, sp * (m.hidden ? 1.15 : 1));
      else if (m.atkT <= 0) {
        m.face = Math.atan2(tg.y - m.y, tg.x - m.x);
        const amb = m.hidden; mobStrike(m, tg, amb ? 1.6 : 1); m.atkT = m.atkCd * rnd(0.85, 1.15);
        m.revealT = Math.max(m.revealT || 0, 2.5);
        if (amb) { m.revealT = 3.5; floatText(m.x, m.y - m.r - 14, '伏击！', '#ff8060'); for (let i = 0; i < 8; i++) G.fx.push({ type: 'puff', x: m.x, y: m.y, vx: rnd(-90, 90), vy: rnd(-90, 90), t: 0.4, life: 0.4, c: m.c }); }
      }
      break;
    case 'ranged': case 'caster': case 'summoner': case 'reviver': {
      const sees = d < 450 && los(m, tg);
      if (m.ai === 'summoner') mobSummon(m, sees, dt);
      if (m.ai === 'reviver') mobRevive(m, dt);
      if (!sees || d > 340) moveMobToward(m, tg, sp);
      else if (d < 130 && tg === G.p) { const a = Math.atan2(m.y - tg.y, m.x - tg.x); moveEnt(m, Math.cos(a) * sp * 0.7, Math.sin(a) * sp * 0.7); }
      if (sees && m.atkT <= 0) { m.face = Math.atan2(tg.y - m.y, tg.x - m.x); mobWind(m, 0.36, () => { if (!(tg.dead || tg.hp <= 0)) { mobShoot(m, tg); m.hitN = (m.hitN || 0) + 1; } }); m.atkT = m.atkCd * rnd(0.8, 1.2); }
      break;
    }
    case 'boss': updateBoss(m, tg, d, dt, sp); break;
  }
}
// —— 新怪物行为 ——
function mobLeapStart(m, tg) {
  const a = Math.atan2(tg.y - m.y, tg.x - m.x), back = m.r + tg.r;
  let x1 = tg.x - Math.cos(a) * back, y1 = tg.y - Math.sin(a) * back;
  if (blocked(x1, y1, m.r * 0.8)) { x1 = tg.x; y1 = tg.y; if (blocked(x1, y1, m.r * 0.8)) { moveMobToward(m, tg, 1); return; } }
  m.leap = { t: 0, dur: 0.55, x0: m.x, y0: m.y, x1, y1 }; m.leapCd = rnd(4.5, 6); m.face = a;
  G.fx.push({ type: 'mcharge', x: m.x, y: m.y, a, c: m.elem !== 'phys' ? ELEM[m.elem].c : '#c0a080', t: 0.3, life: 0.3 });
}
function mobLeapStep(m, dt) {
  const L = m.leap; L.t += dt; const k = Math.min(1, L.t / L.dur);
  m.x = L.x0 + (L.x1 - L.x0) * k; m.y = L.y0 + (L.y1 - L.y0) * k; m.z = Math.sin(k * Math.PI) * 60; m.walk += 3;
  if (k < 1) return;
  m.leap = null; m.z = 0; m.atkT = Math.max(m.atkT, 0.5);
  const o = mobDmgObj(m, 1.0), R0 = 65, c = m.elem !== 'phys' ? ELEM[m.elem].c : '#b09070';
  G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 8, maxR: R0, t: 0.35, life: 0.35, c, w: 5 });
  for (let i = 0; i < 10; i++) G.fx.push({ type: 'puff', x: m.x, y: m.y, vx: rnd(-160, 160), vy: rnd(-160, 160), t: 0.45, life: 0.45, c: '#7a6a50' });
  const p = G.p; if (!p.dead && dist(m, p) < R0 + p.r) { hurtPlayer(o, m); p.stunT = Math.max(p.stunT || 0, 0.15); }
  for (const a of G.allies) if (!a.dead && dist(m, a) < R0 + a.r) hurtAlly(a, sumDmg(o, a.res));
}
function mobSummon(m, sees, dt) {
  m.sumT = (m.sumT ?? rnd(0.8, 2)) - dt;
  if (!sees || m.sumT > 0) return;
  m.sumT = rnd(7, 9);
  const alive = G.mobs.filter(o => !o.dead && o.summoner === m.id).length; if (alive >= 3) return;
  const M = MONSTERS[m.kind];
  G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 6, maxR: 50, t: 0.5, life: 0.5, c: M.proj || '#c0a0ff', w: 3 }); m.swing = 0.3; m.swingMax = 0;
  for (let i = 0; i < Math.min(2, 3 - alive); i++) {
    const a = rnd(0, 6.28); let x = m.x + Math.cos(a) * 34, y = m.y + Math.sin(a) * 34; if (blocked(x, y, 10)) { x = m.x; y = m.y; }
    const s = spawnMob(M.summon, x, y, m.lvl, 0); s.state = 'chase'; s.noLoot = true; s.xp = Math.round(s.xp * 0.25); s.summoner = m.id;
    G.fx.push({ type: 'ring', x, y, r: 4, maxR: 26, t: 0.4, life: 0.4, c: M.proj || '#c0a0ff', w: 3 });
    for (let k = 0; k < 6; k++) G.fx.push({ type: 'puff', x, y, vx: rnd(-60, 60), vy: rnd(-60, 60), t: 0.5, life: 0.5, c: '#5a5040' });
  }
}
function mobRevive(m, dt) {
  m.revT = (m.revT ?? rnd(1, 2.5)) - dt;
  if (m.revT > 0 || (m.revs || 0) >= 6) return;
  let best = null, bd = 300;
  for (const c of G.corpses) { const C = MONSTERS[c.kind]; if (!C || C.ai === 'boss' || c.elite >= 2 || c.raised || C.ai === 'reviver') continue; const d = dist(m, c); if (d < bd && los(m, c)) { bd = d; best = c; } }
  if (!best) { m.revT = 1; return; }
  m.revT = rnd(5, 6.5); m.revs = (m.revs || 0) + 1; m.swing = 0.3; m.swingMax = 0; m.face = Math.atan2(best.y - m.y, best.x - m.x);
  G.corpses.splice(G.corpses.indexOf(best), 1);
  const r = spawnMob(best.kind, best.x, best.y, m.lvl, 0); r.hp = Math.round(r.maxhp * 0.6); r.state = 'chase'; r.noLoot = true; r.xp = Math.round(r.xp * 0.3);
  const c = MONSTERS[m.kind].proj || '#80ff80';
  G.fx.push({ type: 'ring', x: best.x, y: best.y, r: 4, maxR: 34, t: 0.5, life: 0.5, c, w: 4 });
  for (let k = 0; k < 10; k++) G.fx.push({ type: 'puff', x: best.x + rnd(-8, 8), y: best.y + rnd(-8, 8), vx: rnd(-20, 20), vy: rnd(-90, -30), t: 0.7, life: 0.7, c });
  floatText(best.x, best.y - 24, '复生', c);
}
// 怪物出手：先播放蓄力动作，到动作中点（武器砍中 / 箭离弦）才结算；蓄力中被眩晕会打断
function mobWind(m, T, fn) { m.swing = m.swingMax = T; m.hitQ = { t: T * 0.5, fn }; }
function mobStrike(m, tg, mul) {
  mobWind(m, m.ai === 'boss' ? 0.44 : 0.36, () => {
    if (tg.dead || tg.hp <= 0) return;
    m.hitN = (m.hitN || 0) + 1;
    if (dist(m, tg) > m.r + tg.r + 34) return; // 被躲开了
    mobMelee(m, tg, mul);
  });
}
function mobMelee(m, tg, mul) {
  const o = mobDmgObj(m, mul);
  if (tg === G.p) {
    if (!rollHit(m.ar, G.p.d.def, m.lvl, G.p.lvl)) { floatText(G.p.x, G.p.y - 26, '闪避', '#aaa'); return false; }
    if (Math.random() * 100 < G.p.d.block) { floatText(G.p.x, G.p.y - 26, '格挡', '#ddd'); G.p.blockAnim = 0.2; return false; }
    hurtPlayer(o, m);
    { let ek = null, ev = 0; for (const k in o) if (k !== 'phys' && k !== 'crit' && o[k] > ev) { ev = o[k]; ek = k; } G.fx.push({ type: 'mhit', x: tg.x, y: tg.y, a: m.face, c: ek ? ELEM[ek].c : '#ff5a40', claw: m.shape === 'beast' || m.shape === 'demon' || m.shape === 'insect', big: m.elite === 3 || m.r >= 18, t: 0.24, life: 0.24 }); }
    if (G.p.d.thorns > 0) hurtMob(m, { phys: G.p.d.thorns }, { noLeech: true });
    return true;
  } else { hurtAlly(tg, sumDmg(o, tg.res)); return true; }
}
function sumDmg(o, res) { let t = 0; for (const k in o) if (k !== 'crit') t += o[k] * (1 - ((res && res[k]) || 0) / 100); return t; }
function mobShoot(m, tg) {
  const a = Math.atan2(tg.y - m.y, tg.x - m.x); m.face = a;
  const M = MONSTERS[m.kind];
  const caster = m.ai === 'caster';
  G.fx.push({ type: 'mcast', x: m.x, y: m.y, a, c: M.proj || '#ffffff', caster, r: m.r, t: 0.3, life: 0.3 });
  addProj({ x: m.x, y: m.y, a, speed: caster ? 300 : 400, side: 'm', dmg: mobDmgObj(m, caster ? 1.0 : 0.85), r: caster ? 7 : 4, color: M.proj || '#fff', life: 2.5, kind: caster ? 'orb' : 'arrow', src: m, ar: !caster, chill: m.elem === 'cold' ? 1.5 : 0 });
}
function mobExplode(m) {
  const o = mobDmgObj(m, 1.3);
  G.fx.push({ type: 'boom', x: m.x, y: m.y, r: 70, t: 0.4, life: 0.4, c: '#ff8030' });
  if (dist(m, G.p) < 75 + G.p.r) hurtPlayer(o, m);
  for (const a of G.allies) if (dist(m, a) < 75) hurtAlly(a, sumDmg(o, a.res));
  m.hp = 0; killMob(m, true);
}
function bossPool(m, x, y, col, delay) {
  if (blocked(x, y, 8)) return;
  G.delayed.push({ t: delay, maxT: delay, x, y, r: 58, side: 'm', dmg: mobDmgObj(m, 0.35), kind: 'meteor', c: col, src: m, mark: true,
    pool: { x, y, r: 58, t: 5, max: 5, tick: 0.5, tt: 0.5, side: 'm', elem: m.elem === 'phys' ? 'fire' : m.elem, c: col, src: m, kind: 'bosspool', dmgFn: () => mobDmgObj(m, 0.16) } });
}
function bossPhaseShift(m, tg, ph, col) {
  const M = MONSTERS[m.kind];
  m.phaseT = 1.1; m.patT = 1.6; m.spiral = null; m.chargeT = 0;
  floatText(m.x, m.y - 60, ph >= 3 ? '狂 暴！' : '力量觉醒！', col, { sz: 22, crit: true });
  if (typeof R !== 'undefined') R.shake = Math.max(R.shake || 0, ph >= 3 ? 9 : 6);
  G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 10, maxR: 300, t: 0.8, life: 0.8, c: col, w: 8 });
  G.fx.push({ type: 'bosscast', x: m.x, y: m.y, pat: 'nova', c: col, r: m.r, elem: m.elem, t: 1.1, life: 1.1 });
  G.delayed.push({ t: 1.1, maxT: 1.1, x: m.x, y: m.y, r: 170, tele: true, side: 'm', dmg: mobDmgObj(m, 0.6), kind: 'nova', c: col, src: m });
  // 召唤一波仆从
  const cnt = (ph >= 3 ? 5 : 3) + G.p.diff, have = G.mobs.filter(o => o.minionOf === m.id && !o.dead).length;
  for (let i = 0; i < cnt && have + i < 14; i++) {
    let x = 0, y = 0, ok = false;
    for (let k = 0; k < 24 && !ok; k++) { const a = (i / cnt) * 6.283 + k * 0.9, rd = 150 - k * 4; x = m.x + Math.cos(a) * rd; y = m.y + Math.sin(a) * rd; ok = !blocked(x, y, 10) && los(m, { x, y }); }
    if (!ok) continue;
    const mm = spawnMob(M.minion, x, y, m.lvl - 2, 0); mm.state = 'chase'; mm.minionOf = m.id; mm.xp = Math.round(mm.xp * 0.3); mm.noLoot = true;
    G.fx.push({ type: 'summon', x, y, kind: 'mob', c: col, t: 0.6, life: 0.6 });
  }
}
function updateBoss(m, tg, d, dt, sp) {
  const M = MONSTERS[m.kind];
  m.patT -= dt;
  const enraged = m.hp < m.maxhp * 0.4;
  const col = ELEM[m.elem].c;
  // 阶段：1 (>70%) → 2 (70%~40%) → 3 (<40% 狂暴)
  const ph = m.hp < m.maxhp * 0.4 ? 3 : m.hp < m.maxhp * 0.7 ? 2 : 1;
  if (!m.phase) m.phase = 1;
  if (ph > m.phase && d < 900) { m.phase = ph; bossPhaseShift(m, tg, ph, col); return; }
  if (m.phaseT > 0) { m.phaseT -= dt; return; }
  // 螺旋弹幕（持续施放期间站定）
  if (m.spiral) {
    const S = m.spiral; S.t -= dt; S.cd -= dt; S.a += dt * S.w;
    if (S.cd <= 0) { S.cd = 0.15; for (let k = 0; k < S.arms; k++) addProj({ x: m.x, y: m.y, a: S.a + k * 6.283 / S.arms, speed: 210, side: 'm', dmg: mobDmgObj(m, 0.2), r: 7, color: col, life: 3.2, kind: 'orb', src: m }); }
    if (S.t <= 0) m.spiral = null;
    return;
  }
  // 狂暴：法阵喷发，逼迫走位
  if (m.phase >= 3 && d < 600) {
    m.hazT = (m.hazT == null ? 1.5 : m.hazT) - dt;
    if (m.hazT <= 0) {
      m.hazT = 3.4;
      for (let i = 0; i < 3; i++) { const a = rnd(0, 6.28), rr = i ? rnd(60, 150) : rnd(0, 25); G.delayed.push({ t: 1.2 + i * 0.15, maxT: 1.2 + i * 0.15, x: tg.x + Math.cos(a) * rr, y: tg.y + Math.sin(a) * rr, r: 62, side: 'm', dmg: mobDmgObj(m, 0.7), kind: 'meteor', c: col, src: m, mark: true }); }
    }
  }
  if (m.patT <= 0 && d < 600) {
    m.patT = [3.2, 3.0, 2.6, 2.1][m.phase];
    const list = m.phase >= 2 && M.pat2 ? M.pat.concat(M.pat2) : M.pat;
    const pat = list[m.patI++ % list.length];
    G.fx.push({ type: 'bosscast', x: m.x, y: m.y, pat, c: col, r: m.r, elem: m.elem, t: 0.8, life: 0.8 });
    if (pat === 'ring') {
      const n = enraged ? 24 : 16; const off = rnd(0, 6.28);
      for (let i = 0; i < n; i++) addProj({ x: m.x, y: m.y, a: off + (i / n) * Math.PI * 2, speed: 260, side: 'm', dmg: mobDmgObj(m, 0.4), r: 8, color: col, life: 3, kind: 'orb', src: m });
    } else if (pat === 'nova') {
      G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 10, maxR: 170, t: 1.1, life: 1.1, c: col, w: 6 });
      G.delayed.push({ t: 1.0, maxT: 1.0, x: m.x, y: m.y, r: 170, tele: true, side: 'm', dmg: mobDmgObj(m, 0.7), kind: 'nova', c: col, src: m });
    } else if (pat === 'summon') {
      const near = G.mobs.filter(o => o.minionOf === m.id).length;
      if (near < 10) for (let i = 0; i < (enraged ? 5 : 3); i++) {
        const a = rnd(0, 6.28); const x = m.x + Math.cos(a) * 60, y = m.y + Math.sin(a) * 60;
        if (!blocked(x, y, 10)) { const mm = spawnMob(M.minion, x, y, m.lvl - 2, 0); mm.state = 'chase'; mm.minionOf = m.id; G.fx.push({ type: 'summon', x, y, kind: 'mob', c: col, t: 0.6, life: 0.6 }); mm.xp = Math.round(mm.xp * 0.3); mm.noLoot = true; }
      }
      G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 10, maxR: 90, t: 0.5, life: 0.5, c: '#a040ff' });
    } else if (pat === 'meteor') {
      const n = enraged ? 6 : 4;
      for (let i = 0; i < n; i++) {
        const x = tg.x + (i ? rnd(-130, 130) : 0), y = tg.y + (i ? rnd(-130, 130) : 0);
        G.delayed.push({ t: 1.1 + i * 0.12, maxT: 1.1 + i * 0.12, x, y, r: 70, side: 'm', dmg: mobDmgObj(m, 0.9), kind: 'meteor', c: col, src: m, mark: true });
      }
    } else if (pat === 'pools') {
      const n = m.phase >= 3 ? 5 : 3;
      for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), rr = i ? rnd(70, 170) : 0; bossPool(m, tg.x + Math.cos(a) * rr, tg.y + Math.sin(a) * rr, col, 0.9 + i * 0.1); }
    } else if (pat === 'spiral') {
      m.spiral = { t: m.phase >= 3 ? 2.2 : 1.6, cd: 0, a: rnd(0, 6.28), w: (Math.random() < 0.5 ? 1 : -1) * 1.9, arms: m.phase >= 3 ? 4 : 3 };
    } else if (pat === 'charge') {
      const a = Math.atan2(tg.y - m.y, tg.x - m.x); m.cvx = Math.cos(a) * 520; m.cvy = Math.sin(a) * 520; m.chargeT = 0.6; m.chargeHit = false; m.face = a;
      G.fx.push({ type: 'mcharge', x: m.x, y: m.y, a, c: col, big: true, t: 0.4, life: 0.4 });
      return;
    }
  }
  const range = m.r + tg.r + 10;
  if (d > range) moveMobToward(m, tg, sp * (enraged ? 1.25 : 1));
  else if (m.atkT <= 0) { m.face = Math.atan2(tg.y - m.y, tg.x - m.x); mobStrike(m, tg, 1); m.atkT = m.atkCd; }
}

// ================= 伤害结算 =================
function hurtPlayer(o, src) {
  const p = G.p; if (p.dead) return;
  let total = 0;
  for (const k in o) {
    if (k === 'crit' || !o[k]) continue;
    let v = o[k] * (1 - (p.d.res[k] || 0) / 100);
    if (k === 'poison') { const dps = v / 3; p.poison = { dps: Math.max(dps, p.poison ? p.poison.dps : 0), t: 3 }; continue; }
    if (k === 'cold' && v > 0) p.slowT = Math.max(p.slowT || 0, 1.2);
    total += v;
  }
  if (p.d.minionWard && G.allies.length) total *= 1 - Math.min(45, p.d.minionWard * G.allies.filter(a => !a.dead).length) / 100;
  total = applyShields(total);
  if (total <= 0) return;
  p.hp -= total; p.hurtFlash = 0.15; p.hitT = 0.3; p.hitBig = total > p.d.maxLife * 0.12; p.hitA = src && src.x != null ? Math.atan2(p.y - src.y, p.x - src.x) : (p.face || 0) + Math.PI;
  G.fx.push({ type: 'hit', x: p.x, y: p.y, t: 0.06, life: 0.06 });
  floatText(p.x, p.y - 28, Math.round(total), '#ff4040', { dmg: true });
  if (p.hp <= 0) playerDie();
}
function applyShields(total) {
  const p = G.p;
  const bone = p.buffs.find(b => b.pool > 0);
  if (bone) { const a = Math.min(bone.pool, total); bone.pool -= a; total -= a; if (bone.pool <= 0) { bone.t = 0; } }
  if (p.d.absorb > 0 && total > 0) { const a = Math.min(p.mana, total * p.d.absorb / 100); p.mana -= a; total -= a; }
  return total;
}
function hurtAlly(a, v) {
  if (v <= 0) return;
  if (a.dr) v *= 1 - a.dr;
  if (a.guardT > 0) v *= 0.65;
  a.hp -= v; a.flash = 0.12;
  if (a.hp <= 0 && a.merc) mercDied(a);
  if (a.hp <= 0) { a.dead = true; G.fx.push({ type: 'boom', x: a.x, y: a.y, r: 25, t: 0.3, life: 0.3, c: '#888' }); }
}
// 打击感：暴击、重击、击杀时短暂卡帧（顿帧）并轻微震屏；同伴造成的伤害不触发，避免画面一直卡
function impactFeel(m, crit, big, kill) {
  let hs = 0, sh = 0;
  if (kill && m.ai === 'boss') { hs = 0.2; sh = 10; }
  else if (kill && m.elite) { hs = 0.08; sh = 5; }
  else if (crit) { hs = 0.055; sh = 3.5; }
  else if (big) { hs = 0.04; sh = 2.5; }
  else if (kill) { hs = 0.025; sh = 1.5; }
  if (typeof R === 'undefined') return;
  if (hs && R.t >= (G.hsCD || 0)) { G.hitStop = Math.max(G.hitStop || 0, hs); G.hsCD = R.t + hs + 0.12; }
  if (sh) R.shake = Math.max(R.shake, sh);
}
function hurtMob(m, o, opt = {}) {
  if (m.dead) return 0;
  if (m.ai === 'stalker') m.revealT = Math.max(m.revealT || 0, 3);
  let total = 0;
  for (const k in o) {
    if (k === 'crit' || !o[k]) continue;
    let v = o[k] * (1 - (m.res[k] || 0) / 100);
    if (m.ampT > 0) v *= 1 + m.ampV / 100;
    if (k === 'poison') { const dps = v / (opt.poisonDur || 3); if (!m.poison || m.poison.dps < dps) m.poison = { dps, t: opt.poisonDur || 3 }; else m.poison.t = Math.max(m.poison.t, opt.poisonDur || 3); continue; }
    if (k === 'cold' && v > 0) m.slowT = Math.max(m.slowT, opt.chill || 1.5);
    total += v;
  }
  if (opt.chill) m.slowT = Math.max(m.slowT, opt.chill);
  if (m.state === 'idle') wake(m);
  if (total > 0) {
    m.hp -= total; m.flash = 0.1;
    { let he = 'phys', hv = 0; for (const k in o) if (k !== 'crit' && o[k] > hv) { hv = o[k]; he = k; } m.hitE = he; m.hitT = 0.3; m.hitA = Math.atan2(m.y - G.p.y, m.x - G.p.x); m.hitBig = !!o.crit || total > m.maxhp * 0.25; }
    const mine = !(G.allyHit || opt.noLeech === 1), big = !!o.crit || total > m.maxhp * 0.3;
    G.fx.push({ type: 'hit', x: m.x, y: m.y, t: 0.06, life: 0.06, bone: m.shape === 'skeleton' || m.shape === 'ghost', big, c: m.c, e: m.hitE, a: m.hitA, crit: !!o.crit && mine });
    if (mine) impactFeel(m, !!o.crit, big, m.hp <= 0);
    const ph = o.phys || 0; const col = o.crit ? '#ffcc00' : (o.fire || 0) > ph ? '#ff9040' : (o.cold || 0) > ph ? '#8de0ff' : (o.light || 0) > ph ? '#ffff80' : (o.magic || 0) > ph ? '#d8a0ff' : (o.poison || 0) > ph ? '#80ff40' : '#fff';
    { let sz = dmgTextSize(total, m.maxhp); if (o.crit) sz = Math.min(40, Math.round(sz * 1.4) + 4);
      floatText(m.x + rnd(-10, 10), m.y - m.r - 6, Math.round(total) + (o.crit ? '!' : ''), col, { sz, crit: !!o.crit, dmg: true }); }
    if (!opt.noLeech) {
      const p = G.p; const phys = (o.phys || 0);
      if (p.d.ls) p.hp = Math.min(p.d.maxLife, p.hp + phys * p.d.ls / 100 * [1, 0.6, 0.35][p.diff]);
      if (p.d.ms) p.mana = Math.min(p.d.maxMana, p.mana + phys * p.d.ms / 100 * [1, 0.6, 0.35][p.diff]);
    }
  }
  if (opt.stun && m.ai !== 'boss') m.stunT = Math.max(m.stunT, opt.stun);
  if (m.hp <= 0) killMob(m);
  return total;
}
function killMob(m, noCorpse) {
  if (m.dead) return; m.dead = true;
  const p = G.p;
  gainXp(m.xp * xpScale(m.lvl));
  if (!noCorpse && tryRaise(m)) noCorpse = true;
  if (!noCorpse) G.corpses.push({ x: m.x, y: m.y, r: m.r, c: m.c, maxhp: m.maxhp, t: 60, shape: m.shape, face: m.face, kind: m.kind, elite: m.elite, elem: m.hitE || 'phys', ka: m.hitA ?? (m.face || 0) + Math.PI, big: !!m.hitBig });
  if (m.mods.includes('fire') || m.boom) G.delayed.push({ t: 0.4, x: m.x, y: m.y, r: 70, side: 'm', dmg: { fire: m.dmg[1] * (m.mods.includes('fire') ? 1 : 0.6) }, kind: 'nova', c: '#ff7020' });
  if (m.abyssG && inAbyss() && !G.abyss.cleared) abyssCleared(m);
  if (!m.noLoot) dropLoot(m);
  const SM = MONSTERS[m.kind];
  if (SM && SM.split) for (let i = 0; i < SM.split[1]; i++) {
    const a = i / SM.split[1] * 6.283 + rnd(0, 1); let x = m.x + Math.cos(a) * 16, y = m.y + Math.sin(a) * 16; if (blocked(x, y, 9)) { x = m.x; y = m.y; }
    const c = spawnMob(SM.split[0], x, y, m.lvl, 0); c.state = 'chase'; c.xp = Math.round(c.xp * 0.5); if (m.noLoot) { c.noLoot = m.noLoot; c.xp = Math.round(c.xp * 0.3); }
    G.fx.push({ type: 'puff', x, y, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, t: 0.4, life: 0.4, c: m.c });
  }
  if (m.pack && G.zone && !G.mobs.some(o => o !== m && !o.dead && o.pack === m.pack)) {
    const pr = prog(), L = pr.ez && pr.ez[G.zone.act + ':' + G.zone.zi];
    if (L) { const k = L.indexOf(m.packE); if (k >= 0) { L.splice(k, 1); saveGame(); } }
  }
  if (m.q) {
    const Q = QUESTS.find(q => q.id === m.q); const pr = prog();
    if ((pr.q[Q.id] || 0) < 2) { pr.q[Q.id] = 2; addMsg(`任务完成：${Q.n}！回到城镇领取奖励。`, '#ffd700'); banner('任务完成', Q.n); }
    if (Q.target === 'boss') {
      if (G.zone.act < 4) { pr.act = Math.max(pr.act, G.zone.act + 1); pr.wps[(G.zone.act + 1) + ':-1'] = 1; }
      else if (p.diff < 2 && p.maxDiff <= p.diff) { p.maxDiff = p.diff + 1; addMsg(`已解锁 ${DIFFS[p.maxDiff]} 难度！可在传送点切换。`, '#ff6040'); }
      else if (p.diff === 2) addMsg('你征服了地狱难度！灰烬国度永远铭记你的名字。', '#ff6040');
      if (!G.objs.some(o => o.type === 'bossportal'))
        { const [bx, by] = portalSpot(m.x, m.y); addObj({ type: 'bossportal', n: G.zone.act < 4 ? '前往 ' + ACTS[G.zone.act + 1].n : '返回 ' + ACTS[G.zone.act].town, x: bx, y: by, r: 22 }); }
      G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 10, maxR: 300, t: 1.2, life: 1.2, c: '#ffd700', w: 8 });
    }
    saveGame(); refreshUI();
  }
}
function dropLoot(m) {
  const p = G.p;
  const am = inAbyss() ? G.abyss.lootM : 1;
  const mul = (m.elite === 3 ? 6 : m.elite === 2 ? 3 : m.elite === 1 ? 2 : 1) * am;
  let n = m.elite === 3 ? 7 : m.elite === 2 ? irnd(2, 3) : m.elite === 1 ? irnd(1, 2) : Math.random() < 0.13 * am ? 1 : 0;
  if (m.elite === 3 && G.p.diff > 0) n += 2;
  for (let i = 0; i < n; i++) {
    const r = Math.random();
    if (r < 0.06) dropAt(m, createGem(m.lvl));
    else dropAt(m, lootItem(m.lvl, rollRarity(p.d.mf, mul)));
  }
  if (m.elite === 3) { const fk = (G.p.prog[G.p.diff].bk = G.p.prog[G.p.diff].bk || {}); const first = !fk[m.kind]; fk[m.kind] = 1; dropAt(m, lootItem(m.lvl, Math.random() < 0.5 ? 'unique' : 'set', first ? 0.75 : 0.4)); if (first) dropAt(m, lootItem(m.lvl, 'rare', 0.75)); }
  // 符文：普通怪 1.5%，精英 10%，头目 20%，首领必掉 2 枚（偏向高阶）
  if (m.elite === 3) { dropAt(m, createRune(m.lvl, null, 0.85)); dropAt(m, createRune(m.lvl, null, 0.85)); }
  else if (Math.random() < [0.015, 0.1, 0.2][m.elite || 0] * (1 + Math.min(p.d.mf, 300) / 600)) dropAt(m, createRune(m.lvl));
  if (Math.random() < (m.elite ? 0.9 : 0.4)) {
    const g = Math.round(rnd(1, 3) * (m.lvl * 2 + 5) * mul * (1 + p.d.gf / 100));
    dropAt(m, { gold: g });
  }
  if (Math.random() < (m.elite ? 0.5 : 0.11)) dropAt(m, { pot: pick(['hp', 'hp', 'hp', 'mp', 'mp', 'rj']) });
}
function dropAt(src, thing) {
  for (let k = 0; k < 8; k++) {
    const a = rnd(0, 6.28), r = rnd(8, 40); const x = src.x + Math.cos(a) * r, y = src.y + Math.sin(a) * r;
    if (!solidPx(x, y)) { G.items.push({ x, y, ox: src.x, oy: src.y, ...(thing.uid ? { it: thing } : thing), t: 0 }); lootNote(thing); return; }
  }
  G.items.push({ x: src.x, y: src.y, ...(thing.uid ? { it: thing } : thing), t: 0 }); lootNote(thing);
}
function playerDie() {
  const p = G.p; p.dead = true; p.hp = 0; p.act = null; p.path = null; p.leap = null; p.dash = null; p.whirl = null; p.z = 0;
  const lost = Math.floor(p.gold * 0.1); p.gold -= lost; p.lostGold = lost;
  addMsg(`你倒下了……失去了 ${lost} 金币。`, '#ff4040');
  if (typeof showDeath === 'function') showDeath();
}
function respawn() {
  const p = G.p; p.dead = false; p.buffs = []; p.poison = null; recalc(); p.hp = p.d.maxLife; p.mana = p.d.maxMana;
  G.allies = [];
  loadZone(G.zone.act, -1, 'start');
}

// ================= 抛射物与特效 =================
function addProj(o) {
  const pr = {
    x: o.x, y: o.y, vx: Math.cos(o.a) * o.speed, vy: Math.sin(o.a) * o.speed, a: o.a, r: o.r || 5, side: o.side, dmg: o.dmg, pierce: o.pierce || 0,
    life: o.life || 1.6, color: o.color || '#fff', explode: o.explode || 0, kind: o.kind || 'bolt', hit: new Set(), chill: o.chill || 0, ar: o.ar, stun: o.stun || 0, src: o.src,
    pattern: o.pattern, ox: o.x, oy: o.y, ang: o.a, rad: 0, elem: o.elem, noLeech: !!o.noLeech,
  };
  G.projs.push(pr); return pr;
}
function projExplode(pr) {
  G.fx.push({ type: 'boom', x: pr.x, y: pr.y, r: pr.explode, t: 0.35, life: 0.35, c: pr.color });
  if (pr.side === 'p') { for (const m of G.mobs) if (!m.dead && dist(m, pr) < pr.explode + m.r) hurtMob(m, pr.dmg, { chill: pr.chill, noLeech: pr.noLeech }); }
  else { if (dist(G.p, pr) < pr.explode + G.p.r) hurtPlayer(pr.dmg, pr.src); }
}
function updateProjs(dt) {
  const p = G.p;
  for (const pr of G.projs) {
    pr.life -= dt;
    if (pr.life <= 0) { if (pr.explode) projExplode(pr); pr.dead = true; continue; }
    if (pr.pattern === 'spiral') {
      pr.ang += 3.2 * dt; pr.rad += 105 * dt; pr.x = pr.ox + Math.cos(pr.ang) * pr.rad; pr.y = pr.oy + Math.sin(pr.ang) * pr.rad;
    } else {
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      if (solidPx(pr.x, pr.y)) { if (pr.explode) projExplode(pr); pr.dead = true; G.fx.push({ type: 'spark', x: pr.x, y: pr.y, t: 0.2, life: 0.2, c: pr.color }); continue; }
    }
    if (pr.side === 'p') {
      for (const m of G.mobs) {
        if (m.dead || pr.hit.has(m.id)) continue;
        if (Math.hypot(m.x - pr.x, m.y - pr.y) < m.r + pr.r) {
          pr.hit.add(m.id);
          if (pr.explode) { projExplode(pr); pr.dead = true; break; }
          if (pr.ar && !rollHit(p.d.ar, m.def, p.lvl, m.lvl)) floatText(m.x, m.y - m.r - 6, '未命中', '#999');
          else hurtMob(m, pr.dmg, { chill: pr.chill, stun: pr.stun, noLeech: pr.noLeech });
          if (pr.pierce-- <= 0) { pr.dead = true; break; }
        }
      }
    } else {
      if (!p.dead && Math.hypot(p.x - pr.x, p.y - pr.y) < p.r + pr.r) {
        pr.dead = true;
        if (pr.explode) { projExplode(pr); continue; }
        if (pr.ar && !rollHit(pr.src ? pr.src.ar : 100, p.d.def, pr.src ? pr.src.lvl : 1, p.lvl)) { floatText(p.x, p.y - 26, '闪避', '#aaa'); continue; }
        if (pr.ar && Math.random() * 100 < p.d.block) { floatText(p.x, p.y - 26, '格挡', '#ddd'); continue; }
        hurtPlayer(pr.dmg, pr.src);
        continue;
      }
      for (const a of G.allies) if (!a.dead && Math.hypot(a.x - pr.x, a.y - pr.y) < a.r + pr.r) { hurtAlly(a, sumDmg(pr.dmg, a.res)); pr.dead = true; break; }
    }
  }
  G.projs = G.projs.filter(p => !p.dead);
}
const OPTS = (() => { let o = { dmgNum: true }; try { Object.assign(o, JSON.parse(localStorage.getItem('ashen_opts') || '{}')); } catch (e) {} return o; })();
function saveOpts() { try { localStorage.setItem('ashen_opts', JSON.stringify(OPTS)); } catch (e) {} }
function floatText(x, y, s, c, o) {
  if (o && o.dmg && !OPTS.dmgNum) return;
  const life = o && o.crit ? 1.2 : 0.9;
  G.texts.push({ x, y, s: String(s), c, t: life, life, sz: (o && o.sz) || 14, crit: !!(o && o.crit), dmg: !!(o && o.dmg) });
  if (G.texts.length > 120) G.texts.shift();
}
// 伤害数字字号：相对最近平均伤害 + 占怪物血量比例
function dmgTextSize(total, maxhp) {
  const avg = G.dmgAvg || total; G.dmgAvg = avg * 0.92 + total * 0.08;
  const rel = Math.sqrt(total / Math.max(1, avg));
  const frac = Math.min(1, total / Math.max(1, maxhp));
  return Math.round(Math.max(12, Math.min(30, 13 * Math.min(1.9, Math.max(0.8, rel)) + frac * 8)));
}
function lightningFx(x0, y0, x1, y1, c) {
  const pts = [[x0, y0]]; const n = Math.max(3, Math.floor(Math.hypot(x1 - x0, y1 - y0) / 18));
  for (let i = 1; i < n; i++) pts.push([x0 + ((x1 - x0) * i) / n + rnd(-9, 9), y0 + ((y1 - y0) * i) / n + rnd(-9, 9)]);
  pts.push([x1, y1]);
  G.fx.push({ type: 'bolt', pts, t: 0.25, life: 0.25, c: c || '#ffff90' });
}

// ================= 技能施放 =================
function nearestMob(x, y, maxD, exclude) {
  let best = null, bd = maxD;
  for (const m of G.mobs) { if (m.dead || m.hidden || (exclude && exclude.has(m.id))) continue; const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } }
  return best;
}
function addBuff(id, n, dur, stats, extra) {
  const p = G.p; p.buffs = p.buffs.filter(b => b.id !== id);
  p.buffs.push(Object.assign({ id, n, t: dur, max: dur, stats }, extra || {}));
  recalc();
}
function performAttack(sk, l, m, tx, ty) {
  const p = G.p, d = p.d;
  const wMul = sk ? skWMul(sk, l) : 1;
  const extra = {};
  if (sk && sk.edmg) extra[sk.elem] = skEdmg(sk, l);
  const critB = sk && sk.crit ? sk.crit[0] + sk.crit[1] * (l - 1) : 0;
  const ax = m ? m.x : tx, ay = m ? m.y : ty;
  p.face = Math.atan2(ay - p.y, ax - p.x); p.swing = p.swingMax = 0.22;
  if (d.ranged) {
    const W = clamp(d.atkInterval * 0.45, 0.08, 0.2); p.swing = p.swingMax = W * 2;
    (p.shotQ || (p.shotQ = [])).push({ t: W, m, map: G.map, pr: { x: p.x, y: p.y, a: p.face, speed: 620, side: 'p', dmg: weaponHit(wMul, extra, critB), r: 4, color: sk && sk.elem ? ELEM[sk.elem].c : '#e8e0d0', life: 1.3, kind: 'arrow', ar: true, stun: sk && sk.stun } });
  } else {
    if (!m) return;
    const T = clamp(d.atkInterval * 0.8, 0.2, 0.42); p.swing = p.swingMax = T;
    (p.shotQ || (p.shotQ = [])).push({ t: T * 0.5, map: G.map, fn: () => {
    if (m.dead || dist(p, m) > p.r + m.r + 46) return;
    p.hitN = (p.hitN || 0) + 1;
    const ar = d.ar * (1 + ((sk && sk.arPct) || 0) / 100);
    if (rollHit(ar, m.def, p.lvl, m.lvl)) {
      hurtMob(m, weaponHit(wMul, extra, critB), { stun: sk && sk.stun, chill: sk && sk.chill });
      G.fx.push({ type: 'slash', x: m.x, y: m.y, a: p.face, t: 0.18, life: 0.18, c: sk && sk.elem ? ELEM[sk.elem].c : '#fff' });
      if (sk && sk.splash) { const sw = wMul * 0.5, sx = {}; for (const k in extra) sx[k] = extra[k] * 0.5; for (const o of G.mobs) if (o !== m && !o.dead && Math.hypot(o.x - m.x, o.y - m.y) < sk.splash + o.r) hurtMob(o, weaponHit(sw, sx), { chill: sk.chill }); G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 8, maxR: sk.splash, t: 0.2, life: 0.2, c: sk.elem ? ELEM[sk.elem].c : '#ffe0c0', w: 3 }); }
    } else floatText(m.x, m.y - m.r - 6, '未命中', '#999');
    } });
  }
}
function payMana(sk, l) {
  const p = G.p; const cost = skMana(sk, l);
  if (p.mana < cost) { if (!G.noManaT || G.noManaT <= 0) { addMsg('法力不足！', '#6080ff'); G.noManaT = 1.5; } return false; }
  p.mana -= cost; return true;
}
function castSkill(id, tx, ty, target) {
  const sk = SKILLS[id], l = skLvl(id), p = G.p; if (!l || sk.type === 'passive') return false;
  if ((p.cd[id] || 0) > 0) return false;
  if (sk.type === 'teleport' && (solidPx(tx, ty) || blocked(tx, ty, p.r * 0.8))) return false;
  if (sk.type === 'corpse' && !G.corpses.some(c => Math.hypot(c.x - tx, c.y - ty) < 140)) { if (!G.noManaT || G.noManaT <= 0) { addMsg('附近没有尸体', '#aaa'); G.noManaT = 1.2; } return false; }
  if (!payMana(sk, l)) return false;
  if (sk.cd) p.cd[id] = sk.cd;
  if (target) { tx = target.x; ty = target.y; }
  const a = Math.atan2(ty - p.y, tx - p.x); p.face = a; p.castAnim = p.castMax = clamp(p.d.castInterval * 0.9, 0.25, 0.42);
  if (sk.type !== 'attack' && !(sk.type === 'proj' && sk.weapon)) G.fx.push({ type: 'cast', x: p.x, y: p.y, tx, ty, c: sk.color || (sk.elem ? ELEM[sk.elem].c : '#a0c0ff'), elem: sk.elem, skt: sk.type, t: 0.6, life: 0.6 });
  switch (sk.type) {
    case 'attack': performAttack(sk, l, target, tx, ty); break;
    case 'proj': {
      const cnt = skillCount(sk, l);
      const wMul = sk.weapon ? skWMul(sk, l) : 0;
      for (let i = 0; i < cnt; i++) {
        const spr = sk.pattern === 'spiral' ? (sk.spread || 0.1) : Math.min(sk.spread || 0.1, 0.9 / Math.max(1, cnt - 1));
        const ang = sk.pattern === 'ring' ? (i / cnt) * Math.PI * 2 + a : a + (i - Math.floor(cnt / 2)) * spr; // 始终有一支正对目标
        let dmg;
        if (sk.weapon) { const ex = {}; if (sk.edmg) ex[sk.elem] = skEdmg(sk, l); dmg = weaponHit(wMul, ex); }
        else dmg = { [sk.elem]: spellDmg(sk, l) };
        addProj({ x: p.x, y: p.y, a: ang, speed: sk.speed || 500, side: 'p', dmg, r: sk.r || 5, color: sk.color || ELEM[sk.elem || 'phys'].c, life: sk.life || 1.4, pierce: sk.pierce || 0, explode: sk.explode || 0, chill: sk.chill || 0, kind: sk.weapon ? 'arrow' : sk.pattern === 'spiral' ? 'hammer' : 'orb', ar: false, pattern: sk.pattern });
      }
      break;
    }
    case 'nova': {
      const r = sk.radius;
      G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 10, maxR: r, t: 0.45, life: 0.45, c: sk.color, w: 5 });
      for (const m of G.mobs) {
        if (m.dead || dist(m, p) > r + m.r) continue;
        let dmg;
        if (sk.weapon) dmg = weaponHit(skWMul(sk, l));
        else dmg = { [sk.elem]: spellDmg(sk, l) };
        hurtMob(m, dmg, { chill: sk.chill, stun: sk.stun, noLeech: !sk.weapon });
        if (sk.elem === 'light') G.fx.push({ type: 'skybolt', x: m.x, y: m.y, t: 0.3, life: 0.3, c: '#ffff90' });
      }
      if (sk.elem === 'poison') for (let i = 0; i < 24; i++) G.fx.push({ type: 'puff', x: p.x, y: p.y, vx: Math.cos(i / 24 * 6.28) * r * 1.8, vy: Math.sin(i / 24 * 6.28) * r * 1.8, t: 0.6, life: 0.6, c: '#80ff40' });
      break;
    }
    case 'chain': {
      const jumps = Math.floor(sk.jumps + sk.jl * (l - 1));
      let cur = target && !target.dead ? target : nearestMob(tx, ty, 160) || nearestMob(p.x, p.y, 380);
      let fx = p.x, fy = p.y; const hit = new Set(); let fallM = 1;
      if (!cur) { lightningFx(p.x, p.y, tx, ty); break; }
      for (let i = 0; i <= jumps && cur; i++) {
        lightningFx(fx, fy, cur.x, cur.y); hit.add(cur.id);
        hurtMob(cur, { light: spellDmg(sk, l) * fallM }, { noLeech: true }); fallM *= 1 - (sk.fall || 0);
        fx = cur.x; fy = cur.y; cur = nearestMob(fx, fy, 260, hit);
      }
      break;
    }
    case 'teleport':
      G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 30, maxR: 5, t: 0.3, life: 0.3, c: '#a0c0ff' });
      p.x = tx; p.y = ty; p.path = null; p.act = null;
      G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 5, maxR: 40, t: 0.3, life: 0.3, c: '#a0c0ff' });
      break;
    case 'buff': {
      const st = {};
      if (sk.buff) for (const k in sk.buff) st[k] = Math.round(sk.buff[k][0] + sk.buff[k][1] * (l - 1));
      const extra = {};
      if (sk.shield) extra.pool = Math.round((sk.shield[0] + sk.shield[1] * (l - 1)) * (1 + p.lvl * 0.05));
      addBuff(id, sk.n, sk.dur, st, extra);
      G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 40, maxR: 10, t: 0.4, life: 0.4, c: sk.color || '#fff', w: 4 });
      break;
    }
    case 'summon': {
      const max = skillMaxSummon(sk, l);
      const mine = G.allies.filter(a => a.kind === sk.kind);
      for (let i = 0; i <= mine.length - max; i++) mine[i].dead = true;
      spawnAlly(sk.kind, l, tx, ty, sk);
      break;
    }
    case 'meteor': {
      G.delayed.push({ t: sk.delay, maxT: sk.delay, x: tx, y: ty, r: sk.radius, side: 'p', dmg: { fire: spellDmg(sk, l) }, kind: 'meteor', c: '#ff6020', mark: true, burn: { dmg: (sk.burn[0] + sk.burn[1] * (l - 1)) * spellMul(), dur: 3 } });
      break;
    }
    case 'dash': {
      const D = Math.min(420, Math.hypot(tx - p.x, ty - p.y));
      p.dash = { vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, t: Math.max(0.12, D / 760), wMul: skWMul(sk, l), stun: sk.stun, target };
      break;
    }
    case 'leap': {
      let D = Math.min(330, Math.hypot(tx - p.x, ty - p.y));
      let lx = p.x + Math.cos(a) * D, ly = p.y + Math.sin(a) * D;
      while (D > 0 && blocked(lx, ly, p.r * 0.8)) { D -= 16; lx = p.x + Math.cos(a) * D; ly = p.y + Math.sin(a) * D; }
      p.leap = { sx: p.x, sy: p.y, tx: lx, ty: ly, t: 0, dur: 0.42, wMul: skWMul(sk, l), r: sk.radius, stun: sk.stun };
      break;
    }
    case 'whirl': {
      const D = Math.min(380, Math.hypot(tx - p.x, ty - p.y));
      p.whirl = { vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, t: Math.max(0.35, D / 300), hitT: 0, wMul: skWMul(sk, l), r: sk.radius };
      break;
    }
    case 'curse': {
      const r = sk.radius; const amp = sk.amp[0] + sk.amp[1] * (l - 1); const dur = sk.dur[0] + sk.dur[1] * (l - 1);
      G.fx.push({ type: 'ring', x: tx, y: ty, r: r, maxR: r * 0.3, t: 0.5, life: 0.5, c: sk.color, w: 4 });
      for (const m of G.mobs) if (!m.dead && Math.hypot(m.x - tx, m.y - ty) < r) { m.ampT = dur; m.ampV = amp; wake(m); }
      break;
    }
    case 'corpse': {
      let best = null, bd = 140;
      for (const c of G.corpses) { const d = Math.hypot(c.x - tx, c.y - ty); if (d < bd) { bd = d; best = c; } }
      if (!best) break;
      G.corpses = G.corpses.filter(c => c !== best);
      const pct = (sk.pct[0] + sk.pct[1] * (l - 1)) / 100; const r = sk.radius[0] + sk.radius[1] * (l - 1);
      const dmg = best.maxhp * pct * rnd(0.8, 1.2);
      G.fx.push({ type: 'boom', x: best.x, y: best.y, r, t: 0.45, life: 0.45, c: '#ff6030' });
      for (let i = 0; i < 10; i++) G.fx.push({ type: 'puff', x: best.x, y: best.y, vx: rnd(-200, 200), vy: rnd(-200, 200), t: 0.5, life: 0.5, c: '#a02020' });
      for (const m of G.mobs) if (!m.dead && Math.hypot(m.x - best.x, m.y - best.y) < r + m.r) hurtMob(m, { fire: dmg / 2, phys: dmg / 2 }, { noLeech: true });
      break;
    }
    case 'ground': case 'rain': {
      const g = { x: tx, y: ty, r: sk.radius, t: sk.dur, max: sk.dur, tick: sk.tick, tt: 0, side: 'p', c: sk.color, follow: sk.follow, chill: sk.chill, kind: sk.type, elem: sk.elem };
      if (sk.type === 'rain') { const wm = skWMul(sk, l); g.dmgFn = () => weaponHit(wm); }
      else g.dmgFn = () => ({ [sk.elem]: spellDmg(sk, l) });
      if (sk.follow) G.grounds = G.grounds.filter(o => !o.follow);
      G.grounds.push(g);
      break;
    }
    case 'trap': {
      const mine = G.traps; if (mine.length >= sk.maxTraps) mine.shift();
      G.traps.push({ x: tx, y: ty, shots: Math.floor(sk.shots + sk.sl * (l - 1)), t: 0.3, interval: sk.interval, dmgFn: () => ({ light: spellDmg(sk, l) }) });
      break;
    }
  }
  return true;
}
function spawnAlly(kind, l, tx, ty, sk, here) {
  const A = ALLIES[kind], p = G.p;
  let x = tx, y = ty;
  if ((!here && Math.hypot(tx - p.x, ty - p.y) > 200) || blocked(x, y, A.r * 0.8)) { const a = rnd(0, 6.28); x = p.x + Math.cos(a) * 40; y = p.y + Math.sin(a) * 40; if (blocked(x, y, A.r * 0.8)) { x = p.x; y = p.y; } }
  const sm = synMul(sk);
  const hp = Math.round((A.hp[0] + A.hp[1] * l) * (1 + p.lvl * 0.06) * (1 + (p.d.minionHp || 0) / 100) * Math.sqrt(sm));
  const a = { kind, n: A.n, x, y, r: A.r, c: A.c, shape: A.shape, hp, maxhp: hp, spd: A.spd * (1 + (p.d.minionSpd || 0) / 100), ranged: A.ranged, splash: A.splash, taunt: A.taunt || (sk && sk.taunt), elemPick: kind === 'skelmage' ? pick(['fire', 'cold', 'light']) : null, dmgB: (A.dmg[0] + A.dmg[1] * l) * (1 + p.lvl * 0.05) * sm, wm: (1.2 + 0.08 * l) * sm * ((sk && sk.wmB) || 1), atkCd: A.atk, atkT: 0, face: 0, swing: 0, walk: 0, mirror: A.mirror, res: { fire: 20, cold: 20, light: 20, poison: 20 }, flash: 0 };
  G.allies.push(a);
  G.fx.push({ type: 'summon', x, y, kind, t: 0.6, life: 0.6 });
  G.fx.push({ type: 'ring', x, y, r: 5, maxR: 35, t: 0.4, life: 0.4, c: '#c0a0ff' });
}
function allyRetarget(a) {
  let best = null, bd = 1e9;
  for (const o of G.mobs) { if (o.dead || o.hidden) continue; const d = dist(a, o); const ok = a.ranged ? d < a.ranged && los(a, o) : d <= a.r + o.r + 40; if (ok && d < bd) { bd = d; best = o; } }
  if (best) a.tg = best; return best;
}
// 盟友相对玩家的“屏幕距离”：<1 表示在画面内（摄像机以玩家为中心，按当前缩放和屏幕尺寸）
function scrK(x, y) {
  const p = G.p, z = R.z || 1, dx = x - p.x, dy = y - p.y;
  // 摄像机让玩家偏下 50px，底部还有约 95px 的状态栏：上方可见范围大，下方小
  const H = VH || 720, hw = Math.max(320, (VW || 1280) / 2 - 30) / z, sy = (dx + dy) * 0.5, hh = (sy < 0 ? H / 2 + 30 : Math.max(110, H / 2 - 150)) / z;
  return Math.max(Math.abs(dx - dy) / hw, Math.abs(sy) / hh);
}
// 跟随 / 追击时的寻路移动（直线走得通就直走，否则 A*，再不行沿流场）
function allyGo(a, tx, ty, sp, key) {
  const d = Math.hypot(tx - a.x, ty - a.y); if (d < 1) return;
  const dx = (tx - a.x) / d, dy = (ty - a.y) / d;
  if (clearLine(a.x, a.y, tx, ty, a.r * 0.8)) { a.path = null; a.face = Math.atan2(dy, dx); moveEnt(a, dx * sp, dy * sp); return; }
  a.pathT = (a.pathT || 0) - G.dtA;
  a.pathCD = (a.pathCD || 0) - G.dtA;
  if ((!a.path || !a.path.length || a.pathT <= 0 || a.pathTg !== key) && a.pathCD <= 0) { a.path = findPath(a.x, a.y, tx, ty); a.pathT = 0.5 + Math.random() * 0.3; a.pathTg = key; a.pathCD = 0.15; }
  const wp = a.path && a.path[0];
  if (wp) { const wd = Math.hypot(wp.x - a.x, wp.y - a.y); if (wd < 8) a.path.shift(); else { a.face = Math.atan2(wp.y - a.y, wp.x - a.x); if (!moveEnt(a, (wp.x - a.x) / wd * sp, (wp.y - a.y) / wd * sp)) a.path = null; } }
  else if (!moveEnt(a, dx * sp, dy * sp)) { const f = flowDir(a); if (f) moveEnt(a, f[0] * sp, f[1] * sp); }
}
function allyBlink(a) {
  const p = G.p; a.blinkT = 0.8; a.offT = 0; a.stuckT = 0; G.fx.push({ type: 'puff', x: a.x, y: a.y, vx: 0, vy: 0, t: 0.35, life: 0.35, c: '#b090ff' });
  for (let k = 0; k < 12; k++) { const an = Math.random() * 6.283, rr = 30 + Math.random() * 40, nx = p.x + Math.cos(an) * rr, ny = p.y + Math.sin(an) * rr; if (!blocked(nx, ny, a.r * 0.8) && los(p, { x: nx, y: ny })) { a.x = nx; a.y = ny; break; } }
  a.tg = null; a.path = null; G.fx.push({ type: 'ring', x: a.x, y: a.y, r: 4, maxR: 26, t: 0.3, life: 0.3, c: '#c0a0ff', w: 3 });
}
function updateAlly(a, dt) {
  const p = G.p; G.dtA = dt;
  a.atkT -= dt; if (a.swing > 0) a.swing -= dt; if (a.castAnim > 0) a.castAnim -= dt; if (a.flash > 0) a.flash -= dt;
  if (a.hitQ && (a.hitQ.t -= dt) <= 0) { const q = a.hitQ; a.hitQ = null; q.fn(); } // 出手瞬间才结算
  a.retarget = (a.retarget || 0) - dt;
  a.hp = Math.min(a.maxhp, a.hp + a.maxhp * 0.015 * dt);
  // 索敌：只打画面内（且离玩家不远）的敌人；目标跑出画面、或盟友自己追出画面就放弃，回到玩家身边
  const ka = scrK(a.x, a.y), tgK = a.tg && !a.tg.dead ? scrK(a.tg.x, a.tg.y) : 9;
  if (a.tg && (a.tg.dead || tgK > 1.05 || dist(a.tg, p) > 560 || (ka > 1.1 && tgK > 0.8))) a.tg = null;
  if (!a.tg && a.backT > 0) a.backT -= dt; // 刚放弃目标：先往回走一会儿再重新索敌
  else if (!a.tg || (a.retarget <= 0 && dist(a, a.tg) > 160)) {
    a.retarget = 1.2;
    let best = null, bd = 1e9;
    for (const m of G.mobs) { if (m.dead || (m.hidden && dist(m, a) > 150 && dist(m, p) > 150) || m.state === 'idle' && dist(m, p) > 420) continue; const dp = dist(m, p); if (dp > 480 || scrK(m.x, m.y) > 0.9) continue; const d = dist(m, a) + dp * 0.3; if (d < bd) { bd = d; best = m; } }
    if (best && best.state === 'idle') wake(best);
    a.tg = best || a.tg;
  }
  if (a.tg && ka > 1.1 && tgK > 0.8) { a.tg = null; a.backT = 0.8; }
  const dp = dist(a, p);
  // 闪回：太远；或离开画面超过 2.5 秒；或远离玩家时卡住超过 1.5 秒
  a.offT = ka > 1.15 ? (a.offT || 0) + dt : 0;
  const mv = Math.hypot(a.x - (a.lx ?? a.x), a.y - (a.ly ?? a.y)); a.lx = a.x; a.ly = a.y;
  a.stuckT = mv < 0.25 && dp > 160 && !a.hitQ && !(a.swing > 0) ? (a.stuckT || 0) + dt : 0;
  a.blinkT = (a.blinkT || 0) - dt;
  if (dp > 820 || (a.blinkT <= 0 && (a.offT > 2.5 || a.stuckT > 1.5))) allyBlink(a);
  const sp = a.spd * dt;
  if (a.merc) mercSkillTick(a, dt);
  if (a.whirlT > 0) return;
  if (a.tg) {
    let m = a.tg; const d = dist(a, m);
    const inRange = a.ranged ? d < a.ranged && los(a, m) : d <= a.r + m.r + 14;
    if (!inRange) {
      const sp = a.spd * dt * (d > 140 ? 1.7 : 1);
      allyGo(a, m.x, m.y, sp, m);
      a.walk += sp;
    } else if (a.atkT <= 0 && !a.hitQ) {
      a.atkT = a.atkCd / (a.frenzyT > 0 ? 1.6 : 1); a.face = Math.atan2(m.y - a.y, m.x - a.x);
      const T = Math.min(0.34, Math.max(0.2, a.atkT * 0.6)); a.swing = a.swingMax = T;
      const mm = a.merc ? 1 : 1 + (p.d.minionDmg || 0) / 100;
      const dmg = a.mirror ? weaponHit((a.wm || 0.7) * mm) : { phys: a.dmgB * mm * rnd(0.8, 1.2) };
      a.hitQ = { t: T * 0.5, fn: () => { if (m.dead) { m = allyRetarget(a); if (!m) return; } // 目标已被别人打死：改打附近的敌人
      if (a.ranged) {
        const e = a.elemPick || a.pElem || 'magic', ang = Math.atan2(m.y - a.y, m.x - a.x); a.face = ang; const arrow = a.pKind === 'arrow';
        addProj({ noLeech: 1, x: a.x, y: a.y, a: ang, speed: arrow ? 560 : 460, side: 'p', dmg: { [e]: dmg.phys }, r: arrow ? 4 : 6, color: arrow ? '#e8dcc0' : ELEM[e].c, life: 1.2, kind: arrow ? 'arrow' : 'orb', chill: e === 'cold' ? 1.5 : 0, explode: e === 'fire' ? 45 : 0, pierce: e === 'light' ? 2 : 0 });
        G.fx.push({ type: 'mcast', x: a.x, y: a.y, a: ang, c: ELEM[e].c, caster: true, r: a.r, t: 0.25, life: 0.25 });
      } else {
        if (dist(a, m) > a.r + m.r + 40) return;
        const dealt = hurtMob(m, dmg, { noLeech: true }); const lsx = (a.ls || 0) + (a.frenzyT > 0 ? 10 : 0); if (lsx && dealt > 0) a.hp = Math.min(a.maxhp, a.hp + dealt * lsx / 100);
        if (a.splash) { for (const o of G.mobs) if (o !== m && !o.dead && Math.hypot(o.x - m.x, o.y - m.y) < a.splash + o.r) hurtMob(o, { phys: dmg.phys * 0.6 }, { noLeech: true }); G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 8, maxR: a.splash, t: 0.25, life: 0.25, c: '#d0b090', w: 4 }); }
      } } };
    }
  } else {
    const d = dist(a, p);
    if (d > 80) {
      // 越远走得越快：至少和玩家一样快，离得远时明显更快，保证追得上
      const ps = p.d.speed * (p.slowT > 0 ? 0.6 : 1), k = ka > 0.85 || d > 260 ? 1.5 : d > 150 ? 1.2 : 1;
      const fs = Math.max(a.spd, ps * k, d > 150 ? a.spd * 1.3 : 0) * dt;
      allyGo(a, p.x, p.y, fs, 'p'); a.walk += fs;
    }
  }
}

// ================= 拾取与交互 =================
function invFree() { return G.p.inv.indexOf(null); }
function pickup(gi) {
  const p = G.p;
  if (gi.gold) { p.gold += gi.gold; floatText(p.x, p.y - 30, `+${gi.gold} 金币`, '#ffd700'); gi.dead = true; return; }
  if (gi.pot) {
    if (p.pots[gi.pot] >= 20) { addMsg('药水已满', '#aaa'); return; }
    p.pots[gi.pot]++; gi.dead = true; floatText(p.x, p.y - 30, { hp: '治疗药水', mp: '法力药水', rj: '恢复药水' }[gi.pot], '#f88');
    return;
  }
  const i = invFree();
  if (i < 0) { addMsg('物品栏已满！', '#f66'); return; }
  p.inv[i] = gi.it; gi.dead = true;
  addMsg(`拾取：${gi.it.name}`, RAR[gi.it.rarity].c);
  refreshUI();
}
function drinkPot(k) {
  const p = G.p; if (p.dead || !p.pots[k]) return;
  p.pots[k]--;
  if (k === 'hp') p.hpPot = { amt: p.d.maxLife * 0.45, t: 2.5 };
  else if (k === 'mp') p.mpPot = { amt: p.d.maxMana * 0.5, t: 2.5 };
  else { p.hp = Math.min(p.d.maxLife, p.hp + p.d.maxLife * 0.4); p.mana = Math.min(p.d.maxMana, p.mana + p.d.maxMana * 0.4); p.poison = null; }
  G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 25, maxR: 8, t: 0.3, life: 0.3, c: k === 'mp' ? '#4060ff' : '#ff4040' });
}
function townPortal() {
  const p = G.p; if (G.zone.zi < 0 || p.dead) return;
  if (p.leap || p.dash) { addMsg('位移中无法开启传送门', '#f66'); return; }
  G.portal = { act: G.zone.act, zi: G.zone.zi, x: p.x, y: p.y };
  addMsg('城镇传送门已开启', '#80b0ff');
  loadZone(G.zone.act, -1, 'start');
}
function interact(o) {
  const p = G.p; const pr = prog();
  switch (o.type) {
    case 'chest': {
      if (o.used) return; o.used = true;
      const lvl = zoneLvl(G.zone.act, G.zone.zi);
      const n = o.big ? irnd(2, 4) : irnd(0, 2);
      for (let i = 0; i < n; i++) { const cr = Math.random(); dropAt(o, cr < 0.025 ? createRune(lvl) : cr < 0.08 ? createGem(lvl) : lootItem(lvl, rollRarity(p.d.mf, o.big ? 2 : 1))); }
      dropAt(o, { gold: Math.round(rnd(2, 5) * (lvl * 2 + 5) * (o.big ? 3 : 1) * (1 + p.d.gf / 100)) });
      if (Math.random() < 0.4) dropAt(o, { pot: pick(['hp', 'mp']) });
      break;
    }
    case 'shrine': {
      if (o.used) return; o.used = true;
      if (o.s.heal) { p.hp = p.d.maxLife; p.mana = p.d.maxMana; p.poison = null; }
      else addBuff('shrine', o.s.n, o.s.dur, { ...o.s.stats });
      addMsg(`你触碰了${o.s.n}`, '#80c0ff'); banner(o.s.n);
      G.fx.push({ type: 'ring', x: o.x, y: o.y, r: 10, maxR: 70, t: 0.6, life: 0.6, c: '#80c0ff' });
      break;
    }
    case 'quest': {
      if (o.used) return; o.used = true;
      const Q = QUESTS.find(q => q.id === o.q);
      if ((pr.q[Q.id] || 0) < 2) { pr.q[Q.id] = 2; addMsg(`任务完成：${Q.n}！回到城镇领取奖励。`, '#ffd700'); banner('任务完成', Q.n); }
      G.fx.push({ type: 'ring', x: o.x, y: o.y, r: 10, maxR: 120, t: 0.8, life: 0.8, c: '#ffd700', w: 5 });
      saveGame();
      break;
    }
    case 'exit': loadZone(G.zone.act, G.zone.zi + 1, 'start'); break;
    case 'abyssnext': if (inAbyss()) abyssEnter(G.abyss.depth + 1); break;
    case 'back': if (G.zone.zi === 0 || G.zone.zi === ABYSS_ZI) loadZone(G.zone.act, -1, 'exit'); else loadZone(G.zone.act, G.zone.zi - 1, 'exit'); break;
    case 'tp':
      if (G.zone.zi < 0) { const P = G.portal; loadZone(P.act, P.zi, 'tp'); G.portal = null; }
      else { G.portal = null; loadZone(G.zone.act, -1, 'start'); }
      break;
    case 'bossportal':
      if (G.zone.act < 4) loadZone(G.zone.act + 1, -1, 'start'); else loadZone(4, -1, 'start');
      break;
    case 'wp': openLeft('wp'); break;
    case 'stash': openLeft('stash'); break;
    case 'npc':
      if (o.role === 'shop' || o.role === 'quest') { p.hp = p.d.maxLife; p.mana = p.d.maxMana; p.poison = null; }
      openLeft('npc', o);
      break;
  }
}

// ================= 技能树辅助 =================
function skillLearnable(id) {
  const p = G.p, sk = SKILLS[id]; if (!sk || sk.cls !== p.cls) return false;
  if (p.lvl < sk.req || (p.skills[id] || 0) >= 20) return false;
  return (sk.pre || []).every(q => (p.skills[q] || 0) > 0);
}
function respecCost() { const p = G.p; return (p.respecs || 0) === 0 ? 0 : Math.round(300 + p.lvl * p.lvl * 8); }
function respec() {
  const p = G.p, C = CLASSES[p.cls]; const cost = respecCost();
  if (p.gold < cost) return false;
  p.gold -= cost; p.respecs = (p.respecs || 0) + 1;
  let pts = 0; for (const id in p.skills) pts += p.skills[id] || 0;
  let st = 0; for (const k of ['str', 'dex', 'vit', 'ene']) { st += Math.max(0, p.stats[k] - C.stats[k]); p.stats[k] = C.stats[k]; }
  p.skills = {}; p.skills[C.skills[0]] = 1; p.skillPts += Math.max(0, pts - 1); p.statPts += st;
  p.rskill = C.skills[0]; p.bar = [C.skills[0], null, null, null, null, null]; p.buffs = []; G.allies = []; G.traps = [];
  recalc(); p.hp = p.d.maxLife; p.mana = p.d.maxMana;
  return true;
}
function barAdd(id) { const p = G.p; if (!p.bar) p.bar = [null, null, null, null, null, null]; if (p.bar.includes(id) || SKILLS[id].type === 'passive') return; const i = p.bar.indexOf(null); if (i >= 0) p.bar[i] = id; }

// 唤骨者：击杀时尸体自行复苏为骷髅
function tryRaise(m) {
  const p = G.p; if (!p || p.dead || p.cls !== 'bonecaller' || m.elite === 3) return false;
  const sk = SKILLS.n_skel, l = skLvl('n_skel'); if (!l) return false;
  if (Math.hypot(m.x - p.x, m.y - p.y) > 600) return false;
  const mine = G.allies.filter(a => a.kind === 'skeleton' && !a.dead).length;
  if (mine >= skillMaxSummon(sk, l)) return false;
  if (Math.random() * 100 > sk.raise[0] + sk.raise[1] * (l - 1)) return false;
  spawnAlly('skeleton', l, m.x, m.y, sk, true);
  G.fx.push({ type: 'ring', x: m.x, y: m.y, r: 30, maxR: 4, t: 0.4, life: 0.4, c: '#80ff90', w: 4 });
  return true;
}

// ================= 掉落平衡 =================
// 经验：角色比怪物高 3 级以上时经验递减
function xpScale(mlvl) { const df = G.p.lvl - mlvl; return 0.6 * (df <= 0 ? 1 : Math.max(0.03, 1 / (1 + 0.4 * Math.pow(df, 1.3)))); }
// 智能掉落：一部分装备按当前职业的常用类型生成
function lootItem(ilvl, rar, bias) {
  const p = G.p; if (bias == null) bias = 0.3;
  if (!p || Math.random() >= bias) return createItem(ilvl, rar);
  const fams = CLASS_FAMS[p.cls].concat(['helm', 'armor', 'gloves', 'boots', 'belt', 'ring', 'amulet']);
  let pool = fams;
  if (rar === 'unique') pool = fams.filter(f => UNIQUES.some(u => u.f === f && u.q <= ilvl));
  else if (rar === 'set') pool = fams.filter(f => Object.values(SETS).some(S => S.pieces.some(pc => pc.f === f && pc.q <= ilvl)));
  if (!pool.length) return createItem(ilvl, rar);
  // 一半几率给职业武器
  const wf = pool.filter(f => CLASS_FAMS[p.cls].includes(f));
  return createItem(ilvl, rar, wf.length && Math.random() < 0.5 ? pick(wf) : pick(pool));
}
function lootNote(thing) {
  if (!thing || !thing.uid || typeof addMsg !== 'function') return;
  if (thing.rune && RUNE_ORDER.indexOf(thing.gem) >= 8) addMsg('高阶符文掉落：' + thing.name, RUNES[thing.gem].c);
  if (thing.rarity === 'unique' || thing.rarity === 'set') addMsg((thing.rarity === 'unique' ? '暗金物品掉落：' : '套装物品掉落：') + thing.name, RAR[thing.rarity].c);
}

// ================= 佣兵 =================
function mercItemStats(mc) {
  const s = {}; let def = 0; const add = (k, v) => { s[k] = (s[k] || 0) + v; };
  for (const sl of MERC_SLOTS) { const it = mc.eq[sl]; if (!it) continue; for (const k in it.stats) if (!FOLD[k]) add(k, it.stats[k]); for (const g of it.gems) { const e = gemEffect(g, it); for (const k in e) if (!FOLD[k] || it.bdef == null && k !== 'edPct') add(k, e[k]); } if (it.def) def += it.def; }
  return { s, def };
}
function mercStats(p) {
  const mc = p.merc, T = MERCS[mc.type], L = p.lvl, { s, def } = mercItemStats(mc);
  const w = mc.eq.weapon, wAvg = w && w.dmg ? (w.dmg[0] + w.dmg[1]) / 2 : 0;
  const elemAdd = ((s.fireDmg || 0) + (s.coldDmg || 0) + (s.lightDmg || 0)) * 0.75 + (s.poisonDmg || 0) * 0.5;
  const maxhp = Math.round((130 + L * 38) * T.hpM * (1 + L * 0.015) * (1 + (s.lifePct || 0) / 100) + (s.life || 0) + (s.vit || 0) * 3);
  const dmgB = ((6 + L * 3.5) * T.dmgM + wAvg) * (1 + (s.dmgPct || 0) / 100 + (s.str || 0) / 250 + (s.dex || 0) / 400) + elemAdd;
  const ias = Math.min(60, s.ias || 0), atkCd = T.atk / (1 + ias / 100);
  const r0 = 15 + L * 0.4 + (s.resAll || 0);
  const res = { fire: Math.min(75, r0 + (s.resFire || 0)), cold: Math.min(75, r0 + (s.resCold || 0)), light: Math.min(75, r0 + (s.resLight || 0)), poison: Math.min(75, r0 + (s.resPoison || 0)) };
  const defT = def + L * 10 * (T.ranged ? 0.6 : 1);
  const dr = Math.min(0.6, defT / (defT + 150 + L * 25));
  return { maxhp, dmgB, atkCd, res, dr, def: Math.round(defT), ls: s.ls || 0 };
}
function mercAura(p) {
  const T = MERCS[p.merc.type], L = p.lvl, k = 1 + 0.1 * (mercItemStats(p.merc).s.allSkills || 0), o = {};
  for (const st in T.aura.s) { const [b, g] = T.aura.s[st]; o[st] = Math.round((b + g * L) * k); }
  return o;
}
function mercEnt() { return G.allies.find(a => a.merc && !a.dead); }
function mercSyncKey(p) { return p.lvl + '|' + MERC_SLOTS.map(s => p.merc.eq[s] ? p.merc.eq[s].uid : 0).join(','); }
// 让场上的佣兵实体与存档状态一致（不存在则生成，属性随等级/装备刷新）
function syncMerc() {
  const p = G.p; if (!p || !p.merc) return;
  let a = mercEnt();
  if (p.merc.dead) { if (a) a.dead = true; return; }
  const st = mercStats(p), T = MERCS[p.merc.type];
  if (!a) {
    let x = p.x + rnd(-30, 30), y = p.y + rnd(-30, 30); if (blocked(x, y, 10)) { x = p.x; y = p.y; }
    a = { kind: 'merc', merc: true, mercType: p.merc.type, n: p.merc.name, x, y, r: 12, c: '#c0a070', shape: 'humanoid', spd: 115, ranged: T.ranged, splash: T.splash, atkT: 0, face: 0, swing: 0, walk: 0, flash: 0, hp: st.maxhp, maxhp: st.maxhp };
    if (p.merc.type === 'archer') { a.pElem = 'phys'; a.pKind = 'arrow'; } else if (p.merc.type === 'mage') a.pElem = p.merc.elem || 'fire';
    G.allies.unshift(a);
  }
  const f = a.hp / a.maxhp; a.maxhp = st.maxhp; a.hp = Math.min(st.maxhp, Math.max(1, f * st.maxhp));
  Object.assign(a, { dmgB: st.dmgB, atkCd: st.atkCd, res: st.res, dr: st.dr, ls: st.ls, lvl: p.lvl, n: p.merc.name, _sync: mercSyncKey(p) });
}
function mercTick() {
  const p = G.p; if (!p || !p.merc || p.merc.dead || !G.map) return;
  const a = mercEnt(); if (!a || a._sync !== mercSyncKey(p)) syncMerc();
}
function mercDied(a) {
  const p = G.p; if (!p.merc || p.merc.dead) return;
  p.merc.dead = true; addMsg('你的佣兵 ' + p.merc.name + ' 阵亡了！可在城镇的佣兵首领处复活。', '#ff6040'); recalc(); saveGame();
}
function mercHireCost(p) { return 300 + p.lvl * p.lvl * 2; }
function mercReviveCost(p) { return 100 + p.lvl * p.lvl; }
function hireMerc(type) {
  const p = G.p, cost = mercHireCost(p);
  if (p.gold < cost) { addMsg('需要 ' + cost + ' 金币', '#f66'); return false; }
  if (p.merc) {
    const old = MERC_SLOTS.map(sl => p.merc.eq[sl]).filter(Boolean);
    const fi = p.inv.filter(x => !x).length, fs = p.stash.filter(x => !x).length;
    if (old.length > fi + fs) { addMsg('背包和仓库空间不足，放不下现任佣兵的装备，请先整理', '#f66'); return false; }
    let toStash = 0;
    for (const it of old) { const f = invFree(); if (f >= 0) p.inv[f] = it; else { p.stash[p.stash.findIndex(x => !x)] = it; toStash++; } }
    if (old.length) addMsg(`原佣兵的装备已放入背包${toStash ? '（' + toStash + ' 件放入仓库）' : ''}`, '#ffd060');
    G.allies = G.allies.filter(x => !x.merc);
  }
  p.gold -= cost;
  p.merc = { type, name: pick(MERC_NAMES), eq: {}, dead: false, elem: type === 'mage' ? pick(['fire', 'cold', 'light']) : null };
  syncMerc(); recalc(); saveGame();
  addMsg('雇佣了 ' + MERCS[type].n + ' ' + p.merc.name + '（花费 ' + cost + ' 金币）', '#ffd060');
  return true;
}
function reviveMerc() {
  const p = G.p; if (!p.merc || !p.merc.dead) return false; const cost = mercReviveCost(p);
  if (p.gold < cost) { addMsg('需要 ' + cost + ' 金币', '#f66'); return false; }
  p.gold -= cost; p.merc.dead = false; G.allies = G.allies.filter(x => !x.merc); syncMerc(); recalc(); saveGame();
  addMsg(p.merc.name + ' 重新加入了队伍（花费 ' + cost + ' 金币）', '#ffd060'); return true;
}
function mercCanEquip(it) {
  const p = G.p; if (!p.merc) return '你还没有雇佣佣兵';
  if (!it || it.kind !== 'eq') return '无效物品';
  const sl = it.slot; if (!MERC_SLOTS.includes(sl)) return '佣兵只能装备武器、头盔与铠甲';
  const T = MERCS[p.merc.type];
  if (sl === 'weapon' && !T.fams.includes(it.fam)) return T.n + ' 只能使用：' + T.fams.map(f => FAMILIES[f].n).join('、');
  if ((it.req.lvl || 1) > p.lvl) return '佣兵等级不足（需要 ' + it.req.lvl + ' 级）';
  return null;
}
function mercEquip(i) {
  const p = G.p, it = p.inv[i]; const err = mercCanEquip(it); if (err) { addMsg(err, '#f66'); return false; }
  const old = p.merc.eq[it.slot] || null; p.merc.eq[it.slot] = it; p.inv[i] = old;
  syncMerc(); recalc(); return true;
}
function mercUnequip(sl) {
  const p = G.p; if (!p.merc || !p.merc.eq[sl]) return false; const f = invFree(); if (f < 0) { addMsg('物品栏已满', '#f66'); return false; }
  p.inv[f] = p.merc.eq[sl]; p.merc.eq[sl] = null; syncMerc(); recalc(); return true;
}

// ================= 佣兵技能 =================
function mercSkills(type, lvl) { return (MERC_SKILLS[type] || []).filter(s => s.lvl <= lvl); }
function mercHit(a, mul, extra) { const p = G.p; return { phys: a.dmgB * mul * (1 + p.lvl * 0.01) * rnd(0.85, 1.15), ...(extra || {}) }; }
function mercElemHit(a, mul) { const e = a.pElem && a.pElem !== 'phys' ? a.pElem : 'magic'; return { [e]: a.dmgB * mul * (1 + G.p.lvl * 0.01) * rnd(0.85, 1.15) }; }
function mercAoe(a, x, y, r, dmgFn, opt) { let n = 0; for (const m of G.mobs) if (!m.dead && Math.hypot(m.x - x, m.y - y) < r + m.r) { hurtMob(m, dmgFn(), Object.assign({ noLeech: true }, opt || {})); if (opt && opt.stun && m.ai !== 'boss') m.stunT = Math.max(m.stunT || 0, opt.stun); n++; } return n; }
function mercSkillTick(a, dt) {
  const p = G.p; a.mcd = a.mcd || {};
  for (const k in a.mcd) a.mcd[k] -= dt;
  if (a.guardT > 0) { a.guardT -= dt; if (a.guardT <= 0) a.taunt = 0; }
  if (a.frenzyT > 0) a.frenzyT -= dt;
  if (a.whirlT > 0) {
    a.whirlT -= dt; a.whirlTick = (a.whirlTick || 0) - dt; a.face += dt * 18; a.swing = 0.2; a.swingMax = 0; a.walk += a.spd * dt;
    if (a.tg && !a.tg.dead && dist(a, a.tg) > a.r + a.tg.r + 10) { const d = dist(a, a.tg); moveEnt(a, (a.tg.x - a.x) / d * a.spd * dt * 0.8, (a.tg.y - a.y) / d * a.spd * dt * 0.8); }
    if (a.whirlTick <= 0) { a.whirlTick = 0.25; mercAoe(a, a.x, a.y, 60, () => mercHit(a, a.whirlSk.dmg)); }
    return;
  }
  if (a.castLock > 0) { a.castLock -= dt; return; }
  const m = a.tg && !a.tg.dead ? a.tg : null, d = m ? dist(a, m) : 1e9;
  const near = (r) => G.mobs.filter(o => !o.dead && !o.hidden && dist(o, a) < r).length;
  if (a.hitQ) return; // 普通攻击还没出手时不放技能
  const wind = (fn) => { a.swing = a.swingMax = 0.34; a.hitQ = { t: 0.17, fn }; }; // 技能同样在出手瞬间结算
  const cast = (fn) => { a.castAnim = a.castMax = 0.5; a.hitQ = { t: 0.15, fn }; }; // 法术：抬手推出的瞬间生效
  for (const S of mercSkills(a.mercType, p.lvl)) {
    if ((a.mcd[S.id] || 0) > 0) continue;
    let used = false;
    switch (S.id) {
      case 'multi': if (m && d < 320 && los(a, m)) {
        a.face = Math.atan2(m.y - a.y, m.x - a.x); wind(() => { if (m.dead) return; const ang = Math.atan2(m.y - a.y, m.x - a.x); a.face = ang;
        for (let i = -2; i <= 2; i++) addProj({ noLeech: 1, x: a.x, y: a.y, a: ang + i * 0.16, speed: 560, side: 'p', dmg: mercHit(a, S.dmg), r: 4, color: '#e8dcc0', life: 1.1, kind: 'arrow' }); });
        used = true; } break;
      case 'freeze': if (m && d < 340 && los(a, m)) {
        a.face = Math.atan2(m.y - a.y, m.x - a.x); wind(() => { if (m.dead) return; const ang = Math.atan2(m.y - a.y, m.x - a.x); a.face = ang;
        addProj({ noLeech: 1, x: a.x, y: a.y, a: ang, speed: 600, side: 'p', dmg: { cold: mercHit(a, S.dmg).phys }, r: 6, color: '#a0e8ff', life: 1.2, kind: 'arrow', pierce: 3, chill: 3, stun: 1.5 }); });
        used = true; } break;
      case 'thrust': if (m && d < 130) {
        a.face = Math.atan2(m.y - a.y, m.x - a.x);
        wind(() => { const ang = Math.atan2(m.y - a.y, m.x - a.x), L = 130; a.face = ang;
        for (const o of G.mobs) { if (o.dead) continue; const dx = o.x - a.x, dy = o.y - a.y, t = dx * Math.cos(ang) + dy * Math.sin(ang), off = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang)); if (t > 0 && t < L + o.r && off < 22 + o.r) hurtMob(o, mercHit(a, S.dmg), { noLeech: true }); }
        moveEnt(a, Math.cos(ang) * 30, Math.sin(ang) * 30);
        G.fx.push({ type: 'mcharge', x: a.x, y: a.y, a: ang, c: '#e8d8a0', t: 0.3, life: 0.3 }); });
        used = true; } break;
      case 'taunt': if (near(200) >= 2 || (m && a.hp < a.maxhp * 0.6)) {
        a.guardT = S.dur; a.taunt = 420;
        for (const o of G.mobs) if (!o.dead && dist(o, a) < 420 && o.ai !== 'boss') { if (o.state === 'idle') o.state = 'chase'; }
        G.fx.push({ type: 'ring', x: a.x, y: a.y, r: 10, maxR: 200, t: 0.5, life: 0.5, c: '#ffd060', w: 5 });
        floatText(a.x, a.y - 30, S.n, '#ffd060'); used = true; } break;
      case 'nova': if (near(140) >= 1) {
        cast(() => { const c = ELEM[a.pElem && a.pElem !== 'phys' ? a.pElem : 'magic'].c;
        G.fx.push({ type: 'ring', x: a.x, y: a.y, r: 10, maxR: 140, t: 0.4, life: 0.4, c, w: 8 });
        mercAoe(a, a.x, a.y, 140, () => mercElemHit(a, S.dmg), { chill: a.pElem === 'cold' ? 2 : 0 }); }); a.castLock = 0.3; used = true; } break;
      case 'meteor': if (m && d < 360 && los(a, m)) {
        a.face = Math.atan2(m.y - a.y, m.x - a.x); let tx = m.x, ty = m.y;
        cast(() => { if (!m.dead) { tx = m.x; ty = m.y; a.face = Math.atan2(ty - a.y, tx - a.x); }
        const c = ELEM[a.pElem && a.pElem !== 'phys' ? a.pElem : 'magic'].c, dm = mercElemHit(a, S.dmg);
        G.delayed.push({ t: 0.7, x: tx, y: ty, r: 85, side: 'p', dmg: dm, kind: 'nova', c });
        G.fx.push({ type: 'ring', x: tx, y: ty, r: 85, maxR: 85, t: 0.7, life: 0.7, c, w: 2 }); });
        a.castLock = 0.4; used = true; } break;
      case 'whirl': if (near(90) >= 2 || (m && d < 80 && m.elite)) { a.whirlT = 1.5; a.whirlTick = 0; a.whirlSk = S; floatText(a.x, a.y - 30, S.n, '#ff9060'); used = true; } break;
      case 'frenzy': if (m && d < 120) { a.frenzyT = S.dur; G.fx.push({ type: 'ring', x: a.x, y: a.y, r: 6, maxR: 50, t: 0.4, life: 0.4, c: '#ff3030', w: 4 }); floatText(a.x, a.y - 30, S.n, '#ff5040'); used = true; } break;
      case 'slam': if (near(110) >= 1) {
        wind(() => { G.fx.push({ type: 'boom', x: a.x, y: a.y, r: 110, t: 0.4, life: 0.4, c: '#c0a070' });
        for (let i = 0; i < 12; i++) G.fx.push({ type: 'puff', x: a.x, y: a.y, vx: rnd(-200, 200), vy: rnd(-200, 200), t: 0.5, life: 0.5, c: '#7a6a50' });
        mercAoe(a, a.x, a.y, 110, () => mercHit(a, S.dmg), { stun: 1 }); }); a.swing = a.swingMax = 0.4; a.hitQ.t = 0.2; a.castLock = 0.45; used = true; } break;
      case 'warcry': if (a.hp < a.maxhp * 0.5 || (!p.dead && p.hp < p.d.maxLife * 0.5)) {
        a.hp = Math.min(a.maxhp, a.hp + a.maxhp * 0.3); if (!p.dead) p.hp = Math.min(p.d.maxLife, p.hp + p.d.maxLife * 0.15);
        G.fx.push({ type: 'ring', x: a.x, y: a.y, r: 10, maxR: 160, t: 0.5, life: 0.5, c: '#60ff80', w: 5 });
        floatText(a.x, a.y - 30, S.n, '#80ff90'); used = true; } break;
    }
    if (used) { a.mcd[S.id] = S.cd; a.skillUse = (a.skillUse || 0) + 1; a.lastSk = S.n; return; }
  }
}
