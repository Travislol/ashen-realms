'use strict';
// ================= 灰烬国度 · 音频引擎（全部实时合成，原创生成式配乐） =================
const AUD = {
  ac: null, ok: false, master: null, music: null, sfx: null, rev: null, noise: null, ks: new Map(),
  vol: { music: 0.55, sfx: 0.8 }, track: null, trackKey: null, nextBeat: 0, beat: 0, chord: 0, layers: [], cool: {},
  seen: new WeakSet(), prev: {}, used: new WeakMap(), stepT: 0, boss: false, timer: null,
};
try { const v = JSON.parse(localStorage.getItem('ashen_audio') || 'null'); if (v) AUD.vol = Object.assign(AUD.vol, v); } catch (e) {}

// iOS 被打断后状态是 'interrupted'（不是 'suspended'），只要不在运行就尝试恢复
function audResume() { const ac = AUD.ac; if (ac && ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(() => {}); }
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
function audUnlock() {
  if (AUD.ac) { audResume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const ac = AUD.ac = new AC();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; comp.connect(ac.destination);
  AUD.master = ac.createGain(); AUD.master.gain.value = 0.9; AUD.master.connect(comp);
  AUD.music = ac.createGain(); AUD.music.gain.value = AUD.vol.music; AUD.music.connect(AUD.master);
  AUD.sfx = ac.createGain(); AUD.sfx.gain.value = AUD.vol.sfx; AUD.sfx.connect(AUD.master);
  // 混响
  const len = ac.sampleRate * 3.2, ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  AUD.rev = ac.createConvolver(); AUD.rev.buffer = ir;
  const rg = ac.createGain(); rg.gain.value = 0.5; AUD.rev.connect(rg); rg.connect(AUD.master);
  AUD.musicRev = ac.createGain(); AUD.musicRev.gain.value = 0.55; AUD.musicRev.connect(AUD.rev); AUD.music.connect(AUD.musicRev);
  AUD.sfxRev = ac.createGain(); AUD.sfxRev.gain.value = 0.22; AUD.sfxRev.connect(AUD.rev); AUD.sfx.connect(AUD.sfxRev);
  const nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), nd = nb.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  AUD.noise = nb; AUD.ok = true;
  AUD.timer = setInterval(musicSched, 90);
}
addEventListener('pointerdown', audUnlock); addEventListener('keydown', audUnlock);
function setVol(k, v) { AUD.vol[k] = v; if (AUD.ok) AUD[k].gain.setTargetAtTime(v, AUD.ac.currentTime, 0.05); clearTimeout(AUD.volT); AUD.volT = setTimeout(() => { try { localStorage.setItem('ashen_audio', JSON.stringify(AUD.vol)); } catch (e) {} }, 400); }

// ---------- 基础合成 ----------
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
function gainEnv(t, a, peak, d, dest, hold = 0) {
  const g = AUD.ac.createGain(); g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a); if (hold) g.gain.setValueAtTime(peak, t + a + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d); g.connect(dest); return g;
}
function osc(type, f, t, dur, dest, f1) {
  const o = AUD.ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  o.connect(dest); o.start(t); o.stop(t + dur + 0.05); return o;
}
function noise(t, dur, dest, rate = 1) { const s = AUD.ac.createBufferSource(); s.buffer = AUD.noise; s.loop = true; s.playbackRate.value = rate; s.connect(dest); s.start(t, Math.random()); s.stop(t + dur + 0.05); return s; }
function filt(type, f, q, dest, f1, t, dur) {
  const b = AUD.ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q || 1;
  if (f1 && t != null) { b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur); }
  b.connect(dest); return b;
}
// 卡普拉斯-斯特朗拨弦
function ksBuf(midi, bright = 0.5, dur = 2.6) {
  const key = midi + '|' + bright; if (AUD.ks.has(key)) return AUD.ks.get(key);
  const ac = AUD.ac, sr = ac.sampleRate, f = mtof(midi), N = Math.max(2, Math.round(sr / f)), len = Math.floor(sr * dur);
  const buf = ac.createBuffer(1, len, sr), d = buf.getChannelData(0), ring = new Float32Array(N);
  let p = 0; for (let i = 0; i < N; i++) { p += ((Math.random() * 2 - 1) - p) * bright; ring[i] = p; }
  const damp = 0.9955 + Math.min(0.0035, (60 - midi) * 0.00008);
  let idx = 0;
  for (let i = 0; i < len; i++) { const a = ring[idx], b = ring[(idx + 1) % N]; ring[idx] = (a + b) * 0.5 * damp; d[i] = a; idx = (idx + 1) % N; }
  if (AUD.ks.size > 80) AUD.ks.delete(AUD.ks.keys().next().value);
  AUD.ks.set(key, buf); return buf;
}
function pluck(midi, t, vel, dest, bright) {
  const s = AUD.ac.createBufferSource(); s.buffer = ksBuf(midi, bright || 0.5);
  const g = AUD.ac.createGain(); g.gain.value = vel; s.connect(g); g.connect(dest); s.start(t);
}
function pad(midis, t, dur, vel, dest, type = 'sawtooth', cut = 900) {
  const f = filt('lowpass', cut * 0.5, 0.7, gainEnv(t, dur * 0.35, vel, dur * 0.5, dest, dur * 0.15));
  f.frequency.setValueAtTime(cut * 0.4, t); f.frequency.linearRampToValueAtTime(cut, t + dur * 0.4); f.frequency.linearRampToValueAtTime(cut * 0.5, t + dur);
  for (const m of midis) for (const det of [-6, 5]) { const o = osc(type, mtof(m), t, dur, f); o.detune.value = det; }
}
function choir(midis, t, dur, vel, dest) {
  const out = gainEnv(t, dur * 0.4, vel, dur * 0.45, dest, dur * 0.15);
  const forms = [[700, 8], [1150, 10], [2600, 12]];
  const mix = AUD.ac.createGain(); mix.gain.value = 0.35;
  for (const [f, q] of forms) { const b = filt('bandpass', f, q, out); mix.connect(b); }
  for (const m of midis) for (const det of [-9, 0, 8]) { const o = osc('sawtooth', mtof(m), t, dur, mix); o.detune.value = det; }
}
function bell(midi, t, vel, dest, dec = 3) {
  const f = mtof(midi);
  for (const [r, a] of [[1, 1], [2.76, 0.45], [5.4, 0.25], [8.93, 0.12]]) osc('sine', f * r, t, dec / r + 0.2, gainEnv(t, 0.005, vel * a, dec / r, dest));
}
function drum(t, vel, dest, f0 = 120, f1 = 45, dec = 0.5, nz = 0.3) {
  osc('sine', f0, t, dec, gainEnv(t, 0.003, vel, dec, dest), f1);
  if (nz) noise(t, 0.08, filt('lowpass', 1800, 0.7, gainEnv(t, 0.002, vel * nz, 0.08, dest)));
}
function brass(midi, t, dur, vel, dest) {
  const f = filt('lowpass', 300, 2, gainEnv(t, 0.02, vel, dur, dest)); f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(1400, t + 0.06); f.frequency.exponentialRampToValueAtTime(400, t + dur);
  for (const det of [-8, 7]) { const o = osc('sawtooth', mtof(midi), t, dur, f); o.detune.value = det; }
}

