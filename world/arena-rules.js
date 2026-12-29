export const gyms = [
  {
    id: 'athens',
    city: '雅典卫城',
    name: '智慧',
    crest: '星',
    color: 0x24abbb,
    level: 1,
    hp: 91,
    cycle: ['击', '盾', '重', '击'],
    rule: '逻辑屏障会挡下普通攻击。看准重击时机，架盾积攒灵力。',
  },
  {
    id: 'giza',
    city: '吉萨高地',
    name: '遗迹',
    crest: '日',
    color: 0xe39a38,
    level: 2,
    hp: 132,
    cycle: ['蚀', '击', '重', '蚀'],
    rule: '流沙每回合额外扣 3 点体力，能穿透护盾。尽快击败守护者。',
  },
  {
    id: 'beijing',
    city: '京华古都',
    name: '创造',
    crest: '火',
    color: 0xd94f46,
    level: 3,
    hp: 170,
    cycle: ['盾', '击', '重', '盾', '蚀'],
    rule: '机关盾挡下普通攻击，还会反弹 10 点伤害。用绝技穿盾。',
  },
  {
    id: 'rome',
    city: '罗马古城',
    name: '荣耀',
    crest: '剑',
    color: 0x9e66bb,
    level: 4,
    hp: 218,
    cycle: ['击', '重', '击', '重'],
    rule: '守护者体力低于一半时伤害提高 12 点。留好灵力一举制胜。',
  },
  {
    id: 'paris',
    city: '艺术之都',
    name: '灵感',
    crest: '月',
    color: 0x5371cf,
    level: 5,
    hp: 266,
    cycle: ['吸', '重', '盾', '吸', '重'],
    rule: '虹光汲取会将伤害化为治疗，格挡后守护者无法恢复。',
  },
]
const signatures = {
  智慧: ['洞见之光', 0, '返还 1 灵力'],
  时间: ['时轮回响', 4, '减伤 8'],
  创造: ['天工焰', 10, '强化伤害'],
  勇气: ['狮心破阵', 5, '半血以下增伤'],
  艺术: ['色彩和弦', 0, '恢复 12'],
  海洋: ['潮汐涌动', 2, '恢复 8'],
  星空: ['群星坠落', 6, '减伤 4'],
}
export function duel(gym, def, level, evolved, training = false, slot = 'heal') {
  const max = 90 + level * 7 + (evolved ? 18 : 0)
  const total = training ? 66 + level * 4 : gym.hp
  return {
    gym,
    element: def.element,
    turn: 1,
    energy: 1,
    hero: max,
    max,
    foe: total,
    total,
    level,
    evolved,
    training,
    slot: slot === 'nova' && !evolved ? 'heal' : slot,
    heals: 2,
    result: null,
  }
}
export function intent(b) {
  const { gym: g, turn } = b
  const type = b.training ? ['击', '击', '重'][(turn - 1) % 3] : g.cycle[(turn - 1) % g.cycle.length]
  const bonus = b.training ? 0 : 4 * g.level + (g.id === 'rome' && b.foe * 2 < g.hp ? 12 : 0)
  const power = type === '盾' ? 0 : { 击: 10, 重: 27, 吸: 14, 蚀: 9 }[type] + bonus
  const reflect = type === '盾' && g.id === 'beijing' ? 10 : 0
  return {
    type,
    power,
    reflect,
    label:
      { 击: '疾击', 重: '蓄力重击', 吸: '虹光汲取', 盾: reflect ? '反射盾' : '逻辑屏障', 蚀: '砂刃' }[type] +
      (power ? ' · ' + power : ' · 挡普攻'),
  }
}
export function moves(b) {
  const atk = 12 + b.level * 2 + (b.evolved ? 5 : 0)
  const [name, extra, perk] = signatures[b.element] || signatures.智慧
  const dmg = atk + 16 + extra + (b.element === '勇气' && b.hero * 2 <= b.max ? 15 : 0)
  const fourth =
    b.slot === 'nova' && b.evolved
      ? { name: '觉醒星爆', power: atk * 2 + 36, cost: 4, hint: '穿盾 · ' + (atk * 2 + 36) + ' 伤害' }
      : b.slot === 'focus'
        ? { name: '凝神', power: 0, cost: -3, hint: '灵力 +3 · 承受攻击', disabled: b.energy >= 4 }
        : {
            name: '回春',
            power: 0,
            cost: 1,
            hint: '体力 +40 · 余 ' + b.heals + ' 次',
            disabled: !b.heals || b.hero >= b.max,
          }
  return [
    { name: '迅击', power: atk, cost: -1, hint: atk + ' 伤害 · 灵力 +1' },
    { name: '星盾', power: 0, cost: -2, hint: '挡下攻击才获 2 灵力' },
    { name, power: dmg, cost: 2, hint: dmg + ' 穿盾 · ' + perk },
    fourth,
  ].map((m) => ({ ...m, disabled: !!m.disabled || m.cost > b.energy || !!b.result }))
}
// Resolve exactly one player action against the displayed intent. A knockout cancels retaliation.
export function resolve(b, index) {
  const m = moves(b)[index]
  if (!m || m.disabled) return null
  const enemy = intent(b)
  const guard = index === 1
  const hit = index === 0 && enemy.type === '盾' ? 0 : m.power
  b.energy = Math.min(
    4,
    b.energy - (guard && !enemy.power ? 0 : m.cost) + (index === 2 && b.element === '智慧' ? 1 : 0),
  )
  let restore = 0,
    armor = 0
  if (index === 2) {
    restore = b.element === '艺术' ? 12 : b.element === '海洋' ? 8 : 0
    armor = b.element === '时间' ? 8 : b.element === '星空' ? 4 : 0
  } else if (index === 3 && b.slot === 'heal') {
    restore = 40
    b.heals--
  }
  restore = Math.min(restore, b.max - b.hero)
  b.hero += restore
  b.foe = Math.max(0, b.foe - hit)
  const physical = guard ? 0 : Math.max(0, enemy.power - armor)
  const taken = b.foe
    ? physical + (index === 0 ? enemy.reflect : 0) + (!b.training && b.gym.id === 'giza' ? 3 : 0)
    : 0
  b.hero = Math.max(0, b.hero - taken)
  const drain = b.foe && enemy.type === '吸' ? Math.min(physical, b.total - b.foe) : 0
  b.foe += drain
  if (!b.foe) b.result = 'win'
  else if (!b.hero || b.turn === 30) b.result = 'loss'
  else b.turn++
  return {
    hit,
    taken,
    restore,
    drain,
    guard,
    skill: m.name,
    enemy: enemy.type,
    blocked: enemy.type === '盾' && index === 0,
  }
}
export function settle(b, badges) {
  if (!b.result || b.paid) return null
  b.paid = true
  const win = b.result === 'win'
  const badge = win && !b.training && !badges.includes(b.gym.id)
  if (badge) badges.push(b.gym.id)
  return { badge, xp: !win ? 10 : b.training ? 30 : badge ? 60 : 24 }
}
