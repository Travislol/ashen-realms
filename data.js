'use strict';
// ================= 灰烬国度 · 数据 =================

const RAR = {
  normal: { n: '普通', c: '#e6e6e6' },
  magic: { n: '魔法', c: '#7b8cff' },
  rare: { n: '稀有', c: '#ffe066' },
  set: { n: '套装', c: '#3fdc3f' },
  unique: { n: '暗金', c: '#c9a35b' },
  gem: { n: '宝石', c: '#e0e0e0' },
};

const ELEM = {
  phys: { n: '物理', c: '#e8e8e8' },
  fire: { n: '火焰', c: '#ff7a2a' },
  cold: { n: '冰冷', c: '#6cd0ff' },
  light: { n: '闪电', c: '#ffe94a' },
  poison: { n: '毒素', c: '#80ff40' },
  magic: { n: '魔法', c: '#d08cff' },
};

const STAT_TXT = {
  edPct: v => `+${v}% 增强伤害`,
  dmgPct: v => `+${v}% 伤害`,
  dmgMax: v => `+${v} 最大伤害`,
  ar: v => `+${v} 命中值`,
  def: v => `+${v} 防御`,
  defPct: v => `+${v}% 增强防御`,
  life: v => `+${v} 生命`,
  mana: v => `+${v} 法力`,
  lifePct: v => `+${v}% 最大生命`,
  manaPct: v => `+${v}% 最大法力`,
  str: v => `+${v} 力量`,
  dex: v => `+${v} 敏捷`,
  vit: v => `+${v} 体力`,
  ene: v => `+${v} 精力`,
  resAll: v => `所有抗性 +${v}%`,
  resFire: v => `火焰抗性 +${v}%`,
  resCold: v => `冰冷抗性 +${v}%`,
  resLight: v => `闪电抗性 +${v}%`,
  resPoison: v => `毒素抗性 +${v}%`,
  ls: v => `${v}% 生命偷取`,
  ms: v => `${v}% 法力偷取`,
  ias: v => `+${v}% 攻击速度`,
  fcr: v => `+${v}% 施法速度`,
  frw: v => `+${v}% 移动速度`,
  mf: v => `+${v}% 魔法物品寻获率`,
  gf: v => `+${v}% 金币获取`,
  fireDmg: v => `附加 ${Math.ceil(v / 2)}-${v} 火焰伤害`,
  coldDmg: v => `附加 ${Math.ceil(v / 2)}-${v} 冰冷伤害`,
  lightDmg: v => `附加 1-${v} 闪电伤害`,
  poisonDmg: v => `附加 ${v} 毒素伤害（3秒内）`,
  allSkills: v => `+${v} 所有技能等级`,
  sk_templar: v => `+${v} 圣殿骑士技能等级`, sk_ranger: v => `+${v} 游侠技能等级`, sk_elementalist: v => `+${v} 元素使技能等级`, sk_bonecaller: v => `+${v} 唤骨者技能等级`, sk_berserker: v => `+${v} 狂战士技能等级`, sk_wildshaper: v => `+${v} 荒野德鲁伊技能等级`, sk_shadowblade: v => `+${v} 影刃技能等级`,
  lifeRegen: v => `每秒回复 ${v} 生命`,
  minionWard: v => `每个存活召唤物减少你 ${v}% 所受伤害（上限 45%）`, minionSpd: v => `召唤物移动速度 +${v}%`,
  fireMast: v => `火焰技能伤害 +${v}%`, coldMast: v => `冰霜技能伤害 +${v}%`, lightMast: v => `闪电技能伤害 +${v}%`, poisonMast: v => `剧毒技能伤害 +${v}%`, magicMast: v => `魔法技能伤害 +${v}%`,
  minionHp: v => `召唤物生命 +${v}%`, minionDmg: v => `召唤物伤害 +${v}%`, minionCount: v => `召唤物上限 +${Math.floor(v)}`,
  crit: v => `${v}% 几率造成致命一击`,
  block: v => `+${v}% 格挡几率`,
  thorns: v => `攻击者受到 ${v} 点反伤`,
  spellPct: v => `+${v}% 法术伤害`,
};

