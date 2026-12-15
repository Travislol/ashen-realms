'use strict';
// ================= 技能特效（华丽版） =================
// 全部为程序化绘制：缓存的光晕精灵 + 粒子 + 拖尾 + 冲击波 + 魔法阵
const GLOW = new Map();
function glowSpr(c, soft) {
  const key = (soft ? 's' : 'g') + c; let s = GLOW.get(key); if (s) return s;
  s = mkC(64, 64); const g = s.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (soft) { gr.addColorStop(0, `rgba(${c},0.55)`); gr.addColorStop(0.5, `rgba(${c},0.22)`); gr.addColorStop(1, `rgba(${c},0)`); }
  else { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.14, `rgba(${c},0.95)`); gr.addColorStop(0.42, `rgba(${c},0.32)`); gr.addColorStop(1, `rgba(${c},0)`); }
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64); GLOW.set(key, s); return s;
}
function glowAt(x, y, r, c, a = 1, soft) { if (r <= 0.5 || a <= 0.01) return; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(glowSpr(c, soft), x - r, y - r, r * 2, r * 2); }
function rgbOf(color) { const [r, g, b] = parseC(color); return `${r},${g},${b}`; }
function elemOfColor(color) { const [r, g, b] = parseC(color); if (Math.max(r, g, b) - Math.min(r, g, b) < 34) return 'phys'; if (g > r * 1.15 && g > b) return 'poison'; if (b > r * 1.05 && b > g * 0.9 && r > g * 0.85) return 'magic'; if (b > r) return 'cold'; if (r > 200 && g > 200 && b < 170) return 'light'; if (r > g * 1.3) return 'fire'; return 'phys'; }
const EC = { fire: '255,120,30', cold: '130,205,255', light: '255,240,140', poison: '120,240,60', magic: '190,120,255', phys: '255,240,220' };
const EC2 = { fire: '255,220,140', cold: '230,250,255', light: '255,255,230', poison: '220,255,170', magic: '240,210,255', phys: '255,255,255' };
function scr(x, y, z = 0) { const [a, b] = iso(x, y); return [a, b - z * R.z]; }
R.flash = 0; R.prevProjs = []; R.fxMap = null;

// ---------- 粒子 ----------
function drawParts(add) {
  const z = R.z;
  for (const p of R.parts) {
    if (!!p.add !== add) continue;
    const [sx, sy0] = iso(p.x, p.y); const sy = sy0 - p.z * z; if (sx < -40 || sy < -40 || sx > VW + 40 || sy > VH + 40) continue;
    const k = p.t / p.life, a = Math.min(1, k * 1.6) * p.fade, s = p.s * z * (p.grow ? 1 + (1 - k) * p.grow : 1);
    ctx.globalCompositeOperation = add ? 'lighter' : 'source-over';
    if (p.glow) glowAt(sx, sy, s, p.glow, a);
    else if (p.smoke) glowAt(sx, sy, s, p.rgb || (p.rgb = rgbOf(p.c)), a * (p.sa || 1), true);
    else if (p.streak) {
      const dx = (p.vx - p.vy) * z, dy = (p.vx + p.vy) * 0.5 * z - p.vz * z;
      ctx.globalAlpha = a; ctx.strokeStyle = p.c; ctx.lineWidth = Math.max(0.8, s * 0.45); ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx - dx * p.streak, sy - dy * p.streak); ctx.stroke();
    } else if (p.shard) {
      ctx.globalAlpha = a; ctx.save(); ctx.translate(sx, sy); ctx.rotate((p.rot || 0) + R.t * (p.spin || 0)); ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.moveTo(0, -s * 1.4); ctx.lineTo(s * 0.45, 0); ctx.lineTo(0, s * 1.4); ctx.lineTo(-s * 0.45, 0); ctx.closePath(); ctx.fill(); ctx.restore();
    } else { ctx.globalAlpha = a; ctx.fillStyle = p.c; ctx.fillRect(sx - s / 2, sy - s / 2, s, s); }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
const rr = (a, b) => a + Math.random() * (b - a);
function burst(x, y, z, n, o) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = rr(o.v0 || 40, o.v1 || 200); part(Object.assign({ x, y, z, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: rr(o.vz0 || 0, o.vz1 || 120) }, o.p, { t: rr(o.t0 || 0.3, o.t1 || 0.7) })); } }
function sparks(x, y, z, n, c, v = 260) { burst(x, y, z, n, { v0: v * 0.3, v1: v, vz0: 20, vz1: v * 0.6, t0: 0.18, t1: 0.42, p: { streak: 0.045, c, s: 1.8, grav: 380, drag: 0.93 } }); }
function motes(x, y, z, n, rgb, sp = 60) { burst(x, y, z, n, { v0: 5, v1: sp, vz0: 20, vz1: 90, t0: 0.5, t1: 1.1, p: { glow: rgb, s: rr(2.4, 4.2), drag: 0.95 } }); }

