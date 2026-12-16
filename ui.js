'use strict';
// ================= 灰烬国度 · 渲染 / 输入 / 界面 =================
const keys = {};
const mouse = { x: 0, y: 0, l: false, r: false, shift: false };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- 通用 ----------
function addMsg(s, c) {
  const log = $('log'); const el = document.createElement('div');
  el.textContent = s; el.style.color = c || '#ddd'; log.appendChild(el);
  while (log.children.length > 7) log.removeChild(log.firstChild);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 1000); }, 6000);
}
function banner(t, sub) { if (G) G.banner = { t, sub, time: 3 }; }
function mouseW() { return unIso(mouse.x, mouse.y); }

// ================= 主循环 =================
let lastT = performance.now();
function overlayOpen() { for (const id of ['guide', 'keys', 'help']) { const e = $(id); if (e && e.classList.contains('show')) return true; } return false; }
function loop(now) {
  if (OPTS.fps === 30 && now - lastT < 28) { requestAnimationFrame(loop); return; } // 省电模式：约 30 帧
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (G && G.map && !G.paused && !overlayOpen()) { let sdt = dt; if (G.hitStop > 0) { G.hitStop -= dt; sdt = dt * 0.08; } try { update(sdt); } catch (e) { console.error(e); } }
  try { render(); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
function bgSave() { if (G && G.map && G.p) { try { saveGame(); } catch (e) {} } }
document.addEventListener('visibilitychange', () => {
  if (document.hidden) bgSave();
  else { if (typeof audResume === 'function') audResume(); if (navigator.serviceWorker) navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => {}); }
});
addEventListener('pagehide', bgSave);
addEventListener('pageshow', () => { if (typeof audResume === 'function') audResume(); });
// 离线缓存 + 新版本提示（仅网页服务器上；本地文件打开时不启用）
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) return; // 第一次安装，不是更新
    if (!G || !G.map) location.reload();
    else { window.__updReady = true; addMsg('游戏有新版本：回到主菜单（Esc → 返回标题）或重新打开游戏即可更新', '#80ff80'); }
  });
}

// 金币自动拾取：落地后玩家靠近就弹起、旋转着飞向玩家，碰到时拾取并闪一下
const GOLD_MAG_R = 80, GOLD_FLY_T = 0.34;
function magnetGold(dt) {
  const p = G.p; if (!p || p.dead) return;
  for (const gi of G.items) {
    if (gi.dead || !(gi.gold || gi.pot || (gi.it && (gi.mag || autoLootOK(gi))))) continue;
    if (!gi.mag) {
      if (gi.pot && p.pots[gi.pot] >= 20) continue; // 药水已满就留在地上
      if (gi.it && invFree() < 0) continue;
      if (gi.born == null || R.t - gi.born < 0.42) continue; // 等掉落动画落地
      if (Math.hypot(gi.x - p.x, gi.y - p.y) > GOLD_MAG_R + p.r) continue;
      gi.mag = { t: 0, sx: gi.x, sy: gi.y };
    }
    const M = gi.mag; M.t += dt;
    const k = Math.min(1, M.t / GOLD_FLY_T), e = k * k * (3 - 2 * k);
    gi.x = M.sx + (p.x - M.sx) * e; gi.y = M.sy + (p.y - M.sy) * e; M.h = Math.sin(k * Math.PI) * 20 + k * 14; // 弹起的高度，最后落在玩家腰间
    if (k >= 1) {
      if (gi.pot && p.pots[gi.pot] >= 20) { gi.mag = null; continue; }
      if (gi.it && invFree() < 0) { gi.mag = null; gi.noAuto = 1; continue; }
      pickup(gi);
      G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 4, maxR: 18, t: 0.25, life: 0.25, c: '#ffd860', w: 2 });
      G.fx.push({ type: 'spark', x: p.x, y: p.y, t: 0.2, life: 0.2, c: '#ffe070' });
    }
  }
}
// 自动喝药：生命低于设定比例时喝治疗药水（没有就喝恢复药水），正在回血时不重复喝
function autoPot(dt) {
  const p = G.p, th = OPTS.autoHp || 0; G.autoPotT = Math.max(0, (G.autoPotT || 0) - dt);
  if (!th || p.dead || G.autoPotT > 0 || !G.zone || G.zone.zi < 0 || p.hp >= p.d.maxLife * th / 100) return;
  if (p.pots.hp && !p.hpPot) { drinkPot('hp'); G.autoPotT = 1; }
  else if (p.pots.rj && (!p.hpPot || p.hp < p.d.maxLife * th / 200)) { drinkPot('rj'); G.autoPotT = 1.5; }
}
function update(dt) {
  const p = G.p;
  G.time += dt;
  if (G.noManaT > 0) G.noManaT -= dt;
  if (G.banner) { G.banner.time -= dt; if (G.banner.time <= 0) G.banner = null; }
  G.cam.x = p.x - VW / 2; G.cam.y = p.y - (VH / 2 - 40);
  updateHover();
  handleHeld(dt);
  updatePlayer(dt);
  magnetGold(dt); autoPot(dt);
  G.cam.x = p.x - VW / 2; G.cam.y = p.y - (VH / 2 - 40);
  updateFlow();
  for (const m of G.mobs) if (!m.dead && Math.abs(m.x - p.x) < 1400 && Math.abs(m.y - p.y) < 1400) updateMob(m, dt);
  separate();
  mercTick();
  G.allyHit = 1; try { for (const a of G.allies) if (!a.dead) updateAlly(a, dt); } finally { G.allyHit = 0; }
  G.allies = G.allies.filter(a => !a.dead);
  updateProjs(dt);
  // 地面效果
  for (const g of G.grounds) {
    g.t -= dt; g.tt -= dt;
    if (g.side === 'm' && g.src && g.src.dead) g.t = Math.min(g.t, 0.5);
    if (g.follow) { g.x = p.x; g.y = p.y; }
    if (g.tt <= 0) {
      g.tt = g.tick;
      if (g.side === 'm') { if (!p.dead && Math.hypot(p.x - g.x, p.y - g.y) < g.r + p.r * 0.5) hurtPlayer(g.dmgFn(), g.src); for (const al of G.allies) if (Math.hypot(al.x - g.x, al.y - g.y) < g.r) hurtAlly(al, sumDmg(g.dmgFn(), al.res)); continue; }
      for (const m of G.mobs) if (!m.dead && Math.hypot(m.x - g.x, m.y - g.y) < g.r + m.r) hurtMob(m, g.dmgFn(), { chill: g.chill, noLeech: g.kind !== 'rain', poisonDur: 1 });
    }
  }
  G.grounds = G.grounds.filter(g => g.t > 0);
  // 延迟爆炸
  for (const d of G.delayed) {
    d.t -= dt;
    if (d.t <= 0) {
      d.done = true;
      G.fx.push({ type: 'boom', x: d.x, y: d.y, r: d.r, t: 0.45, life: 0.45, c: d.c || '#ff6020' });
      if (d.side === 'p') {
        for (const m of G.mobs) if (!m.dead && Math.hypot(m.x - d.x, m.y - d.y) < d.r + m.r) hurtMob(m, d.dmg, { noLeech: true });
        if (d.burn) G.grounds.push({ x: d.x, y: d.y, r: d.r * 0.8, t: d.burn.dur, max: d.burn.dur, tick: 0.5, tt: 0.5, side: 'p', c: '#ff6020', kind: 'fire', dmgFn: () => ({ fire: d.burn.dmg / 6 }) });
      } else {
        if (!p.dead && Math.hypot(p.x - d.x, p.y - d.y) < d.r + p.r) hurtPlayer(d.dmg, d.src);
        if (d.pool && !(d.src && d.src.dead)) G.grounds.push(d.pool);
        for (const a of G.allies) if (Math.hypot(a.x - d.x, a.y - d.y) < d.r) hurtAlly(a, sumDmg(d.dmg, a.res));
      }
    }
  }
  G.delayed = G.delayed.filter(d => !d.done);
  // 哨塔
  for (const t of G.traps) {
    t.t -= dt;
    if (t.t <= 0) {
      const m = nearestMob(t.x, t.y, 420);
      if (m && los(t, m) && Math.hypot(m.x - t.x, m.y - t.y) < m.r + 26) { t.t = t.interval; t.shots--; hurtMob(m, t.dmgFn(), {}); G.fx.push({ type: 'spark', x: m.x, y: m.y, t: 0.2, life: 0.2, c: '#ffff70' }); }
      else if (m && los(t, m)) { t.t = t.interval; t.shots--; addProj({ x: t.x, y: t.y, a: Math.atan2(m.y - t.y, m.x - t.x), speed: 700, side: 'p', dmg: t.dmgFn(), r: 5, color: '#ffff70', life: 1, kind: 'orb' }); }
      else t.t = 0.15;
    }
  }
  G.traps = G.traps.filter(t => t.shots > 0);
  for (const c of G.corpses) c.t -= dt;
  G.corpses = G.corpses.filter(c => c.t > 0);
  if (G.corpses.length > 60) G.corpses.splice(0, G.corpses.length - 60);
  for (const f of G.fx) { f.t -= dt; if (f.vx) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.93; f.vy *= 0.93; } }
  G.fx = G.fx.filter(f => f.t > 0);
  for (const t of G.texts) t.t -= dt;
  G.texts = G.texts.filter(t => t.t > 0);
  G.mobs = G.mobs.filter(m => !m.dead);
  G.items = G.items.filter(i => !i.dead);
  explore();
  G.saveT -= dt; if (G.saveT <= 0) { G.saveT = 45; saveGame(); }
  G.uiT = (G.uiT || 0) - dt;
  if (G.uiT <= 0 && G.ui.left && G.ui.left.kind === 'char') {
    G.uiT = 1; const L = $('left'), tip = $('tip');
    if (tip.classList.contains('hidden') && !G.pend) { const h = charHTML(); if (G.charH !== h) { G.charH = h; const st = L.scrollTop; L.innerHTML = h; L.scrollTop = st; } }
  }
}
function separate() {
  const ms = G.mobs; const p = G.p;
  for (let i = 0; i < ms.length; i++) {
    const a = ms[i]; if (a.dead || a.state === 'idle') continue;
    for (let j = i + 1; j < ms.length; j++) {
      const b = ms[j]; if (b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y; const rr = a.r + b.r;
      if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
      const d = Math.hypot(dx, dy) || 0.1;
      if (d < rr) { const push = (rr - d) / 2 * 0.5; moveEnt(a, -dx / d * push, -dy / d * push); moveEnt(b, dx / d * push, dy / d * push); }
    }
    // 不与玩家重叠
    const dx = p.x - a.x, dy = p.y - a.y; const d = Math.hypot(dx, dy) || 0.1; const rr = a.r + p.r - 2;
    if (d < rr) moveEnt(a, -dx / d * (rr - d), -dy / d * (rr - d));
  }
}
function explore() {
  const m = G.map, p = G.p; const tx = Math.floor(p.x / TILE), ty = Math.floor(p.y / TILE);
  if (m.lastEx === tx * 10000 + ty) return; m.lastEx = tx * 10000 + ty;
  const R = 11; const c = m.mmctx;
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (dx * dx + dy * dy > R * R) continue;
    const x = tx + dx, y = ty + dy; if (x < 0 || y < 0 || x >= m.w || y >= m.h) continue;
    const i = y * m.w + x; if (m.explored[i]) continue; m.explored[i] = 1;
    const v = m.t[i]; if (v === 0) c.fillStyle = 'rgba(96,84,66,0.55)'; else { let edge = false; for (const [ax, ay] of D4) { const q = x + ax, q2 = y + ay; if (q >= 0 && q2 >= 0 && q < m.w && q2 < m.h && m.t[q2 * m.w + q] === 0) { edge = true; break; } } if (!edge) continue; c.fillStyle = v === 2 ? '#b07a40' : '#e0d0a8'; }
    c.fillRect(x, y, 1, 1);
  }
}

