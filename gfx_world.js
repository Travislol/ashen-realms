'use strict';
// ================= 世界渲染 =================
function part(o) { if (R.parts.length < 3200) R.parts.push(Object.assign({ z: 0, vx: 0, vy: 0, vz: 0, t: 0.6, life: 0.6, s: 2, c: '#ffffff', add: true, grav: 0, drag: 0.96, fade: 1 }, o, { life: o.t || 0.6 })); }
function decal(o) { R.decals.push(Object.assign({ t: 25, life: 25 }, o)); if (R.decals.length > 220) R.decals.shift(); }
function elemOf(dmg) { let best = 'phys', bv = 0; for (const k in dmg) if (k !== 'crit' && dmg[k] > bv) { bv = dmg[k]; best = k; } return best; }
const ELEM_RGB = { fire: '255,120,30', cold: '120,200,255', light: '255,240,120', poison: '120,255,60', magic: '200,120,255', phys: '255,240,220' };

function updateParts(dt) {
  for (const p of R.parts) {
    p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= p.grav * dt; p.vx *= p.drag; p.vy *= p.drag;
    if (p.z < 0 && p.grav) { p.z = 0; if (p.blood) decal({ x: p.x, y: p.y, r: p.s * 1.6, c: '#5a0606', a: 0.7 }); p.t = 0; }
  }
  R.parts = R.parts.filter(p => p.t > 0);
  for (const d of R.decals) d.t -= dt;
  R.decals = R.decals.filter(d => d.t > 0);
}
// ---------- 地面层（等距变换下以世界坐标绘制） ----------
function drawGround() {
  groundT(ctx);
  const [x0, y0, x1, y1] = R.vb || [-1e9, -1e9, 1e9, 1e9], vis = (x, y, r) => x + r > x0 && x - r < x1 && y + r > y0 && y - r < y1;
  for (const d of R.decals) { if (!vis(d.x, d.y, d.r)) continue; ctx.globalAlpha = d.a * Math.min(1, d.t / 3); blot(ctx, d.x, d.y, d.r, d.c, 1); }
  ctx.globalAlpha = 1;
  // 尸体血泊
  for (const c of G.corpses) { if (c.shape === 'skeleton' || c.shape === 'ghost' || !vis(c.x, c.y, 60)) continue; const g = c.t0 != null ? Math.min(1, (c.t0 - c.t) / 2.5) : 1; ctx.globalAlpha = Math.min(1, c.t / 5) * 0.75 * g; blot(ctx, c.x, c.y, c.r * (0.6 + g * 1.1), c.elem === 'poison' ? '#1a3a06' : '#4a0404', 0.9); }
  ctx.globalAlpha = 1;
  drawGroundFx(); groundT(ctx);
  // 精英光环与阴影
  const shadow = (x, y, r) => { ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 3, r * 1.15, r * 1.15, 0, 0, 6.283); ctx.fill(); };
  const byId = new Map(); for (const m of G.mobs) if (m.elite) byId.set(m.id, m);
  for (const m of G.mobs) {
    if (!vis(m.x, m.y, 80)) continue;
    if (m.elite) { const c = m.elite === 1 ? '#5070ff' : m.elite === 2 ? '#e0b040' : '#ff3010'; ctx.globalCompositeOperation = 'lighter'; blot(ctx, m.x, m.y, m.r * 2.2, c, 0.28 + Math.sin(R.t * 4) * 0.06); ctx.globalCompositeOperation = 'source-over'; }
    if (!m.hidden) eliteRing(m, byId);
    if (m.ampT > 0) { ctx.strokeStyle = 'rgba(220,30,70,0.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(m.x, m.y, m.r * 1.5, 0, 6.283); ctx.stroke(); }
    shadow(m.x, m.y, m.r);
  }
  for (const a of G.allies) { if (!vis(a.x, a.y, 40)) continue; blot(ctx, a.x, a.y, a.r * 1.8, '#40ff60', 0.12); shadow(a.x, a.y, a.r); }
  if (!G.p.dead) shadow(G.p.x, G.p.y, G.p.r * (1 - (G.p.z || 0) / 120));
  // 物件地面部分
  for (const o of G.objs) {
    if (!vis(o.x, o.y, 120)) continue;
    if (o.type === 'wp') {
      ctx.fillStyle = rg(ctx, o.x, o.y, 4, 34, ['#6a6a78', '#4a4a56', '#2a2a32']); ctx.beginPath(); ctx.arc(o.x, o.y, 32, 0, 6.283); ctx.fill(); ctx.strokeStyle = OL; ctx.lineWidth = 2; ctx.stroke();
      ctx.strokeStyle = '#8a8a96'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(o.x, o.y, 26, 0, 6.283); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; const gl = 0.5 + Math.sin(R.t * 2) * 0.25;
      ctx.strokeStyle = `rgba(90,160,255,${gl})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(o.x, o.y, 20, 0, 6.283); ctx.stroke();
      for (let i = 0; i < 8; i++) { const a = R.t * 0.6 + i * 0.785; ctx.fillStyle = `rgba(150,200,255,${gl})`; ctx.fillRect(o.x + Math.cos(a) * 20 - 2, o.y + Math.sin(a) * 20 - 2, 4, 4); }
      blot(ctx, o.x, o.y, 22, '#4080ff', 0.35); ctx.globalCompositeOperation = 'source-over';
    } else if (o.type === 'exit' || o.type === 'back') {
      const ex = o.type === 'exit';
      ctx.fillStyle = rg(ctx, o.x, o.y, 6, 30, ['#4a443c', '#3a352e', 'rgba(30,26,22,0.0)']); ctx.beginPath(); ctx.arc(o.x, o.y, 30, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(o.x, o.y, 22, 0, 6.283); ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; blot(ctx, o.x + 8, o.y + 8, 30, ex ? '#ffb850' : '#8fa8e0', 0.22 + Math.sin(R.t * 2) * 0.06); ctx.globalCompositeOperation = 'source-over';
    } else if (o.type === 'tp' || o.type === 'bossportal' || o.type === 'abyssnext') {
      ctx.globalCompositeOperation = 'lighter'; blot(ctx, o.x, o.y, 40, o.type === 'tp' ? '#3070ff' : o.type === 'abyssnext' ? '#9040ff' : '#ff5010', 0.45); ctx.globalCompositeOperation = 'source-over';
    }
  }
  // 地面物品
  for (const gi of G.items) {
    if (gi.born == null) gi.born = R.t;
    const age = R.t - gi.born; let rx = gi.x, ry = gi.y, flying = false;
    if (gi.ox != null && age < 0.42) {
      const k = age / 0.42, h = Math.sin(k * Math.PI) * 26;
      flying = true; rx = gi.ox + (gi.x - gi.ox) * k - h; ry = gi.oy + (gi.y - gi.oy) * k - h;
      ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.ellipse(gi.ox + (gi.x - gi.ox) * k, gi.oy + (gi.y - gi.oy) * k, 5, 5, 0, 0, 6.283); ctx.fill();
    } else if (gi.ox != null && !gi.landed) { gi.landed = true; if (gi.it && gi.it.rarity !== 'normal') G.fx.push({ type: 'ring', x: gi.x, y: gi.y, r: 4, maxR: 22, t: 0.3, life: 0.3, c: gi.it.kind === 'gem' ? gemDef(gi.it.gem).c : RAR[gi.it.rarity].c, w: 2 }); }
    const _gx = gi.x, _gy = gi.y; gi.x = rx; gi.y = ry;
    if (flying && gi.it) { ctx.save(); ctx.translate(gi.x, gi.y); ctx.rotate(age * 14); ctx.drawImage(itemIconC(gi.it), -9, -9, 18, 18); ctx.restore(); gi.x = _gx; gi.y = _gy; continue; }
    if (gi.it && gi.mag) { // 自动拾取：物品旋转着飞向玩家
      const h = gi.mag.h || 0; ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(gi.x, gi.y, 5, 5, 0, 0, 6.283); ctx.fill();
      ctx.save(); ctx.translate(gi.x - h, gi.y - h); ctx.rotate(R.t * 12); ctx.drawImage(itemIconC(gi.it), -10, -10, 20, 20); ctx.restore();
      gi.x = _gx; gi.y = _gy; continue;
    }
    if (gi.gold && gi.mag) {
      const h = gi.mag.h || 0, sp = Math.abs(Math.cos(R.t * 22 + gi.x)), cx = gi.x - h, cy = gi.y - h;
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(gi.x, gi.y, 3.5, 3.5, 0, 0, 6.283); ctx.fill();
      const [qx, qy] = iso(cx, cy), z = R.z, rr = 4.6 * z; // 金币在屏幕坐标里竖着画，绕竖直轴旋转
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rg(ctx, qx, qy, 0, rr * 2.6, ['rgba(255,200,64,0.55)', 'rgba(255,200,64,0)']); ctx.fillRect(qx - rr * 3, qy - rr * 3, rr * 6, rr * 6); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = rg(ctx, qx - rr * 0.3, qy - rr * 0.3, 0.3, rr * 1.1, ['#fff6b0', '#e0b030', '#7a5210']); ctx.beginPath(); ctx.ellipse(qx, qy, Math.max(0.9, rr * sp), rr, 0, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,10,0.85)'; ctx.lineWidth = 0.9; ctx.stroke(); ctx.restore();
      gi.x = _gx; gi.y = _gy; continue;
    }
    if (gi.gold) { for (let i = 0; i < 4; i++) { ctx.fillStyle = rg(ctx, gi.x + i * 2 - 3, gi.y + (i % 2) * 2, 0.3, 3, ['#fff2a0', '#d8a830', '#6a4a10']); ctx.beginPath(); ctx.ellipse(gi.x + i * 2.4 - 3, gi.y + (i % 2) * 2.4, 3, 3, 0, 0, 6.283); ctx.fill(); } }
    else if (gi.pot) { const h = gi.mag ? gi.mag.h || 0 : 0, px = gi.x - h, py = gi.y - h; if (h) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(gi.x, gi.y, 3.5, 3.5, 0, 0, 6.283); ctx.fill(); } ctx.fillStyle = { hp: '#d02020', mp: '#2040e0', rj: '#a020c0' }[gi.pot]; ctx.beginPath(); ctx.arc(px, py, 4.5, 0, 6.283); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(px - 2, py - 2, 1.5, 1.5); }
    else {
      const it = gi.it, ic = itemIconC(it);
      if (it.rarity === 'unique' || it.rarity === 'set') { ctx.globalCompositeOperation = 'lighter'; blot(ctx, gi.x, gi.y, 16 + Math.sin(R.t * 3) * 2, it.rarity === 'unique' ? '#c09040' : '#40c040', 0.5); ctx.globalCompositeOperation = 'source-over'; }
      ctx.save(); ctx.translate(gi.x, gi.y); ctx.rotate(0.6); ctx.drawImage(ic, -11, -11, 22, 22); ctx.restore();
    }
    gi.x = _gx; gi.y = _gy;
  }
  screenT(ctx);
}

// ---------- 竖直物体 ----------
function entState(e, moving, atk, cast) {
  const fd = faceDir(e.face || 0);
  return { th: fd.th, left: fd.left, back: fd.back, moving, walk: e._ph || 0, atk: atk || 0, cast: cast || 0, t: R.t + (e.id || 0) * 0.37 };
}
// 受击动画进度（1 → 0）与击退位移
function hitAnim(e) { if (!(e.hitT > 0)) return 0; if (!G.paused) e.hitT -= R.dt; return Math.max(0, e.hitT / 0.3); }
function kbOff(e, h) { if (h <= 0) return [0, 0]; const d = Math.sin(h * Math.PI) * (e.hitBig ? 9 : 4.5); const wx = Math.cos(e.hitA || 0) * d, wy = Math.sin(e.hitA || 0) * d; return [(wx - wy) * R.z, (wx + wy) * 0.5 * R.z]; }
function trackWalk(e, w) { const mv = e._lw !== undefined && Math.abs(w - e._lw) > 0.01; e._lw = w; e._ph = w * 0.19; e._mvT = mv ? 0.12 : (e._mvT || 0) - R.dt; return e._mvT > 0; }
function drawObjUp(o) {
  const [sx, sy] = iso(o.x, o.y); const z = R.z; const hov = G.hoverObj === o;
  ctx.save(); ctx.translate(sx, sy); ctx.scale(z, z);
  if (hov) ctx.filter = 'brightness(1.5)';
  switch (o.type) {
    case 'chest': case 'stash': {
      const big = o.big || o.type === 'stash'; const w = big ? 18 : 14, d = big ? 11 : 9, h = big ? 9 : 7;
      const wood = o.type === 'stash' ? '#6a4020' : '#7a5228';
      const b = isoBox(ctx, w, d, h, shade(wood, 15), shade(wood, -10), shade(wood, -40));
      ctx.strokeStyle = big ? '#d0a840' : '#7a7a80'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(lerp(b.dd[0], b.cc[0], 0.25), lerp(b.dd[1], b.cc[1], 0.25)); ctx.lineTo(lerp(b.d0[0], b.c0[0], 0.25), lerp(b.d0[1], b.c0[1], 0.25)); ctx.moveTo(lerp(b.dd[0], b.cc[0], 0.75), lerp(b.dd[1], b.cc[1], 0.75)); ctx.lineTo(lerp(b.d0[0], b.c0[0], 0.75), lerp(b.d0[1], b.c0[1], 0.75)); ctx.stroke();
      if (o.used) { ctx.translate(0, -h); poly(ctx, [b.a.map((v, i) => v + (i ? h - 8 : 0)), b.b.map((v, i) => v + (i ? h - 8 : 0)), [b.b[0], b.b[1] + h], [b.a[0], b.a[1] + h]].map(p => [p[0], p[1] - 4]), shade(wood, -20), OL, 0.8); }
      else { ctx.fillStyle = '#e8c860'; ctx.fillRect((b.dd[0] + b.cc[0]) / 2 - 1.5, (b.dd[1] + b.cc[1]) / 2 - 1, 3, 3.5); }
      break;
    }
    case 'shrine': {
      isoBox(ctx, 12, 12, 4, '#6a6a70', '#4a4a50', '#2e2e34');
      ctx.translate(0, -4); isoBox(ctx, 7, 7, 26, '#7a7a82', '#56565e', '#36363c');
      if (!o.used) { ctx.globalCompositeOperation = 'lighter'; const gl = 0.6 + Math.sin(R.t * 3) * 0.3; ctx.fillStyle = rg(ctx, 0, -32, 0, 14, [`rgba(140,200,255,${gl})`, 'rgba(60,120,255,0)']); ctx.beginPath(); ctx.arc(0, -32, 14, 0, 6.283); ctx.fill(); ctx.fillStyle = `rgba(200,230,255,${gl})`; ctx.fillRect(-1, -20, 2, 8); }
      break;
    }
    case 'quest': {
      isoBox(ctx, 22, 14, 11, '#7a6a58', '#5a4c3e', '#3a3028');
      if (!o.used) { ctx.globalCompositeOperation = 'lighter'; const gl = 0.6 + Math.sin(R.t * 4) * 0.35; ctx.fillStyle = rg(ctx, 0, -18, 0, 16, [`rgba(255,220,100,${gl})`, 'rgba(255,160,0,0)']); ctx.beginPath(); ctx.arc(0, -18, 16, 0, 6.283); ctx.fill(); ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(3, -18); ctx.lineTo(0, -12); ctx.lineTo(-3, -18); ctx.fill(); }
      break;
    }
    case 'wp': { ctx.globalCompositeOperation = 'lighter'; const y = -22 + Math.sin(R.t * 2) * 3; ctx.fillStyle = rg(ctx, 0, y, 0, 12, ['rgba(180,220,255,0.9)', 'rgba(60,120,255,0)']); ctx.beginPath(); ctx.arc(0, y, 12, 0, 6.283); ctx.fill(); ctx.fillStyle = '#e0f0ff'; ctx.beginPath(); ctx.moveTo(0, y - 6); ctx.lineTo(3, y); ctx.lineTo(0, y + 6); ctx.lineTo(-3, y); ctx.fill(); if (Math.random() < 0.3) part({ x: o.x + (Math.random() - 0.5) * 30, y: o.y + (Math.random() - 0.5) * 30, z: 2, vz: 40, t: 1, s: 2, c: '#80b8ff', drag: 1 }); break; }
    case 'exit': case 'back': {
      const ex = o.type === 'exit', gc = ex ? '255,190,90' : '150,175,225', W = 17, H = 34, gl = 0.4 + Math.sin(R.t * 2) * 0.12;
      // 门洞
      const hole = () => { ctx.beginPath(); ctx.moveTo(-W, 0); ctx.lineTo(-W, -H); ctx.arc(0, -H, W, Math.PI, 0); ctx.lineTo(W, 0); ctx.closePath(); };
      hole(); ctx.fillStyle = lg(ctx, 0, -H - W, 0, 0, ['#030202', '#0a0806', '#16120d']); ctx.fill();
      ctx.save(); hole(); ctx.clip();
      // 向下延伸的台阶（越往里越窄越暗）
      for (let i = 0; i < 7; i++) { const y = -1 - i * 5.2, w = W - i * 1.5, k = 1 - i / 7; ctx.fillStyle = `rgb(${70 * k + 14 | 0},${62 * k + 12 | 0},${52 * k + 10 | 0})`; ctx.fillRect(-w, y - 2, w * 2, 2); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(-w, y, w * 2, 3.2); }
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = rg(ctx, 0, -12, 2, 30, [`rgba(${gc},${gl})`, `rgba(${gc},${gl * 0.35})`, `rgba(${gc},0)`]); ctx.fillRect(-W, -H - W, W * 2, H + W);
      ctx.restore();
      // 两侧石柱
      for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * (W + 3), 0); isoBox(ctx, 6, 6, H, '#8a8274', '#5e574c', '#3a352e'); ctx.restore(); }
      // 拱圈：石块 + 拱心石
      ctx.lineWidth = 7; ctx.strokeStyle = lg(ctx, -W, -H - W, W, -H, ['#9a9284', '#6a6458', '#4a443a']); ctx.beginPath(); ctx.arc(0, -H, W + 3, Math.PI, 0); ctx.stroke();
      ctx.lineWidth = 1; ctx.strokeStyle = OL; ctx.beginPath(); ctx.arc(0, -H, W + 6.5, Math.PI, 0); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -H, W - 0.5, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = 'rgba(20,16,12,0.8)'; for (let i = 1; i < 6; i++) { const a = Math.PI + i * Math.PI / 6; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (W - 0.5), -H + Math.sin(a) * (W - 0.5)); ctx.lineTo(Math.cos(a) * (W + 6.5), -H + Math.sin(a) * (W + 6.5)); ctx.stroke(); }
      poly(ctx, [[-4, -H - W - 8], [4, -H - W - 8], [3, -H - W + 1], [-3, -H - W + 1]], ex ? '#c8a860' : '#a8a8b4', OL, 1);
      // 拱心石上的小符号：前进 ▼ / 返回 ▲
      ctx.fillStyle = ex ? '#4a3410' : '#30303a'; ctx.beginPath(); if (ex) { ctx.moveTo(-1.8, -H - W - 5.5); ctx.lineTo(1.8, -H - W - 5.5); ctx.lineTo(0, -H - W - 2); } else { ctx.moveTo(-1.8, -H - W - 2.5); ctx.lineTo(1.8, -H - W - 2.5); ctx.lineTo(0, -H - W - 6); } ctx.fill();
      break;
    }
    case 'tp': case 'bossportal': case 'abyssnext': {
      ctx.globalCompositeOperation = 'lighter'; const c1 = o.type === 'tp' ? '90,150,255' : o.type === 'abyssnext' ? '180,100,255' : '255,110,40';
      ctx.fillStyle = rg(ctx, 0, -26, 2, 30, [`rgba(255,255,255,0.8)`, `rgba(${c1},0.6)`, `rgba(${c1},0)`]); ctx.beginPath(); ctx.ellipse(0, -26, 15, 28, 0, 0, 6.283); ctx.fill();
      for (let i = 0; i < 5; i++) { ctx.strokeStyle = `rgba(${c1},${0.8 - i * 0.12})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, -26, 14 - i * 2.4, 27 - i * 4.5, 0, R.t * (2 + i) + i, R.t * (2 + i) + i + 4); ctx.stroke(); }
      if (Math.random() < 0.5) part({ x: o.x + (Math.random() - 0.5) * 16, y: o.y + (Math.random() - 0.5) * 16, z: 10 + Math.random() * 40, vz: 20, t: 0.8, s: 2, c: `rgb(${c1})`, drag: 1 });
      break;
    }
    case 'npc': {
      ctx.restore();
      const L = NPC_LOOK[o.role]; const p = G.p; const face = Math.atan2(p.y - o.y, p.x - o.x);
      drawFigure(L, { ...faceDir(face), moving: false, walk: 0, atk: 0, cast: 0, t: R.t + o.x }, sx, sy, R.z, { hover: hov });
      return;
    }
  }
  ctx.restore();
}
// 精英脚下的圈：勇士蓝圈；金色头目双层金圈（外圈虚线旋转）；随从细圈；首领红色粗圈
function eliteRing(m, byId) {
  const r = m.r, pul = 0.75 + Math.sin(R.t * 4 + m.id) * 0.25;
  const ring = (rad, col, w, dash, off) => { ctx.strokeStyle = col; ctx.lineWidth = w; if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = off || 0; } ctx.beginPath(); ctx.arc(m.x, m.y, rad, 0, 6.283); ctx.stroke(); if (dash) ctx.setLineDash([]); };
  if (m.elite === 1) { ring(r * 1.4, 'rgba(0,0,30,0.55)', 3.2); ring(r * 1.4, 'rgba(110,150,255,' + (0.65 * pul + 0.2).toFixed(2) + ')', 1.6); }
  else if (m.elite === 2) {
    ring(r * 1.35, 'rgba(30,18,0,0.6)', 3.4); ring(r * 1.35, 'rgba(255,205,80,' + (0.7 * pul + 0.25).toFixed(2) + ')', 1.8);
    ring(r * 1.8, 'rgba(255,200,70,0.75)', 1.4, [5, 4], -R.t * 14);
  } else if (m.elite === 3) { ring(r * 2.25, 'rgba(40,0,0,0.6)', 4); ring(r * 2.25, 'rgba(255,60,30,' + (0.6 * pul + 0.3).toFixed(2) + ')', 2.2); }
  else if (m.minionOf) { const L = byId.get(m.minionOf); if (L) ring(r * 1.3, L.elite === 3 ? 'rgba(255,80,50,0.45)' : 'rgba(255,200,80,0.45)', 1, [3, 3], R.t * 8); }
}
function drawEntity(e, kind) {
  const [sx, sy] = iso(e.x, e.y);
  if (kind === 'p') {
    const p = e; const moving = trackWalk(p, p.walkT * 60);
    const st = entState(p, moving, p.swing > 0 ? Math.min(1, p.swing / (p.swingMax || 0.22)) : 0, p.castAnim > 0 ? Math.min(1, p.castAnim / (p.castMax || 0.25)) : 0);
    if (p.whirl) { st.th = Math.floor(R.t * 24) % 8 * Math.PI / 4; st.atk = 0.5; }
    const L = playerLook(p);
    if (p.dead) { drawDeadPlayer(p, L, sx, sy); return; } p._da = 0;
    const h = hitAnim(p); st.hit = h; const [kx, ky] = kbOff(p, h);
    if (p.buffs.some(b => b.pool > 0)) { ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(230,220,190,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(sx, sy - 24 * R.z, 16 * R.z, 30 * R.z, 0, 0, 6.283); ctx.stroke(); ctx.globalCompositeOperation = 'source-over'; }
    gearUnder(p, p.eq, sx + kx, sy + ky);
    drawFigure(L, st, sx + kx, sy + ky - (p.z || 0) * R.z, R.z, { flash: p.hurtFlash > 0.1, chill: p.slowT > 0, poison: !!p.poison });
    gearOver(p, p.eq);
    return;
  }
  const isAlly = kind === 'a';
  const L = isAlly ? (e.mirror ? Object.assign({}, playerLook(G.p), { cloth: '#3a2050', cape: '#1a0a2a', metal: null }) : e.merc ? mercLook(e.mercType) : ALLY_LOOK[e.kind]) : LOOK[e.kind];
  const moving = trackWalk(e, e.walk || 0);
  const st = entState(e, moving || e.chargeT > 0, e.swing > 0 ? Math.min(1, e.swing / (e.swingMax || 0.22)) : 0, e.castAnim > 0 ? Math.min(1, e.castAnim / (e.castMax || 0.25)) : 0);
  const sc = (e.r / 12) * R.z * (L.scale || 1) * (L.t === 'beast' || L.t === 'beetle' || L.t === 'spider' || L.t === 'scorpion' ? 0.95 : 1);
  const h = isAlly ? 0 : hitAnim(e); st.hit = e.elite === 3 ? h * 0.4 : h; const [kx, ky] = kbOff(e, e.elite === 3 ? h * 0.3 : h);
  drawFigure(L, st, sx + kx, sy + ky - (e.z || 0) * R.z, sc, { flash: e.flash > 0, hover: G.hoverMob === e, chill: e.slowT > 0, poison: !!e.poison, alpha: isAlly && (e.mirror || L.spirit) ? 0.78 : e.hidden ? 0.13 + Math.sin(R.t * 5 + e.id) * 0.04 : null });
  if (e.merc && G.p.merc) gearOver(e, G.p.merc.eq);
  if (e.stunT > 0) { for (let i = 0; i < 3; i++) { const a = R.t * 6 + i * 2.1; ctx.fillStyle = '#ffee40'; ctx.fillRect(sx + Math.cos(a) * 10 * R.z - 1.5, sy - figHeight(L) * sc - 6 + Math.sin(a) * 3, 3, 3); } }
  if (!isAlly && L.glow && Math.random() < 0.15) part({ x: e.x + (Math.random() - 0.5) * 10, y: e.y + (Math.random() - 0.5) * 10, z: 20 + Math.random() * 20, vz: 20, t: 0.8, s: 2, c: L.glow, drag: 1 });
  if (e.kind === 'bomber' && Math.random() < 0.5) part({ x: e.x, y: e.y, z: 22, vz: 40, vx: (Math.random() - 0.5) * 30, t: 0.5, s: 2.5, c: '#ffa040', drag: 1 });
}
function drawCorpse(c) {
  const L = LOOK[c.kind]; if (!L) return;
  if (c.t0 == null) c.t0 = c.t;
  const age = c.t0 - c.t, boss = c.elite === 3, dur = boss ? 1.5 : L.t === 'ghost' ? 1.1 : 0.8, k = Math.min(1, age / dur);
  const ka = c.ka ?? (c.face || 0) + Math.PI, slideK = 1 - (1 - Math.min(1, age / (dur * 0.7))) ** 2, slide = (c.big ? 24 : 9) * slideK * (boss ? 0.3 : 1);
  const [sx, sy] = iso(c.x + Math.cos(ka) * slide, c.y + Math.sin(ka) * slide);
  const sc = (c.r / 12) * R.z * (L.scale || 1) * (L.t === 'beast' || L.t === 'beetle' || L.t === 'spider' || L.t === 'scorpion' ? 0.95 : 1);
  const side = (Math.cos(ka) - Math.sin(ka)) >= 0 ? 1 : -1;
  const st = { th: side > 0 ? Math.PI : 0, left: side > 0, back: false, moving: false, walk: 0, atk: 0, cast: 0, t: 0, hit: 0 };
  const fade = Math.min(1, c.t / 5);
  if (L.t === 'ghost') {
    if (k >= 1) return;
    drawFigure(L, st, sx, sy - k * 34 * R.z, sc, { alpha: (1 - k) * fade });
    deathOngoing(c, L, age, k);
    return;
  }
  if ((L.t === 'beetle' || L.t === 'spider' || L.t === 'scorpion') && age > dur && age < dur + 1.6) { st.moving = true; st.walk = age * 30; }
  const el = c.elem, pk = Math.min(1, age / 0.6);
  drawFigure(L, st, sx, sy, sc, {
    fall: k, fallSide: side, dark: k >= 1 && el !== 'cold', alpha: fade,
    char: el === 'fire' ? pk : 0, frozen: el === 'cold' ? pk : 0, rot: el === 'poison' ? pk : 0,
    jolt: el === 'light' && age < 0.7 && Math.floor(age * 22) % 2 === 0,
  });
  deathOngoing(c, L, age, k);
}
function drawDeadPlayer(p, L, sx, sy) {
  if (!p._da) { p._da = 0.001; p._dka = p.hitA ?? (p.face || 0) + Math.PI; deathBurst({ x: p.x, y: p.y, r: p.r, elem: 'phys', elite: 0, big: true }, L, true); }
  if (!G.paused || true) p._da += R.dt;
  const k = Math.min(1, p._da / 0.95), side = (Math.cos(p._dka) - Math.sin(p._dka)) >= 0 ? 1 : -1;
  drawFigure(L, { th: side > 0 ? Math.PI : 0, left: side > 0, moving: false, walk: 0, atk: 0, cast: 0, t: 0, hit: 0 }, sx, sy, R.z, { fall: k, fallSide: side, dark: false });
  if (k >= 1 && !p._landed) { p._landed = true; burst(p.x, p.y, 2, 14, { v0: 20, v1: 70, vz0: 10, vz1: 40, t0: 0.6, t1: 1, p: { smoke: true, c: 'rgba(120,100,80,0.45)', s: 10, grow: 1.2, add: false } }); R.shake = Math.max(R.shake, 3); }
  if (k < 1) p._landed = false;
}

// ---------- 光照 ----------
function collectLights() {
  const L = [];
  const p = G.p; L.push({ x: p.x, y: p.y, r: 400, i: 1 });
  for (const t of R.torches) { const fl = 0.92 + Math.sin(R.t * 11 + t.seed) * 0.05 + Math.random() * 0.04; L.push({ x: t.x, y: t.y, r: t.r * fl, i: 0.95, c: '255,140,50' }); }
  for (const pr of G.projs) { const e = elemOf(pr.dmg || {}); if (e === 'phys' && pr.kind === 'arrow') continue; L.push({ x: pr.x, y: pr.y, r: pr.kind === 'arrow' ? 60 : 110, i: 0.75, c: ELEM_RGB[e] }); }
  for (const f of G.fx) { if (f.type === 'boom') L.push({ x: f.x, y: f.y, r: f.r * 3, i: f.t / f.life, c: '255,160,60' }); if (f.type === 'skybolt' || f.type === 'bolt') L.push({ x: f.x || f.pts[f.pts.length - 1][0], y: f.y || f.pts[f.pts.length - 1][1], r: 220, i: f.t / f.life, c: '255,250,180' }); }
  for (const f of G.fx) if (f.type === 'cast' && f.skt !== 'attack' && f.t / f.life > 0.5) L.push({ x: G.p.x, y: G.p.y, r: 160, i: 0.5, c: f.rgb || '170,200,255' });
  for (const d of G.delayed) if (d.mark) L.push({ x: d.x, y: d.y, r: d.r * 1.6, i: 0.5, c: d.side === 'p' ? '255,140,40' : '255,60,30' });
  for (const g of G.grounds) L.push({ x: g.x, y: g.y, r: g.r * 1.4, i: 0.55, c: ELEM_RGB[g.elem] || '255,140,50' });
  for (const o of G.objs) {
    if (o.type === 'wp') L.push({ x: o.x, y: o.y, r: 170, i: 0.8, c: '90,150,255' });
    if (o.type === 'tp') L.push({ x: o.x, y: o.y, r: 200, i: 0.9, c: '90,150,255' });
    if (o.type === 'exit' || o.type === 'back') L.push({ x: o.x, y: o.y, r: 120, i: 0.55, c: o.type === 'exit' ? '255,190,90' : '150,175,225' });
    if (o.type === 'bossportal') L.push({ x: o.x, y: o.y, r: 220, i: 0.9, c: '255,110,40' });
    if (o.type === 'abyssnext') L.push({ x: o.x, y: o.y, r: 220, i: 0.9, c: '170,90,255' });
    if (o.type === 'shrine' && !o.used) L.push({ x: o.x, y: o.y, r: 130, i: 0.7, c: '120,180,255' });
    if (o.type === 'quest' && !o.used) L.push({ x: o.x, y: o.y, r: 140, i: 0.7, c: '255,210,90' });
  }
  for (const m of G.mobs) { if (m.elite === 3) L.push({ x: m.x, y: m.y, r: 160, i: 0.5, c: '255,60,30' }); else if (m.kind === 'bomber') L.push({ x: m.x, y: m.y, r: 90, i: 0.6, c: '255,140,40' }); }
  for (const tr of G.traps) L.push({ x: tr.x, y: tr.y, r: 70, i: 0.6, c: '255,250,120' });
  return L;
}
const LSPR = new Map();
function lightSpr(c) { let s = LSPR.get(c); if (s) return s; s = mkC(96, 96); const g = s.getContext('2d'); g.fillStyle = rg(g, 48, 48, 0, 48, [`rgba(${c},1)`, `rgba(${c},0)`]); g.fillRect(0, 0, 96, 96); LSPR.set(c, s); return s; }
function drawLighting(lights) {
  const LW2 = Math.ceil(VW / 2), LH2 = Math.ceil(VH / 2);
  if (!R.light || R.light.width !== LW2 || R.light.height !== LH2) { R.light = mkC(LW2, LH2); R.lctx = R.light.getContext('2d'); }
  const lc = R.lctx; lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.clearRect(0, 0, LW2, LH2);
  lc.fillStyle = `rgba(4,3,8,${R.amb})`; lc.fillRect(0, 0, LW2, LH2); lc.setTransform(0.5, 0, 0, 0.5, 0, 0);
  lc.globalCompositeOperation = 'destination-out';
  for (const L of lights) {
    const [sx, sy] = iso(L.x, L.y); const rr = L.r * R.z; if (sx < -rr || sx > VW + rr || sy < -rr || sy > VH + rr) continue;
    lc.save(); lc.translate(sx, sy - 14 * R.z); lc.scale(1, 0.66);
    lc.fillStyle = rg(lc, 0, 0, 0, rr, [`rgba(0,0,0,${L.i})`, `rgba(0,0,0,${L.i * 0.7})`, 'rgba(0,0,0,0)']); lc.fillRect(-rr, -rr, rr * 2, rr * 2); lc.restore();
  }
  screenT(ctx); ctx.drawImage(R.light, 0, 0, LW2 * 2, LH2 * 2);
  ctx.globalCompositeOperation = 'lighter';
  for (const L of lights) if (L.c) {
    const [sx, sy] = iso(L.x, L.y); const rr = L.r * R.z * 0.7; if (sx < -rr || sx > VW + rr || sy < -rr || sy > VH + rr) continue;
    ctx.save(); ctx.translate(sx, sy - 10 * R.z); ctx.scale(1, 0.66); ctx.globalAlpha = 0.2 * L.i; ctx.drawImage(lightSpr(L.c), -rr, -rr, rr * 2, rr * 2); ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
}
// ---------- 天气、调色、暗角 ----------
const WEATHER = { dirt: ['ash', 50], sand: ['dust', 60], jungle: ['fly', 45], hell: ['ember', 80], snow: ['snow', 180], slab: ['mote', 30], town: ['ash', 30] };
function drawWeather(dt) {
  const [kind, n] = WEATHER[R.style] || ['mote', 20];
  while (R.weather.length < n) R.weather.push({ x: Math.random() * VW, y: Math.random() * VH, ph: Math.random() * 6, s: 0.5 + Math.random() });
  ctx.globalCompositeOperation = kind === 'ember' || kind === 'fly' ? 'lighter' : 'source-over';
  for (const w of R.weather) {
    w.ph += dt;
    if (kind === 'snow') { w.y += (40 + w.s * 50) * dt; w.x += Math.sin(w.ph) * 20 * dt - 15 * dt; }
    else if (kind === 'ember') { w.y -= (30 + w.s * 40) * dt; w.x += Math.sin(w.ph * 2) * 25 * dt; }
    else if (kind === 'dust') { w.x += (60 + w.s * 80) * dt; w.y += Math.sin(w.ph) * 10 * dt; }
    else { w.y += (8 + w.s * 10) * dt; w.x += Math.sin(w.ph * 0.7) * 12 * dt; }
    if (w.y > VH + 10) w.y = -10; if (w.y < -10) w.y = VH + 10; if (w.x > VW + 10) w.x = -10; if (w.x < -10) w.x = VW + 10;
    const a = kind === 'fly' ? 0.4 + Math.sin(w.ph * 3) * 0.4 : kind === 'mote' ? 0.25 : 0.7;
    ctx.fillStyle = { snow: `rgba(240,248,255,${a})`, ember: `rgba(255,140,40,${a})`, fly: `rgba(200,255,120,${a})`, dust: 'rgba(220,190,140,0.35)', ash: 'rgba(160,150,140,0.5)', mote: 'rgba(220,210,190,0.25)' }[kind];
    const s = (kind === 'snow' ? 2.2 : kind === 'dust' ? 1.5 : 1.8) * w.s; ctx.fillRect(w.x, w.y, s, s);
  }
  ctx.globalCompositeOperation = 'source-over';
}
const GRADE = { dirt: 'rgba(255,215,170,0.5)', sand: 'rgba(255,230,180,0.45)', jungle: 'rgba(190,255,190,0.45)', hell: 'rgba(255,170,140,0.5)', snow: 'rgba(200,225,255,0.45)', slab: 'rgba(220,205,190,0.45)', town: 'rgba(255,225,190,0.4)' };
function drawGrade() {
  ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = GRADE[R.style] || '#fff'; ctx.fillRect(0, 0, VW, VH);
  ctx.globalCompositeOperation = 'source-over';
  if (!R.vign) { R.vign = mkC(VW, VH); const g = R.vign.getContext('2d'); g.fillStyle = rg(g, VW / 2, VH / 2, Math.min(VW, VH) * 0.35, Math.max(VW, VH) * 0.75, ['rgba(0,0,0,0)', 'rgba(0,0,0,0.7)']); g.fillRect(0, 0, VW, VH); }
  ctx.drawImage(R.vign, 0, 0);
}

// ---------- 主绘制 ----------
function drawWorld() {
  const now = performance.now(); R.dt = Math.min(0.05, (now - R.last) / 1000); R.last = now;
  const dt = G.paused ? 0 : R.dt; R.t += dt;
  prepareMap();
  const p = G.p, m = G.map;
  R.shake = Math.max(0, R.shake - dt * 25);
  const shx = (Math.random() - 0.5) * R.shake, shy = (Math.random() - 0.5) * R.shake;
  R.ox = VW / 2 - (p.x - p.y) * R.z + shx; R.oy = VH / 2 - 50 - (p.x + p.y) * 0.5 * R.z + shy;
  for (const f of G.fx) if (!R.seen.has(f)) { R.seen.add(f); spawnFromFx(f); }
  for (const c of G.corpses) if (!R.seen.has(c)) { R.seen.add(c); deathBurst(c, LOOK[c.kind]); for (let i = 0; i < 10; i++) part({ x: c.x, y: c.y, z: 16, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160, vz: 80 + Math.random() * 100, grav: 420, t: 1, s: 2, c: '#900808', add: false, blood: true }); }
  updateParts(dt);
  screenT(ctx); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, VW, VH);
  // 可见范围
  const cs = [unIso(0, -60), unIso(VW, -60), unIso(0, VH + 140 * R.z), unIso(VW, VH + 140 * R.z)];
  const minX = Math.min(...cs.map(c => c.x)) - 64, maxX = Math.max(...cs.map(c => c.x)) + 64, minY = Math.min(...cs.map(c => c.y)) - 64, maxY = Math.max(...cs.map(c => c.y)) + 64;
  // 地面
  groundT(ctx); ctx.imageSmoothingEnabled = true;
  drawFloorChunks(m, minX, minY, maxX, maxY);
  R.vb = [minX, minY, maxX, maxY];
  drawGround();
  drawParts(false);
  // 排序层
  const [psx, psy] = iso(p.x, p.y); const pd = p.x + p.y;
  const list = [];
  const inB = (x, y) => x > minX && x < maxX && y > minY && y < maxY;
  for (const w of R.walls) { const x = w.tx * TILE, y = w.ty * TILE; if (inB(x, y)) list.push([w.d, 0, w]); }
  for (const pr of R.props) if (inB(pr.x, pr.y)) list.push([pr.d, 1, pr]);
  for (const o of G.objs) if (inB(o.x, o.y)) list.push([o.x + o.y, 2, o]);
  for (const c of G.corpses) if (inB(c.x, c.y)) list.push([c.x + c.y - (c.t0 != null && c.t0 - c.t > 0.5 ? 20 : 0), 3, c]);
  for (const mm of G.mobs) if (inB(mm.x, mm.y)) list.push([mm.x + mm.y, 4, mm]);
  for (const a of G.allies) if (inB(a.x, a.y)) list.push([a.x + a.y, 5, a]);
  list.push([pd, 6, p]);
  list.sort((a, b) => a[0] - b[0]);
  for (const [d, k, o] of list) {
    if (k === 0) {
      const [sx, sy] = iso(o.tx * TILE, o.ty * TILE); const s = o.s;
      let al = 1;
      if (d > pd + 16) { const dx = sx - psx, dy = sy - psy; if (Math.abs(dx) < 150 * R.z && dy > -10 * R.z && dy < 170 * R.z) al = 0.32; }
      ctx.globalAlpha = al; ctx.drawImage(s.c, sx - 32 * R.z, sy - (s.h + s.T) * R.z, 64 * R.z, (32 + s.h + s.T) * R.z); ctx.globalAlpha = 1;
    } else if (k === 1) {
      const [sx, sy] = iso(o.x, o.y); let al = 1;
      if (o.tall && d > pd) { const dx = sx - psx, dy = sy - psy; if (Math.abs(dx) < 70 * R.z && dy > 0 && dy < 110 * R.z) al = 0.4; }
      drawSpr(o.s, sx, sy, al);
    } else if (k === 2) drawObjUp(o);
    else if (k === 3) drawCorpse(o);
    else if (k === 4) drawEntity(o, 'm');
    else if (k === 5) drawEntity(o, 'a');
    else drawEntity(o, 'p');
  }
  drawLighting(collectLights());
  drawProjs();
  drawFxUp();
  drawParts(true);
  drawWeather(dt);
  drawFlash(dt);
  drawGrade();
}
