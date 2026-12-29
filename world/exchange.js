const materials = {
  land: { name: '陆晶', source: '破解铭文、开启宝箱', gear: '疾行靴', bonus: '步行与奔跑速度', rate: 10 },
  sea: { name: '海珠', source: '潜水捕鱼、寻找秘宝', gear: '深潜气瓶', bonus: '氧气容量', rate: 20 },
  sky: { name: '星砂', source: '穿越星环、点亮灯塔', gear: '御风鞍', bonus: '骑龙飞行速度', rate: 15 },
}
const ids = Object.keys(materials)
const cap = 999999
const positive = (n) => Number.isSafeInteger(n) && n > 0
const units = (n) => (positive(n) ? Math.min(cap, n) : 0)
const vector = (fn) => Object.fromEntries(ids.map((id) => [id, fn(id)]))
const recipes = [
  [2, 1, 0],
  [4, 2, 1],
  [6, 3, 2],
]

// Use a local calendar date for the daily offer, including on DST boundaries.
function today() {
  const d = new Date()
  return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000
}
function legacyStock({ trail, dive, skies }) {
  const steps = Object.entries(trail?.trails || {}).filter(([key]) => /^[雅沙京罗艺]\d{3}$/.test(key))
  const lights = ['dawn', 'tide', 'star'].filter(
    (id) => Array.isArray(skies?.beacons) && skies.beacons.includes(id),
  ).length
  return {
    land: 1 + steps.reduce((sum, [, n]) => sum + (n === 4 ? 6 : n <= 3 ? units(n) : 0), 0),
    sea: 1 + units(dive?.total) + (dive?.relic === true ? 3 : 0),
    sky: 1 + 4 * lights + (lights === 3 && skies?.crown === true ? 6 : 0),
  }
}

export function ledger(record, save, day = today) {
  const prior = record.market
  const initial = prior?.stock ?? legacyStock(record)
  const date = day()
  const m = (record.market = {
    stock: vector((id) => units(initial[id])),
    levels: vector((id) => Math.min(3, units(prior?.levels?.[id]))),
    date,
    used: prior?.date === date ? Math.min(3, units(prior.used)) : 0,
  })
  const { stock, levels } = m
  function earn(id, amount = 1) {
    if (!ids.includes(id) || !positive(amount)) return 0
    const gained = Math.min(amount, cap - stock[id])
    if (gained > 0) {
      stock[id] += gained
      save()
    }
    return gained
  }
  function offer() {
    const date = day()
    const index = date % 3
    return {
      date,
      from: ids[index],
      to: ids[(index + 1 + (Math.floor(date / 3) % 2)) % 3],
      left: date === m.date ? 3 - m.used : 3,
    }
  }
  function quote(from, to, count = 1) {
    if (!ids.includes(from) || !ids.includes(to) || from === to || !positive(count) || count > cap)
      return null
    const o = offer()
    const discount = o.from === from && o.to === to ? o.left : 0
    const special = Math.min(discount, count)
    const cost = count * 2 - special
    const max = Math.min(cap - stock[to], Math.floor((stock[from] + Math.min(discount, stock[from])) / 2))
    return { date: o.date, from, to, cost, count, special, max }
  }
  function trade(from, to, count, expectedCost) {
    const q = quote(from, to, count)
    if (!q || q.cost !== expectedCost || q.count > q.max) return false
    if (q.date !== m.date) {
      m.date = q.date
      m.used = 0
    }
    stock[from] -= q.cost
    stock[to] += count
    m.used += q.special
    save()
    return true
  }
  function recipe(id) {
    if (!ids.includes(id)) return null
    const row = recipes[levels[id]]
    if (!row) return null
    return vector((k) => row[(ids.indexOf(k) + 3 - ids.indexOf(id)) % 3])
  }
  // Recommend a trade only when the payment leaves the selected recipe's ingredients intact.
  function restock(id) {
    const cost = recipe(id)
    if (!cost) return null
    let best = null
    for (const to of ids) {
      const need = cost[to] - stock[to]
      if (need <= 0) continue
      for (const from of ids) {
        const spare = stock[from] - cost[from]
        if (spare <= 0) continue
        for (let n = need; n > 0; n--) {
          const q = quote(from, to, n)
          if (q.cost > spare) continue
          if (!best || q.count > best.count || (q.count === best.count && q.cost < best.cost)) best = q
          break
        }
      }
    }
    return best
  }
  function upgrade(id) {
    const cost = recipe(id)
    if (!cost || ids.some((k) => cost[k] > stock[k])) return false
    for (const k of ids) stock[k] -= cost[k]
    levels[id]++
    save()
    return true
  }
  return { earn, offer, quote, trade, recipe, restock, upgrade, equipment: () => ({ ...levels }) }
}