// ================= 玩家更新 =================
function updatePlayer(dt) {
  const p = G.p; const d = p.d;
  if (p.dead) return;
  p.hp = Math.min(d.maxLife, p.hp + d.lifeRegen * dt);
  p.mana = Math.min(d.maxMana, p.mana + d.manaRegen * dt);
  if (p.hpPot) { p.hp = Math.min(d.maxLife, p.hp + p.hpPot.amt * dt / 2.5); p.hpPot.t -= dt; if (p.hpPot.t <= 0) p.hpPot = null; }
  if (p.mpPot) { p.mana = Math.min(d.maxMana, p.mana + p.mpPot.amt * dt / 2.5); p.mpPot.t -= dt; if (p.mpPot.t <= 0) p.mpPot = null; }
  if (p.poison) { p.hp -= p.poison.dps * dt; p.poison.t -= dt; if (p.poison.t <= 0) p.poison = null; if (p.hp <= 0) { playerDie(); return; } }
  if (p.slowT > 0) p.slowT -= dt;
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  let changed = false;
  for (const b of p.buffs) { b.t -= dt; if (b.t <= 0) changed = true; }
  if (changed) { p.buffs = p.buffs.filter(b => b.t > 0); recalc(); }
  for (const k in p.cd) p.cd[k] -= dt;
  p.atkT -= dt; if (p.swing > 0) p.swing -= dt; if (p.castAnim > 0) p.castAnim -= dt;
  if (p.shotQ && p.shotQ.length) { // 拉满弓后放箭
    for (const q of p.shotQ) { q.t -= dt; if (q.t > 0 || q.map !== G.map || p.dead) continue; if (q.fn) { q.fn(); continue; } p.hitN = (p.hitN || 0) + 1; const pr = q.pr; pr.x = p.x; pr.y = p.y; if (q.m && !q.m.dead) { pr.a = Math.atan2(q.m.y - p.y, q.m.x - p.x); p.face = pr.a; } addProj(pr); }
    p.shotQ = p.shotQ.filter(q => q.t > 0 && q.map === G.map);
  }
  if (p.stunT > 0) { p.stunT -= dt; return; }
  // 位移技能
  if (p.dash) {
    const D = p.dash; D.t -= dt;
    const moved = moveEnt(p, D.vx * dt, D.vy * dt);
    G.fx.push({ type: 'puff', x: p.x, y: p.y, vx: 0, vy: 0, t: 0.25, life: 0.25, c: '#ffe8a0' });
    for (const m of G.mobs) if (!m.dead && dist(m, p) < m.r + p.r + 8) {
      hurtMob(m, weaponHit(D.wMul), { stun: D.stun });
      G.fx.push({ type: 'boom', x: m.x, y: m.y, r: 40, t: 0.25, life: 0.25, c: '#ffe8a0' }); p.dash = null; break;
    }
    if (p.dash && (D.t <= 0 || !moved)) p.dash = null;
    return;
  }
  if (p.leap) {
    const L = p.leap; L.t += dt; const k = Math.min(1, L.t / L.dur);
    p.x = L.sx + (L.tx - L.sx) * k; p.y = L.sy + (L.ty - L.sy) * k; p.z = Math.sin(k * Math.PI) * 45;
    if (k >= 1) {
      p.z = 0; p.leap = null;
      G.fx.push({ type: 'ring', x: p.x, y: p.y, r: 10, maxR: L.r, t: 0.35, life: 0.35, c: '#d0a070', w: 6 });
      for (const m of G.mobs) if (!m.dead && dist(m, p) < L.r + m.r) hurtMob(m, weaponHit(L.wMul), { stun: L.stun });
    }
    return;
  }
  if (p.whirl) {
    const W = p.whirl; W.t -= dt; W.hitT -= dt; p.spin = (p.spin || 0) + dt * 22;
    moveEnt(p, W.vx * dt, W.vy * dt);
    if (W.hitT <= 0) { W.hitT = 0.2; for (const m of G.mobs) if (!m.dead && dist(m, p) < W.r + m.r) hurtMob(m, weaponHit(W.wMul)); }
    if (W.t <= 0) p.whirl = null;
    return;
  }
  // WASD 直接移动
  let mx = 0, my = 0;
  if (keys.KeyW) my--; if (keys.KeyS) my++; if (keys.KeyA) mx--; if (keys.KeyD) mx++;
  let jk = 1; // 触屏摇杆：屏幕方向，力度控制速度
  if (!mx && !my && typeof TCH !== 'undefined' && TCH.joy && TCH.joy.m > 0.18) { mx = TCH.joy.jx; my = TCH.joy.jy; jk = Math.min(1, 0.35 + TCH.joy.m); }
  { const wx = my + mx / 2, wy = my - mx / 2; mx = wx; my = wy; }
  if (mx || my) {
    const L = Math.hypot(mx, my); const sp = d.speed * (p.slowT > 0 ? 0.6 : 1) * dt * jk;
    if (p.act && (p.act.k === 'move' || p.act.k === 'interact' || p.act.k === 'pickup')) p.act = null;
    p.path = null;
    moveEnt(p, (mx / L) * sp, (my / L) * sp); p.face = Math.atan2(my, mx); p.walkT += dt;
    if (!p.act) return;
  }
  execAct(dt);
}
function followPath(dt) {
  const p = G.p; if (!p.path || !p.path.length) return false;
  const t = p.path[0]; const dx = t.x - p.x, dy = t.y - p.y; const L = Math.hypot(dx, dy);
  const sp = p.d.speed * (p.slowT > 0 ? 0.6 : 1) * dt;
  p.face = Math.atan2(dy, dx); p.walkT += dt;
  if (L <= sp) { moveEnt(p, dx, dy); p.path.shift(); }
  else if (!moveEnt(p, (dx / L) * sp, (dy / L) * sp)) { p.path = null; return false; }
  return !!(p.path && p.path.length);
}
function approach(o, dt) {
  const p = G.p;
  p.repathT -= dt;
  if (!p.path || !p.path.length || p.repathT <= 0) { p.path = findPath(p.x, p.y, o.x, o.y) || []; p.repathT = 0.3; }
  followPath(dt);
}
function execAct(dt) {
  const p = G.p, d = p.d, a = p.act; if (!a) return;
  if (a.k === 'move') {
    if (!p.path) p.path = findPath(p.x, p.y, a.x, a.y) || [];
    if (!followPath(dt)) { p.path = null; if (!a.hold || !mouse.l) p.act = null; }
    return;
  }
  if (a.k === 'attackHere') {
    if (p.atkT <= 0) {
      const w = mouseW(); let m = G.hoverMob;
      if (!d.ranged && (!m || dist(m, p) > p.r + m.r + 22)) {
        m = null; let bd = 1e9; const fa = Math.atan2(w.y - p.y, w.x - p.x);
        for (const mm of G.mobs) { if (mm.dead) continue; const dd = dist(mm, p); if (dd < p.r + mm.r + 22) { const da = Math.abs(((Math.atan2(mm.y - p.y, mm.x - p.x) - fa + 9.42) % 6.283) - 3.14); if (da < 1.2 && dd < bd) { bd = dd; m = mm; } } }
      }
      performAttack(null, 0, m, w.x, w.y); p.atkT = d.atkInterval;
    }
    if (!mouse.l) p.act = null;
    return;
  }
  const isAtkSkill = a.k === 'skill' && SKILLS[a.id].type === 'attack';
  if (a.k === 'attack' || isAtkSkill) {
    const sk = isAtkSkill ? SKILLS[a.id] : null; const l = sk ? skLvl(a.id) : 0;
    const m = a.m && !a.m.dead ? a.m : null;
    if (d.ranged) {
      if (!m && a.k === 'attack') { p.act = null; return; }
      if (m && (dist(p, m) > 650 || !los(p, m))) { approach(m, dt); return; }
      p.path = null;
      if (p.atkT <= 0) {
        if (sk && !payMana(sk, l)) { p.act = null; return; }
        performAttack(sk, l, m, a.x, a.y); p.atkT = d.atkInterval;
        if (!a.hold || (a.k === 'attack' ? !mouse.l : !mouse.r)) p.act = null;
      }
      return;
    }
    if (!m) { p.act = null; return; }
    if (dist(p, m) > p.r + m.r + 18) { approach(m, dt); return; }
    p.path = null; p.face = Math.atan2(m.y - p.y, m.x - p.x);
    if (p.atkT <= 0) {
      if (sk && !payMana(sk, l)) { p.act = null; return; }
      performAttack(sk, l, m); p.atkT = d.atkInterval;
      if (!a.hold || (a.k === 'attack' ? !mouse.l : !mouse.r)) p.act = null;
    }
    return;
  }
  if (a.k === 'skill') {
    p.path = null;
    if (p.atkT <= 0) {
      if (castSkill(a.id, a.x, a.y, a.m && !a.m.dead ? a.m : null)) p.atkT = d.castInterval;
      if (!mouse.r) p.act = null;
    }
    return;
  }
  if (a.k === 'interact' || a.k === 'pickup') {
    const o = a.o; if (o.dead) { p.act = null; return; }
    const R = a.k === 'pickup' ? 34 : p.r + o.r + 20;
    if (dist(p, o) <= R) { p.path = null; p.act = null; if (a.k === 'pickup') pickup(o); else interact(o); }
    else approach(o, dt);
  }
}

// ================= 输入 =================
function updateHover() {
  G.hoverMob = null; let bd = 1e9;
  for (const m of G.mobs) {
    if (m.dead || m.hidden) continue; const [sx, sy] = iso(m.x, m.y); const L = LOOK[m.kind]; const sc = (m.r / 12) * R.z * (L.scale || 1);
    const h = figHeight(L) * sc, w = Math.max(14, (L.t === 'human' || L.t === 'skel' || L.t === 'ghost' ? 10 : 18) * sc);
    if (mouse.x > sx - w && mouse.x < sx + w && mouse.y > sy - h - 4 && mouse.y < sy + 8) { const d = Math.abs(mouse.x - sx) + Math.abs(mouse.y - (sy - h / 2)); if (d < bd) { bd = d; G.hoverMob = m; } }
  }
  G.hoverLabel = null;
  for (const L of G.labels) if (mouse.x >= L.x && mouse.x <= L.x + L.w && mouse.y >= L.y && mouse.y <= L.y + L.h) { G.hoverLabel = L.gi; break; }
  const w = mouseW();
  if (!G.hoverLabel) for (const gi of G.items) if (!gi.mag && Math.hypot(gi.x - w.x, gi.y - w.y) < 16) { G.hoverLabel = gi; break; }
  G.hoverObj = null;
  for (const o of G.objs) { const [sx, sy] = iso(o.x, o.y); const up = (o.type === 'npc' ? 56 : o.type === 'tp' || o.type === 'bossportal' || o.type === 'abyssnext' ? 60 : o.type === 'exit' || o.type === 'back' ? 42 : 30) * R.z; if (Math.abs(mouse.x - sx) < (o.r + 12) * R.z && mouse.y > sy - up && mouse.y < sy + 14 * R.z) { G.hoverObj = o; break; } }
  if (G.hoverLabel) G.hoverMob = null;
}
function handleHeld(dt) {
  const p = G.p; if (p.dead) return;
  const w = mouseW();
  if (mouse.r) { setSkillAct(w); return; }
  if (mouse.l) {
    G.holdT = (G.holdT || 0) - dt; if (G.holdT > 0) return; G.holdT = 0.1;
    const a = p.act;
    if (a && (a.k === 'attackHere' || a.k === 'pickup' || a.k === 'interact')) return;
    if (a && a.k === 'attack' && a.m && !a.m.dead) return;
    if (G.hoverMob) { p.act = { k: 'attack', m: G.hoverMob, hold: true }; p.path = null; return; }
    if (!a || a.k !== 'move' || Math.hypot(a.x - w.x, a.y - w.y) > 24) { p.act = { k: 'move', x: w.x, y: w.y, hold: true }; p.path = null; }
  }
}
function setSkillAct(w) {
  const p = G.p; const id = p.rskill; if (!id || !skLvl(id)) return;
  const sk = SKILLS[id]; const prev = p.act;
  let m = G.hoverMob;
  if (!m && sk.type === 'attack' && prev && prev.k === 'skill' && prev.m && !prev.m.dead) m = prev.m;
  p.act = { k: 'skill', id, m, x: w.x, y: w.y, hold: true };
}
function leftDown() {
  const p = G.p; const w = mouseW();
  if (G.pendingGem != null) { G.pendingGem = null; addMsg('已取消镶嵌', '#aaa'); }
  if (mouse.shift) { p.act = { k: 'attackHere', hold: true }; return; }
  if (G.hoverLabel) { p.act = { k: 'pickup', o: G.hoverLabel }; p.path = null; return; }
  if (G.hoverMob) { p.act = { k: 'attack', m: G.hoverMob, hold: true }; p.path = null; return; }
  if (G.hoverObj) { p.act = { k: 'interact', o: G.hoverObj }; p.path = null; return; }
  p.act = { k: 'move', x: w.x, y: w.y, hold: true }; p.path = null;
  G.fx.push({ type: 'ring', x: w.x, y: w.y, r: 14, maxR: 3, t: 0.3, life: 0.3, c: '#d0b070', w: 2 });
}
cv.addEventListener('mousedown', e => {
  e.preventDefault();
  if (!G || !G.map || G.paused) return;
  mouse.x = e.clientX; mouse.y = e.clientY;
  if (G.p.dead) return;
  if (e.button === 0) {
    if (hudClick(e.clientX, e.clientY)) return;
    mouse.l = true; mouse.shift = e.shiftKey; updateHover(); leftDown();
  } else if (e.button === 2) {
    mouse.r = true; updateHover(); setSkillAct(mouseW());
  }
});
addEventListener('mouseup', e => {
  if (e.button === 0) { mouse.l = false; if (G && G.p && G.p.act) G.p.act.hold = false; }
  if (e.button === 2) mouse.r = false;
});
cv.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => { e.preventDefault(); R.z = clamp(R.z * (e.deltaY > 0 ? 0.92 : 1.08), 0.8, 1.8); }, { passive: false });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mouse.l = mouse.r = false; });
addEventListener('keydown', e => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  if (e.code === 'Tab' || e.key === 'Alt') e.preventDefault();
  if (e.code === 'F1' || e.code === 'Slash') { e.preventDefault(); toggleKeys(); return; }
  if (!G || !G.map) return;
  keys[e.code] = true; if (e.key === 'Alt') keys.Alt = true;
  if (e.code === 'Escape') {
    if ($('keys').classList.contains('show')) { $('keys').classList.remove('show'); return; }
    if ($('help').classList.contains('show')) { $('help').classList.remove('show'); return; }
    if (G.ui.left || G.ui.inv) { pendDrop(null); G.ui.left = null; G.ui.inv = false; G.pendingGem = null; renderPanels(); }
    else toggleMenu();
    return;
  }
  if (G.paused || G.p.dead) return;
  if (overlayOpen() && e.code !== 'KeyH') { keys[e.code] = false; return; }
  if (e.code === 'Tab' || e.code === 'KeyM') G.bigMap = !G.bigMap;
  const dg = /^Digit([1-6])$/.exec(e.code);
  if (dg) {
    const i = +dg[1] - 1, p = G.p, hv = window.__hoverSk;
    if (hv && p.skills[hv] && SKILLS[hv].type !== 'passive' && G.ui.left && G.ui.left.kind === 'skills') { const j = p.bar.indexOf(hv); if (j >= 0) p.bar[j] = null; p.bar[i] = hv; addMsg(`${SKILLS[hv].n} 绑定到快捷键 ${i + 1}`, '#ffd060'); renderPanels(); }
    else { const id = p.bar && p.bar[i]; if (id && p.skills[id]) { p.rskill = id; refreshUI(); } else addMsg('该快捷键未绑定技能（按 K 打开技能面板，悬停技能后按数字键绑定）', '#aaa'); }
  }
  if (e.code === 'KeyI' || e.code === 'KeyB') { G.ui.inv = !G.ui.inv; renderPanels(); }
  if (e.code === 'KeyC') toggleLeft('char');
  if (e.code === 'KeyK') toggleLeft('skills');
  if (e.code === 'KeyJ') toggleLeft('quests');
  if (e.code === 'KeyY') toggleLeft('ach');
  if (e.code === 'KeyT') townPortal();
  if (e.code === 'KeyO') toggleLeft('merc');
  if (e.code === 'KeyQ') drinkPot('hp');
  if (e.code === 'KeyE') drinkPot('mp');
  if (e.code === 'KeyR') drinkPot('rj');
  if (e.code === 'KeyH') $('help').classList.toggle('show');
  if (e.code === 'KeyN') setDmgNum(!OPTS.dmgNum);
  if (e.code === 'KeyL' && window.__hoverLoc && /^(inv|stash|eq):/.test(window.__hoverLoc)) { toggleLock(window.__hoverLoc); hideTip(); }
  if (e.code === 'Space') { G.ui.left = null; G.ui.inv = false; renderPanels(); }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.key === 'Alt') keys.Alt = false; });

