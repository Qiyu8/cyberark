// Local calendar days, independent of daylight-saving transitions.
export function localDay(date = new Date()) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000
}
export const intervals = [1, 3, 7]

// One identity per card, independent of ranking, path, and scene landmark.
export function createRoute(pack) {
  const { steps } = pack
  const byId = new Map(steps.map((step) => [step.id, step]))
  const byKey = new Map()
  for (const step of steps)
    for (const key of [step.key, ...step.aliases]) {
      if (byKey.has(key)) throw Error('路线重复映射 ' + key)
      byKey.set(key, step)
    }
  const related = (id) =>
    pack.edges.flatMap(([a, type, b]) => {
      if (a === id) return [{ step: byId.get(b), label: type === 'created' ? '作品' : '收藏地' }]
      if (b === id) return [{ step: byId.get(a), label: type === 'created' ? '作者' : '馆藏' }]
      return []
    })
  function initial(oldKeys) {
    const cards = {}
    for (const key of oldKeys) {
      const step = byKey.get(key)
      if (step) cards[step.id] = 'legacy'
    }
    return { version: pack.version, cards, draft: { title: '', items: [], notes: {} }, wall: null }
  }
  function stats(state) {
    let xp = 0,
      count = 0
    for (const step of steps) {
      const card = state.cards[step.id]
      if (card && card !== 'legacy') xp += 5
      if (card === 'rare') {
        count++
        xp += 15
      }
    }
    if (count === steps.length) xp += 40
    if (state.wall) xp += 20
    return {
      count,
      xp,
      level: Math.min(100, 1 + Math.floor(xp / 100)),
      next: steps.find((s) => state.cards[s.id] !== 'rare'),
    }
  }
  function schedule(state, today = localDay()) {
    const all = steps
      .filter((s) => state.cards[s.id] === 'rare')
      .map((step) => {
        // Older saves have no completion date. Offer the first review immediately.
        const record = state.reviews?.[step.id] ?? { start: today - 1, due: today, round: 0 }
        return { step, ...record }
      })
    const pending = all.filter((r) => r.round < intervals.length).sort((a, b) => a.due - b.due)
    const answered = all.filter((r) => r.last === today).length
    const due = pending.filter((r) => r.due <= today).slice(0, Math.max(0, 5 - answered))
    return { all, pending, due, answered }
  }
  function change(state, event, today = localDay()) {
    const step = byId.get(event.id)
    if (event.type === 'reminders') return { ...state, muted: !event.enabled }
    if (event.type === 'review') {
      const current = schedule(state, today).due.find((r) => r.step === step)
      if (!current || current.round !== event.round || ![0, 1, 2].includes(event.choice)) return state
      const correct = event.choice === step.reviews[current.round][2]
      const round = current.round + Number(correct)
      const due =
        round === intervals.length
          ? null
          : correct
            ? Math.max(today + 1, current.start + intervals[round])
            : today + 1
      const record = { start: current.start, last: today, round, due }
      return { ...state, reviews: { ...state.reviews, [step.id]: record } }
    }
    if (event.type === 'observe' && step && !state.cards[step.id])
      return { ...state, cards: { ...state.cards, [step.id]: 'common' } }
    if (
      event.type === 'answer' &&
      step &&
      state.cards[step.id] &&
      state.cards[step.id] !== 'rare' &&
      event.choice === step.answer
    )
      return {
        ...state,
        cards: { ...state.cards, [step.id]: 'rare' },
        reviews: { ...state.reviews, [step.id]: { start: today, due: today + 1, round: 0 } },
      }
    if (event.type === 'edit' || event.type === 'save') {
      const { title, items, notes } = event.draft
      const save = event.type === 'save'
      if (
        typeof title !== 'string' ||
        title.length > 30 ||
        items.length > 3 ||
        new Set(items).size !== items.length ||
        (save && (items.length !== 3 || !title.trim()))
      )
        throw Error('请填写展名并选择三件不同藏品')
      const safeNotes = {}
      for (const id of items) {
        if (!byId.has(id) || !state.cards[id]) throw Error('请先获得对应的藏品卡')
        safeNotes[id] = String(notes[id] ?? '').slice(0, 120)
      }
      const draft = { title: save ? title.trim() : title, items: [...items], notes: safeNotes }
      return { ...state, draft, wall: save ? draft : state.wall }
    }
    return state
  }
  function valid(state) {
    if (
      !state ||
      state.version !== pack.version ||
      !state.cards ||
      typeof state.cards !== 'object' ||
      Array.isArray(state.cards)
    )
      return false
    if (
      Object.entries(state.cards).some(
        ([id, value]) => !byId.has(id) || !['common', 'legacy', 'rare'].includes(value),
      )
    )
      return false
    try {
      if (state.reviews !== undefined) {
        if (!state.reviews || Array.isArray(state.reviews) || typeof state.reviews !== 'object') return false
        for (const [id, r] of Object.entries(state.reviews)) {
          if (
            state.cards[id] !== 'rare' ||
            !Number.isInteger(r.start) ||
            ![0, 1, 2, 3].includes(r.round) ||
            (r.round === 3 ? r.due !== null : !Number.isInteger(r.due)) ||
            (r.last !== undefined && !Number.isInteger(r.last))
          )
            return false
        }
      }
      for (const [type, draft] of [
        ['edit', state.draft],
        ['save', state.wall],
      ]) {
        if (type === 'save' && draft === null) continue
        if (
          !Array.isArray(draft.items) ||
          !draft.notes ||
          draft.items.some((id) => typeof draft.notes[id] !== 'string')
        )
          return false
        change(state, { type, draft })
      }
      return true
    } catch {
      return false
    }
  }
  return { ...pack, byId, byKey, related, initial, stats, change, valid, schedule }
}
