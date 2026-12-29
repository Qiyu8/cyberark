import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { parts, chapters } from './thinking/chapters.js'
const root = new URL('./thinking/', import.meta.url)
const json = (path) => JSON.parse(readFileSync(new URL(path, root), 'utf8'))
test('每部三个独立思维实验，客观题有有效答案，开放题不判对错', () => {
  assert.equal(parts.length, 5)
  assert.equal(chapters.length, parts.length * 3)
  assert.equal(new Set(chapters.map((c) => c.scene)).size, chapters.length)
  assert.ok(chapters.some((c) => c.key === null))
  for (const c of chapters) {
    assert.ok(c.options.length >= 2)
    assert.ok(c.key === null || c.options[c.key])
    assert.ok([c.title, c.q, c.prompt, c.answer, ...c.lines, c.sign, c.reveal].every(Boolean))
  }
})
test('题面和解析面都有对应的本地中文旁白与段落时间', () => {
  const script = json('narration.json')
  const { pages } = json('assets/audio/manifest.json')
  assert.equal(pages.length, chapters.length * 2)
  assert.equal(script.length, pages.length)
  assert.equal(new Set(pages.map((p) => p.file)).size, pages.length)
  pages.forEach(({ page, file, durationSec, paraStartsSec }, n) => {
    const c = chapters[Math.floor(n / 2)]
    const lines = n % 2 ? c.lines : [c.q, c.prompt]
    assert.equal(page, n + 1)
    assert.equal(script[n].page, page)
    if (n >= 2) {
      assert.equal(script[n].spoken_title, n % 2 ? c.answer : c.title)
      assert.deepEqual(script[n].paragraphs, lines)
    }
    assert.ok(statSync(new URL(file, root)).size > 10000)
    assert.equal(paraStartsSec.length, lines.length)
    assert.ok(paraStartsSec.every((t, i) => t > (paraStartsSec[i - 1] ?? -1) && t < durationSec))
  })
})
