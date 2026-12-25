import * as T from '../vendor/three.module.min.js'

// The first character hosts the local list; the other two are regulars with
// their own routes. Identities survive leaving and reloading the neighbourhood.
const districts = {
  temple: {
    names: ['蒂娅', '伊安', '菲洛', '艾拉', '尼可', '赫伦', '赛琳', '墨托', '安忒', '欧里', '阿黛', '赫斯'],
    colors: [0x236d94, 0x0e7c74, 0x994737],
    errands: ['我得赶在柱廊的读书会开场前，把这封信送到。', '我在给橄榄树下的长桌换花。坐下聊两句吧。'],
    roles: ['送信人', '花铺主人'],
  },
  pyramid: {
    names: ['萨米', '诺拉', '阿蒙', '塔米', '莉娜', '拉米', '梅芮', '奈芙', '哈尼', '赛义德', '法拉', '安卡'],
    colors: [0x127475, 0xa64822, 0x213d78],
    errands: [
      '河边的船要靠岸了，我正把新地图送去码头。',
      '这些花刚从绿洲运来，趁太阳还没晒蔫，我得把它们送出去。',
    ],
    roles: ['地图信使', '绿洲花商'],
  },
  palace: {
    names: ['青禾', '砚秋', '阿霁', '晚棠', '向明', '云岫', '陆遥', '知墨', '晓松', '长安', '竹心', '石泉'],
    colors: [0xa23629, 0x205879, 0x207468],
    errands: [
      '这叠新印的图册还带着墨香。街口等着收样书呢。你要不要先翻翻？',
      '我在给檐下挑一束花，朱红配嫩黄，你觉得怎么样？',
    ],
    roles: ['书坊伙计', '花农'],
  },
  arena: {
    names: ['里奥', '米拉', '路加', '奥维', '琪娅', '塞维', '菲奥', '维托', '莉维', '马可', '缇娜', '洛伦'],
    colors: [0x983c3f, 0x345976, 0x705093],
    errands: [
      '广场的钟一响，我就得把今天的小报送完。头版你想看什么？',
      '今天集市上的花冠卖得可快了！我特意留了一束。',
    ],
    roles: ['广场报童', '花冠匠'],
  },
  tower: {
    names: [
      '路易',
      '阿黛尔',
      '克洛伊',
      '埃米尔',
      '莫妮',
      '雷米',
      '伊芙',
      '西蒙',
      '露西',
      '雨果',
      '罗莎',
      '让',
    ],
    colors: [0x294874, 0xac334b, 0x287c78],
    errands: [
      '河岸的书摊刚开张。我包里还有几张手绘明信片，要看看吗？',
      '咖啡馆订了一篮雏菊。等我送完，就去街头听一支曲子。',
    ],
    roles: ['明信片画师', '花艺师'],
  },
}