const drawings = {
  land: '<path fill="#39896f" d="M8 25 16 9 43 8 56 26 32 57Z"/><path fill="#b3f1bd" d="m8 25 18-3L16 9 43 8 26 22l6 35Z"/><path fill="#64d299" d="M26 22 43 8l13 18-24 31z"/><path fill="#248573" d="M56 26 26 22l6 35z"/><path fill="#fff" d="m43 8 2 9 8 2-8 2-2 9-2-9-8-2 8-2Z"/>',
  sea: '<path fill="#428bb0" d="M6 34Q0 16 19 14 32-3 45 14 64 16 58 34L41 55H23Z"/><path stroke="#bce6f0" stroke-width="3" fill="none" d="m10 24 22 26 22-26M20 15l12 35 12-35M32 8v40"/><circle cx="32" cy="35" r="16" fill="#94d8ff"/><circle cx="31" cy="33" r="13" fill="#e7fcff"/><circle cx="26" cy="29" r="6" fill="white"/><path fill="#2b6e9d" d="M4 35q28 22 56 0Q53 62 32 56 10 62 4 35"/>',
  sky: '<path fill="#754f9c" d="m30 6 8 18 17 8-17 7-8 19-7-19-19-7 19-8Z"/><path fill="#dfa6fc" d="M30 6v26H4l19-8zm25 26H30v26l8-19Z"/><path fill="#ffda67" d="m50 4 3 8 8 3-8 3-3 8-3-8-8-3 8-3ZM13 42l3 6 6 3-6 3-3 6-3-6-6-3 6-3Z"/>',
  boots:
    '<path fill="#0e6d65" d="m11 9 30 3-4 22 17 7 4 11H10l3-25Z"/><path fill="#ffb95f" d="M8 6l36 4-1 8-35-4Zm0 43h51v7H8ZM27 22l13 3-1 4-13-3Zm0 8 12 3-1 4-12-3Z"/><path fill="#4ebc9b" d="m18 19 7 13-15-3-7-11 9 3-3-7Z"/>',
  tank: '<path fill="none" stroke="#245882" stroke-width="4" d="M31 16V7h12q14 0 14 14v17q0 7-9 7M25 6h13"/><rect x="12" y="12" width="35" height="47" rx="12" fill="#3a84ab"/><path fill="#ffce63" d="M11 25h37v6H11Zm0 17h37v6H11Z"/><rect x="18" y="16" width="6" height="38" rx="3" fill="#fff" opacity=".45"/>',
  saddle:
    '<path fill="#755c9f" d="M26 31Q9 37 4 7q17 0 24 14h8Q44 7 60 7q-5 30-22 24L32 53Z"/><path fill="#bd85ca" d="M24 34 12 23q-2 20 16 20zm16 0 12-11q2 20-16 20Z"/><path fill="#a45941" d="M21 22q11 8 22 0l6 19-17 14-17-14Z"/><path fill="#ffc85c" d="m20 25 12 7 12-7 2 5-14 8-14-8Zm12 15 4 4-4 5-4-5Z"/>',
}
const icon = (id, size = 26) =>
  `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 64 64">${drawings[id]}</svg>`