// ---------- 职业与技能 ----------
// 技能字段：type 类型, req 需求等级, pre 前置技能, syn 协同（每点基础等级提升本技能伤害%）, mana 法力, ml 每级额外法力, cd 冷却
// dmg/dl 法术伤害与每级成长, wMul/wl 武器伤害倍率与成长, edmg/edl 附加元素伤害, pas 被动属性 [基础, 每级]
const SKILLS = {
  // ===================== 圣殿骑士 =====================
  // 圣战
  t_smite: { n: '圣击', icon: '✠', type: 'attack', req: 1, mana: 2, wMul: 1.5, wl: 0.12, arPct: 25, elem: 'magic', edmg: [2, 4], edl: [2, 3], syn: { t_might: 6, t_fanat: 4 }, desc: '注入圣光的攻击，附加魔法伤害并提升命中。' },
  t_charge: { n: '神圣冲锋', icon: '➹', type: 'dash', req: 6, pre: ['t_smite'], mana: 5, cd: 1.0, wMul: 2.4, wl: 0.2, stun: 0.8, syn: { t_might: 6 }, desc: '向目标疾冲，撞击第一个敌人造成重击并眩晕。' },
  t_sacrifice: { n: '献祭之刃', icon: '♆', type: 'attack', req: 12, pre: ['t_smite'], mana: 4, wMul: 2.1, wl: 0.16, elem: 'fire', edmg: [8, 14], edl: [5, 8], syn: { t_smite: 5, t_might: 5 }, desc: '以自身信仰为燃料的烈焰斩击。' },
  t_zeal: { n: '狂热光环', icon: '☀', type: 'buff', req: 18, pre: ['t_sacrifice'], mana: 15, dur: 90, buff: { ias: [15, 3], dmgPct: [30, 8] }, color: '#ffb040', desc: '狂热之光加快攻击速度并提升伤害。' },
  t_avenge: { n: '复仇之击', icon: '⚜', type: 'attack', req: 24, pre: ['t_sacrifice'], mana: 6, wMul: 2.0, wl: 0.12, elem: 'cold', edmg: [20, 32], edl: [10, 15], chill: 2, syn: { t_sacrifice: 6, t_resist: 5 }, desc: '凝聚寒霜圣力的一击，冻伤并减速敌人。' },
  t_crusade: { n: '圣战之怒', icon: '✙', type: 'nova', weapon: true, req: 30, pre: ['t_charge', 't_zeal'], mana: 12, wMul: 2.6, wl: 0.18, radius: 150, stun: 0.4, color: '#ffe8a0', syn: { t_smite: 4, t_sacrifice: 4 }, desc: '挥舞武器释放圣光冲击，重创周围所有敌人。' },
  // 圣光
  t_bolt: { n: '圣光弹', icon: '✧', type: 'proj', req: 1, mana: 3, elem: 'magic', dmg: [5, 9], dl: [4.5, 7.5], speed: 520, r: 6, color: '#fff0b0', syn: { t_hammer: 6 }, desc: '射出一枚圣光弹。' },
  t_hammer: { n: '祝福之锤', icon: '⚒', type: 'proj', pattern: 'spiral', req: 6, pre: ['t_bolt'], mana: 5, ml: 0.2, elem: 'magic', dmg: [10, 16], dl: [7, 10], speed: 0, pierce: 99, r: 10, life: 2.6, color: '#d8e8ff', syn: { t_bolt: 10, t_conc: 10 }, desc: '召唤螺旋飞出的圣锤（等级越高数量越多），穿透所有敌人。' },
  t_holyfire: { n: '圣焰光环', icon: '♨', type: 'ground', follow: true, req: 12, pre: ['t_bolt'], mana: 18, elem: 'fire', dmg: [5, 9], dl: [3, 5], radius: 130, dur: 12, tick: 0.5, color: '#ffa050', syn: { t_nova: 5 }, desc: '圣火环绕自身，持续灼烧附近的敌人。' },
  t_nova: { n: '神圣新星', icon: '✺', type: 'nova', req: 18, pre: ['t_hammer'], mana: 10, ml: 0.3, elem: 'magic', dmg: [20, 30], dl: [9, 13], radius: 170, color: '#fff0b0', syn: { t_bolt: 5, t_judge: 5 }, desc: '以自身为中心爆发圣光。' },
  t_judge: { n: '天罚', icon: '⚡', type: 'nova', req: 24, pre: ['t_nova'], mana: 14, ml: 0.4, elem: 'light', dmg: [28, 44], dl: [12, 18], radius: 210, color: '#ffe94a', syn: { t_nova: 6, t_conc: 5 }, desc: '召下天雷，轰击周围所有敌人。' },
  t_heaven: { n: '天堂之怒', icon: '☼', type: 'chain', req: 30, pre: ['t_judge'], mana: 16, ml: 0.4, elem: 'light', dmg: [40, 70], dl: [16, 24], jumps: 4, jl: 0.15, fall: 0.12, syn: { t_judge: 6, t_hammer: 4 }, desc: '天堂之光在敌人间跳跃，每次衰减。' },
  // 守护
  t_might: { n: '力量光环', icon: '♔', type: 'passive', req: 1, pas: { dmgPct: [15, 6] }, desc: '被动：提升所有攻击伤害。' },
  t_shield: { n: '圣盾', icon: '⛨', type: 'buff', req: 6, mana: 10, dur: 90, buff: { defPct: [60, 15], block: [15, 1] }, color: '#ffe8a0', desc: '神圣护盾大幅提升防御与格挡几率。' },
  t_resist: { n: '救赎', icon: '✚', type: 'passive', req: 12, pre: ['t_might'], pas: { resAll: [10, 2.5], lifeRegen: [1, 0.6] }, desc: '被动：提升全抗性与生命回复。' },
  t_conc: { n: '专注光环', icon: '◉', type: 'passive', req: 18, pre: ['t_might'], pas: { spellPct: [15, 6], magicMast: [10, 4] }, desc: '被动：提升法术与魔法伤害。' },
  t_prayer: { n: '祈祷', icon: '♰', type: 'passive', req: 24, pre: ['t_resist'], pas: { lifePct: [10, 3], defPct: [20, 6] }, desc: '被动：提升生命上限与防御。' },
  t_fanat: { n: '狂信', icon: '☩', type: 'passive', req: 30, pre: ['t_conc', 't_prayer'], pas: { ias: [10, 2], dmgPct: [20, 5], crit: [3, 0.5] }, desc: '被动：攻速、伤害与暴击全面提升。' },

  // ===================== 游侠 =====================
  // 弓术
  r_magic: { n: '魔法箭', icon: '➶', type: 'proj', weapon: true, req: 1, mana: 1, wMul: 1.2, wl: 0.1, elem: 'magic', edmg: [2, 4], edl: [2, 3], speed: 650, color: '#d08cff', syn: { r_bowm: 4 }, desc: '射出凝聚魔力的箭矢，附加魔法伤害。' },
  r_multi: { n: '多重射击', icon: '⋔', type: 'proj', weapon: true, req: 6, pre: ['r_magic'], mana: 4, ml: 0.2, wMul: 0.8, wl: 0.05, count: 3, cl: 0.5, cmax: 13, spread: 0.13, speed: 600, color: '#e8e8e8', syn: { r_magic: 3, r_strafe: 3 }, desc: '同时射出多支箭矢，覆盖扇形区域。' },
  r_pierce: { n: '穿刺射击', icon: '➵', type: 'proj', weapon: true, req: 12, pre: ['r_magic'], mana: 4, wMul: 1.7, wl: 0.14, pierce: 99, speed: 820, color: '#ffffff', syn: { r_magic: 5, r_bowm: 4 }, desc: '强力的箭矢贯穿所有敌人。' },
  r_strafe: { n: '扫射', icon: '⋙', type: 'proj', weapon: true, req: 18, pre: ['r_multi'], mana: 6, wMul: 1.0, wl: 0.07, count: 5, cl: 0.25, cmax: 10, spread: 0.32, pierce: 1, speed: 640, color: '#f0f0e0', syn: { r_multi: 5 }, desc: '向前方大范围扫射，箭矢可穿透一个敌人。' },
  r_rain: { n: '箭雨', icon: '☔', type: 'rain', weapon: true, req: 24, pre: ['r_strafe'], mana: 10, ml: 0.3, wMul: 0.6, wl: 0.05, radius: 130, dur: 1.6, tick: 0.2, color: '#e8e8e8', syn: { r_multi: 4, r_strafe: 4 }, desc: '向目标区域倾泻箭雨，持续造成伤害。' },
  r_storm: { n: '箭暴', icon: '❂', type: 'proj', pattern: 'ring', weapon: true, req: 30, pre: ['r_rain', 'r_pierce'], mana: 12, wMul: 0.9, wl: 0.06, count: 18, pierce: 2, speed: 560, color: '#fff8d0', syn: { r_strafe: 4, r_pierce: 4 }, desc: '向四面八方射出暴风般的箭矢。' },
  // 元素箭
  r_fire: { n: '火焰箭', icon: '➹', type: 'proj', weapon: true, req: 1, mana: 2, wMul: 1.0, wl: 0.05, elem: 'fire', edmg: [3, 6], edl: [3, 5], speed: 620, color: '#ff8a30', syn: { r_explode: 6 }, desc: '燃烧的箭矢，附加火焰伤害。' },
  r_frost: { n: '冰霜箭', icon: '❄', type: 'proj', weapon: true, req: 6, pre: ['r_fire'], mana: 3, wMul: 1.0, wl: 0.06, elem: 'cold', edmg: [5, 8], edl: [4, 6], chill: 2.5, speed: 620, color: '#8de0ff', syn: { r_ice: 6 }, desc: '寒冰之箭，附加冰冷伤害并减速敌人。' },
  r_explode: { n: '爆裂箭', icon: '✹', type: 'proj', weapon: true, req: 12, pre: ['r_fire'], mana: 5, ml: 0.2, wMul: 0.9, wl: 0.04, elem: 'fire', edmg: [8, 14], edl: [5, 8], explode: 75, speed: 600, color: '#ff8a30', syn: { r_fire: 6, r_inferno: 4 }, desc: '命中后爆炸，对周围敌人造成火焰伤害。' },
  r_ice: { n: '冰封箭', icon: '❅', type: 'proj', weapon: true, req: 18, pre: ['r_frost'], mana: 6, wMul: 1.0, wl: 0.05, elem: 'cold', edmg: [14, 22], edl: [7, 11], explode: 70, chill: 3, speed: 620, color: '#b0f0ff', syn: { r_frost: 6 }, desc: '命中后炸开冰霜，冻伤周围敌人。' },
  r_lightning: { n: '闪电箭', icon: 'ϟ', type: 'proj', weapon: true, req: 24, pre: ['r_explode'], mana: 6, wMul: 0.9, wl: 0.05, elem: 'light', edmg: [1, 50], edl: [1, 24], pierce: 99, speed: 900, color: '#ffff80', syn: { r_fire: 3, r_explode: 4 }, desc: '化作闪电的箭矢，穿透所有敌人。' },
  r_inferno: { n: '炼狱箭', icon: '☄', type: 'proj', weapon: true, req: 30, pre: ['r_explode', 'r_ice'], mana: 12, wMul: 1.2, wl: 0.06, elem: 'fire', edmg: [30, 50], edl: [14, 22], explode: 130, speed: 560, color: '#ff5020', syn: { r_explode: 6, r_fire: 4 }, desc: '毁灭性的火焰箭，爆炸范围极大。' },
  // 野外生存
  r_eye: { n: '鹰眼', icon: '◎', type: 'passive', req: 1, pas: { ar: [40, 25], crit: [3, 0.6] }, desc: '被动：提升命中与暴击。' },
  r_dodge: { n: '闪避', icon: '↯', type: 'passive', req: 6, pas: { defPct: [20, 8], frw: [5, 1] }, desc: '被动：提升防御与移动速度。' },
  r_quick: { n: '迅捷射击', icon: '»', type: 'passive', req: 12, pre: ['r_eye'], pas: { ias: [10, 2.5] }, desc: '被动：提升攻击速度。' },
  r_bowm: { n: '弓术精通', icon: '♐', type: 'passive', req: 18, pre: ['r_eye'], pas: { dmgPct: [30, 9] }, desc: '被动：大幅提升武器伤害。' },
  r_decoy: { n: '诱饵', icon: '♞', type: 'summon', kind: 'shadow', req: 24, pre: ['r_dodge'], mana: 20, max: [1, 0.1], cap: 2, taunt: 320, wmB: 1.2, desc: '召唤吸引敌人火力的分身：附近的敌人会优先攻击它。' },
  r_valor: { n: '狩猎本能', icon: '❖', type: 'passive', req: 30, pre: ['r_bowm', 'r_quick'], pas: { dmgPct: [20, 5], lifePct: [10, 2], resAll: [10, 1.5] }, desc: '被动：伤害、生命与抗性全面提升。' },

  // ===================== 元素使 =====================
  // 火焰
  e_fire: { n: '火焰弹', icon: '☄', type: 'proj', req: 1, mana: 3, elem: 'fire', dmg: [5, 9], dl: [6, 9.5], speed: 480, r: 6, color: '#ff8a30', syn: { e_fireball: 14, e_fmast: 6 }, desc: '发射一枚火球，命中时小范围爆炸。' },
  e_firewall: { n: '火墙', icon: '♒', type: 'ground', req: 6, pre: ['e_fire'], mana: 10, elem: 'fire', dmg: [5, 8], dl: [3, 5], radius: 100, dur: 4, tick: 0.4, color: '#ff6020', syn: { e_fire: 5 }, desc: '在目标处燃起熊熊烈焰。' },
  e_fireball: { n: '火球术', icon: '✹', type: 'proj', req: 12, pre: ['e_fire'], mana: 7, ml: 0.25, elem: 'fire', dmg: [14, 22], dl: [8, 12], explode: 75, speed: 460, r: 8, color: '#ff6a20', syn: { e_fire: 5, e_meteor: 4 }, desc: '命中后爆炸的巨大火球。' },
  e_fmast: { n: '火焰精通', icon: '♨', type: 'passive', req: 18, pre: ['e_fireball'], pas: { fireMast: [20, 7] }, desc: '被动：提升火焰法术伤害。' },
  e_meteor: { n: '陨石术', icon: '✺', type: 'meteor', req: 24, pre: ['e_fireball', 'e_firewall'], mana: 16, ml: 0.4, elem: 'fire', dmg: [45, 70], dl: [18, 26], radius: 100, delay: 1.0, burn: [8, 4], syn: { e_fireball: 5, e_firewall: 4 }, desc: '从天而降的陨石，爆炸后留下燃烧的地面。' },
  e_inferno: { n: '炼狱新星', icon: '☀', type: 'nova', req: 30, pre: ['e_meteor'], mana: 22, ml: 0.5, elem: 'fire', dmg: [60, 90], dl: [20, 30], radius: 220, color: '#ff7020', syn: { e_meteor: 5, e_fireball: 4 }, desc: '爆发吞噬一切的地狱烈焰。' },
  // 冰霜
  e_bolt: { n: '冰箭', icon: '❄', type: 'proj', req: 1, mana: 3, elem: 'cold', dmg: [4, 8], dl: [4, 6], chill: 2, speed: 560, r: 5, color: '#8de0ff', syn: { e_orb: 14, e_cmast: 6 }, desc: '射出冰箭，减速敌人。' },
  e_frost: { n: '冰霜新星', icon: '✳', type: 'nova', req: 6, pre: ['e_bolt'], mana: 8, ml: 0.3, elem: 'cold', dmg: [6, 10], dl: [6.5, 9.5], chill: 3, radius: 170, color: '#8de0ff', syn: { e_bolt: 25, e_blizzard: 12 }, desc: '向四周爆发冰环，冻伤并减速敌人。' },
  e_shield: { n: '能量护盾', icon: '◈', type: 'buff', req: 12, pre: ['e_bolt'], mana: 20, dur: 180, buff: { absorb: [30, 3] }, color: '#a0b8ff', desc: '以法力吸收一部分所受伤害。' },
  e_orb: { n: '寒冰之球', icon: '❆', type: 'proj', req: 18, pre: ['e_frost'], mana: 12, ml: 0.3, elem: 'cold', dmg: [20, 30], dl: [9, 13], pierce: 99, explode: 60, speed: 300, r: 9, life: 1.8, chill: 2.5, color: '#b8f0ff', syn: { e_bolt: 5, e_frost: 4 }, desc: '缓慢推进的冰球，穿透并在终点爆裂。' },
  e_cmast: { n: '冰霜精通', icon: '❅', type: 'passive', req: 24, pre: ['e_orb'], pas: { coldMast: [25, 8] }, desc: '被动：提升冰霜法术伤害。' },
  e_blizzard: { n: '暴风雪', icon: '❄', type: 'ground', req: 30, pre: ['e_orb'], mana: 20, ml: 0.4, elem: 'cold', dmg: [20, 32], dl: [9, 14], radius: 150, dur: 4, tick: 0.4, chill: 2, color: '#c8f0ff', syn: { e_frost: 5, e_orb: 5 }, desc: '召唤冰雨覆盖大片区域。' },
  // 闪电
  e_charged: { n: '电荷弹', icon: '⁂', type: 'proj', req: 1, mana: 3, elem: 'light', dmg: [1, 10], dl: [1, 5], count: 3, cl: 0.25, cmax: 8, spread: 0.3, speed: 420, r: 5, color: '#ffff80', syn: { e_chain: 3 }, desc: '射出数枚跳动的电荷弹。' },
  e_static: { n: '静电场', icon: '⌁', type: 'nova', req: 6, pre: ['e_charged'], mana: 8, elem: 'light', dmg: [6, 14], dl: [3, 6], radius: 140, color: '#ffff90', syn: { e_charged: 4 }, desc: '释放静电冲击周围敌人。' },
  e_chain: { n: '闪电链', icon: 'ϟ', type: 'chain', req: 12, pre: ['e_charged'], mana: 9, ml: 0.3, elem: 'light', dmg: [2, 26], dl: [2, 10], jumps: 2, jl: 0.15, fall: 0.18, syn: { e_charged: 4, e_static: 3 }, desc: '在敌人之间跳跃的闪电，每次跳跃伤害衰减。' },
  e_tele: { n: '传送', icon: '◎', type: 'teleport', req: 18, pre: ['e_static'], mana: 12, cd: 0.35, desc: '瞬间移动到目标位置。' },
  e_lmast: { n: '闪电精通', icon: '⚡', type: 'passive', req: 24, pre: ['e_chain'], pas: { lightMast: [20, 7] }, desc: '被动：提升闪电法术伤害。' },
  e_thunder: { n: '雷霆万钧', icon: '☇', type: 'nova', req: 30, pre: ['e_chain', 'e_tele'], mana: 22, ml: 0.5, elem: 'light', dmg: [10, 140], dl: [5, 45], radius: 230, color: '#ffffa0', syn: { e_static: 5, e_chain: 4 }, desc: '召唤雷霆轰击大片区域。' },

  // ===================== 唤骨者 =====================
  // 召唤
  n_skel: { n: '唤醒骷髅', icon: '☠', type: 'summon', kind: 'skeleton', req: 1, mana: 7, max: [2, 0.34], cap: 9, syn: { n_smast: 8 }, raise: [30, 2], desc: '召唤骷髅战士为你作战。你在附近击杀敌人时，尸体有几率自行爬起成为骷髅（不消耗法力）。' },
  n_smast: { n: '骷髅精通', icon: '☗', type: 'passive', req: 6, pre: ['n_skel'], pas: { minionHp: [25, 10], minionDmg: [25, 10], minionWard: [2, 0.15] }, desc: '被动：提升召唤物的生命与伤害；每个存活的召唤物减少你所受的伤害。' },
  n_mage: { n: '骷髅法师', icon: '☥', type: 'summon', kind: 'skelmage', req: 6, pre: ['n_skel'], mana: 9, max: [1, 0.3], cap: 7, syn: { n_skel: 4, n_smast: 6 }, desc: '召唤以元素魔法远程攻击的骷髅法师。' },
  n_golem: { n: '血肉魔像', icon: '♉', type: 'summon', kind: 'golem', req: 12, pre: ['n_skel'], mana: 20, max: [1, 0], syn: { n_smast: 6 }, desc: '召唤一具强大的血肉魔像替你承受伤害。' },
  n_bonearm: { n: '骨甲', icon: '⛉', type: 'buff', req: 18, pre: ['n_golem'], mana: 12, dur: 300, shield: [40, 20], color: '#e8e0c8', desc: '骨制护甲吸收伤害，直到被击碎。' },
  n_cexp: { n: '尸爆', icon: '✸', type: 'corpse', req: 24, pre: ['n_golem'], mana: 12, pct: [45, 3], radius: [110, 4], desc: '引爆鼠标附近的尸体，伤害取决于尸体生命。' },
  n_legion: { n: '亡者军团', icon: '♛', type: 'passive', req: 30, pre: ['n_smast', 'n_cexp'], pas: { minionCount: [1, 0.2], minionDmg: [30, 8], minionHp: [30, 8], minionSpd: [10, 1.5] }, desc: '被动：更多、更强、更迅捷的召唤物。' },
  // 白骨
  n_teeth: { n: '骨牙', icon: '⁘', type: 'proj', req: 1, mana: 3, elem: 'magic', dmg: [3, 6], dl: [2, 3], count: 2, cl: 0.3, cmax: 8, spread: 0.22, speed: 620, r: 4, color: '#f0f0f0', syn: { n_spear: 4, n_bmast: 3 }, desc: '射出多枚骨刺。' },
  n_spear: { n: '骨矛', icon: '➳', type: 'proj', req: 6, pre: ['n_teeth'], mana: 6, ml: 0.2, elem: 'magic', dmg: [10, 15], dl: [6, 9], pierce: 99, speed: 650, r: 5, color: '#f0f0f0', syn: { n_teeth: 5, n_spiral: 4 }, desc: '射出穿透一切的骨矛。' },
  n_spirit: { n: '骨魂', icon: '☉', type: 'proj', req: 12, pre: ['n_teeth'], mana: 9, ml: 0.25, elem: 'magic', dmg: [18, 28], dl: [9, 13], explode: 65, speed: 380, r: 8, color: '#e8d8ff', syn: { n_spear: 5, n_teeth: 4 }, desc: '缓慢飞行的骨魂，命中后炸裂。' },
  n_bmast: { n: '白骨精通', icon: '☥', type: 'passive', req: 18, pre: ['n_spear'], pas: { magicMast: [20, 7] }, desc: '被动：提升魔法（白骨）伤害。' },
  n_spiral: { n: '骨矛风暴', icon: '✵', type: 'proj', pattern: 'ring', req: 24, pre: ['n_spear'], mana: 14, ml: 0.3, elem: 'magic', dmg: [14, 22], dl: [6, 9], count: 12, pierce: 99, speed: 520, r: 5, color: '#f0f0f0', syn: { n_spear: 5, n_spirit: 3 }, desc: '向四周射出一圈骨矛。' },
  n_ossuary: { n: '枯骨领域', icon: '⚰', type: 'ground', follow: true, req: 30, pre: ['n_spirit', 'n_spiral'], mana: 24, elem: 'magic', dmg: [16, 24], dl: [7, 10], radius: 160, dur: 10, tick: 0.4, color: '#d8c8ff', syn: { n_spirit: 5, n_spear: 4 }, desc: '亡骨环绕，持续撕裂附近敌人。' },
  // 诅咒与剧毒
  n_curse: { n: '衰弱诅咒', icon: '⊗', type: 'curse', req: 1, mana: 6, radius: 130, amp: [30, 3], dur: [8, 1], color: '#c03050', desc: '诅咒区域内敌人，使其承受更多伤害。' },
  n_dagger: { n: '毒牙匕首', icon: '⚚', type: 'attack', req: 6, mana: 3, wMul: 1.2, wl: 0.06, elem: 'poison', edmg: [10, 16], edl: [8, 12], syn: { n_pmast: 3 }, desc: '淬毒的近身刺击。' },
  n_pexp: { n: '剧毒爆裂', icon: '✷', type: 'nova', req: 12, pre: ['n_dagger'], mana: 10, elem: 'poison', dmg: [24, 36], dl: [12, 18], radius: 130, color: '#90ff50', syn: { n_dagger: 4, n_pnova: 4 }, desc: '在身边爆发剧毒。' },
  n_decrep: { n: '衰老诅咒', icon: '⊘', type: 'curse', req: 18, pre: ['n_curse'], mana: 10, radius: 170, amp: [45, 3], dur: [8, 1], color: '#a040c0', desc: '更强大的诅咒，覆盖更大范围。' },
  n_pmast: { n: '剧毒精通', icon: '☣', type: 'passive', req: 24, pre: ['n_pexp'], pas: { poisonMast: [25, 8] }, desc: '被动：提升剧毒伤害。' },
  n_pnova: { n: '剧毒新星', icon: '❂', type: 'nova', req: 30, pre: ['n_pexp', 'n_decrep'], mana: 20, ml: 0.4, elem: 'poison', dmg: [50, 75], dl: [22, 32], radius: 220, color: '#80ff40', syn: { n_pexp: 5, n_dagger: 3 }, desc: '向四周喷发毒雾，持续毒害敌人。' },

  // ===================== 狂战士 =====================
  // 武技
  b_bash: { n: '重击', icon: '⚔', type: 'attack', req: 1, mana: 2, wMul: 1.8, wl: 0.15, stun: 0.3, syn: { b_amast: 4 }, desc: '强力的一击，造成额外伤害并短暂眩晕。' },
  b_leap: { n: '跳斩', icon: '⤴', type: 'leap', req: 6, pre: ['b_bash'], mana: 5, cd: 0.8, wMul: 1.8, wl: 0.14, radius: 100, stun: 0.6, syn: { b_bash: 4, b_quake: 4 }, desc: '跃向目标位置，落地时重击周围敌人。' },
  b_double: { n: '双重挥击', icon: '⚒', type: 'attack', req: 12, pre: ['b_bash'], mana: 3, wMul: 2.4, wl: 0.18, crit: [10, 1], syn: { b_bash: 5, b_amast: 4 }, desc: '连续两次挥砍，暴击几率提升。' },
  b_whirl: { n: '旋风斩', icon: '✇', type: 'whirl', req: 18, pre: ['b_double'], mana: 8, ml: 0.15, wMul: 1.1, wl: 0.08, radius: 85, syn: { b_double: 4, b_amast: 4 }, desc: '旋转着冲向目标，沿途斩击所有敌人。' },
  b_quake: { n: '震地', icon: '⛰', type: 'nova', weapon: true, req: 24, pre: ['b_leap'], mana: 10, wMul: 2.0, wl: 0.16, radius: 180, stun: 0.8, color: '#c0905a', syn: { b_leap: 5, b_bash: 3 }, desc: '猛击大地，震伤并眩晕周围敌人。' },
  b_berserk: { n: '狂怒斩', icon: '☠', type: 'attack', req: 30, pre: ['b_whirl', 'b_quake'], mana: 6, wMul: 3.4, wl: 0.22, elem: 'magic', edmg: [30, 50], edl: [12, 18], syn: { b_double: 5, b_bash: 4 }, desc: '无视防御的狂怒一击，附加大量魔法伤害。' },
  // 战吼
  b_howl: { n: '嚎叫', icon: '♬', type: 'curse', req: 1, mana: 4, radius: 170, amp: [15, 2], dur: [6, 0.5], color: '#e08040', desc: '震慑周围敌人，使其承受更多伤害。' },
  b_shout: { n: '战吼', icon: '♜', type: 'buff', req: 6, mana: 8, dur: 120, buff: { dmgPct: [40, 7], defPct: [20, 5] }, color: '#ff9060', desc: '振奋的战吼提升伤害与防御。' },
  b_order: { n: '战斗指令', icon: '♚', type: 'buff', req: 12, pre: ['b_shout'], mana: 10, dur: 120, buff: { lifePct: [20, 3], manaPct: [20, 3] }, color: '#ffc060', desc: '提升生命与法力上限。' },
  b_frenzy: { n: '狂暴', icon: '♨', type: 'buff', req: 18, pre: ['b_shout'], mana: 12, dur: 40, buff: { ias: [30, 3], frw: [20, 2], ls: [5, 0.3] }, color: '#ff4030', desc: '陷入狂暴，攻速、移速与生命偷取大增。' },
  b_warcry: { n: '战争怒吼', icon: '☊', type: 'nova', req: 24, pre: ['b_howl'], mana: 10, elem: 'phys', dmg: [30, 45], dl: [14, 20], radius: 170, stun: 1, color: '#ffa060', syn: { b_shout: 4, b_howl: 4 }, desc: '震耳欲聋的怒吼，伤害并眩晕周围敌人。' },
  b_avatar: { n: '战神化身', icon: '♆', type: 'buff', req: 30, pre: ['b_order', 'b_frenzy'], mana: 20, dur: 60, buff: { dmgPct: [60, 8], defPct: [50, 8], crit: [10, 0.5] }, color: '#ffd060', desc: '化身战神，攻防全面提升。' },
  // 精通
  b_amast: { n: '武器精通', icon: '⚔', type: 'passive', req: 1, pas: { dmgPct: [25, 8], ar: [40, 20], crit: [2, 0.5] }, desc: '被动：提升武器伤害、命中与暴击。' },
  b_iron: { n: '钢铁之躯', icon: '⛨', type: 'passive', req: 6, pas: { defPct: [40, 10], lifePct: [5, 1.5] }, desc: '被动：提升防御与生命。' },
  b_natres: { n: '自然抵抗', icon: '❂', type: 'passive', req: 12, pre: ['b_iron'], pas: { resAll: [15, 2.5] }, desc: '被动：提升全抗性。' },
  b_speed: { n: '迅捷', icon: '»', type: 'passive', req: 18, pre: ['b_amast'], pas: { ias: [10, 2], frw: [10, 2] }, desc: '被动：提升攻击与移动速度。' },
  b_regen: { n: '战斗回复', icon: '✚', type: 'passive', req: 24, pre: ['b_natres'], pas: { lifeRegen: [3, 1.2], ls: [3, 0.25] }, desc: '被动：生命回复与生命偷取。' },
  b_rage: { n: '怒火', icon: '♨', type: 'passive', req: 30, pre: ['b_speed', 'b_regen'], pas: { dmgPct: [30, 6], crit: [5, 0.6] }, desc: '被动：大幅提升伤害与暴击。' },

  // ===================== 荒野德鲁伊 =====================
  // 召唤
  d_wolf: { n: '召唤灵狼', icon: '🐺', type: 'summon', kind: 'wolf', req: 1, mana: 8, max: [1, 0.34], cap: 6, syn: { d_wmast: 8 }, desc: '召唤迅捷的灵狼伙伴。' },
  d_spirit: { n: '橡木之灵', icon: '❦', type: 'buff', req: 6, mana: 12, dur: 180, buff: { lifePct: [15, 3], lifeRegen: [2, 0.6] }, color: '#80e060', desc: '自然之灵护佑，提升生命与回复。' },
  d_wmast: { n: '兽群精通', icon: '☗', type: 'passive', req: 12, pre: ['d_wolf'], pas: { minionHp: [25, 10], minionDmg: [25, 10], minionWard: [2.5, 0.2] }, desc: '被动：提升召唤野兽的生命与伤害；每个存活的召唤物减少你所受的伤害。' },
  d_bear: { n: '召唤巨熊', icon: '♉', type: 'summon', kind: 'bear', req: 18, pre: ['d_wolf'], mana: 20, max: [1, 0.1], cap: 2, syn: { d_wmast: 6, d_wolf: 3 }, desc: '召唤强大的灵熊。' },
  d_pack: { n: '狼群', icon: '♘', type: 'passive', req: 24, pre: ['d_wmast'], pas: { minionCount: [1, 0.2], minionDmg: [25, 7], minionSpd: [10, 1.5] }, desc: '被动：可召唤更多、更迅捷的野兽。' },
  d_vigor: { n: '荒野之魂', icon: '❀', type: 'buff', req: 30, pre: ['d_bear', 'd_pack'], mana: 20, dur: 120, buff: { dmgPct: [40, 6], ias: [15, 2], minionDmg: [40, 6] }, color: '#a0ff60', desc: '荒野之力加持自身与所有召唤物。' },
  // 元素
  d_lava: { n: '熔岩弹', icon: '♁', type: 'proj', req: 1, mana: 5, ml: 0.15, elem: 'fire', dmg: [8, 13], dl: [4, 6], explode: 55, speed: 380, r: 8, color: '#ff5020', syn: { d_fissure: 4, d_volcano: 3 }, desc: '抛出炽热的熔岩，命中后爆炸。' },
  d_vines: { n: '毒藤丛', icon: '❦', type: 'ground', req: 6, mana: 9, elem: 'poison', dmg: [6, 9], dl: [4, 6], radius: 110, dur: 5, tick: 0.5, color: '#60d040', syn: { d_lava: 3 }, desc: '在目标区域生长剧毒藤蔓，持续伤害敌人。' },
  d_fissure: { n: '地裂', icon: '☲', type: 'ground', req: 12, pre: ['d_lava'], mana: 12, elem: 'fire', dmg: [12, 18], dl: [6, 9], radius: 120, dur: 3, tick: 0.3, color: '#ff6020', syn: { d_lava: 5, d_volcano: 4 }, desc: '大地裂开喷出熔岩。' },
  d_storm: { n: '飓风', icon: '꩜', type: 'ground', follow: true, req: 18, pre: ['d_vines'], mana: 22, ml: 0.4, elem: 'cold', dmg: [6, 10], dl: [3, 5], radius: 170, dur: 10, tick: 0.4, chill: 1, color: '#b0e0ff', syn: { d_vines: 4 }, desc: '召唤环绕自身的冰冷飓风。' },
  d_volcano: { n: '火山', icon: '⛰', type: 'meteor', req: 24, pre: ['d_fissure'], mana: 16, ml: 0.4, elem: 'fire', dmg: [40, 60], dl: [16, 24], radius: 110, delay: 0.8, burn: [10, 5], syn: { d_fissure: 5, d_lava: 4 }, desc: '召唤火山喷发，留下燃烧的大地。' },
  d_armag: { n: '天灾', icon: '☄', type: 'ground', follow: true, req: 30, pre: ['d_volcano', 'd_storm'], mana: 28, ml: 0.5, elem: 'fire', dmg: [24, 36], dl: [10, 15], radius: 200, dur: 10, tick: 0.35, color: '#ff7030', syn: { d_volcano: 5, d_fissure: 4 }, desc: '火雨在你周围倾泻而下。' },
  // 变形
  d_were: { n: '狼人形态', icon: '☾', type: 'buff', req: 1, mana: 12, dur: 180, buff: { ias: [25, 2], lifePct: [30, 4], dmgPct: [25, 6] }, color: '#c0a060', desc: '化身狼人，攻速、生命与伤害提升。' },
  d_maul: { n: '撕咬', icon: '⚚', type: 'attack', req: 6, mana: 2, wMul: 1.8, wl: 0.15, stun: 0.2, syn: { d_lycan: 4 }, desc: '野兽般的撕咬攻击。' },
  d_rabies: { n: '狂犬病', icon: '☣', type: 'attack', req: 12, pre: ['d_maul'], mana: 4, wMul: 1.3, wl: 0.06, elem: 'poison', edmg: [20, 30], edl: [12, 18], syn: { d_maul: 4 }, desc: '带毒的撕咬，毒素持续侵蚀敌人。' },
  d_fury: { n: '狂怒', icon: '♨', type: 'attack', req: 18, pre: ['d_maul'], mana: 4, wMul: 2.6, wl: 0.2, crit: [15, 1], syn: { d_maul: 5, d_lycan: 4 }, desc: '狂暴的连击。' },
  d_lycan: { n: '兽化', icon: '♞', type: 'passive', req: 24, pre: ['d_were'], pas: { lifePct: [15, 4], ias: [10, 2], dmgPct: [20, 6] }, desc: '被动：增强变身后的野性力量。' },
  d_shock: { n: '震荡波', icon: '☊', type: 'nova', weapon: true, req: 30, pre: ['d_fury', 'd_lycan'], mana: 12, wMul: 2.4, wl: 0.18, radius: 170, stun: 1, color: '#c0a060', syn: { d_fury: 5, d_maul: 4 }, desc: '猛击地面释放震荡波。' },

  // ===================== 影刃 =====================
  // 刺杀
  s_strike: { n: '影袭', icon: '⚚', type: 'attack', req: 1, mana: 2, wMul: 1.6, wl: 0.13, crit: [10, 1], syn: { s_cmast: 4 }, desc: '迅捷的暗影攻击，提升致命一击几率。' },
  s_tiger: { n: '猛虎击', icon: '♞', type: 'attack', req: 6, pre: ['s_strike'], mana: 3, wMul: 2.2, wl: 0.18, stun: 0.3, syn: { s_strike: 5, s_cmast: 4 }, desc: '蓄力的强力一击。' },
  s_claw: { n: '双刃乱舞', icon: '✂', type: 'attack', req: 12, pre: ['s_strike'], mana: 4, wMul: 2.4, wl: 0.18, crit: [20, 1], syn: { s_tiger: 4, s_cmast: 4 }, desc: '快速连斩，极高的暴击率。' },
  s_shock: { n: '雷霆爪', icon: '☇', type: 'attack', req: 18, pre: ['s_tiger'], mana: 5, wMul: 1.6, wl: 0.1, elem: 'light', edmg: [10, 70], edl: [5, 30], syn: { s_strike: 4, s_phoenix: 4 }, desc: '附带雷霆之力的爪击。' },
  s_phoenix: { n: '凤凰击', icon: '♆', type: 'nova', weapon: true, req: 24, pre: ['s_claw'], mana: 8, wMul: 2.4, wl: 0.18, radius: 120, color: '#ff8040', syn: { s_shock: 4, s_tiger: 4 }, desc: '化作火凤冲击周围敌人。' },
  s_cmast: { n: '爪刃精通', icon: '❖', type: 'passive', req: 30, pre: ['s_shock', 's_phoenix'], pas: { dmgPct: [40, 8], crit: [5, 0.8], ias: [10, 2] }, desc: '被动：刺杀技艺登峰造极。' },
  // 陷阱
  s_blast: { n: '火焰爆破', icon: '✹', type: 'proj', req: 1, mana: 3, elem: 'fire', dmg: [6, 10], dl: [4, 6], explode: 55, speed: 520, r: 6, color: '#ff8a30', syn: { s_tmast: 4 }, desc: '掷出爆炸的火焰弹。' },
  s_trap: { n: '雷电哨塔', icon: '⌖', type: 'trap', req: 6, pre: ['s_blast'], mana: 8, elem: 'light', dmg: [6, 18], dl: [4, 9], shots: 6, sl: 0.3, interval: 0.45, maxTraps: 3, syn: { s_tmast: 5, s_death: 4 }, desc: '放置一座会自动发射闪电的哨塔（最多3座）。' },
  s_blades: { n: '飞刃', icon: '✦', type: 'proj', req: 12, pre: ['s_blast'], mana: 4, elem: 'phys', dmg: [10, 16], dl: [5, 8], count: 2, cl: 0.25, cmax: 7, spread: 0.15, pierce: 1, speed: 640, r: 5, color: '#d0d8e0', syn: { s_storm: 4, s_tmast: 4 }, desc: '掷出锋利的飞刃，等级越高数量越多。' },
  s_storm: { n: '千刃风暴', icon: '❋', type: 'proj', pattern: 'ring', req: 18, pre: ['s_blades'], mana: 12, ml: 0.25, elem: 'phys', dmg: [14, 22], dl: [6, 9], count: 14, pierce: 2, speed: 460, r: 5, color: '#e0c0ff', syn: { s_blades: 5 }, desc: '向四周爆射一圈飞刃。' },
  s_death: { n: '死亡哨塔', icon: '⌬', type: 'trap', req: 24, pre: ['s_trap'], mana: 14, elem: 'light', dmg: [20, 50], dl: [9, 20], shots: 10, sl: 0.3, interval: 0.4, maxTraps: 3, syn: { s_trap: 5, s_tmast: 4 }, desc: '更致命的哨塔，射击次数更多。' },
  s_tmast: { n: '陷阱精通', icon: '⚙', type: 'passive', req: 30, pre: ['s_death', 's_storm'], pas: { spellPct: [30, 8], lightMast: [15, 5], fireMast: [15, 5] }, desc: '被动：大幅提升陷阱与投掷技能伤害。' },
  // 暗影
  s_haste: { n: '迅影', icon: '»', type: 'buff', req: 1, mana: 8, dur: 120, buff: { frw: [30, 3], ias: [15, 2] }, color: '#c070e0', desc: '身形如影，提升移动与攻击速度。' },
  s_cloak: { n: '暗影斗篷', icon: '☾', type: 'buff', req: 6, mana: 10, dur: 120, buff: { defPct: [60, 12], resAll: [10, 2] }, color: '#8050c0', desc: '暗影包裹全身，提升防御与抗性。' },
  s_evade: { n: '闪避', icon: '↯', type: 'passive', req: 12, pre: ['s_cloak'], pas: { defPct: [30, 8], lifePct: [8, 2] }, desc: '被动：提升防御与生命。' },
  s_mind: { n: '心灵冲击', icon: '◉', type: 'nova', req: 18, pre: ['s_haste'], mana: 10, elem: 'magic', dmg: [20, 30], dl: [9, 13], radius: 150, stun: 1.2, color: '#c080ff', syn: { s_haste: 3 }, desc: '精神冲击震晕并伤害周围敌人。' },
  s_clone: { n: '暗影分身', icon: '♞', type: 'summon', kind: 'shadow', req: 24, pre: ['s_mind'], mana: 25, max: [1, 0.12], cap: 3, wmB: 1.6, desc: '召唤与你并肩作战的暗影分身（继承你的武器伤害）。' },
  s_venom: { n: '淬毒', icon: '☣', type: 'buff', req: 30, pre: ['s_evade', 's_clone'], mana: 15, dur: 120, buff: { poisonDmg: [40, 18], dmgPct: [20, 4] }, color: '#80ff40', desc: '武器淬上剧毒，攻击附加大量毒素伤害。' },
};
const TREES = {
  templar: [['圣战', ['t_smite', 't_charge', 't_sacrifice', 't_zeal', 't_avenge', 't_crusade']], ['圣光', ['t_bolt', 't_hammer', 't_holyfire', 't_nova', 't_judge', 't_heaven']], ['守护', ['t_might', 't_shield', 't_resist', 't_conc', 't_prayer', 't_fanat']]],
  ranger: [['弓术', ['r_magic', 'r_multi', 'r_pierce', 'r_strafe', 'r_rain', 'r_storm']], ['元素箭', ['r_fire', 'r_frost', 'r_explode', 'r_ice', 'r_lightning', 'r_inferno']], ['野外生存', ['r_eye', 'r_dodge', 'r_quick', 'r_bowm', 'r_decoy', 'r_valor']]],
  elementalist: [['火焰', ['e_fire', 'e_firewall', 'e_fireball', 'e_fmast', 'e_meteor', 'e_inferno']], ['冰霜', ['e_bolt', 'e_frost', 'e_shield', 'e_orb', 'e_cmast', 'e_blizzard']], ['闪电', ['e_charged', 'e_static', 'e_chain', 'e_tele', 'e_lmast', 'e_thunder']]],
  bonecaller: [['召唤', ['n_skel', 'n_mage', 'n_smast', 'n_golem', 'n_bonearm', 'n_cexp', 'n_legion']], ['白骨', ['n_teeth', 'n_spear', 'n_spirit', 'n_bmast', 'n_spiral', 'n_ossuary']], ['诅咒与剧毒', ['n_curse', 'n_dagger', 'n_pexp', 'n_decrep', 'n_pmast', 'n_pnova']]],
  berserker: [['武技', ['b_bash', 'b_leap', 'b_double', 'b_whirl', 'b_quake', 'b_berserk']], ['战吼', ['b_howl', 'b_shout', 'b_order', 'b_frenzy', 'b_warcry', 'b_avatar']], ['精通', ['b_amast', 'b_iron', 'b_natres', 'b_speed', 'b_regen', 'b_rage']]],
  wildshaper: [['召唤', ['d_wolf', 'd_spirit', 'd_wmast', 'd_bear', 'd_pack', 'd_vigor']], ['元素', ['d_lava', 'd_vines', 'd_fissure', 'd_storm', 'd_volcano', 'd_armag']], ['变形', ['d_were', 'd_maul', 'd_rabies', 'd_fury', 'd_lycan', 'd_shock']]],
  shadowblade: [['刺杀', ['s_strike', 's_tiger', 's_claw', 's_shock', 's_phoenix', 's_cmast']], ['陷阱', ['s_blast', 's_trap', 's_blades', 's_storm', 's_death', 's_tmast']], ['暗影', ['s_haste', 's_cloak', 's_evade', 's_mind', 's_clone', 's_venom']]],
};
// ---------- 平衡调整（基于自动战斗模拟） ----------
// d: 法术伤害倍率  w: 武器倍率  e: 附加元素伤害倍率  splash: 近战溅射半径  其他字段直接覆盖
const TUNE = {
  t_smite: { w: 1.95, e: 1.5, splash: 85 }, t_sacrifice: { w: 1.875, splash: 60 }, t_avenge: { w: 1.518, splash: 70 }, t_charge: { w: 2.52, cd: 0.6 }, t_crusade: { w: 1.625 },
  t_bolt: { d: 1.7, pierce: 2 }, t_hammer: { d: 1.8, mana: 4, count: 2, cl: 0.125, cmax: 4, spread: 3.1416, r: 15 }, t_holyfire: { d: 1.56, mana: 14 }, t_nova: { d: 1.602, mana: 8 }, t_judge: { d: 0.894, mana: 11 }, t_heaven: { d: 0.493, mana: 12 },
  r_magic: { w: 3.545, e: 1.95, pierce: 1 }, r_fire: { w: 2.7, e: 1.95, explode: 40 }, r_frost: { w: 3.773, e: 1.9, pierce: 1 }, r_pierce: { w: 1.5 }, r_multi: { w: 3.64 }, r_strafe: { w: 1.95 }, r_storm: { w: 1.5 },
  e_firewall: { d: 0.383 }, e_frost: { d: 0.281 }, e_bolt: { d: 3.64, pierce: 1 }, e_fire: { d: 1.7, explode: 35 }, e_charged: { d: 2.835 }, e_fireball: { d: 0.9 }, e_meteor: { d: 1.3 }, e_orb: { d: 1.2 }, e_thunder: { d: 0.792 },
  n_teeth: { d: 2.16 }, n_spear: { d: 1.3 }, n_spirit: { d: 1.794 }, n_spiral: { d: 1.645 }, n_pexp: { d: 1.3 }, n_ossuary: { d: 0.9 }, n_dagger: { w: 3.57, e: 3.57, splash: 70 },
  b_bash: { w: 1.644, splash: 60 }, b_double: { w: 2.531, splash: 70 }, b_berserk: { w: 1.2, splash: 80 }, b_leap: { w: 2.016 }, b_whirl: { w: 1.15 }, b_warcry: { d: 0.765 },
  s_strike: { w: 2.738, splash: 80 }, s_tiger: { w: 1.82, splash: 60 }, s_claw: { w: 1.74, splash: 60 }, s_shock: { w: 1.2, e: 1.656, splash: 70 }, s_blades: { d: 2.1 }, s_mind: { d: 0.85 },
  d_maul: { w: 1.5, splash: 60 }, d_rabies: { w: 1.45, e: 1.45, splash: 60 }, d_fury: { w: 2.03, splash: 70 }, d_fissure: { d: 0.373 }, d_armag: { d: 0.792 },
  s_blast: { d: 1.25 },
  d_storm: { d: 0.8 },
  r_explode: { e: 1.15, w: 1.1 },
  r_ice: { e: 1.15 },
  e_blizzard: { d: 0.722 },
  e_inferno: { d: 0.792 },
  s_storm: { d: 1.2 },
  s_death: { d: 1.438 },
  e_static: { d: 0.8 },
  e_chain: { d: 0.99 },
  s_trap: { d: 1 },
  s_phoenix: { w: 1.5 },
  d_vines: { d: 1.2 },
  s_clone: { wmB: 2.2 },

};