// ---------- 生成式配乐 ----------
const SCALE = { aeolian: [0, 2, 3, 5, 7, 8, 10], phrygian: [0, 1, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], hijaz: [0, 1, 4, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], locrian: [0, 1, 3, 5, 6, 8, 10] };
const TRACKS = {
  title: { bpm: 60, root: 50, sc: 'aeolian', prog: [0, 5, 3, 4], drone: 0.08, pad: 0.05, pluck: 0.55, bell: 0.15, cut: 700 },
  town: { bpm: 68, root: 57, sc: 'dorian', prog: [0, 3, 6, 4, 0, 5], drone: 0.05, pad: 0.04, pluck: 0.75, bell: 0.08, cut: 800 },
  dirt: { bpm: 58, root: 52, sc: 'aeolian', prog: [0, 5, 6, 4], drone: 0.09, pad: 0.05, pluck: 0.3, bell: 0.06, wind: 0.05, cut: 600 },
  slab: { bpm: 48, root: 50, sc: 'phrygian', prog: [0, 1, 0, 6], drone: 0.11, pad: 0.035, choir: 0.05, metal: 0.25, cut: 450 },
  sand: { bpm: 70, root: 55, sc: 'hijaz', prog: [0, 1, 0, 6, 5, 1], drone: 0.08, pad: 0.03, pluck: 0.6, drums: 'frame', wind: 0.04, bright: 0.8, cut: 700 },
  jungle: { bpm: 76, root: 53, sc: 'dorian', prog: [0, 6, 3, 4], drone: 0.06, pad: 0.04, marimba: 0.6, drums: 'hand', cut: 650 },
  hell: { bpm: 54, root: 45, sc: 'locrian', prog: [0, 1, 4, 1], drone: 0.12, pad: 0.04, choir: 0.07, drums: 'war', metal: 0.2, cut: 500 },
  snow: { bpm: 52, root: 59, sc: 'aeolian', prog: [0, 5, 2, 6], drone: 0.06, pad: 0.05, bell: 0.4, wind: 0.07, cut: 900 },
  boss: { bpm: 96, root: 45, sc: 'harm', prog: [0, 0, 5, 4, 0, 1], drone: 0.1, pad: 0.03, choir: 0.08, drums: 'boss', brass: 0.12, cut: 600 },
};
function deg(T, d, oct = 0) { const s = SCALE[T.sc]; const n = ((d % 7) + 7) % 7; return T.root + s[n] + 12 * (Math.floor(d / 7) + oct); }
function setTrack(key) {
  if (!AUD.ok || AUD.trackKey === key) return;
  const ac = AUD.ac, t = ac.currentTime;
  for (const L of AUD.layers) { L.g.gain.cancelScheduledValues(t); L.g.gain.setTargetAtTime(0.0001, t, 1.2); L.nodes.forEach(n => { try { n.stop(t + 5); } catch (e) {} }); }
  AUD.layers = [];
  AUD.trackKey = key; const T = AUD.track = TRACKS[key]; AUD.beat = 0; AUD.chord = 0; AUD.nextBeat = t + 0.3;
  // 持续低音
  const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(T.drone, t + 4); g.connect(AUD.music);
  const lp = filt('lowpass', 380, 0.8, g); const nodes = [];
  for (const [m, ty, det] of [[T.root - 24, 'sine', 0], [T.root - 12, 'triangle', 4], [T.root - 5, 'sine', -3]]) { const o = ac.createOscillator(); o.type = ty; o.frequency.value = mtof(m); o.detune.value = det; o.connect(lp); o.start(t); nodes.push(o); }
  const lfo = ac.createOscillator(); lfo.frequency.value = 0.07; const lg2 = ac.createGain(); lg2.gain.value = 160; lfo.connect(lg2); lg2.connect(lp.frequency); lfo.start(t); nodes.push(lfo);
  AUD.layers.push({ g, nodes });
  if (T.wind) {
    const wg = ac.createGain(); wg.gain.setValueAtTime(0.0001, t); wg.gain.linearRampToValueAtTime(T.wind, t + 5); wg.connect(AUD.music);
    const bp = filt('bandpass', 500, 0.8, wg); const s = ac.createBufferSource(); s.buffer = AUD.noise; s.loop = true; s.connect(bp); s.start(t);
    const l2 = ac.createOscillator(); l2.frequency.value = 0.11; const lgg = ac.createGain(); lgg.gain.value = 350; l2.connect(lgg); lgg.connect(bp.frequency); l2.start(t);
    AUD.layers.push({ g: wg, nodes: [s, l2] });
  }
}
function musicSched() {
  if (!AUD.ok || !AUD.track || AUD.ac.state !== 'running') return;
  const T = AUD.track, ac = AUD.ac, spb = 60 / T.bpm, out = AUD.music;
  while (AUD.nextBeat < ac.currentTime + 0.3) {
    const t = AUD.nextBeat, b = AUD.beat, bar = Math.floor(b / 4), inBar = b % 4;
    if (b % 8 === 0) { AUD.chord = b === 0 ? 0 : T.prog[(bar / 2) % T.prog.length | 0]; }
    const cd = AUD.chord, chord = [deg(T, cd), deg(T, cd + 2), deg(T, cd + 4)];
    if (b % 8 === 0) {
      if (T.pad) pad(chord.map(m => m - 12), t, spb * 8.5, T.pad, out, 'sawtooth', T.cut);
      if (T.choir) choir([chord[0], chord[2]], t, spb * 8.5, T.choir, out);
    }
    // 拨弦琶音
    if (T.pluck) for (let s = 0; s < 2; s++) {
      if (Math.random() > T.pluck * (s ? 0.55 : 1)) continue;
      const pat = [0, 1, 2, 1, 3, 2, 1, 2][(b * 2 + s) % 8];
      const m = pat === 3 ? chord[0] + 12 : chord[pat];
      pluck(m + (Math.random() < 0.15 ? 12 : 0), t + s * spb / 2 + Math.random() * 0.012, 0.16 + Math.random() * 0.08, out, T.bright || 0.5);
    }
    if (T.marimba && Math.random() < T.marimba) { const m = deg(T, cd + [0, 2, 4, 7, 9][Math.floor(Math.random() * 5)], 1); for (const [r, a] of [[1, 1], [4, 0.2]]) osc('sine', mtof(m) * r, t, 0.6, gainEnv(t, 0.003, 0.09 * a, 0.55, out)); }
    if (T.bell && inBar === 0 && Math.random() < T.bell) bell(deg(T, cd + [0, 2, 4, 6][Math.floor(Math.random() * 4)], 1), t, 0.05, out, 4);
    if (T.metal && Math.random() < T.metal * 0.25) { const f = 200 + Math.random() * 300; for (const r of [1, 1.47, 2.31]) osc('sine', f * r, t, 2.5, gainEnv(t, 0.002, 0.018, 2.4, out)); }
    // 打击乐
    if (T.drums === 'frame') { if (inBar === 0) drum(t, 0.16, out, 110, 60, 0.4, 0.2); if (inBar === 2) drum(t + spb * 0.5, 0.08, out, 300, 200, 0.12, 0.5); if (Math.random() < 0.4) drum(t + spb * 0.75, 0.05, out, 420, 300, 0.08, 0.6); }
    if (T.drums === 'hand') { drum(t, inBar % 2 ? 0.05 : 0.1, out, inBar % 2 ? 260 : 150, 100, 0.2, 0.25); if (Math.random() < 0.5) drum(t + spb / 2, 0.05, out, 320, 220, 0.1, 0.4); }
    if (T.drums === 'war') { if (inBar === 0 || inBar === 3 && Math.random() < 0.5) drum(t, 0.22, out, 80, 35, 0.9, 0.35); if (bar % 4 === 3 && inBar === 3) for (let k = 0; k < 4; k++) drum(t + k * spb / 4, 0.09, out, 140, 70, 0.25, 0.3); }
    if (T.drums === 'boss') {
      drum(t, inBar === 0 ? 0.3 : 0.14, out, inBar === 0 ? 70 : 130, 40, 0.6, 0.35);
      drum(t + spb / 2, 0.1, out, 160, 90, 0.2, 0.3);
      if (inBar === 2) noise(t, 0.2, filt('highpass', 3000, 0.7, gainEnv(t, 0.002, 0.06, 0.2, out)));
    }
    if (T.brass) { const pat = [1, 0, 1, 1, 0, 1, 1, 0]; for (let s = 0; s < 2; s++) if (pat[(b * 2 + s) % 8]) brass(chord[0] - 12, t + s * spb / 2, spb * 0.4, T.brass * (s ? 0.7 : 1), out); if (inBar === 0 && bar % 2 === 1) brass(chord[1] - 12, t + spb * 3, spb, T.brass, out); }
    AUD.nextBeat += spb; AUD.beat++;
  }
}

