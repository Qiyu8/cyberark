import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { bookName, labTitle, labSection } from './literature-lab.js'
const catalog = createCatalog(
  JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url))),
)
test('literature features match only intended editions', () => {
  const entries = catalog.all.filter(labTitle)
  console.log({ literature: entries.length })
  assert.equal(new Set(entries.map(bookName)).size, 42)
  assert.equal(bookName(catalog.byKey.get('item-34d6298349f40284')), '李白诗选')
  assert.equal(bookName(catalog.byKey.get('item-f6012b8bd1f6116d')), '红楼梦')
  assert.equal(labTitle({ name: '小王子立体书版', cat: 'literature' }), null)
  assert.equal(labSection({ name: '小王子', cat: 'entertainment' }), null)
})
test('reading both perspectives unlocks a note and a paired work', (t) => {
  const make = () => ({
    setAttribute() {},
    append(el) {
      this.link = el
    },
  })
  const buttons = [make(), make()],
    note = make(),
    text = make(),
    status = make()
  globalThis.document = {
    createElement: () => ({
      ...make(),
      querySelectorAll: () => buttons,
      querySelector: (s) => ({ '.lit-note': note, '.lit-paper p': text, '.lit-paper small': status })[s],
    }),
  }
  t.after(() => delete globalThis.document)
  for (const entry of catalog.all.filter(labTitle)) {
    let target
    note.link = null
    labSection(entry, '', catalog, (e) => (target = e))
    buttons[1].onclick()
    buttons[1].onclick()
    assert.ok(note.hidden)
    const original = text.textContent
    buttons[0].onclick()
    assert.notEqual(text.textContent, original)
    assert.equal(note.hidden, false)
    note.link.onclick()
    assert.ok(bookName(target) && bookName(target) !== bookName(entry))
  }
})