// ================= 渲染 =================
function render() {
  screenT(ctx);
  if (!G || !G.map) { drawTitleBg(); audioTick(); return; }
  drawWorld();
  drawMobBars();
  drawTexts();
  drawLabels();
  drawLowWarn();
  drawHUDSafe();
  try { audioTick(); } catch (e) { console.error(e); }
}
// 刘海 / 灵动岛：世界画面铺满屏幕，HUD 画在左右安全区之内
let HUD_X = 0;
function drawHUDSafe() {
  const S = window.__safe ? window.__safe() : null, sl = S ? S.l : 0, sr = S ? S.r : 0;
  if (!sl && !sr) { HUD_X = 0; drawHUD(); return; }
  const vw = VW; HUD_X = sl; VW = vw - sl - sr;
  ctx.save(); ctx.translate(sl, 0);
  try { drawHUD(); } finally { ctx.restore(); VW = vw; HUD_X = 0; }
  for (const b of G.hud) b.x += sl;
  // 底栏延伸到屏幕边缘
  const bg = R.hudBg; if (bg) { const sx = Math.round(bg.width * 0.3); if (sl) ctx.drawImage(bg, sx, 0, 60, bg.height, 0, VH - bg.height, sl, bg.height); if (sr) ctx.drawImage(bg, sx, 0, 60, bg.height, vw - sr, VH - bg.height, sr, bg.height); }
}
// 血量 / 法力过低：画面四周泛红（心跳般脉动，越低越明显、越快）/ 泛蓝（缓慢呼吸）
function drawLowWarn() {
  const p = G.p, d = p.d, dt = R.dt || 0.016;
  const hf = p.dead ? 1 : p.hp / Math.max(1, d.maxLife), mf = p.dead ? 1 : p.mana / Math.max(1, d.maxMana);
  const th = clamp((0.35 - hf) / 0.25, 0, 1), tm = clamp((0.2 - mf) / 0.12, 0, 1);
  G.warnH = (G.warnH || 0) + (th - (G.warnH || 0)) * Math.min(1, dt * 4); // 平滑淡入淡出
  G.warnM = (G.warnM || 0) + (tm - (G.warnM || 0)) * Math.min(1, dt * 4);
  if (G.warnH < 0.01 && G.warnM < 0.01) return;
  ctx.save(); ctx.setTransform(1, 0, 0, VH / VW, 0, 0); // 按屏幕比例拉成椭圆
  const edge = (rgb, a) => { const g = ctx.createRadialGradient(VW / 2, VW / 2, VW * 0.3, VW / 2, VW / 2, VW * 0.7); g.addColorStop(0, 'rgba(' + rgb + ',0)'); g.addColorStop(0.5, 'rgba(' + rgb + ',' + (a * 0.5).toFixed(3) + ')'); g.addColorStop(1, 'rgba(' + rgb + ',' + a.toFixed(3) + ')'); ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VW); };
  if (G.warnM > 0.01) edge('40,90,255', G.warnM * (0.34 + 0.1 * Math.sin(R.t * 2.2)));
  if (G.warnH > 0.01) {
    const rate = 1.1 + G.warnH * 1.1, ph = (R.t * rate) % 1; // 心跳：一强一弱两下
    const beat = Math.exp(-Math.pow((ph - 0.08) / 0.07, 2)) + 0.6 * Math.exp(-Math.pow((ph - 0.3) / 0.07, 2));
    edge('215,15,10', G.warnH * (0.3 + 0.2 * G.warnH) * (0.7 + 0.45 * beat));
  }
  ctx.restore();
}
function mobH(m) { const L = LOOK[m.kind]; return figHeight(L) * (m.r / 12) * R.z * (L.scale || 1); }
// 精英头顶图标：勇士 = 蓝色菱形，金色头目 = 金冠，首领 = 红色骷髅
function eliteIcon(kind, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.scale(1.35, 1.35); ctx.lineJoin = 'round';
  const fillOut = (fill) => { ctx.strokeStyle = '#000'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fillStyle = fill; ctx.fill(); };
  if (kind === 1) { ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(4, 0); ctx.lineTo(0, 5); ctx.lineTo(-4, 0); ctx.closePath(); fillOut(lg(ctx, 0, -5, 0, 5, ['#c8d8ff', '#5878ff', '#2030a0'])); }
  else if (kind === 2) { ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-6, -2); ctx.lineTo(-3, 1); ctx.lineTo(0, -5); ctx.lineTo(3, 1); ctx.lineTo(6, -2); ctx.lineTo(6, 4); ctx.closePath(); fillOut(lg(ctx, 0, -5, 0, 4, ['#fff4b0', '#f0c040', '#a06810'])); ctx.fillStyle = '#ff4040'; ctx.fillRect(-1, 1, 2, 2); }
  else { ctx.beginPath(); ctx.arc(0, -1, 5, 0, 6.283); ctx.rect(-3, 2, 6, 3.5); fillOut('#f0e4d0'); ctx.fillStyle = '#c01010'; ctx.beginPath(); ctx.arc(-2, -1, 1.5, 0, 6.283); ctx.arc(2, -1, 1.5, 0, 6.283); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(-1.5, 3, 1, 2); ctx.fillRect(0.5, 3, 1, 2); }
  ctx.restore();
}
const ELITE_COL = { 1: ['#6a8cff', '#2a3a90'], 2: ['#e8b840', '#7a5810'], 3: ['#ff4028', '#801008'] };
function drawMobBars() {
  for (const m of G.mobs) {
    const el = m.elite;
    if (m.hidden) continue; // 隐身的潜伏者不暴露
    if (!el && (m === G.hoverMob || m.hp >= m.maxhp)) continue;
    const [sx, sy] = iso(m.x, m.y); if (sx < -60 || sx > VW + 60 || sy < -60 || sy > VH + 60) continue;
    const boss = el === 3, w = boss ? 66 : el === 2 ? 48 : el === 1 ? 40 : 28, bh = boss ? 5 : el ? 4 : 3, y = Math.round(sy - mobH(m) - (boss ? 14 : 10)), x0 = Math.round(sx - w / 2);
    const f = Math.max(0, m.hp / m.maxhp);
    if (!el) {
      ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(x0 - 1, y - 1, w + 2, 5);
      ctx.fillStyle = '#c02020'; ctx.fillRect(x0, y, w * f, 3); continue;
    }
    const [c1, c2] = ELITE_COL[el];
    ctx.fillStyle = 'rgba(0,0,0,.8)'; ctx.fillRect(x0 - 2, y - 2, w + 4, bh + 4);
    ctx.strokeStyle = c1; ctx.lineWidth = 1; ctx.strokeRect(x0 - 1.5, y - 1.5, w + 3, bh + 3);
    ctx.fillStyle = lg(ctx, 0, y, 0, y + bh, [c1, c2]); ctx.fillRect(x0, y, w * f, bh);
    eliteIcon(el, x0 - 11, y + bh / 2);
    if (el >= 2 && m !== G.hoverMob) { // 金色头目与首领常显名字
      ctx.font = 'bold ' + (boss ? 13 : 11) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 3; ctx.strokeText(m.n, sx, y - 5); ctx.fillStyle = boss ? '#ff8060' : '#f0c858'; ctx.fillText(m.n, sx, y - 5);
    }
  }
  for (const a of G.allies) {
    const [sx, sy] = iso(a.x, a.y); const w = 24, y = sy - (a.r / 12) * R.z * (a.kind === 'wolf' || a.kind === 'bear' ? 32 : 56);
    ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(sx - w / 2 - 1, y - 1, w + 2, 5); ctx.fillStyle = '#40d040'; ctx.fillRect(sx - w / 2, y, w * Math.max(0, a.hp / a.maxhp), 3);
  }
}
function drawTexts() {
  ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  // 普通文字先画，暴击压在最上层
  const list = G.texts.slice().sort((a, b) => (a.crit ? 1 : 0) - (b.crit ? 1 : 0) || (a.sz || 14) - (b.sz || 14));
  for (const t of list) {
    const [sx, sy] = iso(t.x, t.y); const k = t.t / t.life, age = t.life - t.t;
    ctx.globalAlpha = Math.min(1, k * 1.5);
    let sz = t.sz || 14, yy = sy - 34 * R.z - (1 - k) * 26, xx = sx;
    if (t.dmg) {
      // 弹出：先放大再回落
      const pop = t.crit ? 0.16 : 0.1;
      if (age < pop) sz *= 1 + (t.crit ? 0.8 : 0.35) * (1 - age / pop);
      if (t.crit) { yy = sy - 34 * R.z - Math.min(1, age / 0.25) * 18 - Math.max(0, age - 0.6) * 30; if (age < 0.2) xx += rnd(-2, 2); }
    }
    ctx.font = 'bold ' + Math.round(sz) + 'px ' + FONT;
    if (t.crit) {
      ctx.save(); const ga = ctx.globalAlpha;
      ctx.globalAlpha = ga * 0.22; ctx.lineWidth = 13; ctx.strokeStyle = '#ff6000'; ctx.strokeText(t.s, xx, yy);
      ctx.globalAlpha = ga * 0.4; ctx.lineWidth = 8; ctx.strokeText(t.s, xx, yy); ctx.globalAlpha = ga;
      ctx.lineWidth = 4; ctx.strokeStyle = '#4a0c00'; ctx.strokeText(t.s, xx, yy);
      const g = ctx.createLinearGradient(0, yy - sz, 0, yy); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffd000'); g.addColorStop(1, '#ff7a00');
      ctx.fillStyle = g; ctx.fillText(t.s, xx, yy); ctx.restore();
      ctx.font = 'bold 11px ' + FONT; ctx.fillStyle = '#000'; ctx.fillText('暴击', xx + 1, yy - sz * 0.95 + 1); ctx.fillStyle = '#ffb040'; ctx.fillText('暴击', xx, yy - sz * 0.95);
    } else if (sz >= 18) {
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(t.s, xx, yy); ctx.fillStyle = t.c; ctx.fillText(t.s, xx, yy);
    } else {
      ctx.fillStyle = '#000'; ctx.fillText(t.s, xx + 1, yy + 1); ctx.fillStyle = t.c; ctx.fillText(t.s, xx, yy);
    }
  }
  ctx.globalAlpha = 1;
}
function drawLootBeams() {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const gi of G.items) {
    const it = gi.it; const hiR = it && it.rune && RUNE_ORDER.indexOf(it.gem) >= 8; if (!it || !(hiR || it.rarity === 'rare' || it.rarity === 'set' || it.rarity === 'unique')) continue;
    const [sx, sy] = iso(gi.x, gi.y); if (sx < -40 || sx > VW + 40 || sy < -200 || sy > VH + 40) continue;
    const age = R.t - (gi.born || R.t); if (age < 0.4) continue;
    const c = hiR ? RUNES[it.gem].c : RAR[it.rarity].c, big = it.rarity !== 'rare';
    const a = (age < 8 ? 0.55 - age * 0.04 : 0.22) * (big ? 1 : 0.6) * (0.85 + Math.sin(R.t * 3 + gi.x) * 0.15);
    const H = (big ? 170 : 90) * R.z, W = (big ? 7 : 4) * R.z;
    const g = ctx.createLinearGradient(0, sy - H, 0, sy);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, c); g.addColorStop(1, c);
    ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(sx - W / 2, sy - H, W, H);
    ctx.globalAlpha = a * 0.5; ctx.fillRect(sx - W * 1.5, sy - H * 0.6, W * 3, H * 0.6);
    ctx.globalAlpha = a * 0.8; ctx.beginPath(); ctx.ellipse(sx, sy, 14 * R.z, 6 * R.z, 0, 0, 6.283); ctx.fillStyle = c; ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
// 地面物品标签过滤：白装默认隐藏；按设置隐藏低级魔法物品；药水满了不显示（按“标签”/Alt 仍全部显示）
function lootHidden(gi) {
  if (gi.pot) return G.p.pots[gi.pot] >= 20;
  const it = gi.it; if (!it) return false;
  if (it.rarity === 'normal') return !it.sockets;
  if (it.rarity === 'magic' && OPTS.hideMagic) return OPTS.hideMagic >= 99 || !G.zone || it.ilvl < zoneLvl(G.zone.act, G.zone.zi) - OPTS.hideMagic;
  return false;
}
function drawLabels() {
  drawLootBeams();
  G.labels = [];
  ctx.font = '12px ' + FONT; ctx.textBaseline = 'middle';
  const rects = [];
  const sorted = G.items.slice().sort((a, b) => (b.x + b.y) - (a.x + a.y));
  for (const gi of sorted) {
    const [sx, sy] = iso(gi.x, gi.y); if (sx < -100 || sy < -50 || sx > VW + 100 || sy > VH + 50) continue;
    if (gi.mag) continue;
    if (!keys.Alt && G.hoverLabel !== gi && lootHidden(gi)) continue;
    let txt, c;
    if (gi.gold) { txt = gi.gold + ' 金币'; c = '#ffd700'; }
    else if (gi.pot) { txt = { hp: '治疗药水', mp: '法力药水', rj: '恢复药水' }[gi.pot]; c = '#e8e8e8'; }
    else { txt = gi.it.name; c = gi.it.kind === 'gem' ? gemDef(gi.it.gem).c : RAR[gi.it.rarity].c; }
    const w = (gi.lw = gi.lw || ctx.measureText(txt).width + 12);
    const r = { x: sx - w / 2, y: sy - 30, w, h: 18, gi };
    for (let k = 0; k < 14; k++) { if (rects.some(o => o.x < r.x + r.w && o.x + o.w > r.x && o.y < r.y + r.h && o.y + o.h > r.y)) r.y -= 19; else break; }
    rects.push(r);
    const hov = G.hoverLabel === gi;
    ctx.fillStyle = hov ? 'rgba(70,56,30,.92)' : 'rgba(6,4,2,.78)'; ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = hov ? '#c8a050' : 'rgba(90,72,40,.7)'; ctx.lineWidth = 1; ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    ctx.textAlign = 'center'; ctx.fillStyle = c; ctx.fillText(txt, r.x + r.w / 2, r.y + 9.5);
    G.labels.push(r);
  }
  for (const o of G.objs) {
    const [sx, sy] = iso(o.x, o.y); if (sx < -100 || sy < -80 || sx > VW + 100 || sy > VH + 60) continue;
    const always = o.type === 'npc' || o.type === 'tp' || o.type === 'bossportal' || o.type === 'abyssnext';
    if (!always && G.hoverObj !== o) continue;
    const txt = o.n; const w = ctx.measureText(txt).width + 14; const y = sy - (o.type === 'npc' ? 66 : o.type === 'tp' || o.type === 'bossportal' || o.type === 'abyssnext' ? 70 : o.type === 'exit' || o.type === 'back' ? 52 : 40) * R.z;
    ctx.fillStyle = 'rgba(6,4,2,.75)'; ctx.fillRect(sx - w / 2, y - 9, w, 18);
    ctx.textAlign = 'center'; ctx.fillStyle = o.type === 'npc' ? '#f0e0b0' : o.type === 'quest' ? '#ffd700' : o.used ? '#888' : '#e8e8e8';
    ctx.fillText(txt, sx, y);
    if (o.type === 'npc' && o.role === 'quest') {
      const pr = prog(); const qs = QUESTS.filter(q => q.act === G.zone.act);
      const turn = qs.some(q => pr.q[q.id] === 2), avail = qs.some(q => !pr.q[q.id]);
      if (turn || avail) { ctx.font = 'bold 22px ' + SERIF; ctx.fillStyle = turn ? '#ffd700' : '#ffffff'; ctx.fillText(turn ? '?' : '!', sx, y - 22 + Math.sin(R.t * 4) * 2); ctx.font = '12px ' + FONT; }
    }
  }
  ctx.textBaseline = 'alphabetic';
}
function hudClick(x, y) {
  for (const b of G.hud) {
    if (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h) continue;
    if (b.act === 'rskill') { if (G.p.skills[b.arg]) { G.p.rskill = b.arg; refreshUI(); } else toggleLeft('skills'); }
    else if (b.act === 'pot') drinkPot(b.arg);
    else if (b.act === 'menu') {
      if (b.arg === 'inv') { G.ui.inv = !G.ui.inv; renderPanels(); }
      else if (b.arg === 'menu') toggleMenu();
      else if (b.arg === 'map') G.bigMap = !G.bigMap;
      else toggleLeft(b.arg);
    }
    return true;
  }
  return y > VH - 104 && (x < 170 || x > VW - 170);
}

