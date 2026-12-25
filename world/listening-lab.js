// Hand-entered melodic reductions. Each number is a MIDI pitch, "-" sustains the
// preceding note for another subdivision. Polyphonic lines share the same clock.
const pieces = [
  [
    '致爱丽丝',
    '贝多芬',
    '09054caf3f25ec14',
    0.205,
    '76 75 76 75 76 71 74 72 69 - - - 60 64 69 71 - - 64 68 71 72 - - 64 76 75 76 75 76 71 74 72 69 - - - 60 64 69 71 - - 64 72 71 69 - - - - -',
    '留意开场两个紧邻的音。它们反复摇摆之后，旋律才跳下去，落在较低的长音上。',
  ],
  [
    'D 大调卡农',
    '帕赫贝尔',
    '00c3199f59974382',
    0.55,
    '78 - 76 - 74 - 73 - 71 - 69 - 71 - 73 - 74 - 73 - 71 - 69 - 67 - 66 - 67 - 64 - 62 66 69 67 66 62 66 64 62 59 62 69 67 71 69 67',
    '低音每八个音回到起点。听第二个声部怎样晚一轮进入，重复前面听过的旋律。',
    '50 - 45 - 47 - 42 - 43 - 38 - 43 - 45 - '.repeat(3),
    '0 - - - - - - - - - - - - - - - 78 - 76 - 74 - 73 - 71 - 69 - 71 - 73 - 74 - 73 - 71 - 69 - 67 - 66 - 67 - 64 -',
  ],
  [
    '月光奏鸣曲',
    '贝多芬',
    '1034af0086586bb2',
    0.36,
    '56 61 64 '.repeat(8) +
      '57 61 64 '.repeat(2) +
      '57 62 66 '.repeat(2) +
      '56 60 66 56 61 64 56 61 63 54 60 63',
    '第一乐章开头，右手每组三个音，左手缓慢下行。试着在连续的三连音之下单独跟住低音。',
    '37 - - - - - - - - - - - 35 - - - - - - - - - - - 33 - - - - - 30 - - - - - 32 - - - - - 32 - - - - -',
  ],
  [
    '欢乐颂',
    '贝多芬 · 第九交响曲第四乐章',
    '172f4fe8fe83d30e',
    0.24,
    '66 - 66 - 67 - 69 - 69 - 67 - 66 - 64 - 62 - 62 - 64 - 66 - 66 - - 64 64 - - - 66 - 66 - 67 - 69 - 69 - 67 - 66 - 64 - 62 - 62 - 64 - 66 - 64 - - 62 62 - - -',
    '前后两句都从两个相同的音开始。第一句结尾像在提问，第二句又是如何回答的？',
  ],
  [
    '小星星变奏曲',
    '莫扎特',
    '3554d62479c38445',
    0.435,
    '60 60 67 67 69 69 67 - 65 65 64 64 62 62 60 - 67 67 65 65 64 64 62 - 67 67 65 65 64 64 62 - 60 60 67 67 69 69 67 - 65 65 64 64 62 62 60 -',
    '先记住这里的主题。中段同一句旋律重复两次，随后开头的大跳再次出现。听完整变奏曲时，试着在装饰音里寻找它。',
  ],
  [
    'C 大调前奏曲',
    '巴赫',
    '97e53c4987f47ba7',
    0.178,
    [
      '60 64 67 72 76 67 72 76 ',
      '60 62 69 74 77 69 74 77 ',
      '59 62 67 74 77 67 74 77 ',
      '60 64 67 72 76 67 72 76 ',
      '60 64 69 76 81 69 76 81 ',
      '60 62 66 69 74 66 69 74 ',
      '59 62 67 74 79 67 74 79 ',
    ]
      .map((x) => x.repeat(2))
      .join(''),
    '每八个音构成一组。同一组先重复一次，再换一组音。第一次只听最高音，第二次留心每组最初的低音。',
  ],
  [
    '土耳其进行曲',
    '莫扎特',
    '75af1d70905a9c6f',
    0.148,
    '71 69 68 69 72 - - - 74 72 71 72 76 - - - 77 76 75 76 83 81 80 81 83 81 80 81 84 - - - 81 - 84 - 83 - 81 - 79 - 81 - 83 - 81 - 79 - 77 - 76 - 74 - 72 - - -',
    '开头四个短音像绕了一个小圈，然后跳上较高的长音。数一数，这个小圈在哪几个音区出现过？',
  ],
  [
    '天鹅湖',
    '柴可夫斯基',
    '12c6975ff5ba6c57',
    0.34,
    '66 - - - 71 73 74 76 78 - - 74 78 - - 74 78 - - 71 74 71 67 74 71 - - - - - - - 66 - - - 71 73 74 76 78 - - 74 78 - - 74 78 - - 71 74 71 67 74 71 - - - - - - -',
    '天鹅主题从一个延长的音开始，随即逐级上行。第二次听时，试着跟着反复回到高处的几个音轻轻哼唱。',
  ],
  [
    'G 大调小步舞曲',
    '佩措尔德',
    '952f3b58a7dff9ff',
    0.284,
    '74 - 67 69 71 72 74 - 67 - 67 - 76 - 72 74 76 78 79 - 67 - 67 - 72 - 74 72 71 69 71 - 72 71 69 67 66 - 67 69 71 67 71 - 69 - - -',
    '跟着音乐数“一、二、三”。有时一拍里装下两个音，有时一个音占了整拍，脚下的舞步却一直保持三拍。',
  ],
]
const aliases = [
  'c12486ad5610a45c',
  'a527945612fb7a57 cb5b0bbb97eedee3 4d32651426fb15d3',
  '0246e94c108c0f0f 22ba9078547f33e3 3f2b967395fc650f',
  '',
  '',
  '',
  '561d86228bdd512f',
  'f5fd4ca31c662c8b 4cc7ecf9730702a0 3bd428f423d5ee6f',
  '7464a61f8f262347',
]
function find(entry) {
  const id = entry.key?.replace(/^item-/, '')
  if (!id) return -1
  return pieces.findIndex((p, i) => p[2] === id || aliases[i].split(' ').includes(id))
}
export function labTitle(entry) {
  return find(entry) >= 0 ? '音乐试听' : null
}