// ---------- 音效 ----------
function sfxOut(x, y, vol) {
  const ac = AUD.ac; const g = ac.createGain(); let v = vol, pan = 0;
  if (x != null && G && G.p) { const d = Math.hypot(x - G.p.x, y - G.p.y); v *= clamp(1.15 - d / 900, 0, 1); const [sx] = iso(x, y); pan = clamp((sx - VW / 2) / (VW / 2), -1, 1) * 0.75; }
  if (v < 0.01) return null;
  g.gain.value = v;
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(AUD.sfx); } else g.connect(AUD.sfx);
  return g;
}
function canPlay(k, gap) { const t = AUD.ac.currentTime; if ((AUD.cool[k] || 0) > t) return false; AUD.cool[k] = t + gap; return true; }
function sfx(name, x, y, opt = {}) {
  if (!AUD.ok || AUD.ac.state !== 'running') return;
  const gapT = { hit: 0.035, swing: 0.05, mswing: 0.09, death: 0.06, step: 0.05, arrow: 0.04, coin: 0.05, frost: 0.08, fire: 0.05, bolt: 0.06 }[name] || 0.02;
  if (!canPlay(name + (opt.k || ''), gapT)) return;
  const t = AUD.ac.currentTime + 0.005, r = Math.random;
  const o = sfxOut(x, y, opt.v || 1); if (!o) return;
  switch (name) {
    case 'swing': noise(t, 0.18, filt('bandpass', 2400, 1.6, gainEnv(t, 0.03, 0.35, 0.14, o), 700, t, 0.18), 1); break;
    case 'mswing': noise(t, 0.15, filt('bandpass', 1500, 1.4, gainEnv(t, 0.03, 0.18, 0.12, o), 500, t, 0.15)); break;
    case 'crit': osc('triangle', 1650 + r() * 250, t, 0.16, gainEnv(t, 0.001, 0.16, 0.16, o), 1100); osc('sine', 70, t, 0.2, gainEnv(t, 0.002, 0.55, 0.2, o), 38); noise(t, 0.04, filt('highpass', 5000, 1, gainEnv(t, 0.001, 0.25, 0.04, o))); break;
    case 'hit':
      if (opt.bone) { noise(t, 0.06, filt('bandpass', 2600, 4, gainEnv(t, 0.001, 0.5, 0.06, o))); osc('triangle', 900 + r() * 300, t, 0.05, gainEnv(t, 0.001, 0.15, 0.05, o), 500); }
      else { noise(t, 0.12, filt('lowpass', 900, 1, gainEnv(t, 0.002, 0.55, 0.11, o))); osc('sine', 140, t, 0.12, gainEnv(t, 0.002, 0.5, 0.12, o), 60); }
      if (opt.big) { osc('sawtooth', 90, t, 0.25, filt('lowpass', 500, 1, gainEnv(t, 0.002, 0.25, 0.25, o))); noise(t, 0.05, filt('highpass', 4000, 1, gainEnv(t, 0.001, 0.3, 0.05, o))); }
      break;
    case 'arrow': noise(t, 0.12, filt('bandpass', 1200, 3, gainEnv(t, 0.005, 0.35, 0.1, o), 4500, t, 0.12)); pluck(76 + Math.floor(r() * 3), t, 0.15, o, 0.7); break;
    case 'fire': noise(t, 0.45, filt('lowpass', 400, 1, gainEnv(t, 0.06, 0.6, 0.38, o), 2400, t, 0.3)); for (let i = 0; i < 4; i++) noise(t + r() * 0.3, 0.02, filt('highpass', 3000, 1, gainEnv(t + r() * 0.3, 0.001, 0.2, 0.02, o))); break;
    case 'frost': for (let i = 0; i < 5; i++) { const tt = t + i * 0.035 + r() * 0.02; osc('sine', 2200 + r() * 2600, tt, 0.4, gainEnv(tt, 0.002, 0.08, 0.35, o)); } noise(t, 0.35, filt('highpass', 5000, 1, gainEnv(t, 0.01, 0.12, 0.3, o))); break;
    case 'bolt': { const g2 = gainEnv(t, 0.002, 0.5, 0.3, o); const hp = filt('highpass', 1500, 0.7, g2); noise(t, 0.3, hp); for (let i = 0; i < 6; i++) { const tt = t + r() * 0.25; noise(tt, 0.015, filt('bandpass', 3000 + r() * 3000, 2, gainEnv(tt, 0.001, 0.4, 0.02, o))); } break; }
    case 'thunder': noise(t, 1.4, filt('lowpass', 1200, 0.7, gainEnv(t, 0.005, 0.8, 1.3, o), 120, t, 1.2), 0.6); osc('sine', 70, t, 0.8, gainEnv(t, 0.005, 0.4, 0.8, o), 35); break;
    case 'poison': for (let i = 0; i < 6; i++) { const tt = t + i * 0.05 + r() * 0.03; osc('sine', 300 + r() * 400, tt, 0.08, gainEnv(tt, 0.005, 0.12, 0.07, o), 700 + r() * 500); } noise(t, 0.4, filt('lowpass', 600, 2, gainEnv(t, 0.05, 0.15, 0.35, o))); break;
    case 'magic': osc('sine', 600, t, 0.35, gainEnv(t, 0.01, 0.2, 0.33, o), 1500); osc('triangle', 1200, t, 0.3, gainEnv(t, 0.01, 0.08, 0.28, o), 2600); break;
    case 'boom': noise(t, 1.1, filt('lowpass', 2200, 0.8, gainEnv(t, 0.003, 1, 1, o), 90, t, 1)); osc('sine', 110, t, 0.7, gainEnv(t, 0.002, 0.8, 0.7, o), 30); break;
    case 'nova': noise(t, 0.6, filt('bandpass', 300, 1.2, gainEnv(t, 0.02, 0.5, 0.55, o), 4000, t, 0.5)); break;
    case 'whoosh': noise(t, 0.4, filt('bandpass', 600, 1.5, gainEnv(t, 0.15, 0.45, 0.25, o), 2200, t, 0.4)); break;
    case 'cast': osc('sine', 300, t, 0.3, gainEnv(t, 0.02, 0.12, 0.28, o), 900); noise(t, 0.25, filt('bandpass', 1500, 2, gainEnv(t, 0.05, 0.1, 0.2, o))); break;
    case 'buff': for (let i = 0; i < 4; i++) bell(72 + [0, 4, 7, 12][i], t + i * 0.06, 0.06, o, 1.6); break;
    case 'summon': osc('sawtooth', 90, t, 0.9, filt('lowpass', 300, 3, gainEnv(t, 0.2, 0.35, 0.7, o), 900, t, 0.9), 60); noise(t, 0.8, filt('bandpass', 400, 2, gainEnv(t, 0.3, 0.2, 0.5, o))); break;
    case 'death':
      if (opt.bone) for (let i = 0; i < 7; i++) { const tt = t + i * 0.045 + r() * 0.03; noise(tt, 0.03, filt('bandpass', 1800 + r() * 2000, 5, gainEnv(tt, 0.001, 0.4, 0.03, o))); }
      else { const f0 = opt.big ? 90 : 160 + r() * 120; osc('sawtooth', f0, t, 0.6, filt('bandpass', 700, 2, gainEnv(t, 0.02, opt.big ? 0.7 : 0.35, 0.55, o)), f0 * 0.45); noise(t, 0.5, filt('lowpass', 500, 1, gainEnv(t, 0.02, 0.25, 0.45, o))); }
      break;
    case 'hurt': { const f0 = 170 + r() * 40; const bp = filt('bandpass', 800, 3, gainEnv(t, 0.01, 0.45, 0.22, o)); osc('sawtooth', f0, t, 0.25, bp, f0 * 0.7); noise(t, 0.08, filt('lowpass', 800, 1, gainEnv(t, 0.002, 0.3, 0.08, o))); break; }
    case 'block': osc('square', 900, t, 0.12, filt('bandpass', 2500, 6, gainEnv(t, 0.001, 0.4, 0.12, o))); osc('sine', 1700, t, 0.4, gainEnv(t, 0.001, 0.15, 0.4, o)); break;
    case 'coin': for (let i = 0; i < 3; i++) { const tt = t + i * 0.06 + r() * 0.02; osc('sine', 2800 + r() * 900, tt, 0.15, gainEnv(tt, 0.001, 0.15, 0.14, o)); osc('sine', 4100 + r() * 600, tt, 0.1, gainEnv(tt, 0.001, 0.06, 0.09, o)); } break;
    case 'drop': {
      noise(t, 0.08, filt('lowpass', 700, 1, gainEnv(t, 0.002, 0.4, 0.08, o)));
      if (opt.rar === 'unique' || opt.rar === 'set') { bell(opt.rar === 'unique' ? 55 : 60, t + 0.05, 0.25, o, 3); bell(opt.rar === 'unique' ? 62 : 67, t + 0.15, 0.18, o, 3); }
      else if (opt.rar === 'rare') bell(76, t + 0.04, 0.1, o, 1.5);
      else if (opt.gem) bell(84, t + 0.03, 0.12, o, 1.2);
      break;
    }
    case 'pickup': noise(t, 0.06, filt('bandpass', 1200, 2, gainEnv(t, 0.002, 0.3, 0.06, o))); osc('triangle', 500, t, 0.08, gainEnv(t, 0.002, 0.15, 0.08, o), 800); break;
    case 'potion': for (let i = 0; i < 3; i++) { const tt = t + i * 0.13; noise(tt, 0.1, filt('lowpass', 500, 4, gainEnv(tt, 0.02, 0.45, 0.08, o))); osc('sine', 250, tt, 0.1, gainEnv(tt, 0.01, 0.15, 0.09, o), 450); } break;
    case 'levelup': [60, 64, 67, 72, 76, 79].forEach((m, i) => bell(m, t + i * 0.08, 0.13, o, 2.5)); noise(t, 1.2, filt('highpass', 6000, 1, gainEnv(t, 0.3, 0.08, 0.9, o))); break;
    case 'quest': [55, 59, 62, 67].forEach((m, i) => { brass(m, t + i * 0.18, 0.5, 0.12, o); }); bell(79, t + 0.72, 0.15, o, 3); break;
    case 'portal': noise(t, 1.2, filt('bandpass', 200, 2, gainEnv(t, 0.6, 0.5, 0.6, o), 3000, t, 1.2)); osc('sine', 200, t, 1.2, gainEnv(t, 0.5, 0.2, 0.7, o), 800); break;
    case 'chest': osc('sawtooth', 110, t, 0.4, filt('lowpass', 600, 6, gainEnv(t, 0.02, 0.25, 0.35, o)), 160); noise(t + 0.3, 0.1, filt('lowpass', 500, 1, gainEnv(t + 0.3, 0.002, 0.5, 0.1, o))); break;
    case 'shrine': [67, 71, 74, 79].forEach((m, i) => bell(m, t + i * 0.03, 0.1, o, 3)); break;
    case 'click': osc('triangle', 1400, t, 0.04, gainEnv(t, 0.001, 0.12, 0.04, o), 900); break;
    case 'equip': noise(t, 0.12, filt('bandpass', 2000, 3, gainEnv(t, 0.002, 0.3, 0.1, o))); osc('square', 600, t, 0.06, filt('bandpass', 1800, 5, gainEnv(t, 0.001, 0.12, 0.06, o))); break;
    case 'step': { const snow = R.style === 'snow', stone = R.style === 'slab' || R.style === 'town'; noise(t, 0.07, filt(snow ? 'highpass' : 'lowpass', snow ? 2500 : stone ? 1400 : 600, 1, gainEnv(t, 0.004, snow ? 0.18 : 0.22, 0.06, o))); break; }
    case 'roar': osc('sawtooth', 70, t, 1.4, filt('lowpass', 500, 4, gainEnv(t, 0.15, 0.8, 1.2, o), 200, t, 1.4), 45); noise(t, 1.3, filt('bandpass', 350, 3, gainEnv(t, 0.15, 0.4, 1.1, o))); break;
    case 'die': [45, 48, 52].forEach(m => pad([m, m + 12], t, 3, 0.15, o, 'sawtooth', 700)); drum(t, 0.6, o, 70, 30, 1.5, 0.5); break;
  }
}

