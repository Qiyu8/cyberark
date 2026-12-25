const source = 'https://github.com/momozi1996/awesome-gpt-6.3-astra-games/blob/main/games.yaml'

// Each selection points to the creator's playable page. The IDs in comments refer
// to the upstream catalog. A shared mechanic does not imply an official edition.
const picks = [
  // c10-012
  [
    '连连看',
    'Pond Link',
    'https://dock-or-crash.pages.dev/ep76',
    '找出相同图块，试着绕过障碍连成一条线。先清掉哪一对，能打开更多路径？',
  ],
  // c12-015
  [
    '华容道',
    'Pond Slide',
    'https://dock-or-crash.pages.dev/ep91/',
    '把华容道的腾挪技巧用在数字滑块上。先想好空格该去哪里，再移动相邻数字。',
  ],
  // c6-001
  [
    'Bridge Constructor Portal',
    'Spanworks',
    'https://spanworks.vercel.app/',
    '在预算内搭桥让卡车通过。比较加一根斜撑前后，桥面承重和造价有什么变化。',
  ],
  // c1-016
  [
    '时空幻境',
    'ECHO · 記憶の回廊',
    'https://futsalife24-bot.github.io/echo-play/',
    '体验时间回环解谜，让上一次行动留下的自己成为这一次的搭档。日文界面点「はじめる」开始。',
  ],
  // c1-011
  [
    '37_德国心脏病',
    'SET',
    'https://set-game-bay.vercel.app/',
    '练习快速识别牌面组合。选出三张牌，每个属性分别满足全相同或全不同。',
  ],
  // c6-008
  [
    '超级马里奥兄弟|马里奥|大金刚 Donkey Kong',
    'Tree Toppers',
    'https://tree-toppers.vercel.app/',
    '在树冠间练习平台跳跃，判断起跳位置和下一处落脚点。',
  ],
  // c6-003
  [
    '马里奥赛车8豪华版',
    '糖霜飞驰 · 暮光雨',
    'https://bonbon-rally.vercel.app/',
    '体验卡丁车弯道漂移。左右方向键转向，空格漂移，试试在弯道中段松开。',
  ],
  // c10-003
  [
    'F1 23',
    'Redline GP',
    'https://f1.ameeet.dev/',
    '在雪邦赛道练习方程式赛车起步，观察发车灯，配合离合与油门争取第一弯的优势。',
  ],
  // c8-007
  [
    'GT赛车 Gran Turismo|GT赛车7|极限竞速 Motorsport|赛车计划3',
    '逐晴 GT',
    'https://sunbreak-gt.vercel.app/',
    '体验赛道驾驶。选一处弯道，比较提前制动和晚刹车对出弯速度的影响。',
  ],
  // c3-007
  [
    '托尼霍克职业滑板1+2',
    'Sunbreak Skate · 灯塔冲刺',
    'https://sunbreak-skate-bay.toastydish.chatgpt.site/',
    '在滑板赛道上观察坡道与落点，试着把一连串动作接成流畅的滑行路线。',
  ],
  // c9-009
  [
    '席德·梅尔的文明|席德梅尔的文明6|文明6|人类|旧世界',
    'Chronicle of Conquest',
    'https://chronicleofconquest.com/',
    '体验回合制文明经营。前几轮优先研究技术，或把资源留给扩张，比较两种开局的效果。',
  ],
  // c14-011
  [
    '欧陆风云4|钢铁雄心4|王国风云3',
    'Contested Order · Europe',
    'https://contested-order-europe.vercel.app/',
    '体验欧洲地图上的国家策略。观察邻国与边界，比较内陆和沿海位置带来的不同局势。',
  ],
  // c1-002
  [
    '放逐之城|城市：天际线|都市：天际线',
    'Mossmere',
    'https://mossmere.netlify.app/',
    '观察微缩聚落如何自行演化。加快时间，看看人口与资源的变化怎样影响小镇。',
  ],
  // c18-013
  [
    '双点医院|监狱建筑师',
    'Theme Park Empire',
    'https://theme-park-empire.foamyhull8.chatgpt.site/',
    '把设施管理和人流规划搬到主题公园，观察新增设施怎样影响访客数量与每日收支。',
  ],
]

const byName = new Map()
for (const [names, title, url, reason] of picks) {
  const pick = Object.freeze({ title, url, reason, source })
  for (const name of names.split('|')) byName.set(name, pick)
}

export function gamePick(entry) {
  if (entry?.cat !== 'entertainment' || entry.sub !== 'games') return null
  return byName.get(entry.name) ?? null
}
