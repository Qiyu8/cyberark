import { museumTitle, museumSection } from './museum.js?v=2'
import * as history from './history-lab.js?v=2'
import * as painting from './painting-lab.js'
import * as listening from './listening-lab.js'
import * as literature from './literature-lab.js?v=4'
import * as games from './arcade-lab.js?v=vibe1'
export const { isCave, launchCave } = games

export const labs = [
  { id: 'history', name: '历史', ...history },
  { id: 'painting', name: '名画', ...painting, identity: painting.detailsFor },
  { id: 'listening', name: '音乐', ...listening, identity: listening.pieceTitle },
  { id: 'literature', name: '文学', ...literature, identity: literature.bookName },
  { id: 'science', name: '科学', labTitle: museumTitle, labSection: museumSection, identity: museumTitle },
  { id: 'games', name: '游戏', ...games },
]

export function labFor(entry) {
  return labs.find((lab) => lab.labTitle(entry))
}

export const allLabs = { id: 'all', name: '综合' }
const featuredOrder = [labs.find((lab) => lab.id === 'games'), ...labs.filter((lab) => lab.id !== 'games')]
const index = new WeakMap()
function indexEntry(entry, catalog) {
  if (!index.has(entry)) {
    const lab = labFor(entry)
    const text = lab
      ? [lab.name, lab.labTitle(entry), labCaption(lab, entry, catalog), lab.searchTerms?.(entry)]
          .join(' ')
          .toLowerCase()
      : ''
    index.set(entry, { lab, text })
  }
  return index.get(entry)
}

export function matchesEntry(entry, query, catalog) {
  return !query || entry.search.includes(query) || indexEntry(entry, catalog).text.includes(query)
}

// Stable sort keeps the original ranking within each tier, ahead of matches
// that only came from the associated activity (e.g. an aquarium simulation).
export function searchPriority(entry, query) {
  if (entry.name.toLowerCase().startsWith(query)) return 3
  if (entry.subName.toLowerCase().includes(query)) return 2
  return entry.search.includes(query) ? 1 : 0
}

// Keep every alias searchable until island, ranking and keyword filters have run.
export function browseLabs(catalog, pool, active = allLabs, query = '') {
  const groups = new Map((active === allLabs ? featuredOrder : [active]).map((lab) => [lab, []]))
  for (const entry of pool) {
    const { lab } = indexEntry(entry, catalog)
    if (groups.has(lab) && matchesEntry(entry, query, catalog)) groups.get(lab).push(entry)
  }
  const rows = []
  for (const [lab, entries] of groups) {
    const items = labResults(lab, entries, catalog)
    if (lab.id === 'games') items.sort((a, b) => Number(games.isCave(b)) - Number(games.isCave(a)))
    rows.push(items)
  }
  // Show one item from each theme before repeating a theme.
  const results = []
  for (let i = 0; rows.some((row) => i < row.length); i++)
    for (const row of rows) if (row[i]) results.push(row[i])
  return results
}

// Search the matching catalog entries first, then collapse repeat listings of the same activity.
export function labResults(lab, entries, catalog) {
  if (lab.id === 'history') {
    const matches = new Set(entries)
    return history
      .milestones(catalog)
      .map((stop) => stop.target)
      .filter((item) => matches.has(item))
  }
  const seen = new Set()
  return entries.filter((item) => {
    const key = lab.identity(item)
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
}

export function labCaption(lab, entry, catalog) {
  if (lab.caption) return lab.caption(entry)
  if (lab.id === 'history') {
    const stop = history.milestones(catalog).find((row) => row.target === entry)
    if (stop) return stop.date + ' · ' + stop.topic
  }
  return lab.labTitle(entry)
}

export function interactiveExhibit(entry, markdown, catalog, onVisit) {
  const lab = labFor(entry)
  if (!lab) return null
  const section = lab.labSection(entry, markdown, catalog, onVisit)
  if (section) section.dataset.exhibit = lab.id
  return section
}
