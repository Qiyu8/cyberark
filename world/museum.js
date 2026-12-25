const experiments = {
  orbit: [
    '离太阳越远，一年有多长？',
    '轨道半径',
    0.4,
    5.2,
    0.1,
    1,
    ' AU',
    [
      [0.4, '水星附近'],
      [1, '地球'],
      [5.2, '木星附近'],
    ],
  ],
  pendulum: [
    '怎样让钟摆慢一倍？',
    '摆长',
    25,
    225,
    5,
    100,
    ' cm',
    [
      [25, '25 cm'],
      [100, '1 m'],
      [225, '2.25 m'],
    ],
  ],
  buoyancy: [
    '同样大小的方块，为什么有的会沉底？',
    '方块密度',
    100,
    1500,
    10,
    600,
    ' kg/m³',
    [
      [600, '轻木块'],
      [1000, '与水相同'],
      [1400, '重方块'],
    ],
  ],
  sky: [
    '为什么日落时，阳光会变红？',
    '太阳高度角',
    1,
    80,
    1,
    12,
    '°',
    [
      [2, '日落'],
      [14, '傍晚'],
      [65, '午后'],
    ],
  ],
  heat: [
    '温度翻倍，光谱的峰会移到哪里？',
    '黑体温度',
    2000,
    10000,
    100,
    5800,
    ' K',
    [
      [3000, '3,000 K'],
      [6000, '6,000 K'],
      [9000, '9,000 K'],
    ],
  ],
  light: [
    '哪种颜色的光能让电子逃出金属？',
    '入射光波长',
    400,
    700,
    1,
    620,
    ' nm',
    [
      [450, '蓝光'],
      [530, '绿光'],
      [650, '红光'],
    ],
  ],
}

export function experimentFor(entry) {
  if (entry.cat !== 'science') return null
  const name = (entry.name || '').split(/[ （(]/)[0]
  if (['艾萨克·牛顿', '牛顿', '开普勒'].includes(name)) return 'orbit'
  if (['伽利略', '伽利略·伽利莱', '惠更斯'].includes(name)) return 'pendulum'
  if (name === '阿基米德') return 'buoyancy'
  if (['瑞利男爵', '瑞利'].includes(name)) return 'sky'
  if (['威廉·维恩', '维恩', '马克斯·普朗克'].includes(name)) return 'heat'
  if (['阿尔伯特·爱因斯坦', '罗伯特·密立根', '密立根'].includes(name)) return 'light'
  return null
}

export function observation(kind, value) {
  if (kind === 'orbit') {
    const years = value ** 1.5
    return {
      years,
      label: '绕日一圈约需 ' + years.toFixed(2) + ' 个地球年',
      explanation:
        '地球到太阳的平均距离约为 1 AU。金色的圆轨道从侧上方看呈椭圆形，调节半径就能看到虚线标记的地球轨道。半径变成 4 倍时，公转周期会变成 8 倍。',
    }
  }
  if (kind === 'pendulum') {
    const period = 2 * Math.PI * Math.sqrt(value / 981)
    return {
      period,
      label: '往返一次约需 ' + period.toFixed(2) + ' 秒',
      explanation:
        '左边是固定的 1 米摆，右边是你的摆。两者从相同的角度松手，图中显示 1 秒后的位置。小角度下，摆长变成 4 倍，周期才会变成 2 倍。',
    }
  }
  if (kind === 'buoyancy') {
    const fraction = Math.min(1, value / 1000)
    return {
      fraction,
      label:
        (value > 1000 ? '沉底' : value === 1000 ? '悬浮' : '漂浮') +
        ' · 浸入水中的体积占 ' +
        Math.round(fraction * 100) +
        '%',
      explanation:
        '模型取水的密度为 1,000 kg/m³。漂浮时，方块排开的水和它一样重。密度超过水以后，即使完全浸没，浮力也托不住它。',
    }
  }
  if (kind === 'sky') {
    // Approximate a thin spherical atmosphere for a finite path at the horizon.
    const s = Math.sin((value * Math.PI) / 180)
    const distance = 2.0015 / (Math.sqrt(s * s + 0.00300225) + s)
    return {
      distance,
      label: '大气光程约为垂直方向的 ' + distance.toFixed(1) + ' 倍',
      explanation:
        value < 10
          ? '太阳贴近地平线，阳光斜穿更长的大气层。蓝光更容易被散射到其他方向，直射光中剩下的红橙色就更明显。试着把太阳升高。'
          : '空气分子对短波蓝光的散射比对长波红光更强。我们背向太阳也能看见蓝天。把太阳拉低到 2°，看看海面的倒影有什么变化。',
    }
  }
  if (kind === 'heat') {
    const peak = 2898000 / value
    return {
      peak,
      label:
        '峰值波长约 ' +
        Math.round(peak) +
        ' nm · ' +
        (peak < 380 ? '紫外区' : peak > 780 ? '红外区' : '可见光区'),
      explanation:
        '彩条标出可见光范围。试着从 3,000 K 切到 6,000 K，峰值波长会减半。为方便比较位置，每条曲线都按自身峰值缩放，峰高不代表总亮度。',
    }
  }
  const energy = 1239.84 / value
  const emitted = energy >= 2.5
  return {
    emitted,
    label: '光子能量 ' + energy.toFixed(4) + ' eV · ' + (emitted ? '有电子逸出' : '无电子逸出'),
    explanation: emitted
      ? '模型金属的逸出功为 2.50 eV。一个光子就能提供足够能量，电子的最大动能约为 ' +
        (energy - 2.5).toFixed(3) +
        ' eV。试试把波长调到 496 nm。'
      : '模型金属需要 2.50 eV 才能释放电子。单光子模型下，增加光子数量也补不上每一份能量的缺口。把波长调短，找到电子刚好能逃出的临界点。',
  }
}

function gradient(c, y, height, colors) {
  const g = c.createLinearGradient(0, y, 0, y + height)
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
  return g
}
function disk(c, x, y, r, color) {
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, 2 * Math.PI)
  c.fill()
}
function shape(c, color, points) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.fillStyle = color
  c.fill()
}

