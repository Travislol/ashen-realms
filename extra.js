'use strict';
// ================= 灰烬国度 · 扩展：任务追踪 / 成就与统计 / 数值估算 / 自动拾取与续增益 / 省电 =================

// ---------- 选项 ----------
if (OPTS.fps == null) OPTS.fps = 60;
if (OPTS.autoLoot == null) OPTS.autoLoot = 0;
if (OPTS.autoBuff == null) OPTS.autoBuff = false;
(function wireOpts() {
  const f = $('optFps'), l = $('optAutoLoot'), b = $('optAutoBuff'), a = $('btnAch');
  if (f) { f.value = String(OPTS.fps); f.onchange = () => { OPTS.fps = +f.value; saveOpts(); }; }
  if (l) { l.value = String(OPTS.autoLoot); l.onchange = () => { OPTS.autoLoot = +l.value; saveOpts(); }; }
  if (b) { b.checked = !!OPTS.autoBuff; b.onchange = () => { OPTS.autoBuff = b.checked; saveOpts(); }; }
  if (a) a.onclick = () => { if (!G || !G.map) return; toggleMenu(); openLeft('ach'); };
})();

// ---------- 自动拾取 ----------
// 1：符文、宝石、暗金、套装；2：再加稀有；3：再加魔法（被“隐藏低级魔法物品”隐藏的不捡）
function autoLootOK(gi) {
  const lv = OPTS.autoLoot || 0, it = gi.it; if (!lv || !it || gi.noAuto) return false;
  if (typeof lootHidden === 'function' && lootHidden(gi)) return false;
  if (it.kind === 'gem') return true;
  const r = it.rarity;
  if (r === 'unique' || r === 'set' || r === 'runeword') return true;
  if (r === 'rare') return lv >= 2;
  if (r === 'magic') return lv >= 3;
  return false;
}

// ---------- 自动续增益：快捷栏里的增益技能快结束时自动重新施放（只在野外） ----------
function autoBuffTick(dt) {
  const p = G.p; G.abT = (G.abT || 0) - dt;
  if (!OPTS.autoBuff || G.abT > 0 || p.dead || !G.zone || G.zone.zi < 0 || p.leap || p.dash || p.whirl || p.castAnim > 0) return;
  G.abT = 0.4;
  for (const id of p.bar || []) {
    const sk = id && SKILLS[id], l = sk && skLvl(id);
    if (!sk || sk.type !== 'buff' || !l || (p.cd[id] || 0) > 0) continue;
    const b = p.buffs.find(b => b.id === id);
    if (b && b.t > 3 && !(b.pool != null && b.pool <= 0)) continue;
    if (p.mana < skMana(sk, l) + p.d.maxMana * 0.15) continue; // 保留一点法力给主技能
    if (castSkill(id, p.x, p.y)) { G.abT = 1; return; }
  }
}

// ---------- 统计 ----------
function tally(k, n) { const p = G && G.p; if (!p) return; if (!p.tally) p.tally = {}; p.tally[k] = (p.tally[k] || 0) + (n || 1); }
function tv(k) { return (G.p.tally && G.p.tally[k]) || 0; }
{
  const _kill = killMob;
  killMob = function (m, nc) {
    const was = m.dead; _kill(m, nc);
    if (was || !m.dead) return;
    tally('kills'); if (m.elite === 1 || m.elite === 2) tally('elites'); if (m.elite === 3) tally('bosses');
    if (m.abyssG) tally('abyssFloors');
  };
  const _pick = pickup;
  pickup = function (gi) {
    const it = gi.it, g = gi.gold; _pick(gi);
    if (!gi.dead) return;
    if (g) tally('gold', g);
    if (it) { if (it.rarity === 'unique') tally('uniques'); else if (it.rarity === 'set') tally('sets'); else if (it.rune) tally('runes'); }
  };
  const _die = playerDie;
  playerDie = function () { _die(); tally('deaths'); };
  const _inter = interact;
  interact = function (o) { const used = o.used; _inter(o); if (o.type === 'chest' && !used && o.used) tally('chests'); };
  const _sock = socketGem;
  socketGem = function (gi, target) { const was = target && target.rarity; _sock(gi, target); if (target && was !== 'runeword' && target.rarity === 'runeword') tally('runewords'); };
  const _claim = claimQuest;
  claimQuest = function (Q) { const pr = prog(), s = Q && pr.q[Q.id]; _claim(Q); if (Q && s === 2 && pr.q[Q.id] === 3) tally('quests'); };
  const _upd = update;
  update = function (dt) { _upd(dt); extraTick(dt); };
}
function extraTick(dt) {
  if (!G || !G.p || !G.map) return;
  tally('time', dt);
  autoBuffTick(dt);
  G.achT = (G.achT || 0) - dt; if (G.achT <= 0) { G.achT = 1.5; achCheck(); }
}

