// Local public-domain copies. The original file URLs and credits live in covers/{category}.json.
const plates = {
  'painting/World-Famous-Paintings-Top100/Post-Impressionism/005_xingye.md': [
    '星夜 The Starry Night',
    'gallery-0.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/American-Realism/015_mCountrygTeshi.md': [
    '美国哥特式 American Gothic',
    'gallery-2.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Japanese-Ukiyo-e/016_snchuanchonglangLi.md': [
    '神奈川冲浪里 The Great Wave off Kanagawa',
    'gallery-painting-World-Famous-Paintings-Top100.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Romanticism/021_ziyouyindaopmin.md': [
    '自由引导人民 Liberty Leading the People',
    'gallery-5.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Impressionism/025_Danceke.md': [
    '舞蹈课 The Dancing Class',
    'gallery-6.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Romanticism/027_Gancaoc.md': [
    '干草车 The Hay Wain',
    'gallery-7.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Neoclassicism/028_heLasxiongdizhishi.md': [
    '荷拉斯兄弟之誓 The Oath of the Horatii',
    'gallery-8.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Neoclassicism/029_mLazhisi.md': [
    '马拉之死 The Death of Marat',
    'gallery-9.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Neoclassicism/030_napolunJiamian.md': [
    '拿破仑加冕 The Coronation of Napoleon',
    'gallery-10.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Romanticism/031_wuSeamanyouzhe.md': [
    '雾海漫游者 Wanderer above the Sea of Fog',
    'gallery-painting-World-Famous-Paintings-Top100.jpeg',
  ],
  'painting/World-Famous-Paintings-Top100/Impressionism/037_fls·bReerjba.md': [
    '福利斯·贝热尔酒吧 A Bar at the Folies-Bergère',
    'gallery-14.jpg',
  ],
  "painting/World-Famous-Paintings-Top100/Impressionism/038_caodshang'swucan.md": [
    '草地上的午餐 Luncheon on the Grass',
    'gallery-15.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Impressionism/040_yinxiang·Sunrise.md': [
    '印象·日出 Impression, Sunrise',
    'gallery-16.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Post-Impressionism/050_xinghua.md': [
    '杏花 Almond Blossoms',
    'gallery-21.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Post-Impressionism/059_wanzhipaizhe.md': [
    '玩纸牌者 The Card Players',
    'gallery-24.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Cubism/079_Palacee.md': ['宫娥 Las Meninas', 'gallery-28.jpg'],
  "painting/World-Famous-Paintings-Top100/Renaissance/091_wuerbn'sVenus.md": [
    '乌尔比诺的维纳斯 Venus of Urbino',
    'gallery-29.jpg',
  ],
  'philosophy/top-100-philosophers/02_baiLatour.md': [
    '柏拉图 Plato',
    'gallery-philosophy-top-100-philosophers.png',
  ],
  'painting/World-Famous-Paintings-Top100/Post-Impressionism/002_xiangDaykui.md': [
    '向日葵 Sunflowers',
    'sunflowers.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Renaissance/003_chuangCentury.md': [
    '创世纪 The Creation of Adam',
    'creation.jpg',
  ],
  'painting/World-Famous-Paintings-Top100/Renaissance/004_yadianCollege.md': [
    '雅典学院 The School of Athens',
    'school-athens.jpg',
  ],
  'philosophy/top-100-philosophers/03_Aristotle.md': ['亚里士多德 Aristotle', 'aristotle.jpg'],
}
export function galleryPlate(e) {
  if (e.cat !== 'art' && e.cat !== 'culture') return ''
  const match = plates[e.sub + '/' + e.file]
  return match && match[0] === e.name ? new URL('./plates/' + match[1], import.meta.url).href : ''
}