for (const id in TUNE) {
  const s = SKILLS[id], t = TUNE[id];
  if (t.d && s.dmg) { s.dmg = s.dmg.map(v => v * t.d); s.dl = s.dl.map(v => v * t.d); }
  if (t.w && s.wMul) { s.wMul *= t.w; s.wl = (s.wl || 0) * t.w; }
  if (t.e && s.edmg) { s.edmg = s.edmg.map(v => v * t.e); s.edl = s.edl.map(v => v * t.e); }
  for (const k in t) if (!['d', 'w', 'e'].includes(k)) s[k] = t[k];
}
for (const c in TREES) TREES[c].forEach(([, ids], ti) => ids.forEach(id => { SKILLS[id].tree = ti; SKILLS[id].cls = c; }));

const CLASSES = {
  templar: { n: '圣殿骑士', c: '#f0d070', stats: { str: 25, dex: 20, vit: 25, ene: 15 }, life: 55, mana: 25, lpl: 2, mpl: 2, lpv: 3, mpe: 1.5, start: ['sword', 'shield'], weap: 'sword', skills: [], desc: '信仰坚定的圣光战士，攻守兼备。' },
  ranger: { n: '游侠', c: '#7fdc8a', stats: { str: 20, dex: 25, vit: 20, ene: 15 }, life: 70, mana: 15, lpl: 2.5, mpl: 1.5, lpv: 3.5, mpe: 1.5, start: ['bow'], weap: 'bow', skills: [], desc: '百步穿杨的弓箭大师，擅长远程杀伤。' },
  elementalist: { n: '元素使', c: '#7ab8ff', stats: { str: 10, dex: 25, vit: 10, ene: 35 }, life: 40, mana: 35, lpl: 1, mpl: 2, lpv: 2, mpe: 2, start: ['staff'], weap: 'staff', skills: [], desc: '驾驭火、冰、雷的法师，爆发力惊人。' },
  bonecaller: { n: '唤骨者', c: '#c8c8c8', stats: { str: 15, dex: 25, vit: 15, ene: 25 }, life: 45, mana: 25, lpl: 1.5, mpl: 2, lpv: 2, mpe: 2, start: ['wand'], weap: 'wand', skills: [], desc: '操纵死亡之力，以亡灵大军压制敌人。' },
  berserker: { n: '狂战士', c: '#e06040', stats: { str: 30, dex: 20, vit: 25, ene: 10 }, life: 55, mana: 25, lpl: 2, mpl: 1.5, lpv: 4, mpe: 1.5, start: ['axe'], weap: 'axe', skills: [], desc: '嗜血的近战猛士，生命力极为顽强。' },
  wildshaper: { n: '荒野德鲁伊', c: '#a0d050', stats: { str: 15, dex: 20, vit: 25, ene: 20 }, life: 55, mana: 20, lpl: 1.5, mpl: 2, lpv: 2, mpe: 2, start: ['staff'], weap: 'staff', skills: [], desc: '自然的守护者，召唤野兽、操控元素。' },
  shadowblade: { n: '影刃', c: '#c070e0', stats: { str: 20, dex: 20, vit: 20, ene: 25 }, life: 50, mana: 25, lpl: 2, mpl: 1.5, lpv: 3, mpe: 1.75, start: ['dagger'], weap: 'dagger', skills: [], desc: '潜行于暗影的刺客，陷阱与刀刃并用。' },
};