// ================= 界面面板 =================
function openLeft(kind, arg) {
  let k = kind;
  if (kind === 'npc') k = { quest: 'quest', shop: 'shop', smith: 'smith', gamble: 'gamble', merc: 'merc' }[arg.role];
  pendDrop(k);
  G.ui.left = { kind: k, npc: arg };
  if (k === 'shop') ensureShop();
  if (['shop', 'stash', 'smith', 'gamble', 'merc'].includes(k)) G.ui.inv = true;
  renderPanels();
}
function pendDrop(k) { if (G && G.pend && G.pend.k !== k) { if (pendSum(G.pend.st) + pendSum(G.pend.sk)) addMsg('未确认的加点已取消', '#aaa'); G.pend = null; } }
function closeLeft() { if (!G) return; pendDrop(null); G.ui.left = null; G.pendingGem = null; renderPanels(); }
function toggleLeft(k) { if (G.ui.left && G.ui.left.kind === k) closeLeft(); else openLeft(k); }
function refreshUI() { if (G && G.map) renderPanels(); }
function renderPanels() {
  const L = $('left'), I = $('inv');
  if (!G || !G.ui.left) { L.classList.add('hidden'); L.innerHTML = ''; }
  else {
    L.classList.remove('hidden');
    const k = G.ui.left.kind;
    L.innerHTML = ({ char: charHTML, skills: skillsHTML, quests: questsHTML, quest: questNpcHTML, shop: shopHTML, smith: smithHTML, gamble: gambleHTML, stash: stashHTML, wp: wpHTML, merc: mercHTML, ach: typeof achHTML === 'function' ? achHTML : null }[k] || (() => ''))();
  }
  if (!G || !G.ui.inv) { I.classList.add('hidden'); I.innerHTML = ''; } else { I.classList.remove('hidden'); I.innerHTML = invHTML(); }
  hideTip();
}
const head = (t) => `<div class="ph"><span>${t}</span><span class="x" data-act="close">✕</span></div>`;
function cellHTML(it, loc, cls) {
  if (!it) return `<div class="cell ${cls || ''}" data-loc="${loc}"></div>`;
  const c = RAR[it.rarity].c;
  const ic = it.kind === 'gem' ? '◆' : FAMILIES[it.fam].ic;
  const col = it.kind === 'gem' ? gemDef(it.gem).c : c;
  const unmet = it.kind === 'eq' && !meetsReq(it);
  const lk = it.locked ? '<i class="lk">🔒</i>' : '';
  const so = it.sockets ? `<i class="so">${'●'.repeat(it.gems.length)}${'○'.repeat(it.sockets - it.gems.length)}</i>` : '';
  const sel = G.pendingGem != null && loc === 'inv:' + G.pendingGem ? ' pend' : '';
  const gq = (it.rarity === 'unique' || it.rarity === 'set' || it.rarity === 'runeword') && typeof gearTheme === 'function' ? GEAR_THEME[gearTheme(it) || 'gold'].c : null;
  return `<div class="cell has ${cls || ''}${unmet ? ' unmet' : ''}${sel}${gq ? ' gq' : ''}" data-loc="${loc}" style="${gq ? '--gq:' + gq + ';' : ''}color:${col};border-color:${c}66;background:${it.rarity === 'runeword' ? '#2a2008' : it.rarity === 'unique' ? '#2a2010' : it.rarity === 'set' ? '#102a10' : ''}"><img src="${itemIconURL(it)}" draggable="false">${so}${lk}</div>`;
}
// 整理：装备在前（按部位、稀有度、等级），宝石符文在后（符文按阶从高到低，宝石按种类和等级），空格全部挪到最后
const RAR_RANK = { runeword: 6, unique: 5, set: 4, rare: 3, magic: 2, normal: 1 };
function sortBag(arr) {
  const so = SLOTS.map(s => s.replace(/d$/, '')), slot = it => { const i = so.indexOf(it.slot); return i < 0 ? 99 : i; };
  const key = it => it.kind === 'eq' ? [0, slot(it), -(RAR_RANK[it.rarity] || 0), -it.ilvl] : it.rune ? [1, -RUNE_ORDER.indexOf(it.gem), 0, 0] : [2, Object.keys(GEMS).indexOf(it.gem), -it.grade, 0];
  const items = arr.filter(Boolean).sort((a, b) => { const A = key(a), B = key(b); for (let i = 0; i < 4; i++) if (A[i] !== B[i]) return A[i] - B[i]; return 0; });
  for (let i = 0; i < arr.length; i++) arr[i] = items[i] || null;
}
function invHTML() {
  const p = G.p;
  let h = `<div class="ph"><span>物品栏</span><span class="x" data-act="closeinv">✕</span></div><div class="equip">`;
  for (const sl of SLOTS) h += `<div class="eqs" style="grid-area:${sl}"><div class="eql">${SLOT_N[sl]}</div>${cellHTML(p.eq[sl], 'eq:' + sl, 'big')}</div>`;
  h += `</div><div class="grid">`;
  for (let i = 0; i < 40; i++) h += cellHTML(p.inv[i], 'inv:' + i);
  h += `</div><div class="goldv">金币：<b>${p.gold}</b><button class="btn sm" data-act="sortinv">整理</button></div>`;
  const L = G.ui.left && G.ui.left.kind;
  const hint = L === 'shop' ? '右键：出售物品' : L === 'stash' ? '右键：存入储物箱' : L === 'smith' ? ({ socket: '右键：为装备打孔', unsocket: '右键：拆除宝石', reroll: '右键：选择要洗练的装备' }[G.smithMode]) : '右键：装备 / 选取宝石';
  h += window.TOUCH ? '<div class="hint">点物品查看详情和操作 · 再点一次执行默认操作</div>' : `<div class="hint">左键：装备 / 卸下 / 镶嵌宝石 · ${hint} · L：锁定</div>`;
  return h;
}
function spdName(s) { return s >= 1.25 ? '极快' : s >= 1.05 ? '快' : s >= 0.95 ? '普通' : s >= 0.85 ? '慢' : '很慢'; }
function statLines(st) {
  const keysO = Object.keys(st).sort((a, b) => (a === 'allSkills' ? -1 : b === 'allSkills' ? 1 : 0));
  return keysO.map(k => `<div class="aff">${STAT_TXT[k] ? STAT_TXT[k](st[k]) : k + ' ' + st[k]}</div>`).join('');
}
function itemTipHTML(it, mode) {
  const p = G.p; const R = RAR[it.rarity];
  let h = `<div class="tn" style="color:${it.kind === 'gem' ? gemDef(it.gem).c : R.c}">${esc(it.name)}</div>`;
  if (it.rune) {
    const E = RUNES[it.gem]; const f = o => Object.keys(o).map(k => STAT_TXT[k](o[k])).join('，');
    const uses = RUNEWORDS.filter(W => W.r.includes(it.gem)).map(W => W.n);
    h += `<div class="dim">符文 · 第 ${RUNE_ORDER.indexOf(it.gem) + 1} 阶 · 最低出现等级 ${E.lvl}</div><div>武器：<span class="aff">${f(E.w)}</span></div><div>护甲：<span class="aff">${f(E.a)}</span></div><div>盾牌：<span class="aff">${f(E.s)}</span></div>`;
    if (uses.length) h += `<div style="color:${RAR.runeword.c}">可组成：${uses.join('、')}</div>`;
    h += `<div class="dim">按顺序镶入插孔数恰好相等的普通（白色）装备可组成符文之语，配方见铁匠</div>`;
  } else if (it.kind === 'gem') {
    const E = GEMS[it.gem]; const f = o => Object.keys(o).map(k => STAT_TXT[k](o[k][it.grade])).join('，');
    h += `<div class="dim">宝石</div><div>武器：<span class="aff">${f(E.w)}</span></div><div>护甲：<span class="aff">${f(E.a)}</span></div><div>盾牌：<span class="aff">${f(E.s)}</span></div><div class="dim">${window.TOUCH ? '点“镶嵌”' : '左键点击宝石'}，再点击带空孔的装备即可镶嵌</div>`;
  } else {
    if (it.rarity !== 'normal' && it.rarity !== 'magic') h += `<div style="color:${R.c}">${it.base}</div>`;
    if (it.rw) h += `<div style="color:${R.c}">“${it.gems.map(g => RUNES[g.gem].n).join(' · ')}”</div>`;
    h += `<div class="dim">${R.n}${FAMILIES[it.fam].jewel ? '饰品' : ''} · 物品等级 ${it.ilvl}</div>`;
    if (it.dmg) h += `<div>${it.hands === 2 ? '双手' : '单手'}伤害：<b>${it.dmg[0]} - ${it.dmg[1]}</b></div><div class="dim">攻击速度：${spdName(it.spd)}${it.ranged ? ' · 远程武器' : ''}</div>`;
    if (it.def != null) h += `<div>防御：<b>${it.def}</b></div>`;
    if (it.block) h += `<div>格挡几率：${it.block}%</div>`;
    const rq = (ok, s) => `<div class="${ok ? '' : 'bad'}">${s}</div>`;
    if (it.req.lvl > 1) h += rq(p.lvl >= it.req.lvl, `需要等级：${it.req.lvl}`);
    if (it.req.str) h += rq(p.d.str >= it.req.str, `需要力量：${it.req.str}`);
    if (it.req.dex) h += rq(p.d.dex >= it.req.dex, `需要敏捷：${it.req.dex}`);
    h += statLines(it.stats);
    for (const g of it.gems) h += `<div class="gemln" style="color:${gemDef(g.gem).c}">◆ ${RUNES[g.gem] ? RUNES[g.gem].n + '之符文' : GEM_GRADE[g.grade] + GEMS[g.gem].n}：${Object.entries(gemEffect(g, it)).map(([k, v]) => STAT_TXT[k](v)).join('，')}</div>`;
    if (it.sockets) h += `<div class="sock">插孔（${it.gems.length}/${it.sockets}）</div>`;
    if (it.set) {
      const S = SETS[it.set]; const cnt = (p.d.setCount && p.d.setCount[it.set]) || 0;
      const eqNames = SLOTS.map(s => p.eq[s] && p.eq[s].name);
      h += `<div class="setn">${S.n}（${cnt}/${S.pieces.length}）</div>`;
      h += S.pieces.map(pc => `<div class="${eqNames.includes(pc.n) ? 'seton' : 'setoff'}">${pc.n}</div>`).join('');
      for (const n in S.bonus) h += `<div class="${cnt >= +n ? 'seton' : 'setoff'}">(${n}件) ${Object.entries(S.bonus[n]).map(([k, v]) => STAT_TXT[k](v)).join('，')}</div>`;
    }
  }
  if (mode === 'buy') h += `<div class="price">售价：${buyPrice(it)} 金币</div>`;
  else if (mode === 'gamble') {}
  else h += `<div class="dim">出售价格：${sellPrice(it)} 金币</div>`;
  if (mode !== 'buy' && mode !== 'gamble') h += it.locked ? '<div style="color:#ffd060">🔒 已锁定（不能出售）' + (window.TOUCH ? '' : ' · 按 L 解锁') + '</div>' : window.TOUCH ? '' : '<div class="dim">按 L 锁定（防止误卖）</div>';
  return h;
}
// ----- 装备对比：两列并排 + 底部“换上后的变化”汇总 -----
function itemTotals(it) {
  const o = {}, add = m => { for (const k in m) o[k] = (o[k] || 0) + m[k]; };
  add(it.stats || {}); for (const g of it.gems || []) add(gemEffect(g, it)); return o;
}
function deltaTxt(k, v) {
  const fmt = STAT_TXT[k] || (x => k + ' +' + x), t = fmt(Math.abs(Math.round(v * 10) / 10));
  if (t.includes('+')) return v >= 0 ? t : t.replace('+', '−');
  return v >= 0 ? t : t.replace(/\d+(\.\d+)?/, m => '−' + m);
}
function cmpCur(it) { const sl = slotFor(it); return G.p.eq[sl] || (it.slot === 'ring' ? G.p.eq.ring2 : null); }
function compareHTML(it, cur, mode) {
  const A = itemTotals(it), B = itemTotals(cur), rows = [];
  const row = (txt, v) => rows.push(`<div class="${v > 0 ? 'dup' : 'ddn'}">${v > 0 ? '▲' : '▼'} ${txt}</div>`);
  const num = (n, v, u) => row(`${n} ${v > 0 ? '+' : '−'}${Math.abs(v)}${u || ''}`, v);
  if (it.dmg || cur.dmg) { const d = Math.round(((it.dmg ? it.dmg[0] + it.dmg[1] : 0) - (cur.dmg ? cur.dmg[0] + cur.dmg[1] : 0)) / 2); if (d) num('平均伤害', d); }
  const dd = (it.def || 0) - (cur.def || 0); if (dd) num('防御', dd);
  const db = (it.block || 0) - (cur.block || 0); if (db) num('格挡几率', db, '%');
  const top = k => k === 'allSkills' || k.startsWith('sk_') ? -1 : 0;
  const keys = [...new Set([...Object.keys(A), ...Object.keys(B)])].sort((a, b) => top(a) - top(b));
  for (const k of keys) { const v = (A[k] || 0) - (B[k] || 0); if (Math.abs(v) > 0.001) row(deltaTxt(k, v), v); }
  const lines = Object.keys(A).length + Object.keys(B).length + rows.length;
  const diff = (typeof cmpVerdict === 'function' ? cmpVerdict(it) : '') + (rows.length ? `<div class="dgrid">${rows.join('')}</div>` : '<div class="dim">属性完全相同</div>');
  return `<div class="tipcmp${lines > 22 ? ' dense' : ''}"><div class="tipcols"><div class="tipcol"><div class="tiph new">新物品</div>${itemTipHTML(it, mode)}</div><div class="tipcol cur"><div class="tiph">当前装备</div>${itemTipHTML(cur, 'eq')}</div></div><div class="tipdiff"><div class="tiph">换上后的变化</div>${diff}</div></div>`;
}
function getLoc(loc) {
  const [a, b] = loc.split(':'); const p = G.p;
  if (a === 'inv') return p.inv[+b]; if (a === 'eq') return p.eq[b]; if (a === 'stash') return p.stash[+b];
  if (a === 'shop') return G.shop && G.shop.items[+b];
  if (a === 'merc') return p.merc && p.merc.eq[b];
  return null;
}
function showTip(html, x, y) {
  const t = $('tip'); t.innerHTML = html.startsWith('<div class="tip') ? html : `<div class="tipcol">${html}</div>`; t.classList.remove('hidden');
  const w = t.offsetWidth, h = t.offsetHeight;
  let tx = x + 18, ty = y + 12; if (tx + w > innerWidth - 6) tx = x - w - 14; if (ty + h > innerHeight - 6) ty = innerHeight - h - 6; if (tx < 4) tx = 4; if (ty < 4) ty = 4;
  t.style.left = tx + 'px'; t.style.top = ty + 'px';
}
function hideTip() { $('tip').classList.add('hidden'); }
document.addEventListener('mousemove', e => {
  if (!G || !G.map) return;
  const el = e.target.closest && e.target.closest('[data-loc]');
  if (el) {
    const it = getLoc(el.dataset.loc);
    if (!it) { hideTip(); return; }
    const loc = el.dataset.loc;
    let html = itemTipHTML(it, loc.startsWith('shop') ? 'buy' : '');
    if (it.kind === 'eq' && !loc.startsWith('eq')) {
      const cur = cmpCur(it); if (cur) html = compareHTML(it, cur, loc.startsWith('shop') ? 'buy' : '');
    }
    showTip(html, e.clientX, e.clientY);
    return;
  }
  const tt = e.target.closest && e.target.closest('[data-tip]');
  if (tt) { showTip(tt.dataset.tip, e.clientX, e.clientY); return; }
  hideTip();
});
document.addEventListener('click', e => {
  if (!G || !G.map) return;
  const el = e.target.closest('[data-loc]'); if (el) { clickLoc(el.dataset.loc, false); return; }
  const b = e.target.closest('[data-act]'); if (b) uiAction(b.dataset.act, b.dataset.arg, e);
});
document.addEventListener('contextmenu', e => {
  if (!G || !G.map) return;
  const el = e.target.closest('[data-loc]'); if (el) { e.preventDefault(); clickLoc(el.dataset.loc, true); return; }
  if (e.target.closest('.panel')) e.preventDefault();
});
function sellPrice(it) { return Math.max(1, Math.floor(itemValue(it) * 0.3)); }
function buyPrice(it) { return Math.round(itemValue(it) * 2.5); }
function potPrice(k) { const l = G.p.lvl; return k === 'rj' ? 120 + l * 12 : 20 + l * 3; }
function gamblePrice(f) { const L = G.p.lvl; return Math.round((200 + L * 20 + L * L * 1.2) * (FAMILIES[f].jewel ? 1.6 : 1)); }
// 危险操作：3 秒内对同一物品再操作一次才执行
function dangerMsg(loc, right) {
  if (!G || !right) return null; const [a] = loc.split(':'), L = G.ui.left && G.ui.left.kind, it = getLoc(loc); if (!it) return null;
  if (it.kind === 'gem') return a === 'inv' && L === 'shop' && (it.rune ? RUNE_ORDER.indexOf(it.gem) >= 8 : it.grade >= 2) ? '再次出售以确认：' + it.name : null;
  if (it.kind !== 'eq') return null;
  const precious = it.rarity === 'unique' || it.rarity === 'set' || it.rarity === 'runeword' || it.gems.length > 0 || (it.rarity === 'normal' && it.sockets > 0);
  if (a === 'inv' && L === 'shop' && precious) return '再次出售以确认：' + it.name;
  if ((a === 'inv' || a === 'eq') && L === 'smith' && G.smithMode === 'unsocket' && it.gems.length) return (it.rarity === 'runeword' ? '再次操作确认拆解符文之语（符文会损毁）：' : '再次操作确认拆除宝石（宝石会损毁）：') + it.name;
  return null;
}
function armOK(loc, right) {
  const m = dangerMsg(loc, right); if (!m) return true;
  const key = loc + '|' + (getLoc(loc) || {}).uid, now = performance.now();
  if (G.arm === key && now - G.armT < 3000) { G.arm = null; return true; }
  G.arm = key; G.armT = now; addMsg(m, '#ffb040'); return false;
}
function clickLoc(loc, right) {
  if (!armOK(loc, right)) return;
  const p = G.p; const [a, bs] = loc.split(':'); const b = a === 'eq' ? bs : +bs;
  const L = G.ui.left && G.ui.left.kind;
  if (a === 'inv') {
    const it = p.inv[b];
    if (!right && G.pendingGem != null) {
      if (b === G.pendingGem) { G.pendingGem = null; renderPanels(); return; }
      socketGem(G.pendingGem, it); return;
    }
    if (!it) return;
    if (L === 'merc' && it.kind === 'eq' && p.merc) { if (mercEquip(b)) renderPanels(); return; }
    if (right) {
      if (L === 'shop' && it.locked) { addMsg('该物品已锁定，解锁后才能出售', '#f66'); return; }
      if (L === 'shop') { const v = sellPrice(it); p.gold += v; p.inv[b] = null; addMsg(`出售 ${it.name}，获得 ${v} 金币`, '#ffd700'); renderPanels(); return; }
      if (L === 'stash') { const f = p.stash.indexOf(null); if (f < 0) { addMsg('储物箱已满', '#f66'); return; } p.stash[f] = it; p.inv[b] = null; renderPanels(); return; }
      if (L === 'smith') { smithAct(it); return; }
      if (it.kind === 'gem') { G.pendingGem = b; renderPanels(); return; }
      equipFromInv(b); return;
    }
    if (it.kind === 'gem') { G.pendingGem = b; addMsg('请选择要镶嵌的装备', '#ffd060'); renderPanels(); return; }
    equipFromInv(b); return;
  }
  if (a === 'eq') {
    if (G.pendingGem != null) { socketGem(G.pendingGem, p.eq[b]); return; }
    if (right && L === 'smith' && p.eq[b]) { smithAct(p.eq[b]); return; }
    if (!p.eq[b]) return;
    const f = invFree(); if (f < 0) { addMsg('物品栏已满', '#f66'); return; }
    p.inv[f] = p.eq[b]; p.eq[b] = null; recalc(); renderPanels(); return;
  }
  if (a === 'merc') { if (mercUnequip(bs)) renderPanels(); return; }
  if (a === 'stash') { const it = p.stash[b]; if (!it) return; const f = invFree(); if (f < 0) { addMsg('物品栏已满', '#f66'); return; } p.inv[f] = it; p.stash[b] = null; renderPanels(); return; }
  if (a === 'shop') {
    const it = G.shop.items[b]; if (!it) return; const pr = buyPrice(it);
    if (p.gold < pr) { addMsg('金币不足', '#f66'); return; }
    const f = invFree(); if (f < 0) { addMsg('物品栏已满', '#f66'); return; }
    p.gold -= pr; p.inv[f] = it; G.shop.items[b] = null; addMsg(`购买了 ${it.name}`, RAR[it.rarity].c); renderPanels(); return;
  }
}
function equipFromInv(i) {
  const p = G.p; const it = p.inv[i]; if (!it || it.kind !== 'eq') return;
  if (!meetsReq(it)) { addMsg('不满足装备需求', '#f66'); return; }
  let slot = slotFor(it); if (it.slot === 'ring') slot = !p.eq.ring1 ? 'ring1' : !p.eq.ring2 ? 'ring2' : 'ring1';
  const old = p.eq[slot] || null; p.eq[slot] = it; p.inv[i] = old;
  const revert = () => { p.eq[slot] = old; p.inv[i] = it; addMsg('物品栏空间不足', '#f66'); };
  if (slot === 'weapon' && it.hands === 2 && p.eq.offhand) { const f = invFree(); if (f < 0) { revert(); return; } p.inv[f] = p.eq.offhand; p.eq.offhand = null; }
  if (slot === 'offhand' && p.eq.weapon && p.eq.weapon.hands === 2) { const f = invFree(); if (f < 0) { revert(); return; } p.inv[f] = p.eq.weapon; p.eq.weapon = null; }
  recalc(); renderPanels();
}
function socketGem(gi, target) {
  const p = G.p; const g = p.inv[gi];
  if (!g || g.kind !== 'gem') { G.pendingGem = null; renderPanels(); return; }
  if (!target || target.kind !== 'eq' || target.gems.length >= target.sockets) { addMsg('该物品没有空余的插孔', '#f66'); return; }
  target.gems.push({ gem: g.gem, grade: g.grade }); p.inv[gi] = null; G.pendingGem = null; finalize(target);
  addMsg(`将 ${g.name} 镶嵌进了 ${target.name}`, '#ffd060');
  const W = checkRuneword(target);
  if (W) { addMsg(`符文之语「${W.n}」诞生了！`, RAR.runeword.c); banner('符文之语', W.n); if (typeof sfx === 'function') sfx('levelup'); }
  else if (target.rarity === 'normal' && target.gems.length === target.sockets && target.gems.every(x => RUNES[x.gem])) addMsg('这组符文没有组成任何符文之语', '#aaa');
  recalc(); renderPanels();
}
function ensureShop() {
  const p = G.p; const act = G.zone.act;
  if (G.shop && G.shop.act === act && !G.shopStale && G.shop.lvl === p.lvl && G.shop.diff === p.diff) return;
  const lvl = Math.max(1, Math.min(p.lvl + 3, zoneLvl(act, 3) + 3));
  const items = []; for (let i = 0; i < 15; i++) items.push(createItem(lvl, Math.random() < 0.45 ? 'magic' : 'normal'));
  G.shop = { act, items, lvl: p.lvl, diff: p.diff }; G.shopStale = false;
}
function smithAct(it) {
  const p = G.p; if (it.kind !== 'eq') return;
  if (G.smithMode === 'reroll') {
    if (!rrLines(it).length) { addMsg(it.rarity === 'runeword' ? '符文之语无法洗练' : '这件物品没有可以洗练的属性（普通装备没有词缀）', '#f66'); return; }
    G.rrUid = it.uid; renderPanels(); return;
  }
  if (G.smithMode === 'socket') {
    const max = FAMILIES[it.fam].sock || 0;
    if (!max || it.rarity === 'unique' || it.rarity === 'set' || it.rarity === 'runeword') { addMsg('这件物品无法打孔', '#f66'); return; }
    if (it.sockets >= max) { addMsg('插孔数已达上限', '#f66'); return; }
    const cost = 300 + it.ilvl * 50; if (p.gold < cost) { addMsg(`需要 ${cost} 金币`, '#f66'); return; }
    p.gold -= cost; it.sockets++; addMsg(`${it.name} 增加了一个插孔（花费 ${cost} 金币）`, '#ffd060');
  } else {
    if (!it.gems.length) { addMsg('该物品没有镶嵌宝石', '#f66'); return; }
    if (p.gold < 200) { addMsg('需要 200 金币', '#f66'); return; }
    p.gold -= 200; const wasRw = it.rarity === 'runeword'; breakRuneword(it); it.gems = []; finalize(it); addMsg(wasRw ? `符文之语已拆解，${it.name} 恢复为普通装备（符文已损毁）` : `已清空 ${it.name} 的插孔（宝石已损毁）`, '#ffd060');
  }
  recalc(); renderPanels();
}
// ----- 洗练：花金币重新随机装备上的一条属性 -----
// 魔法 / 稀有：可“重洗数值”（同一属性重新随机数值）或“更换词缀”（换成另一条随机词缀）；暗金 / 套装：只能重洗数值
function rrFind(uid) { const p = G.p; for (const it of [...p.inv, ...Object.values(p.eq)]) if (it && it.uid === uid) return it; return null; }
function rrImp(it, k) { const F = FAMILIES[it.fam]; return F.imp && F.imp[k] ? Math.round(F.imp[k][0] + F.imp[k][1] * it.tier) : 0; }
function rrTpl(it) {
  if (it.rarity === 'unique') { const u = UNIQUES.find(u => u.n === it.name); return u && u.s; }
  if (it.rarity === 'set') { const S = SETS[it.set]; const pc = S && S.pieces.find(pc => pc.n === it.name); return pc && pc.s; }
  return null;
}
function rrAff(k) { return AFFIXES.find(a => a.s === (k.startsWith('sk_') ? 'clsSk' : k)); }
function rrLines(it) {
  if (!it || it.kind !== 'eq') return [];
  if (it.rarity === 'magic' || it.rarity === 'rare') return Object.keys(it.stats).filter(k => !rrImp(it, k) && rrAff(k)).map(k => ({ k, aff: true }));
  const T = rrTpl(it); if (!T) return [];
  return Object.keys(T).filter(k => T[k][0] !== T[k][1] && k in it.stats).map(k => ({ k, aff: false }));
}
function rrCost(it, aff) { const base = (300 + it.ilvl * it.ilvl * 0.6) * (1 + 0.2 * (it.rr || 0)) * (it.rarity === 'unique' || it.rarity === 'set' ? 2 : 1); return Math.round(base * (aff ? 2 : 1) / 10) * 10; }
function rerollStat(it, k, aff) {
  const p = G.p, cost = rrCost(it, aff);
  if (p.gold < cost) { addMsg(`需要 ${cost} 金币`, '#f66'); return; }
  const old = STAT_TXT[k] ? STAT_TXT[k](it.stats[k]) : k;
  let msg;
  if (!aff) {
    const T = rrTpl(it), A = rrAff(k);
    if (T && T[k]) it.stats[k] = rrImp(it, k) + irnd(T[k][0], T[k][1]);
    else if (k.startsWith('sk_')) it.stats[k] = it.ilvl >= 45 && Math.random() < 0.25 ? 2 : 1;
    else if (A) it.stats[k] = rollAffixVal(A, it.ilvl);
    else return;
    msg = `${old} → ${STAT_TXT[k] ? STAT_TXT[k](it.stats[k]) : it.stats[k]}`;
  } else {
    const A = rrAff(k); if (!A) return;
    const keep = { ...it.stats }; delete it.stats[k];
    const pre = it.pre, suf = it.suf; let ok = false;
    const kb = Object.keys(it.stats);
    for (let i = 0; i < 8 && !ok; i++) { if (!addAffix(it, A.t)) break; const nk = Object.keys(it.stats).find(x => !kb.includes(x)); if (nk && nk !== k) ok = true; else if (nk) delete it.stats[nk]; }
    if (!ok) { it.stats = keep; it.pre = pre; it.suf = suf; addMsg('没有其他可用的词缀', '#f66'); return; }
    if (it.rarity === 'magic') it.name = (it.pre || '') + it.base + (it.suf ? '·' + it.suf : '');
    else { it.pre = pre; it.suf = suf; }
    const nk = Object.keys(it.stats).find(x => !(x in keep));
    it.req.lvl = Math.max(it.req.lvl, it.alv || 1);
    msg = `${old} → ${STAT_TXT[nk] ? STAT_TXT[nk](it.stats[nk]) : nk}`;
  }
  p.gold -= cost; it.rr = (it.rr || 0) + 1; finalize(it); recalc();
  if (typeof tally === 'function') tally('rerolls', 1);
  addMsg(`洗练成功（${cost} 金币）：${msg}`, '#ffd060');
  if (typeof sfx === 'function') sfx('levelup');
  renderPanels();
}
function rrHTML() {
  const it = G.rrUid && rrFind(G.rrUid);
  if (!it) return `<div class="dim">${window.TOUCH ? '点物品栏或身上的装备，选“洗练”' : '右键点击物品栏或身上的装备'}，选择要洗练的装备。魔法、稀有装备可以重洗数值或更换词缀；暗金、套装装备可以重洗数值。每洗练一次，这件装备下次的费用提高 20%。</div>`;
  let h = `<div class="rrbox"><div class="tn" style="color:${RAR[it.rarity].c}">${esc(it.name)}</div><div class="dim">物品等级 ${it.ilvl} · 已洗练 ${it.rr || 0} 次</div>`;
  const T = rrTpl(it);
  for (const L of rrLines(it)) {
    const k = L.k, txt = STAT_TXT[k] ? STAT_TXT[k](it.stats[k]) : k;
    const A = rrAff(k), rng = T && T[k] ? `${T[k][0]}~${T[k][1]}` : '';
    h += `<div class="rrrow"><span class="aff">${txt}</span>${rng ? `<span class="dim">（范围 ${rng}）</span>` : ''}<div class="rrbtns"><button class="btn sm" data-act="rrval" data-arg="${k}">重洗数值 ${rrCost(it, false)}金</button>${L.aff && A ? `<button class="btn sm" data-act="rraff" data-arg="${k}">更换词缀 ${rrCost(it, true)}金</button>` : ''}</div></div>`;
  }
  return h + '</div>';
}
function combineGems() {
  const p = G.p; let made = 0;
  for (const type in GEMS) for (let g = 0; g < 2; g++) {
    let idx = []; p.inv.forEach((it, i) => { if (it && it.kind === 'gem' && it.gem === type && it.grade === g) idx.push(i); });
    while (idx.length >= 3) { const use = idx.splice(0, 3); use.forEach(i => (p.inv[i] = null)); p.inv[use[0]] = createGem(1, type, g + 1); made++; }
  }
  let rm = 0;
  for (let ri = 0; ri < RUNE_ORDER.length - 1; ri++) {
    const k = RUNE_ORDER[ri]; let idx = []; p.inv.forEach((it, i) => { if (it && it.rune && it.gem === k) idx.push(i); });
    while (idx.length >= 3) { const use = idx.splice(0, 3); use.forEach(i => (p.inv[i] = null)); p.inv[use[0]] = createRune(1, RUNE_ORDER[ri + 1]); rm++; }
  }
  addMsg(made || rm ? `合成了 ${made} 颗更高级的宝石、${rm} 枚更高阶的符文` : '需要 3 颗同类同级的宝石或 3 枚同种符文', made || rm ? '#ffd060' : '#aaa');
  renderPanels();
}
function claimQuest(Q) {
  if (!Q) return; const p = G.p, pr = prog(); const R = Q.reward;
  if (pr.q[Q.id] !== 2) return; // 只有“已完成·未领奖”才能领取，防止重复领奖
  if (R.skill) p.skillPts += R.skill; if (R.stat) p.statPts += R.stat; if (R.res) p.bonus.res += R.res; if (R.life) p.bonus.life += R.life;
  if (R.gold) p.gold += R.gold * (1 + p.diff);
  if (R.item) { const it = lootItem(zoneLvl(Q.act, Q.zone) + 3, R.item, 0.85); const f = invFree(); if (f >= 0) p.inv[f] = it; else dropAt(p, it); addMsg('获得：' + it.name, RAR[it.rarity].c); }
  pr.q[Q.id] = 3;
  if (R.xp) gainXp(Math.round(xpNext(p.lvl) * R.xp));
  recalc(); addMsg(`获得任务奖励：${Q.rtxt}`, '#ffd700'); saveGame();
}
// ----- 待确认的加点 -----
function pendGet(t) { const k = t === 'st' ? 'char' : 'skills'; if (!G.pend || G.pend.k !== k) G.pend = { k, st: {}, sk: {} }; return G.pend[t]; }
function pendSum(P) { let n = 0; for (const k in P) n += P[k]; return n; }
function pendOf(t) { return G.pend && G.pend[t] ? G.pend[t] : {}; }
// 能否再加一点（把待确认的点数算进去，前置技能也可以是刚加的）；keep=true 时只检查已有的待加点是否仍合法
function pendLearnable(id, keep) {
  const p = G.p, sk = SKILLS[id], P = pendOf('sk'); if (!sk || sk.cls !== p.cls || p.lvl < sk.req) return false;
  if ((p.skills[id] || 0) + (P[id] || 0) >= (keep ? 21 : 20)) return false;
  return (sk.pre || []).every(q => (p.skills[q] || 0) + (P[q] || 0) > 0);
}
function pendCommit() {
  const p = G.p, D = G.pend; G.pend = null; if (!D) return;
  let ns = 0; for (const k in D.st) { const n = Math.min(D.st[k], p.statPts); p.stats[k] += n; p.statPts -= n; ns += n; }
  const learned = [];
  for (const id in D.sk) {
    const sk = SKILLS[id], b = p.skills[id] || 0, n = Math.min(D.sk[id], p.skillPts, 20 - b); if (n <= 0) continue;
    p.skills[id] = b + n; p.skillPts -= n;
    if (!b) { learned.push(sk); if (sk.type !== 'passive') { barAdd(id); if (!p.rskill || !p.skills[p.rskill] || SKILLS[p.rskill].type === 'passive') p.rskill = id; } }
  }
  for (const sk of learned) addMsg(sk.type === 'passive' ? `学会了被动技能 ${sk.n}，已自动生效。` : `学会了 ${sk.n}！已放入快捷栏，${window.TOUCH ? '点技能栏即可使用' : '右键使用'}。`, '#ffd060');
  if (ns) addMsg(`已分配 ${ns} 点属性`, '#ffd060');
  recalc(); renderPanels(); if (typeof saveGame === 'function') saveGame();
}
function pendBar(t) {
  const n = pendSum(pendOf(t)); if (!n) return '';
  return `<div class="pendbar"><span>待确认：<b>${n}</b> 点</span><button class="btn" data-act="pendno">取消</button><button class="btn gold" data-act="pendok">确定加点</button></div>`;
}
function uiAction(act, arg, e) {
  const p = G.p;
  switch (act) {
    case 'close': closeLeft(); break;
    case 'closeinv': G.ui.inv = false; G.pendingGem = null; renderPanels(); break;
    // 加点先记为“待确认”，点“确定”才真正生效，防止点错
    case 'stat': { const P = pendGet('st'), left = p.statPts - pendSum(P); if (left <= 0) return; const n = e && e.shiftKey ? Math.min(5, left) : 1; P[arg] = (P[arg] || 0) + n; renderPanels(); break; }
    case 'statm': { const P = pendGet('st'); if (P[arg]) { P[arg]--; if (!P[arg]) delete P[arg]; } renderPanels(); break; }
    case 'skill': {
      const sk = SKILLS[arg], P = pendGet('sk'), b = (p.skills[arg] || 0) + (P[arg] || 0), left = p.skillPts - pendSum(P);
      if (left <= 0 || !pendLearnable(arg)) { if (sk.pre && !sk.pre.every(q => p.skills[q] || P[q])) addMsg('需要先学习前置技能：' + sk.pre.map(q => SKILLS[q].n).join('、'), '#f88'); return; }
      const n = e && e.shiftKey ? Math.min(left, 20 - b) : 1;
      P[arg] = (P[arg] || 0) + n; renderPanels(); break;
    }
    case 'skillm': { const P = pendGet('sk'); if (P[arg]) { P[arg]--; if (!P[arg]) delete P[arg]; for (const id in P) if (!pendLearnable(id, true)) delete P[id]; } renderPanels(); break; }
    case 'pendok': pendCommit(); break;
    case 'pendno': G.pend = null; renderPanels(); break;
    case 'sortinv': G.pendingGem = null; sortBag(p.inv); renderPanels(); break;
    case 'sortstash': sortBag(p.stash); renderPanels(); break;
    case 'stashgems': { let n = 0; p.inv.forEach((it, i) => { if (!it || it.kind !== 'gem' || it.locked) return; const f = p.stash.indexOf(null); if (f < 0) return; p.stash[f] = it; p.inv[i] = null; n++; }); addMsg(n ? `存入了 ${n} 颗宝石/符文` : p.stash.includes(null) ? '物品栏中没有宝石或符文' : '储物箱已满', n ? '#ffd060' : '#aaa'); renderPanels(); break; }
    case 'barset': { const [sid, si] = arg.split(':'), i = +si; if (!p.skills[sid]) break; const j = p.bar.indexOf(sid); if (j === i) p.bar[i] = null; else { if (j >= 0) p.bar[j] = null; p.bar[i] = sid; } renderPanels(); break; }
    case 'rskill': if (p.skills[arg] && SKILLS[arg].type !== 'passive') { p.rskill = arg; barAdd(arg); renderPanels(); } break;
    case 'sktree': G.ui.skTree = +arg; renderPanels(); break;
    case 'respec': G.respecArm = true; renderPanels(); break;
    case 'respec2': { G.respecArm = false; G.pend = null; if (respec()) { addMsg('技能与属性已重置，所有点数已返还。', '#ffd060'); refreshUI(); } else addMsg('金币不足', '#f66'); renderPanels(); break; }
    case 'qaccept': { prog().q[arg] = 1; addMsg('接受任务：' + QUESTS.find(q => q.id === arg).n, '#ffd060'); renderPanels(); break; }
    case 'qclaim': claimQuest(QUESTS.find(q => q.id === arg)); renderPanels(); break;
    case 'buypot': { const pr = potPrice(arg); if (p.gold < pr) { addMsg('金币不足', '#f66'); return; } if (p.pots[arg] >= 20) { addMsg('药水已满', '#aaa'); return; } p.gold -= pr; p.pots[arg]++; renderPanels(); break; }
    case 'fillpot': { for (const k of ['hp', 'mp']) while (p.pots[k] < 20 && p.gold >= potPrice(k)) { p.gold -= potPrice(k); p.pots[k]++; } renderPanels(); break; }
    case 'sellnormal': { let g = 0, n = 0; p.inv.forEach((it, i) => { if (it && it.kind === 'eq' && !it.locked && (it.rarity === 'normal' || (arg === 'magic' && it.rarity === 'magic')) && !it.gems.length && !it.sockets) { g += sellPrice(it); p.inv[i] = null; n++; } }); p.gold += g; addMsg(`出售 ${n} 件物品，获得 ${g} 金币`, '#ffd700'); renderPanels(); break; }
    case 'smithmode': G.smithMode = arg; renderPanels(); break;
    case 'rrval': case 'rraff': { const it = rrFind(G.rrUid); if (it) rerollStat(it, arg, act === 'rraff'); break; }
    case 'abyss': { const d = +arg; if (!abyssOpen()) return; abyssEnter(d); break; }
    case 'ach': openLeft('ach'); break;
    case 'achtab': G.achTab = arg; renderPanels(); break;
    case 'combine': combineGems(); break;
    case 'mhire': if (hireMerc(arg)) renderPanels(); break;
    case 'mrevive': if (reviveMerc()) renderPanels(); break;
    case 'gamble': {
      const pr = gamblePrice(arg); if (p.gold < pr) { addMsg('金币不足', '#f66'); return; }
      const f = invFree(); if (f < 0) { addMsg('物品栏已满', '#f66'); return; }
      p.gold -= pr; const r = Math.random();
      const rar = r < 0.025 ? 'unique' : r < 0.06 ? 'set' : r < 0.26 ? 'rare' : 'magic';
      const it = createItem(Math.max(1, p.lvl + irnd(-3, 4)), rar, arg); p.inv[f] = it;
      addMsg(`赌博获得：${it.name}`, RAR[it.rarity].c); renderPanels(); break;
    }
    case 'wp': { const [a, z] = arg.split(':').map(Number); if (a === G.zone.act && z === G.zone.zi) return; loadZone(a, z, 'wp'); break; }
    case 'diff': {
      const dd = +arg; if (dd > p.maxDiff || dd === p.diff) return;
      p.diff = dd; G.portal = null; G.allies = []; G.shopStale = true; recalc();
      addMsg(`切换至 ${DIFFS[dd]} 难度`, '#ff8060'); loadZone(Math.min(p.lastAct, prog().act), -1, 'start'); break;
    }
  }
}
// ----- 面板内容 -----
function charHTML() {
  const p = G.p, d = p.d, C = CLASSES[p.cls];
  const P = pendOf('st'), left = p.statPts - pendSum(P);
  const sb = (k, n) => `<div class="srow"><span>${n}</span><b>${d[k]}${P[k] ? `<i class="pendv">+${P[k]}</i>` : ''}</b><span class="dim">(基础 ${p.stats[k]})</span>${P[k] ? `<button class="plus minus" data-act="statm" data-arg="${k}">−</button>` : ''}${p.statPts > 0 ? `<button class="plus${P[k] ? ' nm' : ''}" data-act="stat" data-arg="${k}" ${left > 0 ? '' : 'disabled'} data-tip="点击 +1，Shift+点击 +5，最后点“确定加点”生效">+</button>` : ''}</div>`;
  const mul = 1 + (d.dmgPct + (d.ranged ? d.dex : d.str)) / 100;
  const resC = v => (v < 0 ? 'bad' : v >= 75 ? 'max' : '');
  let h = head('角色');
  h += `<div class="cname">${esc(p.name)}</div><div class="dim center">${C.n} · 等级 ${p.lvl} · ${DIFFS[p.diff]}难度</div>`;
  h += `<div class="sec">属性 ${p.statPts > 0 ? `<span class="pts">剩余点数 ${left}</span>` : ''}</div>`;
  h += sb('str', '力量') + sb('dex', '敏捷') + sb('vit', '体力') + sb('ene', '精力');
  h += pendBar('st');
  h += `<div class="sec">战斗</div><div class="kv">
  <div><span>攻击伤害</span><b>${Math.round(d.wdmg[0] * mul)} - ${Math.round(d.wdmg[1] * mul)}</b></div>
  <div><span>命中值</span><b>${d.ar}</b></div>
  <div><span>防御</span><b>${d.def}</b></div>
  <div><span>格挡几率</span><b>${d.block}%</b></div>
  <div><span>攻击间隔</span><b>${d.atkInterval.toFixed(2)}秒</b></div>
  <div><span>施法间隔</span><b>${d.castInterval.toFixed(2)}秒</b></div>
  <div><span>法术伤害</span><b>×${spellMul().toFixed(2)}</b></div>
  <div><span>致命一击</span><b>${d.crit}%</b></div>
  <div><span>生命</span><b>${Math.ceil(p.hp)} / ${d.maxLife}</b></div>
  <div><span>法力</span><b>${Math.floor(p.mana)} / ${d.maxMana}</b></div>
  <div><span>生命偷取</span><b>${d.ls}%</b></div>
  <div><span>法力偷取</span><b>${d.ms}%</b></div>
  <div><span>移动速度</span><b>+${d.frw}%</b></div>
  <div><span>技能加成</span><b>+${d.allSkills + (d.clsSk || 0)}</b></div>
  <div><span>魔法寻获</span><b>+${d.mf}%</b></div>
  <div><span>金币获取</span><b>+${d.gf}%</b></div></div>`;
  h += `<div class="sec">抗性</div><div class="kv">
  <div><span style="color:#ff8a40">火焰</span><b class="${resC(d.res.fire)}">${d.res.fire}%</b></div>
  <div><span style="color:#6cd0ff">冰冷</span><b class="${resC(d.res.cold)}">${d.res.cold}%</b></div>
  <div><span style="color:#ffe94a">闪电</span><b class="${resC(d.res.light)}">${d.res.light}%</b></div>
  <div><span style="color:#80ff40">毒素</span><b class="${resC(d.res.poison)}">${d.res.poison}%</b></div></div>`;
  if (p.diff) h += `<div class="dim">（${DIFFS[p.diff]}难度抗性惩罚 ${[0, -40, -80][p.diff]}%）</div>`;
  if (typeof statSummaryHTML === 'function') h += statSummaryHTML();
  h += '<div class="row" style="margin-top:8px"><button class="btn" data-act="ach">成就与统计</button></div>';
  return h;
}
function skillInfo(sk, l) {
  const out = [];
  const range = (a, b, m = 1) => `${Math.round(a * m)}-${Math.round(b * m)}`;
  if (sk.pas) out.push(Object.entries(sk.pas).map(([k, v]) => { const x = Math.round((v[0] + v[1] * (l - 1)) * 10) / 10; return STAT_TXT[k] ? STAT_TXT[k](x) : `${k} +${x}`; }).join('，'));
  if (sk.dmg) { const m = spellMul() * synMul(sk) * mastMul(sk.elem); out.push(`${ELEM[sk.elem].n}伤害 ${range(sk.dmg[0] + sk.dl[0] * (l - 1), sk.dmg[1] + sk.dl[1] * (l - 1), m)}${sk.type === 'ground' ? '/跳' : ''}`); }
  if (sk.wMul) out.push(`武器伤害 ${Math.round(skWMul(sk, l) * 100)}%`);
  if (sk.edmg) out.push(`附加${ELEM[sk.elem].n} ${range(sk.edmg[0] + sk.edl[0] * (l - 1), sk.edmg[1] + sk.edl[1] * (l - 1), spellMul() * synMul(sk) * mastMul(sk.elem))}`);
  if (sk.count && sk.type === 'proj') out.push(`数量 ${skillCount(sk, l)}`);
  if (sk.jumps) out.push(`跳跃 ${Math.floor(sk.jumps + sk.jl * (l - 1))} 次${sk.fall ? `，每跳衰减 ${Math.round(sk.fall * 100)}%` : ''}`);
  if (sk.buff) out.push(Object.entries(sk.buff).map(([k, v]) => (k === 'absorb' ? `吸收 ${Math.min(90, Math.round(v[0] + v[1] * (l - 1)))}% 伤害` : STAT_TXT[k](Math.round(v[0] + v[1] * (l - 1))))).join('，'));
  if (sk.shield) out.push(`吸收 ${Math.round((sk.shield[0] + sk.shield[1] * (l - 1)) * (1 + G.p.lvl * 0.05))} 点伤害`);
  if (sk.dur && typeof sk.dur === 'number' && sk.type !== 'ground') out.push(`持续 ${sk.dur} 秒`);
  if (sk.type === 'ground') out.push(`持续 ${sk.dur} 秒`);
  if (sk.max) out.push(`最多 ${skillMaxSummon(sk, l)} 个 · 生命 ${Math.round((ALLIES[sk.kind].hp[0] + ALLIES[sk.kind].hp[1] * l) * (1 + G.p.lvl * 0.06))}`);
  if (sk.raise) out.push(`尸体复苏几率 ${Math.min(100, sk.raise[0] + sk.raise[1] * (l - 1))}%`);
  if (sk.amp) out.push(`承受伤害 +${sk.amp[0] + sk.amp[1] * (l - 1)}%，持续 ${sk.dur[0] + sk.dur[1] * (l - 1)} 秒`);
  if (sk.pct) out.push(`尸体生命的 ${sk.pct[0] + sk.pct[1] * (l - 1)}%，半径 ${sk.radius[0] + sk.radius[1] * (l - 1)}`);
  if (sk.shots) out.push(`射击 ${Math.floor(sk.shots + sk.sl * (l - 1))} 次`);
  if (sk.cd) out.push(`冷却 ${sk.cd} 秒`);
  return out.join(' · ');
}
const SKT_N = { attack: '攻击', proj: '投射', nova: '新星', chain: '连锁', teleport: '位移', buff: '增益', summon: '召唤', meteor: '天降', dash: '冲锋', leap: '跃击', whirl: '旋风', curse: '诅咒', corpse: '尸体', ground: '区域', rain: '区域', trap: '陷阱', passive: '被动' };
function skillsHTML() {
  const p = G.p, T = TREES[p.cls]; const ti = G.ui.skTree || 0;
  const P = pendOf('sk'), left = p.skillPts - pendSum(P);
  let h = head(`技能 · 剩余技能点 <b class="pts">${left}</b>`);
  h += pendBar('sk');
  h += '<div class="sktabs">' + T.map(([n, ids], i) => `<button class="sktab ${i === ti ? 'on' : ''}" data-act="sktree" data-arg="${i}">${n}<span>${ids.reduce((a, id) => a + (p.skills[id] || 0), 0)}</span></button>`).join('') + '</div>';
  h += window.TOUCH ? '<div class="dim" style="margin:5px 0 4px">点主动技能：设为右下施放按钮的技能 · 点下方 1-6 放入或移出快捷栏（点屏幕上的快捷栏图标直接施放，长按设为施放按钮技能） · 点 + 加点 · 被动技能自动生效 · 协同：其他技能的点数提升本技能伤害</div>'
    : '<div class="dim" style="margin:5px 0 4px">点击主动技能：设为右键并放入快捷栏 · 鼠标悬停时按 1-6 绑定快捷键 · 被动技能自动生效 · 协同：其他技能的点数提升本技能伤害</div>';
  for (const id of T[ti][1]) {
    const sk = SKILLS[id], base = p.skills[id] || 0, pn = P[id] || 0, l = skLvl(id), pas = sk.type === 'passive';
    const can = left > 0 && pendLearnable(id), slot = p.bar ? p.bar.indexOf(id) : -1, show = Math.max(1, l + pn);
    let syn = '';
    if (sk.syn) { const cur = Math.round((synMul(sk) - 1) * 100); syn = '协同：' + Object.entries(sk.syn).map(([q, v]) => `${SKILLS[q].n} +${v}%/级`).join('，') + (cur > 0 ? ` <b class="good">（当前 +${cur}%）</b>` : ''); }
    const pre = sk.pre ? ' · 前置：' + sk.pre.map(q => `<span class="${p.skills[q] ? 'good' : 'bad'}">${SKILLS[q].n}</span>`).join('、') : '';
    h += `<div class="skc ${p.rskill === id ? 'sel' : ''} ${base ? '' : 'locked'} ${pas ? 'pas' : ''}" data-act="rskill" data-arg="${id}" data-sk="${id}">
      <div class="ski" style="color:${sk.color || ELEM[sk.elem || 'phys'].c}">${sk.icon}${slot >= 0 ? `<i class="slot">${slot + 1}</i>` : ''}</div>
      <div class="skb"><div class="skn">${sk.n} <span class="sktag">${SKT_N[sk.type] || ''}</span> <span class="lv">等级 ${base}${pn ? ` <b class="pendv">→ ${base + pn}</b>` : ''}${l > base ? ` <i>(+${l - base})</i>` : ''}</span></div>
      <div class="skd">${sk.desc}</div>
      <div class="skx">${pn ? '<b class="pendv">加点后：</b>' : base ? '' : '学习后：'}${skillInfo(sk, show)}</div>
      ${(base || pn) && base + pn < 20 ? `<div class="skx dim">下一级：${skillInfo(sk, l + pn + 1)}</div>` : ''}
      ${syn ? `<div class="skx syn">${syn}</div>` : ''}
      ${base && !pas ? `<div class="bslots">快捷栏 ${[0, 1, 2, 3, 4, 5].map(i => `<button class="bslot${slot === i ? ' on' : ''}" data-act="barset" data-arg="${id}:${i}">${i + 1}</button>`).join('')}</div>` : ''}
      <div class="skx dim">${pas ? '' : `法力 ${skMana(sk, show)} · `}需要等级 ${sk.req}${p.lvl < sk.req ? ' <span class="bad">（未达到）</span>' : ''}${pre}</div></div>
      ${pn || can ? `<div class="skbtns">${can ? `<button class="plus" data-act="skill" data-arg="${id}">+</button>` : ''}${pn ? `<button class="plus minus" data-act="skillm" data-arg="${id}">−</button>` : ''}</div>` : ''}</div>`;
  }
  return h;
}
function qState(id) { return prog().q[id] || 0; }
const QS_TXT = ['未接受', '进行中', '已完成 · 回城领奖', '已完成'];
function questsHTML() {
  const pr = prog(); let h = head(`任务日志 · ${DIFFS[G.p.diff]}`);
  ACTS.forEach((A, a) => {
    h += `<div class="sec">${A.n} · ${A.title}${a > pr.act ? ' <span class="dim">（未解锁）</span>' : ''}</div>`;
    if (a > pr.act) return;
    for (const Q of QUESTS.filter(q => q.act === a)) {
      const s = qState(Q.id);
      h += `<div class="qrow s${s}"><b>${Q.n}</b><span>${QS_TXT[s]}</span><div class="dim">${Q.intro}</div><div class="dim">地点：${A.zones[Q.zone].n} · 奖励：${Q.rtxt}</div></div>`;
    }
  });
  return h;
}
function questNpcHTML() {
  const npc = G.ui.left.npc; const act = G.zone.act; const A = ACTS[act];
  let h = head(npc ? npc.n : '任务');
  h += `<div class="say">“欢迎来到${A.town}，旅行者。${A.title}正被黑暗笼罩……我已为你治愈了伤势。”</div>`;
  for (const Q of QUESTS.filter(q => q.act === act)) {
    const s = qState(Q.id);
    h += `<div class="qrow s${s}"><b>${Q.n}</b><span>${QS_TXT[s]}</span><div class="say">“${s >= 2 ? Q.done : Q.intro}”</div><div class="dim">地点：${A.zones[Q.zone].n} · 奖励：${Q.rtxt}</div>`;
    if (s === 0) h += `<button class="btn" data-act="qaccept" data-arg="${Q.id}">接受任务</button>`;
    if (s === 2) h += `<button class="btn gold" data-act="qclaim" data-arg="${Q.id}">领取奖励</button>`;
    h += `</div>`;
  }
  if (prog().act > act) h += `<div class="say">“通往${ACTS[act + 1].n}的道路已经开启，使用传送点前往吧。”</div>`;
  const rc = respecCost();
  h += `<div class="sec">重塑命运</div><div class="say">“若你对所学感到迷惘，我可以洗去你的技能与属性，让你重新分配。”</div>`;
  h += G.respecArm ? `<button class="btn gold" data-act="respec2">确认重置（${rc ? rc + ' 金币' : '免费'}）</button>` : `<button class="btn" data-act="respec">重置技能与属性（${rc ? rc + ' 金币' : '首次免费'}）</button>`;
  return h;
}
function shopHTML() {
  const p = G.p; const npc = G.ui.left.npc;
  let h = head(npc ? npc.n : '商店');
  h += `<div class="say">“看看我的货物吧。你的伤势我已经处理好了。”</div><div class="sec">药水</div><div class="pots">`;
  for (const [k, n, c] of [['hp', '治疗药水', '#d02020'], ['mp', '法力药水', '#2040d0'], ['rj', '恢复药水', '#a020c0']])
    h += `<button class="btn pot" data-act="buypot" data-arg="${k}"><i style="background:${c}"></i>${n}<br><span>${potPrice(k)} 金 · 持有 ${p.pots[k]}</span></button>`;
  h += `</div><button class="btn" data-act="fillpot">补满治疗/法力药水</button><div class="sec">装备（${window.TOUCH ? '点物品查看并购买' : '悬停查看，左键购买'}）</div><div class="grid shop">`;
  G.shop.items.forEach((it, i) => (h += cellHTML(it, 'shop:' + i)));
  h += `</div><div class="row"><button class="btn" data-act="sellnormal" data-arg="normal">出售所有普通装备</button><button class="btn" data-act="sellnormal" data-arg="magic">出售所有普通+魔法装备</button></div>`;
  return h;
}
function rangeTxt(k, v) {
  const a = STAT_TXT[k](v[0]); if (v[0] === v[1]) return a;
  const nums = a.match(/\d+/g) || [];
  if (nums.length !== 1) return '约' + STAT_TXT[k](Math.round((v[0] + v[1]) / 2));
  return a.replace(/\d+/, v[0] + '-' + v[1]);
}
function mercHTML() {
  const p = G.p, npc = G.ui.left.npc, act = G.zone.act, mc = p.merc;
  let h = head(npc ? npc.n : '佣兵');
  if (npc) {
    const T = MERCS[Object.keys(MERCS).find(k => MERCS[k].act === act)], tk = Object.keys(MERCS).find(k => MERCS[k].act === act);
    h += '<div class="say">“需要一把可靠的刀剑在身边吗？我这里的人，只要金币到位，就会为你卖命。”</div>';
    h += '<div class="sec">可雇佣：' + T.n + '</div><div class="dim">' + T.desc + '</div>';
    h += '<div>' + (T.ranged ? '远程' : '近战') + ' · 武器：' + T.fams.map(f => FAMILIES[f].n).join('、') + '</div>';
    h += '<div class="aff">' + T.aura.n + '：' + Object.entries(T.aura.s).map(([k, v]) => STAT_TXT[k](Math.round(v[0] + v[1] * p.lvl))).join('，') + '</div>';
    h += MERC_SKILLS[tk].map(S => '<div class="dim">◆ <b style="color:#e0c890">' + S.n + '</b>（' + (S.lvl > 1 ? S.lvl + ' 级解锁，' : '') + '冷却 ' + S.cd + ' 秒）：' + S.desc + '</div>').join('');
    const cost = mercHireCost(p);
    h += '<div class="row"><button class="btn ' + (p.gold >= cost ? 'gold' : '') + '" data-act="mhire" data-arg="' + tk + '">雇佣（' + cost + ' 金币）</button></div>';
    if (mc) h += '<div class="dim">雇佣新佣兵会替换现有佣兵，其装备将退回你的物品栏。</div>';
    if (mc && mc.dead) { const rc = mercReviveCost(p); h += '<div class="row"><button class="btn ' + (p.gold >= rc ? 'gold' : '') + '" data-act="mrevive">复活 ' + mc.name + '（' + rc + ' 金币）</button></div>'; }
  }
  if (!mc) { h += '<div class="sec">当前佣兵</div><div class="dim">你还没有佣兵。前往任意城镇的佣兵首领处雇佣。</div>'; return h; }
  const T = MERCS[mc.type], st = mercStats(p), a = mercEnt(), au = mercAura(p);
  h += '<div class="sec">当前佣兵</div>';
  h += '<div><b style="color:#e8d8a8">' + mc.name + '</b> · ' + T.n + (mc.elem ? '（' + ELEM[mc.elem].n + '系）' : '') + ' · 等级 ' + p.lvl + (mc.dead ? ' · <span class="bad">已阵亡</span>' : '') + '</div>';
  h += '<div>生命：<b>' + (a ? Math.ceil(a.hp) : 0) + ' / ' + st.maxhp + '</b>　伤害：<b>' + Math.round(st.dmgB * 0.8) + ' - ' + Math.round(st.dmgB * 1.2) + '</b>　攻击间隔：' + st.atkCd.toFixed(2) + ' 秒</div>';
  h += '<div>防御：' + st.def + '（减伤 ' + Math.round(st.dr * 100) + '%）　抗性：火 ' + Math.round(st.res.fire) + ' / 冰 ' + Math.round(st.res.cold) + ' / 电 ' + Math.round(st.res.light) + ' / 毒 ' + Math.round(st.res.poison) + (st.ls ? '　吸血 ' + st.ls + '%' : '') + '</div>';
  h += '<div class="aff">' + T.aura.n + (mc.dead ? '（阵亡时失效）' : '') + '：' + Object.entries(au).map(([k, v]) => STAT_TXT[k](v)).join('，') + '</div>';
  h += '<div class="sec">佣兵技能</div>' + MERC_SKILLS[mc.type].map(S => { const on = p.lvl >= S.lvl, cd = a && a.mcd && a.mcd[S.id] > 0 ? a.mcd[S.id] : 0; return '<div class="' + (on ? '' : 'dim') + '">◆ <b style="color:' + (on ? '#e0c890' : '#777') + '">' + S.n + '</b>' + (on ? '' : '（' + S.lvl + ' 级解锁）') + '　冷却 ' + S.cd + ' 秒' + (cd ? '（剩余 ' + cd.toFixed(1) + '）' : '') + '<br><span class="dim">' + S.desc + '。伤害随佣兵等级提升，自动施放。</span></div>'; }).join('');
  h += '<div class="sec">佣兵装备</div><div class="row" style="gap:14px">';
  for (const sl of MERC_SLOTS) h += '<div style="text-align:center"><div class="eql">' + SLOT_N[sl] + '</div>' + cellHTML(mc.eq[sl], 'merc:' + sl, 'big') + '</div>';
  h += '</div><div class="dim">' + (window.TOUCH ? '点物品栏中的装备给佣兵穿上；点佣兵装备卸下。' : '左键点击物品栏中的装备给佣兵穿上；点击佣兵装备卸下。') + '武器限：' + T.fams.map(f => FAMILIES[f].n).join('、') + '。佣兵等级随你提升。按 O 随时打开本面板。</div>';
  return h;
}
function smithHTML() {
  const npc = G.ui.left.npc;
  let h = head(npc ? npc.n : '铁匠');
  h += `<div class="say">“需要在装备上开个孔？或者处理一下那些宝石？交给我吧。”</div>`;
  h += `<div class="row"><button class="btn ${G.smithMode === 'socket' ? 'gold' : ''}" data-act="smithmode" data-arg="socket">打孔</button><button class="btn ${G.smithMode === 'unsocket' ? 'gold' : ''}" data-act="smithmode" data-arg="unsocket">拆除宝石</button><button class="btn ${G.smithMode === 'reroll' ? 'gold' : ''}" data-act="smithmode" data-arg="reroll">洗练</button></div>`;
  if (G.smithMode === 'reroll') h += rrHTML(); else h += `<div class="dim">${G.smithMode === 'socket' ? (window.TOUCH ? '点装备选“打孔”' : '右键点击物品栏或身上的装备') + '，为其增加一个插孔。费用：300 + 物品等级×50 金币。暗金与套装物品无法打孔。' : (window.TOUCH ? '点装备选“拆除宝石”' : '右键点击装备') + '，清空所有插孔中的宝石（宝石会损毁）。费用：200 金币。'}</div>`;
  h += `<div class="sec">宝石合成</div><div class="dim">将物品栏中 3 颗同类、同级宝石合成为 1 颗更高级的宝石（碎裂 → 普通 → 完美）；3 枚同种符文合成为 1 枚高一阶的符文。</div><button class="btn" data-act="combine">合成宝石 / 符文</button>`;
  h += `<div class="sec">符文之语</div><div class="dim">将符文<b>按顺序</b>镶入<b>普通（白色）</b>、插孔数<b>恰好相等</b>的底材即可组成。拆除宝石会将其还原为普通装备（符文损毁）。</div><div class="dim">符文阶位：${RUNE_ORDER.map(k => `<span style="color:${RUNES[k].c}">${RUNES[k].n}</span>`).join(' → ')}</div>`;
  for (const W of RUNEWORDS) h += `<div class="rwl"><b style="color:${RAR.runeword.c}">${W.n}</b> <span class="dim">Lv${W.lvl} · ${W.r.length}孔 ${W.t.map(c => RW_CAT_N[c]).join('/')}</span><br>${W.r.map(k => `<span style="color:${RUNES[k].c}">${RUNES[k].n}</span>`).join(' + ')}　<span class="aff">${Object.entries(W.s).map(([k, v]) => rangeTxt(k, v)).join('，')}</span></div>`;
  return h;
}
function gambleHTML() {
  const npc = G.ui.left.npc;
  let h = head(npc ? npc.n : '赌徒');
  h += `<div class="say">“命运是个奇怪的东西……买一件试试运气？也许是暗金，也许只是废铁。”</div><div class="gamb">`;
  for (const f of ['ring', 'amulet', 'helm', 'armor', 'gloves', 'boots', 'belt', 'shield', 'sword', 'axe', 'mace', 'dagger', 'great', 'bow', 'staff', 'wand'])
    h += `<button class="btn" data-act="gamble" data-arg="${f}"><b>${FAMILIES[f].ic}</b> ${FAMILIES[f].n}<br><span>${gamblePrice(f)} 金</span></button>`;
  return h + '</div>';
}
function stashHTML() {
  const p = G.p; let h = head('储物箱');
  h += `<div class="dim">${window.TOUCH ? '点物品取出；在物品栏中点物品选“存入”。' : '左键取出物品；在物品栏中右键存入。'}储物箱在所有难度和章节中共享。</div><div class="row"><button class="btn sm" data-act="stashgems">存入全部宝石/符文</button><button class="btn sm" data-act="sortstash">整理储物箱</button></div><div class="grid stash">`;
  for (let i = 0; i < 80; i++) h += cellHTML(p.stash[i], 'stash:' + i);
  return h + '</div>';
}
function wpHTML() {
  const p = G.p, pr = prog(); let h = head('传送点');
  h += `<div class="row">`;
  for (let d = 0; d < 3; d++) h += `<button class="btn ${p.diff === d ? 'gold' : ''}" data-act="diff" data-arg="${d}" ${d > p.maxDiff ? 'disabled' : ''}>${DIFFS[d]}${d > p.maxDiff ? '🔒' : ''}</button>`;
  h += `</div>`;
  for (let a = 0; a <= pr.act; a++) {
    const A = ACTS[a];
    h += `<div class="sec">${A.n} · ${A.title}</div><div class="wps">`;
    const list = [[-1, A.town]].concat(A.zones.map((z, i) => [i, z.n]));
    for (const [z, n] of list) {
      const ok = pr.wps[a + ':' + z]; const cur = G.zone.act === a && G.zone.zi === z;
      h += `<button class="btn ${cur ? 'gold' : ''}" data-act="wp" data-arg="${a}:${z}" ${ok ? '' : 'disabled'}>${n}${z >= 0 ? ` <span>Lv${zoneLvl(a, z)}</span>` : ''}</button>`;
    }
    h += `</div>`;
  }
  h += `<div class="dim">到达新区域时会自动激活该区域的传送点。</div>`;
  h += `<div class="sec" style="color:#c890ff">无尽深渊 · ${DIFFS[p.diff]}</div>`;
  if (!abyssOpen()) h += `<div class="dim">在当前难度击败第五幕最终首领后开启。每层随机地图和词缀，越深越强、掉落越好。</div>`;
  else {
    const best = abyssBest();
    h += `<div class="dim">每层随机地图与词缀（层数越深词缀越多），击败层尽头的<b>深渊守卫</b>开启下一层。每 5 层守卫必掉暗金或套装。当前难度最深纪录：<b style="color:#c890ff">第 ${best} 层</b></div><div class="wps">`;
    h += `<button class="btn" data-act="abyss" data-arg="1">从第 1 层开始 <span>Lv${Math.min(99, 36 + p.diff * 30)}</span></button>`;
    if (best > 0) h += `<button class="btn gold" data-act="abyss" data-arg="${best + 1}">从第 ${best + 1} 层继续</button>`;
    h += '</div>';
  }
  return h;
}