export function pieceTitle(entry) {
  return pieces[find(entry)]?.[0]
}

export function arrangement(entry) {
  const piece = pieces[find(entry)]
  if (!piece) return null
  const [title, composer, , step, melody, hint, ...backing] = piece
  const lines = [melody, ...backing].map((line) => line.trim().split(/\s+/))
  const notes = []
  for (const [part, line] of lines.entries()) {
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '-' || line[i] === '0') continue
      let end = i + 1
      while (line[end] === '-') end++
      notes.push({ pitch: Number(line[i]), start: i * step, hold: (end - i) * step, part })
    }
  }
  return { title, composer, hint, notes, duration: lines[0].length * step + 0.42 }
}

// Render into one short mono buffer. No remote recording or autoplay.
export function renderSamples({ notes, duration }, rate = 24000) {
  const out = new Float32Array(Math.ceil(duration * rate))
  for (const { pitch, start, hold, part } of notes) {
    const omega = (2 * Math.PI * 440 * 2 ** ((pitch - 69) / 12)) / rate
    const offset = Math.round(start * rate)
    const end = Math.min(out.length - offset, Math.ceil((hold + 0.42) * rate))
    for (let i = 0; i < end; i++) {
      const t = i / rate,
        w = i * omega
      const env = Math.min(t / 0.009, 1) * Math.exp(-1.65 * t - 14 * Math.max(0, t - hold))
      const tone = Math.sin(w) + 0.29 * Math.sin(2 * w) + 0.15 * Math.sin(3.002 * w) * Math.exp(-5 * t)
      out[offset + i] += tone * env * (part ? 0.075 : 0.145)
    }
  }
  return out
}

