const temple = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
<path fill="#653331" d="M-37 0v-36h74V0z"/><path fill="#ffb05a" d="M-29-6v-22h12v22zm23 0v-22H6v22zm23 0v-22h12v22z"/>
<path fill="#213441" d="M-53-43Q-24-40 0-73Q24-40 53-43l-12 11h-82z"/><path fill="#fac37c" d="M-53-43Q-24-40 0-73Q-19-40-53-40L41-36z"/><path stroke="#26364b" stroke-width="4" d="M0-70v-12M-43 0h86"/></g>`
const fish = (x, y, s, color) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${color}" d="M-42-14l17 11Q-4-23 23-9l10 9Q14 22-24 5l-18 10 5-15z"/><path fill="#fff6c6" d="M-24-3Q-2-21 23-9Q0-13-24-3M-8 3L5 1-10 11Z"/><circle cx="20" cy="-2" r="2.7" fill="#0b2e44"/></g>`
const cloud = (x, y, s) =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="#fff3cd" d="M0 0Q0-15 21-11Q27-35 56-20Q65-10 66-7Q93-12 99 0Z"/>`
const landscape = {
  trail: `<circle cx="214" cy="48" r="28" fill="#fff4c3"/><path fill="#668880" d="M0 26 31 46 73 29 152 105 274 61 320 28V180H0Z"/><path fill="#295762" d="M0 71 35 50 115 114 266 89 320 65V180H0Z"/>
  ${temple(223, 103, 0.88)}${temple(223, 63, 0.56)}${temple(102, 109, 0.52)}
  <path fill="#132f36" d="M0 97Q140 116 320 94V180H0Z"/><path fill="#66b3a2" d="M167 104Q227 116 153 130T200 180H55Q25 149 132 129T167 104"/><path fill="#fed383" d="M130 144l-66 4 43 3zm21-9-40 4 24-1zm14-19 24-3-7 4Z"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<path transform="translate(${[17, 48, 292, 302, 67, 265][i]} 142) scale(${[1, 0.76, 0.8, 1.12, 0.51, 0.54][i]})" fill="#102836" d="M-26 0-9-35-21-29-8-56-15-53 0-101 16-54 9-56 22-29 11-33 28 0Z"/>`).join('')}`,
  dive: `<path fill="#afffe7" opacity=".23" d="M66 0 14 162 110 0ZM141 0 68 177 178 0ZM194 0 150 165 237 0Z"/>
  <path fill="#062d49" d="M0 40 30 63 47 119 95 125 149 180H0ZM320 36 284 90 270 125 212 146 202 180H320Z"/>
  ${fish(150, 75, 1.56, '#f7883d')}${fish(233, 104, 0.74, '#ffd567')}${fish(184, 126, 0.59, '#f9825b')}${fish(56, 49, 0.52, '#ffd579')}
  <path stroke="#ff7460" stroke-linecap="round" stroke-linejoin="round" stroke-width="7" fill="none" d="M53 178l-4-50-16-19 1-18m15 37 14-15 1-15m-17 43-22-10v-8m241 55 12-41-7-26m6 35 18-16v-24m-1 11 11-10v-9"/>
  ${Array.from({ length: 11 }, (_, i) => `<circle cx="${210 + Math.sin(i) * 27 + i * 4}" cy="${80 - 7 * i}" r="${(i % 4) + 1}" fill="none" stroke="#cafff1" opacity=".7"/>`).join('')}`,
  skies: `<circle cx="240" cy="52" r="31" fill="#fff1b8"/>${cloud(2, 55, 1)}${cloud(187, 80, 1.6)}${cloud(84, 112, 0.87)}
  <path fill="#6e5a84" d="M-15 99 99 104 65 151 35 165ZM224 111 320 98 291 159 259 149Z"/><path fill="#64b494" d="M-15 99 41 83 95 96 99 104ZM224 111 259 93 304 90 320 98Z"/>${temple(53, 95, 0.56)}
  <path fill="#312d58" d="M21 126Q98 151 144 81Q146 41 91 17Q137 16 165 53Q166 23 209 9Q183 36 176 62Q197 69 206 48L203 36 214 44 226 32 222 46 240 55 237 62 217 60Q205 93 170 89L185 106 168 101 153 92Q97 159 21 126Z"/><path fill="#fc9867" d="M146 82Q147 44 102 22L136 55 118 57 139 63 127 77Z"/><circle cx="220" cy="51" r="2" fill="#ffe262"/>${cloud(-9, 175, 1.5)}${cloud(158, 188, 2.2)}`,
}
export function vista(id) {
  const [top, bottom] = {
    trail: ['#cd7047', '#ffcd78'],
    dive: ['#1bb8bd', '#043054'],
    skies: ['#6262bb', '#ffc3a5'],
  }[id]
  return `<svg aria-hidden="true" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="vista-${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><path fill="url(#vista-${id})" d="M0 0h320v180H0z"/>${landscape[id]}</svg>`
}