for (const c in CLASSES) CLASSES[c].skills = TREES[c].flatMap(t => t[1]);
const ALLIES = {
  golem: { n: '血肉魔像', shape: 'giant', c: '#a04838', r: 17, spd: 125, hp: [220, 70], dmg: [10, 5], atk: 1.1, splash: 70, taunt: 320 },
  skelmage: { n: '骷髅法师', shape: 'skeleton', c: '#e0d8f0', r: 11, spd: 170, hp: [34, 12], dmg: [10, 5], atk: 1.1, ranged: 300 },
  skeleton: { n: '骷髅战士', shape: 'skeleton', c: '#e8e0d0', r: 11, spd: 140, hp: [40, 15], dmg: [4, 2], atk: 0.9 },
  wolf: { n: '灵狼', shape: 'beast', c: '#9ab0c0', r: 11, spd: 190, hp: [50, 18], dmg: [5, 2.2], atk: 0.7 },
  bear: { n: '灵熊', shape: 'beast', c: '#8a6a4a', r: 18, spd: 140, hp: [160, 50], dmg: [12, 5], atk: 1.1 },
  shadow: { n: '暗影分身', shape: 'humanoid', c: '#9a50d0', r: 12, spd: 210, hp: [80, 25], dmg: [8, 4], atk: 0.6, mirror: true },
};

// ---------- 物品 ----------
const TIERS = [
  { p: '粗制', q: 1, m: 1 },
  { p: '精良', q: 9, m: 1.7 },
  { p: '战痕', q: 18, m: 2.5 },
  { p: '符文', q: 30, m: 3.6 },
  { p: '龙鳞', q: 45, m: 5 },
  { p: '神铸', q: 62, m: 6.6 },
];

const FAMILIES = {
  sword: { n: '长剑', ic: '剑', slot: 'weapon', hands: 1, dmg: [2, 8], spd: 1.0, str: 20, dex: 12, sock: 3, w: 6 },
  axe: { n: '战斧', ic: '斧', slot: 'weapon', hands: 1, dmg: [4, 10], spd: 0.9, str: 28, sock: 3, w: 5 },
  mace: { n: '钉锤', ic: '锤', slot: 'weapon', hands: 1, dmg: [3, 9], spd: 0.95, str: 25, sock: 3, w: 5 },
  dagger: { n: '匕首', ic: '匕', slot: 'weapon', hands: 1, dmg: [1, 6], spd: 1.3, dex: 20, sock: 2, imp: { crit: [5, 1] }, w: 4 },
  wand: { n: '魔杖', ic: '棒', slot: 'weapon', hands: 1, dmg: [1, 4], spd: 1.1, sock: 2, imp: { spellPct: [10, 6], mana: [5, 6] }, w: 4 },
  great: { n: '双手剑', ic: '巨', slot: 'weapon', hands: 2, dmg: [5, 14], spd: 0.8, str: 40, dex: 15, sock: 5, w: 4 },
  staff: { n: '法杖', ic: '杖', slot: 'weapon', hands: 2, dmg: [3, 9], spd: 1.0, sock: 4, imp: { spellPct: [15, 8], fcr: [10, 2] }, w: 4 },
  bow: { n: '长弓', ic: '弓', slot: 'weapon', hands: 2, dmg: [2, 9], spd: 1.0, dex: 30, ranged: true, sock: 4, w: 5 },
  shield: { n: '盾牌', ic: '盾', slot: 'offhand', def: [6, 12], block: 20, str: 22, sock: 3, w: 6 },
  helm: { n: '头盔', ic: '盔', slot: 'helm', def: [5, 9], str: 15, sock: 3, w: 8 },
  armor: { n: '铠甲', ic: '甲', slot: 'armor', def: [12, 22], str: 25, sock: 4, w: 8 },
  gloves: { n: '手套', ic: '手', slot: 'gloves', def: [3, 6], w: 7 },
  boots: { n: '战靴', ic: '靴', slot: 'boots', def: [3, 6], w: 7 },
  belt: { n: '腰带', ic: '带', slot: 'belt', def: [2, 5], w: 6 },
  ring: { n: '戒指', ic: '戒', slot: 'ring', jewel: true, w: 4 },
  amulet: { n: '护身符', ic: '链', slot: 'amulet', jewel: true, w: 3 },
};

