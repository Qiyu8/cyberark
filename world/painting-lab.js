// Coordinates expressed as percentages of the uncropped plate, never the hero image.
import { loadCover } from './covers.js?v=labs1'

const mona = [
  [
    '嘴角',
    45,
    31,
    '把视线从嘴角移到脸颊。唇线没有在尽头突然截断，而是慢慢融进阴影。再退回全画，她的笑意有变化吗？',
  ],
  [
    '双手',
    41,
    82,
    '上面的手指斜向右下，下面的手指却朝向左下。顺着它们的方向，看看两只手怎样把视线留在画面里。',
  ],
  [
    '远山',
    82,
    29,
    '近处衣袖的褶皱清晰可见，远山却溶进了青灰色的雾里。比较两处边缘的清晰程度，感受画面里的距离。',
  ],
]
const supper = [
  [
    '中央窗景',
    51,
    48,
    '顺着天花板两侧的斜线往里看，它们指向谁？明亮的窗景衬出中央人物，左右两边的动作越热闹，中心就显得越安静。',
  ],
  ['左侧手势', 21, 55, '左边有人向前探身，有人举起双手。试着只看这些手掌，猜一猜谁在追问，谁在为自己辩解。'],
  [
    '右侧对话',
    84,
    55,
    '右边三个人的脸朝向彼此，手却指向长桌中央。目光把人聚成一组，手势又把这组人和全画连起来。',
  ],
]
const paintings = new Map([
  ['蒙娜丽莎 Mona Lisa', mona],
  ['最后的晚餐 The Last Supper', supper],
  [
    '戴珍珠耳环的少女 Girl with a Pearl Earring',
    [
      [
        '耳环',
        64,
        64,
        '寻找耳环上方的亮点和下沿柔和的反光。能找到一圈完整的轮廓线吗？少量亮色就能让人想象出圆润的体积。',
      ],
      ['眼神', 44, 42, '瞳孔里的小亮点和耳环上的高光彼此呼应。试着用指尖遮住其中一个，感受目光的变化。'],
      ['头巾', 54, 24, '蓝色头巾在额头上方转了一个弯。观察颜色如何由亮变暗，布料的包裹感就藏在这层变化里。'],
    ],
  ],
  [
    '呐喊 The Scream',
    [
      ['面孔', 47, 54, '沿着双手、脸颊和张开的嘴画一圈。人物的轮廓像不像画面远处水面上的弯曲波纹？'],
      ['桥栏', 22, 66, '把笔直的桥栏与人物扭动的身体对照。一个把视线迅速拉向远方，一个却把它拉回眼前。'],
      ['天空', 68, 16, '红橙色的带状笔触在天空翻滚。试着从左向右追踪其中一条线，看看它在哪里突然改变方向。'],
    ],
  ],
  [
    '拾穗者 The Gleaners',
    [
      ['俯身', 40, 54, '看三个人的背部弧线。姿势相似，弯腰的程度却不同，像把一个连续动作分成了几个瞬间。'],
      [
        '麦穗',
        38,
        79,
        '从伸向地面的手找到零散的麦穗，再和远处堆起的收成对照。前后两处的数量差别讲了怎样的故事？',
      ],
      [
        '远景',
        35,
        29,
        '远处的草垛、车和人群挤在一条明亮的窄带上。试着遮住这条窄带，前景的劳动场面给你的感觉有何变化？',
      ],
    ],
  ],
  [
    '夜巡 The Night Watch',
    [
      [
        '伸出的手',
        48,
        57,
        '留意黑衣男子向前伸出的手，再去浅色衣服上寻找它的投影。画家用一片影子交代了两个人的前后距离。',
      ],
      ['光中女孩', 32, 53, '在暗色人群中找到一小片耀眼的金色。为什么一个身形较小的人物也能迅速抓住视线？'],
      ['长矛', 63, 24, '目光沿着几根斜向上方的长矛移动。它们角度各异，让原本拥挤的人群有了即将出发的动势。'],
    ],
  ],
  [
    '维纳斯的诞生 The Birth of Venus',
    [
      [
        '风的方向',
        20,
        38,
        '看左边人物鼓起的脸颊，再沿着散落的花朵望向右侧。画家用哪些会飘动的东西画出了看不见的风？',
      ],
      ['贝壳', 48, 86, '壳面上的纹路向外展开，和岸边的细小波纹形成对照。它们怎样衬托中央人物的站姿？'],
      [
        '衣褶',
        79,
        38,
        '右侧人物迎风展开披风。找出衣料鼓起的亮面，再看凹进去的暗面，试着判断手正往哪边用力。',
      ],
    ],
  ],
])

