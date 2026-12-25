const cases = [
  [
    '一次展览预约人数很多，到场的人却很少。哪种调查最符合芒格的多元思维模型？',
    [
      '用历次预约数据比较各个时段的到场率',
      '结合出行成本、预约激励和排队流程分析',
      '用问卷比较不同观众对展品的兴趣',
    ],
    1,
    '留意每种方案使用了多少种不同的解释。',
    '出行成本、激励机制和排队流程分别提供了经济学、心理学和工程学视角。其他两种方法也有用，但各自只检验了一类解释。',
  ],
  [
    '一座新博物馆准备开馆。按芒格的逆向思维，团队应该先讨论哪个问题？',
    [
      '哪些失误最可能让人第一次来就不想再来？',
      '哪些展品最有可能吸引回头客？',
      '最受欢迎的博物馆有哪些共同做法？',
    ],
    0,
    '试着从希望避免的结果倒推原因。',
    '逆向思维先设想失败，再找出可以提前消除的原因。研究回头客和成功案例都是从目标正面出发。',
  ],
  [
    '一家书店只按售出的会员卡数奖励店员。办卡量上升，投诉也增多。按书中对激励的讨论，最应优先核查什么？',
    ['客流增长是否让结账等待时间变长', '会员折扣是否比附近的书店更少', '店员是否为多办卡而淡化使用限制'],
    2,
    '哪条假设能把奖励规则与顾客的体验直接联系起来？',
    '只奖励办卡数量，可能让店员忽略顾客是否理解限制。排队和折扣也会造成投诉，但没有直接解释奖励怎样改变了店员的行为。',
  ],
]
const editions = ['item-34e08cae34bdc8e4', 'item-50f4a16ba6b146f5', 'item-c302ea5080ee13d7']

export const normalize = (value) =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/\([^()]*\)/g, '')
    .replace(/[^\p{L}\p{N}]/gu, '')
function overlaps(a, b) {
  return a.includes(b) || b.includes(a)
}
function format(value) {
  return value.replace(/\s*[（(][A-Za-zÀ-ž][^()（）]*[)）]/g, '').trim()
}
export function challenge(item, round = 0) {
  const edition = editions.indexOf(item.key)
  if (edition >= 0) {
    const [question, choices, answer, hint, explanation] = cases[(edition + round) % cases.length]
    return { question, choices, answer, hint, explanation, scenario: true }
  }
  const seed = parseInt(item.key.slice(-6), 16) + round
  const heading = normalize(item.name + ' ' + item.subName)
  const options = []
  for (const [field, raw] of item.fields) {
    const value = format(raw),
      key = normalize(value)
    if (!valid(value) || heading.includes(key)) continue
    const pool = new Map()
    for (const peer of item.court.group.items) {
      if (peer === item || normalize(peer.name) === normalize(item.name)) continue
      const pair = peer.fields.find((f) => f[0] === field)
      if (!pair) continue
      const other = format(pair[1]),
        id = normalize(other)
      if (!valid(other) || pool.has(id) || heading.includes(id) || overlaps(id, key)) continue
      if (/\p{Script=Han}/u.test(value) !== /\p{Script=Han}/u.test(other)) continue
      if (field.endsWith('年份')) {
        if (
          !/^\d{4}年?$/.test(value) ||
          !/^\d{4}年?$/.test(other) ||
          Math.abs(parseInt(other) - parseInt(value)) > 50
        )
          continue
        if (parseInt(other) === parseInt(value)) continue
      }
      if (Math.max(value.length, other.length) > 2 * Math.min(value.length, other.length) + 2) continue
      pool.set(id, { label: other, source: peer.name })
    }
    const peers = [...pool.values()].sort(
      (a, b) => Math.abs(a.label.length - value.length) - Math.abs(b.label.length - value.length),
    )
    if (peers.length < 2) continue
    const first = peers.splice(seed % Math.min(6, peers.length), 1)[0]
    const second = peers.find((x) => !overlaps(normalize(first.label), normalize(x.label)))
    if (!second) continue
    const choices = [first.label, second.label],
      answer = seed % 3
    choices.splice(answer, 0, value)
    const prompts = {
      导演: '这部作品由谁执导？',
      代表作: '哪一组作品收录在这位创作者的代表作中？',
      代表作品: '哪一组作品收录在这位创作者的代表作品中？',
      著名理论: '哪项理论与这位人物有关？',
      艺术特点: '辨认这位艺术家的作品，可以留意哪些特点？',
      专辑: '这首歌收录在哪张专辑中？',
      发明者: '原文把这项发明归于谁？',
      研究领域: '原文提到的研究方向是哪一项？',
    }
    options.push({
      field,
      question: prompts[field] || '原文中，“' + field + '”一栏记录的是哪一项？',
      answer,
      choices,
      feedback: choices.map((x) =>
        x === value
          ? ''
          : '「' +
            x +
            '」出自同榜的「' +
            (x === first.label ? first.source : second.source) +
            '」。再对照本篇的“' +
            field +
            '”一栏。',
      ),
      hint: '回到原文，查找“' + field + '”一栏，比较三个选项的差异。',
      explanation: '原文记载的' + field + '为「' + raw + '」。',
    })
    if (options.length > round) break
  }
  return options[round % options.length] ?? null
}
function valid(value) {
  return (
    normalize(value).length >= 2 &&
    !/^(?:未知|不详|暂无|无$|其他$|多种|多位|多国|不适用|详见)|[<>|]|https?:|\.{3}/.test(value)
  )
}