// [属性, 前缀p/后缀s, 名称, 可出现部位, 最低物品等级, 基础范围, 等级成长, 上限]
const AFFIXES = [
  ['edPct', 'p', '锋利的', 'w', 1, [20, 40], 0.65, 200],
  ['ar', 'p', '精准的', 'w gloves ring amulet', 1, [15, 40], 2],
  ['defPct', 'p', '坚固的', 'a', 1, [20, 45], 0.6, 250],
  ['def', 'p', '加固的', 'a', 1, [5, 12], 1.5],
  ['mana', 'p', '蔚蓝的', 'j wand staff helm', 1, [8, 15], 1.2],
  ['resFire', 'p', '赤红的', 'a j', 3, [8, 15], 0.4, 45],
  ['resCold', 'p', '霜白的', 'a j', 3, [8, 15], 0.4, 45],
  ['resLight', 'p', '琥珀的', 'a j', 3, [8, 15], 0.4, 45],
  ['resPoison', 'p', '翠绿的', 'a j', 3, [8, 15], 0.4, 45],
  ['resAll', 'p', '璀璨的', 'a j', 15, [5, 10], 0.3, 30],
  ['fireDmg', 'p', '燃烧的', 'w ring amulet gloves', 4, [4, 8], 1.4],
  ['coldDmg', 'p', '冰封的', 'w ring amulet gloves', 4, [3, 7], 1.4],
  ['lightDmg', 'p', '雷霆的', 'w ring amulet', 4, [6, 12], 1.6],
  ['poisonDmg', 'p', '剧毒的', 'w ring', 4, [10, 20], 2],
  ['allSkills', 'p', '大师的', 'amulet wand staff', 24, [1, 1], 0, 2],
  ['mf', 'p', '幸运的', 'j helm boots gloves', 5, [6, 15], 0.4, 60],
  ['spellPct', 'p', '奥术的', 'wand staff amulet ring helm', 6, [8, 15], 0.6, 80],
  ['dmgPct', 'p', '残暴的', 'gloves amulet ring', 10, [5, 12], 0.35, 30],
  ['lifePct', 'p', '坚韧的', 'armor belt shield amulet', 20, [4, 8], 0.2, 20],
  ['life', 's', '熊之力', 'a j', 1, [6, 15], 1.4],
  ['str', 's', '巨力', 'a j w', 1, [2, 5], 0.6],
  ['dex', 's', '灵巧', 'a j w', 1, [2, 5], 0.6],
  ['vit', 's', '活力', 'a j', 1, [2, 5], 0.6],
  ['ene', 's', '智慧', 'a j wand staff', 1, [2, 5], 0.6],
  ['ls', 's', '吸血', 'w gloves ring amulet', 5, [2, 4], 0.08, 9],
  ['ms', 's', '汲魔', 'w gloves ring amulet', 5, [2, 4], 0.08, 9],
  ['ias', 's', '迅捷', 'w gloves', 3, [10, 20], 0.1, 30],
  ['fcr', 's', '咒法', 'j wand staff helm', 3, [10, 20], 0.1, 40],
  ['frw', 's', '疾行', 'boots', 2, [10, 20], 0.15, 40],
  ['lifeRegen', 's', '再生', 'a j', 4, [1, 3], 0.6],
  ['dmgMax', 's', '屠戮', 'w j gloves', 1, [2, 5], 1],
  ['gf', 's', '贪婪', 'j gloves belt', 1, [20, 50], 0.5, 150],
  ['crit', 's', '致命', 'w gloves amulet', 8, [3, 8], 0.1, 25],
  ['block', 's', '格挡', 'shield', 1, [5, 12], 0.1, 30],
  ['thorns', 's', '荆棘', 'armor shield', 4, [3, 10], 1.5],
  ['manaPct', 's', '冥思', 'amulet ring helm', 15, [5, 10], 0.15, 25],
  ['clsSk', 'p', '职业的', 'amulet wand staff helm shield', 12, [1, 1], 0, 2],
  ['fireMast', 'p', '炽炎的', 'wand staff amulet ring helm', 8, [5, 9], 0.5, 40],
  ['coldMast', 'p', '凛冬的', 'wand staff amulet ring helm', 8, [5, 9], 0.5, 40],
  ['lightMast', 'p', '电光的', 'wand staff amulet ring helm', 8, [5, 9], 0.5, 40],
  ['poisonMast', 'p', '瘟疫的', 'wand staff amulet ring helm', 8, [5, 9], 0.5, 40],
  ['magicMast', 'p', '秘法的', 'wand staff amulet ring helm', 8, [5, 9], 0.5, 40],
  ['minionDmg', 'p', '统御的', 'wand staff helm amulet shield armor', 6, [8, 14], 0.6, 70],
  ['minionHp', 's', '护佑', 'wand staff helm amulet shield armor belt', 6, [10, 18], 0.6, 90],
].map(a => ({ s: a[0], t: a[1], n: a[2], on: a[3].split(' '), lv: a[4], v: a[5], sc: a[6], max: a[7] }));

const RARE_A = ['灾厄', '血腥', '风暴', '暗影', '亡魂', '苍穹', '烈焰', '寒霜', '雷鸣', '腐朽', '荣耀', '恐惧', '死亡', '命运', '鹰眼', '狼牙', '灰烬', '星辰', '深渊', '铁血'];
const RARE_B = ['之握', '之冠', '之牙', '之咬', '之誓', '之魂', '之心', '之眼', '之刃', '之壁', '之翼', '之环', '之触', '之怒', '之歌', '之痕', '之印', '之息'];

const UNIQUES = [
  { n: '碎颅者', f: 'mace', t: 0, q: 3, s: { edPct: [80, 100], dmgMax: [3, 6], str: [5, 8], ar: [30, 50] } },
  { n: '血月弯刃', f: 'sword', t: 0, q: 4, s: { edPct: [60, 80], ls: [4, 6], life: [10, 15] } },
  { n: '夜语', f: 'dagger', t: 0, q: 5, s: { edPct: [70, 90], crit: [15, 15], ias: [20, 20], dex: [5, 8] } },
  { n: '风语者', f: 'bow', t: 0, q: 5, s: { edPct: [60, 90], ias: [20, 20], frw: [10, 10], dex: [5, 10] } },
  { n: '余烬之杖', f: 'staff', t: 0, q: 6, s: { allSkills: [1, 1], fireDmg: [8, 12], spellPct: [20, 30], mana: [15, 20] } },
  { n: '亡者低语', f: 'wand', t: 0, q: 6, s: { allSkills: [1, 1], spellPct: [25, 35], ms: [4, 6], fcr: [20, 20] } },
  { n: '铁卫', f: 'helm', t: 0, q: 4, s: { defPct: [80, 100], life: [15, 20], resAll: [5, 8] } },
  { n: '旅者之靴', f: 'boots', t: 0, q: 5, s: { frw: [30, 30], resAll: [10, 10], gf: [50, 80] } },
  { n: '蛇鳞甲', f: 'armor', t: 1, q: 12, s: { defPct: [100, 140], resPoison: [30, 40], dex: [10, 10], life: [20, 30] } },
  { n: '暴风之心', f: 'amulet', t: 0, q: 15, s: { lightDmg: [30, 50], resLight: [30, 40], fcr: [10, 10], allSkills: [1, 1] } },
  { n: '渡鸦之戒', f: 'ring', t: 0, q: 14, s: { dex: [10, 15], ar: [100, 150], mana: [15, 25], resCold: [20, 30] } },
  { n: '熔火', f: 'axe', t: 2, q: 20, s: { edPct: [120, 150], fireDmg: [30, 50], ls: [5, 7], str: [10, 10] } },
  { n: '战神之握', f: 'gloves', t: 2, q: 22, s: { ias: [20, 20], dmgPct: [20, 30], str: [10, 15], ls: [3, 5] } },
  { n: '誓约壁垒', f: 'shield', t: 2, q: 22, s: { defPct: [120, 160], block: [20, 20], resAll: [20, 25], life: [30, 40] } },
  { n: '黎明巨剑', f: 'great', t: 3, q: 32, s: { edPct: [120, 150], ias: [30, 30], lightDmg: [40, 80], life: [40, 50], crit: [10, 10] } },
  { n: '寒冬之触', f: 'bow', t: 3, q: 34, s: { edPct: [110, 140], coldDmg: [40, 60], ias: [20, 20], dex: [15, 20], frw: [10, 10] } },
  { n: '万象之冠', f: 'helm', t: 3, q: 35, s: { allSkills: [2, 2], life: [50, 60], mana: [50, 60], fcr: [20, 20] } },
  { n: '卓越者之石', f: 'ring', t: 0, q: 38, s: { allSkills: [1, 1], life: [30, 40], mana: [30, 40], ls: [3, 5], resAll: [10, 15], mf: [20, 30] } },
  { n: '混沌之刃', f: 'sword', t: 4, q: 48, s: { edPct: [140, 170], ias: [30, 30], crit: [20, 20], ls: [6, 8], allSkills: [1, 1] } },
  { n: '星界法典', f: 'staff', t: 4, q: 50, s: { allSkills: [3, 3], spellPct: [60, 80], fcr: [30, 30], life: [50, 60] } },
  { n: '不朽战甲', f: 'armor', t: 4, q: 52, s: { defPct: [180, 220], lifePct: [15, 20], resAll: [25, 30], str: [15, 20], thorns: [50, 80] } },
  { n: '疾风之足', f: 'boots', t: 4, q: 50, s: { frw: [40, 40], ias: [20, 20], dex: [15, 20], resAll: [15, 20], mf: [30, 40] } },
  { n: '永恒之心', f: 'amulet', t: 0, q: 60, s: { allSkills: [2, 2], resAll: [25, 30], lifePct: [10, 15], mf: [30, 50], spellPct: [30, 40] } },
  { n: '末日审判', f: 'mace', t: 5, q: 66, s: { edPct: [160, 200], ias: [30, 30], str: [25, 30], lightDmg: [80, 150], ls: [7, 9], allSkills: [1, 1] } },
  { n: '世界之泪', f: 'dagger', t: 5, q: 65, s: { edPct: [150, 180], crit: [25, 25], poisonDmg: [250, 400], ias: [30, 30], allSkills: [1, 1] } },
  { n: '天陨之弓', f: 'bow', t: 5, q: 68, s: { edPct: [160, 190], fireDmg: [80, 150], ias: [25, 25], dex: [25, 30], allSkills: [1, 1] } },
  { n: '虚空之杖', f: 'wand', t: 5, q: 64, s: { allSkills: [3, 3], spellPct: [80, 100], fcr: [40, 40], mana: [80, 100], ms: [8, 10] } },
  { n: '泰坦之握', f: 'great', t: 5, q: 70, s: { edPct: [170, 210], str: [30, 30], lifePct: [15, 15], ls: [8, 10], crit: [15, 15], allSkills: [1, 1] } },
  // —— 施法 / 召唤 / 职业专属 ——
  { n: '骸骨低吟', f: 'wand', t: 2, q: 20, s: { sk_bonecaller: [2, 2], minionDmg: [30, 40], minionHp: [30, 40], fcr: [20, 20] } },
  { n: '寒霜法典', f: 'staff', t: 2, q: 24, s: { coldMast: [20, 30], spellPct: [30, 40], fcr: [20, 20], mana: [40, 50] } },
  { n: '圣辉之锤', f: 'mace', t: 2, q: 26, s: { sk_templar: [2, 2], magicMast: [15, 25], spellPct: [25, 35], resAll: [10, 15] } },
  { n: '烈焰之瞳', f: 'amulet', t: 0, q: 28, s: { fireMast: [20, 25], resFire: [30, 40], fcr: [10, 10], allSkills: [1, 1] } },
  { n: '亡者之壁', f: 'shield', t: 3, q: 30, s: { sk_bonecaller: [1, 1], minionHp: [40, 60], block: [15, 15], resAll: [15, 20] } },
  { n: '影织', f: 'dagger', t: 3, q: 30, s: { sk_shadowblade: [2, 2], spellPct: [30, 40], crit: [10, 15], edPct: [100, 130] } },
  { n: '荒野图腾', f: 'staff', t: 3, q: 36, s: { sk_wildshaper: [2, 2], minionDmg: [40, 50], minionHp: [40, 50], lifeRegen: [10, 15] } },
  { n: '风暴之眼', f: 'ring', t: 0, q: 40, s: { lightMast: [15, 20], spellPct: [15, 20], fcr: [10, 10], mana: [30, 40] } },
  { n: '亡灵君主之冠', f: 'helm', t: 4, q: 46, s: { minionDmg: [50, 60], minionHp: [50, 70], minionCount: [1, 1], life: [40, 50], allSkills: [1, 1] } },
  { n: '元素至尊', f: 'amulet', t: 0, q: 55, s: { fireMast: [15, 20], coldMast: [15, 20], lightMast: [15, 20], spellPct: [30, 40], allSkills: [1, 1] } },
  { n: '狂怒之魂', f: 'axe', t: 4, q: 52, s: { sk_berserker: [2, 2], edPct: [150, 180], ias: [20, 20], ls: [6, 8], life: [40, 50] } },
  { n: '森灵之弓', f: 'bow', t: 4, q: 50, s: { sk_ranger: [2, 2], edPct: [140, 170], ias: [20, 20], resAll: [15, 20] } },
];