function orbit(c, value) {
  for (let i = 0; i < 95; i++)
    disk(c, (i * 239) % 660, (i * i * 71) % 230, i % 3 === 0 ? 1.4 : 0.7, '#c7e9ff91')
  for (const r of [1, value]) {
    const guide = r === 1 && value !== 1
    c.strokeStyle = guide ? '#91c5e8' : '#ffdc84'
    c.setLineDash(guide ? [5, 4] : [])
    c.beginPath()
    c.ellipse(330, 115, 55 * r, 18 * r, 0, 0, Math.PI * 2)
    c.stroke()
    c.setLineDash([])
  }
  disk(c, 330, 115, 15, '#ffc354')
  disk(c, 330, 115, 11, '#fff4a4')
  disk(c, 330 + 55 * value, 115, 9, '#79d9ed')
}
function pendulum(c, value, { period }) {
  c.font = '18px sans-serif'
  for (const [x, cm, t] of [
    [170, 100, observation('pendulum', 100).period],
    [475, value, period],
  ]) {
    const length = cm * 0.67,
      angle = 0.17 * Math.cos((2 * Math.PI) / t)
    const px = x + length * Math.sin(angle),
      py = 28 + length * Math.cos(angle)
    c.fillStyle = '#e6bb78'
    c.fillRect(x - 70, 20, 140, 8)
    c.strokeStyle = '#fff2cc'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(x, 28)
    c.lineTo(px, py)
    c.stroke()
    disk(c, px, py, 12, '#ffc86a')
    c.fillStyle = '#fff4d8'
    c.fillText(cm + ' cm', x - 28, 216)
  }
}
function buoyancy(c, value, { fraction }) {
  const y = value > 1000 ? 126 : value === 1000 ? 95 : 78 - 70 * (1 - fraction)
  c.fillStyle = gradient(c, 0, 230, ['#8ed8ef', '#fff1c6'])
  c.fillRect(0, 0, 660, 230)
  c.fillStyle = '#b36d3c'
  c.fillRect(295, y, 70, 70)
  c.fillStyle = '#f4bf77'
  c.fillRect(300, y + 5, 60, 60)
  c.fillStyle = gradient(c, 78, 118, ['#078dbba8', '#00557ed9'])
  c.fillRect(0, 78, 660, 118)
  c.fillStyle = '#edd5a1'
  c.fillRect(0, 196, 660, 34)
  for (let i = 0; i < 19; i++) disk(c, (i * 97) % 660, 198 + (i % 8), 3 + (i % 6), '#c9ab83')
}

