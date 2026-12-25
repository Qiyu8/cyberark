// Hand-picked connections use stable exhibit IDs. Aliases share connections but are not
// shown together as separate works. Numbers below refer to Nobel article file prefixes.
const subjects = {
  mona: '6a2605a1a7369135 18b0f4cfc22b5e40 136cf15b038870a5',
  leonardo: 'be01d83b8bfd6804 3f0e3c23ab5ce7bf 4daadd2f10068111 0aa14583e89511fd',
  anatomy: 'ef7cb3af78d4d952',
  supper: 'f3fbe4d5c2f780a2',
  florence: '78dc91a8a3f5fa9d',
  bridge: '7adfa6b78a69a043',
  louvre: '00c88690c068b52e 1710f52f0c476369 67e5a8eab7c1a7a0 4ab41c768208a83a 6eff21e7e456240c',
  eiffel: 'acc729cfd80cf4b1',
  parthenon: '7589a773c0643994',
  athena: '9cf7153565f8598d',
  socrates: '0dd2a71eb0944940',
  khufu: '48095defdb979a57',
  sphinx: '6ff458e25d3154ad',
  rosetta: '2ef56956206687c1',
  palace: '19ca3173f5c4d578',
  wall: 'dc835c2dcb6ed9c1',
  heaven: '91c8d6f6da6b8339',
  colosseum: '3959d98d069fb468',
  caesar: '664be8ac6478a920',
  pantheon: 'f4574e5d43850733',
  charlie: '34e08cae34bdc8e4 50f4a16ba6b146f5 c302ea5080ee13d7',
  munger: 'fd8fc45be808d8ce a563f081e29c1418',
  buffett: '391307b4ee737ac8 8936c7744ad7a68d 70699e7508ade33a',
  thinking: '9103698239f69036 e2b46bb30c044c3d',
  rayleigh: 'e40f2f097c50b2e5',
  ramsay: '4285e541faf2c373',
  relativity: '5337398bfb50160a',
  25: '94f88ab12365dbb8 168f6aba7ff32ac5 9dabdbce0121f91d dfb593769bec06c5',
  22: 'c236b19f3c97bf77 818ca1ffa39ccb56 5feff6fc4f86a54a 303b7d1f4a98f62d',
}