// ---------- 新特效触发 ----------
function spawnFromFx(f) {
  switch (f.type) {
    case 'hit': {
      const n = f.big ? 16 : 7;
      for (let i = 0; i < n; i++) part({ x: f.x, y: f.y, z: 18 + Math.random() * 10, vx: rr(-150, 150), vy: rr(-150, 150), vz: rr(60, 160), grav: 420, t: 1, s: rr(1.6, 3.2), c: f.bone ? '#e8e0c8' : (Math.random() < 0.5 ? '#a00c0c' : '#6a0606'), add: false, blood: !f.bone, drag: 0.98 });
      const e = EC[f.e] ? f.e : 'phys', a = f.a || 0;
      part({ x: f.x, y: f.y, z: 22, t: f.big ? 0.16 : 0.12, s: f.big ? 30 : 16, glow: EC[e] });
      part({ x: f.x, y: f.y, z: 22, t: 0.08, s: f.big ? 14 : 8, glow: '255,255,255' });
      sparks(f.x, f.y, 22, f.big ? 8 : 4, '#fff0c0', 220);
      // 顺着打击方向喷出的元素色火花
      for (let i = 0, n = f.big ? 11 : 5; i < n; i++) { const an = a + rr(-0.55, 0.55), v = rr(160, f.big ? 440 : 300); part({ x: f.x, y: f.y, z: 20, vx: Math.cos(an) * v, vy: Math.sin(an) * v, vz: rr(30, 170), grav: 320, drag: 0.9, t: rr(0.16, 0.34), s: 2, streak: 0.05, c: `rgb(${i % 2 ? EC[e] : EC2[e]})` }); }
      if (f.crit) { G.fx.push({ type: 'ring', x: f.x, y: f.y, r: 6, maxR: 34, t: 0.22, life: 0.22, c: '#ffe080', w: 3 }); R.flash = Math.max(R.flash, 0.04); }
      break;
    }
    case 'boom': {
      const e = elemOfColor(f.c), c1 = EC[e], c2 = EC2[e], r = f.r;
      part({ x: f.x, y: f.y, z: 14, t: 0.16, s: r * 1.5, glow: c2 });
      for (let i = 0; i < 12; i++) { const a = Math.random() * 6.283, d = Math.random() * r * 0.4; part({ x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, z: rr(6, 30), vx: Math.cos(a) * rr(30, 120), vy: Math.sin(a) * rr(30, 120), vz: rr(20, 90), t: rr(0.3, 0.6), s: rr(r * 0.25, r * 0.45), grow: 0.8, glow: c1, drag: 0.9 }); }
      sparks(f.x, f.y, 12, 26, `rgb(${c2})`, 120 + r * 3);
      if (e === 'cold') burst(f.x, f.y, 14, 18, { v0: 60, v1: 160 + r, vz0: 60, vz1: 220, t0: 0.5, t1: 0.9, p: { shard: 1, c: '#e0f6ff', s: rr(2, 3.4), grav: 420, rot: Math.random() * 3, spin: rr(-8, 8), add: true } });
      else burst(f.x, f.y, 10, 18, { v0: 20, v1: 90, vz0: 60, vz1: 200, t0: 0.7, t1: 1.4, p: { glow: c1, s: rr(1.6, 2.8), grav: 60, drag: 0.97 } });
      for (let i = 0; i < 10; i++) part({ x: f.x + rr(-0.5, 0.5) * r, y: f.y + rr(-0.5, 0.5) * r, z: rr(8, 30), vz: rr(20, 50), vx: rr(-20, 20), vy: rr(-20, 20), t: rr(1, 1.8), s: rr(10, 18), grow: 1.6, c: e === 'poison' ? 'rgba(60,120,30,0.5)' : e === 'cold' ? 'rgba(180,210,240,0.45)' : 'rgba(40,32,28,0.6)', add: false, smoke: true, drag: 0.97 });
      for (let i = 0; i < 14; i++) part({ x: f.x, y: f.y, z: 10, vx: rr(-1, 1) * 200, vy: rr(-1, 1) * 200, vz: rr(80, 240), grav: 520, t: 1, s: rr(1.4, 2.6), c: e === 'cold' ? '#b0d8f0' : '#2a1c14', add: false, drag: 0.98 });
      decal({ x: f.x, y: f.y, r: r * 0.75, c: e === 'cold' ? '#a0d8ff' : e === 'poison' ? '#1a3a08' : '#0a0604', a: e === 'cold' ? 0.3 : 0.6, t: 18 });
      R.shake = Math.max(R.shake, Math.min(10, r / 10));
      if (r > 80) R.flash = Math.max(R.flash, 0.12);
      if (r >= 200) {
        if (e === 'light') for (let i = 0; i < 7; i++) { const an = i / 7 * 6.283 + Math.random(), d = rr(0.3, 0.9) * r; G.fx.push({ type: 'skybolt', x: f.x + Math.cos(an) * d, y: f.y + Math.sin(an) * d, t: 0.3, life: 0.3, c: '#ffff90', vis: 1 }); }
        else if (e === 'magic') for (let i = 0; i < 40; i++) { const an = Math.random() * 6.283, d = rr(0.6, 1) * r; part({ x: f.x + Math.cos(an) * d, y: f.y + Math.sin(an) * d, z: rr(4, 40), vx: -Math.cos(an) * d * 2, vy: -Math.sin(an) * d * 2, t: 0.45, s: rr(2.4, 4), glow: '200,120,255', drag: 0.96 }); }
        else if (e === 'fire') for (let i = 0; i < 24; i++) { const an = Math.random() * 6.283, d = rr(0.2, 0.95) * r; part({ x: f.x + Math.cos(an) * d, y: f.y + Math.sin(an) * d, z: 2, vz: rr(60, 160), t: rr(0.5, 0.9), s: rr(6, 12), glow: Math.random() < 0.5 ? '255,110,20' : '255,170,60', drag: 0.95 }); }
        else if (e === 'poison') for (let i = 0; i < 20; i++) { const an = Math.random() * 6.283, d = rr(0.2, 0.95) * r; part({ x: f.x + Math.cos(an) * d, y: f.y + Math.sin(an) * d, z: 6, vz: rr(10, 30), t: rr(1.2, 2), s: rr(16, 26), grow: 1.2, c: 'rgba(90,200,40,0.45)', smoke: true, add: true, sa: 0.7 }); }
      }
      break;
    }
    case 'ring': {
      if (f.w >= 4) {
        const c = rgbOf(f.c), grow = f.maxR > f.r;
        for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283 + Math.random() * 0.1, sp = (f.maxR - f.r) / f.life; part({ x: f.x + Math.cos(a) * f.r, y: f.y + Math.sin(a) * f.r, z: rr(4, 14), vx: Math.cos(a) * sp * rr(0.8, 1.05), vy: Math.sin(a) * sp * rr(0.8, 1.05), vz: rr(0, 40), drag: 0.97, t: f.life * rr(0.8, 1.1), s: rr(2.4, 4.6), glow: c }); }
        if (grow && f.maxR > 120) { burst(f.x, f.y, 6, 18, { v0: f.maxR, v1: f.maxR * 2.4, vz0: 20, vz1: 120, t0: 0.25, t1: 0.45, p: { streak: 0.04, c: `rgb(${c})`, s: 2.2, drag: 0.95 } }); }
        const e = elemOfColor(f.c);
        if (e === 'cold' && grow) for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, d = rr(0.3, 1) * f.maxR; part({ x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, z: 4, vz: rr(80, 200), grav: 500, t: rr(0.4, 0.8), s: rr(2.2, 4), shard: 1, c: '#e8f8ff', rot: rr(-0.5, 0.5), add: true }); }
        if (f.c === '#c0905a' || f.c === '#d0a070') { for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, d = rr(0.2, 1) * f.maxR; part({ x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, z: 2, vz: rr(100, 260), vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, grav: 600, t: 1, s: rr(2, 4), c: '#6a5038', add: false }); part({ x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, z: 6, vz: 20, t: 1.2, s: rr(10, 16), grow: 1.4, c: 'rgba(120,100,70,0.45)', add: false, smoke: true }); } R.shake = Math.max(R.shake, 7); }
      }
      break;
    }
    case 'bolt': { const [x, y] = f.pts[f.pts.length - 1]; sparks(x, y, 16, 12, '#fffbd0', 300); part({ x, y, z: 16, t: 0.2, s: 26, glow: '255,250,170' }); break; }
    case 'skybolt': R.shake = Math.max(R.shake, 3); R.flash = Math.max(R.flash, 0.1); sparks(f.x, f.y, 4, 18, '#ffffd0', 340); part({ x: f.x, y: f.y, z: 6, t: 0.25, s: 46, glow: '255,250,170' }); decal({ x: f.x, y: f.y, r: 16, c: '#0a0806', a: 0.5, t: 10 }); break;
    case 'spark': sparks(f.x, f.y, 14, 8, f.c, 200); part({ x: f.x, y: f.y, z: 14, t: 0.14, s: 14, glow: rgbOf(f.c) }); break;
    case 'slash': { const a = f.a; for (let i = 0; i < 6; i++) part({ x: f.x, y: f.y, z: 20, vx: Math.cos(a + rr(-0.8, 0.8)) * rr(100, 260), vy: Math.sin(a + rr(-0.8, 0.8)) * rr(100, 260), vz: rr(0, 120), grav: 300, t: 0.3, s: 1.8, streak: 0.04, c: f.c }); break; }
    case 'cast': {
      const c = f.rgb = EC[f.elem] || rgbOf(f.c || '#a0c0ff');
      if (f.skt === 'buff') { for (let i = 0; i < 26; i++) { const a = Math.random() * 6.283, d = rr(8, 26); part({ x: f.x + Math.cos(a) * d, y: f.y + Math.sin(a) * d, z: rr(0, 10), vz: rr(60, 160), t: rr(0.6, 1.1), s: rr(2, 4), glow: c, drag: 0.98 }); } }
      else if (f.skt === 'teleport') { motes(f.x, f.y, 20, 24, '170,200,255', 120); part({ x: f.x, y: f.y, z: 30, t: 0.25, s: 60, glow: '170,200,255' }); motes(f.tx, f.ty, 20, 30, '170,200,255', 160); part({ x: f.tx, y: f.ty, z: 30, t: 0.3, s: 70, glow: '200,220,255' }); }
      else if (f.skt === 'curse') { for (let i = 0; i < 30; i++) { const a = Math.random() * 6.283, d = rr(0, 130); part({ x: f.tx + Math.cos(a) * d, y: f.ty + Math.sin(a) * d, z: 2, vz: rr(30, 80), t: rr(0.8, 1.4), s: rr(8, 14), grow: 1, c: 'rgba(120,20,50,0.5)', add: false, smoke: true }); } motes(f.tx, f.ty, 10, 18, '255,60,110', 90); }
      else motes(f.x, f.y, 34, 8, c, 50);
      break;
    }
    case 'mcast': {
      const e = elemOfColor(f.c), c = EC[e], hx = f.x + Math.cos(f.a) * 10, hy = f.y + Math.sin(f.a) * 10;
      part({ x: hx, y: hy, z: 34, t: 0.2, s: f.caster ? 22 : 10, glow: f.caster ? c : '255,240,220' });
      if (f.caster) { for (let i = 0; i < 10; i++) { const an = Math.random() * 6.283, d = rr(14, 26); part({ x: hx + Math.cos(an) * d, y: hy + Math.sin(an) * d, z: 34 + rr(-8, 8), vx: -Math.cos(an) * d * 4, vy: -Math.sin(an) * d * 4, t: 0.22, s: rr(1.8, 3), glow: c, drag: 0.9 }); } }
      break;
    }
    case 'mhit': {
      const e = elemOfColor(f.c), c = EC[e];
      part({ x: f.x, y: f.y, z: 24, t: 0.14, s: f.big ? 34 : 20, glow: e === 'phys' ? '255,120,90' : EC2[e] });
      if (e === 'fire') burst(f.x, f.y, 20, 14, { v0: 30, v1: 140, vz0: 40, vz1: 160, t0: 0.3, t1: 0.6, p: { glow: Math.random() < 0.5 ? '255,120,30' : '255,180,60', s: rr(3, 6), drag: 0.92 } });
      else if (e === 'cold') burst(f.x, f.y, 22, 12, { v0: 60, v1: 180, vz0: 60, vz1: 200, t0: 0.4, t1: 0.7, p: { shard: 1, c: '#e8f8ff', s: rr(2, 3.2), grav: 420, add: true, rot: Math.random() * 3, spin: 7 } });
      else if (e === 'poison') { burst(f.x, f.y, 20, 12, { v0: 20, v1: 110, vz0: 30, vz1: 140, t0: 0.4, t1: 0.8, p: { glow: c, s: rr(2, 3.4), grav: 360 } }); part({ x: f.x, y: f.y, z: 16, vz: 20, t: 1, s: 16, grow: 1, c: 'rgba(90,200,40,0.4)', smoke: true, add: true }); }
      else if (e === 'light') sparks(f.x, f.y, 24, 16, '#ffffb0', 320);
      else sparks(f.x, f.y, 22, f.big ? 12 : 6, '#ffd0b0', 240);
      if (f.big) R.shake = Math.max(R.shake, 4);
      break;
    }
    case 'mcharge': {
      for (let i = 0; i < 12; i++) part({ x: f.x + rr(-10, 10), y: f.y + rr(-10, 10), z: 2, vx: rr(-40, 40) - Math.cos(f.a) * 60, vy: rr(-40, 40) - Math.sin(f.a) * 60, vz: rr(10, 40), t: rr(0.6, 1), s: rr(8, 14), grow: 1.2, c: 'rgba(110,90,70,0.45)', add: false, smoke: true, drag: 0.94 });
      part({ x: f.x, y: f.y, z: 20, t: 0.2, s: f.big ? 50 : 26, glow: EC[elemOfColor(f.c)] });
      if (f.big) R.shake = Math.max(R.shake, 5);
      break;
    }
    case 'bosscast': {
      const e = f.elem || elemOfColor(f.c), c = EC[e];
      for (let i = 0; i < 30; i++) { const an = Math.random() * 6.283, d = rr(60, 140); part({ x: f.x + Math.cos(an) * d, y: f.y + Math.sin(an) * d, z: rr(10, 70), vx: -Math.cos(an) * d * 2.6, vy: -Math.sin(an) * d * 2.6, vz: rr(-20, 20), t: 0.38, s: rr(2.4, 4.4), glow: c, drag: 0.97 }); }
      part({ x: f.x, y: f.y, z: 50, t: 0.5, s: 70, glow: c });
      if (f.pat === 'meteor') { R.flash = Math.max(R.flash, 0.08); for (let i = 0; i < 12; i++) part({ x: f.x + rr(-12, 12), y: f.y + rr(-12, 12), z: 60, vz: rr(300, 520), t: 0.5, s: 2.4, streak: 0.05, c: `rgb(${i % 2 ? EC[e] : EC2[e]})` }); }
      if (f.pat === 'summon') for (let i = 0; i < 20; i++) part({ x: f.x + rr(-60, 60), y: f.y + rr(-60, 60), z: 2, vz: rr(20, 60), t: rr(1, 1.6), s: rr(12, 20), grow: 1.3, c: 'rgba(60,20,80,0.55)', add: false, smoke: true });
      break;
    }
    case 'summon': {
      const c = f.kind === 'mob' ? '200,80,255' : f.kind === 'skeleton' ? '120,255,140' : f.kind === 'shadow' ? '170,90,230' : '140,220,255';
      part({ x: f.x, y: f.y, z: 10, t: 0.3, s: 50, glow: c });
      for (let i = 0; i < 16; i++) part({ x: f.x + rr(-14, 14), y: f.y + rr(-14, 14), z: 2, vz: rr(30, 90), t: rr(0.8, 1.4), s: rr(8, 14), grow: 1.4, c: f.kind === 'skeleton' ? 'rgba(60,140,60,0.5)' : 'rgba(80,70,120,0.5)', add: false, smoke: true });
      burst(f.x, f.y, 4, 24, { v0: 10, v1: 50, vz0: 80, vz1: 200, t0: 0.6, t1: 1.1, p: { glow: c, s: 3, drag: 0.97 } });
      if (f.kind === 'skeleton') burst(f.x, f.y, 2, 10, { v0: 40, v1: 120, vz0: 120, vz1: 220, t0: 0.6, t1: 0.9, p: { c: '#e8e0c8', s: 2, grav: 500, add: false } });
      break;
    }
  }
}