// ---------- 事件监测（每帧由渲染调用） ----------
function audioTick() {
  if (!AUD.ok) return;
  if (!G || !G.map) { setTrack('title'); return; }
  const p = G.p, P = AUD.prev;
  // 配乐选择
  const boss = G.mobs.some(m => m.elite === 3 && m.state !== 'idle' && dist(m, p) < 900);
  if (boss && !AUD.boss) sfx('roar', null, null, { v: 0.9 });
  AUD.boss = boss;
  setTrack(boss ? 'boss' : (R.style || 'town'));
  if (P.map !== G.map) { if (P.map) sfx('portal', null, null, { v: 0.6 }); P.map = G.map; P.lvl = p.lvl; P.gold = p.gold; P.pots = p.pots.hp + p.pots.mp + p.pots.rj; P.inv = p.inv.filter(Boolean).length; }
  if (G.paused) return;
  // 新特效
  for (const f of G.fx) {
    if (AUD.seen.has(f)) continue; AUD.seen.add(f);
    switch (f.type) {
      case 'hit': if (f.c == null) sfx('hurt'); else { sfx('hit', f.x, f.y, { bone: f.bone, big: f.big }); if (f.crit) sfx('crit', f.x, f.y); } break;
      case 'boom': sfx('boom', f.x, f.y, { v: Math.min(1, f.r / 70) }); break;
      case 'ring': if ((f.w || 0) >= 4) sfx(f.c === '#8de0ff' ? 'frost' : f.c === '#80ff40' ? 'poison' : 'nova', f.x, f.y); else if (f.maxR > 60) sfx('whoosh', f.x, f.y, { v: 0.5 }); break;
      case 'bolt': sfx('bolt', f.pts[0][0], f.pts[0][1]); break;
      case 'skybolt': sfx('thunder', f.x, f.y, { v: 0.6 }); sfx('bolt', f.x, f.y); break;
    }
  }
  // 新抛射物
  for (const pr of G.projs) {
    if (AUD.seen.has(pr)) continue; AUD.seen.add(pr);
    const e = elemOf(pr.dmg || {}), v = pr.side === 'p' ? 0.8 : 0.55;
    if (pr.kind === 'arrow') sfx('arrow', pr.x, pr.y, { v });
    else if (e === 'fire') sfx('fire', pr.x, pr.y, { v });
    else if (e === 'cold') sfx('frost', pr.x, pr.y, { v: v * 0.7 });
    else if (e === 'light') sfx('bolt', pr.x, pr.y, { v: v * 0.6 });
    else if (e === 'poison') sfx('poison', pr.x, pr.y, { v: v * 0.7 });
    else sfx('magic', pr.x, pr.y, { v: v * 0.7, k: pr.kind });
  }
  for (const d of G.delayed) if (!AUD.seen.has(d)) { AUD.seen.add(d); if (d.kind === 'meteor') sfx('whoosh', d.x, d.y, { v: 0.6 }); }
  for (const c of G.corpses) if (!AUD.seen.has(c)) { AUD.seen.add(c); sfx('death', c.x, c.y, { bone: c.shape === 'skeleton', big: c.elite >= 2 }); }
  for (const gi of G.items) if (!AUD.seen.has(gi)) { AUD.seen.add(gi); if (gi.it) sfx('drop', gi.x, gi.y, { rar: gi.it.rarity, gem: gi.it.kind === 'gem' }); else if (gi.gold) sfx('coin', gi.x, gi.y, { v: 0.4 }); else sfx('drop', gi.x, gi.y); }
  // 玩家状态
  if ((p.hitN || 0) !== (P.hitN || 0)) sfx(p.d.ranged ? 'whoosh' : 'swing', null, null, { v: p.d.ranged ? 0.25 : 0.7 }); P.hitN = p.hitN || 0;
  P.swing = p.swing;
  if (p.castAnim > 0.2 && !(P.cast > 0.2)) { const sk = SKILLS[p.rskill]; if (sk) sfx(sk.type === 'buff' ? 'buff' : sk.type === 'summon' ? 'summon' : sk.type === 'teleport' ? 'magic' : 'cast', null, null, { v: 0.5 }); }
  P.cast = p.castAnim;
  if (p.lvl > (P.lvl || 0) && P.lvl) sfx('levelup');
  P.lvl = p.lvl;
  if (p.gold > (P.gold || 0) + 0 && P.gold != null && p.gold - P.gold < 1e6) sfx('coin', null, null, { v: 0.7 });
  P.gold = p.gold;
  const pots = p.pots.hp + p.pots.mp + p.pots.rj; if (P.pots != null && pots < P.pots) sfx('potion'); else if (P.pots != null && pots > P.pots) sfx('pickup', null, null, { v: 0.6 }); P.pots = pots;
  const ninv = p.inv.filter(Boolean).length; if (P.inv != null && ninv > P.inv && !(G.ui.left)) sfx('pickup'); P.inv = ninv;
  if (p.blockAnim > 0 && !(P.block > 0)) sfx('block'); P.block = p.blockAnim; if (p.blockAnim > 0) p.blockAnim -= 1 / 60;
  if (p.dead && !P.dead) sfx('die'); P.dead = p.dead;
  if (G.banner && G.banner !== P.banner) { if (G.banner.t === '任务完成') sfx('quest'); P.banner = G.banner; }
  // 脚步
  if (P.walk != null && p.walkT > P.walk) { AUD.stepT -= p.walkT - P.walk; if (AUD.stepT <= 0) { AUD.stepT = 0.3; sfx('step', null, null, { v: 0.5 }); } }
  P.walk = p.walkT;
  // 物件
  for (const o of G.objs) { const was = AUD.used.get(o); if (was === false && o.used) sfx(o.type === 'chest' ? 'chest' : 'shrine', o.x, o.y); AUD.used.set(o, !!o.used); }
  // 怪物攻击挥动
  for (const m of G.mobs) { if ((m.hitN || 0) !== (m._hn || 0) && (m.ai !== 'ranged' && m.ai !== 'caster' && m.ai !== 'summoner' && m.ai !== 'reviver')) sfx('mswing', m.x, m.y, { v: 0.5 }); m._hn = m.hitN || 0; }
}
// 界面点击音
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.btn,.plus,[data-act],[data-loc],.ccard')) { if (e.target.closest('[data-loc]')) sfx('equip', null, null, { v: 0.5 }); else sfx('click'); } }, true);
function bindVolumeUI() {
  const m = document.getElementById('volMusic'), s = document.getElementById('volSfx');
  if (!m || !s) return;
  m.value = Math.round(AUD.vol.music * 100); s.value = Math.round(AUD.vol.sfx * 100);
  m.oninput = () => setVol('music', m.value / 100); s.oninput = () => { setVol('sfx', s.value / 100); sfx('coin'); };
}
bindVolumeUI();
