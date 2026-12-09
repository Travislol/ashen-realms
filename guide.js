'use strict';
// ================= 灰烬国度 · 游戏攻略（符文之语 / 符文 / 宝石 / 套装 / 暗金） =================
const GUIDE = { tab: 'rw', q: '' };
const GUIDE_TABS = [['rw', '符文之语'], ['rune', '符文'], ['gem', '宝石'], ['set', '套装'], ['uniq', '暗金'], ['tips', '玩法要点']];
const G_SLOT_N = { weapon: '武器', offhand: '盾牌', helm: '头盔', armor: '铠甲', gloves: '手套', boots: '战靴', belt: '腰带', ring: '戒指', amulet: '护身符' };

function gStat(k, v) { return Array.isArray(v) ? rangeTxt(k, v) : STAT_TXT[k](v); }
function gStats(o) { return Object.keys(o).sort((a, b) => (a === 'allSkills' || a.startsWith('sk_') ? -1 : 0) - (b === 'allSkills' || b.startsWith('sk_') ? -1 : 0)).map(k => `<span class="gs">${gStat(k, o[k])}</span>`).join(''); }
function gRune(k) { const R = RUNES[k]; return `<span class="grune" style="--rc:${R.c}">${R.n}</span>`; }
function gBase(f, t) { const F = FAMILIES[f]; return (t != null && TIERS[t] && !F.jewel ? TIERS[t].p : '') + F.n; }
// 每一行带上纯文本，供搜索
function gRow(html, txt) { return `<div class="grow" data-q="${esc(txt.toLowerCase())}">${html}</div>`; }
const gTxt = h => h.replace(/<[^>]+>/g, ' ');

function guideRW() {
  let h = `<div class="gnote">把<b>普通（白色）</b>装备打满孔，按<b>顺序</b>镶入对应符文即可生成符文之语。孔数必须正好等于符文数，底材类型也要符合。可在铁匠处打孔（暗金、套装无法打孔）。</div>`;
  for (const W of RUNEWORDS) {
    const bases = [...new Set(W.t.map(c => RW_CAT_N[c]))].join(' / ');
    const body = `<div class="gh"><b class="gname rw">${W.n}</b><span class="gmeta">${W.r.length} 孔 · ${bases} · 需要等级 ${W.lvl}</span></div>
      <div class="grunes">${W.r.map(gRune).join('<i>→</i>')}</div><div class="gstats">${gStats(W.s)}</div>`;
    h += gRow(body, W.n + ' ' + W.r.map(k => RUNES[k].n).join(' ') + ' ' + bases + ' ' + gTxt(gStats(W.s)));
  }
  return h;
}
function guideRune() {
  let h = `<div class="gnote">符文按等级从低到高掉落，越高级越稀有。在铁匠处可把 <b>3 枚同种符文</b>合成为 1 枚高一阶的符文。镶在不同部位效果不同。</div>`;
  RUNE_ORDER.forEach((k, i) => {
    const R = RUNES[k], used = RUNEWORDS.filter(W => W.r.includes(k)).map(W => W.n);
    const body = `<div class="gh">${gRune(k)}<b class="gname">${R.n}之符文</b><span class="gmeta">第 ${i + 1} 阶 · 最低掉落等级 ${R.lvl}${i < RUNE_ORDER.length - 1 ? ' · 3 枚合成 ' + RUNES[RUNE_ORDER[i + 1]].n : ''}</span></div>
      <div class="gcols"><div><em>武器</em>${gStats(R.w)}</div><div><em>铠甲 / 头盔等</em>${gStats(R.a)}</div><div><em>盾牌</em>${gStats(R.s)}</div></div>
      ${used.length ? `<div class="gused">用于：${used.join('、')}</div>` : ''}`;
    h += gRow(body, R.n + ' ' + gTxt(body));
  });
  return h;
}
function guideGem() {
  let h = `<div class="gnote">宝石分三个等级：${GEM_GRADE.map(g => g || '普通').join(' → ')}。在铁匠处可把 <b>3 颗同类同级宝石</b>合成为高一级。先点宝石，再点有空孔的装备即可镶嵌。</div>`;
  for (const k in GEMS) {
    const E = GEMS[k], col = t => GEM_GRADE.map((g, i) => `<div class="ggrade"><span>${g || '普通'}</span>${gStats(Object.fromEntries(Object.entries(t).map(([s, v]) => [s, v[i]])))}</div>`).join('');
    const body = `<div class="gh"><span class="ggem" style="--rc:${E.c}"></span><b class="gname" style="color:${E.c}">${E.n}</b></div>
      <div class="gcols"><div><em>武器</em>${col(E.w)}</div><div><em>铠甲 / 头盔等</em>${col(E.a)}</div><div><em>盾牌</em>${col(E.s)}</div></div>`;
    h += gRow(body, E.n + ' ' + gTxt(body));
  }
  return h;
}
function guideSet() {
  let h = `<div class="gnote">同时穿戴同一套装的多件装备，会额外获得套装奖励（2 件、3 件、4 件……依次叠加）。套装物品无法打孔。</div>`;
  for (const key in SETS) {
    const S = SETS[key];
    const pcs = S.pieces.map(pc => `<div class="gpiece"><b class="gname set">${pc.n}</b><span class="gmeta">${gBase(pc.f, pc.t)} · ${G_SLOT_N[FAMILIES[pc.f].slot] || ''} · 掉落等级 ${pc.q}+</span><div class="gstats">${gStats(pc.s)}</div></div>`).join('');
    const bon = Object.keys(S.bonus).map(n => `<div class="gbonus"><span>${n} 件</span>${gStats(S.bonus[n])}</div>`).join('');
    const body = `<div class="gh"><b class="gname set big">${S.n}</b><span class="gmeta">共 ${S.pieces.length} 件</span></div><div class="gpieces">${pcs}</div><div class="gbon"><em>套装奖励</em>${bon}</div>`;
    h += gRow(body, S.n + ' ' + gTxt(body));
  }
  return h;
}
function guideUniq() {
  let h = `<div class="gnote">暗金物品拥有固定的强力属性（数值在范围内随机），只会在达到掉落等级的区域出现。暗金物品无法打孔。</div>`;
  const list = UNIQUES.slice().sort((a, b) => a.q - b.q);
  for (const U of list) {
    const body = `<div class="gh"><b class="gname uniq">${U.n}</b><span class="gmeta">${gBase(U.f, U.t)} · ${G_SLOT_N[FAMILIES[U.f].slot] || ''} · 掉落等级 ${U.q}+</span></div><div class="gstats">${gStats(U.s)}</div>`;
    h += gRow(body, U.n + ' ' + gTxt(body));
  }
  return h;
}
function guideTips() {
  const T = (t, d) => gRow(`<div class="gh"><b class="gname">${t}</b></div><div class="gtip">${d}</div>`, t + ' ' + d);
  return [
    T('物品稀有度', `<span style="color:${RAR.normal.c}">普通</span> → <span style="color:${RAR.magic.c}">魔法</span> → <span style="color:${RAR.rare.c}">稀有</span> → <span style="color:${RAR.set.c}">套装</span> / <span style="color:${RAR.unique.c}">暗金</span>；<span style="color:${RAR.runeword.c}">符文之语</span>由普通装备镶符文得到。魔法寻获（MF）提高高级物品的掉率。`),
    T('打孔与镶嵌', '铁匠可以为装备打孔（费用 300 + 物品等级×50 金币，每件有孔数上限），也能拆除宝石（宝石会损毁）。宝石、符文镶在武器、铠甲/头盔、盾牌上效果各不相同。'),
    T('合成', '铁匠处可把 3 颗同类同级宝石合成为高一级，3 枚同种符文合成为高一阶。高阶符文是强力符文之语的关键。'),
    T('底材等级', `装备底材从低到高：${TIERS.map(t => t.p).join(' → ')}。等级越高的区域越容易掉高阶底材。`),
    T('属性加点', '每升一级获得 5 点属性与 1 点技能点。力量提升近战伤害，敏捷提升远程伤害与命中，体力提升生命，精力提升法力与法术伤害。'),
    T('难度', '击败第五幕最终首领后解锁噩梦难度，之后是地狱难度。高难度有抗性惩罚（-40% / -80%），记得堆抗性。'),
    T('佣兵', '在城镇找佣兵首领雇佣，佣兵可以穿戴武器、头盔、铠甲，并随你的等级成长。阵亡后可在城镇复活。'),
  ].join('');
}