// ---------- 魔法阵（地面层，世界坐标下绘制） ----------
function runeCircle(x, y, r, rgb, a, rot, points) {
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * 0.5; ctx.drawImage(glowSpr(rgb, true), -r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
  ctx.globalAlpha = a;
  ctx.strokeStyle = `rgba(${rgb},0.9)`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
  ctx.lineWidth = 0.9; ctx.beginPath(); ctx.arc(0, 0, r * 0.84, 0, 6.283); ctx.stroke();
  ctx.save(); ctx.rotate(rot);
  // 符文刻度
  ctx.lineWidth = 1.1; ctx.beginPath();
  for (let i = 0; i < 24; i++) { const an = i / 24 * 6.283, c = Math.cos(an), s = Math.sin(an); const r1 = r * 0.86, r2 = r * (i % 3 ? 0.94 : 0.98); ctx.moveTo(c * r1, s * r1); ctx.lineTo(c * r2, s * r2); if (i % 3 === 0) { const t = an + 0.08; ctx.moveTo(Math.cos(t) * r * 0.9, Math.sin(t) * r * 0.9); ctx.lineTo(Math.cos(t + 0.1) * r * 0.95, Math.sin(t + 0.1) * r * 0.95); } }
  ctx.stroke();
  // 内部星形
  const n = points || 6, rs = r * 0.8; ctx.lineWidth = 1.3; ctx.beginPath();
  const V = (i) => { const an = i / n * 6.283 - Math.PI / 2; return [Math.cos(an) * rs, Math.sin(an) * rs]; };
  if (n % 2) { for (let i = 0; i <= n; i++) { const [x, y] = V((i * 2) % n); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } }
  else { for (const off of [0, 1]) { for (let i = 0; i <= n / 2; i++) { const [x, y] = V((i * 2 + off) % n); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } } }
  ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.rotate(-rot * 1.6); ctx.lineWidth = 0.8; ctx.setLineDash([r * 0.12, r * 0.08]); ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
  ctx.restore();
}
function shockRing(x, y, r, w, rgb, a) {
  if (r < 1) return;
  ctx.globalCompositeOperation = 'lighter';
  for (const [k, al] of [[3.2, 0.12], [1.8, 0.25], [1, 0.6], [0.4, 0.9]]) { ctx.strokeStyle = `rgba(${rgb},${al * a})`; ctx.lineWidth = w * k; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.stroke(); }
  ctx.strokeStyle = `rgba(255,255,255,${0.5 * a})`; ctx.lineWidth = Math.max(0.6, w * 0.18); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.stroke();
}
function drawGroundFx() {
  ctx.save();
  // 持续地面效果
  for (const g of G.grounds) {
    const a = Math.min(1, g.t / 0.5, (g.max - g.t + 0.05) / 0.3), e = g.elem || (g.kind === 'fire' ? 'fire' : g.kind === 'rain' ? 'phys' : elemOfColor(g.c || '#ff6020')), c = EC[e];
    ctx.globalCompositeOperation = 'lighter';
    if (g.kind === 'rain') { ctx.strokeStyle = `rgba(230,230,220,${0.35 * a})`; ctx.lineWidth = 1.2; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.arc(g.x, g.y, g.r, R.t, R.t + 6.283); ctx.stroke(); ctx.setLineDash([]); continue; }
    glowAt(g.x, g.y, g.r * 1.25, c, 0.45 * a, true);
    if (g.follow) {
      ctx.save(); ctx.translate(g.x, g.y);
      for (let i = 0; i < 3; i++) { ctx.rotate(R.t * 2.2 + i * 2.09); ctx.strokeStyle = `rgba(${c},${0.45 * a})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, g.r * (0.55 + i * 0.18), 0, 2.2); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${0.35 * a})`; ctx.lineWidth = 1; ctx.stroke(); }
      ctx.restore();
    } else if (e === 'poison') {
      // 地面毒藤
      if (!g.vines) { g.vines = []; for (let i = 0; i < 9; i++) { const an = Math.random() * 6.283, d = Math.random() * g.r * 0.7; g.vines.push({ x: g.x + Math.cos(an) * d, y: g.y + Math.sin(an) * d, a: Math.random() * 6.283, L: rr(20, 45) }); } }
      ctx.globalCompositeOperation = 'source-over'; const grow = Math.min(1, (g.max - g.t) / 0.6);
      for (const v of g.vines) { ctx.strokeStyle = `rgba(40,90,20,${0.9 * a})`; ctx.lineWidth = 2.6; ctx.beginPath(); let x = v.x, y = v.y, an = v.a; ctx.moveTo(x, y); for (let k = 0; k < 8 * grow; k++) { an += Math.sin(k + v.a) * 0.7; x += Math.cos(an) * v.L / 8; y += Math.sin(an) * v.L / 8; ctx.lineTo(x, y); } ctx.stroke(); ctx.strokeStyle = `rgba(120,200,60,${0.6 * a})`; ctx.lineWidth = 0.8; ctx.stroke(); ctx.fillStyle = `rgba(190,60,200,${0.8 * a})`; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.283); ctx.fill(); }
      ctx.globalCompositeOperation = 'lighter';
    } else if (e === 'fire') {
      glowAt(g.x, g.y, g.r * 0.8, '255,90,10', 0.5 * a * (0.85 + Math.sin(R.t * 9) * 0.15));
    }
  }
  // 落点魔法阵
  for (const d of G.delayed) {
    const k = 1 - d.t / (d.maxT || d.t || 1), me = d.side === 'p' ? 'fire' : elemOfColor(d.c || '#ff3020'), rgb = d.side === 'p' ? '255,140,40' : me === 'fire' || me === 'phys' ? '255,50,30' : EC[me];
    if (d.mark) runeCircle(d.x, d.y, d.r * (1.05 - k * 0.15), rgb, 0.35 + k * 0.55, R.t * 1.5, 5);
    else { glowAt(d.x, d.y, d.r * 0.6 * (1 - d.t), rgbOf(d.c || '#ff6020'), 0.5, true); }
  }
  // 冲击波 / 爆炸 / 施法法阵
  for (const f of G.fx) {
    const k = 1 - f.t / f.life, a = f.t / f.life;
    if (f.type === 'ring') {
      const rgb = rgbOf(f.c), r = Math.max(1, f.r + (f.maxR - f.r) * (1 - (1 - k) * (1 - k)));
      shockRing(f.x, f.y, r, (f.w || 3) * 1.6, rgb, a);
      if (f.maxR > f.r && f.w >= 4) { ctx.globalCompositeOperation = 'lighter'; glowAt(f.x, f.y, r, rgb, a * 0.35, true); }
    } else if (f.type === 'boom') {
      const rgb = EC[elemOfColor(f.c)];
      shockRing(f.x, f.y, f.r * (0.3 + k * 1.1), 6 * a + 1, rgb, a);
      ctx.globalCompositeOperation = 'lighter'; glowAt(f.x, f.y, f.r * (0.8 + k * 0.6), rgb, a * 0.8, true);
    } else if (f.type === 'cast' && f.skt !== 'attack') {
      const fa = Math.min(1, k * 4) * Math.min(1, a * 2.5), rgb = f.rgb || EC[f.elem] || '170,200,255';
      if (f.skt === 'curse') runeCircle(f.tx, f.ty, 130 * (0.8 + k * 0.2), '220,40,90', fa * 0.9, -R.t * 2, 5);
      else if (f.skt === 'summon') runeCircle(f.tx, f.ty, 34, '120,255,140', fa, R.t * 3, 5);
      else runeCircle(f.x, f.y, f.skt === 'buff' ? 34 + k * 8 : 26, rgb, fa, R.t * 2.4, 6);
    } else if (f.type === 'bosscast') {
      const fa = Math.min(1, k * 5) * Math.min(1, a * 2), rgb = EC[f.elem || elemOfColor(f.c)];
      runeCircle(f.x, f.y, f.r * 2.6 + k * 30, rgb, fa, R.t * 3, f.pat === 'summon' ? 5 : 6);
      if (f.pat === 'nova' || f.pat === 'ring') runeCircle(f.x, f.y, f.r * 1.4, rgb, fa * 0.8, -R.t * 5, 3);
    } else if (f.type === 'summon') {
      ctx.globalCompositeOperation = 'lighter';
      if (f.kind === 'mob') { runeCircle(f.x, f.y, 24, '200,80,255', a, R.t * 4, 5); ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(10,0,16,${0.7 * a})`; ctx.beginPath(); ctx.ellipse(f.x, f.y, 14, 14, 0, 0, 6.283); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; }
      else glowAt(f.x, f.y, 40, '120,255,140', a * 0.6, true);
    }
  }
  // 怪物光环（精英词缀 / 首领元素 / 狂暴）
  for (const m of G.mobs) {
    if (m.dead) continue; const [sx, sy] = iso(m.x, m.y); if (sx < -80 || sx > VW + 80 || sy < -80 || sy > VH + 120) continue;
    ctx.globalCompositeOperation = 'lighter';
    const emit = !G.paused;
    if (m.elite === 3) {
      const e = m.elem || 'fire', rgb = EC[e], enr = m.hp < m.maxhp * 0.4;
      runeCircle(m.x, m.y, m.r * 1.9, enr ? '255,50,30' : rgb, enr ? 0.55 + Math.sin(R.t * 8) * 0.2 : 0.35, R.t * 0.7, 6);
      if (emit && Math.random() < 0.6) { const an = Math.random() * 6.283, d = rr(0.5, 1.4) * m.r; part({ x: m.x + Math.cos(an) * d, y: m.y + Math.sin(an) * d, z: rr(2, 30), vz: rr(30, 90), t: rr(0.6, 1.1), s: rr(2.4, 4.4), glow: enr && Math.random() < 0.5 ? '255,60,30' : rgb, drag: 0.98 }); }
      if (enr && emit && Math.random() < 0.4) part({ x: m.x + rr(-0.8, 0.8) * m.r, y: m.y + rr(-0.8, 0.8) * m.r, z: 4, vz: rr(60, 120), t: 0.5, s: rr(6, 10), glow: '255,80,20', drag: 0.96 });
    } else if (m.mods && m.mods.length) {
      for (const mod of m.mods) {
        if (mod === 'fire') { glowAt(m.x, m.y, m.r * 1.8, '255,110,30', 0.25, true); if (emit && Math.random() < 0.3) part({ x: m.x + rr(-1, 1) * m.r, y: m.y + rr(-1, 1) * m.r, z: rr(4, 20), vz: rr(40, 80), t: 0.7, s: rr(2, 3.4), glow: '255,140,40', drag: 0.98 }); }
        if (mod === 'cold') { glowAt(m.x, m.y, m.r * 1.8, '130,200,255', 0.25, true); if (emit && Math.random() < 0.25) part({ x: m.x + rr(-1, 1) * m.r, y: m.y + rr(-1, 1) * m.r, z: rr(10, 40), vz: rr(-20, 10), t: 0.9, s: rr(1.6, 2.6), shard: 1, c: '#e8f8ff', add: true, spin: 4 }); }
        if (mod === 'light' && emit && Math.random() < 0.3) part({ x: m.x + rr(-1, 1) * m.r, y: m.y + rr(-1, 1) * m.r, z: rr(10, 40), vx: rr(-120, 120), vy: rr(-120, 120), vz: rr(-60, 60), t: 0.15, s: 1.6, streak: 0.06, c: '#ffffa0' });
      }
    }
    if (m.chargeT > 0 && emit) { part({ x: m.x, y: m.y, z: 2, vz: 20, t: 0.7, s: rr(8, 14), grow: 1.2, c: 'rgba(110,90,70,0.4)', add: false, smoke: true }); part({ x: m.x + rr(-6, 6), y: m.y + rr(-6, 6), z: rr(8, 30), vx: -m.cvx * 0.25, vy: -m.cvy * 0.25, t: 0.25, s: 2.2, streak: 0.06, c: m.elem ? ELEM[m.elem].c : '#e0d0b0' }); glowAt(m.x, m.y, m.r * 2, EC[m.elem || 'phys'], 0.3, true); }
    if (m.kind === 'bomber' && m.state !== 'idle') { const d = Math.hypot(m.x - G.p.x, m.y - G.p.y); if (d < 200) glowAt(m.x, m.y, m.r * (2 + (200 - d) / 40), '255,120,30', (0.3 + (200 - d) / 300) * (0.6 + Math.sin(R.t * (8 + (200 - d) / 10)) * 0.4)); }
  }
  // 陷阱底座
  for (const tr of G.traps) { ctx.globalCompositeOperation = 'lighter'; glowAt(tr.x, tr.y, 26, '255,240,140', 0.35 + Math.sin(R.t * 6) * 0.1, true); }
  // 增益光环
  const p = G.p;
  if (!p.dead) for (const b of p.buffs) {
    const sk = SKILLS[b.id]; if (!sk || !sk.color) continue; const rgb = rgbOf(sk.color);
    ctx.globalCompositeOperation = 'lighter';
    if (b.id === 't_zeal' || b.id === 'b_frenzy' || b.id === 'b_shout') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(R.t * 0.8); ctx.strokeStyle = `rgba(${rgb},0.35)`; ctx.lineWidth = 1.4; ctx.beginPath(); for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283; ctx.moveTo(Math.cos(an) * 22, Math.sin(an) * 22); ctx.lineTo(Math.cos(an) * 30, Math.sin(an) * 30); } ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, 26, 0, 6.283); ctx.stroke(); ctx.restore(); }
    glowAt(p.x, p.y, 30, rgb, 0.18, true);
    if (Math.random() < 0.15 && !G.paused) { const an = Math.random() * 6.283; part({ x: p.x + Math.cos(an) * 18, y: p.y + Math.sin(an) * 18, z: 2, vz: rr(30, 70), t: 1, s: rr(1.8, 3), glow: rgb, drag: 0.99 }); }
  }
  ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ---------- 抛射物 ----------
function projImpact(pr) {
  const e = elemOfColor(pr.color || '#fff');
  const c = EC[e];
  part({ x: pr.x, y: pr.y, z: 18, t: 0.15, s: pr.kind === 'arrow' ? 10 : 20, glow: EC2[e] });
  sparks(pr.x, pr.y, 18, pr.kind === 'arrow' ? 4 : 10, `rgb(${c})`, 220);
  if (e === 'cold') burst(pr.x, pr.y, 18, 6, { v0: 40, v1: 140, vz0: 40, vz1: 160, t0: 0.4, t1: 0.7, p: { shard: 1, c: '#e8f8ff', s: 2.2, grav: 420, add: true, rot: Math.random() * 3, spin: 6 } });
  if (e === 'poison') burst(pr.x, pr.y, 18, 8, { v0: 20, v1: 90, vz0: 40, vz1: 120, t0: 0.5, t1: 0.9, p: { glow: c, s: 2.4, grav: 300 } });
}
function trailOf(pr) { if (!pr._tr) pr._tr = []; if (!G.paused) { pr._tr.push([pr.x, pr.y]); if (pr._tr.length > 12) pr._tr.shift(); } return pr._tr; }
function drawTrail(tr, z, rgb, w, a = 1) {
  if (tr.length < 2) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 1; i < tr.length; i++) {
    const k = i / tr.length, [x0, y0] = scr(tr[i - 1][0], tr[i - 1][1], z), [x1, y1] = scr(tr[i][0], tr[i][1], z);
    ctx.strokeStyle = `rgba(${rgb},${0.5 * k * a})`; ctx.lineWidth = w * k * R.z; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }
}
function drawProjs() {
  const z = R.z, now = new Set(G.projs);
  for (const pr of R.prevProjs) if (!now.has(pr) && pr._mapRef === G.map) projImpact(pr);
  R.prevProjs = G.projs.slice();
  const emit = !G.paused;
  for (const pr of G.projs) {
    pr._mapRef = G.map;
    const H = 18; const [sx, sy0] = iso(pr.x, pr.y); const sy = sy0 - H * z;
    if (sx < -80 || sx > VW + 80 || sy < -80 || sy > VH + 80) { trailOf(pr); continue; }
    const vx = (pr.vx - pr.vy) * z, vy = (pr.vx + pr.vy) * 0.5 * z; const ang = pr.pattern === 'spiral' ? R.t * 12 : Math.atan2(vy, vx);
    const tr = trailOf(pr);
    ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.beginPath(); ctx.ellipse(sx, sy0, 4 * z, 2 * z, 0, 0, 6.283); ctx.fill();
    if (pr.kind === 'arrow') {
      const elemental = !!pr.color && elemOfColor(pr.color) !== 'phys';
      const e = elemental ? elemOfColor(pr.color) : 'phys', rgb = elemental ? EC[e] : '255,250,235';
      drawTrail(tr, H, rgb, elemental ? 5 : 2, elemental ? 1 : 0.5);
      if (elemental) { ctx.globalCompositeOperation = 'lighter'; glowAt(sx, sy, 16 * z, rgb, 0.7); if (emit && Math.random() < 0.6) part({ x: pr.x, y: pr.y, z: H + rr(-3, 3), vx: rr(-20, 20), vy: rr(-20, 20), vz: e === 'fire' ? 40 : 0, t: 0.35, s: rr(1.6, 2.8), glow: rgb, drag: 0.9 }); }
      ctx.globalCompositeOperation = 'source-over';
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); ctx.scale(z, z);
      ctx.strokeStyle = '#6a4a28'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(3, 0); ctx.stroke();
      poly(ctx, [[3, -2], [8.5, 0], [3, 2]], elemental ? `rgb(${EC2[e]})` : '#c8c8d0'); poly(ctx, [[-14, 0], [-17, -2.5], [-12, 0], [-17, 2.5]], '#e0d8c8');
      ctx.restore();
      continue;
    }
    if (pr.kind === 'hammer') {
      drawTrail(tr, H, '200,220,255', 8);
      ctx.save(); ctx.translate(sx, sy); ctx.globalCompositeOperation = 'lighter';
      glowAt(0, 0, 30 * z, '200,220,255', 0.7);
      ctx.rotate(R.t * 2); ctx.strokeStyle = 'rgba(255,250,220,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < 8; i++) { const an = i / 8 * 6.283; ctx.moveTo(Math.cos(an) * 8 * z, Math.sin(an) * 8 * z); ctx.lineTo(Math.cos(an) * 22 * z, Math.sin(an) * 22 * z); } ctx.stroke();
      ctx.restore(); ctx.save(); ctx.translate(sx, sy); ctx.scale(z, z); ctx.rotate(R.t * 12); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#8a6a40'; ctx.fillRect(-1, -2, 2, 12); poly(ctx, [[-7, -6], [7, -6], [7, 0], [-7, 0]], lg(ctx, 0, -6, 0, 0, ['#ffffff', '#b8c8e8', '#6a7a98']), OL, 0.6);
      ctx.restore();
      if (emit && Math.random() < 0.7) part({ x: pr.x, y: pr.y, z: H, vx: rr(-30, 30), vy: rr(-30, 30), vz: rr(-10, 30), t: 0.5, s: rr(2, 3.4), glow: '220,230,255', drag: 0.92 });
      continue;
    }
    const c = pr.color || '#ffffff', e = elemOfColor(c), rgb = EC[e], rgb2 = EC2[e], r = pr.r * 1.15;
    const bone = c === '#f0f0f0', blade = (pr.dmg && pr.dmg.phys && !pr.dmg.fire && !pr.dmg.cold && !pr.dmg.light && !pr.dmg.poison && !pr.dmg.magic) || c === '#d0d8e0' || c === '#e0c0ff';
    if (bone) {
      drawTrail(tr, H, '200,170,255', 9, 0.8);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter'; glowAt(-6 * z, 0, 20 * z, '200,170,255', 0.6); ctx.scale(z, z); ctx.globalCompositeOperation = 'source-over';
      poly(ctx, [[12, 0], [6, -1.6], [-12, -2.4], [-9, 0], [-12, 2.4], [6, 1.6]], lg(ctx, 0, -2, 0, 2, ['#ffffff', '#e0d8c8', '#8a8070']), OL, 0.5);
      ctx.restore();
      if (emit && Math.random() < 0.5) part({ x: pr.x, y: pr.y, z: H, vx: rr(-15, 15), vy: rr(-15, 15), t: 0.45, s: 2.4, glow: '210,180,255', drag: 0.9 });
      continue;
    }
    if (blade) {
      const rgbB = c === '#e0c0ff' ? '220,180,255' : '230,240,255';
      drawTrail(tr, H, rgbB, 4, 0.7);
      ctx.save(); ctx.translate(sx, sy); ctx.globalCompositeOperation = 'lighter'; glowAt(0, 0, 14 * z, rgbB, 0.5);
      ctx.strokeStyle = `rgba(${rgbB},0.55)`; ctx.lineWidth = 2 * z; ctx.beginPath(); ctx.arc(0, 0, 9 * z, R.t * 25, R.t * 25 + 2.4); ctx.stroke();
      ctx.globalCompositeOperation = 'source-over'; ctx.scale(z, z); ctx.rotate(R.t * 25);
      for (let i = 0; i < 4; i++) { ctx.rotate(1.571); poly(ctx, [[0, 0], [7, -1.5], [9.5, 0], [2, 1.5]], lg(ctx, 0, -2, 0, 2, ['#ffffff', '#a8b0c0']), OL, 0.4); }
      ctx.restore(); continue;
    }
    ctx.globalCompositeOperation = 'lighter';
    if (e === 'fire') {
      const lava = !!pr.explode && pr.r >= 8;
      for (let i = 0; i < tr.length; i++) { const k = i / tr.length, [tx, ty] = scr(tr[i][0], tr[i][1], H + (1 - k) * 4); glowAt(tx, ty, r * (1.2 + k * 2.4) * z, i % 2 ? '255,90,10' : '255,150,40', 0.45 * k); }
      glowAt(sx, sy, r * 5 * z, '255,110,20', 0.55); glowAt(sx, sy, r * 2.4 * z, '255,190,90', 0.95);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang + Math.PI);
      for (let i = 0; i < 4; i++) { const L = r * z * (3 + Math.sin(R.t * 30 + i * 2) * 0.8 + i * 0.6), w = r * z * (1.2 - i * 0.2); ctx.fillStyle = `rgba(${i % 2 ? '255,120,30' : '255,200,90'},${0.55 - i * 0.08})`; ctx.beginPath(); ctx.moveTo(0, -w); ctx.quadraticCurveTo(L * 0.6, -w * 0.8 + Math.sin(R.t * 25 + i) * w * 0.5, L, Math.sin(R.t * 20 + i * 3) * w * 0.6); ctx.quadraticCurveTo(L * 0.6, w * 0.8, 0, w); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      if (lava) { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = rg(ctx, sx - r * 0.3 * z, sy - r * 0.3 * z, 0, r * z, ['#ffd080', '#c04010', '#3a0c04']); ctx.beginPath(); ctx.arc(sx, sy, r * z * 0.9, 0, 6.283); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; }
      else glowAt(sx, sy, r * 1.1 * z, '255,255,230', 1);
      if (emit) { part({ x: pr.x + rr(-3, 3), y: pr.y + rr(-3, 3), z: H + rr(-3, 3), vx: -pr.vx * 0.1 + rr(-30, 30), vy: -pr.vy * 0.1 + rr(-30, 30), vz: rr(20, 70), t: rr(0.3, 0.6), s: rr(1.6, 2.6), streak: 0.03, c: '#ffc060', drag: 0.94 }); if (Math.random() < 0.35) part({ x: pr.x, y: pr.y, z: H + 4, vz: 30, t: 0.9, s: rr(6, 10), grow: 1.2, c: 'rgba(50,36,30,0.4)', add: false, smoke: true, drag: 0.95 }); }
    } else if (e === 'cold') {
      drawTrail(tr, H, '150,210,255', r * 2.4);
      glowAt(sx, sy, r * 4 * z, '130,200,255', 0.55);
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(ang); ctx.globalCompositeOperation = 'source-over'; const L = r * 2.6 * z, w = r * 0.9 * z;
      ctx.fillStyle = lg(ctx, -L, 0, L, 0, ['rgba(160,220,255,0.3)', '#e8f8ff', '#ffffff']); ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(0, -w); ctx.lineTo(-L * 0.8, 0); ctx.lineTo(0, w); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(80,150,220,0.8)'; ctx.lineWidth = 0.8; ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(L, 0); ctx.lineTo(-L * 0.5, 0); ctx.stroke(); ctx.restore();
      ctx.globalCompositeOperation = 'lighter'; glowAt(sx, sy, r * 1.4 * z, '240,252,255', 0.9);
      if (emit && Math.random() < 0.8) part({ x: pr.x + rr(-4, 4), y: pr.y + rr(-4, 4), z: H + rr(-4, 4), vx: rr(-25, 25), vy: rr(-25, 25), vz: rr(-30, 10), t: rr(0.3, 0.6), s: rr(1.4, 2.6), shard: 1, c: '#e8f8ff', rot: Math.random() * 3, spin: 5, add: true });
    } else if (e === 'light') {
      drawTrail(tr, H, '255,240,140', r * 2);
      const fl = 0.8 + Math.random() * 0.4;
      glowAt(sx, sy, r * 5 * z * fl, '255,235,120', 0.6); glowAt(sx, sy, r * 1.8 * z, '255,255,240', 1);
      ctx.strokeStyle = 'rgba(255,255,210,0.9)'; ctx.lineWidth = 1.1;
      for (let i = 0; i < 4; i++) { let x = sx, y = sy; const an = Math.random() * 6.283; ctx.beginPath(); ctx.moveTo(x, y); for (let k = 0; k < 4; k++) { x += Math.cos(an + rr(-0.8, 0.8)) * r * z * 0.9; y += Math.sin(an + rr(-0.8, 0.8)) * r * z * 0.9; ctx.lineTo(x, y); } ctx.stroke(); }
    } else if (e === 'poison') {
      for (let i = 0; i < tr.length; i += 2) { const k = i / tr.length, [tx, ty] = scr(tr[i][0], tr[i][1], H); glowAt(tx, ty, r * (1 + k * 1.6) * z, '110,220,50', 0.4 * k, true); }
      glowAt(sx, sy, r * 4 * z, '110,230,50', 0.5);
      ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = rg(ctx, sx - r * 0.4 * z, sy - r * 0.4 * z, 0, r * 1.3 * z, ['#e0ffb0', '#60c020', '#1a4008']); ctx.beginPath(); ctx.arc(sx, sy, r * 1.15 * z, 0, 6.283); ctx.fill();
      if (emit && Math.random() < 0.6) part({ x: pr.x, y: pr.y, z: H - 2, vx: rr(-10, 10), vy: rr(-10, 10), vz: rr(-20, 10), grav: 260, t: 0.6, s: rr(1.6, 2.6), glow: '120,240,60' });
    } else {
      drawTrail(tr, H, rgb, r * 2.2);
      glowAt(sx, sy, r * 4.6 * z, rgb, 0.6); glowAt(sx, sy, r * 1.6 * z, rgb2, 1);
      for (let i = 0; i < 3; i++) { const an = R.t * 9 + i * 2.094 + (pr.x % 7); glowAt(sx + Math.cos(an) * r * 2.2 * z, sy + Math.sin(an) * r * 1.2 * z, r * 0.9 * z, rgb2, 0.9); }
      if (emit && Math.random() < 0.5) part({ x: pr.x, y: pr.y, z: H, vx: rr(-25, 25), vy: rr(-25, 25), vz: rr(-10, 25), t: 0.5, s: 2.4, glow: rgb, drag: 0.92 });
    }
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ---------- 闪电 ----------
function jag(x0, y0, x1, y1, n, amp) { const pts = [[x0, y0]]; const nx = -(y1 - y0), ny = x1 - x0, l = Math.hypot(nx, ny) || 1; for (let i = 1; i < n; i++) { const k = i / n, o = (Math.random() - 0.5) * amp * Math.sin(k * Math.PI) * 2; pts.push([lerp(x0, x1, k) + nx / l * o, lerp(y0, y1, k) + ny / l * o]); } pts.push([x1, y1]); return pts; }
function strokeBolt(pts, a, w = 1) {
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  for (const [lw, cc] of [[16 * w, `rgba(255,230,120,${a * 0.14})`], [7 * w, `rgba(255,245,170,${a * 0.45})`], [3 * w, `rgba(255,255,220,${a * 0.85})`], [1.2 * w, `rgba(255,255,255,${a})`]]) { ctx.strokeStyle = cc; ctx.lineWidth = lw; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); }
}
function boltTree(f, pts, a) {
  if (!f._br || f._brT < R.t) {
    f._brT = R.t + 0.045; f._br = [];
    const main = []; for (let i = 0; i < pts.length - 1; i++) { const seg = jag(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], 3, 7); if (i) seg.shift(); main.push(...seg); }
    f._br.push([main, 1]);
    for (let i = 0; i < 3; i++) { const s = main[1 + Math.floor(Math.random() * (main.length - 2))]; if (!s) continue; const an = Math.random() * 6.283, L = rr(20, 55); f._br.push([jag(s[0], s[1], s[0] + Math.cos(an) * L, s[1] + Math.sin(an) * L * 0.7, 5, 9), 0.45]); }
  }
  for (const [p, w] of f._br) strokeBolt(p, a * (w < 1 ? 0.8 : 1), w);
  const e = f._br[0][0][f._br[0][0].length - 1]; glowAt(e[0], e[1], 34, '255,245,160', a * 0.8);
}

// ---------- 竖直层特效 ----------
function drawFxUp() {
  const z = R.z, emit = !G.paused;
  ctx.globalCompositeOperation = 'lighter';
  for (const f of G.fx) {
    const a = f.t / f.life, k = 1 - a;
    if (f.type === 'bolt') { const pts = f.pts.map(([x, y]) => scr(x, y, 18)); boltTree(f, pts, a); glowAt(pts[0][0], pts[0][1], 20, '255,245,160', a * 0.6); }
    else if (f.type === 'skybolt') {
      if (!f.sp) { const [tx, ty] = iso(f.x, f.y); f.sp = [[tx + rr(-50, 50), ty - 480], [tx + rr(-30, 30), ty - 240], [tx, ty]]; }
      const [tx, ty] = iso(f.x, f.y); f.sp[2] = [tx, ty]; boltTree(f, f.sp, a); glowAt(tx, ty, 60 * z, '255,250,190', a);
    } else if (f.type === 'slash') {
      const [sx, sy] = scr(f.x, f.y, 20), an = Math.atan2((Math.cos(f.a) + Math.sin(f.a)) * 0.5, Math.cos(f.a) - Math.sin(f.a));
      const R0 = 24 * z, a0 = an - 1.6 + k * 1.0, a1 = an + 0.7 + k * 1.0, rgb = rgbOf(f.c);
      ctx.save(); ctx.translate(sx, sy); ctx.scale(1, 0.75);
      ctx.beginPath(); ctx.arc(0, 0, R0, a0, a1); ctx.arc(R0 * 0.18 * Math.cos(an), R0 * 0.18 * Math.sin(an), R0 * 0.82, a1, a0, true); ctx.closePath();
      ctx.fillStyle = `rgba(${rgb},${a * 0.55})`; ctx.fill();
      ctx.strokeStyle = `rgba(255,255,255,${a * 0.9})`; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, R0, a0, a1); ctx.stroke();
      ctx.restore(); glowAt(sx, sy, 22 * z, rgb, a * 0.5);
    } else if (f.type === 'mhit') {
      const [sx, sy] = scr(f.x, f.y, 26), an = Math.atan2((Math.cos(f.a) + Math.sin(f.a)) * 0.5, Math.cos(f.a) - Math.sin(f.a)), e = elemOfColor(f.c), rgb = e === 'phys' ? '255,90,60' : EC[e];
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(an + Math.PI / 2); const L = (f.big ? 34 : 22) * z, gr = Math.min(1, k * 3);
      if (f.claw) { for (let i = -1; i <= 1; i++) { ctx.strokeStyle = `rgba(${rgb},${a * 0.7})`; ctx.lineWidth = 4 * z; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(i * 6 * z - L * 0.4, -L / 2); ctx.lineTo(i * 6 * z - L * 0.4 + L * 0.8 * gr, -L / 2 + L * gr); ctx.stroke(); ctx.strokeStyle = `rgba(255,240,230,${a})`; ctx.lineWidth = 1.2 * z; ctx.stroke(); } }
      else { ctx.beginPath(); ctx.arc(0, 0, L, -1.2, -1.2 + 2.4 * gr); ctx.strokeStyle = `rgba(${rgb},${a * 0.6})`; ctx.lineWidth = 7 * z; ctx.stroke(); ctx.strokeStyle = `rgba(255,240,230,${a})`; ctx.lineWidth = 1.6 * z; ctx.stroke(); }
      ctx.restore();
    } else if (f.type === 'mcast' && f.caster) {
      const hx = f.x + Math.cos(f.a) * 10, hy = f.y + Math.sin(f.a) * 10, [sx, sy] = scr(hx, hy, 34), rgb = EC[elemOfColor(f.c)];
      glowAt(sx, sy, 26 * z * (0.6 + a * 0.6), rgb, a);
      ctx.strokeStyle = `rgba(${rgb},${a * 0.8})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(sx, sy, 14 * z * (1.4 - a), R.t * 8, R.t * 8 + 4.2); ctx.stroke();
    } else if (f.type === 'puff') {
      const [sx, sy] = scr(f.x, f.y, 10); glowAt(sx, sy, 16 * z * (1 + k), rgbOf(f.c), a * 0.6, true);
    } else if (f.type === 'boom') {
      const e = elemOfColor(f.c), [sx, sy] = scr(f.x, f.y, 0), r = f.r * z;
      glowAt(sx, sy - r * 0.25, r * (0.5 + k * 0.8), EC2[e], a * (k < 0.2 ? 1 : 0.7));
      glowAt(sx, sy - r * 0.35, r * (0.9 + k * 0.7), EC[e], a * 0.8);
      if (e === 'fire') for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (i - 2.5) * 0.35, L = r * (0.6 + k * 0.9) * (0.7 + (i % 3) * 0.2); glowAt(sx + Math.cos(an) * L * 0.5, sy + Math.sin(an) * L - r * 0.2, r * 0.35 * a + 2, '255,140,40', a * 0.7); }
    } else if (f.type === 'cast' && f.skt !== 'attack') {
      const p = G.p; const [sx, sy] = iso(p.x, p.y); const rgb = f.rgb || '170,200,255';
      if (k < 0.5) glowAt(sx, sy - 34 * z, 26 * z * (1 - k), rgb, (0.5 - k) * 1.6);
      if (f.skt === 'buff') { ctx.fillStyle = lg(ctx, 0, sy - 110 * z, 0, sy, [`rgba(${rgb},0)`, `rgba(${rgb},${0.35 * a})`, `rgba(${rgb},${0.15 * a})`]); ctx.fillRect(sx - 18 * z, sy - 110 * z, 36 * z, 110 * z); }
      if (f.skt === 'teleport') { const [tx, ty] = iso(f.tx, f.ty); ctx.fillStyle = lg(ctx, 0, ty - 160 * z, 0, ty, ['rgba(170,200,255,0)', `rgba(200,220,255,${0.6 * a})`, `rgba(170,200,255,${0.2 * a})`]); ctx.fillRect(tx - 10 * z * (1 + k), ty - 160 * z, 20 * z * (1 + k), 160 * z); }
    }
  }
  // 陨石坠落 / 怪物新星蓄力
  for (const d of G.delayed) {
    if (d.kind === 'meteor') {
      const k = Math.max(0, Math.min(1, 1 - d.t / (d.maxT || 1))); const [tx, ty] = iso(d.x, d.y);
      const h = (1 - k) * 560 * z, x = tx - (1 - k) * 240 * z, y = ty - h, rad = (d.side === 'p' ? 13 : 9) * z;
      if (k < 0.04) continue;
      const me = d.side === 'p' ? 'fire' : elemOfColor(d.c || '#ff6020');
      if (me !== 'fire' && me !== 'phys') {
        const rgb = EC[me], rgb2 = EC2[me];
        if (me === 'light') { if (k > 0.55 && Math.random() < 0.5) strokeBolt(jag(tx + rr(-30, 30), ty - 260 * z, tx, ty, 6, 14), 0.35 + k * 0.4, 0.5); glowAt(tx, ty - 6, 40 * z * k, rgb, 0.5 * k); continue; }
        ctx.lineCap = 'round';
        for (const [w, al] of [[rad * 3, 0.14], [rad * 1.7, 0.35], [rad * 0.7, 0.6]]) { ctx.strokeStyle = `rgba(${rgb},${al})`; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 60 * z, y - 140 * z); ctx.stroke(); }
        glowAt(x, y, rad * 4, rgb, 0.8); glowAt(x, y, rad * 1.5, rgb2, 1);
        if (me === 'magic') { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#100418'; ctx.beginPath(); ctx.arc(x, y, rad * 0.7, 0, 6.283); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${rgb2},0.9)`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, rad * 0.8, R.t * 6, R.t * 6 + 4); ctx.stroke(); }
        else { ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = rg(ctx, x - rad * 0.3, y - rad * 0.3, 0, rad, ['#f0ffc0', '#60c020', '#103008']); ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.283); ctx.fill(); ctx.globalCompositeOperation = 'lighter'; }
        if (emit) part({ x: d.x - (1 - k) * 80, y: d.y - (1 - k) * 80, z: h / z, vx: rr(-30, 30), vy: rr(-30, 30), vz: rr(-60, 0), grav: me === 'poison' ? 300 : 0, t: rr(0.3, 0.6), s: rr(3, 5), glow: rgb, drag: 0.9 });
        continue;
      }
      ctx.lineCap = 'round';
      for (const [w, cc] of [[rad * 3.2, 'rgba(255,90,20,0.14)'], [rad * 1.8, 'rgba(255,140,40,0.35)'], [rad * 0.8, 'rgba(255,230,160,0.6)']]) { ctx.strokeStyle = cc; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 0.4 * 240 * z * 0.5, y - 0.4 * 560 * z * 0.5); ctx.stroke(); }
      glowAt(x, y, rad * 4, '255,120,30', 0.8); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = rg(ctx, x - rad * 0.3, y - rad * 0.3, 0, rad, ['#fff0c0', '#d05010', '#3a1004']); ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.283); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; glowAt(x, y, rad * 1.4, '255,240,200', 0.7);
      if (emit) for (let i = 0; i < 2; i++) { const w = unIso(x, y + h * 0); part({ x: d.x - (1 - k) * 80, y: d.y - (1 - k) * 80, z: h / z, vx: rr(-30, 30), vy: rr(-30, 30), vz: rr(-20, 40), t: rr(0.3, 0.6), s: rr(3, 6), glow: '255,140,40', drag: 0.9 }); void w; }
    } else if (d.kind === 'nova') {
      const [sx, sy] = scr(d.x, d.y, 24); const k = Math.max(0, 1 - d.t / 0.4); glowAt(sx, sy, (30 + k * 60) * z, rgbOf(d.c || '#ff6020'), 0.3 + k * 0.5);
    }
  }
  // 地面持续效果（竖直部分）
  for (const g of G.grounds) {
    const a = Math.min(1, g.t / 0.5), e = g.elem || (g.kind === 'fire' ? 'fire' : g.kind === 'rain' ? 'phys' : elemOfColor(g.c || '#ff6020'));
    if (g.kind === 'rain') {
      ctx.strokeStyle = 'rgba(230,225,210,0.7)'; ctx.lineWidth = 1.3; ctx.beginPath();
      for (let i = 0; i < 14; i++) { const an = Math.random() * 6.283, d = Math.sqrt(Math.random()) * g.r; const [x, y] = iso(g.x + Math.cos(an) * d, g.y + Math.sin(an) * d); const h = Math.random() * 200 * z; ctx.moveTo(x, y - h); ctx.lineTo(x + 2, y - h + 22 * z); }
      ctx.stroke();
      if (emit && Math.random() < 0.8) { const an = Math.random() * 6.283, d = Math.sqrt(Math.random()) * g.r; part({ x: g.x + Math.cos(an) * d, y: g.y + Math.sin(an) * d, z: 2, vz: 40, t: 0.4, s: 6, grow: 1, c: 'rgba(150,130,100,0.35)', add: false, smoke: true }); }
      continue;
    }
    if (!emit) continue;
    if (g.follow) {
      for (let i = 0; i < 3; i++) { const an = R.t * 3 + Math.random() * 6.283, d = rr(0.4, 1) * g.r; part({ x: g.x + Math.cos(an) * d, y: g.y + Math.sin(an) * d, z: rr(5, 60), vx: -Math.sin(an) * 260, vy: Math.cos(an) * 260, vz: rr(-10, 10), drag: 0.9, t: 0.5, s: rr(1.8, 3.2), shard: Math.random() < 0.5 ? 1 : 0, glow: Math.random() < 0.5 ? null : '170,220,255', c: '#e8f8ff', spin: 8, add: true }); }
    } else if (e === 'fire') {
      for (let i = 0; i < 3; i++) { const an = Math.random() * 6.283, d = Math.sqrt(Math.random()) * g.r * 0.85; part({ x: g.x + Math.cos(an) * d, y: g.y + Math.sin(an) * d, z: 2, vz: rr(40, 110), vx: rr(-10, 10), vy: rr(-10, 10), t: rr(0.35, 0.7), s: rr(5, 10) * a, glow: Math.random() < 0.5 ? '255,120,30' : '255,170,60', drag: 0.96 }); }
      if (Math.random() < 0.3) part({ x: g.x + rr(-0.6, 0.6) * g.r, y: g.y + rr(-0.6, 0.6) * g.r, z: 20, vz: 40, t: 1.4, s: 12, grow: 1.5, c: 'rgba(40,30,28,0.35)', add: false, smoke: true });
    } else if (e === 'poison') {
      if (Math.random() < 0.6) { const an = Math.random() * 6.283, d = Math.sqrt(Math.random()) * g.r * 0.8; part({ x: g.x + Math.cos(an) * d, y: g.y + Math.sin(an) * d, z: 4, vz: rr(8, 25), vx: rr(-8, 8), vy: rr(-8, 8), t: rr(1.2, 2), s: rr(10, 18), grow: 1.2, c: 'rgba(90,200,40,0.5)', smoke: true, add: true, sa: 0.6 }); }
      if (Math.random() < 0.4) part({ x: g.x + rr(-0.7, 0.7) * g.r, y: g.y + rr(-0.7, 0.7) * g.r, z: 2, vz: rr(20, 50), t: 0.8, s: 2, glow: '160,255,90' });
    } else {
      if (Math.random() < 0.6) { const an = Math.random() * 6.283, d = Math.sqrt(Math.random()) * g.r; part({ x: g.x + Math.cos(an) * d, y: g.y + Math.sin(an) * d, z: 2, vz: rr(30, 80), t: 0.7, s: rr(2, 4), glow: EC[e] }); }
    }
  }
  // 飓风：环绕的冰晶
  for (const g of G.grounds) if (g.follow) {
    const a = Math.min(1, g.t / 0.5);
    for (let i = 0; i < 18; i++) {
      const an = R.t * (2.6 + (i % 3) * 0.5) + i * 0.349, d = g.r * (0.45 + (i % 4) * 0.17), h = (14 + (i % 5) * 9 + Math.sin(R.t * 3 + i) * 4) * z;
      const [x, y] = iso(g.x + Math.cos(an) * d, g.y + Math.sin(an) * d);
      ctx.globalCompositeOperation = 'lighter'; glowAt(x, y - h, 9 * z, '160,215,255', 0.5 * a);
      ctx.save(); ctx.translate(x, y - h); ctx.rotate(an + R.t * 4); ctx.globalAlpha = 0.9 * a; ctx.fillStyle = '#eefaff'; ctx.beginPath(); ctx.moveTo(0, -5 * z); ctx.lineTo(1.6 * z, 0); ctx.lineTo(0, 5 * z); ctx.lineTo(-1.6 * z, 0); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    ctx.globalAlpha = 1;
    const [cx, cy] = iso(g.x, g.y);
    for (let j = 0; j < 3; j++) { ctx.save(); ctx.translate(cx, cy - (20 + j * 18) * z); ctx.scale(1, 0.5); const a0 = R.t * (4 + j) + j * 2; ctx.strokeStyle = `rgba(200,235,255,${0.28 * a})`; ctx.lineWidth = 3 * z; ctx.beginPath(); ctx.arc(0, 0, g.r * z * (0.7 + j * 0.12), a0, a0 + 2.4); ctx.stroke(); ctx.restore(); }
  }
  // 雷电哨塔
  for (const tr of G.traps) {
    const [sx, sy] = iso(tr.x, tr.y); ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = lg(ctx, sx - 3 * z, 0, sx + 3 * z, 0, ['#9a9aa8', '#5a5a68', '#2a2a34']); ctx.fillRect(sx - 2.5 * z, sy - 26 * z, 5 * z, 26 * z);
    poly(ctx, [[sx - 7 * z, sy], [sx + 7 * z, sy], [sx + 3 * z, sy - 6 * z], [sx - 3 * z, sy - 6 * z]], '#4a4a56', OL, 0.8);
    ctx.globalCompositeOperation = 'lighter'; const fl = 0.7 + Math.random() * 0.3;
    glowAt(sx, sy - 30 * z, 18 * z * fl, '255,240,140', 0.9); glowAt(sx, sy - 30 * z, 6 * z, '255,255,240', 1);
    if (Math.random() < 0.3) { const an = Math.random() * 6.283; strokeBolt(jag(sx, sy - 30 * z, sx + Math.cos(an) * 16 * z, sy - 30 * z + Math.sin(an) * 12 * z, 4, 4), 0.7, 0.35); }
  }
  // 玩家技能姿态
  const p = G.p;
  if (!p.dead) {
    const [px, py] = iso(p.x, p.y);
    if (p.whirl) { ctx.save(); ctx.translate(px, py - 22 * z); ctx.scale(1, 0.5); for (let i = 0; i < 3; i++) { const a0 = R.t * 22 + i * 2.094; ctx.strokeStyle = `rgba(230,240,255,${0.5 - i * 0.1})`; ctx.lineWidth = (6 - i * 1.5) * z; ctx.beginPath(); ctx.arc(0, 0, (36 + i * 6) * z, a0, a0 + 1.6); ctx.stroke(); } ctx.restore(); if (emit) sparks(p.x, p.y, 20, 1, '#e8f0ff', 260); }
    if (p.dash && emit) { part({ x: p.x, y: p.y, z: 24, t: 0.3, s: 22, glow: '255,230,160' }); for (let i = 0; i < 3; i++) part({ x: p.x + rr(-8, 8), y: p.y + rr(-8, 8), z: rr(8, 40), vx: -p.dash.vx * 0.2, vy: -p.dash.vy * 0.2, t: 0.25, s: 2, streak: 0.06, c: '#fff0c0' }); }
    if (p.leap && emit) part({ x: p.x, y: p.y, z: (p.z || 0) + 20, t: 0.35, s: 18, glow: '255,200,140' });
    if (p.d.absorb > 0) { const pulse = 0.5 + Math.sin(R.t * 4) * 0.2; ctx.strokeStyle = `rgba(140,170,255,${0.35 * pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(px, py - 28 * z, 20 * z, 34 * z, 0, 0, 6.283); ctx.stroke(); glowAt(px, py - 28 * z, 34 * z, '120,150,255', 0.12 * pulse, true); }
    const bone = p.buffs.find(b => b.pool > 0);
    if (bone) for (let i = 0; i < 6; i++) { const an = R.t * 1.6 + i * 1.047; const [bx, by] = iso(p.x + Math.cos(an) * 22, p.y + Math.sin(an) * 22); const h = (30 + Math.sin(R.t * 3 + i) * 6) * z; ctx.globalCompositeOperation = 'source-over'; ctx.save(); ctx.translate(bx, by - h); ctx.rotate(an * 2); ctx.fillStyle = '#e8e0c8'; ctx.fillRect(-3 * z, -0.8 * z, 6 * z, 1.6 * z); ctx.beginPath(); ctx.arc(-3 * z, 0, 1.2 * z, 0, 6.283); ctx.arc(3 * z, 0, 1.2 * z, 0, 6.283); ctx.fill(); ctx.restore(); ctx.globalCompositeOperation = 'lighter'; glowAt(bx, by - h, 6 * z, '230,220,200', 0.4); }
  }
  // 火盆火焰
  ctx.globalCompositeOperation = 'source-over';
  for (const tch of R.torches) {
    const [sx, sy] = iso(tch.x, tch.y); if (sx < -50 || sx > VW + 50 || sy < -80 || sy > VH + 60) continue;
    if (tch.offs) for (const [ox, oy] of tch.offs) drawFlame(sx + ox * R.z, sy - oy * R.z, tch.size, R.t, tch.seed + ox);
    else drawFlame(sx, sy - tch.h * R.z, tch.size, R.t, tch.seed);
    if (emit && Math.random() < 0.12 * tch.size) part({ x: tch.x + rr(-3, 3), y: tch.y + rr(-3, 3), z: tch.h + 6, vz: rr(50, 90), vx: rr(-10, 10), t: 1, s: rr(1.4, 2.4), glow: '255,150,50', drag: 0.99 });
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 屏幕闪光
function drawFlash(dt) {
  if (R.flash <= 0) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = `rgba(255,250,230,${R.flash})`; ctx.fillRect(0, 0, VW, VH); ctx.globalCompositeOperation = 'source-over';
  R.flash = Math.max(0, R.flash - dt * 1.2);
}

// ---------- 死亡特效 ----------
function deathBurst(c, L, isPlayer) {
  if (!L) return;
  const boss = c.elite === 3, el = c.elem || 'phys', t = L.t;
  if (t === 'skel') burst(c.x, c.y, 26, 16, { v0: 40, v1: 170, vz0: 60, vz1: 220, t0: 0.9, t1: 1.3, p: { c: '#e8e0c8', s: rr(1.8, 3), grav: 520, add: false, drag: 0.97 } });
  if (t === 'ghost') { motes(c.x, c.y, 30, 30, '170,200,255', 90); part({ x: c.x, y: c.y, z: 30, t: 0.3, s: 50, glow: '200,220,255' }); }
  if (el === 'fire') { burst(c.x, c.y, 20, 18, { v0: 20, v1: 110, vz0: 40, vz1: 160, t0: 0.4, t1: 0.8, p: { glow: '255,130,30', s: rr(3, 6), drag: 0.93 } }); }
  else if (el === 'cold') { burst(c.x, c.y, 26, 22, { v0: 60, v1: 200, vz0: 80, vz1: 260, t0: 0.6, t1: 1, p: { shard: 1, c: '#e8f8ff', s: rr(2.2, 3.8), grav: 480, add: true, rot: Math.random() * 3, spin: 8 } }); part({ x: c.x, y: c.y, z: 24, t: 0.2, s: 40, glow: '180,230,255' }); }
  else if (el === 'light') { sparks(c.x, c.y, 26, 22, '#ffffb0', 340); part({ x: c.x, y: c.y, z: 26, t: 0.18, s: 46, glow: '255,250,180' }); }
  else if (el === 'poison') { for (let i = 0; i < 8; i++) part({ x: c.x + rr(-10, 10), y: c.y + rr(-10, 10), z: rr(6, 24), vz: rr(10, 30), t: rr(1, 1.6), s: rr(10, 16), grow: 1.2, c: 'rgba(90,200,40,0.45)', smoke: true, add: true, sa: 0.7 }); }
  else if (el === 'magic') motes(c.x, c.y, 26, 18, '200,130,255', 110);
  if (c.big && t !== 'skel' && t !== 'ghost') for (let i = 0; i < 14; i++) part({ x: c.x, y: c.y, z: 22, vx: Math.cos(c.ka || 0) * rr(80, 220) + rr(-60, 60), vy: Math.sin(c.ka || 0) * rr(80, 220) + rr(-60, 60), vz: rr(60, 180), grav: 460, t: 1, s: rr(1.8, 3.4), c: '#8a0808', add: false, blood: true, drag: 0.98 });
  if (boss) {
    R.shake = Math.max(R.shake, 10); R.flash = Math.max(R.flash, 0.3);
    const rgb = EC[MONSTERS[c.kind] && MONSTERS[c.kind].elem || 'fire'];
    for (let i = 0; i < 60; i++) { const an = Math.random() * 6.283, v = rr(60, 320); part({ x: c.x, y: c.y, z: rr(10, 60), vx: Math.cos(an) * v, vy: Math.sin(an) * v, vz: rr(40, 300), grav: 200, t: rr(0.8, 1.6), s: rr(2.4, 5), glow: rgb, drag: 0.96 }); }
    G.fx.push({ type: 'ring', x: c.x, y: c.y, r: 10, maxR: 260, t: 0.9, life: 0.9, c: '#ffffff', w: 7 });
  }
}
// 尸体持续特效：燃烧、冒烟、落地扬尘、虫子抽搐等
function deathOngoing(c, L, age, k) {
  if (G.paused) return;
  const el = c.elem, boss = c.elite === 3;
  if (k >= 1 && !c._landed) {
    c._landed = true;
    burst(c.x, c.y, 2, boss ? 26 : 9, { v0: 20, v1: boss ? 140 : 70, vz0: 10, vz1: 40, t0: 0.6, t1: 1.1, p: { smoke: true, c: el === 'cold' ? 'rgba(200,225,250,0.5)' : 'rgba(120,100,80,0.45)', s: boss ? 16 : 9, grow: 1.3, add: false } });
    if (L.t === 'skel') burst(c.x, c.y, 6, 8, { v0: 30, v1: 90, vz0: 40, vz1: 120, t0: 0.6, t1: 0.9, p: { c: '#e8e0c8', s: 2.2, grav: 500, add: false } });
    if (boss) { R.shake = Math.max(R.shake, 8); G.fx.push({ type: 'ring', x: c.x, y: c.y, r: 10, maxR: 140, t: 0.5, life: 0.5, c: '#c0905a', w: 5 }); }
    else if (c.r >= 16) R.shake = Math.max(R.shake, 3);
  }
  if (el === 'fire' && age < 3) {
    if (Math.random() < 0.5) part({ x: c.x + rr(-1, 1) * c.r, y: c.y + rr(-1, 1) * c.r, z: rr(2, 14), vz: rr(40, 90), t: rr(0.3, 0.6), s: rr(3, 7) * (1 - age / 3), glow: Math.random() < 0.5 ? '255,120,30' : '255,180,70', drag: 0.96 });
    if (Math.random() < 0.15) part({ x: c.x + rr(-0.6, 0.6) * c.r, y: c.y + rr(-0.6, 0.6) * c.r, z: 10, vz: 30, t: 1.6, s: 10, grow: 1.6, c: 'rgba(40,32,28,0.4)', add: false, smoke: true });
  } else if (el === 'cold' && age < 6 && Math.random() < 0.05) part({ x: c.x + rr(-1, 1) * c.r, y: c.y + rr(-1, 1) * c.r, z: rr(2, 10), vz: rr(10, 30), t: 1, s: 2, glow: '200,235,255' });
  else if (el === 'light' && age < 0.8 && Math.random() < 0.6) part({ x: c.x + rr(-1, 1) * c.r, y: c.y + rr(-1, 1) * c.r, z: rr(6, 30), vx: rr(-150, 150), vy: rr(-150, 150), vz: rr(-60, 60), t: 0.12, s: 1.6, streak: 0.06, c: '#ffffb0' });
  else if (el === 'poison' && age < 4 && Math.random() < 0.12) part({ x: c.x + rr(-1, 1) * c.r, y: c.y + rr(-1, 1) * c.r, z: 4, vz: rr(10, 25), t: 1.2, s: rr(8, 12), grow: 1, c: 'rgba(90,200,40,0.35)', smoke: true, add: true, sa: 0.6 });
  if (L.t === 'ghost' && k < 1 && Math.random() < 0.8) part({ x: c.x + rr(-0.6, 0.6) * c.r, y: c.y + rr(-0.6, 0.6) * c.r, z: rr(20, 50) + k * 30, vz: rr(30, 80), t: rr(0.6, 1), s: rr(3, 6), glow: '170,190,255', drag: 0.96 });
  if (boss && age < 1.5 && Math.random() < 0.8) part({ x: c.x + rr(-1, 1) * c.r, y: c.y + rr(-1, 1) * c.r, z: rr(10, 50), vz: rr(60, 160), t: 0.8, s: rr(3, 6), glow: EC[MONSTERS[c.kind] && MONSTERS[c.kind].elem || 'fire'], drag: 0.97 });
}
