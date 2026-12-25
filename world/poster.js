// Only the three public entries and an explicitly selected title leave the editor.
export function posterData(route, wall, includeTitle = false) {
  const title = includeTitle ? wall.title : '我的巴黎艺术展'
  const entries = wall.items.map((id) => {
    const { kind, name } = route.byId.get(id)
    return { kind, name }
  })
  const source = '赛博方舟 · 文明群岛 / 巴黎艺术之旅'
  return {
    title,
    entries,
    source,
    text: [
      title,
      ...entries.map(({ name, kind }, i) => '0' + (i + 1) + '　' + name + ' · ' + kind),
      source,
    ].join('\n'),
  }
}

// Original geometric artwork. No third-party image or URL is embedded.
export function drawPoster(canvas, { title, entries, source }) {
  canvas.width = 1080
  canvas.height = 1440
  const ctx = canvas.getContext('2d')
  const gold = '#f1ca88',
    cream = '#fff3da',
    ink = '#102b41'
  const bg = ctx.createLinearGradient(0, 0, 1080, 1440)
  bg.addColorStop(0, '#112439')
  bg.addColorStop(0.55, '#18505a')
  bg.addColorStop(1, '#0c2036')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 1080, 1440)
  ctx.strokeStyle = gold
  ctx.lineWidth = 2
  ctx.strokeRect(38, 38, 1004, 1364)
  ctx.strokeRect(48, 48, 984, 1344)
  function label(value, x, y, size, color = gold, align = 'center', maxWidth = 870) {
    ctx.font = 'bold ' + size + 'px Georgia, "Songti SC", SimSun, serif'
    ctx.textAlign = align
    ctx.fillStyle = color
    ctx.fillText(value, x, y, maxWidth)
  }
  function line(...points) {
    ctx.beginPath()
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
    ctx.stroke()
  }
  label('C Y B E R   A R K      /      P A R I S', 540, 130, 30)
  // A rising sun seen through an arcade above a glass pyramid.
  for (let i = 0; i < 5; i++) {
    const x = 192 + i * 174
    ctx.beginPath()
    ctx.moveTo(x - 80, 523)
    ctx.lineTo(x - 80, 320)
    ctx.arc(x, 320, 80, Math.PI, 2 * Math.PI)
    ctx.lineTo(x + 80, 523)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.arc(540, 330, 59, 0, Math.PI * 2)
  ctx.fillStyle = gold
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(166, 534)
  ctx.lineTo(540, 362)
  ctx.lineTo(914, 534)
  ctx.closePath()
  ctx.fillStyle = ink
  ctx.fill()
  ctx.stroke()
  for (let i = 1; i < 9; i++) {
    const t = i / 9
    line([166 + 374 * t, 534 - 172 * t], [166 + 748 * t, 534])
    line([914 - 374 * t, 534 - 172 * t], [914 - 748 * t, 534])
  }
  line([110, 534], [970, 534])
  const chars = Array.from(title)
  const lines =
    chars.length <= 12
      ? [title]
      : [
          chars.slice(0, Math.ceil(chars.length / 2)).join(''),
          chars.slice(Math.ceil(chars.length / 2)).join(''),
        ]
  lines.forEach((s, i) =>
    label(s, 540, lines.length === 1 ? 705 : 652 + i * 84, lines.length === 1 ? 86 : 68, cream),
  )
  label('三 件 藏 品     /     私 人 策 展', 540, 818, 30)
  entries.forEach(({ name, kind }, i) => {
    const y = 950 + i * 130
    line([116, y - 74], [964, y - 74])
    label('0' + (i + 1), 170, y + 8, 43)
    label(name, 258, y + 8, 52, cream, 'left', 488)
    label(kind, 922, y + 5, 32, gold, 'right')
  })
  line([116, 1266], [964, 1266])
  label(source, 540, 1342, 31)
}
