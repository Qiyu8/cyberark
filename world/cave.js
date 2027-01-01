import * as T from '../vendor/three.module.min.js'

const $ = (id) => document.getElementById(id),
  V = (...p) => new T.Vector3(...p),
  C = (c) => new T.Color(c)
const { sin, cos, PI, abs, min, max, hypot } = Math,
  clamp = T.MathUtils.clamp,
  tau = PI * 2
const routes = [
  ['洞口山涧', '溪水沿石灰岩的裂隙下切。跟随水岸的反光，找到两组晶体。'],
  ['1 号天窗与洞内雨林', '洞顶坍塌后，阳光照到了地下。沿着树根追寻细小的结晶。'],
  ['化石走廊', '岩壁上的螺旋印痕提示这里曾是海洋。打开头灯，观察沉积层的边缘。'],
  ['希望与愿景', '抬头望向暗河对岸，巨笋「希望与愿景」高约 80 米。水面倒映着它的轮廓。'],
  ['洞珍珠干潭', '水位退去，石堤围出层层浅潭。寻找同心生长的小球，别带走任何一颗。'],
  ['越南长城', '完成最后两次扫描，接入攀登绳，越过约 90 米高的流石壁。'],
]
const specimens = [
  ['方解石', '菱面晶簇', '碳酸钙最常见的晶型。滴水逸出二氧化碳后，溶解的碳酸钙就可能结晶。', 0xffdd98],
  [
    '文石',
    '针状晶束',
    '它与方解石的化学式相同，原子排列却不同。试着比较放射状针束与上一组块状晶体。',
    0x98eeef,
  ],
  [
    '卷曲石',
    '弯曲枝杈',
    '水沿细小孔道被毛细作用带到末端，沉积方向可以偏离重力方向。它是一种形态。',
    0xffb784,
  ],
  [
    '石花',
    '花瓣状结晶',
    '矿物在岩壁上向外生长，聚成花朵般的晶簇。石花是外形描述，不能单凭轮廓确定成分。',
    0xffedb9,
  ],
  ['石膏花', '丝带晶体', '含硫酸钙的水在岩面蒸发，晶体从根部继续生长，推挤出卷曲花瓣。', 0xe5ceff],
  [
    '海百合茎化石',
    '圆盘状茎节',
    '海百合是棘皮动物。圆盘状茎节中央的小孔能帮助辨认古海洋生命留下的痕迹。',
    0xe6ac77,
  ],
  ['石笋', '向上堆积', '含矿物质的水滴落地，层层沉积向上生长。巨笋的体量记录了漫长的滴水历史。', 0xffcb73],
  ['石幔', '褶皱薄片', '水沿斜面流动，反复在边缘沉积，形成垂挂的石帘。杂质会让条带深浅交错。', 0x9edbea],
  ['洞珍珠', '同心球粒', '滴水扰动浅池，碳酸钙一层层包住砂粒等核心。它的形成不需要贝类。', 0xfff1ca],
  ['边石坝', '弧形石堤', '水越过池沿时容易释放二氧化碳，碳酸钙不断沉积，池沿便逐渐长成堤坝。', 0xe3b380],
  ['钟乳石', '倒垂锥体', '水滴悬在洞顶时留下薄薄一圈沉积，空心管可逐渐加厚成为锥体。', 0xb6effc],
  ['流石', '层状波纹', '薄水膜漫过大面积岩面，碳酸钙逐层铺展。越南长城正是一面巨大的流石屏障。', 0xffcb8b],
]
const storeKey = 'ark-son-doong-1'
let saved = {}
try {
  saved = JSON.parse(localStorage.getItem(storeKey)) || {}
} catch {}
const found = new Set(
  (Array.isArray(saved.ids) ? saved.ids : []).filter((i) => !!specimens[i] && Number.isInteger(i)),
)
let won = !!saved.won && found.size === 12,
  stage = 0,
  playing = false,
  lamp = true,
  sound = true,
  climbing = false,
  climb = 0
function save() {
  try {
    localStorage.setItem(storeKey, JSON.stringify({ ids: [...found], won, stage }))
  } catch {}
}
function openStage() {
  let n = 0
  while (n < 5 && found.has(n * 2) && found.has(n * 2 + 1)) n++
  return n
}
let seed = 71
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296,
  rr = (a, b) => a + (b - a) * rand()
const renderer = new T.WebGLRenderer({
  canvas: $('view'),
  antialias: true,
  powerPreference: 'high-performance',
})
const cam = new T.PerspectiveCamera(69, 1, 0.065, 360),
  mirror = cam.clone()
const reflection = new T.WebGLRenderTarget(512, 320)
const scene = new T.Scene(),
  land = new T.Group()
scene.add(land)
const hemi = new T.HemisphereLight(0xd4f5ff, 0x8a6957, 1),
  sun = new T.DirectionalLight(0xffedbd, 2.5)
sun.position.set(9, 24, -5)
const head = new T.SpotLight(0xffedc4, 72, 34, 0.52, 0.8, 1.6)
scene.add(hemi, sun, head, head.target)
let px = 0,
  s = 0,
  yaw = 0,
  pitch = 0,
  clock = 0,
  step = 0,
  water,
  dust,
  marks = [],
  rocks,
  wet,
  day
const noise = (x, y) =>
  0.45 * sin(x * 0.76 + sin(y * 1.4)) +
  0.32 * cos(y * 1.8 + x * 0.6) +
  0.18 * sin(3 * x + y * 2.2) +
  0.06 * cos(7 * x - y * 3)
function floor(x, d) {
  return (
    0.72 +
    0.25 * noise(x * 0.68, d * 0.62) +
    0.13 * sin(d * 0.68) +
    0.06 * abs(x) -
    (wet ? clamp((x - 2.4 + sin(d * 0.31) * 1.1) * 0.45, 0, 2.3) : 0)
  )
}
// Tileable height, fracture distance, weathering and grain in one mipmapped field.
function limestoneField() {
  const size = 512,
    n = size * size,
    texels = new Uint8Array(n * 4)
  const height = new Float32Array(n),
    warp = new Float32Array(n)
  for (let count = 2; count <= size; count *= 2) {
    const layer = Float32Array.from({ length: count * count }, () => rand() - 0.5)
    const at = (i, j) => layer[(i % count) + count * (j % count)]
    const amplitude = count ** -0.47
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        const u = (x * count) / size,
          v = (y * count) / size,
          a = Math.floor(u),
          b = Math.floor(v)
        const x0 = u - a,
          y0 = v - b,
          f = x0 * x0 * (3 - 2 * x0),
          g = y0 * y0 * (3 - 2 * y0)
        const z =
          amplitude *
          ((at(a, b) * (1 - f) + at(a + 1, b) * f) * (1 - g) +
            (at(a, b + 1) * (1 - f) + at(a + 1, b + 1) * f) * g)
        height[x + y * size] += z
        if (count <= 64) warp[x + y * size] += z
      }
  }
  const cells = 7,
    sites = Array.from({ length: cells * cells }, () => [rr(0.1, 0.9), rr(0.1, 0.9)])
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = x + y * size,
        u = (x * cells) / size + 0.44 * height[i],
        v = (y * cells) / size + 0.38 * height[y + x * size]
      const a = Math.floor(u),
        b = Math.floor(v)
      let d0 = 9,
        d1 = 9
      for (let j = b - 1; j <= b + 1; j++)
        for (let k = a - 1; k <= a + 1; k++) {
          const site = sites[((j + cells) % cells) * cells + ((k + cells) % cells)]
          const ds = (u - k - site[0]) ** 2 + (v - j - site[1]) ** 2
          if (ds < d0) {
            d1 = d0
            d0 = ds
          } else d1 = min(d1, ds)
        }
      const fissure = Math.sqrt(d1) - Math.sqrt(d0)
      texels[4 * i] = clamp(128 + height[i] * 223, 0, 255)
      texels[4 * i + 1] = clamp(fissure * 930, 0, 255)
      texels[4 * i + 2] = clamp(128 + (height[i] - warp[i]) * 1400 + rr(-19, 19), 0, 255)
      texels[4 * i + 3] = clamp(125 + warp[y + x * size] * 278, 0, 255)
    }
  const map = new T.DataTexture(texels, size, size)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = map.needsUpdate = true
  return map
}
const stone = limestoneField()
// Bake soft ground contact beneath boulders, root systems and foliage just once per chamber.
const occlusion = document.createElement('canvas')
occlusion.width = 512
occlusion.height = 2048
const shade = occlusion.getContext('2d', { alpha: false }),
  contactMap = new T.CanvasTexture(occlusion)
const penumbra = shade.createRadialGradient(0, 0, 0, 0, 0, 1)
penumbra.addColorStop(0, '#000')
penumbra.addColorStop(0.46, '#000b')
penumbra.addColorStop(1, '#0000')
function shadow(x, d, w, l, density) {
  if (abs(x) > 12 + w) return
  shade.setTransform((w * 512) / 24, 0, 0, (l * 2048) / 96, ((x + 12) * 512) / 24, ((d + 12) * 2048) / 96)
  shade.fillStyle = penumbra
  shade.globalAlpha = density
  shade.fillRect(-1, -1, 2, 2)
}
function stoneMaterial() {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.8 })
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      relief: { value: stone },
      contact: { value: contactMap },
      climate: { value: new T.Vector2(day ? 1 : 0, wet ? 1 : 0) },
    })
    shader.vertexShader =
      'varying vec3 rockP,rockN; varying float kind;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n rockP=position;rockN=normal;kind=uv.x;',
      )
    shader.fragmentShader =
      `
    varying vec3 rockP,rockN;
    varying float kind;
    uniform vec2 climate;
    uniform sampler2D relief,contact;
    vec4 tri(vec3 p,vec3 w){
      return texture2D(relief,p.zy)*w.x+texture2D(relief,p.xz)*w.y+texture2D(relief,p.xy)*w.z;
    }
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
    #include <color_fragment>
    vec3 p=rockP;
    vec3 w=rockN*rockN; w*=w; w/=max(.001,dot(w,vec3(1.)));
    float path=1.-step(.5,kind), calcite=step(1.5,kind);
    vec4 macro=tri(p*.106,w);
    vec4 grain=tri(p*vec3(.65,.78,.65)+.068*macro.r,w);
    vec4 chips=tri(p*2.52,w);
    float bed=p.y*1.48+p.z*.17+p.x*.09+macro.r*.91+grain.r*.19;
    float stratum=abs(fract(bed)-.5);
    float seam=(1.-smoothstep(.014,.079,stratum))*(1.-path)*(1.-calcite)*(.4+.45*macro.a);
    float flutes=texture2D(relief,vec2((p.x+p.z)*.32+macro.a*.13,p.y*.031)).r;
    float veil=smoothstep(.36,.68,flutes+grain.r*.14-.08);
    float pools=.5+.5*sin((p.y+.26*macro.r+.08*grain.a)*18.);
    float banding=calcite*(.68+.34*veil+.16*pools);
    float joint=(1.-smoothstep(.018,.18,macro.g))*(1.-calcite)*smoothstep(.18,.65,grain.r)*(1.-path);
    float gravel=(1.-grain.g)*.24+(1.-chips.g)*.36;
    float cracks=seam*.53+joint*.68+gravel*(.55+.65*path);
    float tone=.27+macro.r*.42+grain.r*.43+chips.r*.4+(grain.b-.5)*.49+(chips.b-.5)*.35;
    tone*=1.-min(.84,cracks);
    tone*=mix(1.,(.41+1.09*flutes)*banding,calcite);
    float line=1.-smoothstep(.012,.039,abs(fract(bed*2.14+grain.r*.31)-.5));
    vec3 mineral=mix(vec3(.62,.72,.79),vec3(1.12,.94,.73),macro.a);
    mineral+=vec3(.43,.38,.32)*line*smoothstep(.45,.8,grain.r)*(1.-path);
    mineral=mix(mineral, mix(vec3(.64,.46,.32),vec3(1.19,1.13,1.06),.16+.72*veil),calcite*.57);
    float moss=climate.x*smoothstep(.39,.68,grain.a*.33+macro.r*.49+chips.b*.13+rockN.y*.09+.12)*smoothstep(1.1,4.2,abs(p.x)+grain.r)* (1.-smoothstep(8.,21.,p.y));
    float damp=climate.y*(1.-smoothstep(.08,1.03,p.y-.25*grain.a));
    damp=max(damp,.53*smoothstep(.5,.82,macro.a*.5+flutes*.5));
    float shade=texture2D(contact,vec2((p.x+12.)/24.,(84.+p.z)/96.)).r;
    float ao=mix(1.,max(.13,shade),path*(1.-smoothstep(10.,12.,abs(p.x))));
    float glade=climate.x*(1.-smoothstep(2.,9.,p.y));
    float canopy=smoothstep(.45,.73,macro.a*.6+grain.r*.4+.09*sin(.26*p.z));
    ao*=mix(1.,.47+.72*canopy,glade);
    float fines=smoothstep(.21,.67,chips.g);
    float sand=mix(.6,1.14,fines)+.32*(chips.b-.5);
    ao*=mix(1.,sand,path);
    ao*=1.-(1.-path)*.36*(1.-smoothstep(.14,1.5,p.y));
    tone*=mix(1.,.6+.86*macro.r,1.-path);
    vec3 base=diffuseColor.rgb*min(tone,1.52)*mineral;
    diffuseColor.rgb=mix(base,vec3(.07,.122,.024)*tone*(.13+1.59*chips.b),moss)*ao*(1.-damp*.43);
    float hRock=macro.r*.072+grain.r*.036+chips.r*.011+grain.b*.006+chips.b*.003-cracks*.019+flutes*calcite*.055;
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.79-.34*damp-.075*calcite+.16*(chips.r-.5)+.14*moss,.24,.92);
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
    #include <normal_fragment_maps>
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec3 X=cross(dy,normal),Y=cross(normal,dx);
    float det=dot(dx,X);
    vec3 gradient=sign(det)*(dFdx(hRock)*X+dFdy(hRock)*Y);
    normal=normalize(normal-gradient*mix(.38,.06,smoothstep(1.,19.,length(vViewPosition)))/max(abs(det),1.e-7));
    `,
        )
  }
  return mat
}