// ================= 标题 / 菜单 / 死亡 =================
function toggleMenu() {
  if (!G) return; G.paused = !G.paused; $('menu').classList.toggle('hidden', !G.paused);
}
function showDeath() { $('death').classList.remove('hidden'); $('deathMsg').textContent = `你损失了 ${G.p.lostGold || 0} 金币。`; }
$('btnRespawn').onclick = () => { $('death').classList.add('hidden'); respawn(); };
$('btnResume').onclick = () => toggleMenu();
$('btnHelp').onclick = () => $('help').classList.add('show');
function toggleKeys() { $('keys').classList.toggle('show'); }
function setDmgNum(v) { OPTS.dmgNum = v; saveOpts(); $('optDmg').checked = v; if (!v && G && G.texts) G.texts = G.texts.filter(t => !t.dmg); if (G && G.p) addMsg('伤害数字：' + (v ? '显示' : '隐藏'), '#ffd060'); }
$('btnKeys').onclick = () => $('keys').classList.add('show');
$('btnKeysClose').onclick = () => $('keys').classList.remove('show');
$('keys').onclick = e => { if (e.target.id === 'keys') $('keys').classList.remove('show'); };
$('optDmg').checked = OPTS.dmgNum; $('optDmg').onchange = () => setDmgNum($('optDmg').checked);
$('optHapRow').style.display = window.TOUCH ? '' : 'none'; $('optHap').checked = OPTS.haptic !== false; $('optHap').onchange = () => { OPTS.haptic = $('optHap').checked; saveOpts(); if (OPTS.haptic && window.haptic) haptic(12); };
$('optAutoHp').value = String(OPTS.autoHp || 0); $('optAutoHp').onchange = () => { OPTS.autoHp = +$('optAutoHp').value; saveOpts(); };
$('optHideMagic').value = String(OPTS.hideMagic || 0); $('optHideMagic').onchange = () => { OPTS.hideMagic = +$('optHideMagic').value; saveOpts(); };
$('btnHelpClose').onclick = () => $('help').classList.remove('show');
$('btnQuit').onclick = () => { saveGame(); G.paused = false; $('menu').classList.add('hidden'); G = null; $('left').classList.add('hidden'); $('inv').classList.add('hidden'); $('log').innerHTML = ''; showTitle(); };
function showTitle() {
  if (window.__updReady) { location.reload(); return; }
  $('title').classList.remove('hidden'); $('create').classList.add('hidden'); $('death').classList.add('hidden');
  const all = loadSaves(); const names = Object.keys(all).sort((a, b) => (all[b].time || 0) - (all[a].time || 0));
  $('saveList').innerHTML = names.length ? names.map(n => { const s = all[n]; const C = CLASSES[s.cls]; return `<div class="save"><i style="background:${C.c}"></i><div class="si"><b>${esc(n)}</b><span>${C.n} · 等级 ${s.lvl} · ${DIFFS[s.diff || 0]}</span></div><button class="btn gold" data-load="${esc(n)}">进入游戏</button><button class="btn del" data-del="${esc(n)}">删除</button></div>`; }).join('') : '<div class="dim center">还没有角色，创建一个开始冒险吧。</div>';
}
$('saveList').addEventListener('click', e => {
  const l = e.target.closest('[data-load]'), d = e.target.closest('[data-del]');
  if (l) { const s = loadSaves()[l.dataset.load]; if (s) startGame(Object.assign(newPlayer(s.name, s.cls), s)); }
  if (d) { if (confirm(`确定要删除角色「${d.dataset.del}」吗？此操作无法撤销。`)) { deleteSave(d.dataset.del); showTitle(); } }
});
let createCls = 'templar';
function showCreate() {
  $('title').classList.add('hidden'); $('create').classList.remove('hidden');
  $('classList').innerHTML = Object.entries(CLASSES).map(([k, C]) => `<div class="ccard ${k === createCls ? 'sel' : ''}" data-cls="${k}"><div class="cic" style="background:radial-gradient(circle at 40% 35%, ${C.c}, ${shade(C.c, -90)})">${SKILLS[C.skills[0]].icon}</div><b>${C.n}</b><div class="cd">${C.desc}</div><div class="cs">力量 ${C.stats.str} · 敏捷 ${C.stats.dex}<br>体力 ${C.stats.vit} · 精力 ${C.stats.ene}</div><div class="ck">${C.skills.map(s => SKILLS[s].n).join(' · ')}</div></div>`).join('');
}
$('classList').addEventListener('click', e => { const c = e.target.closest('[data-cls]'); if (c) { createCls = c.dataset.cls; showCreate(); } });
$('btnNew').onclick = () => { $('charName').value = ''; showCreate(); };
$('btnBack').onclick = () => showTitle();
$('btnCreate').onclick = () => {
  let n = $('charName').value.trim().slice(0, 12) || CLASSES[createCls].n + Math.floor(Math.random() * 1000);
  if (loadSaves()[n]) { alert('该名称已被使用'); return; }
  startGame(newPlayer(n, createCls));
  setTimeout(() => { addMsg('欢迎来到灰烬国度！与长老对话接受任务，按 H 查看操作说明，按 F1 查看快捷键。', '#ffd060'); }, 300);
};
function startGame(p) {
  // 兼容旧存档
  if (!p.prog || p.prog.length < 3) p.prog = [newProg(), newProg(), newProg()];
  p.prog.forEach(pr => { pr.q = pr.q || {}; pr.wps = pr.wps || { '0:-1': 1 }; pr.act = pr.act || 0; });
  for (const k in p.eq) if (p.eq[k] && !p.eq[k].gems) p.eq[k].gems = [];
  [...p.inv, ...p.stash].forEach(it => { if (it && it.kind === 'eq' && !it.gems) it.gems = []; });
  [...Object.values(p.eq), ...p.inv, ...p.stash, ...Object.values((p.merc && p.merc.eq) || {})].forEach(it => { if (it && it.kind === 'eq' && it.bdmg) finalize(it); });
  // 旧存档：嵌套对象缺字段时用默认值补齐
  { const d = newPlayer(p.name, p.cls); for (const k of ['pots', 'bonus', 'stats']) if (d[k] && typeof d[k] === 'object') p[k] = Object.assign({}, d[k], p[k] || {}); }
  setTimeout(() => { if (p._migrated) { addMsg('技能系统已更新为三系技能树：你的技能点已全部返还，请按 K 重新分配。', '#ffd060'); p._migrated = false; } }, 500);
  G = {
    p, mapCache: {}, allies: [], mobs: [], projs: [], items: [], corpses: [], grounds: [], delayed: [], traps: [], objs: [], fx: [], texts: [],
    cam: { x: 0, y: 0 }, time: 0, portal: null, labels: [], hud: [], ui: { left: null, inv: false }, shop: null, shopStale: true, saveT: 45,
    smithMode: 'socket', paused: false, banner: null, pendingGem: null,
  };
  ITEM_UID = maxUid(p) + 1;
  initRuntime(p);
  $('title').classList.add('hidden'); $('create').classList.add('hidden'); $('death').classList.add('hidden'); $('menu').classList.add('hidden');
  loadZone(Math.min(p.lastAct || 0, prog().act), -1, 'start');
}
showTitle();

document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('[data-sk]'); window.__hoverSk = el ? el.dataset.sk : null; const c = e.target.closest && e.target.closest('[data-loc]'); window.__hoverLoc = c ? c.dataset.loc : null; });
// 锁定 / 解锁物品：锁定的物品不能出售，也不会被“一键出售”卖掉
function toggleLock(loc) { const it = getLoc(loc); if (!it) return; it.locked = !it.locked; addMsg((it.locked ? '已锁定：' : '已解锁：') + it.name, it.locked ? '#ffd060' : '#aaa'); renderPanels(); }