function sky(c, value, { distance }) {
  const dusk = Math.min(1, (distance - 1) / 13)
  const mix = (a, b) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * dusk)).join(',') + ')'
  const top = mix([37, 121, 188], [48, 45, 89])
  const mid = mix([110, 194, 233], [206, 96, 91])
  const horizon = mix([235, 248, 235], [255, 175, 72])
  const sun = mix([255, 255, 243], [255, 222, 125])
  const x = 465 - value * 2.4,
    y = 165 - value * 1.65
  c.fillStyle = gradient(c, 0, 166, [top, mid, horizon])
  c.fillRect(0, 0, 660, 166)
  const halo = c.createRadialGradient(x, y, 14, x, y, 100)
  halo.addColorStop(0, '#fff5b678')
  halo.addColorStop(1, '#fff1ac00')
  disk(c, x, y, 100, halo)
  disk(c, x, y, 19, sun)
  shape(c, '#20395877', [
    [0, 100],
    [44, 105],
    [111, 78],
    [140, 90],
    [210, 137],
    [267, 129],
    [350, 166],
    [0, 166],
  ])
  shape(c, '#23364c88', [
    [660, 91],
    [590, 126],
    [551, 120],
    [484, 166],
    [660, 166],
  ])
  c.fillStyle = gradient(c, 166, 64, [mid, top, '#163653'])
  c.fillRect(0, 166, 660, 64)
  for (let i = 0; i < 24; i++) {
    c.fillStyle = i % 3 ? sun : '#ffffff73'
    const width = 6 + (1 + Math.cos(i * 17)) * (24 - i * 0.7)
    c.fillRect(x - width / 2 + Math.sin(i * 9) * 9, 166 + i * 2.6, width, 1.4)
  }
  for (let i = 0; i < 54; i++) {
    c.fillStyle = '#fff7ce55'
    c.fillRect((i * 109) % 660, 171 + ((i * 13) % 58), 6 + (i % 19), 1)
  }
  shape(c, '#142e42', [
    [0, 136],
    [59, 141],
    [118, 166],
    [185, 180],
    [217, 198],
    [0, 218],
  ])
  shape(c, '#142e42', [
    [660, 143],
    [602, 152],
    [557, 180],
    [515, 190],
    [660, 207],
  ])
  // Lighthouse on the western headland.
  shape(c, '#ffedd0', [
    [57, 144],
    [65, 82],
    [80, 82],
    [88, 154],
  ])
  shape(c, '#c66842', [
    [62, 108],
    [83, 108],
    [84, 119],
    [60, 119],
  ])
  c.fillStyle = '#162f42'
  c.fillRect(59, 80, 27, 5)
  c.fillRect(64, 66, 17, 14)
  shape(c, '#162f42', [
    [59, 67],
    [72, 56],
    [86, 67],
  ])
  c.fillStyle = '#ffe8a0'
  c.fillRect(67, 68, 11, 10)
  shape(c, '#162f42', [
    [269, 189],
    [311, 189],
    [303, 195],
    [276, 195],
  ])
  shape(c, '#ffedd0', [
    [289, 150],
    [289, 186],
    [270, 186],
  ])
  shape(c, '#ffd28b', [
    [292, 159],
    [292, 186],
    [306, 186],
  ])
}