export function detailsFor(entry) {
  if (entry.cat === 'entertainment' && entry.sub === 'tourism' && entry.name === '蒙娜丽莎') return mona
  if (entry.cat !== 'art') return null
  if (entry.sub === 'most-expensive-artTop20' && entry.name === '达·芬奇《蒙娜丽莎》') return mona
  return entry.sub === 'painting' ? (paintings.get(entry.name) ?? null) : null
}
export function labTitle(entry) {
  return detailsFor(entry) ? '名画细读' : null
}

export function labSection(entry) {
  const stops = detailsFor(entry)
  if (!stops) return null
  const section = document.createElement('section')
  section.className = 'painting-lab'
  section.setAttribute('aria-label', '名画细读')
  section.innerHTML = `<div class="painting-head"><strong>名画细读</strong><span>点按全画，查看局部</span></div>
  <div class="painting-pair"><button type="button" class="painting-map" aria-label="点按全画选择放大位置"><img alt=""><i></i></button>
  <div class="painting-lens"><img alt=""><span></span></div></div>
  <label>放大倍率<input type="range" min="2" max="6" step=".5" value="3"></label>
  <div class="painting-steps"></div><p aria-live="polite"></p><a target="_blank" rel="noopener noreferrer"></a>`
  const find = (sel) => section.querySelector(sel)
  const map = find('.painting-map'),
    lens = find('.painting-lens'),
    steps = find('.painting-steps'),
    zoom = find('input')
  const full = map.querySelector('img'),
    detail = lens.querySelector('img')
  full.alt = entry.name
  let point
  function frame() {
    if (!full.naturalWidth || !point) return
    const width = zoom.valueAsNumber
    const height = (width * parseFloat(lens.style.aspectRatio) * full.naturalHeight) / full.naturalWidth
    // Center the chosen brushstroke, clamping at the painting edges.
    const offset = (pct, scale) => Math.min(0, Math.max(100 - 100 * scale, 50 - pct * scale)) + '%'
    detail.style.left = offset(point.x, width)
    detail.style.top = offset(point.y, height)
  }
  function show(x, y, id) {
    point = { x, y }
    frame()
    section.style.setProperty('--px', x + '%')
    section.style.setProperty('--py', y + '%')
    for (const [i, node] of Array.from(steps.children).entries()) node.setAttribute('aria-pressed', i === id)
    const spot = stops[id]
    detail.alt = entry.name + ' · ' + (spot?.[0] || '自由观察')
    find('p').textContent = spot?.[3] || '自由观察 · 调整放大倍率，看看笔触和光影。点选上方线索回到导览。'
  }
  stops.forEach(([name, x, y], i) => {
    const btn = document.createElement('button')
    btn.type = 'button'
    btn.textContent = '0' + (i + 1) + '　' + name
    btn.onclick = () => show(x, y, i)
    steps.append(btn)
  })
  let next = 1
  map.onclick = (e) => {
    if (!e.detail) {
      const i = next++ % stops.length
      show(stops[i][1], stops[i][2], i)
      return
    }
    const rect = map.getBoundingClientRect()
    show((100 * (e.clientX - rect.left)) / rect.width, (100 * (e.clientY - rect.top)) / rect.height)
  }
  zoom.oninput = () => {
    detail.style.width = zoom.valueAsNumber * 100 + '%'
    frame()
    find('.painting-lens span').textContent = zoom.value + '×'
  }
  zoom.oninput()
  show(stops[0][1], stops[0][2], 0)
  function display(src, source, credit) {
    find('a').href = source
    find('a').textContent = credit + ' · 公有领域 ↗'
    full.onload = () => {
      lens.style.aspectRatio = full.naturalWidth > full.naturalHeight ? '1.65' : '1.2'
      frame()
    }
    full.onerror = () => {
      find('.painting-head span').textContent = '画作暂时无法加载，可查看图片来源'
      for (const node of section.querySelectorAll('.painting-pair,label,.painting-steps,p'))
        node.hidden = true
    }
    full.src = detail.src = src
  }
  if (stops === mona || stops === supper) {
    const plate = stops === mona ? 'mona' : 'supper'
    const filename =
      stops === mona
        ? 'Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg'
        : 'The_Last_Supper_-_Leonardo_Da_Vinci_-_High_Resolution_32x16.jpg'
    display(
      new URL('./plates/' + plate + '.jpg', import.meta.url).href,
      'https://commons.wikimedia.org/wiki/File:' + filename,
      '列奥纳多·达·芬奇',
    )
  } else {
    section.hidden = true
    loadCover(entry).then((plate) => {
      if (plate?.format !== 'plate' || plate.role || plate.code !== '公有领域') return
      display(plate.src, plate.source, plate.credit)
      section.hidden = false
    })
  }
  return section
}