function renderGuide() {
  const fn = { rw: guideRW, rune: guideRune, gem: guideGem, set: guideSet, uniq: guideUniq, tips: guideTips }[GUIDE.tab];
  $('guideTabs').innerHTML = GUIDE_TABS.map(([k, n]) => `<button class="gtab${k === GUIDE.tab ? ' on' : ''}" data-gtab="${k}">${n}</button>`).join('');
  $('guideBody').innerHTML = fn(); $('guideBody').scrollTop = 0; filterGuide();
}
function filterGuide() {
  const q = GUIDE.q.trim().toLowerCase(); let n = 0;
  for (const r of $('guideBody').querySelectorAll('.grow')) { const ok = !q || r.dataset.q.includes(q); r.style.display = ok ? '' : 'none'; if (ok) n++; }
  $('guideEmpty').style.display = n ? 'none' : '';
}
function openGuide(tab) { if (tab) GUIDE.tab = tab; $('guide').classList.add('show'); renderGuide(); }
function closeGuide() { $('guide').classList.remove('show'); }
$('btnGuide').onclick = () => openGuide();
$('guideClose').onclick = closeGuide;
$('guide').addEventListener('click', e => { const t = e.target.closest('[data-gtab]'); if (t) { GUIDE.tab = t.dataset.gtab; renderGuide(); return; } if (e.target.id === 'guide') closeGuide(); });
$('guideQ').addEventListener('input', e => { GUIDE.q = e.target.value; filterGuide(); });
// G 打开 / 关闭攻略，Esc 关闭（先于游戏自己的按键处理）
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) { if (e.code === 'Escape' && $('guide').classList.contains('show')) { closeGuide(); e.stopImmediatePropagation(); } return; }
  if (e.code === 'Escape' && $('guide').classList.contains('show')) { closeGuide(); e.stopImmediatePropagation(); e.preventDefault(); return; }
  if (e.code === 'KeyG' && G && G.map) { if ($('guide').classList.contains('show')) closeGuide(); else openGuide(); e.stopImmediatePropagation(); }
}, true);