const links = [
  ['mona', 'leonardo', '画家与作品', '达·芬奇怎样用柔和的明暗过渡，让微笑显得若隐若现？'],
  ['mona', 'louvre', '馆藏', '从宫殿到博物馆，卢浮宫里收藏着这幅肖像。'],
  ['mona', 'supper', '同一画家', '从一个人的微笑到一桌人的惊愕，比较达·芬奇笔下的表情。'],
  ['leonardo', 'supper', '画家与作品', '观察餐厅的透视线如何把视线引向画面中央。'],
  ['leonardo', 'anatomy', '跨越学科', '画家也研究人体，看看他的解剖观察。'],
  ['leonardo', 'florence', '成长之地', '年轻的达·芬奇曾在佛罗伦萨的画坊学艺。'],
  ['anatomy', 'mona', '观察面部', '画家的解剖研究和肖像画都要细看肌肉怎样牵动表情。'],
  ['florence', 'bridge', '城市地标', '沿阿尔诺河走，看横跨两岸的老桥。'],
  ['louvre', 'eiffel', '巴黎地标', '沿塞纳河比较宫殿的石墙与铁塔的网格。'],
  ['louvre', 'palace', '宫殿变迁', '两座曾经的皇宫，如何成为向公众开放的博物馆？'],
  ['parthenon', 'athena', '供奉与建筑', '这尊雅典娜像曾安放在神庙内。'],
  ['parthenon', 'socrates', '同一时代', '帕特农神庙兴建时，苏格拉底也生活在雅典。'],
  ['parthenon', 'pantheon', '建筑对照', '从希腊柱廊走到罗马穹顶，比较神庙如何塑造空间。'],
  ['khufu', 'sphinx', '同处吉萨', '从金字塔转向狮身人面像，比较石块堆砌与岩体雕刻。'],
  ['rosetta', 'khufu', '读懂古埃及', '石碑上的对照文字帮助后人释读古埃及象形文字。'],
  ['palace', 'heaven', '北京礼制', '皇帝在宫城处理政务，又到天坛举行祭天仪式。'],
  ['wall', 'palace', '明代营建', '同看明代的建筑工程，一处守卫边地，一处构成宫城。'],
  ['colosseum', 'pantheon', '罗马工程', '一个靠连续拱券承重，一个用穹顶跨越大厅。'],
  ['caesar', 'colosseum', '时间对照', '凯撒生活在共和国末期，斗兽场在他去世百余年后才落成。'],
  ['charlie', 'munger', '思想来源', '从演讲中的思维模型，追问芒格如何做判断。'],
  ['charlie', 'thinking', '对照阅读', '哪些直觉会误导我们？比较芒格和卡尼曼的观察。'],
  ['munger', 'buffett', '长期搭档', '两人在伯克希尔·哈撒韦长期共事。'],
  ['charlie', 'buffett', '实践背景', '从芒格的合伙人视角了解他们如何看待企业。'],
  [7, 'ramsay', '共同发现', '瑞利和拉姆齐分别用不同的方法，从空气里找到了氩。'],
  [7, 'rayleigh', '同一人物', '瑞利男爵还研究了天空为什么呈蓝色。'],
  [7, 36, '光的散射', '瑞利和拉曼研究的散射，光的频率会发生怎样的变化？'],
  [7, 14, '气体性质', '测量气体密度时，温度和压强为什么如此重要？'],
  [1, 18, '从发现到验证', '伦琴发现的 X 射线，后来在晶体上留下衍射斑点。'],
  [1, 4, '研究起点', 'X 射线的发现启发贝克勒尔研究铀盐。'],
  [2, 3, '理论与实验', '塞曼观察到磁场改变谱线，洛伦兹解释了背后的原因。'],
  [3, 23, '光谱对照', '磁场和电场都能让谱线分裂，怎样分辨这两种效应？'],
  [4, 6, '研究接力', '从铀盐使底片感光，到居里夫妇追踪矿石的放射性。'],
  [5, 6, '共同研究', '居里夫妇用微弱电流追踪放射性物质。'],
  [8, 9, '阴极射线', '从让射线穿出玻璃管，到测量射线中粒子的荷质比。'],
  [9, 44, '父子实验', '父亲研究电子的粒子性质，儿子拍下电子的衍射环。'],
  [10, 11, '光的干涉', '同一个干涉现象，怎样既测量长度又记录颜色？'],
  [12, 13, '无线电报', '一边解决远距离传信，一边让发射电路更好地调谐。'],
  [15, 22, '热辐射', '从辐射峰随温度移动，到解释整条能量分布曲线。'],
  [16, 12, '海上通信', '航标灯与无线电报各自怎样帮助船员在海上航行？'],
  [17, 50, '极端条件', '降温或加压，物质都可能进入新的状态。'],
  [18, 20, '晶体衍射', '从观察斑点，到用衍射角计算晶面间距。'],
  [19, 20, '父子合作', '父亲设计光谱仪，儿子从几何关系推算原子层间距。'],
  [21, 28, '特征射线', '从识别元素的特征谱线，到分辨谱线里的微小间隔。'],
  [22, 25, '能量量子', '普朗克研究热辐射时提出的能量单位，怎样帮助解释光电效应？'],
  [24, 10, '精密测量', '怎样让尺子不受热胀冷缩影响，或干脆用光来量长度？'],
  [25, 27, '实验检验', '密立根用不同频率的光检验了爱因斯坦的光电效应方程。'],
  [25, 32, '光的粒子性', '光子打出电子和光子被电子散射，能量各去了哪里？'],
  [25, 'relativity', '手稿', '从光电效应转向爱因斯坦的另一条研究线索。'],
  [26, 29, '能级证据', '汞原子每次吸收的能量，为能级模型提供了实验线索。'],
  [29, 30, '同一实验', '从电流下跌和紫外光谱两条线索，追踪电子损失的能量。'],
  [31, 25, '布朗运动', '爱因斯坦给出理论解释，佩兰通过微粒的统计测量加以检验。'],
  [33, 42, '观测工具', '安德森从威尔逊云室的轨迹辨认出正电子。'],
  [34, 9, '电子来源', '热金属发射的粒子，与阴极射线里的粒子是什么关系？'],
  [35, 43, '物质波', '镍晶体上的电子衍射峰检验了德布罗意的预言。'],
  [35, 44, '物质波', '电子穿过薄膜留下的圆环，怎样验证波长与动量的关系？'],
  [37, 38, '两种表述', '从矩阵和波动方程两条路进入量子力学。'],
  [38, 26, '氢原子', '两种模型如何从不同起点算出氢的谱线？'],
  [39, 42, '预言与发现', '狄拉克预言的正电子，后来在云室里留下轨迹。'],
  [40, 45, '中子', '查德威克发现中子后，费米用它研究原子核。'],
  [41, 42, '宇宙射线', '赫斯乘气球寻找辐射来源，安德森在宇宙射线中识别出正电子。'],
  [46, 45, '核物理工具', '中子与带电粒子都能用来研究原子核，哪一种能被电场加速？'],
  [47, 48, '磁矩测量', '从测量分子束的偏移，到寻找磁共振的频率。'],
  [49, 26, '电子排布', '玻尔描绘原子的能级，泡利解释电子为什么必须分层占据。'],
]

