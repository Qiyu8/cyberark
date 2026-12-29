// Atlas positions refer to reading order in works.js. Four-image editions use the physical viewpoint.
const sheets = [
  ['garden', 'paper', 2, [0]],
  ['rose', 'felt', 2, [1]],
  ['sea', 'oil', 2, [7]],
  ['felt', 'felt', 3, [3, 11, 30, 32, 33, 34, 35, 37, 17]],
  ['cut', 'paper', 4, [2, 4, 6, 15, 18, 19, 20, 21, 22, 23, 24, 25, 31, 36, 40, 41]],
  ['paint', 'oil', 4, [5, 8, 9, 10, 12, 13, 14, 16, 26, 27, 28, 29, 38, 39]],
]
export const styles = { paper: '分层纸雕', felt: '毛毡黏土', oil: '写实插画' }
export function edition(id) {
  const [file, style, cols, ids] = sheets.find((row) => row[3].includes(id))
  return { file, style, cols, tile: ids.indexOf(id), multi: ids.length === 1 }
}
