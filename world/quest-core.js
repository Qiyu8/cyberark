const named = (value) => typeof value === 'string' && value.trim().length > 0
const record = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const quantity = (value) => Number.isSafeInteger(value) && value > 0

function validate(definitions) {
  const quests = new Map()
  for (const { id, title, steps } of definitions) {
    if (!named(id) || quests.has(id) || !Array.isArray(steps) || !steps.length)
      throw new TypeError('Invalid or duplicate quest: ' + id)
    const events = new Set()
    for (const step of steps) {
      if (!named(step.event) || events.has(step.event))
        throw new TypeError('Missing or duplicate event in quest ' + id)
      events.add(step.event)
      for (const field of ['need', 'take', 'give', 'when']) {
        const values = step[field]
        if (values === undefined) continue
        if (!record(values)) throw new TypeError('Invalid ' + field + ' in quest ' + id)
        for (const [key, value] of Object.entries(values)) {
          const scalar = typeof value === 'string' || typeof value === 'boolean' || Number.isFinite(value)
          if (!named(key) || !(field === 'when' ? scalar : quantity(value)))
            throw new TypeError('Invalid ' + field + ' entry in quest ' + id)
        }
      }
    }
    quests.set(id, { title, steps, index: 0 })
  }
  return quests
}

// Each event advances exactly one step. Use distinct event names within a quest
// so repeated interactions, including a second reward claim, are harmless.
export function createQuests(definitions, raw) {
  const quests = validate(definitions)
  const history = []
  let inventory = new Map()
  const has = (item, count = 1) => quantity(count) && (inventory.get(item) ?? 0) >= count

  function fire(id, event, payload = {}) {
    const quest = quests.get(id)
    const step = quest?.steps[quest.index]
    if (!step || step.event !== event || !record(payload)) return false
    for (const [key, value] of Object.entries(step.when ?? {}))
      if (!Object.hasOwn(payload, key) || payload[key] !== value) return false

    // 'need' checks possession without spending. 'take' checks and spends.
    for (const items of [step.need, step.take])
      for (const [key, count] of Object.entries(items ?? {})) if (!has(key, count)) return false

    const next = new Map(inventory)
    for (const [key, count] of Object.entries(step.take ?? {})) {
      const left = next.get(key) - count
      if (left) next.set(key, left)
      else next.delete(key)
    }
    for (const [key, count] of Object.entries(step.give ?? {})) {
      const total = (next.get(key) ?? 0) + count
      if (!quantity(total)) return false
      next.set(key, total)
    }
    inventory = next
    quest.index++
    history.push({ id, event, when: { ...step.when } })
    return true
  }

  // Replay in acquisition order because one quest can spend another's reward.
  // Ignore unknown events and never accept stored inventory or completion flags.
  if (raw?.version === 1 && Array.isArray(raw.events))
    for (const entry of raw.events) if (record(entry)) fire(entry.id, entry.event, entry.when)

  function status(id) {
    const quest = quests.get(id)
    if (!quest) return null
    const { title, steps, index } = quest
    return {
      id,
      title,
      index,
      step: steps[index] ?? null,
      done: index === steps.length,
      started: index > 0,
      log: steps.slice(0, index).map((step) => step.log ?? step.text ?? step.event),
    }
  }
  return {
    status,
    fire,
    has,
    bag: () => Object.fromEntries(inventory),
    snapshot: () => ({
      version: 1,
      events: history.map(({ id, event, when }) => ({ id, event, when: { ...when } })),
    }),
  }
}
