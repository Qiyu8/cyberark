import { displayKind } from './display-catalog.js'
const halls = {
  art: ['多层艺术长廊', 0x254d4a, 0xe4c69b, 0x91423a, 0xffefcc, 0xce9840, 0xffdea7],
  book: ['螺旋藏书楼', 0x39211a, 0x9f684a, 0x16574d, 0xb78153, 0xd8ae5c, 0xffac56],
  music: ['金管音乐厅', 0x38152b, 0x965944, 0x7b1533, 0x7f4935, 0xe5ba66, 0xffab54],
  science: ['穹顶天文馆', 0x0d2439, 0x427186, 0x123851, 0x396277, 0x40e6ef, 0x8eedff],
  history: ['地下考古遗址', 0x4c2b1b, 0xb78d63, 0x7a351d, 0xd8ae78, 0xf6bb51, 0xffb34a],
  games: ['霓虹街机厅', 0x181336, 0x37275d, 0x12132d, 0x282143, 0x44edfb, 0xf55fc6],
  portrait: ['星光人物廊', 0x233357, 0xbda08e, 0x413967, 0xe0cbad, 0xefd495, 0xffdcaa],
}
const themes = Object.fromEntries(
  Object.entries(halls).map(([id, [name, ink, stone, carpet, tile, trim, glow]]) => [
    id,
    { id, name, ink, stone, carpet, tile, trim, glow },
  ]),
)
export function hallTheme(c) {
  const { subName = '', cat = '' } = c.group || {}
  if (/游戏/.test(subName)) return themes.games
  if (/名画|拍卖名作|艺术品/.test(subName)) return themes.art
  if (/音乐|乐团|乐器|歌曲|主题曲|钢琴|歌剧/.test(subName)) return themes.music
  if (cat === 'science' || cat === 'technology') return themes.science
  if (cat === 'history' || cat === 'military' || cat === 'religion') return themes.history
  const kind = displayKind(c.items?.[0] || { name: '', subName, cat })
  if (kind === 'portrait') return themes.portrait
  if (kind === 'book' || cat === 'literature' || cat === 'education') return themes.book
  if (kind === 'record') return themes.music
  if (cat === 'art' || cat === 'entertainment' || cat === 'consumption') return themes.art
  return themes.history
}
