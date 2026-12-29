const habitats = [
  [
    'athens',
    '智慧',
    '洞察',
    [
      ['owl', '星眸小鸮', '天穹智鸮', 0x6594cf, '爱在石阶间听人辩论，转动耳羽就能听出回声中的暗号。'],
      ['deer', '橄榄幼鹿', '月桂贤鹿', 0x6fb998, '鹿角长出新叶时，林中被遗忘的小径会重新显现。'],
      ['bee', '金卷蜂', '琥珀典藏蜂', 0xf6af35, '把散落的文字藏在六角蜂房里，喜欢追逐藏书人的灯光。'],
    ],
  ],
  [
    'giza',
    '时间',
    '掘沙',
    [
      ['beetle', '日轮甲', '曙光圣甲', 0x26aea8, '用背甲反射日光，在砂岩上标出地下空腔。'],
      ['fox', '沙漏耳狐', '流沙守望者', 0xe0934d, '把耳朵贴近沙丘，辨认风沙下的石门。'],
      ['snake', '星纹蛇', '永夜星蟒', 0x8255b7, '鳞片依照星图排列，蜕下的皮上留着古老的历法。'],
    ],
  ],
  [
    'beijing',
    '创造',
    '解印',
    [
      ['fox', '墨尾狐', '丹青灵狐', 0x477b8a, '尾尖能把残缺的印文补全，雨后总在石板上留下墨迹。'],
      ['cat', '铜铃猫', '机关巧匠', 0xd38645, '熟悉齿轮的节拍，听一遍锁芯转动就能记住开锁顺序。'],
      ['bird', '折纸雀', '流光朱翎', 0xdd5143, '翅膀藏着无数纸折，展开时会映出古城的屋脊。'],
    ],
  ],
  [
    'rome',
    '勇气',
    '碎岩',
    [
      ['lion', '赤鬃幼狮', '赤焰雄狮', 0xdb6840, '练习吼叫时常震落墙上的灰尘，最喜欢竞技场的回声。'],
      ['wolf', '黑曜狼', '玄铁战狼', 0x657794, '沿城墙巡夜，能嗅出岩石中最脆弱的裂缝。'],
      ['griffin', '云冠狮鹫', '凯旋翼卫', 0xddac4f, '曾为信使护航，金色翼尖能击碎挡路的落石。'],
    ],
  ],
  [
    'paris',
    '艺术',
    '入画',
    [
      ['deer', '彩墨鹿', '虹光幻鹿', 0xc977a4, '踩过的水洼会泛起油彩，鹿角能挑开画布的边界。'],
      ['cat', '琴弦猫', '夜曲灵猫', 0x8570cf, '拨动胡须就能演奏小夜曲，把熟睡的画中人唤醒。'],
      ['butterfly', '琉璃蝶', '星河绘蝶', 0x40bcb1, '从画中花朵采集颜色，翅膀两面各有一段风景。'],
    ],
  ],
  [
    'dive',
    '海洋',
    '潜流',
    [
      ['whale', '潮音鲸', '深海歌者', 0x4279c0, '在近岸追逐浪花，歌声能穿过幽暗的海沟。'],
      ['turtle', '礁纹龟', '碧海古龟', 0x43ad8b, '背上的珊瑚礁记录了每一段旅程。'],
      ['fish', '灯影鱼', '深渊明灯', 0x8353b7, '借发光的鳞片传递消息，在沉船间为迷途者带路。'],
    ],
  ],
  [
    'skies',
    '星空',
    '御风',
    [
      ['dragon', '岚角龙', '星轨翼龙', 0x439ea7, '顺着上升气流追逐云层，把高空的凉意带回群岛。'],
      ['bird', '彗尾隼', '逐日天隼', 0xf09744, '尾羽在急转时留下弧光，像划过天空的小彗星。'],
      ['ray', '云帆鳐', '极光星鳐', 0x856ad6, '借风滑过群岛上空，夜晚会收拢星光织成帆。'],
    ],
  ],
]
export const spirits = habitats.flatMap(([world, element, ability, rows]) =>
  rows.map(([kind, name, form, color, description], i) => ({
    id: world + '-' + (i + 1),
    world,
    name,
    element,
    ability,
    color,
    rarity: i + 1,
    form,
    kind,
    description,
  })),
)
const byId = new Map(spirits.map((d) => [d.id, d]))
export const spiritById = (id) => byId.get(id)
const mainIslands = new Set(habitats.slice(0, 5).map((row) => row[0]))
const clampXP = (x) => (Number.isFinite(x) ? Math.min(570, Math.max(0, Math.floor(x))) : 0)
export function readSpiritState(raw) {
  const state = raw && typeof raw === 'object' && !Array.isArray(raw) ? { ...raw } : {}
  state.owned = {}
  for (const { id } of spirits) {
    const v = raw?.owned?.[id]
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const xp = clampXP(v.xp)
      state.owned[id] = { ...v, xp, evolved: xp >= 60 && v.evolved === true }
    }
  }
  state.active =
    byId.has(raw?.active) && state.owned[raw.active] ? raw.active : (Object.keys(state.owned)[0] ?? null)
  for (const key of ['badges', 'secrets'])
    state[key] = [...new Set(Array.isArray(raw?.[key]) ? raw[key].filter((id) => mainIslands.has(id)) : [])]
  return state
}
export function spiritProgress(state, save) {
  const owned = (id) => byId.has(id) && state.owned[id]
  const level = (id) => (owned(id) ? 1 + Math.floor(owned(id).xp / 30) : 0)
  return {
    level,
    name(id) {
      const def = byId.get(id)
      return (owned(id)?.evolved ? def.form : def?.name) ?? ''
    },
    catch(id) {
      if (!byId.has(id) || owned(id)) return false
      state.owned[id] = { xp: 0, evolved: false }
      state.active ??= id
      save()
      return true
    },
    follow(id) {
      if (id !== null && !owned(id)) return false
      state.active = id
      save()
      return true
    },
    xp(id, amount) {
      const v = owned(id)
      if (!v || !Number.isFinite(amount) || amount <= 0) return 0
      const prior = v.xp
      v.xp = clampXP(v.xp + amount)
      if (v.xp !== prior) save()
      return v.xp - prior
    },
    evolve(id) {
      if (level(id) < 3 || owned(id).evolved) return false
      state.owned[id].evolved = true
      save()
      return true
    },
  }
}