const trades = [
  [
    /哲学|思想/,
    '抄书人',
    '今天读书会上有个难题。同一个问题，换个人来问，答案也会变吗？',
    '试着挑出一句你不同意的话，再想想怎么反驳它。',
  ],
  [
    /音乐|钢琴|曲|歌手|摇滚|乐团|乐器|流行|嘻哈/,
    '乐谱商',
    '橱窗里只剩一个位置了。我正在挑今晚的主打曲目。',
    '如果要为这条街选一段配乐，你会怎么选？',
  ],
  [
    /名画|绘画|艺术|摄影|设计|雕塑|色彩|书画|画家/,
    '画室学徒',
    '趁光线还好，我在挑一幅适合临摹的作品。',
    '先别急着读解说。你的视线最先停在哪里？',
  ],
  [
    /建筑|宫殿|城堡|城墙|钟楼|桥梁|遗址|文化遗产/,
    '测绘师',
    '我在补一张老地图。越画越觉得，选址比砌墙难。',
    '看看它周围的环境。为什么偏偏建在那儿？',
  ],
  [
    /电影|影视|剧|动漫|演员|综艺/,
    '剧场场务',
    '今晚还有一场放映，我正给门外的海报换位置。',
    '如果只用一个镜头吸引人，你会留下哪一幕？',
  ],
  [
    /游戏|玩具/,
    '玩具匠',
    '今天店里的小客人问我，什么样的游戏能让人忘了时间。',
    '你会保留哪条规则，又想改掉哪一条？',
  ],
  [
    /体育|球|运动员|棋|赛车|赛道|武术/,
    '赛场记录员',
    '我给比赛写短评，可只记比分总觉得少了点什么。',
    '如果把胜负遮起来，还有什么值得你记住？',
  ],
  [
    /教育|学院|小学|大学|高中/,
    '学堂教员',
    '下午要带学生出门参观，我还缺一个好问题。',
    '如果能在这里待一天，你最想学什么？',
  ],
  [
    /科学|数学|物理|医学|化学|发明|实验室|天文|航天|技术|科技|太空|模型|AI/,
    '工坊技师',
    '我把手边的工具收好了，正准备给学徒讲个新故事。',
    '先想想当时的人遇到了什么难题，再去找答案。',
  ],
  [
    /文学|童书|小说|诗歌|散文|文人|书籍|科幻/,
    '装帧师',
    '我给书铺做新封面，常常读着读着就忘了手里的活儿。',
    '如果只选一幅画来做封面，你会画什么？',
  ],
  [
    /经济|企业|投资|银行|金融|商业|富豪/,
    '商行账房',
    '商队在广场上歇脚时，总爱聊谁最会做买卖。',
    '先看看当时的机会，再想想要承担什么风险。',
  ],
  [
    /动物|濒危|生命|生物|自然|植物|公园|雨林|海洋|珊瑚|蛇类/,
    '博物学徒',
    '我在整理野外手记。最难画清楚的，往往是生物和环境的关系。',
    '想象一下这里的水和气候变了，会有什么影响？',
  ],
  [
    /战|历史|时代|王朝|文明|古代|军事|政治|外交|宗教|佛教|社会/,
    '档案员',
    '新到的档案还没上架。我想先按事件发生的年代排一排。',
    '换个立场来看，故事会不会完全不同？',
  ],
]
const regionalTrades = {
  temple: ['藏书员', '我在整理今天归还的书，有一本值得多翻几页。', '试着把最有意思的地方讲给朋友听。'],
  pyramid: [
    '旅行向导',
    '我在给下一次远行挑目的地，地图上已经画满了圈。',
    '先看看它在地图的什么位置，再想象一路上的风景。',
  ],
  palace: ['作坊掌柜', '工坊的样品册今天添了几页，你来得正巧。', '想想它会给街坊的日常生活带来什么变化。'],
  arena: ['集市鉴赏家', '来赶集的人总爱问我什么最值得收藏。', '如果是你挑选，会先看什么细节？'],
  tower: ['橱窗设计师', '我在准备下一期街角展览，想听听新主意。', '要请路人驻足，你会写一句怎样的推荐词？'],
}
function hash(value) {
  let result = 19
  for (const letter of value) result = (Math.imul(result, 31) + letter.codePointAt(0)) >>> 0
  return result
}

function note(item) {
  const field = item.fields?.find(
    (v) =>
      Array.isArray(v) &&
      typeof v[1] === 'string' &&
      v[1].length > 0 &&
      v[1].length < 48 &&
      !/[<>|]|未知|暂无|^无$|^N\/A$/i.test(v[1]),
  )
  if (!field) return ''
  const [key, value] = field
  return '我特地在「' + key + '」一栏记下了“' + value + '”。'
}
function dialogue(item, model, index, seed) {
  const street = districts[model]
  const title = item.subName || item.topic || item.catName
  const trade = trades.find(([re]) => re.test(title))?.slice(1) || regionalTrades[model]
  const subject = '「' + item.name + '」'
  const detail = note(item)
  const intro = [
    '在「' + title + '」里，我想先带你看' + subject + '。',
    '翻到「' + title + '」时，我在' + subject + '那一页夹了一枚书签。',
    '提到「' + title + '」，我总想起' + subject + '。',
  ]
  const lines =
    index === 0
      ? [trade[1], intro[seed % 3] + detail, trade[2]]
      : [
          street.errands[index - 1],
          intro[(seed + index) % 3] + detail,
          index === 1
            ? '这份榜单排在第 ' + item.rank + ' 位的就是它。你会把它排在哪里？'
            : '回去路上如果有人问起，我该怎么介绍它呢？',
        ]
  return { role: index === 0 ? trade[0] : street.roles[index - 1], lines }
}

