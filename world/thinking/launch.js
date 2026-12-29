import { readings } from './works.js'
import { vignettes } from './vignettes.js'
export function bookUrl(name) {
  const url = new URL('./index.html', import.meta.url)
  if (readings.has(name)) url.searchParams.set('work', name)
  return url.href
}
export const title = '3D 有声绘本'
export function openThinking(name) {
  if (document.querySelector('#thinking-book')) return
  const dialog = document.createElement('dialog'),
    frame = document.createElement('iframe')
  dialog.id = 'thinking-book'
  dialog.setAttribute('aria-label', name + ' · 互动绘本')
  dialog.style.cssText =
    'padding:0;border:0;margin:auto;background:#0c292e;width:100vw;height:100dvh;max-width:none;max-height:none;border-radius:0'
  frame.style.cssText = 'width:100%;height:100%;display:block;border:0'
  frame.title = name + ' · 立体绘本'
  frame.src = bookUrl(name)
  dialog.append(frame)
  document.body.append(dialog)
  const music = (playing) => document.dispatchEvent(new CustomEvent('ark-preview', { detail: { playing } }))
  function message(e) {
    if (e.origin === location.origin && e.source === frame.contentWindow && e.data === 'ark-thinking-close')
      dialog.close()
  }
  window.addEventListener('message', message)
  dialog.onclose = () => {
    window.removeEventListener('message', message)
    dialog.remove()
    music(false)
  }
  dialog.showModal()
  music(true)
}
export function bookSection(name) {
  const section = document.createElement('section')
  const id = [...readings.keys()].indexOf(name)
  section.className = 'literature-lab'
  section.innerHTML =
    '<div class="lit-head"><span></span><small></small></div><button class="btn across" style="display:grid;padding:0;overflow:hidden;background:#103539;color:white"><img style="width:100%;display:block;margin:0" loading="lazy"><span style="padding:10px">翻开 3D 有声绘本　→</span></button>'
  section.querySelector('.lit-head span').textContent =
    '《' + name + '》　／　' + (id < 0 ? '十五场思维实验' : vignettes[name][0])
  section.querySelector('small').textContent = id < 0 ? '互动改编' : '双视角赏读 · 含剧透'
  const img = section.querySelector('img')
  img.alt = name + '立体绘本预览'
  img.src = new URL(id < 0 ? './cover.jpg' : './covers/' + id + '.jpg?v=studio', import.meta.url).href
  section.querySelector('button').onclick = () => openThinking(name)
  return section
}
