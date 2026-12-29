import { galleryPlate } from './gallery-plates.js'
import { indexedPhoto } from './covers.js'

// A "portrait" flag in the article index describes image shape. A vertical
// building or a book jacket must not turn an unrelated hall into a portrait hall.
const people = new Set(
  `
画家选集 漫画家选集 古典哲学 现代哲学 哲学选集 文学奖得主 哲学家
古典文学 古典诗歌 戏剧 现代文学 诺贝尔文学奖得主 散文 科幻 世界顶级文人
基础科学 数学家 数学家选集 诺贝尔物理学奖 物理学家 心理学 世界顶级科学家
大航海时代 古代史 探险家 中世纪史 拿破仑时代 宗教文化 宗教政治 宗教组织 佛教大师
生物学家选集 经济学家 经济学家选集 新兴市场 企业家 全球高价值资源 世界富豪 富豪选集 顶级投资人
建筑师 化学 世界著名宇航员 诺贝尔化学奖 诺贝尔经济学奖 诺贝尔医学奖 诺贝尔生理学或医学奖
世界顶级军事领袖 世界著名运动员 篮球运动员 篮球选集 足球运动员 围棋 中国象棋
世界建筑师 古典艺术 时装设计师 设计选集 音乐选集 书画 摄影师 世界顶级艺术家
世界顶级女演员 世界顶级男演员 拉丁歌手 音乐人物选集 影视选集 综艺节目选集 武术
`
    .trim()
    .split(/\s+/),
)

const mixedPeople = new Set(
  `
周有光 路易·布莱尔 蔡元培 郦波 克劳修斯 尼古拉·特斯拉 李林甫 海瑞 伊凡四世 桓玄 王莽
刘秀 宋哲宗 文天祥 西塞罗 张献忠 贞德 威廉一世 伊丽莎白一世 伊丽莎白二世 鲍里斯·叶利钦
弗拉基米尔·伊里奇·列宁 洪秀全 霍元甲 刘胡兰 彭家珍 盛宣怀 尤利西斯·格兰特 司马光
查尔斯·罗伯特·达尔文 丹尼斯·蒂托 维尔伯·莱特 徐霞客 林巧稚 曼弗雷德·冯·里希特霍芬
阿道夫·希特勒 贝尼托·墨索里尼 萨达姆·侯赛因 马丁·路德·金 阿登纳 亚历山大二世 本杰明·富兰克林
乔治·华盛顿 李大钊 李富春 理查德·尼克松 陈潭秋 陈毅 赫鲁晓夫 蒋经国 穆斯塔法·凯末尔·阿塔图尔克
任弼时 沈钧儒 孙中山 唐绍仪 叶剑英 袁世凯 昭和天皇 周恩来 荷兰女王朱丽安娜
`
    .trim()
    .split(/\s+/),
)

const books = new Set([
  '儿童文学',
  '世界最畅销童书',
  '诺贝尔文学奖代表作',
  '诺贝尔文学奖作品',
  '小说',
  '诗歌',
  '最启智书籍',
  '最烧脑书籍',
  '佛教经典',
])
const artPlates = new Map([
  ['蒙娜丽莎 Mona Lisa', 'mona'],
  ['达·芬奇《蒙娜丽莎》', 'mona'],
  ['最后的晚餐 The Last Supper', 'supper'],
  ['呐喊 The Scream', 'scream'],
  ['尖叫 The Scream', 'scream'],
  ['蒙克《呐喊》', 'scream'],
  ['爱德华·蒙克《呐喊》', 'scream'],
  ['维纳斯的诞生 The Birth of Venus', 'venus'],
  ['夜巡 The Night Watch', 'night-watch'],
  ['戴珍珠耳环的少女 Girl with a Pearl Earring', 'pearl'],
  ['维梅尔《戴珍珠耳环的少女》', 'pearl'],
  ['拾穗者 The Gleaners', 'gleaners'],
])
const portraits = new Map([
  ['苏格拉底 Socrates', 'socrates.jpg'],
  ['尤利乌斯·凯撒 Julius Caesar', 'caesar.jpg'],
  ['艾米·亚当斯（Amy Adams）', 'amy-adams.jpg'],
  ...[
    '列奥纳多·达·芬奇',
    '达·芬奇',
    '列奥纳多·达·芬奇(Leonardo da Vinci)',
    '🎨 达·芬奇',
    '达·芬奇 Leonardo da Vinci',
  ].map((name) => [name, 'leonardo.png']),
])

