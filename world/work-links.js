import { recordings } from './recordings.js'
// Prime Video, identified by release year or cast.
const films = {
  魔法奇缘: [2007, '艾米·亚当斯', '0FWLLKZJCH4B0OXN34CHG8B1L9'],
  大师: [2012, '艾米·亚当斯', '0Q5XOXK49E5H9G29RS8FVHSNUU'],
  美国骗局: [2013, '艾米·亚当斯'],
  夜行动物: [2016, '艾米·亚当斯', '0TVLQX3SHKE5YXIZ7KNVZS6P23'],
  副总统: [2018, '艾米·亚当斯', '0QX3OQXWT5P0919UG879QCTLXN'],
  泰坦尼克号: [1997, '迪卡普里奥|温斯莱特', '0QIDG111JRVEJ22SNXLWA045RD'],
  盗梦空间: [2010, '迪卡普里奥', '0FFJSDLK6HUWC5T8XJUQODMFJ3'],
  血钻: [2006, '迪卡普里奥', '0RMLEW29A7XQYKPPOAJJY4IRYY'],
  飞行者: [2004, '迪卡普里奥', '0QX0P44AICBFZVY4UB0ORHBQ5H'],
  荒野猎人: [2015, '迪卡普里奥', '0J7Y9UX4C96LWZS1NIPVX5T4M3'],
  教父: [1972, '白兰度|帕西诺', '0JBZSS9ZNMVEQ2YUFOX2CGFOA0'],
  黑暗骑士: [2008, '贝尔|莱杰', '0JKQMPWCE3RTK5TFZCSIC3H7XO'],
  阿甘正传: [1994, '汉克斯', '0H8IJ93FXT2XX23QULK00NS7NB'],
  肖申克的救赎: [1994, '弗里曼|罗宾斯', '0H3BD1NXV10WDK34UPWWVK4NNS'],
  星际穿越: [2014, '麦康|海瑟薇', '0L49T3G1D7SZD8FP62KB0QAY2C'],
  黑客帝国: [1999, '里维斯|基努', '0SC64NC24QA7M9AFWBEK87WWS0'],
  穿普拉达的女王: [2006, '斯特里普|海瑟薇', '0TZUGTVNJUZ5PN2X7WHS6I15H5'],
  爱乐之城: [2016, '斯通|高斯林', '0OSDA6M1SRH8ZN9ZJ1PPP1K1AP'],
  无间行者: [2006, '迪卡普里奥', '0NFUQ5A9TFWZJ3VFTFOJ4R89RU'],
  猫鼠游戏: [2002, '迪卡普里奥|汉克斯', '0H8766GVUGFAXQLUC6NLM32Y8O'],
  华尔街之狼: [2013, '迪卡普里奥', '0GQBG8Q6ZL5RUUKKOU6Q09X7QH'],
  这个杀手不太冷: [1994, '雷诺|波特曼', '0MWX8995W6E96UUXCNLAFI4A9N'],
  楚门的世界: [1998, '金·凯瑞', '0JVZ1IWZRZWY9DQK1G0PE8LC6U'],
}
const apple = {
  魔法奇缘: 'enchanted/umc.cmc.6ug8no50qp9u33mabxrnkcfqy',
  大师: 'the-master/umc.cmc.1jua6x9eu1t5u8az6eoz6fp3e',
  美国骗局: 'american-hustle/umc.cmc.3tyc5zjamj769wybyabz90ln',
  夜行动物: 'nocturnal-animals/umc.cmc.6ctpfqk8hhwrgukqn5pb4k202',
  副总统: 'vice/umc.cmc.6o8hv9nd2k4luccp8qqk5niju',
}
// Project Gutenberg edition numbers.
const chinese = {
  红楼梦: 24264,
  三国演义: 23950,
  西游记: 23962,
  水浒传: 23863,
  论语: 23839,
  道德经: 7337,
  孟子: 24178,
  孙子兵法: 23864,
  史记: 24226,
  诗经: 23873,
}
const english = {
  理想国: 1497,
  会饮篇: 1600,
  斐多篇: 1658,
  政治学: 6762,
  尼各马可伦理学: 8438,
  君主论: 1232,
  沉思录: 2680,
  哲学问题: 5827,
  利维坦: 3207,
  纯粹理性批判: 4280,
  善恶的彼岸: 4363,
  查拉图斯特拉如是说: 1998,
  论自由: 34901,
  乌托邦: 2130,
  共产党宣言: 61,
  物种起源: 2009,
  双城记: 98,
  傲慢与偏见: 1342,
  简爱: 1260,
  弗兰肯斯坦: 84,
  白鲸: 2701,
  哈姆雷特: 1524,
  战争与和平: 2600,
  安娜卡列尼娜: 1399,
  卡拉马佐夫兄弟: 28054,
  悲惨世界: 135,
  雾都孤儿: 730,
  唐吉诃德: 996,
  堂吉诃德: 996,
  远大前程: 1400,
  金银岛: 120,
  爱丽丝梦游仙境: 11,
  绿野仙踪: 55,
  汤姆索亚历险记: 74,
  格林童话: 2591,
  奥德赛: 1727,
  伊利亚特: 6130,
  时间机器: 35,
  圣诞颂歌: 46,
}
const publishers = {
  理想国: '832168/republic---classics--the-by-plato/',
  梦的解析: '832260/the-interpretation-of-dreams-by-sigmund-freud/9788175994003/',
  1984: '326569/1984-by-george-orwell-with-a-foreword-by-thomas-pynchon/9780451524935/',
}
export function directLinks({ kind, title, owner = '', year = '', self }) {
  const links = []
  const key = title.split(/\s+[A-Za-z]|（|\(/)[0].replace(/[·\s]/g, '')
  if (kind === 'song') {
    const url = recordings[owner]?.[title]
    if (typeof url === 'string' && url.startsWith('https://music.apple.com/'))
      links.push(['Apple Music 收听', url])
  }
  if (kind === 'film') {
    const name = title === 'Enchanted' ? '魔法奇缘' : key
    const film = films[name]
    if (Array.isArray(film) && (year ? Number(year) === film[0] : !self && new RegExp(film[1]).test(owner))) {
      if (apple[name]) links.push(['Apple TV 观看', 'https://tv.apple.com/us/movie/' + apple[name]])
      if (film[2]) links.push(['Prime Video 租购', 'https://www.primevideo.com/detail/' + film[2]])
      else links.push(['索尼影业选购', 'https://www.sonypictures.com/movies/americanhustle'])
    }
  }
  if (kind === 'book') {
    const id = chinese[key] || english[key]
    if (typeof id === 'number')
      links.push([
        chinese[key] ? '在线阅读 · 中文' : '在线阅读 · 英文',
        'https://www.gutenberg.org/ebooks/' + id,
      ])
    if (typeof publishers[key] === 'string')
      links.push(['出版社购书 · 英文', 'https://www.penguinrandomhouse.com/books/' + publishers[key]])
  }
  if (kind === 'art') {
    if (/达·?芬奇|Leonardo/i.test(owner + title) || (self && key === '蒙娜丽莎')) {
      if (key.endsWith('蒙娜丽莎》') || key === '蒙娜丽莎')
        links.push(['卢浮宫赏画', 'https://collections.louvre.fr/en/ark:/53355/cl010062370'])
      if (key === '最后的晚餐')
        links.push([
          '博物馆赏画',
          'https://cenacolovinciano.org/en/museum/the-works/the-last-supper-leonardo-da-vinci-1452-1519/',
        ])
    }
    if (/梵高|Van Gogh/i.test(owner) && ['星夜', '星月夜'].includes(key))
      links.push(
        ['MoMA 赏画', 'https://www.moma.org/collection/works/79802'],
        ['MoMA 购买海报', 'https://store.moma.org/products/vincent-van-gogh-the-starry-night-11-x-14-poster'],
      )
  }
  return links
}
