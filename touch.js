'use strict';
// ================= 灰烬国度 · 触屏操作（手机 / 平板） =================
// 单指：点按移动 / 攻击 / 拾取 / 对话，按住拖动持续移动；双指捏合缩放
// 右下角：施放（按住连续施放，自动瞄准最近敌人；按住后拖动可手动瞄准方向）、攻击（自动锁定最近敌人）
// 面板：点物品显示详情和操作按钮，再点一次执行默认操作；长按查看说明
const TCH = { on: !!window.TOUCH, joy: null, move: null, cast: null, atk: false, pinch: null, sel: null, alt: false, key: null, shown: null, lp: null, noClick: 0 };

if (TCH.on) (function () {
  addEventListener('touchend', audUnlock, { passive: true });

  // ---------- 屏幕按钮 ----------
  const pad = document.createElement('div'); pad.id = 'tpad';
  pad.innerHTML = `
    <div class="tb tcast" id="tCast"><b></b><s></s><i>施放</i></div>
    <div class="tb tatk" id="tAtk"><b>⚔</b><i>攻击</i></div>
    <div class="tb ts" data-t="tp" style="right:136px"><b>◎</b><i>回城</i></div>
    <div class="tb ts" data-t="merc" style="right:76px"><b>♞</b><i>佣兵</i></div>
    <div class="tb ts" data-t="alt" style="right:16px"><b>☰</b><i>标签</i></div>
    <div id="tJoy"><div class="jb"></div><div class="jk"></div></div>`;
  document.body.appendChild(pad);
  // （竖屏提示层已不需要：竖屏时整体旋转显示）
  // ---------- 按键手感：按下缩小发亮、松开回弹、外圈扩散；支持的设备上轻震 ----------
  // iPhone（iOS 18 起）不支持 navigator.vibrate，但点击“开关”样式的复选框会触发系统轻触反馈
  const hapL = document.createElement('label'); hapL.id = 'hapL'; hapL.innerHTML = '<input type="checkbox" switch>';
  hapL.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;opacity:0;pointer-events:none'; document.body.appendChild(hapL);
  window.haptic = function (ms = 10) {
    if (OPTS.haptic === false) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); else hapL.click(); } catch (e) {}
  };
  function press(el, ms) { if (!el) return; el.classList.add('dn'); el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); haptic(ms); }
  function release(el) { if (el) el.classList.remove('dn'); }
  pad.addEventListener('touchend', e => { const b = e.target.closest('.tb'); if (b && b !== tJoy) release(b); }, { passive: true });
  pad.addEventListener('touchcancel', e => { const b = e.target.closest('.tb'); if (b) release(b); }, { passive: true });
  // 面板里的按钮、物品格：按下时有按压效果和轻震
  document.addEventListener('touchstart', e => { const b = e.target.closest && e.target.closest('.btn,.plus,.bslot,.cell.has,.gtab,.sktab,[data-tact]'); if (b) haptic(6); }, { passive: true });
  const tCast = $('tCast'), tAtk = $('tAtk'), tJoy = $('tJoy'), tKnob = tJoy.querySelector('.jk');
  // ---------- 左下摇杆 ----------
  const JR = 52; // 摇杆可推动半径
  function joySet(t) {
    const j = TCH.joy; let dx = t.clientX - j.cx, dy = t.clientY - j.cy; const d = Math.hypot(dx, dy);
    if (d > JR) { dx *= JR / d; dy *= JR / d; }
    j.m = Math.min(1, d / JR); j.jx = d ? dx / d : 0; j.jy = d ? dy / d : 0;
    tKnob.style.transform = `translate(${dx}px,${dy}px)`;
  }
  tJoy.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); tSel(null); closePopups();
    if (!G || !G.map || G.paused || TCH.joy) return;
    const t = e.changedTouches[0], r = tJoy.getBoundingClientRect();
    TCH.joy = { id: t.identifier, cx: r.left + r.width / 2, cy: r.top + r.height / 2, jx: 0, jy: 0, m: 0 };
    tJoy.classList.add('on'); joySet(t); haptic(5);
    const p = G.p; if (p.act && (p.act.k === 'move' || p.act.k === 'attack')) { p.act = null; p.path = null; }
  }, { passive: false });
  tJoy.addEventListener('touchmove', e => { e.preventDefault(); const j = TCH.joy; if (!j) return; const t = findT(e.changedTouches, j.id); if (t) joySet(t); }, { passive: false });
  function joyEnd(e) { e.preventDefault(); const j = TCH.joy; if (!j || !findT(e.changedTouches, j.id)) return; TCH.joy = null; tJoy.classList.remove('on'); tKnob.style.transform = ''; }
  tJoy.addEventListener('touchend', joyEnd, { passive: false });
  tJoy.addEventListener('touchcancel', joyEnd, { passive: false });
  const live = () => G && G.map && !G.paused && G.p && !G.p.dead;
  const findT = (list, id) => { for (const t of list) if (t.identifier === id) return t; return null; };
  const moveHeld = () => !!(TCH.move && !TCH.move.hud && !TCH.move.pinch);

  // 最近的可攻击敌人（优先保持当前目标）
  function autoTarget(range = 560) {
    const p = G.p, a = p.act;
    if (a && a.m && !a.m.dead && !a.m.hidden && Math.hypot(a.m.x - p.x, a.m.y - p.y) < range) return a.m;
    let best = null, bd = range;
    for (const m of G.mobs) { if (m.dead || m.hidden) continue; const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd && los(p, m)) { bd = d; best = m; } }
    return best;
  }
  // 手指比鼠标粗：点不中时找手指附近的敌人
  function fuzzyPick() {
    if (G.hoverMob || G.hoverLabel || G.hoverObj) return;
    let best = null, bd = 1e9;
    for (const m of G.mobs) {
      if (m.dead || m.hidden) continue; const [sx, sy] = iso(m.x, m.y); const L = LOOK[m.kind];
      const h = figHeight(L) * (m.r / 12) * R.z * (L.scale || 1);
      const d = Math.hypot(mouse.x - sx, mouse.y - (sy - h / 2));
      if (d < 46 + h * 0.25 && d < bd) { bd = d; best = m; }
    }
    if (best) G.hoverMob = best;
  }

  // ---------- 包装原有逻辑 ----------
  const _uh = updateHover;
  updateHover = function () {
    let am = null; const c = TCH.cast;
    if (c && G.p) {
      const p = G.p, [px, py] = iso(p.x, p.y);
      if (c.drag) { mouse.x = clamp(px + c.dx * 3, 4, VW - 4); mouse.y = clamp(py - 16 * R.z + c.dy * 3, 4, VH - 4); }
      else {
        am = autoTarget();
        if (am) { const [sx, sy] = iso(am.x, am.y); mouse.x = sx; mouse.y = sy - 12 * R.z; }
        else { const f = p.face || 0, [sx, sy] = iso(p.x + Math.cos(f) * 150, p.y + Math.sin(f) * 150); mouse.x = sx; mouse.y = sy; }
      }
    }
    _uh();
    if (am) { G.hoverMob = am; G.hoverLabel = null; }
  };
  const _hh = handleHeld;
  handleHeld = function (dt) {
    if (TCH.atk && !mouse.r) {
      const p = G.p; if (p.dead) return; const a = p.act;
      if (!(a && a.k === 'attack' && a.m && !a.m.dead)) { const m = autoTarget(); if (m) { p.act = { k: 'attack', m, hold: true }; p.path = null; } else if (a && a.k === 'attack') p.act = null; }
      return;
    }
    _hh(dt);
  };
  // HUD 按钮比较小：点到按钮附近也算
  const _hc = hudClick;
  hudClick = function (x, y) {
    let best = null, bd = 14.01;
    for (const b of G.hud) { const dx = Math.max(b.x - x, 0, x - b.x - b.w), dy = Math.max(b.y - y, 0, y - b.y - b.h), d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = b; } if (!d) break; }
    if (!best) return false;
    TCH.hudDn = { x: best.x, y: best.y, w: best.w, h: best.h, t: performance.now() }; haptic(best.act === 'rskill' ? 12 : 8);
    // 快捷栏：点一下立即对最近的敌人施放；按住 0.45 秒设为右下施放按钮的技能
    if (best.act === 'rskill' && G.p.skills[best.arg] && skLvl(best.arg)) {
      const id = best.arg; quickCast(id); clearTimeout(TCH.barLP);
      TCH.barLP = setTimeout(() => { if (G && G.p && G.p.rskill !== id) { G.p.rskill = id; refreshUI(); addMsg('施放按钮技能：' + SKILLS[id].n, '#ffd060'); } }, 450);
      return true;
    }
    return _hc(best.x + best.w / 2, best.y + best.h / 2);
  };
  function quickCast(id) {
    const p = G.p; if (p.dead) return; const m = autoTarget();
    let x, y; if (m) { x = m.x; y = m.y; } else { const f = p.face || 0; x = p.x + Math.cos(f) * 150; y = p.y + Math.sin(f) * 150; }
    if (SKILLS[id].type === 'attack' && !m) { addMsg('附近没有敌人', '#aaa'); return; }
    p.act = { k: 'skill', id, m, x, y, hold: false }; p.path = null;
  }
  const _dh = drawHUD;
  drawHUD = function () {
    _dh();
    const hd = TCH.hudDn, ht = hd ? (performance.now() - hd.t) / 1000 : 9;
    if (ht < 0.28) { // 屏幕上的快捷栏、药水、菜单按钮：按下时闪亮 + 外框扩散
      const k = ht / 0.28, cx = hd.x + hd.w / 2, cy = hd.y + hd.h / 2, sx = hd.w / 2 + 10 * k, sy = hd.h / 2 + 10 * k;
      ctx.save(); ctx.globalAlpha = (1 - k) * 0.35; ctx.fillStyle = '#fff4d0'; ctx.fillRect(hd.x, hd.y, hd.w, hd.h);
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffd77a'; ctx.lineWidth = 2.5 * (1 - k) + 0.5; ctx.strokeRect(cx - sx, cy - sy, sx * 2, sy * 2); ctx.restore();
    }
    if (TCH.cast && G.p.rskill) {
      const x = mouse.x, y = mouse.y, k = 1 + Math.sin(R.t * 10) * 0.12;
      ctx.save(); ctx.strokeStyle = 'rgba(255,214,120,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, 15 * k, 0, 6.283); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x - 8, y); ctx.moveTo(x + 8, y); ctx.lineTo(x + 22, y); ctx.moveTo(x, y - 22); ctx.lineTo(x, y - 8); ctx.moveTo(x, y + 8); ctx.lineTo(x, y + 22); ctx.stroke();
      ctx.restore();
    }
  };
  const _rp = renderPanels;
  renderPanels = function () { TCH.sel = null; $('tip').classList.remove('tact'); _rp(); };

  // 点弹框以外的地方：关闭所有面板（技能、物品、角色、商店等）、大地图和镶嵌模式
  function closePopups() {
    if (!G || !G.map) return false;
    if (!(G.ui.left || G.ui.inv || G.pendingGem != null || G.bigMap)) return false;
    pendDrop(null); G.ui.left = null; G.ui.inv = false; G.pendingGem = null; G.bigMap = false; renderPanels(); return true;
  }
  // 菜单、操作说明：点框外空白处关闭
  $('menu').addEventListener('click', e => { if (e.target.id === 'menu' && G && G.paused) toggleMenu(); });
  $('help').addEventListener('click', e => { if (e.target.id === 'help') $('help').classList.remove('show'); });
  // ---------- 游戏画面上的手指 ----------
  cv.addEventListener('touchstart', e => {
    e.preventDefault(); tSel(null);
    if (!G || !G.map || G.paused) return;
    for (const t of e.changedTouches) {
      if (TCH.move) {
        const a = findT(e.touches, TCH.move.id);
        if (a && !TCH.pinch) {
          TCH.pinch = { b: t.identifier, d0: Math.hypot(a.clientX - t.clientX, a.clientY - t.clientY) || 1, z0: R.z };
          TCH.move.pinch = true; mouse.l = false;
          const pa = G.p.act; if (pa && (pa.k === 'move' || pa.k === 'attack')) { pa.hold = false; if (pa.k === 'move') { G.p.act = null; G.p.path = null; } }
        }
        continue;
      }
      TCH.move = { id: t.identifier };
      mouse.x = t.clientX; mouse.y = t.clientY;
      if (G.p.dead) continue;
      if (hudClick(mouse.x, mouse.y)) { TCH.move.hud = true; continue; }
      if (closePopups()) { TCH.move.hud = true; continue; } // 有弹框时点空白处：只关闭弹框，不移动
      if (TCH.cast) continue;
      mouse.l = true; mouse.shift = false; _uh(); fuzzyPick(); leftDown();
    }
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    e.preventDefault();
    if (!TCH.move) return;
    const a = findT(e.touches, TCH.move.id);
    if (TCH.pinch) { const b = findT(e.touches, TCH.pinch.b); if (a && b) R.z = clamp(TCH.pinch.z0 * Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) / TCH.pinch.d0, 0.8, 1.8); return; }
    if (a && !TCH.move.hud && !TCH.cast) { mouse.x = a.clientX; mouse.y = a.clientY; }
  }, { passive: false });
  function cvEnd(e) {
    e.preventDefault();
    for (const t of e.changedTouches) {
      if (TCH.pinch && t.identifier === TCH.pinch.b) TCH.pinch = null;
      if (TCH.move && t.identifier === TCH.move.id) {
        if (TCH.pinch) TCH.pinch = null;
        clearTimeout(TCH.barLP);
        TCH.move = null;
        if (!TCH.atk) { mouse.l = false; if (G && G.p && G.p.act) G.p.act.hold = false; }
      }
    }
  }
  cv.addEventListener('touchend', cvEnd, { passive: false });
  cv.addEventListener('touchcancel', cvEnd, { passive: false });

  // ---------- 施放 / 攻击按钮 ----------
  tCast.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); tSel(null); closePopups();
    if (!live() || TCH.cast) return;
    if (!G.p.rskill || !skLvl(G.p.rskill)) { addMsg('还没有可施放的技能：打开“技能”面板学习，点主动技能设为当前技能', '#aaa'); return; }
    const t = e.changedTouches[0], r = tCast.getBoundingClientRect();
    TCH.cast = { id: t.identifier, cx: r.left + r.width / 2, cy: r.top + r.height / 2, dx: 0, dy: 0, drag: false }; press(tCast, 14);
    tCast.classList.add('on');
    mouse.r = true; updateHover(); setSkillAct(mouseW());
  }, { passive: false });
  tCast.addEventListener('touchmove', e => {
    e.preventDefault(); const c = TCH.cast; if (!c) return;
    const t = findT(e.changedTouches, c.id); if (!t) return;
    c.dx = t.clientX - c.cx; c.dy = t.clientY - c.cy;
    if (Math.hypot(c.dx, c.dy) > 30) c.drag = true;
  }, { passive: false });
  function castEnd(e) {
    e.preventDefault(); const c = TCH.cast; if (!c || !findT(e.changedTouches, c.id)) return;
    TCH.cast = null; mouse.r = false; tCast.classList.remove('on'); release(tCast);
    if (moveHeld()) { const a = findT(e.touches, TCH.move.id); if (a) { mouse.x = a.clientX; mouse.y = a.clientY; } }
  }
  tCast.addEventListener('touchend', castEnd, { passive: false });
  tCast.addEventListener('touchcancel', castEnd, { passive: false });

  tAtk.addEventListener('touchstart', e => {
    e.preventDefault(); e.stopPropagation(); tSel(null); closePopups();
    if (!live()) return;
    TCH.atk = true; mouse.l = true; tAtk.classList.add('on'); press(tAtk, 12);
    const m = autoTarget(); if (m) { G.p.act = { k: 'attack', m, hold: true }; G.p.path = null; }
    else addMsg('附近没有敌人', '#aaa');
  }, { passive: false });
  function atkEnd(e) {
    e.preventDefault(); if (!TCH.atk) return;
    TCH.atk = false; tAtk.classList.remove('on'); release(tAtk);
    if (!moveHeld()) { mouse.l = false; if (G && G.p && G.p.act) G.p.act.hold = false; }
  }
  tAtk.addEventListener('touchend', atkEnd, { passive: false });
  tAtk.addEventListener('touchcancel', atkEnd, { passive: false });

  pad.addEventListener('touchstart', e => {
    const b = e.target.closest('.ts'); if (!b) return;
    e.preventDefault(); tSel(null);
    if (!G || !G.map || G.paused) return;
    const k = b.dataset.t; press(b, 10);
    if (k === 'tp') { if (!G.p.dead) townPortal(); }
    else if (k === 'merc') toggleLeft('merc');
    else if (k === 'alt') { TCH.alt = !TCH.alt; keys.Alt = TCH.alt; b.classList.toggle('on', TCH.alt); addMsg('显示全部地面物品：' + (TCH.alt ? '开' : '关'), '#ffd060'); }
  }, { passive: false });

  // ---------- 面板：点选物品 → 详情 + 操作按钮 ----------
  function actsFor(loc) {
    const p = G.p, [a] = loc.split(':'), L = G.ui.left && G.ui.left.kind, it = getLoc(loc); if (!it) return [];
    if (a === 'inv') {
      if (L === 'merc' && it.kind === 'eq' && p.merc) return [['l', '给佣兵装备']];
      const l = it.kind === 'gem' ? '镶嵌' : it.kind === 'eq' ? '装备' : null, out = l ? [['l', l]] : [];
      if (L === 'shop' && !it.locked) out.push(['r', `出售（${sellPrice(it)} 金币）`]);
      else if (L === 'stash') out.push(['r', '存入储物箱']);
      else if (L === 'smith' && it.kind === 'eq') out.push(['r', ({ socket: '打孔', unsocket: '拆除宝石', reroll: '洗练' }[G.smithMode])]);
      return out;
    }
    if (a === 'eq') { const out = [['l', '卸下']]; if (L === 'smith') out.push(['r', ({ socket: '打孔', unsocket: '拆除宝石', reroll: '洗练' }[G.smithMode])]); return out; }
    if (a === 'merc') return [['l', '卸下']];
    if (a === 'stash') return [['l', '取出']];
    if (a === 'shop') return [['l', `购买（${buyPrice(it)} 金币）`]];
    return [['l', '使用']];
  }
  function tSel(loc, el) {
    TCH.sel = loc || null; const tip = $('tip');
    if (!loc) { if (tip.classList.contains('tact') || TCH.lp) { hideTip(); tip.classList.remove('tact'); TCH.lp = null; } return; }
    const it = getLoc(loc); let html = itemTipHTML(it, loc.startsWith('shop') ? 'buy' : '');
    if (it.kind === 'eq' && !loc.startsWith('eq')) {
      const cur = cmpCur(it); html = cur ? compareHTML(it, cur, loc.startsWith('shop') ? 'buy' : '') : `<div class="tipcol">${html}</div>`;
    } else html = `<div class="tipcol">${html}</div>`;
    const acts = actsFor(loc).concat(/^(inv|stash|eq):/.test(loc) ? [['k', it.locked ? '解锁' : '锁定']] : []).map(([k, n]) => `<button class="btn${k === 'l' ? ' gold' : ''}" data-tact="${k}">${n}</button>`).join('');
    html += `<div class="tacts">${acts}<button class="btn" data-tact="x">关闭</button></div>`;
    const r = el.getBoundingClientRect(); tip.classList.add('tact'); showTip(html, r.right - 10, r.top);
  }
  // 长按：显示说明（属性加点、技能等的悬停提示）
  addEventListener('touchstart', e => {
    clearTimeout(TCH.lpT); const t = e.touches[0]; if (!t || e.touches.length > 1) return;
    const el = e.target.closest && e.target.closest('[data-tip]'); if (!el || !G || !G.map) return;
    const x = t.clientX, y = t.clientY; TCH.lpXY = [x, y];
    TCH.lpT = setTimeout(() => { TCH.sel = null; $('tip').classList.remove('tact'); showTip(el.dataset.tip, x, y); TCH.lp = el; TCH.noClick = performance.now(); }, 420);
  }, { capture: true, passive: true });
  addEventListener('touchmove', e => { const t = e.touches[0]; if (TCH.lpXY && t && Math.hypot(t.clientX - TCH.lpXY[0], t.clientY - TCH.lpXY[1]) > 10) clearTimeout(TCH.lpT); }, { capture: true, passive: true });
  addEventListener('touchend', () => clearTimeout(TCH.lpT), { capture: true, passive: true });
  // 触屏不需要悬停提示（模拟出来的鼠标移动会误触发）
  addEventListener('mousemove', e => { if (e.target !== cv) e.stopPropagation(); }, true);
  addEventListener('click', e => {
    if (e.target === hapL || e.target.parentNode === hapL) { e.stopPropagation(); return; } // 震动用的隐藏开关
    if (!G || !G.map) return;
    if (performance.now() - TCH.noClick < 700) { e.stopPropagation(); e.preventDefault(); TCH.noClick = 0; return; }
    const ta = e.target.closest && e.target.closest('[data-tact]');
    if (ta) {
      e.stopPropagation(); e.preventDefault(); const loc = TCH.sel;
      if (loc && ta.dataset.tact === 'r' && dangerMsg(loc, true) && !ta.dataset.armed) { armOK(loc, true); ta.dataset.armed = 1; ta.textContent = '再点一次确认'; ta.classList.add('warn'); return; }
      tSel(null);
      if (loc && ta.dataset.tact === 'k') { toggleLock(loc); return; }
      if (loc && ta.dataset.tact !== 'x') clickLoc(loc, ta.dataset.tact === 'r');
      return;
    }
    const el = e.target.closest && e.target.closest('[data-loc]');
    if (el) {
      const loc = el.dataset.loc;
      if (G.pendingGem != null || !getLoc(loc) || TCH.sel === loc) { tSel(null); return; } // 镶嵌目标 / 第二次点击：直接执行默认操作
      e.stopPropagation(); e.preventDefault(); tSel(loc, el); return;
    }
    if (!(e.target.closest && e.target.closest('#tip'))) tSel(null);
  }, true);

  // ---------- 每帧：按钮状态 ----------
  function tick() {
    const on = !!(G && G.map && $('title').classList.contains('hidden'));
    if (on !== TCH.shown) { pad.style.display = on ? '' : 'none'; TCH.shown = on; if (!on) { TCH.cast = TCH.move = TCH.pinch = TCH.joy = null; TCH.atk = false; tJoy.classList.remove('on'); tKnob.style.transform = ''; } }
    if (on && G.p) {
      const p = G.p, id = p.rskill, sk = id && SKILLS[id], l = id ? skLvl(id) : 0, key = id + '|' + l;
      if (key !== TCH.key) {
        TCH.key = key; const b = tCast.querySelector('b'), n = tCast.querySelector('i');
        if (sk && l) { const ec = sk.color || ELEM[sk.elem || 'phys'].c; b.textContent = sk.icon; tCast.style.setProperty('--ec', ec); n.textContent = sk.n; tCast.classList.remove('off'); }
        else { b.textContent = '✦'; tCast.style.setProperty('--ec', '#6a5a40'); n.textContent = '施放'; tCast.classList.add('off'); }
      }
      const cd = id && sk && sk.cd ? (p.cd[id] || 0) / sk.cd : 0;
      const hh = Math.round(Math.max(0, Math.min(1, cd)) * 100), nm = !!(sk && l && p.mana < skMana(sk, l));
      if (hh !== TCH.cdH) { TCH.cdH = hh; tCast.querySelector('s').style.height = hh + '%'; }
      if (nm !== TCH.nm) { TCH.nm = nm; tCast.classList.toggle('nomana', nm); }
      if (TCH.alt) keys.Alt = true;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