// ---------- 成就 ----------
const fullSet = () => { const p = G.p, sc = p.d.setCount || {}; return Object.keys(sc).some(k => sc[k] >= SETS[k].pieces.length); };
const ACHS = [
  ['k1', '第一滴血', '击杀第一只怪物', () => tv('kills'), 1],
  ['k2', '屠夫', '累计击杀 1000 只怪物', () => tv('kills'), 1000],
  ['k3', '万人斩', '累计击杀 10000 只怪物', () => tv('kills'), 10000],
  ['e1', '精英猎手', '击杀 50 只精英怪', () => tv('elites'), 50],
  ['e2', '精英克星', '击杀 500 只精英怪', () => tv('elites'), 500],
  ['b1', '弑首者', '击败第一个首领', () => tv('bosses'), 1],
  ['b2', '首领终结者', '击败首领 25 次', () => tv('bosses'), 25],
  ['l1', '初出茅庐', '达到 10 级', () => G.p.lvl, 10],
  ['l2', '身经百战', '达到 30 级', () => G.p.lvl, 30],
  ['l3', '传奇英雄', '达到 60 级', () => G.p.lvl, 60],
  ['l4', '登峰造极', '达到 90 级', () => G.p.lvl, 90],
  ['d1', '通关普通', '击败普通难度的虚空之主', () => (G.p.prog[0].q.a5q2 || 0) >= 2 ? 1 : 0, 1],
  ['d2', '通关噩梦', '击败噩梦难度的虚空之主', () => (G.p.prog[1].q.a5q2 || 0) >= 2 ? 1 : 0, 1],
  ['d3', '通关地狱', '击败地狱难度的虚空之主', () => (G.p.prog[2].q.a5q2 || 0) >= 2 ? 1 : 0, 1],
  ['u1', '暗金之光', '拾取第一件暗金物品', () => tv('uniques'), 1],
  ['u2', '暗金收藏家', '拾取 25 件暗金物品', () => tv('uniques'), 25],
  ['s1', '成套的开始', '拾取第一件套装物品', () => tv('sets'), 1],
  ['s2', '全副武装', '同时穿齐一整套套装', () => fullSet() ? 1 : 0, 1],
  ['r1', '符文匠人', '组成第一个符文之语', () => tv('runewords'), 1],
  ['r2', '符文大师', '组成 5 个符文之语', () => tv('runewords'), 5],
  ['a1', '深渊初探', '净化无尽深渊第 5 层', () => Math.max(...((G.p.abyss) || [0])), 5],
  ['a2', '深渊行者', '净化无尽深渊第 15 层', () => Math.max(...((G.p.abyss) || [0])), 15],
  ['a3', '深渊之主', '净化无尽深渊第 30 层', () => Math.max(...((G.p.abyss) || [0])), 30],
  ['a4', '无底深渊', '净化无尽深渊第 50 层', () => Math.max(...((G.p.abyss) || [0])), 50],
  ['x1', '精益求精', '在铁匠处洗练 10 次', () => tv('rerolls'), 10],
  ['g1', '小有积蓄', '同时持有 10 万金币', () => G.p.gold, 100000],
  ['g2', '富可敌国', '同时持有 100 万金币', () => G.p.gold, 1000000],
  ['c1', '寻宝者', '打开 200 个宝箱', () => tv('chests'), 200],
  ['q1', '有求必应', '领取 13 次任务奖励', () => tv('quests'), 13],
  ['t1', '流连忘返', '累计游戏 10 小时', () => tv('time') / 3600, 10],
  ['z1', '虽败犹荣', '第一次倒下', () => tv('deaths'), 1],
].map(([id, n, desc, f, goal]) => ({ id, n, desc, f, goal }));
function achCheck() {
  const p = G.p, first = !p.ach; if (first) p.ach = {}; // 旧存档第一次检查时静默补发，避免刷屏
  for (const A of ACHS) {
    if (p.ach[A.id]) continue;
    let v = 0; try { v = A.f(); } catch (e) {}
    if (v >= A.goal) {
      p.ach[A.id] = Date.now(); if (first) continue;
      addMsg(`🏆 成就达成：${A.n} —— ${A.desc}`, '#ffd700');
      if (!G.banner) banner('成就达成', A.n);
      if (typeof sfx === 'function') sfx('levelup');
    }
  }
}
function fmtTime(s) { s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h} 小时 ${m} 分` : `${m} 分钟`; }
function achHTML() {
  const p = G.p, tab = G.achTab || 'ach'; if (!p.ach) p.ach = {};
  const got = ACHS.filter(A => p.ach[A.id]).length;
  let h = head(`成就与统计 · ${got} / ${ACHS.length}`);
  h += `<div class="sktabs"><button class="sktab ${tab === 'ach' ? 'on' : ''}" data-act="achtab" data-arg="ach">成就</button><button class="sktab ${tab === 'st' ? 'on' : ''}" data-act="achtab" data-arg="st">统计</button></div>`;
  if (tab === 'st') {
    const ab = p.abyss || [0, 0, 0];
    const rows = [['游戏时长', fmtTime(tv('time'))], ['击杀怪物', tv('kills')], ['击杀精英', tv('elites')], ['击败首领', tv('bosses')], ['倒下次数', tv('deaths')],
      ['拾取金币', tv('gold')], ['打开宝箱', tv('chests')], ['拾取暗金', tv('uniques')], ['拾取套装', tv('sets')], ['拾取符文', tv('runes')], ['组成符文之语', tv('runewords')],
      ['洗练次数', tv('rerolls')], ['领取任务奖励', tv('quests')], ['净化深渊层数', tv('abyssFloors')], ['深渊纪录', ab.map((x, i) => DIFFS[i][0] + (x || 0)).join(' ')]];
    h += '<div class="kv">' + rows.map(([n, v]) => `<div><span>${n}</span><b>${typeof v === 'number' ? Math.floor(v).toLocaleString() : v}</b></div>`).join('') + '</div>';
    h += '<div class="dim" style="margin-top:6px">统计从本版本开始记录。</div>';
    return h;
  }
  h += '<div class="achs">';
  for (const A of ACHS) {
    const on = !!p.ach[A.id]; let v = 0; try { v = A.f(); } catch (e) {}
    const k = Math.max(0, Math.min(1, v / A.goal));
    h += `<div class="ach ${on ? 'on' : ''}"><div class="ai">${on ? '🏆' : '🔒'}</div><div class="at"><b>${A.n}</b><span>${A.desc}</span>`;
    h += on ? `<em>${new Date(p.ach[A.id]).toLocaleDateString()} 达成</em>` : (A.goal > 1 ? `<i class="abar"><i style="width:${(k * 100).toFixed(1)}%"></i></i><em>${Math.floor(Math.min(v, A.goal)).toLocaleString()} / ${A.goal.toLocaleString()}</em>` : '');
    h += '</div></div>';
  }
  return h + '</div>';
}

// ---------- 数值估算（角色面板 / 装备对比共用） ----------
function estLvl() { return G.zone && G.zone.zi >= 0 ? zoneLvl(G.zone.act, G.zone.zi) : G.p.lvl; }
function estDPS() {
  const p = G.p, d = p.d, id = p.rskill, sk = id && SKILLS[id], l = id ? skLvl(id) : 0, lvl = estLvl();
  const mdef = 5 + lvl * 7, hit = clamp(0.5 + ((d.ar - mdef) / (d.ar + mdef + 1)) * 0.6 + (p.lvl - lvl) * 0.01, 0.2, 0.95);
  const wAvg = (wMul, critB) => {
    const phys = (d.wdmg[0] + d.wdmg[1]) / 2 * wMul * (1 + (d.dmgPct + (d.ranged ? d.dex : d.str)) / 100), cr = Math.min(1, (d.crit + (critB || 0)) / 100);
    return phys * (1 + cr) + (d.fire ? d.fire * 0.75 : 0) + (d.cold ? d.cold * 0.75 : 0) + (d.light ? (1 + d.light) / 2 : 0) + (d.poison || 0);
  };
  const basic = { v: wAvg(1) * hit / d.atkInterval, n: '普通攻击' };
  if (!sk || !l) return basic;
  if (sk.type === 'summon' || sk.max) return { v: 0, n: sk.n, summon: true };
  const spellAvg = (a, b) => (a[0] + b[0] * (l - 1) + a[1] + b[1] * (l - 1)) / 2 * spellMul() * synMul(sk) * mastMul(sk.elem);
  let per, rate;
  if (sk.type === 'ground' || sk.type === 'rain') { per = sk.type === 'rain' ? wAvg(skWMul(sk, l)) : spellAvg(sk.dmg, sk.dl); return { v: per / (sk.tick || 0.5), n: sk.n }; }
  if (sk.wMul) { per = wAvg(skWMul(sk, l), sk.crit ? sk.crit[0] + sk.crit[1] * (l - 1) : 0) * hit; if (sk.edmg) per += spellAvg(sk.edmg, sk.edl); rate = 1 / d.atkInterval; }
  else if (sk.dmg) { per = spellAvg(sk.dmg, sk.dl); rate = 1 / d.castInterval; }
  else return basic;
  if (sk.cd) rate = Math.min(rate, 1 / sk.cd);
  return { v: per * rate, n: sk.n };
}
function estSurv() {
  const p = G.p, d = p.d, lvl = estLvl(), ar = (20 + lvl * 10);
  const hit = clamp(0.5 + ((ar - d.def) / (ar + d.def + 1)) * 0.6 + (lvl - p.lvl) * 0.01, 0.2, 0.95);
  const phys = hit * (1 - d.block / 100);
  const el = ['fire', 'cold', 'light', 'poison'].reduce((a, k) => a + (1 - d.res[k] / 100), 0) / 4;
  const taken = Math.max(0.05, 0.5 * phys + 0.5 * el) * (1 - Math.min(0.5, d.absorb / 100 * 0.5));
  return { hit, phys, el, ehp: d.maxLife / taken };
}
function statSummaryHTML() {
  const D = estDPS(), S = estSurv(), d = G.p.d;
  let h = `<div class="sec">综合评估 <span class="dim" style="font-size:11px">（对 ${estLvl()} 级怪物估算）</span></div><div class="kv">`;
  h += D.summon ? `<div><span>每秒伤害</span><b class="dim">召唤流（看召唤物）</b></div>` : `<div><span>每秒伤害</span><b class="good">${Math.round(D.v).toLocaleString()}</b></div>`;
  h += `<div><span>估算技能</span><b>${D.n}</b></div>`;
  h += `<div><span>有效生命</span><b class="good">${Math.round(S.ehp).toLocaleString()}</b></div>`;
  h += `<div><span>被近战命中</span><b>${Math.round(S.hit * 100)}%</b></div>`;
  h += `<div><span>物理受伤率</span><b>${Math.round(S.phys * 100)}%</b></div>`;
  h += `<div><span>元素受伤率</span><b>${Math.round(S.el * 100)}%</b></div>`;
  h += `<div><span>移动速度</span><b>${Math.round(d.speed)}（+${Math.min(d.frw, 150)}%）</b></div>`;
  h += `<div><span>攻击 / 施法</span><b>${(1 / d.atkInterval).toFixed(2)} / ${(1 / d.castInterval).toFixed(2)} 次/秒</b></div></div>`;
  h += '<div class="dim">每秒伤害按右键（施放按钮）技能估算；有效生命综合了防御、格挡、抗性与能量护盾，用来比较装备好坏。</div>';
  return h;
}
// 装备对比总评：临时换上新装备算一遍输出与生存，再换回来
function cmpVerdict(it) {
  const p = G.p; if (!it || it.kind !== 'eq') return '';
  const sl0 = slotFor(it), sl = p.eq[sl0] || it.slot !== 'ring' ? sl0 : (p.eq.ring2 ? 'ring2' : 'ring1');
  const hp = p.hp, mp = p.mana, oldIt = p.eq[sl], oldOff = p.eq.offhand;
  let a, b;
  try {
    a = [estDPS(), estSurv()];
    p.eq[sl] = it; if (it.hands === 2) p.eq.offhand = null; recalc();
    b = [estDPS(), estSurv()];
  } finally { p.eq[sl] = oldIt; p.eq.offhand = oldOff; recalc(); p.hp = hp; p.mana = mp; }
  const pct = (x, y) => (x > 0 ? Math.round((y - x) / x * 100) : y > 0 ? 100 : 0);
  const fmt = (n, v) => v === 0 ? `<span class="dim">${n} 持平</span>` : `<span class="${v > 0 ? 'dup' : 'ddn'}">${n} ${v > 0 ? '▲' : '▼'}${Math.abs(v)}%</span>`;
  const dv = a[0].summon ? 0 : pct(a[0].v, b[0].v), sv = pct(a[1].ehp, b[1].ehp);
  const score = dv + sv * 0.8, verdict = score >= 3 ? ['更好', 'dup'] : score <= -3 ? ['更差', 'ddn'] : ['差不多', 'dim'];
  return `<div class="verdict"><b class="${verdict[1]}">${verdict[0]}</b>　${fmt('输出', dv)} · ${fmt('生存', sv)}${meetsReq(it) ? '' : ' <span class="bad">（需求未满足）</span>'}</div>`;
}

// ---------- 任务追踪（小地图下方） ----------
function trackerInfo() {
  const p = G.p, z = G.zone, pr = prog();
  if (inAbyss()) {
    const A = G.abyss, lines = A.mods.map(k => '· ' + ABYSS_MODS.find(o => o.k === k).n);
    let tg = null;
    if (A.cleared) { const o = G.objs.find(o => o.type === 'abyssnext'); tg = o; lines.unshift('走进紫色传送门前往下一层'); }
    else { const g = G.mobs.find(m => m.abyssG && !m.dead); tg = g; lines.unshift('击败层尽头的深渊守卫'); }
    return { t: `无尽深渊 · 第 ${A.depth} 层`, c: '#c890ff', lines, tg };
  }
  const act = z.act, qs = QUESTS.filter(q => q.act === act);
  const town = z.zi < 0, npcQ = () => G.objs.find(o => o.type === 'npc' && o.role === 'quest');
  const Q = qs.find(q => (pr.q[q.id] || 0) === 2) || qs.find(q => (pr.q[q.id] || 0) === 1) || qs.find(q => !pr.q[q.id]);
  if (!Q) {
    if (pr.act > act) return { t: '本幕任务已全部完成', c: '#e0c890', lines: [`使用传送点前往${ACTS[act + 1].n}`], tg: town ? G.objs.find(o => o.type === 'wp') : null };
    if (act === 4 && abyssOpen()) return { t: '挑战无尽深渊', c: '#c890ff', lines: ['在传送点进入无尽深渊', `当前纪录：第 ${abyssBest()} 层`], tg: town ? G.objs.find(o => o.type === 'wp') : null };
    return null;
  }
  const s = pr.q[Q.id] || 0, NPC = NPC_NAMES.quest[act];
  if (s === 2) return { t: Q.n, c: '#ffd700', lines: ['已完成 · 回城领取奖励', `找 ${NPC}`], tg: town ? npcQ() : null };
  if (s === 0) return { t: Q.n, c: '#e0c890', lines: ['新任务', `找 ${NPC} 接受任务`], tg: town ? npcQ() : null };
  const zn = ACTS[act].zones[Q.zone].n;
  const what = Q.type === 'interact' ? `找到${Q.obj}` : `击败${MONSTERS[Q.target === 'boss' ? ACTS[act].zones[Q.zone].boss : Q.target].n}`;
  let tg = null, where;
  if (z.zi === Q.zone) {
    where = '目标就在这片区域';
    tg = Q.type === 'interact' ? G.objs.find(o => o.type === 'quest' && o.q === Q.id) : G.mobs.find(m => m.q === Q.id && !m.dead);
  } else if (town || z.zi < Q.zone) { where = `地点：${zn}（继续前进）`; tg = G.objs.find(o => o.type === 'exit'); }
  else { where = `地点：${zn}（往回走）`; tg = G.objs.find(o => o.type === 'back'); }
  if (town && pr.wps[act + ':' + Q.zone]) where = `地点：${zn}（可用传送点）`;
  return { t: Q.n, c: '#e0c890', lines: [what, where], tg };
}
function drawTracker() {
  if (G.bigMap) return;
  const info = trackerInfo(); if (!info) return;
  const c = ctx; c.setTransform(1, 0, 0, 1, HUD_X, 0);
  // 电脑：小地图下方；手机：小地图下方是触屏按钮，改放在小地图左侧
  const tch = !!window.TOUCH, bw = tch ? 176 : 200, bx = tch ? VW - 212 - bw - 6 : VW - bw - 12, by = tch ? 12 : 168, lh = 15, h = 24 + info.lines.length * lh;
  c.fillStyle = 'rgba(10,8,6,0.55)'; c.fillRect(bx, by, bw, h);
  c.fillStyle = info.c; c.fillRect(bx, by, 2, h);
  c.textAlign = 'left'; c.font = 'bold 13px ' + SERIF; c.fillStyle = '#000'; c.fillText(info.t, bx + 9, by + 17); c.fillStyle = info.c; c.fillText(info.t, bx + 8, by + 16);
  c.font = '11.5px ' + FONT;
  info.lines.forEach((s, i) => { c.fillStyle = i === 0 ? '#e8dcc0' : '#a89878'; c.fillText(s, bx + 8, by + 33 + i * lh, bw - 14); });
  G.hud.push({ x: bx, y: by, w: bw, h, act: 'menu', arg: inAbyss() ? 'wp_' : 'quests' });
  // 小地图上的目标：在范围内画脉动圆圈，超出范围在边缘画箭头
  const T = info.tg; if (T) {
    const p = G.p, sc = 2.2, mw = 200, mh = 150, mx = VW - mw - 12, my = 12, cx = mx + mw / 2, cy = my + mh / 2;
    const dx = (T.x - p.x) / TILE, dy = (T.y - p.y) / TILE;
    let X = (dx - dy) * sc, Y = (dx + dy) * sc / 2;
    const pulse = 0.5 + Math.sin(R.t * 5) * 0.5;
    if (Math.abs(X) < mw / 2 - 8 && Math.abs(Y) < mh / 2 - 8) {
      c.strokeStyle = info.c; c.lineWidth = 2; c.globalAlpha = 0.5 + pulse * 0.5;
      c.beginPath(); c.arc(cx + X, cy + Y, 5 + pulse * 3, 0, 6.283); c.stroke(); c.globalAlpha = 1;
    } else {
      const k = Math.min((mw / 2 - 10) / Math.abs(X || 1e-6), (mh / 2 - 10) / Math.abs(Y || 1e-6)), ax = cx + X * k, ay = cy + Y * k, an = Math.atan2(Y, X);
      c.save(); c.translate(ax, ay); c.rotate(an); c.fillStyle = info.c; c.globalAlpha = 0.65 + pulse * 0.35;
      c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -5); c.lineTo(-2, 0); c.lineTo(-5, 5); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 1; c.stroke(); c.restore();
    }
  }
  c.setTransform(1, 0, 0, 1, HUD_X, 0);
}
// 追踪框点击：任务日志；深渊中无动作
{
  const _hc = hudClick;
  hudClick = function (x, y) {
    for (const b of G.hud) if (b.act === 'menu' && b.arg === 'wp_' && x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return true;
    return _hc(x, y);
  };
}
