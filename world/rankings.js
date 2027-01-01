// Source folders identify lists. Style, genre and T1/T2 folders within a list
// stay together. Keep the original sub and file for links, covers and saves.
const lists = {
  'entertainment/music': {
    'greatest-classical-musicTop50': '古典音乐 Top50',
    'top-latin-singersTop100': '拉丁歌手 Top100',
    'top-latin-musicTop100': '拉丁音乐 Top100',
    'japanese-korean-popTop100': '日韩流行音乐 Top100',
    'top-hip-hopTop100': '嘻哈音乐 Top100',
    'chinese-popTop100': '华语流行音乐 Top100',
    'western-popTop100': '欧美流行音乐 Top100',
    'top-easy-listeningTop100': '轻音乐 Top100',
    'top-rock-musicTop100': '摇滚音乐 Top100',
    'top-country-musicTop100': '乡村音乐 Top100',
    'chinese-traditional-musicTOP100': '中国传统音乐 Top100',
    'top-10-sleep-music': '助眠音乐 Top10',
    entities: '音乐人物选集',
  },
  'art/music': {
    'most-expensive-instrumentsTop20': '最昂贵乐器 Top20',
    pianos: '钢琴品牌 Top50',
    'top-symphony-orchestrasTop20': '交响乐团 Top20',
  },
  'art/painting': { 'World-Famous-Paintings-Top100': '世界名画 Top100' },
  'art/architectural-art': { 'World-Top-Architects-Top20': '世界建筑师 Top20' },
  'art/design': {
    'top-design-awardsTop20': '设计大奖 Top20',
    'Global-Top-Fashion-Designers-Top50': '时装设计师 Top50',
  },
  'art/dance': { 'top-ballet-companiesTop20': '芭蕾舞团 Top20' },
  'art/opera': { 'top-opera-housesTop20': '世界歌剧院 Top20' },
  'art/photography': { 'top-photographersTop50': '摄影师 Top50' },
  'art/sculpture': { 'most-famous-sculpturesTop30': '著名雕塑 Top30' },
  'culture/art': {
    'music/olympic-anthems': '奥运主题曲精选',
    'music/piano-pieces': '经典钢琴曲精选',
    cinema: '经典电影院精选',
    color: '经典色彩精选',
    painting: '画家选集',
    comics: '漫画家选集',
  },
  'culture/philosophy': { 'top-100-philosophers': '哲学家 Top100' },
  'economy/economists': { 'Global-Top-Economists-Top50': '经济学家 Top50' },
  'economy/billionaires': { 'World-Billionaires-Top100': '世界富豪 Top100' },
  'economy/entrepreneurs': { 'World-Top-entrepreneurs-Top100': '企业家 Top100' },
  'education/top-universities': { 'world-top-universitiesTOP100': '世界顶级大学 Top100' },
  'consumption/automobiles': {
    'top-supercar-collectionTop50': '超级跑车收藏 Top50',
    'most-expensive-sports-carsTop20': '最昂贵跑车 Top20',
  },
  'consumption/collectibles': {
    'top-wine-collectionTop50': '葡萄酒收藏 Top50',
    'top-cigarsTop20': '雪茄 Top20',
    'top-whiskyTop20': '威士忌 Top20',
    'rarest-stampsTop20': '珍稀邮票 Top20',
    'most-expensive-wineTop20': '最昂贵葡萄酒 Top20',
  },
  'consumption/luxury-goods': {
    'top-luxury-brandsTop50': '奢侈品牌 Top50',
    'top-handbagsTop20': '手袋 Top20',
    'most-expensive-watch-brandsTop20': '名表品牌 Top20',
    'most-expensive-jewelryTop20': '最昂贵珠宝 Top20',
    'most-expensive-birdsTop10': '最昂贵鸟类 Top10',
    'most-expensive-horsesTop10': '最昂贵马匹 Top10',
    'most-expensive-cattleTop10': '最昂贵牛种 Top10',
  },
  'consumption/pets': {
    'most-expensive-catsTop10': '最昂贵猫种 Top10',
    'most-expensive-dogsTop10': '最昂贵犬种 Top10',
  },
  'entertainment/film-tv': {
    'Adult-Themed-Movies-Top50': '成人题材电影 Top50',
    'Global-Box-Office-Top100': '全球电影票房 Top100',
    'High-Value-American-TV-Series-Top50': '高分美剧 Top50',
  },
  'entertainment/movies': {
    'sci-fi-moviesTop100': '科幻电影 Top100',
    'romance-moviesTop100': '爱情电影 Top100',
    'action-moviesTop100': '动作电影 Top100',
    documentary: '纪录片 Top100',
    'comedy-moviesTop100': '喜剧电影 Top100',
    drama: '剧情电影 Top100',
    'greatest-moviesTop100': '经典电影 Top100',
    mystery: '悬疑电影 Top100',
    'Global-Banned-Horror-Movies-Top10': '禁映恐怖电影 Top10',
    'horror-movies': '恐怖电影专题',
  },
  'entertainment/games': {
    'card-gamesTop50': '卡牌游戏 Top50',
    'World-Top20-Gaming-Platforms': '游戏平台 Top20',
    'puzzle-gamesTop50': '益智游戏 Top50',
    'FPS-Shooting-Games-Top20': '射击游戏 Top20',
    'card-gamesTop20': '卡牌游戏 Top20',
    simulationTop20: '模拟游戏 Top20',
    'sports-racingTop20': '体育竞速游戏 Top20',
    RPGgamesTop20: '角色扮演游戏 Top20',
    'strategy-gamesTop20': '策略游戏 Top20',
    'action-gamesTop20': '动作游戏 Top20',
    'adventure-puzzleTop20': '冒险解谜游戏 Top20',
  },
  'entertainment/tourism': {
    'World-Top-Aquariums-Top50': '世界水族馆 Top50',
    'top-theme-parksTop30': '主题乐园 Top30',
    'World-Scenic-Spots-Top100': '世界风景名胜精选',
    'China-Most-Beautiful-Sights-Top100': '中国最美景点 Top100',
  },
  'entertainment/travel': {
    'legendary-islands': '传奇岛屿精选',
    'World-Top-Diving-Sites-Top50': '潜水胜地 Top50',
    'World-Top-Private-Islands-Top50': '私人岛屿 Top50',
    'World-Famous-Architecture-Top50': '世界著名建筑 Top50',
    'World-Top-Ski-Resorts-Top50': '滑雪胜地 Top50',
  },
  'entertainment/variety-shows': { 'World-Top-Variety-Shows-Top50': '世界综艺节目 Top50' },
  'history/war-history': { 'World-Famous-Battles-Top50': '世界著名战役 Top50' },
  'literature/nobel-literature': {
    'representative-works': '诺贝尔文学奖代表作',
    'award-winning-authors': '诺贝尔文学奖得主',
  },
  'religion/buddhism': {
    'buddhist-holy-sitesTop50': '佛教圣地 Top50',
    'buddhist-scripturesTop50': '佛教经典 Top50',
    'buddhist-artTop50': '佛教艺术 Top50',
    'buddhist-sectsTop10': '佛教宗派 Top10',
    'buddhist-mastersTop50': '佛教大师 Top50',
  },
  'science/ai': {
    'ai-coding-modelsTop10': 'AI 编程模型 Top10',
    'ai-agent-companiesTop10': 'AI 智能体公司 Top10',
    'ai-audio-modelsTop10': 'AI 音频模型 Top10',
    'ai-foundation-modelsTop10': 'AI 基础模型 Top10',
    'ai-video-modelsTop10': 'AI 视频模型 Top10',
  },
  'science/architectural-engineering': { 'top-architectsTop50': '建筑师 Top50' },
  'science/astronomy': {
    'famous-observatoriesTop20': '著名天文台 Top20',
    'top-planetariumsTop20': '天文馆 Top20',
  },
  'science/biology': {
    'endangered-species': '濒危物种精选',
    'most-venomous-snakesTop10': '剧毒蛇类 Top10',
    'first-class-protected-animalsTop50': '一级保护动物 Top50',
    entities: '生物学家选集',
  },
  'science/geography': {
    'famous-rainforestsTop20': '著名雨林 Top20',
    'famous-lakesTop50': '著名湖泊 Top50',
    'famous-canalsTop30': '著名运河 Top30',
    'famous-canyonsTop30': '著名峡谷 Top30',
    'famous-hot-springsTop30': '著名温泉 Top30',
    'famous-coral-reefsTop20': '珊瑚礁 Top20',
    'cultural-heritageTop50': '世界文化遗产 Top50',
    'famous-botanical-gardensTop30': '植物园 Top30',
    'famous-glaciersTop20': '著名冰川 Top20',
    'famous-lighthousesTop30': '著名灯塔 Top30',
    'deep-sea-trenches': '深海海沟精选',
    'highest-mountainsTop50': '世界高峰 Top50',
    'famous-volcanoesTop30': '著名火山 Top30',
    'famous-desertsTop20': '著名沙漠 Top20',
    'famous-cavesTop20': '著名洞穴 Top20',
    'famous-port-citiesTop30': '港口城市 Top30',
    'most-spectacular-waterfallsTop50': '壮观瀑布 Top50',
    'natural-heritageTop50': '世界自然遗产 Top50',
    'famous-straitsTop20': '著名海峡 Top20',
  },
  'science/geology': { '': '宝石珍藏精选', 'rarest-minerals-gemsTop50': '珍稀矿物宝石 Top50' },
  'science/aerospace': { '': '航空航天任务精选' },
  'science/mathematics': {
    'top-mathematiciansTop50': '数学家 Top50',
    'hilbert-problems': '希尔伯特的 23 个问题',
    entities: '数学家选集',
  },
  'science/medicine': { 'top-hospitalsTop50': '世界医院 Top50' },
  'science/physics': {
    'nobel-physicsTop50': '诺贝尔物理学奖 Top50',
    'top-100-physicists': '物理学家 Top100',
  },
  'sports/basketball': { 'World-Top-Basketball-Players-Top50': '篮球运动员 Top50' },
  'sports/football-soccer': { 'World-Top-Football-Players-Top30': '足球运动员 Top30' },
  'technology/inventions': { 'best-inventionsTop100': '伟大发明 Top100' },
}

