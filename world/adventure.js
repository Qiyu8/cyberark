export const clues = [
  {
    title: '蒙娜丽莎 Mona Lisa',
    plate: 'mona.jpg',
    seal: '手势',
    verse: '她坐在两条山路之间。所有人都在猜她的笑意，我却在她安静交叠的地方藏了一点金粉。',
    task: '轻触画中两只手交叠的位置。',
    bounds: [21, 70, 69, 94],
    hint: '留意画面下方，浅色的手背压在另一只手上。',
    note: '两只手指向不同的方向，恰好把视线留在画里。第一片金箔从袖口滑了出来。',
  },
  {
    title: '最后的晚餐 The Last Supper',
    plate: 'supper.jpg',
    seal: '透视',
    verse: '长桌边的争论还未平息。沿着天花板的两侧向深处走，所有的路都会指向同一个人。',
    task: '找出透视线汇聚处，轻触那里的人物头部。',
    bounds: [44, 29, 57, 57],
    hint: '看长桌正中央，身后有一扇明亮的窗。',
    note: '天花板和墙面的斜线把目光带到中央人物。第二片金箔就压在透视线的交点上。',
  },
  {
    title: '星夜 The Starry Night',
    plate: 'gallery-0.jpg',
    seal: '月光',
    verse: '村庄睡着了，柏树却像火焰一样向上生长。沿着蓝色的漩涡，找一弯被金光包围的月亮。',
    task: '轻触藏在光晕里的月牙。',
    bounds: [77, 0, 100, 31],
    hint: '沿天空向右上角看，最大的金色光团里有一道弧线。',
    note: '月牙周围一圈圈的短笔触让光像水波一样扩散。最后一片金箔亮了，画匣随之弹开。',
  },
]
export const initialTiles = [3, 0, 5, 6, 4, 2, 1, 8, 7]
export const solved = (tiles) => tiles.every((v, i) => v === i)
export function restore(raw) {
  const valid = Number.isInteger(raw?.step) && raw.step >= 0 && raw.step <= 3
  const step = valid ? raw.step : 0
  const tiles =
    step === 3 &&
    Array.isArray(raw.tiles) &&
    raw.tiles.length === 9 &&
    initialTiles.every((n) => raw.tiles.includes(n))
      ? raw.tiles.slice()
      : initialTiles.slice()
  return { step, tiles, active: valid && !!raw.active && !solved(tiles) }
}
export function hit({ bounds: [l, t, r, b] }, x, y) {
  return x >= l && x <= r && y >= t && y <= b
}
export function adventure({ catalog, game, open, travel, tone, save, raw, close }) {
  const el = (id) => document.getElementById(id)
  const paintings = [...catalog.byKey.values()].filter((e) => e.subName.startsWith('世界名画'))
  const works = clues.map((c) => paintings.find((e) => e.name === c.title))
  if (works.some((e) => !e)) return
  const state = restore(raw)
  const done = () => solved(state.tiles)
  const plate = (c) => 'world/plates/' + c.plate
  const label = (i) => clues[i].title.split(' ')[0]
  const heading = '失落的星光'
  function sync() {
    game.gild(works.slice(0, state.step))
  }
  function commit() {
    sync()
    save(state)
  }
  function journal() {
    if (done()) return finale()
    if (state.step === 3) return puzzle()
    const c = clues[state.step]
    const here = game.room === works[state.step].court
    open(
      heading,
      '名画馆奇遇　/　修复师的手记',
      `
    <div class="lostTriptych">${clues.map((q, i) => `<span class="${i < state.step ? 'revealed' : 'fragment'}" style="background-image:url('${plate(q)}')">${i < state.step ? '✦ ' + q.seal : '0' + (i + 1)}</span>`).join('')}</div>
    ${state.step === 0 ? '<p>昨夜，画匣里的《星夜》裂成九块。修复师把开匣的三片金箔藏进了画里，只留下一页手记。</p>' : ''}
    <div class="lostNote"><b>第 ${state.step + 1} 页　·　${c.seal}</b><br>${c.verse}</div>
    <p>世界名画 · 第 1 厅　靠近画作按 E，或点展品，再选择「查验画作」。</p>
    <button class="btn primary across" id="lostGo">${here ? '继续在厅内寻找' : '前往第一厅寻找'}</button>
    <details class="lostHelp"><summary>需要引路？</summary><button class="btn across" id="lostHint">带我去《${label(state.step)}》展台</button></details>
    ${state.active ? '<button class="btn across" id="lostPause">暂停寻画，保留进度</button>' : ''}`,
    )
    function go(hint) {
      state.active = true
      commit()
      close()
      if (hint || !here) travel(works[state.step], hint)
    }
    el('lostGo').onclick = () => go(false)
    el('lostHint').onclick = () => go(true)
    if (state.active)
      el('lostPause').onclick = () => {
        state.active = false
        commit()
        close()
      }
  }
  function attach(e) {
    if (!state.active || state.step >= 3 || e.court !== works[state.step].court || game.room !== e.court)
      return
    el('itemIntro').insertAdjacentHTML(
      'afterend',
      '<button class="btn across lostCheck" id="lostCheck">✦　查验画作 · ' +
        clues[state.step].seal +
        '</button>',
    )
    el('lostCheck').onclick = () => {
      if (e !== works[state.step]) {
        el('itemIntro').textContent = works.slice(0, state.step).includes(e)
          ? '这幅画的金箔已收好。'
          : '画框上没有金粉。再读一遍手记吧。'
        el('lostCheck').textContent = '查看修复师手记'
        el('lostCheck').onclick = journal
        return
      }
      examine()
    }
  }
  function examine() {
    const c = clues[state.step]
    open(
      '《' + label(state.step) + '》',
      '寻找金箔　/　' + c.seal,
      `
      <p id="lostTask" aria-live="polite">${c.task}</p>
      <div class="lostImage"><img id="lostPhoto" alt="${label(state.step)}" src="${plate(c)}" draggable="false"><i hidden></i></div>
      <details class="lostHelp"><summary>观察提示</summary>${c.hint}</details>`,
    )
    const photo = el('lostPhoto')
    photo.onclick = (event) => {
      const box = photo.getBoundingClientRect()
      const x = ((event.clientX - box.left) * 100) / box.width,
        y = ((event.clientY - box.top) * 100) / box.height
      const mark = photo.nextElementSibling
      mark.hidden = false
      mark.style.left = x + '%'
      mark.style.top = y + '%'
      if (!hit(c, x, y)) {
        el('lostTask').textContent = '这里没有金粉。' + c.hint
        return
      }
      photo.onclick = null
      mark.className = 'found'
      state.step++
      commit()
      tone([523, 659, 784, 1047])
      el('lostTask').innerHTML = '<b>✦ 已收集 ' + state.step + ' / 3</b>　' + c.note
      el('lostTask').insertAdjacentHTML(
        'afterend',
        '<button class="btn primary across" id="lostNext">' +
          (state.step === 3 ? '打开画匣' : '翻到下一页') +
          '</button>',
      )
      el('lostNext').onclick = journal
    }
  }
  function puzzle(replay = false) {
    const a = replay ? initialTiles.slice() : state.tiles
    open(
      '重拼星夜',
      '画匣已开启　/　最后的修复',
      `
      <p>依次点两块画片交换位置。试着接上柏树的轮廓、山脊和天空的旋涡。</p>
      <div id="lostGrid"></div>
      <details class="lostHelp"><summary>对照原画</summary><img width="100%" src="${plate(clues[2])}" alt="星夜原画"></details>`,
    )
    let selected = null
    const grid = el('lostGrid')
    function render() {
      grid.innerHTML = a
        .map(
          (n, i) =>
            `<button aria-label="画片位置 ${i + 1}" aria-pressed="false" style="background-position:${(n % 3) * 50}% ${Math.floor(n / 3) * 50}%"></button>`,
        )
        .join('')
    }
    render()
    grid.onclick = (event) => {
      const i = [...grid.children].indexOf(event.target)
      if (i < 0) return
      if (selected === null) {
        selected = i
        event.target.setAttribute('aria-pressed', 'true')
        return
      }

      ;[a[i], a[selected]] = [a[selected], a[i]]
      selected = null
      if (!replay) commit()
      if (solved(a)) {
        tone([392, 523, 659, 784, 1047])
        return finale()
      }
      tone([440, 554])
      render()
      grid.children[i].focus({ preventScroll: true })
    }
  }
  function finale() {
    open(
      '星夜修复师',
      '✦　名画馆奇遇完成　/　永久纪念章',
      `
    <div class="lostPrize">✦</div><p>金箔融进了夜空。回到第一厅，你会看到三幅画的画框边都浮起了金色微光。</p>
    <button class="btn primary across" id="lostReturn">回到《星夜》前</button>
    <button class="btn across" id="lostReplay">再拼一次</button>`,
    )
    el('lostReturn').onclick = () => {
      close()
      travel(works[2], true)
    }
    el('lostReplay').onclick = () => puzzle(true)
  }
  sync()
  return { attach, journal, progress: () => ({ step: state.step, done: done() }) }
}