const indexes = new WeakMap()
const fields = new Set([
  '艺术家',
  '导演',
  '作者',
  '作曲家',
  '诗人',
  '建筑师',
  '发明者',
  '研究领域',
  '艺术流派',
  '艺术风格',
  '流派',
  '所在城市',
])
const titles = {
  艺术家: '同一艺术家',
  导演: '同一导演',
  作者: '同一作者',
  作曲家: '同一作曲家',
  诗人: '同一诗人',
  建筑师: '同一建筑师',
  发明者: '同一发明者',
  所在城市: '同城探索',
}
const path = (item) => [item.cat, item.sub, item.file].join('/')
function index(catalog) {
  if (indexes.has(catalog)) return indexes.get(catalog)
  const lookup = new Map(),
    subject = new Map(),
    facts = new Map(),
    paths = new Map(),
    graph = new Map()
  function assign(id, item) {
    if (!item) return
    if (!lookup.has(id)) lookup.set(id, item)
    subject.set(item, id)
  }
  for (const [id, keys] of Object.entries(subjects))
    for (const key of keys.split(' ')) assign(id, catalog.byKey.get('item-' + key))
  for (const item of catalog.all) {
    paths.set(path(item), item)
    if (item.sub === 'nobel-physicsTop50') assign(String(parseInt(item.file, 10)), item)
    for (const [field, value] of item.fields) {
      if (
        !fields.has(field) ||
        value.length < 2 ||
        /不明|多个|各国|群星|各类|各种|各地|多方|多人|佚名|不详|多位|多种|多名|不确定|未知|不适用|^其他|^综合|^全球|^世界|^全国|^民间|^传统|^匿名|^[^\p{L}]+$/u.test(
          value,
        )
      )
        continue
      const key = field + '|' + value
      if (!facts.has(key)) facts.set(key, [])
      facts.get(key).push(item)
    }
  }
  for (const [a, b, label, reason] of links) {
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      if (!graph.has(String(from))) graph.set(String(from), [])
      graph.get(String(from)).push({ target: lookup.get(String(to)), label, reason })
    }
  }
  const result = { paths, subject, graph, facts }
  indexes.set(catalog, result)
  return result
}

export function relatedEntries(entry, catalog) {
  if (!catalog) return []
  const { paths, subject, graph, facts } = index(catalog)
  const item = paths.get(path(entry))
  if (!item || item.name !== entry.name) return []
  const identity = (x) => subject.get(x) ?? x.name.replace(/《|》|\s/g, '')
  const seen = new Set([identity(item)])
  const result = []
  function add({ target, label, reason }) {
    if (!target || seen.has(identity(target)) || target.name === item.name || result.length >= 4) return
    seen.add(identity(target))
    result.push({ target, label, reason })
  }
  for (const edge of graph.get(subject.get(item)) || []) add(edge)
  // Match exact field/value pairs only. Avoid broad, generic category matches.
  const choices = []
  for (const [field, value] of item.fields) {
    const peers = facts.get(field + '|' + value)
    if (!peers || peers.length > 35) continue
    const label = titles[field] || '相同' + field
    // Walk the ring rather than always linking back to the first four records.
    const i = peers.indexOf(item)
    const next = [...peers.slice(i + 1), ...peers.slice(0, i)]
    choices.push(next.map((target) => ({ target, label, reason: field + ' · ' + value })))
  }
  for (let i = 0; i < 35 && result.length < 4; i++) for (const group of choices) if (group[i]) add(group[i])
  return result
}

export function relatedSection(entry, catalog, onVisit) {
  const related = relatedEntries(entry, catalog)
  if (!related.length) return null
  function make(tag, text) {
    const node = document.createElement(tag)
    if (text) node.textContent = text
    return node
  }
  const section = make('section')
  section.className = 'relations'
  section.setAttribute('aria-label', '文明关系网')
  section.append(make('strong', '文明关系网'), make('span', '沿线索继续探索'))
  const list = make('div')
  for (const { target, label, reason } of related) {
    const button = make('button')
    button.type = 'button'
    button.append(make('small', label), make('b', target.name), make('span', reason))
    button.onclick = () => onVisit(target)
    list.append(button)
  }
  section.append(list)
  return section
}