export function displayKind(e) {
  const list = e.subName.replace(/\s*Top\s*\d+$/i, '')
  if (e.cat === 'art' && ['世界名画', '拍卖名作', '最昂贵艺术品'].includes(list))
    return /《兔子》|《指路人》|行走的人|雕塑/.test(e.name) ? 'other' : 'painting'
  if (books.has(list) || /^《.+》$/.test(e.name) || (list === '主要宗教' && e.name.endsWith('经')))
    return 'book'
  if (/^诺贝尔文学奖|^nobel literature$|^quanqiuAlbum|^哥伦比亚广播公司$/.test(e.name)) return 'other'
  if (people.has(list) || mixedPeople.has(e.name)) return 'portrait'
  if ((e.cat === 'entertainment' && e.sub === 'music') || ['奥运主题曲精选', '经典钢琴曲精选'].includes(list))
    return 'record'
  return 'other'
}

const indexes = new Map()
// Do not fetch an index once per exhibit on the first visit; share the in-flight
// request, retry on later visits if the local catalogue was temporarily unavailable.
function index(cat) {
  if (!/^[a-z]+$/.test(cat)) return null
  if (!indexes.has(cat))
    indexes.set(
      cat,
      fetch(new URL('./covers/' + cat + '.json', import.meta.url))
        .then((r) => (r.ok ? r.json() : Promise.reject()))
        .catch(() => {
          indexes.delete(cat)
          return null
        }),
    )
  return indexes.get(cat)
}
function localPlate(e, kind) {
  const file =
    kind === 'painting' && artPlates.has(e.name)
      ? artPlates.get(e.name) + '.jpg'
      : kind === 'portrait'
        ? portraits.get(e.name)
        : null
  return file ? new URL('./plates/' + file, import.meta.url).href : ''
}

function directImage(e, kind, idx) {
  const image = idx && indexedPhoto(e, idx)
  if (!image || image.role || !/\.(png|jpe?g|webp)$/i.test(image.src)) return ''
  // Article covers may depict a film adaptation, an author, a location or
  // a manuscript. Use only recognised edition and title-page files for books.
  if (
    kind === 'book' &&
    !/cover|title[_-]?page|first[_-]?edition|1st[_-]?ed|dust_jacket|20000_title|AnnaKareninaTitle|Candide1759|Madame_Bovary_1857|Gullivers_travels|Lolita_1955|Montgomery_Anne_of_Green_Gables|Verne_Tour_du_Monde/i.test(
      image.src,
    )
  )
    return ''
  if (
    kind === 'portrait' &&
    /logo|signature|flag_of|coat_of_arms|diagram|monogram|_map\.|grave_of|tomb_of_(?!Dongping)|tombstone|memorial_plaque/i.test(
      image.src,
    )
  )
    return ''
  if (
    kind === 'painting' &&
    (image.format !== 'plate' ||
      (e.name === '睡莲池 The Water Lily Pond' && image.subject === 'Water Lilies (Monet series)'))
  )
    return ''
  return image.src.replace('https://thumb.wikimedia.org/', 'https://upload.wikimedia.org/')
}
export async function exhibitionRecords(c) {
  return Promise.all(
    c.items.map(async (e) => {
      const kind = displayKind(e)
      let url = galleryPlate(e) || localPlate(e, kind)
      if (!url && kind !== 'other' && kind !== 'record') url = directImage(e, kind, await index(e.cat))
      return { e, kind, url }
    }),
  )
}