// Batches are shared by all residents in one town. The bones are lightweight
// Object3Ds, with rigid instance transforms for sleeves, hair and accessories.
const sphere = new T.SphereGeometry(1, 9, 7)
const box = new T.BoxGeometry()
const taper = new T.CylinderGeometry(0.76, 1, 1, 12)
const ring = new T.TorusGeometry(1, 0.105, 5, 16)
const fabric = new T.MeshStandardMaterial({ roughness: 0.82 })
const brass = 0xf2b453,
  ivory = 0xf8ecd0,
  boot = 0x452728,
  ink = 0x212136
function joint(parent, x = 0, y = 0, z = 0) {
  const bone = new T.Object3D()
  parent.add(bone)
  bone.position.set(x, y, z)
  return bone
}

function residentModel(parts, model, index, seed, role) {
  const root = new T.Object3D()
  root.scale.setScalar([1, 0.94, 0.98][index] + (seed % 5) * 0.013)
  const coat = districts[model].colors[index]
  const skin = [0xc97a53, 0xffbc8c, 0xf8a878, 0x975038][seed % 4]
  const hair = [0x4b2730, 0x723e26, 0x252033, 0x623035][(seed >>> 5) % 4]
  const belt = 0x733f29
  const body = joint(root, 0, 0.66)
  const head = joint(body, 0, 0.827)
  const eyes = joint(head)
  const limbs = []
  function part(bone, geo, color, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    if (!parts.has(geo)) parts.set(geo, [])
    const local = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)),
      new T.Vector3(w, h, d),
    )
    parts.get(geo).push({ bone, local, color })
  }
  const oval = (bone, color, ...args) => part(bone, sphere, color, ...args)
  const block = (bone, color, ...args) => part(bone, box, color, ...args)
  const cone = (bone, color, ...args) => part(bone, taper, color, ...args)
  const hoop = (bone, color, ...args) => part(bone, ring, color, ...args)
  cone(body, coat, 0, 0.013, 0, 0.304, 0.3, 0.242)
  cone(body, brass, 0, -0.12, 0, 0.309, 0.032, 0.25)
  oval(body, coat, 0, 0.277, 0, 0.283, 0.315, 0.218)
  cone(body, belt, 0, 0.123, 0, 0.29, 0.091, 0.225)
  block(body, brass, 0, 0.124, 0.207, 0.097, 0.06, 0.035)
  for (let k = 0; k < 3; k++) oval(body, brass, 0, 0.219 + k * 0.074, 0.214, 0.016, 0.018, 0.014)
  cone(body, ivory, 0, 0.502, 0, 0.226, 0.094, 0.192)
  oval(body, skin, 0, 0.556, 0, 0.126, 0.141, 0.139)
  oval(head, skin, 0, 0, 0, 0.295, 0.311, 0.278)
  const tucked = index !== 0 || model === 'tower' || model === 'pyramid'
  oval(head, hair, 0, 0.069, -0.069, 0.318, tucked ? 0.241 : 0.32, 0.29)
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.48
    oval(
      head,
      hair,
      (tucked ? 0.228 : 0.258) * Math.sin(a),
      (tucked ? 0.183 : 0.232) - (tucked ? 0.017 : 0.047) * Math.sin(i * 2),
      (tucked ? 0.182 : 0.195) * Math.cos(a),
      0.095,
      tucked ? 0.071 : 0.115,
      0.094,
      0,
      0,
      0.3 * i,
    )
  }
  oval(head, skin, 0, -0.064, 0.264, 0.028, 0.027, 0.036)
  oval(head, 0x923933, 0, -0.126, 0.257, 0.052, 0.013, 0.01)
  const spectacles = index === 0 && seed % 3 !== 1
  for (const s of [-1, 1]) {
    oval(head, skin, 0.28 * s, -0.032, 0, 0.053, 0.075, 0.059)
    oval(eyes, ink, 0.106 * s, -0.016, 0.263, 0.033, 0.054, 0.019)
    oval(eyes, ivory, 0.106 * s + 0.006, 0.002, 0.28, 0.012, 0.015, 0.009)
    oval(head, hair, 0.105 * s, 0.061, 0.262, 0.062, 0.014, 0.014, 0, 0, s * 0.08)
    oval(head, 0xea866b, 0.163 * s, -0.076, 0.22, 0.046, 0.022, 0.014, 0, s * 0.55)
    if (spectacles) hoop(head, brass, 0.11 * s, -0.014, 0.293, 0.089, 0.079, 0.088, 0, s * 0.18)
    oval(head, hair, 0.27 * s, 0.048, 0.068, 0.054, 0.136, 0.092, 0, 0, 0.14 * s)
    const leg = joint(body, 0.137 * s, -0.05)
    const knee = joint(leg, 0, -0.264)
    cone(leg, ink, 0, -0.142, 0, 0.101, 0.298, 0.103)
    cone(knee, boot, 0, -0.126, 0, 0.107, 0.248, 0.116)
    cone(knee, belt, 0, -0.044, 0, 0.122, 0.063, 0.123)
    oval(knee, boot, 0, -0.256, 0.047, 0.118, 0.089, 0.178)
    const arm = joint(body, 0.278 * s, 0.401)
    const hand = joint(arm, 0, -0.223)
    oval(arm, coat, 0.014 * s, -0.091, 0, 0.111, 0.184, 0.113)
    cone(arm, brass, 0, -0.182, 0, 0.107, 0.037, 0.112)
    oval(hand, ivory, 0, 0, 0, 0.087, 0.082, 0.091)
    cone(hand, ivory, 0, -0.091, 0, 0.092, 0.211, 0.097)
    cone(hand, belt, 0, -0.177, 0, 0.098, 0.048, 0.097)
    oval(hand, skin, 0, -0.239, 0, 0.087, 0.104, 0.093)
    limbs.push({ s, leg, knee, arm, hand })
  }
  if (spectacles) block(head, brass, 0, -0.014, 0.3, 0.053, 0.015, 0.019)
  if (index === 0) {
    if (model === 'pyramid') {
      for (let k = 0; k < 4; k++)
        oval(
          head,
          k === 1 ? brass : ivory,
          0,
          0.201 + k * 0.058,
          0,
          0.353 - k * 0.013,
          0.092,
          0.353 - k * 0.013,
          0,
          0,
          0.1 * (k % 2 ? 1 : -1),
        )
    } else if (model === 'palace') {
      oval(head, hair, 0, 0.38, -0.103, 0.152, 0.131, 0.147)
      block(head, brass, 0, 0.34, -0.091, 0.49, 0.024, 0.026, 0, 0, 0.22)
    } else if (model === 'temple' || model === 'arena') {
      hoop(head, brass, 0, 0.214, 0, 0.298, 0.29, 0.243, Math.PI * 0.5)
      for (let i = -3; i <= 3; i++)
        oval(head, 0x799439, i * 0.084, 0.219, 0.269 - i * i * 0.01, 0.034, 0.065, 0.02, 0, 0, -i * 0.27)
    } else {
      oval(head, coat, 0, 0.269, 0, 0.361, 0.137, 0.338, 0, 0, 0.22)
      oval(head, ink, -0.025, 0.405, 0, 0.033, 0.035, 0.034)
    }
    const held = limbs[0].hand
    if (/画|艺术/.test(role)) {
      oval(held, belt, 0.02, -0.26, 0.066, 0.18, 0.056, 0.221)
      for (let i = 0; i < 4; i++)
        oval(
          held,
          [0xf73836, 0xffcc24, 0x47bfa2, ivory][i],
          0.122 * Math.cos(i * 1.8),
          -0.291,
          0.068 + 0.143 * Math.sin(i * 1.8),
          0.045,
          0.033,
          0.045,
        )
    } else {
      block(held, 0x573028, 0.072, -0.324, 0.064, 0.269, 0.087, 0.37, 0, 0.02, -0.15)
      block(held, ivory, 0.072, -0.322, 0.074, 0.24, 0.073, 0.33, 0, 0.02, -0.15)
      block(held, brass, 0.072, -0.381, 0.064, 0.101, 0.008, 0.101, 0, 0.7, -0.15)
    }
  } else if (index === 1) {
    cone(head, coat, 0, 0.256, 0, 0.373, 0.184, 0.367)
    oval(head, coat, 0, 0.328, 0, 0.301, 0.061, 0.287)
    cone(head, brass, 0, 0.188, 0, 0.371, 0.024, 0.367)
    oval(head, ink, 0, 0.17, 0.241, 0.31, 0.035, 0.192)
    oval(head, brass, 0, 0.263, 0.327, 0.05, 0.05, 0.022)
    block(body, belt, 0, 0.298, 0.214, 0.052, 0.672, 0.029, 0, 0, 0.86)
    block(body, belt, 0.219, 0.035, 0.178, 0.28, 0.225, 0.16)
    block(body, 0xb76b36, 0.219, 0.095, 0.249, 0.28, 0.107, 0.05)
    block(body, brass, 0.219, 0.048, 0.274, 0.054, 0.066, 0.017)
    const held = limbs[0].hand
    for (let i = 0; i < 3; i++)
      block(held, i === 1 ? 0xd4b480 : ivory, 0, -0.273 - i * 0.022, 0.056, 0.252, 0.021, 0.195, 0, 0.24 * i)
    oval(held, 0xb3372d, 0, -0.329, 0.061, 0.03, 0.017, 0.031)
  } else {
    oval(head, hair, 0, 0.179, -0.329, 0.149, 0.161, 0.149)
    oval(head, 0xe6a83b, 0, 0.208, 0, 0.42, 0.043, 0.407)
    cone(head, 0xf7c45f, 0, 0.315, 0, 0.342, 0.202, 0.339)
    cone(head, coat, 0, 0.264, 0, 0.361, 0.049, 0.361)
    cone(body, coat, 0, -0.074, 0, 0.332, 0.415, 0.287)
    cone(body, ivory, 0, -0.262, 0, 0.34, 0.044, 0.295)
    const basket = joint(limbs[0].hand, 0, -0.223, 0.063)
    basket.rotation.x = 1.13
    cone(basket, 0xb56a32, 0, -0.095, 0, 0.205, 0.236, 0.2)
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4
      oval(basket, 0x467b38, 0.136 * Math.cos(a), 0.026, 0.116 * Math.sin(a), 0.088, 0.111, 0.078)
      oval(
        basket,
        [0xffc936, 0xffe8cd, 0xee3459][i % 3],
        0.135 * Math.cos(a),
        0.132 + 0.046 * Math.sin(2 * a),
        0.105 * Math.sin(a),
        0.064,
        0.067,
        0.065,
      )
    }
  }
  return { root, body, head, eyes, limbs }
}