const SETS = {
  frostwolf: {
    n: '霜狼之誓',
    pieces: [
      { n: '霜狼之盔', f: 'helm', t: 1, q: 10, s: { life: [25, 25], resCold: [30, 30] } },
      { n: '霜狼之皮', f: 'armor', t: 1, q: 12, s: { defPct: [80, 80], vit: [10, 10] } },
      { n: '霜狼之爪', f: 'gloves', t: 1, q: 11, s: { ias: [20, 20], coldDmg: [10, 15] } },
      { n: '霜狼之足', f: 'boots', t: 1, q: 10, s: { frw: [20, 20], dex: [10, 10] } },
    ],
    bonus: { 2: { resAll: 10 }, 3: { dmgPct: 40, lifeRegen: 5 }, 4: { allSkills: 1, lifePct: 15, frw: 15 } },
  },
  infernal: {
    n: '炼狱之魂',
    pieces: [
      { n: '炼狱之戒', f: 'ring', t: 0, q: 30, s: { fireDmg: [20, 30], str: [10, 10] } },
      { n: '炼狱之印', f: 'amulet', t: 0, q: 32, s: { resFire: [40, 40], life: [40, 40] } },
      { n: '炼狱之缚', f: 'belt', t: 3, q: 30, s: { defPct: [100, 100], lifePct: [10, 10] } },
      { n: '炼狱之斧', f: 'axe', t: 3, q: 34, s: { edPct: [180, 180], fireDmg: [50, 80] } },
    ],
    bonus: { 2: { ls: 4 }, 3: { dmgPct: 50, resAll: 15 }, 4: { allSkills: 2, fireDmg: 100, ias: 20 } },
  },
  starfall: {
    n: '星陨圣典',
    pieces: [
      { n: '星陨之冠', f: 'helm', t: 4, q: 46, s: { mana: [60, 60], fcr: [20, 20] } },
      { n: '星陨法袍', f: 'armor', t: 4, q: 48, s: { defPct: [150, 150], ene: [20, 20] } },
      { n: '星陨权杖', f: 'staff', t: 4, q: 50, s: { allSkills: [2, 2], spellPct: [50, 50] } },
      { n: '星陨之履', f: 'boots', t: 4, q: 46, s: { frw: [30, 30], resAll: [15, 15] } },
    ],
    bonus: { 2: { spellPct: 30 }, 3: { fcr: 30, manaPct: 25 }, 4: { allSkills: 2, spellPct: 60, lifePct: 20 } },
  },
  wanderer: {
    n: '荒原行者',
    pieces: [
      { n: '行者兜帽', f: 'helm', t: 0, q: 4, s: { life: [15, 15], resAll: [5, 5] } },
      { n: '行者皮甲', f: 'armor', t: 0, q: 5, s: { defPct: [50, 50], vit: [5, 5] } },
      { n: '行者之靴', f: 'boots', t: 0, q: 4, s: { frw: [15, 15], gf: [30, 30] } },
    ],
    bonus: { 2: { life: 20, lifeRegen: 3 }, 3: { frw: 15, resAll: 10, mf: 20 } },
  },
  bonepact: {
    n: '亡骨契约',
    pieces: [
      { n: '契约骨杖', f: 'wand', t: 2, q: 20, s: { sk_bonecaller: [1, 1], minionDmg: [20, 20] } },
      { n: '契约骨盾', f: 'shield', t: 2, q: 22, s: { minionHp: [30, 30], resAll: [10, 10] } },
      { n: '契约颅冠', f: 'helm', t: 2, q: 21, s: { mana: [40, 40], fcr: [10, 10] } },
      { n: '契约骨链', f: 'amulet', t: 0, q: 24, s: { minionDmg: [20, 20], life: [30, 30] } },
    ],
    bonus: { 2: { minionHp: 25 }, 3: { minionDmg: 30, lifeRegen: 5 }, 4: { sk_bonecaller: 1, minionCount: 1, resAll: 15 } },
  },
  sanctum: {
    n: '圣所守护者',
    pieces: [
      { n: '守护者战锤', f: 'mace', t: 2, q: 26, s: { edPct: [120, 120], magicMast: [10, 10] } },
      { n: '守护者圣盾', f: 'shield', t: 2, q: 27, s: { block: [15, 15], resAll: [15, 15] } },
      { n: '守护者胸甲', f: 'armor', t: 2, q: 28, s: { defPct: [100, 100], life: [40, 40] } },
      { n: '守护者头盔', f: 'helm', t: 2, q: 26, s: { defPct: [80, 80], str: [10, 10] } },
    ],
    bonus: { 2: { resAll: 15 }, 3: { block: 10, magicMast: 15, lifeRegen: 6 }, 4: { sk_templar: 2, lifePct: 15, thorns: 40 } },
  },
  thunderhunt: {
    n: '雷霆猎手',
    pieces: [
      { n: '猎手雷弓', f: 'bow', t: 3, q: 36, s: { edPct: [150, 150], lightDmg: [30, 50] } },
      { n: '猎手护手', f: 'gloves', t: 3, q: 37, s: { ias: [20, 20], dex: [10, 10] } },
      { n: '猎手腰带', f: 'belt', t: 3, q: 36, s: { life: [40, 40], resLight: [30, 30] } },
      { n: '猎手长靴', f: 'boots', t: 3, q: 38, s: { frw: [25, 25], dex: [10, 10] } },
    ],
    bonus: { 2: { ias: 15 }, 3: { lightDmg: 60, dex: 20 }, 4: { sk_ranger: 2, crit: 15, resAll: 20 } },
  },
  shadowdance: {
    n: '暗影之舞',
    pieces: [
      { n: '舞者之刺', f: 'dagger', t: 3, q: 40, s: { edPct: [150, 150], crit: [15, 15] } },
      { n: '舞者之手', f: 'gloves', t: 3, q: 41, s: { ias: [20, 20], ls: [4, 4] } },
      { n: '舞者之步', f: 'boots', t: 3, q: 40, s: { frw: [30, 30], dex: [15, 15] } },
      { n: '舞者之戒', f: 'ring', t: 0, q: 42, s: { spellPct: [20, 20], ar: [150, 150] } },
    ],
    bonus: { 2: { crit: 10 }, 3: { ias: 20, frw: 15, dmgPct: 30 }, 4: { sk_shadowblade: 2, spellPct: 40, resAll: 20 } },
  },
  bloodrage: {
    n: '狂战之血',
    pieces: [
      { n: '血怒战斧', f: 'axe', t: 4, q: 54, s: { edPct: [180, 180], ls: [6, 6] } },
      { n: '血怒头盔', f: 'helm', t: 4, q: 55, s: { life: [60, 60], str: [15, 15] } },
      { n: '血怒战甲', f: 'armor', t: 4, q: 56, s: { defPct: [150, 150], lifePct: [10, 10] } },
      { n: '血怒腰带', f: 'belt', t: 4, q: 54, s: { str: [15, 15], resAll: [15, 15] } },
      { n: '血怒护手', f: 'gloves', t: 4, q: 55, s: { ias: [20, 20], crit: [10, 10] } },
    ],
    bonus: { 2: { ls: 4 }, 3: { ias: 20, dmgPct: 30 }, 4: { lifePct: 20, resAll: 20 }, 5: { sk_berserker: 2, allSkills: 1 } },
  },
  sylvan: {
    n: '森灵之誓',
    pieces: [
      { n: '森灵古杖', f: 'staff', t: 5, q: 60, s: { sk_wildshaper: [2, 2], minionDmg: [40, 40] } },
      { n: '森灵枝冠', f: 'helm', t: 5, q: 61, s: { minionHp: [40, 40], life: [60, 60] } },
      { n: '森灵树皮甲', f: 'armor', t: 5, q: 62, s: { defPct: [180, 180], lifeRegen: [10, 10] } },
      { n: '森灵护符', f: 'amulet', t: 0, q: 63, s: { spellPct: [30, 30], resAll: [20, 20] } },
    ],
    bonus: { 2: { minionDmg: 30 }, 3: { minionHp: 40, lifePct: 15 }, 4: { allSkills: 1, minionCount: 1, resAll: 20 } },
  },
  stormlord: {
    n: '风暴主宰',
    pieces: [
      { n: '主宰法冠', f: 'helm', t: 5, q: 64, s: { lightMast: [15, 15], mana: [60, 60] } },
      { n: '主宰之戒', f: 'ring', t: 0, q: 64, s: { spellPct: [25, 25], fcr: [10, 10] } },
      { n: '主宰法珠', f: 'amulet', t: 0, q: 66, s: { coldMast: [15, 15], resAll: [15, 15] } },
      { n: '主宰法袍', f: 'armor', t: 5, q: 65, s: { defPct: [150, 150], fireMast: [15, 15] } },
    ],
    bonus: { 2: { fcr: 20 }, 3: { spellPct: 50, lifePct: 10 }, 4: { sk_elementalist: 2, allSkills: 1, resAll: 25 } },
  },
  eternal: {
    n: '永恒王座',
    pieces: [
      { n: '王座之冠', f: 'helm', t: 5, q: 70, s: { life: [60, 60], resAll: [15, 15] } },
      { n: '王座圣铠', f: 'armor', t: 5, q: 72, s: { defPct: [200, 200], lifePct: [10, 10] } },
      { n: '王座之握', f: 'gloves', t: 5, q: 70, s: { ias: [20, 20], fcr: [20, 20] } },
      { n: '王座之履', f: 'boots', t: 5, q: 71, s: { frw: [30, 30], mf: [30, 30] } },
      { n: '王座束带', f: 'belt', t: 5, q: 70, s: { str: [20, 20], vit: [20, 20] } },
    ],
    bonus: { 2: { resAll: 20 }, 3: { lifePct: 15, dmgPct: 30, spellPct: 30 }, 4: { allSkills: 1 }, 5: { allSkills: 1, mf: 50, resAll: 15 } },
  },
};

const GEMS = {
  ruby: { n: '红宝石', c: '#ff3030', w: { fireDmg: [12, 24, 45] }, a: { life: [10, 20, 35] }, s: { resFire: [12, 20, 30] } },
  sapphire: { n: '蓝宝石', c: '#4070ff', w: { coldDmg: [10, 20, 40] }, a: { mana: [10, 20, 35] }, s: { resCold: [12, 20, 30] } },
  topaz: { n: '黄玉', c: '#ffd030', w: { lightDmg: [16, 32, 60] }, a: { mf: [10, 18, 28] }, s: { resLight: [12, 20, 30] } },
  emerald: { n: '翡翠', c: '#30d050', w: { poisonDmg: [20, 40, 80] }, a: { dex: [4, 7, 10] }, s: { resPoison: [12, 20, 30] } },
  diamond: { n: '钻石', c: '#f0f0ff', w: { ar: [40, 80, 150] }, a: { resAll: [4, 7, 11] }, s: { resAll: [6, 10, 15] } },
  skull: { n: '骷髅', c: '#c8c0b0', w: { ls: [2, 3, 4] }, a: { lifeRegen: [2, 4, 6] }, s: { thorns: [10, 25, 50] } },
};
const GEM_GRADE = ['碎裂的', '', '完美的'];

// ---------- 怪物 ----------
const MONSTERS = {
  // 第一幕
  zombie: { n: '腐尸', ai: 'melee', shape: 'humanoid', c: '#7a8a5a', hp: 1.3, dmg: 1.0, spd: 55, r: 13, group: [3, 5], res: { poison: 30 } },
  bonearcher: { n: '骨弓手', ai: 'ranged', shape: 'skeleton', c: '#d8d0b8', hp: 0.7, dmg: 0.8, spd: 80, r: 11, group: [2, 4], res: { cold: 20, poison: 50 }, proj: '#ddd' },
  imp: { n: '堕落小鬼', ai: 'melee', shape: 'demon', c: '#c04030', hp: 0.5, dmg: 0.6, spd: 120, r: 9, group: [4, 7], res: { fire: 20 } },
  cultist: { n: '墓穴术士', ai: 'caster', shape: 'humanoid', c: '#6040a0', hp: 0.7, dmg: 1.1, spd: 75, r: 11, elem: 'fire', group: [1, 3], res: { fire: 40 }, proj: '#ff8800' },
  // 第二幕
  raider: { n: '沙漠掠夺者', ai: 'melee', shape: 'humanoid', c: '#c0a060', hp: 1.0, dmg: 1.1, spd: 95, r: 12, group: [3, 5] },
  scarab: { n: '剧毒甲虫', ai: 'charger', shape: 'insect', c: '#3a8a8a', hp: 1.0, dmg: 1.0, spd: 85, r: 13, elem: 'poison', group: [2, 4], res: { poison: 60 } },
  mummy: { n: '千年干尸', ai: 'melee', shape: 'humanoid', c: '#b8a888', hp: 1.8, dmg: 1.2, spd: 45, r: 14, elem: 'poison', group: [2, 3], res: { poison: 75, fire: -25 } },
  sandmage: { n: '沙暴术士', ai: 'caster', shape: 'humanoid', c: '#d0b040', hp: 0.8, dmg: 1.1, spd: 75, r: 11, elem: 'light', group: [1, 3], res: { light: 50 }, proj: '#ffff60' },
  // 第三幕
  lizard: { n: '沼泽蜥人', ai: 'melee', shape: 'beast', c: '#5a9a40', hp: 1.0, dmg: 1.0, spd: 120, r: 12, group: [3, 6], res: { cold: -20 } },
  spider: { n: '巨型毒蛛', ai: 'charger', shape: 'insect', c: '#5a3a5a', hp: 1.0, dmg: 1.1, spd: 110, r: 14, elem: 'poison', group: [2, 4], res: { poison: 60 } },
  shaman: { n: '巫毒萨满', ai: 'caster', shape: 'humanoid', c: '#a05030', hp: 0.8, dmg: 1.2, spd: 75, r: 11, elem: 'fire', group: [1, 2], res: { fire: 50 }, proj: '#ff6000' },
  blowgun: { n: '吹箭猎手', ai: 'ranged', shape: 'humanoid', c: '#708040', hp: 0.7, dmg: 0.9, spd: 90, r: 10, elem: 'poison', group: [2, 4], proj: '#90ff40' },
  // 第四幕
  fiend: { n: '炼狱魔', ai: 'melee', shape: 'demon', c: '#b03020', hp: 1.2, dmg: 1.2, spd: 100, r: 13, elem: 'fire', group: [3, 5], res: { fire: 60 } },
  bomber: { n: '烈焰爆魔', ai: 'exploder', shape: 'demon', c: '#ff7020', hp: 0.6, dmg: 2.0, spd: 140, r: 10, elem: 'fire', group: [3, 5], res: { fire: 75 } },
  doomknight: { n: '末日骑士', ai: 'melee', shape: 'giant', c: '#585068', hp: 2.0, dmg: 1.4, spd: 70, r: 16, group: [1, 3], res: { phys: 20, light: 30 } },
  abyssmage: { n: '深渊术士', ai: 'caster', shape: 'humanoid', c: '#4060c0', hp: 0.9, dmg: 1.3, spd: 75, r: 11, elem: 'cold', group: [1, 3], res: { cold: 60 }, proj: '#90d0ff' },
  // 第五幕
  frostgiant: { n: '霜巨人', ai: 'melee', shape: 'giant', c: '#a0c0d8', hp: 2.2, dmg: 1.5, spd: 60, r: 18, elem: 'cold', group: [1, 3], res: { cold: 75, fire: -20 } },
  icewolf: { n: '冰原狼', ai: 'melee', shape: 'beast', c: '#d0e0f0', hp: 0.8, dmg: 0.9, spd: 150, r: 12, elem: 'cold', group: [4, 6], res: { cold: 50 } },
  frostmage: { n: '冰霜巫妖', ai: 'caster', shape: 'ghost', c: '#80c0ff', hp: 0.9, dmg: 1.3, spd: 70, r: 12, elem: 'cold', group: [1, 3], res: { cold: 75 }, proj: '#b0f0ff' },
  hunter: { n: '雪原猎手', ai: 'ranged', shape: 'humanoid', c: '#c0b0a0', hp: 0.9, dmg: 1.1, spd: 90, r: 11, group: [2, 4], proj: '#dddddd' },
  // —— 新增怪物 ——
  gravecaller: { n: '墓地唤骨者', ai: 'summoner', shape: 'humanoid', c: '#8a8070', hp: 0.8, dmg: 0.9, spd: 70, r: 11, elem: 'cold', group: [1, 2], summon: 'skelwar', res: { cold: 30, poison: 30 }, proj: '#b0e0ff' },
  ghoul: { n: '食尸鬼', ai: 'leaper', shape: 'humanoid', c: '#6a6a50', hp: 1.0, dmg: 0.9, spd: 95, r: 12, group: [2, 4], res: { poison: 40 } },
  sandwraith: { n: '沙之幽魂', ai: 'stalker', shape: 'ghost', c: '#d8c088', hp: 0.8, dmg: 1.0, spd: 110, r: 12, elem: 'light', group: [2, 3], res: { light: 40, poison: 50 } },
  broodbeetle: { n: '巢母甲虫', ai: 'melee', shape: 'insect', c: '#4a6a2a', hp: 1.4, dmg: 0.9, spd: 60, r: 16, elem: 'poison', group: [1, 3], split: ['scarabling', 3], res: { poison: 50 } },
  witchdoctor: { n: '复生巫医', ai: 'reviver', shape: 'humanoid', c: '#7a4a8a', hp: 0.8, dmg: 0.9, spd: 80, r: 11, elem: 'poison', group: [1, 2], res: { poison: 40 }, proj: '#c080ff' },
  mirestalker: { n: '泥沼潜伏者', ai: 'stalker', shape: 'humanoid', c: '#3a5a3a', hp: 0.9, dmg: 1.05, spd: 115, r: 12, elem: 'poison', group: [2, 3], res: { poison: 50, cold: -15 } },
  hellcaller: { n: '炼狱召唤师', ai: 'summoner', shape: 'demon', c: '#902040', hp: 1.0, dmg: 1.1, spd: 70, r: 12, elem: 'fire', group: [1, 2], summon: 'imp', res: { fire: 50 }, proj: '#ff5030' },
  hellhound: { n: '地狱犬', ai: 'leaper', shape: 'beast', c: '#8a2a10', hp: 0.9, dmg: 1.0, spd: 140, r: 13, elem: 'fire', group: [2, 4], res: { fire: 60 } },
  frostcaller: { n: '霜魂祭司', ai: 'reviver', shape: 'humanoid', c: '#6080c0', hp: 0.9, dmg: 1.1, spd: 75, r: 11, elem: 'cold', group: [1, 2], res: { cold: 60 }, proj: '#a0d8ff' },
  iceelem: { n: '冰晶元素', ai: 'melee', shape: 'giant', c: '#a0e0ff', hp: 1.6, dmg: 1.1, spd: 65, r: 16, elem: 'cold', group: [1, 3], split: ['iceshard', 3], res: { cold: 75, fire: -25 } },
  // 随从 / 分裂体（不单独成群）
  skelwar: { n: '骷髅兵', ai: 'melee', shape: 'skeleton', c: '#d0c8b0', hp: 0.45, dmg: 0.55, spd: 85, r: 11, res: { cold: 20, poison: 50 } },
  scarabling: { n: '甲虫幼体', ai: 'melee', shape: 'insect', c: '#6a8a3a', hp: 0.3, dmg: 0.35, spd: 130, r: 8, elem: 'poison', res: { poison: 50 } },
  iceshard: { n: '冰晶碎片', ai: 'melee', shape: 'humanoid', c: '#b8e8ff', hp: 0.35, dmg: 0.45, spd: 120, r: 9, elem: 'cold', res: { cold: 75 } },
  // 任务精英
  grim: { n: '掘墓者·格里姆', ai: 'melee', shape: 'giant', c: '#6a7a4a', hp: 9, dmg: 1.6, spd: 75, r: 19, minion: 'zombie' },
  sekhet: { n: '法老亡魂·塞克特', ai: 'melee', shape: 'humanoid', c: '#d8c890', hp: 9.5, dmg: 1.6, spd: 70, r: 18, elem: 'poison', minion: 'mummy', res: { poison: 75, fire: -20 } },
  ishara: { n: '蛛后·伊莎拉', ai: 'charger', shape: 'insect', c: '#6a2a6a', hp: 10, dmg: 1.7, spd: 115, r: 21, elem: 'poison', minion: 'spider', res: { poison: 75 } },
  hrothgar: { n: '霜誓督军·赫罗斯', ai: 'melee', shape: 'giant', c: '#b8d0e8', hp: 12, dmg: 1.9, spd: 70, r: 21, elem: 'cold', minion: 'icewolf', res: { cold: 75, fire: -15 } },
  ironbone: { n: '铁骨督军', ai: 'melee', shape: 'giant', c: '#707088', hp: 11, dmg: 1.8, spd: 85, r: 20, minion: 'doomknight', res: { phys: 20 } },
  // 首领
  morna: { n: '腐化之母·莫尔娜', ai: 'boss', shape: 'demon', c: '#902050', hp: 24, dmg: 1.5, spd: 85, r: 26, elem: 'poison', pat: ['summon', 'ring', 'charge'], pat2: ['pools'], minion: 'imp', res: { poison: 50 } },
  kazra: { n: '沙暴之王·卡兹拉', ai: 'boss', shape: 'insect', c: '#c09030', hp: 36, dmg: 1.25, spd: 90, r: 28, elem: 'light', pat: ['nova', 'ring', 'charge'], pat2: ['spiral'], minion: 'scarab', res: { light: 50 } },
  veros: { n: '瘟疫祭司·维罗斯', ai: 'boss', shape: 'humanoid', c: '#40a040', hp: 40, dmg: 1.7, spd: 80, r: 24, elem: 'poison', pat: ['summon', 'meteor', 'ring'], pat2: ['pools', 'spiral'], minion: 'lizard', res: { poison: 60 } },
  azmos: { n: '深渊领主·阿兹莫斯', ai: 'boss', shape: 'demon', c: '#d02010', hp: 56, dmg: 1.7, spd: 95, r: 30, elem: 'fire', pat: ['meteor', 'ring', 'charge', 'nova'], pat2: ['pools', 'spiral'], minion: 'fiend', res: { fire: 40 } },
  zeras: { n: '虚空之主·泽拉斯', ai: 'boss', shape: 'ghost', c: '#9050e0', hp: 70, dmg: 1.85, spd: 100, r: 32, elem: 'magic', pat: ['ring', 'nova', 'meteor', 'summon', 'charge'], pat2: ['spiral', 'pools'], minion: 'frostmage', res: { fire: 30, cold: 30, light: 30, poison: 30 } },
};

