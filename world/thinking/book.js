import { shelf } from './shelf.js'
import { setScene } from './stage.js'
import { turn, controls } from './turn.js'
import { chapters, parts } from './chapters.js'
const $ = (s) => document.querySelector(s),
  sections = document.querySelectorAll('section'),
  audio = $('audio'),
  menu = $('aside')
const meta = await fetch('./assets/audio/manifest.json').then((r) => r.json())
const storage = 'ark.thinking.v1',
  last = chapters.length * 2 - 1
let saved = {}
try {
  saved = JSON.parse(localStorage.getItem(storage)) || {}
} catch {}
let page = Number.isInteger(saved.page) && saved.page >= 0 && saved.page <= last ? saved.page : 0
const choices = Array.isArray(saved.choices) ? saved.choices : [],
  read = new Set(Array.isArray(saved.read) ? saved.read : [])
let busy = false,
  enabled = false,
  resumeAudio = false
const index = () => Math.floor(page / 2),
  current = () => chapters[index()],
  pad = (i) => String(i).padStart(2, '0')
function save() {
  try {
    localStorage.setItem(storage, JSON.stringify({ page, choices, read: [...read] }))
  } catch {}
}
const ruby = {
  蹦: 'bèng',
  斟酌: 'zhēn zhuó',
  锚: 'máo',
  岚: 'lán',
  寡: 'guǎ',
  聘: 'pìn',
  摊: 'tān',
  谬: 'miù',
  躁: 'zào',
  赠: 'zèng',
  卑: 'bēi',
  挨批: 'ái pī',
  厌恶: 'yàn wù',
  漏: 'lòu',
  漆: 'qī',
  扔: 'rēng',
  抛: 'pāo',
  概率: 'gài lǜ',
  糟糕: 'zāo gāo',
  蹈: 'dǎo',
  确信: 'què xìn',
  签: 'qiān',
}
const pattern = new RegExp(Object.keys(ruby).join('|'), 'g')
function ink(s) {
  return s.replace(pattern, (c) => '<ruby>' + c + '<rt>' + ruby[c] + '</rt></ruby>')
}
function update() {
  const c = current(),
    n = choices[index()],
    chosen = c.options[n]
  $('#choices').replaceChildren(
    ...c.options.map((option, i) => {
      const b = document.createElement('button')
      b.innerHTML = ink(option)
      b.setAttribute('aria-pressed', String(i === n))
      b.onclick = () => {
        if (busy) return
        choices[index()] = i
        update()
        save()
        $('#choices').children[i].focus({ preventScroll: true })
      }
      return b
    }),
  )
  $('output').textContent = chosen
    ? '你选了「' +
      chosen +
      '」' +
      (page % 2 && c.key !== null ? (c.key === n ? '　答对了！' : '　看看解析') : '')
    : page % 2
      ? '想一想，你会怎样用它？'
      : '选一选，再翻页揭晓'
}
function display() {
  const i = index(),
    c = current(),
    side = page % 2,
    s = sections[side]
  sections[1 - side].hidden = true
  s.hidden = false
  $('article').className = i === 0 ? 'first' : ''
  s.querySelector('label').innerHTML =
    i === 0
      ? side
        ? '系统 2　／　慢思考'
        : '系统 1　／　快思考'
      : parts[Math.floor(i / 3)] + '　／　' + ink(c.topic)
  s.querySelector('h1').innerHTML = ink(side ? c.answer : c.title)
  const lines = side ? c.lines : [c.q, c.prompt]
  s.querySelectorAll('p').forEach((p, k) => {
    p.classList.remove('active')
    p.innerHTML = ink(
      i ? lines[k] : lines[k].replace('。球棒', '。<br>球棒').replace(/(11 元|10 元|5 角)/g, '<b>$1</b>'),
    )
  })
  $('canvas').setAttribute('aria-label', c.scene + ' · ' + (side ? c.reveal : c.sign))
  $('#prev').disabled = page === 0
  $('#prev').textContent = side ? '← 返回题面' : '← 上一页'
  $('#progress').textContent = pad(i + 1) + ' / ' + chapters.length + '　' + (side ? '解析' : '实验')
  $('#flip').textContent = page === last ? '阅读回顾　→' : side ? '下一实验　→' : '翻页揭晓　→'
  audio.src = meta.pages[page].file
  $('#listen').textContent = '▶　听旁白'
  setScene(i, c, side)
  if (side) read.add(i)
  update()
  save()
}
function voice() {
  enabled = true
  audio.play().catch((e) => {
    if (e.name !== 'AbortError') {
      enabled = false
      $('#listen').textContent = '▶　重试旁白'
    }
  })
}
audio.ontimeupdate = () => {
  const line = meta.pages[page].paraStartsSec.filter((t) => audio.currentTime >= t).length - 1
  sections[page % 2]
    .querySelectorAll('p')
    .forEach((p, i) => p.classList.toggle('active', !audio.paused && line === i))
}
audio.onplay = () => ($('#listen').textContent = 'Ⅱ　暂停旁白')
audio.onpause = () => {
  audio.ontimeupdate()
  $('#listen').textContent = audio.ended ? '↻　重听旁白' : '▶　听旁白'
}
$('#listen').onclick = () => {
  if (busy) return
  if (audio.paused) voice()
  else {
    enabled = false
    audio.pause()
  }
}
function animate(target, intro = false) {
  if (busy || target < 0) return
  if (target > last) return contents(true)
  const dir = target >= page ? 1 : -1
  busy = true
  if (!intro) audio.pause()
  turn({
    intro,
    dir,
    display() {
      page = target
      display()
    },
    side: () => page % 2,
    done() {
      busy = false
      if (enabled && !intro) voice()
    },
  })
}
function dismiss(to = page) {
  menu.hidden = true
  for (const el of document.querySelectorAll('article,header,footer')) el.inert = false
  $('#contents').focus()
  if (to !== page) animate(to)
  else if (resumeAudio) voice()
}
function contents(end = false) {
  if (busy) return
  resumeAudio = !audio.paused
  audio.pause()
  menu.classList.remove('library')
  $('aside h2').textContent = '思考，快与慢'
  $('aside span').textContent = '互动改编　／　五部十五场实验'
  menu.hidden = false
  for (const el of document.querySelectorAll('article,header,footer')) el.inert = true
  $('nav').replaceChildren(
    ...parts.map((part, k) => {
      const row = document.createElement('div')
      row.innerHTML = '<b>' + part + '</b>'
      chapters.slice(k * 3, k * 3 + 3).forEach((c, j) => {
        const i = k * 3 + j,
          b = document.createElement('button')
        b.innerHTML = pad(i + 1) + '　' + ink(c.topic) + (read.has(i) ? '　✓' : '')
        b.setAttribute('aria-current', String(i === index()))
        b.onclick = () => dismiss(i * 2)
        row.append(b)
      })
      return row
    }),
  )
  const review = chapters.findIndex((c, i) => c.key !== null && choices[i] != null && choices[i] !== c.key)
  const next = chapters.findIndex((_, i) => !read.has(i))
  $('#summary').textContent =
    '已读 ' +
    read.size +
    ' / ' +
    chapters.length +
    '　·　' +
    (end ? '直觉给出答案后，再问一次，我漏掉了什么？' : '进度保存在本机。开放题不判对错。')
  const b = document.createElement('button')
  b.textContent = next >= 0 ? '继续未读' : review >= 0 ? '重试错题' : '从头重读'
  b.onclick = () => dismiss(2 * (next >= 0 ? next : Math.max(0, review)))
  $('#summary').append(b)
  $('#resume').focus()
}
const library = document.createElement('button')
library.textContent = '书架'
$('#contents').after(library)
library.onclick = () => {
  if (busy) return
  resumeAudio = !audio.paused
  audio.pause()
  shelf('思考，快与慢', menu, () => dismiss())
}
$('#contents').onclick = () => contents()
$('#resume').onclick = () => dismiss()
$('#flip').onclick = () => animate(page + 1)
$('#prev').onclick = () => animate(page - 1)
controls({ menu, step: (delta) => animate(page + delta), busy: () => busy, dismiss })
display()
animate(page, true)