function makeLocal(c, model, index, parts) {
  const identity = hash(model + '-' + c.items[0].key)
  const seed = hash(index + '/' + model + '/' + c.items[0].key)
  const names = districts[model].names
  const count = c.items.length
  // Each person recommends a different section of the same list where possible.
  const start = Math.floor((count * index) / 3)
  const limit = Math.floor((count * (index + 1)) / 3)
  const item = c.items[index === 0 ? 0 : start + (seed % Math.max(1, limit - start))]
  const duration = [6, 8, 14][index]
  const length = [4.8, 8, 22][index]
  const { role, lines } = dialogue(item, model, index, identity)
  const pose = residentModel(parts, model, index, seed, role)
  const person = {
    name: names[(identity + index * 5) % names.length],
    role,
    lines,
    item,
    position: pose.root.position,
    talking: false,
  }
  const phase = (seed % 21) * 0.3
  let clock = index === 0 ? 0 : phase + index * 8
  let yaw = index === 0 ? Math.PI : 0
  let speed = 0,
    greet = 0,
    greetingTime = 0
  return {
    person,
    step(time, dt, viewer, heightAt) {
      const { root, body, limbs, eyes, head } = pose
      const nearby =
        person.talking || !!(viewer && Math.hypot(viewer.x - root.position.x, viewer.z - root.position.z) < 3)
      if (!nearby) clock += dt
      greetingTime = nearby ? greetingTime + dt : 0
      const legDuration = duration + 4
      const returning = Math.floor(clock / legDuration) % 2 === 1
      const progress = T.MathUtils.clamp(((clock % legDuration) - 2) / duration, 0, 1)
      const u = returning ? 1 - progress : progress
      const pace = u * u * (3 - 2 * u)
      const direction = returning ? -1 : 1
      const lateral = 1.12 + 0.088 * Math.sin(7 * pace + phase)
      const x = c.x + (index === 2 ? -11 + 22 * pace : index === 0 ? lateral : -lateral)
      const z =
        c.z +
        (index === 2
          ? 0.75 + 0.12 * Math.cos(7 * pace)
          : index === 0
            ? -7.35 + length * pace
            : 3.4 + length * pace)
      const ground = heightAt ? heightAt(x, z) : 0
      root.position.set(x, ground + 0.03, z)
      const smooth = 1 - Math.exp(-dt * 7)
      speed += ((nearby ? 0 : 4 * progress * (1 - progress)) - speed) * smooth
      greet += ((nearby ? 1 : 0) - greet) * smooth
      const wave = greet * (1 - T.MathUtils.smoothstep(greetingTime, 1.28, 1.82))
      const idle = index === 0 ? Math.PI : index === 1 ? 0 : -Math.PI * 0.5
      let target = index === 2 ? direction * Math.PI * 0.5 : direction > 0 ? 0 : Math.PI
      if (nearby && viewer) target = Math.atan2(viewer.x - x, viewer.z - z)
      else if (progress === 0 || progress === 1) target = idle
      const angle = target - yaw
      yaw += Math.atan2(Math.sin(angle), Math.cos(angle)) * smooth
      const stride = pace * length * 5.1 * direction
      const breath = Math.sin(time * 2.7 + phase)
      root.rotation.y = yaw
      body.position.y = 0.665 + speed * 0.037 * Math.abs(Math.sin(stride)) + breath * 0.009
      body.rotation.y = 0.065 * speed * Math.sin(stride)
      head.rotation.y = 0.17 * Math.sin(time + phase) * (1 - greet)
      head.rotation.x = 0.03 * breath + greet * 0.068 * Math.sin(time * 3)
      const blink = (time + phase) % 4.17
      eyes.scale.y = blink < 0.135 ? Math.max(0.04, Math.abs(blink / 0.0675 - 1)) : 1
      for (const { s, leg, knee, arm, hand } of limbs) {
        const step = Math.sin(stride) * speed * s
        leg.rotation.x = -step * 0.55
        knee.rotation.x = Math.max(0, Math.cos(stride) * s) * speed * 0.53
        arm.rotation.x = s < 0 ? -0.18 : step * 0.59 - 0.07
        arm.rotation.z = s * (0.17 + 0.035 * breath + (s === 1 ? wave * 0.98 : 0))
        hand.rotation.x =
          s < 0 ? -1.04 - 0.14 * Math.sin(time * 1.6 + phase) * (1 - speed) : -0.11 - wave * 0.47
        hand.rotation.z = s < 0 ? 0.26 : wave * (1.43 + 0.34 * Math.sin(time * 6.4))
      }
      root.updateMatrixWorld(true)
    },
  }
}