const cut = [new T.Plane(V(0, 1, 0), -0.02)]
const hazeCanvas = document.createElement('canvas')
hazeCanvas.width = hazeCanvas.height = 128
const brush = hazeCanvas.getContext('2d'),
  blur = brush.createRadialGradient(64, 64, 0, 64, 64, 64)
blur.addColorStop(0, '#fff9')
blur.addColorStop(0.6, '#fff3')
blur.addColorStop(1, '#fff0')
brush.fillStyle = blur
brush.fillRect(0, 0, 128, 128)
const hazeMap = new T.CanvasTexture(hazeCanvas)
let mist = []
function mesh(geo, mat, parent = land) {
  const m = new T.Mesh(geo, mat)
  parent.add(m)
  return m
}
function surface() {
  return { pos: [], colors: [], uv: [], idx: [], batches: new Map() }
}
function grid(batch, w, h, point, col, us = 1, vs = 1) {
  const base = batch.pos.length / 3,
    start = batch.idx.length
  for (let j = 0; j <= h; j++)
    for (let i = 0; i <= w; i++) {
      const a = i / w,
        b = j / h,
        p = point(a, b),
        c = typeof col === 'function' ? col(p, a, b) : col
      batch.pos.push(...p)
      batch.colors.push(c.r, c.g, c.b)
      batch.uv.push(batch === rocks ? batch.type : a * us, b * vs)
      const n = base + j * (w + 1) + i
      if (i * j) batch.idx.push(n - w - 2, n - w - 1, n, n - w - 2, n, n - 1)
    }
  // Partition entire plants and boulders, keeping every triangle of a grid together.
  const x = batch.pos[base * 3],
    z = batch.pos[base * 3 + 2]
  const key = w * h > 2400 ? 'vault' : Math.floor(z / 15) * 100 + Math.floor(x / 12)
  if (!batch.batches.has(key)) batch.batches.set(key, [])
  const dest = batch.batches.get(key)
  for (let i = start; i < batch.idx.length; i++) dest.push(batch.idx[i])
}
function bake(b, material = stoneMaterial()) {
  const g = new T.BufferGeometry()
  for (const [name, arr, n] of [
    ['position', b.pos, 3],
    ['color', b.colors, 3],
    ['uv', b.uv, 2],
  ])
    g.setAttribute(name, new T.Float32BufferAttribute(arr, n))
  g.setIndex(b.idx)
  g.computeVertexNormals()
  // Share vertex buffers and normals. Bounds exclude distant parts of the cave.
  for (const [key, indices] of b.batches) {
    const geo = new T.BufferGeometry()
    for (const [name, attribute] of Object.entries(g.attributes)) geo.setAttribute(name, attribute)
    geo.setIndex(indices)
    const bounds = new T.Box3(),
      point = V()
    for (const i of indices) bounds.expandByPoint(point.fromBufferAttribute(g.attributes.position, i))
    geo.boundingSphere = bounds.expandByScalar(0.09).getBoundingSphere(new T.Sphere())
    const obj = mesh(geo, material)
    if (key === 'vault') obj.renderOrder = 1
  }
}
function lump(x, y, d, w, h, l, color, shape = 0, detail = 9) {
  const k = rr(0, 42),
    c = C(color),
    radius = max(w, l),
    big = radius > 2.9,
    pearl = stage === 4 && w < 0.12 && color === 0xf9e6bf
  const ribs = shape
    ? abs(h) > 55
      ? 88
      : big
        ? 27
        : 18
    : big
      ? 15
      : radius > 0.65
        ? 9
        : radius < 0.12 && !pearl
          ? 3
          : 5
  const columns = shape ? max(detail, abs(h) > 55 ? 78 : 13) : big ? 23 : radius > 0.65 ? 13 : detail
  const power = pearl ? 1 : radius < 0.32 ? 0.79 : rr(0.52, 0.83)
  const signed = (a) => Math.sign(a) * abs(a) ** power
  if (!pearl && h > 0 && y - h < floor(x, d) + 0.1 && y + h > floor(x, d) - 0.12)
    shadow(x, d, w * 1.62, l * 1.62, 0.92)
  rocks.type = shape ? 2 : 1
  grid(
    rocks,
    columns,
    ribs,
    (u, v) => {
      const a = u * tau,
        ca = cos(a),
        sa = sin(a)
      if (shape) {
        const taper = (1 - v) ** (0.46 + 0.21 * sin(k))
        const grooves =
          0.12 * noise(3 * ca + k, 4 * sa + v) + 0.05 * cos(11 * a + v * 4) + 0.034 * sin(a * 17 + v * 6)
        const ledge = 0.042 * sin(v * (24 + k * 0.37) + k) + 0.024 * cos(v * (64 + k) + 3 * sa)
        const radius = taper * (0.82 + grooves + ledge + 0.079 * noise(v * 12 + k, sa * 3))
        return [
          x + w * (radius * ca + 0.12 * v * sin(k)),
          y + h * v,
          -d + l * (radius * sa + 0.09 * v * cos(k)),
        ]
      }
      const vy = -cos(PI * v),
        outer = sin(PI * v) ** power
      const shear = sin(k) * 0.22,
        distort = pearl ? 0 : noise(ca * 2 + k, sa * 2.7 + v * 4) * 0.29
      const r = outer * (1 + distort)
      const X = signed(ca) * r,
        Z = signed(sa) * r
      return [
        x + w * (X + shear * vy),
        y + h * (signed(vy) + 0.21 * distort * outer + X * shear * 0.75),
        -d + l * (Z + 0.12 * sin(k + 1) * vy),
      ]
    },
    ([X, Y, Z], a, b) =>
      c
        .clone()
        .multiplyScalar(
          (0.36 + 0.77 * b) *
            (0.89 + 0.13 * sin(Y * 5.1 + Z * 0.24 + k) + 0.07 * noise(X, Y)) *
            (shape ? 0.85 + 0.16 * cos(a * tau * 11) : 1),
        ),
    1,
    1,
  )
}