function spectrum(c, value, { peak }) {
  const x = (nm) => 26 + nm * 0.38
  const band = c.createLinearGradient(x(380), 0, x(780), 0)
  ;['#a483ff', '#458fff', '#31d7af', '#ffdc63', '#fb9542', '#e2594c'].forEach((color, i) =>
    band.addColorStop(i / 5, color),
  )
  c.fillStyle = band
  c.fillRect(x(380), 188, x(780) - x(380), 7)
  c.globalAlpha = 0.15
  c.fillRect(x(380), 21, x(780) - x(380), 167)
  c.globalAlpha = 1
  c.strokeStyle = '#fce1a2'
  c.lineWidth = 3
  c.beginPath()
  for (let n = 10; n <= 1600; n += 5) {
    const relative =
      ((peak / n) ** 5 * Math.expm1(14387800 / (peak * value))) / Math.expm1(14387800 / (n * value))
    c.lineTo(x(n), 188 - 150 * relative)
  }
  c.stroke()
  disk(c, x(peak), 38, 6, 'white')
  c.fillStyle = '#d6e1ec'
  c.font = '18px sans-serif'
  for (const n of [200, 600, 1000, 1400]) c.fillText(n + ' nm', x(n) - 32, 218)
}

function photoelectric(c, value, { emitted }) {
  const color = 'hsl(' + Math.max(0, 270 - (value - 400) * 1.08) + ', 95%, 65%)'
  c.fillStyle = gradient(c, 171, 40, ['#d4e6e9', '#5a7b8c'])
  c.fillRect(65, 171, 530, 40)
  for (const x of [260, 330, 400]) {
    c.strokeStyle = color
    c.lineWidth = 3
    c.beginPath()
    for (let y = 0; y < 140; y++) c.lineTo(x - 107 + y * 0.76, 32 + y + Math.sin((y * 180) / value) * 7)
    c.stroke()
    disk(c, x, 171, 6, color)
    if (emitted) {
      c.strokeStyle = '#aef8fc75'
      c.beginPath()
      c.moveTo(x, 171)
      c.lineTo(x + 86, 52)
      c.stroke()
      disk(c, x + 86, 52, 10, '#aef8fc')
      c.fillStyle = '#103044'
      c.fillRect(x + 81, 51, 10, 2)
    }
  }
}

export function museumSection(entry) {
  const kind = experimentFor(entry)
  if (!kind) return null
  const [title, label, min, max, step, start, unit, presets] = experiments[kind]
  const section = document.createElement('section')
  section.className = 'museum-lab'
  section.setAttribute('aria-label', title)
  section.innerHTML =
    '<div class="folio">互动实验 · 示意模型</div><h2>' +
    title +
    '</h2><canvas width="1320" height="460" aria-hidden="true"></canvas><label>' +
    label +
    '<span class="museum-value"></span><input type="range" aria-label="' +
    label +
    '" min="' +
    min +
    '" max="' +
    max +
    '" step="' +
    step +
    '" value="' +
    start +
    '"></label><div class="museum-steps"></div><strong></strong><p></p>'
  const c = section.querySelector('canvas').getContext('2d')
  if (!c) return null
  c.scale(2, 2)
  const input = section.querySelector('input')
  const buttons = section.querySelector('.museum-steps')
  function update() {
    const value = Number(input.value)
    const state = observation(kind, value)
    c.fillStyle = '#082338'
    c.fillRect(0, 0, 660, 230)
    const draw = { orbit, pendulum, buoyancy, sky, heat: spectrum, light: photoelectric }[kind]
    draw(c, value, state)
    section.querySelector('.museum-value').textContent = value + unit
    input.setAttribute('aria-valuetext', value + unit + '，' + state.label)
    section.querySelector('strong').textContent = state.label
    section.querySelector('p').textContent = state.explanation
    presets.forEach(([n], i) => buttons.children[i].setAttribute('aria-pressed', n === value))
  }
  for (const [v, text] of presets) {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = text
    button.onclick = () => {
      input.value = v
      update()
    }
    buttons.append(button)
  }
  input.oninput = update
  update()
  return section
}

export function museumTitle(entry) {
  return (
    {
      orbit: '行星轨道',
      pendulum: '单摆周期',
      buoyancy: '浮力实验',
      sky: '天空散射',
      heat: '黑体辐射',
      light: '光电效应',
    }[experimentFor(entry)] ?? null
  )
}