let context
function clock(time) {
  return '0:' + String(Math.floor(time)).padStart(2, '0')
}
export function labSection(entry, markdown, catalog, onVisit) {
  const score = arrangement(entry)
  if (!score) return null
  const section = document.createElement('section')
  section.className = 'listening-lab'
  section.setAttribute('aria-label', '音乐试听')
  section.innerHTML =
    '<div>♪　听音室　·　合成琴音节选</div><h2></h2><small></small><div class="listening-score" aria-hidden="true"></div><div class="listening-controls"><button type="button">播放</button><input type="range" min="0" step="0.01" value="0" aria-label="试听进度"><span></span></div><p></p>'
  section.querySelector('h2').textContent = score.title
  section.querySelector('small').textContent = score.composer + '　·　主题简编'
  const tip = section.querySelector('p')
  tip.textContent = score.hint
  const bars = section.querySelector('.listening-score')
  const cursor = document.createElement('b')
  bars.append(cursor)
  const max = Math.max(...score.notes.map((n) => n.pitch)),
    min = Math.min(...score.notes.map((n) => n.pitch))
  for (const note of score.notes) {
    const node = document.createElement('i')
    node.style.left = (note.start / score.duration) * 100 + '%'
    node.style.bottom = 6 + ((note.pitch - min) / (max - min)) * 84 + '%'
    node.style.width = (note.hold / score.duration) * 96 + '%'
    if (note.part) node.className = 'accompaniment'
    bars.append(node)
  }
  const btn = section.querySelector('button'),
    seek = section.querySelector('input'),
    time = section.querySelector('span')
  seek.max = String(score.duration)
  let source,
    buffer,
    epoch,
    frame,
    position = 0
  function display() {
    seek.value = String(position)
    cursor.style.left = (position / score.duration) * 100 + '%'
    time.textContent = clock(position) + ' / ' + clock(score.duration)
    seek.setAttribute('aria-valuetext', time.textContent)
  }
  function emit(playing) {
    if (playing) document.addEventListener('visibilitychange', pause)
    else document.removeEventListener('visibilitychange', pause)
    btn.textContent = playing ? '暂停' : '播放'
    section.dispatchEvent(new CustomEvent('ark-preview', { bubbles: true, detail: { playing } }))
  }
  function release() {
    cancelAnimationFrame(frame)
    if (!source) return
    source.onended = null
    source.stop()
    source.disconnect()
    source = null
  }
  function pause() {
    if (!source) return
    position = Math.min(score.duration, context.currentTime - epoch)
    release()
    display()
    emit(false)
  }
  function tick() {
    position = Math.min(score.duration, context.currentTime - epoch)
    display()
    frame = requestAnimationFrame(tick)
  }
  function start() {
    try {
      context ??= new AudioContext()
      if (!buffer) {
        const samples = renderSamples(score)
        buffer = context.createBuffer(1, samples.length, 24000)
        buffer.copyToChannel(samples, 0)
      }
      if (position >= score.duration) position = 0
      source = context.createBufferSource()
      source.buffer = buffer
      source.connect(context.destination)
      source.onended = () => {
        pause()
        position = 0
        display()
      }
      epoch = context.currentTime - position
      source.start(0, position)
      emit(true)
      tick()
      context.resume().catch(fail)
    } catch {
      fail()
    }
  }
  function fail() {
    pause()
    tip.textContent = '试听暂时不可用，请检查浏览器声音权限后重试。'
  }
  btn.onclick = () => (source ? pause() : start())
  seek.oninput = () => {
    const restart = !!source
    release()
    position = Number(seek.value)
    display()
    if (restart) start()
  }
  section.stopPlayback = pause
  display()
  if (catalog && onVisit) {
    const next = pieces[(find(entry) + 1) % pieces.length]
    const target = catalog.byKey.get('item-' + next[2])
    if (target) {
      const link = document.createElement('button')
      link.type = 'button'
      link.textContent = '下一首 · ' + next[0] + '  →'
      link.onclick = () => {
        pause()
        onVisit(target)
      }
      section.append(link)
    }
  }
  return section
}