const MODS = {
  fast: '迅捷', strong: '额外强壮', stone: '石肤', fire: '火焰强化', cold: '冰冷强化', light: '闪电强化', tough: '额外坚韧',
};
const UNQ_A = ['腐', '血', '影', '骨', '焰', '霜', '雷', '毒', '暗', '铁', '狂', '裂', '噬', '魇'];
const UNQ_B = ['牙', '爪', '魂', '刃', '心', '眼', '角', '鳞', '颅', '喉'];
const UNQ_C = ['·吞噬者', '·屠夫', '·狂徒', '·梦魇', '·诅咒者', '·撕裂者', '·掠夺者', '·处刑人'];

// ---------- 章节 ----------
const ACTS = [
  {
    n: '第一幕', title: '灰烬荒原', town: '灰烬营地',
    pal: { floor: '#3b3528', floor2: '#433c2e', wall: '#16140f', top: '#4a4335', deco: '#5a6a3a', town: '#4a4434' },
    zones: [
      { n: '荒芜平原', type: 'cave', lvl: 2 },
      { n: '低语墓穴', type: 'dungeon', lvl: 4, pal: { floor: '#2e2e34', floor2: '#34343b', wall: '#0f0f13', top: '#45454f' } },
      { n: '黑木林', type: 'cave', lvl: 6, pal: { floor: '#28331f', floor2: '#2e3a24', wall: '#0e130b', top: '#304028' } },
      { n: '腐化圣堂', type: 'dungeon', lvl: 8, boss: 'morna', pal: { floor: '#352028', floor2: '#3c252e', wall: '#120a0d', top: '#503040' } },
    ],
    mobs: ['zombie', 'bonearcher', 'imp', 'cultist', 'gravecaller', 'ghoul'],
  },
  {
    n: '第二幕', title: '炽沙王国', town: '萨尔卡绿洲',
    pal: { floor: '#7a6540', floor2: '#836d46', wall: '#2e2414', top: '#9a8050', deco: '#c0a060', town: '#8a7650' },
    zones: [
      { n: '炽热沙丘', type: 'cave', lvl: 10 },
      { n: '遗忘神庙', type: 'dungeon', lvl: 12, pal: { floor: '#4a3f2e', floor2: '#524634', wall: '#181309', top: '#6a5a40' } },
      { n: '蝎尾峡谷', type: 'cave', lvl: 14, pal: { floor: '#6a4a30', floor2: '#725036', wall: '#24170c', top: '#8a6040' } },
      { n: '日蚀王陵', type: 'dungeon', lvl: 16, boss: 'kazra', pal: { floor: '#3a3226', floor2: '#423a2c', wall: '#120e08', top: '#5a4a30' } },
    ],
    mobs: ['raider', 'scarab', 'mummy', 'sandmage', 'sandwraith', 'broodbeetle'],
  },
  {
    n: '第三幕', title: '毒沼丛林', town: '翡翠码头',
    pal: { floor: '#243a24', floor2: '#2a422a', wall: '#0a140a', top: '#2e502e', deco: '#3a7030', town: '#3a4a30' },
    zones: [
      { n: '瘴气丛林', type: 'cave', lvl: 17 },
      { n: '蛛巢洞窟', type: 'dungeon', lvl: 19, pal: { floor: '#2a2430', floor2: '#302a36', wall: '#0c0a0f', top: '#40384a' } },
      { n: '沉没神殿', type: 'dungeon', lvl: 21, pal: { floor: '#203438', floor2: '#263c40', wall: '#081214', top: '#30505a' } },
      { n: '瘟疫之心', type: 'cave', lvl: 23, boss: 'veros', pal: { floor: '#2c3a1c', floor2: '#334220', wall: '#0c1206', top: '#4a6020' } },
    ],
    mobs: ['lizard', 'spider', 'shaman', 'blowgun', 'witchdoctor', 'mirestalker'],
  },
  {
    n: '第四幕', title: '焚狱深渊', town: '最后堡垒',
    pal: { floor: '#3a1e16', floor2: '#42241a', wall: '#120604', top: '#5a2a1a', deco: '#8a3010', town: '#4a3a3a' },
    zones: [
      { n: '焚烧平原', type: 'cave', lvl: 24 },
      { n: '熔火裂谷', type: 'cave', lvl: 26, pal: { floor: '#40180e', floor2: '#4a1c10', wall: '#140402', top: '#702810' } },
      { n: '绝望之城', type: 'dungeon', lvl: 27, pal: { floor: '#302428', floor2: '#382a2e', wall: '#0e080a', top: '#4a3238' } },
      { n: '混沌王座', type: 'dungeon', lvl: 29, boss: 'azmos', pal: { floor: '#2a1010', floor2: '#321414', wall: '#0a0202', top: '#501818' } },
    ],
    mobs: ['fiend', 'bomber', 'doomknight', 'abyssmage', 'hellcaller', 'hellhound'],
  },
  {
    n: '第五幕', title: '霜冠山脉', town: '霜堡',
    pal: { floor: '#9aa6b0', floor2: '#a4b0ba', wall: '#2a3440', top: '#c0ccd8', deco: '#e0e8f0', town: '#8a949e' },
    zones: [
      { n: '冰封高地', type: 'cave', lvl: 30 },
      { n: '冰川洞穴', type: 'cave', lvl: 32, pal: { floor: '#506070', floor2: '#587080', wall: '#101820', top: '#7090a8' } },
      { n: '先祖之巅', type: 'cave', lvl: 34, pal: { floor: '#7a8088', floor2: '#848a92', wall: '#20242a', top: '#a0a8b0' } },
      { n: '虚空裂隙', type: 'dungeon', lvl: 36, boss: 'zeras', pal: { floor: '#1e1830', floor2: '#241e38', wall: '#06040c', top: '#3a2e5a' } },
    ],
    mobs: ['frostgiant', 'icewolf', 'frostmage', 'hunter', 'frostcaller', 'iceelem'],
  },
];

const NPC_NAMES = {
  quest: ['长老 艾德里克', '占星师 萨菲拉', '祭司 欧蒙', '守护者 赛琳', '族长 霍格'],
  shop: ['商人 阿琳', '香料商 哈桑', '药剂师 米拉', '军需官 罗兰', '补给官 英格丽'],
  smith: ['铁匠 博恩', '工匠 法鲁克', '熔炉师 卡洛', '锻造师 杜瓦', '符文匠 托尔'],
  gamble: ['赌徒 维克', '骰手 萨米', '奇珍商 莉娅', '命运商人 欧文', '冒险家 贝拉'],
};

const QUESTS = [
  { id: 'a1q1', act: 0, n: '低语墓穴', type: 'kill', zone: 1, target: 'grim', reward: { skill: 1 }, rtxt: '+1 技能点',
    intro: '墓穴中传来低语……一个叫格里姆的掘墓人用禁术唤醒了死者。去低语墓穴结束他的亵渎吧。', done: '墓穴终于安静了。收下这份力量，你值得拥有它。' },
  { id: 'a1q2', act: 0, n: '腐化之母', type: 'kill', zone: 3, target: 'boss', reward: { gold: 1500, xp: 0.25 }, rtxt: '金币与经验，开启第二幕',
    intro: '腐化圣堂深处，莫尔娜正在孕育恶魔。若不阻止她，整片荒原都将陷落。', done: '你做到了！东方的炽沙王国需要你，商队已为你备好。' },
  { id: 'a2q1', act: 1, n: '失落的星盘', type: 'interact', zone: 2, obj: '星盘祭坛', reward: { stat: 5 }, rtxt: '+5 属性点',
    intro: '古老的星盘被遗落在蝎尾峡谷的祭坛中。找到它，我能为你解读命运。', done: '星盘指引着你……你的潜能被唤醒了。' },
  { id: 'a2q3', act: 1, n: '法老的诅咒', type: 'kill', zone: 1, target: 'sekhet', reward: { item: 'unique' }, rtxt: '一件暗金装备',
    intro: '遗忘神庙里，古代法老塞克特从石棺中爬出，带着他的干尸卫队四处游荡。让他重新长眠，神庙的宝藏就归你了。', done: '法老安息了。这是从神庙宝库里取出的珍宝，它属于你。' },
  { id: 'a2q2', act: 1, n: '沙暴之王', type: 'kill', zone: 3, target: 'boss', reward: { gold: 3000, xp: 0.25 }, rtxt: '金币与经验，开启第三幕',
    intro: '卡兹拉在日蚀王陵中召唤无尽沙暴。斩杀它，王国才能重见天日。', done: '沙暴止息了。南方的丛林正被瘟疫吞噬，去吧。' },
  { id: 'a3q1', act: 2, n: '净化圣泉', type: 'interact', zone: 1, obj: '被污染的圣泉', reward: { res: 10 }, rtxt: '所有抗性永久 +10%',
    intro: '蛛巢洞窟中的圣泉已被瘟疫污染。净化它，你将获得自然的庇护。', done: '圣泉恢复了清澈。它的祝福将永远伴随你。' },
  { id: 'a3q3', act: 2, n: '蛛后的巢穴', type: 'kill', zone: 2, target: 'ishara', reward: { skill: 1, stat: 5 }, rtxt: '+1 技能点、+5 属性点',
    intro: '沉没神殿已被蛛后伊莎拉占据，她的子嗣正蔓延到整个码头。烧掉那个巢穴！', done: '蛛后死了，码头的人们终于能安睡了。收下我们的谢礼吧。' },
  { id: 'a3q2', act: 2, n: '瘟疫祭司', type: 'kill', zone: 3, target: 'boss', reward: { gold: 5000, xp: 0.25 }, rtxt: '金币与经验，开启第四幕',
    intro: '维罗斯是瘟疫的源头，他藏身于瘟疫之心。终结他。', done: '瘟疫正在退散……但通往深渊的大门已经洞开。' },
  { id: 'a4q1', act: 3, n: '铁骨督军', type: 'kill', zone: 1, target: 'ironbone', reward: { skill: 2 }, rtxt: '+2 技能点',
    intro: '铁骨督军统领着熔火裂谷的恶魔军团。击败他，能大大削弱深渊的力量。', done: '督军倒下了！这份力量是你应得的。' },
  { id: 'a4q2', act: 3, n: '深渊领主', type: 'kill', zone: 3, target: 'boss', reward: { gold: 8000, xp: 0.25 }, rtxt: '金币与经验，开启第五幕',
    intro: '阿兹莫斯端坐于混沌王座之上。这是一场决定世界命运的战斗。', done: '深渊领主陨落了，但真正的主宰来自北方的虚空裂隙……' },
  { id: 'a5q1', act: 4, n: '被囚的战士', type: 'interact', zone: 0, obj: '寒铁囚笼', reward: { life: 40 }, rtxt: '最大生命永久 +40',
    intro: '我们的战士被困在冰封高地的寒铁囚笼中。救出他们！', done: '战士们回来了！他们的感激化作了你的力量。' },
  { id: 'a5q3', act: 4, n: '霜誓督军', type: 'kill', zone: 2, target: 'hrothgar', reward: { skill: 2, life: 20 }, rtxt: '+2 技能点、最大生命永久 +20',
    intro: '赫罗斯曾是先祖之巅的守护者，如今他向虚空宣誓效忠，率领冰狼群屠戮我们的哨站。终结这个叛徒。', done: '叛徒伏诛，先祖的英灵向你致敬。他们的力量将与你同在。' },
  { id: 'a5q2', act: 4, n: '虚空之主', type: 'kill', zone: 3, target: 'boss', reward: { gold: 15000, xp: 0.3 }, rtxt: '大量奖励，解锁更高难度',
    intro: '泽拉斯从虚空裂隙中窥视着这个世界。这是最后的战斗，英雄。', done: '虚空之主被放逐了……但黑暗总会归来。更艰难的挑战在等着你。' },
];

const DIFFS = ['普通', '噩梦', '地狱'];

const SHRINES = [
  { n: '力量神殿', stats: { dmgPct: 60 }, dur: 90 },
  { n: '护甲神殿', stats: { defPct: 100 }, dur: 90 },
  { n: '经验神殿', stats: { xpPct: 50 }, dur: 120 },
  { n: '抗性神殿', stats: { resAll: 40 }, dur: 90 },
  { n: '迅捷神殿', stats: { frw: 30, ias: 20 }, dur: 90 },
  { n: '恢复神殿', heal: true },
];

// 召唤物强度
ALLIES.skeleton.dmg = [23, 11.2]; ALLIES.skeleton.hp = [68, 26]; ALLIES.skeleton.spd = 175; ALLIES.golem.spd = 150; ALLIES.bear.spd = 165;
ALLIES.golem.dmg = [126, 62]; ALLIES.golem.hp = [330, 105];
ALLIES.bear.dmg = [84, 35]; ALLIES.bear.splash = 60; ALLIES.bear.taunt = 200;
ALLIES.wolf.dmg = [18, 7.5]; ALLIES.wolf.spd = 230;
ALLIES.shadow.hp = [160, 50];