function tube(points, r, color, parent = land) {
  const geo = new T.TubeGeometry(new T.CatmullRomCurve3(points), max(6, points.length * 2), r, 6, false)
  return mesh(geo, new T.MeshStandardMaterial({ color, roughness: 0.65 }), parent)
}
// Four botanical silhouettes, drawn from stem to tip in a single cutout atlas.
function botanicalAtlas() {
  const atlas = document.createElement('canvas')
  atlas.width = atlas.height = 1024
  const ctx = atlas.getContext('2d')
  function line(x, y, X, Y, w, color) {
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(X, Y)
    ctx.lineWidth = w
    ctx.strokeStyle = color
    ctx.stroke()
  }
  // Local +Y follows the midrib. One side catches more light than the other.
  function leaflet(x, y, dx, dy, width, tone) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-Math.atan2(dx, dy))
    const length = hypot(dx, dy)
    for (const sign of [-1, 1]) {
      ctx.fillStyle = sign === 1 ? tone : '#a6b59a'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.bezierCurveTo(sign * width * 0.96, length * 0.24, sign * width * 0.79, length * 0.52, 0, length)
      ctx.fill()
    }
    line(0, 0, 0, length * 0.86, max(0.65, width * 0.064), '#ebedb8')
    ctx.restore()
  }
  for (let slot = 0; slot < 4; slot++) {
    ctx.save()
    ctx.translate(256 + 512 * (slot % 2), 505 + 512 * Math.floor(slot / 2))
    ctx.scale(1, -1)
    if (slot === 0) {
      // Pairs of tapering pinnae.
      for (let j = 0; j < 30; j++)
        for (const sign of [-1, 1]) {
          const t = j / 30,
            L = rr(0.82, 1.06) * (1 - t) ** 0.47 * 205
          leaflet(0, 34 + 444 * t, sign * L, rr(0.23, 0.47) * L, 15 - 7 * t, '#d4dfa2')
        }
      leaflet(0, 448, 2, 51, 13, '#ecedad')
      line(0, 2, 0, 477, 5, '#cccd82')
    } else if (slot === 1 || slot === 2) {
      // Ribbed taro and split lance leaves.
      const size = (y) =>
        slot === 1 ? 210 * sin(PI * (y / 496) ** 0.61) ** 0.73 : 180 * sin((PI * y) / 496) ** 0.62
      for (const sign of [-1, 1]) {
        ctx.beginPath()
        ctx.moveTo(0, 0)
        for (let j = 1; j < 496; j += 2) {
          const tear = slot === 2 && j > 65 && rand() < 0.044 ? rr(0.22, 0.65) : 1
          ctx.lineTo(sign * size(j) * tear * (0.97 + 0.023 * sin(j * 0.17)), j)
        }
        ctx.lineTo(0, 496)
        ctx.closePath()
        const g = ctx.createLinearGradient(0, 0, 210 * sign, 45)
        g.addColorStop(0, '#f4efb0')
        g.addColorStop(0.09, sign === 1 ? '#90aa83' : '#adc5a4')
        g.addColorStop(0.72, sign === 1 ? '#bbcc98' : '#dfeca8')
        g.addColorStop(1, '#7e906a')
        ctx.fillStyle = g
        ctx.fill()
        ctx.save()
        ctx.clip()
        for (let j = 0; j < 470; j += 3) {
          const r = slot === 1 ? 135 : 65
          ctx.beginPath()
          ctx.moveTo(0, j)
          ctx.quadraticCurveTo(sign * 96, j + r * 0.28, sign * 245, j + r * 1.5)
          ctx.strokeStyle = j % 33 === 0 ? '#f8ffc597' : rand() < 0.45 ? '#353e3228' : '#fffffc22'
          ctx.lineWidth = j % 33 === 0 ? 3 : 1.2
          ctx.stroke()
        }
        for (let j = 0; j < 115; j++) {
          ctx.fillStyle = '#8e5d2c52'
          ctx.beginPath()
          ctx.arc(rr(0, 215) * sign, rr(25, 475), rr(0.5, 4), 0, tau)
          ctx.fill()
        }
        ctx.restore()
      }
      line(0, 0, 0, 484, 6, '#e9e8a4')
    } else {
      line(0, 0, 0, 440, 6, '#8d825a')
      for (let j = 0; j < 10; j++) {
        const y = rr(42, 67) + j * 37,
          x = (j % 2 ? 1 : -1) * (151 - j * 6),
          k = rr(32, 77)
        line(0, y, x, y + k, 3, '#9f9d71')
        for (let m = 1; m <= 8; m++) {
          const t = m / 8
          leaflet(x * t, y + k * t, x * rr(0.16, 0.39), rr(35, 80) * (m % 2 ? -1 : 1), rr(18, 32), '#e1edc1')
        }
      }
      leaflet(0, 415, 4, 78, 37, '#cbda89')
    }
    ctx.restore()
  }
  const map = new T.CanvasTexture(atlas)
  map.anisotropy = min(4, renderer.capabilities.getMaxAnisotropy())
  return map
}
let atlas
const breeze = { value: 0 }
function leafMaterial() {
  atlas ??= botanicalAtlas()
  const mat = new T.MeshLambertMaterial({
    map: atlas,
    side: T.DoubleSide,
    vertexColors: true,
    alphaTest: 0.35,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = breeze
    shader.vertexShader =
      'uniform float windTime;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float gust=sin(position.x*.62+position.z*.58+windTime*1.4);
    float tip=fract(uv.y*2.);
    transformed.x+=.044*tip*tip*gust;
    transformed.y+=.017*tip*sin(3.2*windTime+position.z*2.);
   `,
      )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
     float backlit=pow(max(0.,dot(normalize(vViewPosition),mat3(viewMatrix)*normalize(vec3(-.35,-1.,.4)))),3.);
     outgoingLight+=diffuseColor.rgb*vec3(1.,.96,.56)*(.19+backlit*.74);
     #include <opaque_fragment>
   `,
    )
  }
  return mat
}
function woodMaterial() {
  const m = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
  m.onBeforeCompile = (shader) => {
    shader.uniforms.bark = { value: stone }
    shader.vertexShader =
      'varying vec2 trunk;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n trunk=uv;')
    shader.fragmentShader =
      'uniform sampler2D bark; varying vec2 trunk;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
     #include <color_fragment>
     vec4 grain=texture2D(bark,trunk*vec2(4.2,.46));
     vec4 stains=texture2D(bark,trunk*.63);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.062,.105,.018),smoothstep(.57,.8,stains.a))*(.28+grain.r*1.1+grain.b*.45)*(.42+grain.g*.65);
   `,
      )
  }
  return m
}
// A bed is a continuous tilted run of limestone. Its exposed edge retreats
// between harder layers. Use that same surface for the roots of cliff plants.
function outcrops() {
  const ledges = []
  const previousSeed = seed
  seed = 0x9f27 + stage
  for (const side of [-1, 1]) {
    for (let j = 0; j < (stage === 0 ? 8 : 5); j++) {
      const d = stage === 0 ? j * 4.65 - 2 : j * 10.7 + 5
      const x = stage === 0 ? rr(3.81, 5.5) : rr(7.1, 10.3)
      const radius = rr(2.4, 4.4),
        slope = rr(-0.24, 0.25),
        start = rr(-1, 0.4)
      let bed = start
      for (let n = 0; n < (stage === 0 ? 8 : 5); n++) {
        const h = rr(0.56, 1.86),
          inset = rr(-0.45, 0.85),
          length = radius * rr(0.88, 1.21)
        const origin = bed,
          salt = rr(1, 35),
          tint = C(stage === 2 ? 0xa58163 : 0x78756c)
        // A rounded rectangular cross section closes both ends of each ledge.
        const face = (u, v) => {
          const theta = (u - 0.5) * PI
          const profile = Math.sign(sin(theta)) * abs(sin(theta)) ** 0.82
          const z = profile * length
          const weather = noise(z * 1.36 + salt, v * 0.72 + salt)
          const groove = 0.28 * Math.exp(-((v - 0.18) ** 2) * 91) + 0.22 * sin(u * PI * 3 + salt)
          const setback = 0.32 * weather + 0.13 * noise(z * 4 + v, sin(u * PI) * 3) + groove
          const bevel = v < 0.24 ? 1 - v / 0.24 : v > 0.77 ? (v - 0.77) / 0.23 : 0
          const span = Math.sign(cos(theta)) * abs(cos(theta)) ** 0.74
          const X = x + inset + setback + 3.15 * (1 - span) + 0.33 * bevel
          const y = origin + z * slope + h * v + 0.17 * weather + 0.06 * noise(salt + z * 5, v)
          return [side * X, y, -(d + z + 0.14 * weather)]
        }
        rocks.type = 1
        grid(
          rocks,
          34,
          9,
          (u, v) => face(u * 2, v),
          ([X, Y, Z], u, v) =>
            tint
              .clone()
              .multiplyScalar(
                (0.35 + 0.67 * T.MathUtils.smoothstep(v, 0, 0.35)) *
                  (0.77 + 0.28 * noise(Z, Y) + 0.19 * cos(salt)),
              ),
        )
        for (const v of [0, 1]) {
          grid(
            rocks,
            17,
            4,
            (u, t) => {
              const A = face(u, v),
                B = face(2 - u, v)
              return [
                A[0] + t * (B[0] - A[0]),
                A[1] + t * (B[1] - A[1]) + (v - 0.5) * sin(t * PI) * 0.42,
                A[2] + t * (B[2] - A[2]),
              ]
            },
            tint.clone().multiplyScalar(v ? 0.85 : 0.29),
          )
        }
        if (day && bed > 0.2 && rand() < 0.82) ledges.push({ side, face })
        bed += h * 0.73
      }
    }
  }
  seed = previousSeed
  return ledges
}

function skylight(width, height) {
  // Stepped, broken back edge of the collapsed roof, including vertical
  // dissolution channels. The nearer arch frames this distant silhouette.
  rocks.type = 1
  const crown = (u, v) => {
    const x = (2 * u - 1) * width * 0.9
    const split = noise(x * 0.31, 2.81) + 0.43 * noise(x * 1.62, 0.42)
    const rim = height * (0.79 + 0.22 * split - 0.34 * (x / width) ** 2)
    const r = noise(x * 0.31, v * 6) + 0.31 * noise(x * 1.05, v * 21)
    return [x, 2 + v * (rim - 2), -42 + 2.55 * r + 1.27 * split + 0.8 * sin(v * 13)]
  }
  const lip = (u, v) => {
    const [x, y, z] = crown(u, v)
    const arch = height * (0.42 - 0.38 * (x / width) ** 2) + 1.9 * noise(x * 0.59, 3)
    return [x, y + (1 - v) * arch, z]
  }
  grid(rocks, 110, 25, lip, ([x, y, z], u, v) =>
    C(0x4c5350).multiplyScalar(0.53 + noise(x * 0.66, y * 0.41) * 0.37 + 0.37 * v),
  )
  // Extend the lip into the tunnel vault, with a shadowed underside.
  grid(
    rocks,
    110,
    13,
    (u, t) => {
      const [x, y, z] = lip(u, 0)
      return [x, y + t * (height * 0.36 + noise(x, t * 5)), -t * 55 + (1 - t) * z]
    },
    C(0x3a3933),
  )
  grid(
    rocks,
    110,
    9,
    (u, t) => {
      const [x, y, z] = lip(u, 1)
      return [x, y + height * 0.22 * t + noise(x * 0.4, t * 5), -t * 52 + (1 - t) * z]
    },
    C(0x536039),
  )
  for (let i = 0; i < 36; i++) {
    const [x, y, z] = lip(rr(0.13, 0.87), 0)
    lump(x, y + 0.9, -z + 0.42, rr(0.31, 0.72), -rr(1.28, 4.8), 0.55, 0x605948, 1, 8)
  }
  for (let j = 0; j < 66; j++) {
    const [x, y, z] = crown(rr(0.04, 0.96), 1)
    const r = rr(0.6, 1.8)
    lump(x, y - 0.28 * r, -z, r, r * rr(0.67, 1.56), r, 0x485944, 0, 7)
  }
  // Slender groups along the near rim depend on the lip, not on the floor.
  if (stage === 0) {
    for (let i = 0; i < 28; i++) {
      const x = rr(-9, 9),
        depth = rr(5.3, 8.4),
        length = rr(0.42, 2.4)
      for (let k = 0; k < 3; k++)
        lump(
          x + rr(-0.62, 0.62),
          13.8,
          depth + rr(-0.42, 0.42),
          rr(0.19, 0.5),
          -length * rr(0.75, 2.1),
          0.37,
          0x847764,
          1,
          7,
        )
    }
  }
  return crown
}

// Off-centre columns and overlaid flowstone curtains at the base of the
// largest stalagmite. The longitudinal folds change frequency with height.
function cathedral() {
  lump(16, 0, 42, 10, 80, 9, 0xb28f68, 1, 58)
  const depositSeed = seed
  for (let k = 0; k < 24; k++) {
    const a = k * 2.39996,
      r = rr(4.2, 9.2),
      h = rr(8, 36) * (1 - (0.45 * (r - 5)) / 5)
    const scale = rr(0.97, 2.65)
    lump(16 + r * cos(a), -0.6, 42 + r * sin(a), scale, h, scale * 0.88, 0xa38563, 1, 14)
  }
  for (let i = 0; i < 10; i++) {
    const a = i * 0.35 + 0.34,
      k = rr(0, tau),
      h = rr(27, 62)
    rocks.type = 2
    grid(
      rocks,
      27,
      44,
      (u, v) => {
        const angle = a + u * 0.55 + 0.063 * sin(v * 7 + k)
        const ribs = 0.25 * cos(26 * u + k + 3 * v) + 0.14 * cos(66 * u + v * 5) + 0.06 * sin(111 * u - v * 3)
        const y = v * (h + 4 * sin(7 * u + k))
        const r =
          (1 - v ** 4) * (9.8 - 0.084 * y + 0.55 * noise(v * 12, k) + ribs) * (0.91 + 0.09 * sin(PI * u))
        return [16 + r * cos(angle), y, -42 + r * sin(angle)]
      },
      ([x, y, z], u, v) =>
        C(i % 3 === 1 ? 0xd4ae82 : 0xad8258).multiplyScalar(
          0.68 + 0.21 * cos(26 * u + k + 3 * v) + 0.08 * cos(66 * u + v * 5) + 0.1 * sin(y * 3),
        ),
    )
  }
  seed = depositSeed
  const light = new T.PointLight(0xffcc96, 1470, 111, 1.5)
  light.position.set(3, 36, -23)
  land.add(light)
  shaft(10, 35, 88, 5)
}

// A mineralized coil with changing whorl width and radial ribs, embedded
// in a weathered slab. Packed in the same batch as the other limestone.
function fossilSlab(x, d, size, phase) {
  const y = rr(1.9, 2.64),
    side = Math.sign(x)
  const plate = (u, v) => {
    const X = (u - 0.5) * size * 3,
      Y = (v - 0.5) * size * 3.08
    const tilt = 0.13 * sin(phase)
    return [
      x + X,
      y + Y + X * tilt,
      -d + 1.32 - 0.14 * (X * X + Y * Y) + X * side * 0.33 + 0.06 * noise(X * 5, Y * 4),
    ]
  }
  rocks.type = 1
  grid(rocks, 27, 26, plate, ([x, y, z], u, v) =>
    C(0x9a7657).multiplyScalar(0.65 + 0.21 * noise(x, y) + 0.12 * sin(y * 8)),
  )
  const spiral = (t, off) => {
    const angle = t * 15.4 + phase
    const radius = (0.031 + 0.272 * Math.exp(2.77 * (t - 1))) * (1 + 0.22 * off)
    const pos = plate(0.5 + radius * cos(angle), 0.5 + radius * sin(angle))
    return pos
  }
  rocks.type = 2
  grid(
    rocks,
    155,
    11,
    (u, v) => {
      const a = tau * v
      const p = spiral(u, sin(a))
      p[2] += (0.036 + 0.15 * u * u) * cos(a) * size * (1 + 0.16 * cos(u * 217 + 0.5 * sin(8 * a)))
      return p
    },
    (_, u, v) => C(0xd7b590).multiplyScalar((0.77 + 0.14 * sin(u * 217)) * (0.68 + 0.31 * cos(v * tau))),
  )
  for (let i = 0; i < 19; i++) {
    const a = rr(0, tau),
      r = rr(0.38, 0.52)
    const [X, Y, Z] = plate(0.5 + r * cos(a), 0.5 + r * sin(a))
    lump(X, Y, -Z, 0.16, 0.11, 0.08, 0x967152, 0, 6)
  }
}

// Nested calcite lips with scalloped margins follow the actual ground.
function gourBasin(x, d, i) {
  const a = rr(1.31, 2.42),
    b = rr(0.93, 1.7),
    height = rr(0.24, 0.45)
  rocks.type = 2
  grid(
    rocks,
    55,
    8,
    (u, v) => {
      const ang = tau * u,
        ca = cos(ang),
        sa = sin(ang)
      const r = 0.94 + 0.08 * sin(3 * ang + i) + 0.055 * cos(5 * ang - i) + 0.03 * noise(ca * 6, sa * 6)
      const X = x + ca * (a * r + (v - 0.5) * 0.58),
        D = d + sa * (b * r + (v - 0.5) * 0.58)
      return [
        X,
        floor(X, D) -
          0.045 +
          (height + 0.038 * sin(9 * ang) + 0.032 * sin(14 * ang + i)) * sin(v * PI) ** 1.4,
        -D,
      ]
    },
    (_, u, v) => C(0xd3bda0).multiplyScalar(0.48 + 0.53 * sin(v * PI)),
  )
  const cx = x + rr(-0.52, 0.52),
    cd = d + rr(-0.31, 0.31)
  for (let k = 0; k < 39; k++) {
    const angle = 2.39996 * k,
      r = 0.137 * Math.sqrt(k),
      X = cx + r * cos(angle),
      D = cd + r * sin(angle) * 0.86
    const size = rr(0.052, 0.111)
    lump(X, floor(X, D) + size * 0.75, D, size, size * 0.92, size, 0xf9e6bf, 0, 7)
  }
}

function forest(width, height, ledges, crown) {
  const leaves = surface(),
    wood = surface()
  // Branch, buttress, or hanging root along a tapered path.
  function branch(nodes, r0, r1, shadeColor = 0x544036, segments = 6) {
    const curve = new T.CatmullRomCurve3(nodes),
      steps = nodes.length * 2
    const axes = curve.computeFrenetFrames(steps, false),
      points = curve.getPoints(steps)
    const tone = C(shadeColor)
    grid(
      wood,
      segments,
      steps,
      (u, v) => {
        const j = Math.round(v * steps),
          a = u * tau,
          r = (r0 * (1 - v) + r1 * v) * (1 + 0.09 * sin(a * 3 + v * 6))
        return points[j]
          .clone()
          .addScaledVector(axes.normals[j], r * cos(a))
          .addScaledVector(axes.binormals[j], r * sin(a))
          .toArray()
      },
      (_, u, v) => tone.clone().multiplyScalar((0.62 + 0.53 * v) * rr(0.77, 1.16)),
      max(0.2, r0 * 4),
      curve.getLength() * 0.5,
    )
  }
  function leaf(slot, origin, a, length, rise, bend, width, color, segments = 5) {
    const tilt = rr(-0.51, 0.51),
      side = rr(-0.21, 0.21),
      ca = cos(a),
      sa = sin(a)
    if (slot === 3) {
      const projection = origin.y + rise * 0.6
      shadow(
        origin.x + cos(a) * length * 0.48 - projection * 0.36,
        -origin.z - sin(a) * length * 0.48 - projection * 0.2,
        length * 0.92,
        length * 0.84,
        0.27,
      )
    }
    const offset = leaves.uv.length
    grid(
      leaves,
      2,
      segments,
      (u, v) => {
        const d = (u - 0.5) * width * length,
          along = length * v
        const curl = d + side * v * v * length
        return [
          origin.x + ca * along - sa * curl,
          origin.y + rise * v + sin(v * PI) * bend + d * tilt - abs(d) * 0.29,
          origin.z + sa * along + ca * curl,
        ]
      },
      (_, u, v) => color.clone().multiplyScalar((0.42 + 0.7 * v) * (0.86 + 0.26 * sin(u * PI))),
    )
    for (let j = offset; j < leaves.uv.length; j += 2) {
      leaves.uv[j] = (slot % 2) * 0.5 + 0.003 + leaves.uv[j] * 0.494
      leaves.uv[j + 1] = (slot < 2 ? 0.5 : 0) + 0.003 + leaves.uv[j + 1] * 0.494
    }
  }
  const greens = [0x53752a, 0x628e34, 0x3e7040, 0x739c35, 0x436721, 0x96b644]
  const hue = () => C(greens[Math.floor(rand() * greens.length)])
  function tree(x, d, h) {
    const base = V(x, floor(x, d) - 0.25, -d),
      a = rr(0, tau),
      r = h * rr(0.016, 0.031)
    const lean = rr(-0.12, 0.12),
      drift = rr(-0.095, 0.095)
    const axis = (t) => base.clone().add(V(h * lean * t + sin(t * 6) * r * 0.6, h * t, h * t * drift))
    branch([base, axis(0.13), axis(0.47), axis(0.75), axis(1)], r * 1.35, r * 0.28, 0x604b3b, 9)
    barrier(x, d, r * 1.5 + 0.45)
    shadow(x, d, r * 4, r * 4, 0.94)
    shadow(x - h * 0.23, d + h * 0.12, h * 0.35, h * 0.29, 0.33)
    if (abs(x) < 11)
      for (let j = 0; j < 6; j++) {
        const angle = a + j * 2.4,
          R = r * rr(3, 7),
          endX = x + R * cos(angle),
          endD = d + R * sin(angle)
        const tip = V(endX, floor(endX, endD) - 0.1, -endD)
        branch(
          [
            axis(rr(0.09, 0.2)),
            base
              .clone()
              .lerp(tip, 0.36)
              .add(V(0, r * 1.95, 0)),
            tip,
          ],
          r * 0.75,
          r * 0.12,
          0x514433,
        )
        shadow((x + endX) / 2, (d + endD) / 2, R * 0.52, R * 0.51, 0.39)
      }
    const light = abs(x) < 11
    for (let i = 0; i < (light ? 6 : 4); i++) {
      const t = 0.48 + i * 0.085,
        ang = a + i * 2.4,
        L = rr(0.124, 0.255) * h
      const limb = axis(t),
        end = limb.clone().add(V(cos(ang) * L, L * rr(0.3, 0.91), sin(ang) * L))
      branch(
        [
          limb,
          limb
            .clone()
            .lerp(end, 0.39)
            .add(V(0, L * 0.17, 0)),
          end,
        ],
        r * 0.6,
        0.028,
      )
      for (let j = 0; j < (light ? 7 : 4); j++) {
        const size = L * rr(0.51, 1.08)
        leaf(3, end, ang + j * 2.4, size, rr(-0.22, 0.61) * size, size * 0.23, 1.14, hue(), 3)
      }
    }
  }
  for (let i = 0; i < (stage ? 87 : 38); i++) {
    const x = i % 3 ? -rr(5.2, width * 0.83) : rr(10, width * 0.9)
    tree(x, rr(-6, 70), rr(stage ? 7 : 4, stage ? 23 : 12))
  }
  // Fronds, taro and wild banana clumps, with occasional weathered leaf litter.
  for (let i = 0; i < (stage ? 268 : 117); i++) {
    const x = (i % 4 ? -1 : 1) * rr(2.65, stage ? 9 : 6.8),
      d = rr(-6, 67),
      y = floor(x, d)
    if (y < 0.09) continue
    const slot = i % 5 < 3 ? 0 : i % 5 === 3 ? 1 : 2,
      base = V(x, y - 0.06, -d),
      size = rr(0.45, stage ? 2.05 : 1.25) * (slot === 2 ? 1.45 : 1)
    const orientation = rr(0, tau)
    shadow(x, d, size * 0.91, size * 0.85, 0.74)
    for (let j = 0; j < (slot === 0 ? 8 : 6); j++) {
      const a = j * 2.4 + orientation,
        span = min(rr(0.46, 0.94) * size, max(0.52, abs(x) - 2.35))
      const reach = slot === 1 ? 0.36 * span : 0
      const stem = base.clone().add(V(reach * cos(a), reach * 1.8, reach * sin(a)))
      if (reach) branch([base, stem], 0.016, 0.009, 0x668137, 3)
      leaf(
        slot,
        stem,
        a,
        span,
        span * rr(0.13, slot === 0 ? 0.72 : 1.25),
        span * rr(0.24, 0.52),
        slot === 0 ? 0.43 : slot === 1 ? 0.72 : 0.39,
        hue(),
        6,
      )
    }
  }
  for (let i = 0; i < 235; i++) {
    const x = rr(-4, 3.8),
      d = rr(-4, 65)
    if (floor(x, d) < 0.12) continue
    leaf(
      2,
      V(x, floor(x, d) + 0.029, -d),
      rr(0, tau),
      rr(0.1, 0.39),
      0.018,
      0.027,
      0.53,
      C(i % 3 ? 0x976032 : 0x70502a),
      2,
    )
  }
  for (let i = 0; i < 42; i++) {
    const x = rr(-13, 14),
      d = i % 2 ? 12 : 44,
      top = height * 0.86,
      len = rr(top * 0.37, top - 4)
    const vine = (t) =>
      V(x + 0.46 * sin(t * 4 + i) + 0.19 * cos(t * 11), top - len * t, -d + 0.52 * sin(i + t * 5))
    branch([vine(0), vine(0.25), vine(0.5), vine(0.75), vine(1)], 0.048, 0.012, 0x414825, 4)
    for (let j = 0; j < 20; j++) {
      const t = rr(0.24, 1),
        L = rr(0.15, 0.47)
      leaf(1, vine(t), j * 2.4, L, -L * 0.86, L * 0.17, 0.88, hue(), 3)
    }
  }
  // Bank ferns, trailing vines and smaller epiphytes on the ledges.
  for (let j = 0; j < 152; j++) {
    const d = rr(-6, 66),
      bank = j % 3 === 0
    const x = bank ? 3.72 - 1.08 * sin(d * 0.31) + rr(-0.47, 0.47) : -rr(3, 5.8)
    const y = floor(x, d)
    if (y < 0.01) continue
    const base = V(x, y - 0.04, -d),
      size = rr(0.26, 1.18)
    shadow(x, d, size * 0.75, size * 0.75, 0.72)
    for (let k = 0; k < 6; k++) {
      const a = k * 2.4 + j,
        L = size * rr(0.52, 1.14)
      leaf(0, base, a, L, L * rr(0.05, 0.76), 0.39 * L, 0.42, hue(), 5)
    }
  }
  if (!stage)
    for (let i = 0; i < 39; i++) {
      const d = rr(-3, 23),
        x = rr(4.4, 7) * (i % 2 ? 1 : -1),
        length = rr(4, 11)
      const root = (t) =>
        V(x + sin(i + t * 4) * 0.32 + Math.sign(x) * (1 - t) * 2, 12 - t * length, -d + 0.43 * cos(t * 7 + i))
      branch(
        [V(Math.sign(x) * 18, 13, -d), root(0), root(0.33), root(0.66), root(1)],
        0.061,
        0.008,
        0x473e1e,
        4,
      )
      for (let j = 0; j < 21; j++) {
        const size = rr(0.12, 0.48)
        leaf(j % 3 ? 1 : 0, root(rr(0.1, 1)), 2.4 * j, size, -size * 0.74, 0.13 * size, 0.95, hue(), 3)
      }
    }
  // Small fern colonies follow cracks and are thickest where a wet seam
  // catches stray light. Tendrils use points on the actual lip.
  const gardenSeed = seed
  for (const { side, face } of ledges) {
    const angle = side === 1 ? PI : 0,
      spot = rr(0.16, 0.84)
    const size = rr(0.31, 0.82)
    for (let i = 0; i < 7; i++) {
      const root = V(...face(clamp(spot + rr(-0.11, 0.11), 0.02, 0.98), 0.81))
      root.x += side * 0.03
      for (let j = 0; j < 5; j++) {
        const L = size * rr(0.33, 1.24)
        leaf(i % 4 ? 0 : 2, root, angle + rr(-1.26, 1.26), L, L * rr(-0.78, 0.61), L * 0.28, 0.51, hue(), 4)
      }
    }
    if (rand() < 0.6) {
      const origin = V(...face(spot, 0.79))
      const length = min(origin.y - 0.32, rr(1.2, 3.1))
      if (length < 0.5) continue
      const vine = (t) =>
        origin.clone().add(V(-side * (0.31 * sin(t * 2.4) + 0.36 * t), -t * length, 0.13 * sin(9 * t)))
      branch([origin, vine(0.22), vine(0.5), vine(0.82), vine(1)], 0.016, 0.006, 0x48501d, 4)
      for (let j = 0; j < 13; j++) {
        const extent = (1 - j / 20) * rr(0.18, 0.43)
        leaf(
          1,
          vine(j / 13),
          angle + (j % 2 ? 1 : -1) * rr(0.52, 1.32),
          extent,
          -0.79 * extent,
          0.15 * extent,
          0.91,
          hue(),
          3,
        )
      }
    }
  }
  for (let i = 0; i < 65; i++) {
    const tip = V(...crown(rr(0.02, 0.98), 1))
    for (let k = 0; k < 5; k++) {
      const span = rr(0.74, 2.7)
      leaf(3, tip, k * 2.4, span, span * rr(0.44, 1.7), span * 0.16, 1.24, hue(), 3)
    }
  }
  seed = gardenSeed

  bake(wood, woodMaterial())
  bake(leaves, leafMaterial())
}
function river() {
  const mat = new T.ShaderMaterial({
    uniforms: { image: { value: reflection.texture }, time: { value: 0 } },
    vertexShader: `varying vec3 p;varying vec4 q;void main(){p=(modelMatrix*vec4(position,1.)).xyz;q=projectionMatrix*viewMatrix*vec4(p,1.);gl_Position=q;}`,
    fragmentShader: `uniform sampler2D image;uniform float time;varying vec3 p;varying vec4 q;
 void main(){vec2 uv=q.xy/q.w*.5+.5;uv.y=1.-uv.y;
 float a=sin(p.z*9.+time*2.+sin(p.x*4.+p.z))+sin(p.x*7.+p.z*13.+time*3.+sin(p.z*3.))+sin(p.x*17.+p.z*19.-time*2.);
 uv+=vec2(a*.003,a*.009);vec3 ref=texture2D(image,clamp(uv,.002,.998)).rgb;
 float edge=1.-abs(normalize(cameraPosition-p).y);
 gl_FragColor=vec4(mix(vec3(.006,.094,.089),ref, .21+.62*pow(edge,3.))+a*.0017,1.);
 #include <colorspace_fragment>
 }`,
  })
  water = mesh(new T.PlaneGeometry(44, 110), mat)
  water.rotation.x = -PI / 2
  water.position.set(11, 0, -35)
}
function shaft(x, d, h, w) {
  const geo = new T.CylinderGeometry(w * 0.52, w, 1, 36, 1, true)
  const m = mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){float stripe=.69+.15*sin(97.*v.x)+.12*sin(217.*v.x);
 gl_FragColor=vec4(1.,.94,.69,.19*stripe*pow(abs(sin(v.x*6.283)),.64)*smoothstep(0.,.24,v.y));}`,
    }),
  )
  const delta = V(0.32 * h, h, -0.18 * h)
  m.position
    .copy(delta)
    .multiplyScalar(0.5)
    .add(V(x, -1, -d))
  m.scale.y = delta.length()
  m.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize())
  const glow = new T.PointLight(0xffe7a3, 112, 19, 1.65)
  glow.position.set(x, 5, -d)
  land.add(glow)
}
function specimen(i, x, d) {
  const pivot = new T.Group(),
    color = specimens[i][3]
  const y = floor(x, d)
  pivot.position.set(x, y + 0.87, -d)
  land.add(pivot)
  lump(x, y, d, 1, 0.86, 0.84, 0x70685e)
  const gem = new T.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 0.085,
    roughness: 0.25,
    metalness: 0.23,
    flatShading: i < 2,
  })
  gem.onBeforeCompile = (shader) => {
    shader.uniforms.inclusions = { value: stone }
    shader.vertexShader =
      'varying vec3 localFacet;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n localFacet=position;')
    shader.fragmentShader =
      'varying vec3 localFacet;uniform sampler2D inclusions;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec4 cleavage=texture2D(inclusions,vec2(localFacet.x+.74*localFacet.z,localFacet.y*1.9));
      float growth=pow(max(0.,sin(localFacet.y*162.+cleavage.r*5.)),10.);
      diffuseColor.rgb*=.41+.48*cleavage.a+.31*cleavage.b+.16*growth;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),3.);
      outgoingLight=outgoingLight/(1.+.68*outgoingLight)+vec3(.46,.58,.58)*rim;
      #include <opaque_fragment>
    `,
        )
  }
  const n = [10, 34, 9, 14, 14, 7, 4, 10, 19, 5, 6, 7][i]
  for (let j = 0; j < n; j++) {
    const a = j * 2.4,
      r = 0.46 * Math.sqrt(j / n),
      u = cos(a) * r,
      v = sin(a) * r,
      h = rr(0.54, 1.24) - r * 0.5
    let obj
    if (i === 8 || i === 3) {
      obj = mesh(new T.SphereGeometry(i === 8 ? rr(0.09, 0.175) : 0.12, 14, 10), gem, pivot)
      if (i === 3) {
        obj.scale.y = 3.6
        obj.rotation.z = -u * 3
        obj.rotation.x = v * 3
      }
      obj.position.set(u, i === 8 ? 0.12 - r * 0.18 : 0.22, v)
    } else if (i === 2 || i === 4) {
      obj = tube(
        Array.from({ length: 14 }, (_, k) => {
          const t = k / 13
          return V(u * (1 + t) + 0.1 * sin(t * 6 + a), t * h + 0.22 * sin(t * 4), v + 0.14 * cos(t * 7 + a))
        }),
        i === 2 ? 0.032 : 0.054,
        color,
        pivot,
      )
      obj.material.emissive.setHex(color)
      obj.material.emissiveIntensity = 0.08
    } else if ([5, 9, 11].includes(i)) {
      obj = mesh(
        new T.TorusGeometry(
          i === 5 ? 0.28 : 0.65 - j * 0.05,
          i === 5 ? 0.075 : 0.09,
          9,
          32,
          i === 9 ? 4 : tau,
        ),
        gem,
        pivot,
      )
      obj.rotation.x = PI / 2 + 0.1 * sin(a)
      obj.position.y = 0.12 * j
    } else {
      const b = i === 1 ? 0.043 : i === 7 ? 0.09 : 0.145
      obj = mesh(
        new T.CylinderGeometry(
          i === 0 ? 0.115 : i === 10 ? 0.16 : 0.003,
          i === 10 ? 0.005 : b,
          h,
          i === 0 ? 4 : 7,
        ),
        gem,
        pivot,
      )
      // Oblique terminations on calcite prisms, fine radiating aragonite needles.
      if (i === 0 || i === 1) {
        const positions = obj.geometry.attributes.position
        for (let k = 0; k < positions.count; k++) {
          const X = positions.getX(k),
            Z = positions.getZ(k)
          positions.setY(k, positions.getY(k) + X * 0.59 + Z * 0.33)
        }
        obj.rotation.y = a * 0.81
      }
      obj.position.set(u, h / 2 - 0.07, v)
      obj.rotation.z = -u
      obj.rotation.x = v
      if (i === 7) obj.scale.z = 4
    }
  }
  const focus = V(x, pivot.position.y + 0.38, -d)
  const lamp = new T.PointLight(color, 1.6, 3)
  lamp.position.copy(focus).add(V(0, 0.7, 0.6))
  land.add(lamp)
  marks.push({ i, focus, pivot, lamp })
}
// Project the visible obstacles at eye level onto the winding route.
// Cache both banks at 25 cm intervals, leaving a clear approach to the two scans.
const bounds = [new Float32Array(261), new Float32Array(261)]
function barrier(x, d, r) {
  if (abs(x) > 7 + r || d < -6 - r || d > 61 + r) return
  const bank = bounds[x < 0 ? 0 : 1],
    mid = (d + 5) * 4,
    spread = r * 4
  for (let j = max(0, Math.ceil(mid - spread)); j <= min(bank.length - 1, Math.floor(mid + spread)); j++) {
    const extent = Math.sqrt(max(0, r * r - ((mid - j) * 0.25) ** 2))
    bank[j] = min(bank[j], max(2.46, abs(x) - extent))
  }
}
function shoreProfile() {
  for (let i = 0; i < rocks.pos.length; i += 3) {
    const x = rocks.pos[i],
      y = rocks.pos[i + 1],
      d = -rocks.pos[i + 2]
    if (y < 0.76 || y > 5 || abs(x) > 7 || abs(x) < 2.55) continue
    const eye = max(0.09, floor(x, d)) + 1.68
    if (y > eye - 1.03 && y < eye + 0.52) barrier(x, d, 0.48)
  }
  // Ease into corners before reaching the nearest facet.
  for (const bank of bounds) {
    for (let i = 1; i < bank.length; i++) bank[i] = min(bank[i], bank[i - 1] + 0.19)
    for (let i = bank.length - 2; i >= 0; i--) bank[i] = min(bank[i], bank[i + 1] + 0.19)
  }
}
function bankLimit(bank, d) {
  const u = clamp((d + 5) * 4, 0, 260),
    lo = Math.floor(u)
  return T.MathUtils.lerp(bank[lo], bank[min(260, lo + 1)], u - lo)
}

function build(level) {
  stage = level
  seed = 211 + level * 71
  const materials = new Set()
  land.traverse((o) => {
    o.geometry?.dispose()
    if (o.material) materials.add(o.material)
  })
  for (const m of materials) m.dispose()
  land.clear()
  rocks = surface()
  rocks.type = 0
  shade.resetTransform()
  shade.globalAlpha = 1
  shade.fillStyle = 'white'
  shade.fillRect(0, 0, 512, 2048)
  marks = []
  water = null
  wet = [0, 1, 3].includes(stage)
  bounds[0].fill(6)
  bounds[1].fill(wet ? 5.5 : 6)
  day = stage < 2
  const width = [20, 29, 13, 48, 21, 24][stage],
    height = [28, 54, 17, 105, 30, 106][stage]
  scene.background = C(day ? 0xd7f4fc : stage === 5 ? 0xe6eee1 : 0x0c1d23)
  scene.fog = new T.FogExp2(
    day ? (stage ? 0x81afa1 : 0x608c96) : stage === 5 ? 0x446067 : 0x163541,
    day ? 0.027 : stage === 3 || stage === 5 ? 0.011 : 0.031,
  )
  hemi.intensity = day ? 1.36 : 0.56
  sun.intensity = day ? 2.48 : 0.78
  grid(
    rocks,
    125,
    185,
    (u, v) => {
      const x = (u - 0.5) * width * 2.6,
        d = v * 110 - 15
      return [x, floor(x, d), -d]
    },
    ([x, y, z]) =>
      C(
        day && abs(x) > 3 && sin(z * 0.56 + x) > 0.1 ? 0x54663e : stage === 4 ? 0xc5ac8e : 0x89765e,
      ).multiplyScalar(rr(0.6, 1.15)),
    width * 0.72,
    32,
  )
  rocks.type = 1
  // An irregular elliptical vault with a continuous slot for the skylight.
  for (const side of [-1, 1]) {
    const spans = day
      ? [
          [-15, 13, 1],
          [13, 46, 0.43],
          [46, 90, 1],
        ]
      : stage === 5
        ? [[-15, 90, 0.53]]
        : [[-15, 90, 1]]
    for (const [start, end, extent] of spans)
      grid(
        rocks,
        Math.ceil((end - start) * 2),
        Math.ceil(height * extent * 1.45),
        (u, v) => {
          const d = start + u * (end - start),
            angle = v * extent * 1.69
          const t = height * sin(angle),
            n = noise(d * 0.31, t * 0.24) + 0.24 * noise(d * 0.95, t * 1.3)
          const r =
            width * (0.85 + 0.09 * sin(d * 0.14 + side)) +
            2.35 * n +
            0.52 * Math.tanh(4 * sin(t * 1.85 + d * 0.14 + n * 0.53)) +
            0.27 * noise(d * 2, t * 0.5)
          return [side * r * cos(angle), t - 2 + n * 0.45, -d + 0.19 * n]
        },
        ([x, y, z]) =>
          C(day && y < 9 ? 0x424b3b : stage === 2 ? 0x967053 : 0x6b6259).multiplyScalar(
            0.65 + 0.27 * sin(y * 2.3 + sin(z * 0.3)) + 0.35 * rand(),
          ),
        (end - start) / 4,
        (height * extent) / 4,
      )
  }
  for (let i = 0; i < 1120; i++) {
    const d = rr(-10, 80),
      x = rr(-width, width),
      r = abs(x) < 5 ? rr(0.045, 0.29) : rr(0.13, 1.65)
    if (wet && x > 3 && x < 10 && rand() < 0.91) continue
    if (stage === 4 && abs(x) > 3 && abs(x) < 9 && r > 0.31) continue
    lump(x, floor(x, d) - r * 0.17, d, r, r * 0.77, r * 0.86, day && abs(x) > 4 ? 0x64734c : 0x847c70, 0, 6)
  }
  // Gravel accumulates in fans instead of covering the whole path uniformly.
  const rockSeed = seed
  for (let i = 0; i < 180; i++) {
    const x = rr(-5, 5),
      d = rr(-6, 67)
    for (let k = 0; k < 9; k++) {
      const X = x + rr(-0.7, 0.7),
        D = d + rr(-0.6, 0.6),
        r = rr(0.024, 0.117)
      if (floor(X, D) < 0.09) continue
      lump(
        X,
        floor(X, D) + 0.008,
        D,
        r,
        r * rr(0.23, 0.68),
        r * 0.74,
        [0x6b655a, 0xa19989, 0x494642, 0x65543f][k % 4],
        0,
        5,
      )
    }
  }
  seed = rockSeed
  for (let i = 0; i < 81; i++) {
    const side = i % 2 ? 1 : -1,
      d = rr(-9, 80),
      x = side * rr(width * 0.58, width),
      h = rr(0.13, 0.65) * min(height, 44)
    lump(x, -1, d, rr(1, 4), h, rr(1, 4), 0x655e57, 1)
    if (!day && stage !== 5) lump(x * 0.59, height * 0.91, d, rr(1, 2.5), -h, 2, 0x756553, 1)
  }
  if (day) {
    for (let i = 0; i < 55; i++) {
      const x = rr(-width, width),
        y = rr(height * 0.54, height * 0.78)
      lump(x, y, rr(10, 15), rr(1, 4), rr(2, 6), rr(1, 4), 0x484637)
    }
    if (!stage) {
      for (let i = 0; i < 95; i++) {
        const d = rr(-6, 28),
          x = (i % 2 ? -1 : 1) * rr(8, 16)
        lump(x, rr(1, 6), d, rr(2, 5), rr(2, 8), rr(2, 6), 0x4c5553)
      }
      for (let i = 0; i < 21; i++) lump(rr(-13, 13), 14, rr(-5, 9), rr(2, 5), rr(2, 6), rr(2, 6), 0x514d42)
    }
    // Talus fragments on the edges of the stream, with flat broken faces.
    const previousSeed = seed
    for (let i = 0; i < 66; i++) {
      const d = rr(-3, 68),
        side = i % 2 ? 1 : -1
      const X = side > 0 ? 5.34 - 1.08 * sin(d * 0.31) : rr(-5.6, -4)
      for (let j = 0; j < 6; j++) {
        const x = X + rr(-0.53, 0.53),
          D = d + rr(-0.94, 0.94),
          r = rr(0.09, 0.56)
        lump(x, floor(x, D), D, r, r * rr(0.58, 1.14), r * 1.23, j % 3 ? 0x484944 : 0x657046, 0, 9)
      }
    }
    seed = previousSeed
    const ledges = outcrops()
    const crown = skylight(width, height)
    forest(width, height, ledges, crown)
    shaft(1, 22, height * 0.93, 6)
    shaft(-5, 29, height * 0.91, 2.5)
  } else if (stage === 2) {
    outcrops()
    for (let k = 0; k < 7; k++) {
      const x = k % 2 ? 5.25 : -5.05,
        d = k * 8 + 8.5
      lump(x, 1.5, d, 2.8, 2.7, 1.1, 0xa37852)
      fossilSlab(x, d, rr(0.82, 1.48), k * 1.21)
    }
  } else if (stage === 3) {
    cathedral()
  } else if (stage === 4) {
    for (let i = 0; i < 28; i++) gourBasin(rr(3.5, 6.9) * (i % 2 ? 1 : -1), i * 2.48, i)
  } else {
    rocks.type = 2
    grid(
      rocks,
      120,
      150,
      (u, v) => [(u - 0.5) * 60, v * 93, -64 + noise(12 * u, 16 * v) * 1.6 + sin(u * 160)],
      ([x, y]) => C(0xbe935d).multiplyScalar(0.76 + 0.18 * cos(x * 4 + y * 0.05)),
      16,
      28,
    )
    // Pale draperies of different depths extend down the final flowstone face.
    for (let k = 0; k < 21; k++) {
      const x = rr(-13, 13),
        h = rr(8, 61),
        top = rr(32, 92),
        w = rr(0.65, 2.21)
      rocks.type = 2
      grid(
        rocks,
        20,
        30,
        (u, v) => {
          const depth = sin(u * PI) ** 0.64,
            fold = cos(u * 20 + v * 2) + 0.32 * sin(u * 34 - v * 3)
          return [
            x + w * (u - 0.5) + v * 0.51,
            top - v * h + depth * (fold * 0.48 - 1.18) * v,
            -66 + depth * (3.42 + fold * 0.57) * (1 - v ** 6),
          ]
        },
        (_, u, v) => C(0xc8a77a).multiplyScalar(0.84 + 0.19 * cos(u * 20 + v * 2)),
      )
    }
    for (const x of [-0.5, 0.5]) tube([V(x, 0, -57), V(x, 45, -57.5), V(x, 94, -58)], 0.048, 0xff9336)
    for (let j = 0; j < 181; j++)
      tube([V(-0.53, j * 0.5, -57 - j / 181), V(0.53, j * 0.5, -57 - j / 181)], 0.04, 0xbba479)
    shaft(1, 54, 92, 4)
  }
  rocks.type = 1
  for (const d of [-13, 78]) {
    grid(
      rocks,
      60,
      50,
      (u, v) => [(u - 0.5) * width * 3, v * height * 1.15 - 3, -d + noise(u * 15, v * 13) * 3],
      C(0x373737),
      12,
      10,
    )
  }
  mist = []
  for (let i = 0; i < 45; i++) {
    const fog = new T.Sprite(
      new T.SpriteMaterial({
        map: hazeMap,
        color: day ? 0xcee5cf : 0x9dc5d4,
        depthWrite: false,
        opacity: rr(0.09, 0.21),
        transparent: true,
      }),
    )
    fog.scale.set(rr(9, 22), rr(1, 4), 1)
    fog.position.set(rr(-11, 14), rr(1.1, 3.8), -rr(9, 68))
    land.add(fog)
    mist.push(fog)
  }
  if (wet) river()
  specimen(level * 2, -1.6, 12)
  specimen(level * 2 + 1, 1.85, 37)
  shoreProfile()
  contactMap.needsUpdate = true
  bake(rocks)
  rocks = null
  const gate = V(0, floor(0, 57) + 1.4, -57)
  marks.push({ i: 12, focus: gate })
  if (stage !== 5) {
    const light = new T.PointLight(0xffc98b, 90, 12)
    light.position.copy(gate)
    land.add(light)
    for (let i = 0; i < 2; i++) tube([V(i ? 1 : -1, 0, -57), V(i ? 1 : -1, 3.4, -57)], 0.046, 0xffb850)
    tube([V(-1, 3.4, -57), V(0, 3, -57), V(1, 3.4, -57)], 0.05, 0xffdf94)
  }
  const particles = new T.BufferGeometry().setAttribute(
    'position',
    new T.Float32BufferAttribute(
      Array.from({ length: 1400 }, () => [rr(-10, 12), rr(0.4, 16), rr(-72, 6)]).flat(),
      3,
    ),
  )
  dust = new T.Points(
    particles,
    new T.PointsMaterial({
      map: hazeMap,
      color: 0xffe6ae,
      size: 0.036,
      opacity: 0.52,
      transparent: true,
      depthWrite: false,
    }),
  )
  land.add(dust)
  s = 0
  px = 0
  pitch = day ? 0.12 : stage === 3 ? 0.33 : stage === 5 ? 0.21 : 0
  yaw = 0
  climbing = false
  climb = 0
  $('zone').textContent = routes[level][0]
}

let audio,
  volume,
  noiseBuffer,
  echo,
  drip = 0
function ping(freq, duration = 0.25) {
  if (!audio || !sound) return
  const t = audio.currentTime,
    o = audio.createOscillator(),
    g = audio.createGain()
  o.frequency.setValueAtTime(freq, t)
  o.frequency.exponentialRampToValueAtTime(freq * 1.36, t + duration)
  g.gain.setValueAtTime(0.09, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  o.connect(g).connect(volume)
  g.connect(echo)
  o.start()
  o.stop(t + duration)
}
function footstep() {
  if (!sound || !audio) return
  const t = audio.currentTime,
    src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    gain = audio.createGain()
  src.buffer = noiseBuffer
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(wet && floor(px, s) < 0 ? 2800 : 1150, t)
  filter.frequency.exponentialRampToValueAtTime(140, t + 0.16)
  gain.gain.setValueAtTime(0.55, t)
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.17)
  src.connect(filter).connect(gain).connect(volume)
  gain.connect(echo)
  src.start(t, Math.random() * 3, 0.18)
}
function ambience() {
  if (!sound || !window.AudioContext) return
  if (!audio) {
    audio = new AudioContext()
    volume = audio.createGain()
    volume.connect(audio.destination)
    const b = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate),
      a = b.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
    noiseBuffer = b
    // A short synthetic impulse response leaves a diffuse cave tail after each step.
    echo = audio.createConvolver()
    const impulse = audio.createBuffer(2, Math.floor(audio.sampleRate * 1.8), audio.sampleRate)
    for (let side = 0; side < 2; side++) {
      const data = impulse.getChannelData(side)
      for (let i = Math.floor(audio.sampleRate * 0.06); i < data.length; i++)
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3
    }
    echo.buffer = impulse
    const reverb = audio.createGain()
    reverb.gain.value = 0.46
    echo.connect(reverb).connect(volume)
    const src = audio.createBufferSource(),
      filter = audio.createBiquadFilter()
    src.buffer = b
    src.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = 460
    src.connect(filter).connect(volume)
    src.start()
  }
  audio.resume().catch(() => {})
  volume.gain.setTargetAtTime(wet ? 0.32 : 0.13, audio.currentTime, 0.14)
}
const keys = new Set(),
  panel = $('panel'),
  stick = $('stick'),
  view = $('view')
let axis = [0, 0],
  hold = false,
  scanStart = null,
  progress = 0,
  drag = null,
  flash = 0,
  next = 0,
  aimed = false,
  range = 0,
  point = null
function release() {
  tracking = null
  keys.clear()
  axis = [0, 0]
  hold = false
  drag = null
  progress = 0
  scanStart = null
  stick.firstChild.style.transform = ''
}
function pause() {
  playing = false
  release()
  $('overlay').hidden = true
  if (audio) volume.gain.setTargetAtTime(0, audio.currentTime, 0.12)
  if (!panel.open) panel.showModal()
}
function resume() {
  if (climb >= 90) build(0)
  panel.close()
  playing = true
  $('overlay').hidden = false
  ambience()
  view.focus()
}
function title(mode = 'start') {
  pause()
  const end = mode === 'win',
    first = mode === 'start'
  panel.innerHTML =
    '<article><small>VIỆT NAM　 /　 SƠN ĐOÒNG</small><h1>拾光洞天<span>韩松洞</span></h1><em>' +
    (end
      ? '考察完成　·　12 / 12'
      : first
        ? '地下探察　 /　 06 洞段　·　12 份记录'
        : '考察暂停　 /　' + routes[stage][0]) +
    '</em><p>' +
    (end
      ? '你越过了越南长城。溪流、化石和结晶留在了洞中，你带回的是一本完整的野外图鉴。'
      : '沿山涧走进地下雨林，借头灯追寻晶体的反光。靠近光点，瞄准后长按扫描，把发现收进《矿物图鉴》。') +
    '</p><footer><button id="go" class="primary">' +
    (end ? '重访洞口' : first && !found.size ? '进入山涧　→' : '继续考察　→') +
    '</button><button id="atlas">矿物图鉴　' +
    found.size +
    '/12</button></footer><p style="font-size:13px;color:#a7c6c2">WASD 移动 · 拖动环顾 · Shift 快走 · E 扫描<br>触屏用左侧摇杆，点击金色标记可对准目标</p></article>'
  $('go').onclick = () => {
    if (end) build(0)
    resume()
    tell(routes[stage][1], 5)
  }
  $('atlas').onclick = journal
}
function icon(canvas, i) {
  const c = canvas.getContext('2d')
  canvas.width = 180
  canvas.height = 110
  c.translate(90, 89)
  c.strokeStyle = '#fff8'
  c.lineWidth = 1
  const color = '#' + specimens[i][3].toString(16)
  for (let k = 0; k < 10; k++) {
    const a = k * 2.4,
      r = 12 * Math.sqrt(k),
      x = cos(a) * r,
      y = sin(a) * r * 0.36
    c.save()
    c.translate(x, y - 6)
    c.beginPath()
    const grad = c.createLinearGradient(-10, -32, 12, 3)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.4, color)
    grad.addColorStop(1, '#29464c')
    c.fillStyle = grad
    if ([5, 9, 11].includes(i)) {
      c.translate(-x, -y - k * 6)
      c.ellipse(0, 0, (i === 5 ? 20 : 48) - k, 10, 0, 0, tau)
      if (i === 5) c.ellipse(0, 0, 6, 4, 0, 0, tau, true)
    } else if (i === 8) c.arc(0, y - 17, 13, 0, tau)
    else if (i === 2 || i === 4) {
      c.lineWidth = i === 4 ? 7 : 4
      c.strokeStyle = grad
      c.moveTo(0, 0)
      c.bezierCurveTo(-25, -32, 30, -37, x * 0.4, -66)
      c.stroke()
      c.restore()
      continue
    } else {
      c.rotate(x * 0.016)
      const w = i === 1 ? 3 : 10,
        h = 70 - r * 0.66
      if (i === 3) c.ellipse(0, -18, w, 27, 0, 0, tau)
      else if (i === 10) {
        c.moveTo(-w, -h)
        c.lineTo(w, -h)
        c.lineTo(0, 0)
      } else {
        c.moveTo(-w, 0)
        c.lineTo(-w, -h * 0.7)
        c.lineTo(0, -h)
        c.lineTo(w, -h * 0.7)
        c.lineTo(w, 0)
      }
    }
    c.closePath()
    c.fill('evenodd')
    c.stroke()
    c.restore()
  }
}
function journal() {
  pause()
  panel.innerHTML =
    '<div id="journal"><button style="float:right" id="back">返回探索 ×</button><small>野外手记　 /　' +
    found.size +
    ' OF 12</small><h2>矿物图鉴</h2><div id="steps"></div><div id="grid"></div><p id="detail">点击已记录的标本查看形成过程。记录包括矿物、沉积形态与化石。</p><hr><p>路线说明 · 韩松洞全长约 9 公里，主通道部分地段宽约 200 米、高约 150 米。游戏压缩步行距离，将 1 号天窗的光束与 2 号天窗的雨林合并呈现。标本分布和光谱为教学模拟，并非现场实测或导航地图。</p><p>地貌参考　<a target="_blank" rel="noopener" href="https://oxalisadventure.com/son-doong-360-degree-video">Oxalis · 韩松洞考察</a></p></div>'
  $('back').onclick = resume
  routes.forEach(([name, info], i) => {
    const b = document.createElement('button')
    b.disabled = i > openStage()
    b.textContent = i + 1 + ' ' + name
    b.classList.toggle('on', stage === i)
    b.onclick = () => {
      if (stage !== i) build(i)
      resume()
      tell(info, 5)
    }
    $('steps').append(b)
  })
  specimens.forEach(([name, shape, desc], i) => {
    const b = document.createElement('button'),
      yes = found.has(i)
    b.innerHTML = '<canvas></canvas>' + (yes ? name : '◇ ' + shape)
    if (yes) icon(b.firstChild, i)
    else {
      b.firstChild.style.background = 'radial-gradient(circle,#40606055,transparent 65%)'
      b.style.borderStyle = 'dashed'
    }
    b.onclick = () => {
      $('detail').textContent =
        routes[i >> 1][0] + ' · ' + (yes ? name + ' ｜ ' + desc : '追光提示　寻找' + shape + '。')
      for (const el of $('grid').children) el.classList.toggle('on', el === b)
    }
    $('grid').append(b)
  })
}
function tell(text, seconds = 3) {
  $('message').textContent = text
  $('message').hidden = false
  flash = clock + seconds
}
function updateLight() {
  $('light').classList.toggle('on', lamp)
  head.visible = lamp
}
let tracking = null
function guide() {
  if (!point || climbing) return
  tracking = point
  const delta = point.focus.clone().sub(cam.position)
  yaw = Math.atan2(-delta.x, -delta.z)
  pitch = clamp(Math.atan2(delta.y, hypot(delta.x, delta.z)), -1.45, 1.45)
}
function complete() {
  tracking = null
  progress = 0
  scanStart = null
  hold = false
  keys.delete('KeyE')
  ping(710, 0.52)
  if (point.i !== 12) {
    found.add(point.i)
    save()
    const spec = specimens[point.i]
    tell('已收录 · ' + spec[0] + '　' + spec[2], 5)
  } else if (stage < 5) {
    build(stage + 1)
    save()
    ambience()
    tell(routes[stage][1], 5)
  } else if (!climbing) {
    climbing = true
    px = 0
    s = 55.5
    yaw = 0
    pitch = 1.13
    tell('已扣入绳索 · 按住 W 或攀登键上升，松开休息')
  }
}
function move(dt) {
  const key = (k) => Number(keys.has(k))
  if (climbing) {
    if (hold || key('KeyW') || key('KeyE') || axis[1] > 0.3) {
      const prev = climb
      climb = min(90, climb + dt * 7.5)
      if (Math.floor(prev / 2) !== Math.floor(climb / 2)) ping(126, 0.11)
      if (climb >= 90) {
        won = true
        save()
        title('win')
        return
      }
    }
    s = 55.5 + climb / 90
  } else {
    const a = key('KeyD') - key('KeyA') + axis[0],
      b = key('KeyW') - key('KeyS') + axis[1]
    const speed = ((key('ShiftLeft') || key('ShiftRight') ? 8.5 : 4.65) * dt) / max(1, hypot(a, b))
    if (a || b) {
      const old = step
      step += speed * hypot(a, b) * 1.95
      if (Math.floor(old / PI) !== Math.floor(step / PI)) footstep()
      px = clamp(px + speed * (a * cos(yaw) - b * sin(yaw)), -6, wet ? 5.5 : 6)
      s = clamp(s + speed * (a * sin(yaw) + b * cos(yaw)), -5, 60)
      for (const { focus: p, i } of marks)
        if (i < 12) {
          const dx = px - p.x,
            dz = s + p.z,
            r = hypot(dx, dz)
          if (r < 1.14) {
            const nudge = found.has(i) && b > 0 ? Math.sign(-p.x) * speed * 0.84 : 0
            px = p.x + (dx * 1.14) / (r || 1) + nudge
            s = -p.z + (dz * 1.14) / (r || 1)
          }
        }
      px = clamp(px, -bankLimit(bounds[0], s), bankLimit(bounds[1], s))
    }
  }
  yaw += dt * 1.65 * (key('ArrowLeft') - key('ArrowRight'))
  pitch = clamp(pitch + dt * (key('ArrowUp') - key('ArrowDown')), -1.48, 1.48)
}
const v = V(),
  dir = V(),
  proj = V()
function hud() {
  const pending = marks.filter((m) => m.i < 12 && !found.has(m.i))
  point =
    pending.sort(
      (a, b) => a.focus.distanceToSquared(cam.position) - b.focus.distanceToSquared(cam.position),
    )[0] ?? marks[2]
  if (point.i !== next) {
    scanStart = null
    tracking = null
  }
  next = point.i
  const gate = next === 12
  v.copy(point.focus).sub(cam.position)
  range = v.length()
  const dot = dir.dot(v.normalize())
  aimed = dot > (range < 2 ? 0.9 : 0.978)
  head.intensity = next === 12 ? 72 : clamp(range * range * 1.4, 2, 72)
  proj.copy(point.focus).project(cam)
  const onScreen = dot > 0 && abs(proj.x) < 0.9 && abs(proj.y) < 0.8
  const tag = $('target'),
    sign = v.x * cos(yaw) - v.z * sin(yaw)
  tag.style.left = (onScreen ? 50 + proj.x * 50 : sign > 0 ? 85 : 15) + '%'
  tag.style.top = (onScreen ? 50 - proj.y * 50 : 55) + '%'
  tag.innerHTML =
    '<b>' +
    (onScreen ? '' : sign > 0 ? '右转 › ' : '‹ 左转 ') +
    (gate ? (stage === 5 ? '攀登绳' : '下一洞段') : '反光点') +
    ' · ' +
    range.toFixed(1) +
    ' m</b><i></i>'
  tag.hidden = climbing || (range < 3.3 && aimed)
  $('count').textContent = '0' + (stage + 1) + ' / 06　·　图鉴 ' + found.size + ' / 12'
  $('compass').textContent = '┈　' + (((Math.round((-yaw * 180) / PI) % 360) + 360) % 360) + '°　┈'
  const ready = range <= 4 && aimed && (gate || lamp)
  if ((hold || keys.has('KeyE')) && ready && !climbing) {
    scanStart ??= performance.now()
    progress = min(1, (performance.now() - scanStart) / (gate ? 600 : 1450))
  } else {
    progress = 0
    scanStart = null
  }
  $('scan').style.setProperty('--p', progress * 100 + '%')
  $('scan').textContent = climbing
    ? '按住攀登'
    : gate
      ? stage === 5
        ? '长按 E 接入绳索'
        : '长按 E 进入下一段'
      : '长按 E 扫描'
  $('hint').textContent = climbing
    ? '越南长城　' + climb.toFixed(1) + ' / 90 m'
    : range > 4
      ? gate
        ? '本段记录完整，前往' + (stage === 5 ? '攀登绳' : '下一段')
        : '跟随金色标记 · 靠近至 4 米内'
      : !aimed
        ? '拖动对准目标，或点击金色标记'
        : !gate && !lamp
          ? '打开头灯照亮晶体'
          : gate
            ? '已抵达 · ' + (stage === 5 ? '接入绳索' : '继续深入')
            : '已锁定 · ' + specimens[next][1]
  if (clock > flash) $('message').hidden = true
  if (progress >= 1) complete()
}

function drawInstrument() {
  const c = $('instrument').getContext('2d')
  c.clearRect(0, 0, 480, 490)
  function box(x, y, w, h, r, fill, stroke = '#000') {
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = fill
    c.fill()
    c.strokeStyle = stroke
    c.lineWidth = 3
    c.stroke()
  }
  const casing = c.createLinearGradient(100, 0, 375, 0)
  ;['#182024', '#46565c', '#2d3a3c', '#121b1d'].forEach((col, i) => casing.addColorStop(i / 3, col))
  box(162, 30, 158, 80, 19, casing)
  box(173, 17, 136, 28, 9, '#202f32')
  box(198, 14, 86, 8, 4, '#71d3ce')
  box(87, 73, 304, 440, 38, casing)
  box(105, 95, 268, 288, 14, '#0a1114', '#657378')
  box(119, 109, 240, 257, 8, '#07282c', '#192429')
  c.textAlign = 'left'
  c.fillStyle = '#9cfcec'
  c.font = 'bold 19px monospace'
  c.fillText('SPECTRA  /  12', 136, 145)
  c.strokeStyle = '#1e5454'
  c.lineWidth = 1
  for (let i = 0; i < 7; i++) {
    c.beginPath()
    c.moveTo(138, 169 + i * 18)
    c.lineTo(339, 169 + i * 18)
    c.stroke()
  }
  const grad = c.createLinearGradient(138, 0, 338, 0)
  ;['#bd9aff', '#7ddfff', '#58ffc8', '#ffe97e', '#ff9571'].forEach((x, i) => grad.addColorStop(i / 4, x))
  c.strokeStyle = grad
  c.lineWidth = 4
  c.beginPath()
  for (let x = 0; x < 200; x++) {
    const intensity = next === 12 ? 0.06 : clamp((aimed ? 7 : 2) / range, 0.08, 1)
    const f = sin(x * 0.14 + next) + cos(x * 0.32 + next * 3) + sin(x * 0.057 * (next + 1))
    c.lineTo(138 + x, 273 - intensity * (f + 3) ** 2 * 3 - 4 * sin(x * 2 + clock * 7))
  }
  c.stroke()
  c.fillStyle = grad
  c.fillRect(138, 287, 200, 5)
  c.font = 'bold 23px monospace'
  c.fillStyle = '#acebd9'
  c.fillText(
    climbing
      ? 'ASC ' + Math.round(climb) + ' m'
      : progress
        ? 'SCAN ' + Math.floor(progress * 100) + ' %'
        : next === 12
          ? 'ROUTE  OPEN'
          : aimed && range <= 4
            ? 'LOCK  /  ' + (next + 1)
            : 'SEARCH ...',
    137,
    335,
  )
  box(143, 397, 194, 45, 10, '#ae7131')
  box(159, 408, 163, 18, 7, '#ffc885')
  for (let i = 0; i < 4; i++) box(336 + i * 6, 262 + i * 52, 122 - i * 5, 62, 28, casing)
  box(13, 288, 135, 86, 40, casing)
  $('instrument').style.transform = 'translateY(' + sin(step) * 3 + 'px) rotate(-8deg)'
}
// Only lower internal 3D resolution if rendering consistently misses frame time.
// HUD and field notes retain native resolution.
let scale = 1,
  slow = 0,
  fast = 0
function adapt(elapsed) {
  slow = elapsed > 46 ? slow + 1 : 0
  fast = elapsed < 21 ? fast + 1 : 0
  if (slow >= 10 && scale > 0.6) {
    scale = max(0.6, scale - 0.2)
    slow = 0
    resize()
  } else if (fast >= 120 && scale < 1) {
    scale = min(1, scale + 0.2)
    fast = 0
    resize()
  }
}
function resize() {
  cam.aspect = innerWidth / innerHeight
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(min(devicePixelRatio, 1.5, 1500 / innerWidth) * scale)
  renderer.setSize(innerWidth, innerHeight, false)
}
addEventListener('resize', resize)
resize()
$('light').onclick = () => {
  lamp = !lamp
  updateLight()
}
$('book').onclick = journal
$('menu').onclick = () => title('pause')
$('audio').onclick = () => {
  sound = !sound
  $('audio').textContent = sound ? '声景' : '静音'
  if (sound) ambience()
  else if (audio) volume.gain.value = 0
}
panel.oncancel = (e) => {
  e.preventDefault()
  resume()
}
addEventListener('blur', release)
addEventListener('keydown', (e) => {
  if (!playing && e.code === 'KeyB' && !e.repeat && panel.open && $('journal')) {
    resume()
    return
  }
  if (!playing) return
  if (e.code === 'Escape') {
    e.preventDefault()
    title('pause')
    return
  }
  if (e.code === 'KeyB' && !e.repeat) {
    journal()
    return
  }
  if (e.code === 'KeyF' && !e.repeat) $('light').click()
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  if (e.code.startsWith('Arrow') || ['KeyA', 'KeyD', 'KeyS'].includes(e.code)) tracking = null
  keys.add(e.code)
})
addEventListener('keyup', (e) => {
  keys.delete(e.code)
  if (e.code === 'KeyE' && !hold) scanStart = null
})
view.onpointerdown = (e) => {
  if (!playing) return
  view.setPointerCapture(e.pointerId)
  drag = [e.clientX, e.clientY, e.pointerId]
}
view.onpointermove = (e) => {
  if (!drag || drag[2] !== e.pointerId) return
  tracking = null
  yaw -= (e.clientX - drag[0]) * 0.005
  pitch = clamp(pitch - (e.clientY - drag[1]) * 0.005, -1.48, 1.48)
  drag = [e.clientX, e.clientY, e.pointerId]
}
view.onlostpointercapture = () => (drag = null)
$('target').style.pointerEvents = 'auto'
$('target').style.cursor = 'pointer'
$('target').onclick = guide
stick.onpointerdown = (e) => {
  stick.setPointerCapture(e.pointerId)
  stick.onpointermove(e)
}
stick.onpointermove = (e) => {
  if (!stick.hasPointerCapture(e.pointerId)) return
  const r = stick.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.height / 2,
    z = max(hypot(x, y), 30)
  axis = [x / z, -y / z]
  stick.firstChild.style.transform = 'translate(' + (x / z) * 26 + 'px,' + (y / z) * 26 + 'px)'
}
stick.onlostpointercapture = () => {
  axis = [0, 0]
  stick.firstChild.style.transform = ''
}
$('scan').onpointerdown = (e) => {
  e.currentTarget.setPointerCapture(e.pointerId)
  hold = true
}
$('scan').onlostpointercapture = () => {
  hold = false
  if (!keys.has('KeyE')) scanStart = null
}
let last = performance.now(),
  frameId = 0
function frame(now) {
  requestAnimationFrame(frame)
  if (!playing && (now - last < 140 || $('journal'))) return
  const dt = min(0.18, (now - last) * 0.001)
  const previousTime = last
  last = now
  clock += min(0.55, (now - previousTime) * 0.001)
  if (playing) {
    adapt(now - previousTime)
    move(dt)
  }
  cam.position.set(px, max(0.09, floor(px, s)) + 1.68 + 0.042 * sin(step) + climb, -s)
  if (playing && tracking && tracking === point && !climbing) guide()
  cam.rotation.set(pitch, yaw, 0, 'YXZ')
  if (!playing) {
    cam.rotation.y -= 0.17 + 0.06 * sin(clock * 0.23)
    cam.rotation.x += 0.075
  }
  cam.updateMatrixWorld()
  cam.getWorldDirection(dir)
  head.position.copy(cam.position)
  head.target.position.copy(cam.position).add(dir)
  if (playing) {
    const previous = stage
    hud()
    if (stage !== previous) return
    drawInstrument()
    if (clock > drip) {
      ping(rr(480, 910), 0.16)
      drip = clock + rr(1.6, 5)
    }
  }
  mist.forEach((o, i) => {
    o.position.x += dt * 0.32 * sin(i + clock * 0.37)
  })
  breeze.value = clock
  dust.position.x = sin(clock * 0.22) * 1.1
  dust.position.y = sin(clock * 0.42) * 0.68
  for (const m of marks) if (m.lamp) m.lamp.intensity = found.has(m.i) ? 0.15 : 1.22 + 0.52 * sin(clock * 3)
  if (water) {
    water.material.uniforms.time.value = clock
    if (frameId++ % 3 === 0 || water.userData.fresh !== true) {
      water.userData.fresh = true
      mirror.copy(cam)
      mirror.position.y *= -1
      mirror.rotation.x *= -1
      water.visible = false
      renderer.clippingPlanes = cut
      renderer.setRenderTarget(reflection)
      renderer.render(scene, mirror)
      renderer.setRenderTarget(null)
      renderer.clippingPlanes = []
      water.visible = true
    }
  }
  renderer.render(scene, cam)
}
build(clamp(Number.isInteger(saved.stage) ? saved.stage : 0, 0, openStage()))
updateLight()
title()
requestAnimationFrame(frame)
