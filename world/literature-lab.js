import { readings } from './thinking/works.js'
import { bookSection, title } from './thinking/launch.js'
export function bookName(entry) {
  if (entry?.cat !== 'literature') return null
  if (entry.name === '《思考，快与慢》- 丹尼尔·卡尼曼' || entry.name === '《思考，快与慢》')
    return '思考，快与慢'
  const name = entry.name.replace(/^\d+\s+/, '').replace(/^《(.+)》$/, '$1')
  return readings.has(name) ? name : null
}

export function labTitle(entry) {
  return bookName(entry) ? title : null
}
export function labSection(entry) {
  const name = bookName(entry)
  return name ? bookSection(name) : null
}