function* sourceLists(raw) {
  for (const [cat, catName, sub, topic, entries] of raw) {
    const labels = lists[cat + '/' + sub]
    if (!labels) {
      yield { cat, catName, sub, subName: topic, entries, topic }
      continue
    }
    const buckets = new Map()
    for (const entry of entries) {
      const path = entry[1].split('/')
      path.pop()
      const folder = path
        .slice(0, cat === 'culture' && sub === 'art' && path[0] === 'music' ? 2 : 1)
        .join('/')
      if (!buckets.has(folder)) buckets.set(folder, [])
      buckets.get(folder).push(entry)
    }
    for (const [folder, items] of buckets) {
      const name = labels[folder] ?? topic + '选集'
      yield { cat, catName, sub, subName: name, entries: items, topic }
    }
  }
}

// Only combine short, unranked archives. Never use unrelated articles to fill
// a numbered Top list. A source that grows to ten gets its own town again.
const collections = [
  ['culture', 'ideas', '思想、教育与出版', [
    'culture/academics', 'culture/classical-philosophy', 'culture/modern-philosophy',
    'culture/philosophy', 'culture/thought', 'culture/law', 'culture/education',
    'education/primary-education', 'culture/media', 'culture/traditional-culture',
    'literature/classical-poetry',
  ]],
  ['literature', 'writers', '中外作家与戏剧家', [
    'literature/classical-literature', 'literature/drama-theater', 'literature/modern-literature',
    'literature/prose', 'literature/sci-fi', 'art/design', 'milton',
  ]],
  ['history', 'history-faith', '历史人物、事件与信仰', [
    'history/ancient-history', 'history/medieval-history', 'history/age-of-exploration',
    'history/napoleonic-era', 'history/cultural-history', 'history/disasters', 'history/wwii-history',
    'religion/religion-culture', 'religion/religion-politics', 'religion/religious-organizations',
  ]],
  ['science', 'science-discoveries', '自然观察与科学发现', [
    'science/geography', 'science/life-sciences', 'science/basic-medicine',
    'science/medicine', 'science/physics', 'leonardo-inventions',
  ]],
  ['science', 'space-pioneers', '天文与航天探索', [
    'science/astronomy', 'science/cutting-edge-tech', 'science/aerospace', 'science/space-exploration',
  ]],
  ['economy', 'cities-industry', '城市建设与经济发展', [
    'economy/construction', 'science/architectural-engineering', 'art/architectural-art',
    'economy/infrastructure', 'economy/industry', 'economy/emerging-markets',
    'economy/global-financial', 'economy/economists',
  ]],
  ['politics', 'world-affairs', '战争、外交与社会变迁', [
    'military/air-forces', 'military/army-forces', 'military/naval-forces', 'military/nuclear-strategy',
    'politics/geopolitics', 'politics/europe', 'politics/cross-strait', 'politics/diplomatic-relations',
    'politics/international-organizations', 'politics/international-relations',
    'politics/labor-movements', 'politics/social-movements',
  ]],
  ['sports', 'sport-pioneers', '体坛人物与奥运史', [
    'entertainment/sports', 'sports/basketball', 'sports/football-soccer', 'entertainment/martial-arts',
  ]],
  ['art', 'stage-arts', '艺术、戏曲与音乐纪事', [
    'art/classical-art', 'art/painting-calligraphy', 'art/music', 'entertainment/traditional-opera',
    'entertainment/music',
  ]],
  ['entertainment', 'screen-pioneers', '影视与传媒纪事', [
    'entertainment/film-tv', 'entertainment/variety-shows',
  ]],
]

// The classical art archive also contains a poet and a second Leonardo
// article on engineering. Keep the painter and inventor in separate halls.
const placements = new Map([
  ['2b72f86ac24110d7', 'milton'],
  ['4daadd2f10068111', 'leonardo-inventions'],
])

export function* rankings(raw) {
  const pending = new Map()
  for (const list of sourceLists(raw)) {
    const { cat, sub, subName, entries } = list
    if (entries.length >= 10 || /Top\s*\d+/i.test(subName)) {
      yield list
      continue
    }
    for (const row of entries) {
      const key = placements.get(row[2]) ?? cat + '/' + sub
      if (!pending.has(key)) pending.set(key, new Map())
      pending.get(key).set(row, list)
    }
  }
  for (const [cat, sub, subName, keys] of collections) {
    const sources = new Map()
    for (const key of keys) {
      for (const [row, list] of pending.get(key) || []) sources.set(row, list)
      pending.delete(key)
    }
    if (sources.size) yield { cat, catName: '专题', sub, subName, entries: [...sources.keys()], sources }
  }
  // Keep new sources visible to validation until they have an editorial home.
  for (const sources of pending.values()) yield* new Set(sources.values())
}
