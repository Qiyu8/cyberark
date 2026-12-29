import { edition, styles } from './editions.js'
import { readings } from './works.js'
import { bookUrl } from './launch.js'
const $ = (s) => document.querySelector(s)
export const titles = [...readings.keys()]
export const key = (n) => 'ark.picture.v1.' + n
export function state(n) {
  try {
    return JSON.parse(localStorage.getItem(key(n))) || {}
  } catch {
    return {}
  }
}
export const add = (to, text, fn) => {
  const btn = document.createElement('button')
  btn.textContent = text
  btn.onclick = fn
  to.append(btn)
  return btn
}

export function shelf(name, menu, dismiss) {
  menu.hidden = false
  menu.classList.add('library')
  for (const e of document.querySelectorAll('header,article,footer')) e.inert = true
  $('aside h2').textContent = '文学书架'
  $('aside span').textContent = '选一本书，接着上次的位置读'
  $('nav').replaceChildren()
  menu.querySelector('.filters')?.remove()
  const filters = document.createElement('div')
  filters.className = 'filters'
  $('nav').before(filters)
  for (const [k, v] of Object.entries({ all: '全部', ...styles, experiment: '立体实验' })) {
    const filter = add(filters, v, () => {
      for (const b of filters.children) b.setAttribute('aria-pressed', String(filter === b))
      for (const book of $('nav').children) book.hidden = k !== 'all' && book.dataset.style !== k
    })
    filter.setAttribute('aria-pressed', String(k === 'all'))
  }

  let count = 0
  for (const title of [...titles, '思考，快与慢']) {
    const yes = title === '思考，快与慢' ? false : state(title).complete
    if (yes) count++
    const btn = add(
      $('nav'),
      title + (yes ? ' ✓' : ''),
      title === name ? dismiss : () => location.replace(bookUrl(title)),
    )
    const idx = titles.indexOf(title)
    btn.dataset.style = idx < 0 ? 'experiment' : edition(idx).style
    btn.title = styles[btn.dataset.style] || '立体实验'
    btn.setAttribute('aria-current', String(title === name))
  }
  $('#summary').textContent = '双视角赏读　' + count + ' / 42　　·　　思维实验另存进度'
  $('#resume').focus()
}
