import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createCatalog } from './districts.js'
import { normalize } from './challenge.js'
const data = JSON.parse(readFileSync(new URL('../data/world-catalog.json', import.meta.url)))
const catalog = createCatalog(data)
test('all three Munger editions use different cases and rotate through all three', () => {
  const entries = catalog.all.filter((e) => e.name.includes('穷查理宝典'))
  assert.equal(entries.length, 3)
  assert.equal(new Set(entries.map((e) => catalog.challenge(e).question)).size, 3)
  for (const e of entries) {
    const quiz = [0, 1, 2].map((i) => catalog.challenge(e, i))
    assert.equal(new Set(quiz.map((q) => q.question)).size, 3)
    for (const q of quiz) {
      assert.ok(q.scenario && q.explanation && q.hint)
      assert.doesNotMatch(q.question, /作者|榜单/)
    }
  }
})
test('no cross-list padding, title leaks or spelling-only alternatives', () => {
  const sample = createCatalog([
    [
      'literature',
      '文学',
      'novels',
      '小说',
      [
        ['甲书', 'a.md', 'aaaa01', ['作者', '查理·芒格 (Charlie Munger)']],
        ['乙书', 'b.md', 'aaaa02', ['作者', '查理·芒格（Charles T. Munger）']],
        ['丙书 - 王小波', 'c.md', 'aaaa03', ['作者', '王小波']],
      ],
    ],
    ['literature', '文学', 'poetry', '诗歌', [['丁书', 'd.md', 'aaaa04', ['作者', '白居易']]]],
  ])
  for (const e of sample.all) assert.equal(sample.challenge(e), null)
})
test('catalog-wide normalized options and prompts', (t) => {
  let total = 0
  for (const e of catalog.all) {
    const q = catalog.challenge(e)
    if (!q) continue
    total++
    const choices = q.choices.map(normalize)
    assert.equal(new Set(choices).size, 3, e.name)
    assert.doesNotMatch(q.question, /哪份榜单/)
    if (!q.scenario) {
      assert.ok(!normalize(e.name + e.subName).includes(choices[q.answer]), e.name)
      assert.ok(q.feedback.every((hint, i) => i === q.answer || hint))
    }
  }
  t.diagnostic('quiz ' + total + ', reading ' + (catalog.all.length - total))
})
