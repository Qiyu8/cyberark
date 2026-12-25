import { museumTitle, museumSection } from './museum.js?v=2'
import * as history from './history-lab.js?v=2'
import * as painting from './painting-lab.js'
import * as listening from './listening-lab.js'
import * as literature from './literature-lab.js?v=2'
import * as games from './arcade-lab.js'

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
