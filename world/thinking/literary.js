import { plate, loadPlate } from './plate.js'
import { styles } from './editions.js'
import { shelf, add, key, state, titles } from './shelf.js'
import { setScene } from './stage.js'
import { turn, controls } from './turn.js'
import { readings } from './works.js'
import { vignettes } from './vignettes.js'
import { diorama } from './diorama.js'
import { bookUrl } from './launch.js'
const $ = (s) => document.querySelector(s),
  audio = $('audio'),
  menu = $('aside')
const name = new URLSearchParams(location.search).get('work')
if (!readings.has(name)) throw new Error('未找到这部作品')
const [question, a, first, b, second, technique, prompt, next] = readings.get(name)
const [scene, opening] = vignettes[name],
  id = titles.indexOf(name)
const sheet = await loadPlate(id).catch(() => null)
const saved = state(name)
let page = [1, 2, 3].includes(saved.page) ? saved.page : 0,
  reverse = !!saved.reverse,
  complete = !!saved.complete
const physical = () => (reverse && page > 0 && page < 3 ? 3 - page : page)
let busy = false,
  enabled = false,
  resume = false
const ruby = {
  黛: 'dài',
  锦囊: 'jǐn náng',
  锄: 'chú',
  葬: 'zàng',
  瓣: 'bàn',
  屡: 'lǚ',
  僧: 'sēng',
  诃: 'hē',
  矛: 'máo',
  懿: 'yì',
  诸葛: 'zhū gě',
  冈: 'gāng',
  衙: 'yá',
  渔: 'yú',
  鲨: 'shā',
  舷: 'xián',
  帘: 'lián',
  栅栏: 'zhà lan',
  烛: 'zhú',
  窥: 'kuī',
  寂: 'jì',
  驼: 'tuó',
  浸: 'jìn',
  屑: 'xiè',
  舌: 'shé',
  峦: 'luán',
  猿: 'yuán',
  苔: 'tái',
  鹿柴: 'lù zhài',
  蒹葭: 'jiān jiā',
  迢迢: 'tiáo tiáo',
  杖: 'zhàng',
  桅: 'wéi',
  褪: 'tuì',
  犹豫: 'yóu yù',
  绵: 'mián',
  惩罚: 'chéng fá',
  谎: 'huǎng',
  瞒: 'mán',
  蛛: 'zhū',
  翡翠: 'fěi cuì',
  巫: 'wū',
  瞩: 'zhǔ',
  衔: 'xián',
  鸿: 'hóng',
  宴: 'yàn',
  佩: 'pèi',
  赎: 'shú',
  蓬: 'péng',
  曙: 'shǔ',
  眺: 'tiào',
  喀: 'kā',
  琉: 'liú',
  帐篷: 'zhàng peng',
  寡: 'guǎ',
  瞬: 'shùn',
  挪: 'nuó',
  慌: 'huāng',
  霎: 'shà',
  棠: 'táng',
  苇: 'wěi',
  雀: 'què',
  重章: 'chóng zhāng',
  颠: 'diān',
  驳: 'bó',
  蜡: 'là',
  冉: 'rǎn',
}
const re = new RegExp(Object.keys(ruby).join('|'), 'g')
const ink = (s) => s.replace(re, (t) => '<ruby>' + t + '<rt>' + ruby[t] + '</rt></ruby>')
const manifest = await fetch('./voices/manifest.json').then((r) => r.json())
const track = () => manifest.pages[id * 4 + physical()]
const url = (n) => location.replace(bookUrl(n))
document.title = name + ' · 文学立体绘本'
$('main').classList.add('story')
$('header').childNodes.forEach((n) => {
  if (n.nodeType === 3 && n.textContent.trim()) n.textContent = name
})
$('header small').textContent = sheet ? styles[sheet.style] : '文学赏读'
if (sheet) {
  document.body.dataset.style = sheet.style
  const motes = document.createElement('div')
  motes.className = 'motes'
  motes.setAttribute('aria-hidden', 'true')
  for (let i = 0; i < 14; i++) {
    const m = document.createElement('i')
    m.style.cssText =
      'left:' +
      ((i * 41 + 7) % 99) +
      '%;animation-delay:-' +
      i * 3.73 +
      's;animation-duration:' +
      (10 + (i % 6) * 2) +
      's'
    motes.append(m)
  }
  $('canvas').after(motes)
}
$('#contents').textContent = '书架'
$('article').innerHTML = '<label></label><h1></h1><div id="lines"></div><div id="choices"></div>'
let theatre = false
function paintSpread() {
  setScene(id + 1, { name, scene, sheet }, physical(), sheet && !theatre ? plate : diorama)
}
if (sheet) {
  const toggle = document.createElement('button')
  toggle.id = 'theatre'
  toggle.textContent = '展开立体景'
  toggle.setAttribute('aria-pressed', 'false')
  $('#flip').before(toggle)
  toggle.onclick = () => {
    if (busy) return
    busy = true
    $('main').classList.add('turning')
    turn({
      intro: false,
      dir: theatre ? -1 : 1,
      side: physical,
      display() {
        theatre = !theatre
        toggle.textContent = theatre ? '回到插画' : '展开立体景'
        toggle.setAttribute('aria-pressed', String(theatre))
        $('main').classList.toggle('model', theatre)
        paintSpread()
      },
      done() {
        busy = false
        $('main').classList.remove('turning')
      },
    })
  }
}
function show() {
  const n = physical()
  const heading = [scene, a, b, technique][n]
  $('article label').textContent = [
    '序幕　／　走进故事',
    '视角　／　' + (page === 1 ? '一' : '二'),
    '视角　／　' + (page === 1 ? '一' : '二'),
    '尾声　／　写作赏析',
  ][n]
  $('h1').innerHTML = ink(heading)
  $('h1').style.fontSize = heading.length > 7 ? '3cqw' : '3.56cqw'
  const lines = [[opening, question], [first], [second], [prompt]][n]
  $('#lines').innerHTML = lines.map((l) => '<p>' + ink(l) + '</p>').join('')
  const buttons = $('#choices')
  buttons.replaceChildren()
  if (!page) {
    for (const [i, t] of [a, b].entries())
      add(buttons, t, () => {
        if (!busy) {
          reverse = !!i
          go(1)
        }
      })
  } else if (page === 1) add(buttons, '换个视角　·　' + (reverse ? a : b), () => go(2))
  else if (page === 2) add(buttons, '翻开赏析　·　' + technique, () => go(3))
  else {
    complete = true
    add(buttons, '延伸阅读　《' + next + '》', () => url(next))
  }
  $('canvas').setAttribute('aria-label', scene + ' · ' + heading)
  $('#progress').textContent = '0' + (page + 1) + ' / 04'
  $('#prev').disabled = page === 0
  $('#prev').textContent = '←　上一页'
  $('#flip').textContent = ['翻开故事　→', '下一页　→', '读赏析　→', '回到序幕　↺'][page]
  $('output').textContent = [
    '想先从谁的视角读起？',
    '再读另一面，解锁赏析',
    '两个视角已收集',
    '双面赏读完成　✓',
  ][page]
  audio.src = new URL(track().file, location.href).href
  $('#listen').textContent = '▶　听旁白'
  paintSpread()
  try {
    localStorage.setItem(key(name), JSON.stringify({ page, reverse, complete }))
  } catch {}
}
function play() {
  enabled = true
  audio.play().catch((e) => {
    if (e.name !== 'AbortError') {
      enabled = false
      $('#listen').textContent = '▶　重试旁白'
    }
  })
}
audio.onplay = () => ($('#listen').textContent = 'Ⅱ　暂停旁白')
audio.ontimeupdate = () => {
  const i = track().paraStartsSec.filter((t) => audio.currentTime >= t).length - 1
  document
    .querySelectorAll('#lines p')
    .forEach((p, k) => p.classList.toggle('active', !audio.paused && i === k))
}
audio.onpause = () => {
  audio.ontimeupdate()
  $('#listen').textContent = audio.ended ? '↻　重听旁白' : '▶　听旁白'
}
$('#listen').onclick = () => {
  if (busy) return
  if (audio.paused) play()
  else {
    enabled = false
    audio.pause()
  }
}
function go(to, intro = false) {
  if (busy || to < 0) return
  if (to === 4) to = 0
  busy = true
  $('main').classList.add('turning')
  audio.pause()
  turn({
    intro,
    dir: to >= page ? 1 : -1,
    display() {
      page = to
      show()
    },
    side: physical,
    done() {
      busy = false
      $('main').classList.remove('turning')
      if (enabled && !intro) play()
    },
  })
}
$('#prev').onclick = () => go(page - 1)
$('#flip').onclick = () => go(page + 1)
function dismiss() {
  menu.hidden = true
  for (const e of document.querySelectorAll('header,article,footer')) e.inert = false
  $('#contents').focus()
  if (resume) play()
}
$('#contents').onclick = () => {
  if (busy) return
  resume = !audio.paused
  audio.pause()
  shelf(name, menu, dismiss)
}
$('#resume').onclick = dismiss
controls({ menu, step: (d) => go(page + d), busy: () => busy, dismiss })
show()
go(page, true)