// ---------- 掉落：职业偏好（智能掉落）----------
const CLASS_FAMS = {
  templar: ['sword', 'mace', 'great', 'shield'], ranger: ['bow'], elementalist: ['staff', 'wand'], bonecaller: ['wand', 'dagger', 'shield'],
  berserker: ['axe', 'great', 'sword', 'mace'], wildshaper: ['staff', 'mace', 'axe'], shadowblade: ['dagger', 'sword'],
};
const CLS_AFF = { templar: '圣徒的', ranger: '猎手的', elementalist: '元素的', bonecaller: '亡灵的', berserker: '狂战的', wildshaper: '德鲁伊的', shadowblade: '暗影的' };

// ---------- 符文与符文之语 ----------
// 符文：按顺序镶入「普通（白色）」且插孔数恰好相等的装备，即可组成符文之语
RAR.runeword = { n: '符文之语', c: '#e8b84a' };
const RUNES = {
  r_hui:   { n: '灰', lvl: 1,  c: '#b8b0a0', w: { ar: 30 },        a: { life: 8 },       s: { resAll: 4 } },
  r_yan:   { n: '炎', lvl: 3,  c: '#ff7a3a', w: { fireDmg: 10 },   a: { resFire: 15 },   s: { resFire: 20 } },
  r_shuang:{ n: '霜', lvl: 5,  c: '#7ad0ff', w: { coldDmg: 10 },   a: { resCold: 15 },   s: { resCold: 20 } },
  r_lei:   { n: '雷', lvl: 7,  c: '#ffe14a', w: { lightDmg: 14 },  a: { resLight: 15 },  s: { resLight: 20 } },
  r_du:    { n: '毒', lvl: 9,  c: '#60d060', w: { poisonDmg: 24 }, a: { resPoison: 15 }, s: { resPoison: 20 } },
  r_xue:   { n: '血', lvl: 12, c: '#d03030', w: { ls: 3 },         a: { lifeRegen: 3 },  s: { thorns: 15 } },
  r_feng:  { n: '风', lvl: 15, c: '#a0f0d0', w: { ias: 10 },       a: { frw: 10 },       s: { block: 5 } },
  r_shi:   { n: '石', lvl: 18, c: '#a08c70', w: { dmgMax: 4 },     a: { defPct: 20 },    s: { defPct: 25 } },
  r_yue:   { n: '月', lvl: 22, c: '#c8d8ff', w: { ms: 3 },         a: { mana: 20 },      s: { mana: 20 } },
  r_xing:  { n: '星', lvl: 27, c: '#f0e0ff', w: { crit: 5 },       a: { mf: 15 },        s: { mf: 15 } },
  r_gu:    { n: '骨', lvl: 32, c: '#e8e0c8', w: { edPct: 25 },     a: { str: 8 },        s: { vit: 8 } },
  r_ling:  { n: '灵', lvl: 38, c: '#80a0ff', w: { spellPct: 15 },  a: { ene: 10 },       s: { fcr: 10 } },
  r_yuan:  { n: '渊', lvl: 45, c: '#7040c0', w: { edPct: 40 },     a: { lifePct: 5 },    s: { resAll: 10 } },
  r_hun:   { n: '魂', lvl: 52, c: '#60e0e0', w: { ar: 150 },       a: { dex: 12 },       s: { str: 12 } },
  r_ming:  { n: '冥', lvl: 60, c: '#9a60ff', w: { ias: 15 },       a: { lifePct: 8 },    s: { lifePct: 8 } },
  r_shen:  { n: '神', lvl: 70, c: '#ffd700', w: { allSkills: 1 },  a: { allSkills: 1 },  s: { allSkills: 1 } },
};
const RUNE_ORDER = Object.keys(RUNES);
// t：可用底材。melee=近战武器 caster=魔杖/法杖 weapon=任意武器；其余为具体部位族
const RW_CATS = { weapon: ['sword', 'axe', 'mace', 'dagger', 'wand', 'great', 'staff', 'bow'], melee: ['sword', 'axe', 'mace', 'dagger', 'great'], caster: ['wand', 'staff'], bow: ['bow'], armor: ['armor'], helm: ['helm'], shield: ['shield'], great: ['great'], staff: ['staff'], dagger: ['dagger', 'sword'], blunt: ['mace', 'axe'] };
const RW_CAT_N = { weapon: '武器', melee: '近战武器', caster: '魔杖/法杖', bow: '弓', armor: '铠甲', helm: '头盔', shield: '盾牌', great: '双手剑', staff: '法杖', dagger: '匕首/长剑', blunt: '钉锤/战斧' };
const RUNEWORDS = [
  { n: '初燃', r: ['r_hui', 'r_yan'], t: ['weapon'], s: { edPct: [40, 60], fireDmg: [8, 14], ar: [30, 50] } },
  { n: '霜誓', r: ['r_shuang', 'r_hui'], t: ['armor', 'helm'], s: { defPct: [40, 60], life: [15, 20], resCold: [15, 25] } },
  { n: '雷鸣', r: ['r_lei', 'r_yan', 'r_hui'], t: ['melee', 'bow'], s: { edPct: [60, 80], ias: [20, 20], lightDmg: [15, 30] } },
  { n: '毒牙', r: ['r_du', 'r_xue'], t: ['melee'], s: { edPct: [60, 80], poisonDmg: [60, 100], crit: [10, 10] } },
  { n: '疾风', r: ['r_feng', 'r_lei'], t: ['bow'], s: { edPct: [80, 100], ias: [20, 20], frw: [15, 15], dex: [10, 10] } },
  { n: '铁壁', r: ['r_shi', 'r_hui', 'r_shuang'], t: ['shield'], s: { defPct: [80, 120], block: [15, 15], resAll: [15, 20], life: [30, 40] } },
  { n: '余烬低语', r: ['r_yan', 'r_yue'], t: ['caster'], s: { spellPct: [20, 30], fireMast: [10, 15], fcr: [20, 20], mana: [30, 40] } },
  { n: '星穹', r: ['r_xing', 'r_yue', 'r_feng'], t: ['armor'], s: { allSkills: [1, 1], defPct: [80, 100], resAll: [15, 20], fcr: [10, 10], mf: [20, 30] } },
  { n: '白骨盟约', r: ['r_gu', 'r_xue', 'r_hui'], t: ['helm', 'shield'], s: { minionDmg: [30, 40], minionHp: [30, 40], life: [30, 40], resAll: [10, 15] } },
  { n: '寒霜之心', r: ['r_shuang', 'r_ling', 'r_yue'], t: ['caster', 'helm'], s: { coldMast: [15, 20], lightMast: [10, 15], spellPct: [25, 35], fcr: [20, 20] } },
  { n: '深渊回响', r: ['r_yuan', 'r_gu', 'r_xue', 'r_lei'], t: ['great', 'bow', 'staff'], s: { edPct: [160, 200], ias: [20, 20], ls: [6, 8], lightDmg: [40, 80], crit: [10, 10] } },
  { n: '魂铸壁垒', r: ['r_hun', 'r_shi', 'r_yuan', 'r_hui'], t: ['armor'], s: { defPct: [150, 200], lifePct: [15, 20], resAll: [20, 25], str: [15, 15], dex: [15, 15] } },
  { n: '冥河之刃', r: ['r_ming', 'r_gu', 'r_hun'], t: ['melee'], s: { edPct: [190, 230], ias: [20, 20], crit: [15, 15], ls: [7, 9], allSkills: [1, 1] } },
  { n: '坠星', r: ['r_xing', 'r_feng', 'r_yuan', 'r_ming'], t: ['bow'], s: { edPct: [190, 230], ias: [20, 20], dex: [20, 25], coldDmg: [60, 100], crit: [10, 10] } },
  { n: '神谕', r: ['r_shen', 'r_ling', 'r_yue', 'r_xing'], t: ['staff'], s: { allSkills: [2, 2], spellPct: [70, 90], fcr: [30, 30], life: [60, 80], resAll: [20, 25] } },
  { n: '天命之冠', r: ['r_shen', 'r_ming', 'r_yuan'], t: ['helm'], s: { lifePct: [10, 15], resAll: [20, 30], fcr: [20, 20], mf: [30, 40], minionDmg: [20, 30] } },
  // —— 扩充 ——
  { n: '守望', r: ['r_xue', 'r_hui'], t: ['helm', 'shield'], s: { defPct: [30, 50], life: [20, 30], lifeRegen: [3, 5], resAll: [8, 12] } },
  { n: '风行者', r: ['r_feng', 'r_shuang'], t: ['armor'], s: { defPct: [50, 70], frw: [20, 20], dex: [8, 8], resCold: [20, 30] } },
  { n: '雷语', r: ['r_lei', 'r_yue'], t: ['caster'], s: { lightMast: [10, 15], spellPct: [20, 30], fcr: [20, 20], mana: [20, 30] } },
  { n: '圣誓之盾', r: ['r_xing', 'r_shi', 'r_hui'], t: ['shield'], s: { magicMast: [10, 15], defPct: [100, 130], block: [10, 10], resAll: [20, 25] } },
  { n: '影吻', r: ['r_gu', 'r_feng'], t: ['dagger'], s: { edPct: [120, 150], crit: [20, 20], ias: [20, 20], dex: [10, 10] } },
  { n: '瘟疫之触', r: ['r_du', 'r_ling'], t: ['caster'], s: { poisonMast: [15, 20], spellPct: [30, 40], fcr: [20, 20], resPoison: [30, 30] } },
  { n: '万兽之心', r: ['r_yuan', 'r_ling', 'r_xue'], t: ['helm', 'staff'], s: { minionCount: [1, 1], minionDmg: [30, 40], minionHp: [30, 40], life: [30, 40] } },
  { n: '熔心', r: ['r_yuan', 'r_yan', 'r_shi'], t: ['blunt', 'great'], s: { edPct: [150, 180], fireDmg: [60, 100], str: [15, 15], ls: [5, 6] } },
  { n: '不动之山', r: ['r_hun', 'r_shi', 'r_xue'], t: ['shield'], s: { defPct: [150, 200], block: [20, 20], lifePct: [10, 15], thorns: [40, 60], resAll: [20, 25] } },
  { n: '星语', r: ['r_hun', 'r_ling'], t: ['caster'], s: { allSkills: [1, 1], spellPct: [40, 50], fcr: [30, 30], mana: [50, 60] } },
  { n: '冥火', r: ['r_ming', 'r_yan', 'r_yuan', 'r_ling'], t: ['staff'], s: { allSkills: [1, 1], fireMast: [20, 25], spellPct: [60, 80], fcr: [30, 30], resFire: [30, 30] } },
  { n: '风暴审判', r: ['r_ming', 'r_lei', 'r_feng'], t: ['melee'], s: { edPct: [170, 200], ias: [30, 30], lightDmg: [80, 150], crit: [10, 10], resLight: [25, 25] } },
  { n: '神铸', r: ['r_shen', 'r_hun', 'r_shi'], t: ['armor'], s: { allSkills: [1, 1], defPct: [150, 180], lifePct: [15, 20], resAll: [25, 30], fcr: [10, 10] } },
  { n: '永夜', r: ['r_shen', 'r_ming', 'r_hun', 'r_yuan'], t: ['great', 'bow'], s: { edPct: [240, 280], ias: [30, 30], ls: [8, 10], crit: [20, 20], allSkills: [1, 1] } },
];
for (const W of RUNEWORDS) W.lvl = Math.max(...W.r.map(k => RUNES[k].lvl));
RUNEWORDS.sort((a, b) => a.lvl - b.lvl);

// ---------- 佣兵 ----------
// aura.s：[基础, 每级成长]，以佣兵等级（= 玩家等级）计算，佣兵存活时加到玩家身上
const MERCS = {
  archer: { n: '荒原弓手', act: 0, ranged: 300, hpM: 0.85, dmgM: 1.0, atk: 1.0, fams: ['bow'], aura: { n: '锐眼光环', s: { ar: [40, 6], crit: [3, 0.07] } }, desc: '远程射手，安全输出，提升你的命中与致命一击。' },
  guard: { n: '沙漠卫兵', act: 1, hpM: 1.35, dmgM: 1.05, atk: 1.2, fams: ['great', 'sword', 'axe', 'mace'], aura: { n: '力量光环', s: { dmgPct: [15, 0.5] } }, desc: '持长兵的近战卫兵，耐打，提升你的物理伤害。' },
  mage: { n: '沼泽术士', act: 2, ranged: 280, hpM: 0.75, dmgM: 1.2, atk: 1.5, fams: ['staff', 'wand'], aura: { n: '冥想光环', s: { spellPct: [10, 0.35], fcr: [5, 0.1] } }, desc: '随机掌握火/冰/电一系的法术，提升你的法术伤害与施法速度。' },
  blade: { n: '炼狱剑士', act: 3, hpM: 1.15, dmgM: 1.25, atk: 0.95, fams: ['sword', 'axe', 'mace', 'dagger'], aura: { n: '抗性光环', s: { resAll: [10, 0.25] } }, desc: '迅捷的双刃剑士，高输出，提升你的全部抗性。' },
  barb: { n: '冰原勇士', act: 4, hpM: 1.65, dmgM: 1.15, atk: 1.2, splash: 55, fams: ['great', 'axe', 'mace'], aura: { n: '战吼', s: { lifePct: [8, 0.12], defPct: [20, 1] } }, desc: '血厚的重装勇士，攻击带溅射，提升你的生命与防御。' },
};
const MERC_NAMES = ['加雷斯', '莉娜', '托马', '阿兰', '茜拉', '杜克', '艾琳', '罗德', '米娅', '卡恩', '蕾雅', '伯恩', '芙蕾', '雷克', '诺娅', '索恩'];
const MERC_SLOTS = ['weapon', 'helm', 'armor'];
NPC_NAMES.merc = ['佣兵队长 加尔文', '佣兵头领 阿萨德', '佣兵首领 卡雅', '佣兵统领 维克多', '佣兵首领 斯文'];

const MERC_SKILLS = {
  archer: [
    { id: 'multi', n: '多重射击', lvl: 1, cd: 5, dmg: 0.75, desc: '扇形射出 5 支箭，每支造成 75% 伤害' },
    { id: 'freeze', n: '冰封箭', lvl: 24, cd: 4.5, dmg: 1.8, desc: '射出一支穿透冰箭，造成 180% 冰冷伤害并冻结敌人 1.5 秒' },
  ],
  guard: [
    { id: 'thrust', n: '穿刺突进', lvl: 1, cd: 5, dmg: 2.2, desc: '向前突刺，对一条直线上的敌人造成 220% 伤害' },
    { id: 'taunt', n: '坚守战吼', lvl: 24, cd: 13, dur: 5, desc: '嘲讽周围敌人 5 秒，期间自身受到的伤害降低 35%' },
  ],
  mage: [
    { id: 'nova', n: '元素新星', lvl: 1, cd: 6, dmg: 1.4, desc: '以自身为中心爆发元素新星，对周围敌人造成 140% 伤害' },
    { id: 'meteor', n: '元素风暴', lvl: 24, cd: 9, dmg: 2.6, desc: '在目标处召唤元素风暴，对范围内敌人造成 260% 伤害' },
  ],
  blade: [
    { id: 'whirl', n: '剑刃风暴', lvl: 1, cd: 7, dmg: 0.7, desc: '旋转 1.5 秒，每 0.25 秒对周围敌人造成 70% 伤害' },
    { id: 'frenzy', n: '嗜血狂怒', lvl: 24, cd: 14, dur: 6, desc: '6 秒内攻击速度 +60%、生命偷取 +10%' },
  ],
  barb: [
    { id: 'slam', n: '震地猛击', lvl: 1, cd: 6, dmg: 1.8, desc: '重击地面，对周围敌人造成 180% 伤害并击晕 1 秒' },
    { id: 'warcry', n: '复苏战嚎', lvl: 24, cd: 16, desc: '为自己恢复 30% 生命，为你恢复 15% 生命' },
  ],
};