export function createExchange({ record, save }) {
  const bank = ledger(record, save)
  const { stock, levels } = record.market
  const el = document.createElement('dialog')
  el.id = 'exchange'
  el.setAttribute('aria-labelledby', 'ex-title')
  document.body.append(el)
  const find = (s) => el.querySelector(s)
  let from, to, count
  const options = ids.map((k) => `<option value="${k}">${materials[k].name}</option>`).join('')
  el.innerHTML = `<div class="ex-shell">
   <div class="ex-heading"><div><small>文明群岛　/　远征物资</small><h2 id="ex-title">三界集市</h2></div><button class="ex-close" aria-label="关闭集市" autofocus>×</button></div>
   <div class="ex-wallet"></div>
   <div class="ex-grid">
    <section class="ex-forge"><h3>装备工坊 <small>升级后自动穿戴</small></h3><div class="ex-gear"></div></section>
    <section class="ex-desk"><h3>物资兑换</h3>
     <button class="ex-offer"></button>
     <div class="ex-pair"><label>付出<select id="ex-from">${options}</select></label><button class="ex-swap" aria-label="交换方向">⇄</button><label>获得<select id="ex-to">${options}</select></label></div>
     <div class="ex-quantity"><span>兑换数量</span><button aria-label="减少" data-step="-1">−</button><b></b><button aria-label="增加" data-step="1">+</button><button data-step="max">最多</button></div>
     <div class="ex-preview"></div>
     <button class="ex-trade"></button>
     <p>平日 2 换 1。今日特惠优先抵扣，超出次数按原价结算。</p>
    </section>
   </div>
   <div class="ex-note" role="status"></div>
 </div>`
  const feedback = (s) => {
    find('.ex-note').textContent = s
  }
  function refreshTrade() {
    const o = bank.offer()
    const offer = find('.ex-offer')
    offer.innerHTML = `<span>今日特惠 · 1 换 1</span><b>${materials[o.from].name} → ${materials[o.to].name}</b><small>余 ${o.left} 次</small>`
    offer.disabled = !o.left
    find('#ex-from').value = from
    find('#ex-to').value = to
    const max = bank.quote(from, to).max
    count = Math.max(1, Math.min(count, max))
    const q = bank.quote(from, to, count)
    find('.ex-quantity b').textContent = count
    for (const b of el.querySelectorAll('[data-step]'))
      b.disabled = b.dataset.step === '-1' ? count === 1 : count >= max
    find('.ex-preview').innerHTML =
      `<span>${icon(from)}${q.cost} ${materials[from].name}</span>→<span>${icon(to)}${count} ${materials[to].name}</span>`
    const button = find('.ex-trade')
    button.disabled = !max
    button.textContent = max
      ? '确认兑换'
      : stock[to] === cap
        ? '仓库已满'
        : '还差 ' + (q.cost - stock[from]) + ' ' + materials[from].name
    button.onclick = () => {
      if (bank.trade(from, to, count, q.cost)) {
        feedback(`已用 ${q.cost} ${materials[from].name} 换得 ${count} ${materials[to].name}`)
        count = 1
      } else feedback('报价已更新，请核对后再兑换。')
      render()
    }
  }
  function render() {
    find('.ex-wallet').innerHTML = ids
      .map(
        (k) =>
          `<div data-mat="${k}">${icon(k, 40)}<div><strong>${materials[k].name}　${stock[k]}</strong><small>${materials[k].source.replace('、', '<i>、</i>')}</small></div></div>`,
      )
      .join('')
    find('.ex-gear').innerHTML = ids
      .map((k, i) => {
        const cost = bank.recipe(k)
        const { gear, bonus, rate } = materials[k]
        const lv = levels[k]
        const enabled = cost && ids.every((key) => cost[key] <= stock[key])
        return `<div class="ex-item"><div class="ex-art" data-mat="${k}">${icon(['boots', 'tank', 'saddle'][i], 49)}</div>
      <div><b>${gear}</b><small>Lv. ${lv} / 3</small>
      <div class="ex-effect">${bonus} +${lv * rate}% ${cost ? '→ +' + (lv + 1) * rate + '%' : ''}</div>
      <div class="ex-price">${
        cost
          ? ids
              .filter((key) => cost[key])
              .map(
                (key) =>
                  `<span class="${cost[key] > stock[key] ? 'short' : ''}">${icon(key, 17)}${materials[key].name} ${cost[key]}</span>`,
              )
              .join('')
          : '最高等级'
      }</div></div>
      <button data-gear="${k}" aria-label="${gear}${enabled ? '升级' : cost ? '查看缺少的材料' : '已满级'}" ${cost ? '' : 'disabled'} class="${enabled ? 'ready' : ''}">${enabled ? '升级' : cost ? '补货' : '满级'}</button></div>`
      })
      .join('')
    refreshTrade()
  }
  function choose(a, b, n = 1) {
    from = a
    to = b
    count = n
    refreshTrade()
  }
  find('.ex-gear').onclick = (e) => {
    const id = e.target.closest('[data-gear]')?.dataset.gear
    if (!id) return
    const cost = bank.recipe(id)
    if (!cost) return
    if (bank.upgrade(id)) {
      render()
      find('[data-gear="' + id + '"]').focus({ preventScroll: true })
      feedback(
        materials[id].gear +
          '已升级至 Lv. ' +
          levels[id] +
          '，' +
          materials[id].bonus +
          ' +' +
          levels[id] * materials[id].rate +
          '%',
      )
    } else {
      const missing = ids.filter((k) => cost[k] > stock[k])
      const q = bank.restock(id)
      const dest = q?.to ?? missing[0]
      const need =
        '还需 ' + missing.map((k) => cost[k] - stock[k] + ' ' + materials[k].name).join('、') + '。'
      if (q) {
        choose(q.from, q.to, q.count)
        feedback(need + '已按多余物资填好兑换方案，请确认。')
        find('.ex-desk').scrollIntoView({ block: 'nearest' })
      } else {
        feedback(need + materials[dest].source + '可获得' + materials[dest].name + '。')
      }
    }
  }
  find('#ex-from').onchange = (e) => choose(e.target.value, e.target.value === to ? from : to)
  find('#ex-to').onchange = (e) => choose(e.target.value === from ? to : from, e.target.value)
  find('.ex-swap').onclick = () => choose(to, from)
  find('.ex-offer').onclick = () => {
    const o = bank.offer()
    choose(o.from, o.to)
  }
  find('.ex-quantity').onclick = (e) => {
    const step = e.target.dataset.step
    if (!step) return
    count = step === 'max' ? bank.quote(from, to).max : count + Number(step)
    refreshTrade()
  }
  function open() {
    const o = bank.offer()
    from = o.from
    to = o.to
    count = 1
    render()
    feedback('初次远征获赠每种物资各 1 枚。已有探险成果已折算入库。')
    if (!el.open) el.showModal()
    el.scrollTop = 0
  }
  function close() {
    el.close()
  }
  find('.ex-close').onclick = close
  el.onclick = (e) => {
    if (e.target === el) close()
  }
  return {
    open,
    close,
    get visible() {
      return el.open
    },
    earn: bank.earn,
    equipment: bank.equipment,
  }
}