export function createResidents(c, model) {
  const group = new T.Group()
  group.name = 'Town residents'
  const parts = new Map()
  const locals = c.items.length ? [0, 1, 2].map((index) => makeLocal(c, model, index, parts)) : []
  const batches = []
  for (const [geo, instances] of parts) {
    const mesh = new T.InstancedMesh(geo, fabric, instances.length)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.boundingSphere = new T.Sphere(new T.Vector3(c.x, 1, c.z), 14)
    mesh.castShadow = mesh.receiveShadow = true
    const tint = new T.Color()
    instances.forEach((part, i) => mesh.setColorAt(i, tint.setHex(part.color)))
    group.add(mesh)
    batches.push({ mesh, instances })
  }
  const transform = new T.Matrix4()
  let last
  function update(time, viewer, heightAt) {
    const dt = last === undefined ? 0 : Math.max(0, Math.min(time - last, 0.25))
    last = time
    for (const local of locals) local.step(time, dt, viewer, heightAt)
    for (const { mesh, instances } of batches) {
      for (let i = 0; i < instances.length; i++) {
        const { bone, local } = instances[i]
        mesh.setMatrixAt(i, transform.multiplyMatrices(bone.matrixWorld, local))
      }
      mesh.instanceMatrix.needsUpdate = true
    }
  }
  update(0)
  last = undefined
  return {
    group,
    people: locals.map((entry) => entry.person),
    update,
    dispose() {
      for (const { mesh } of batches) mesh.dispose()
      group.clear()
      group.removeFromParent()
    },
  }
}
