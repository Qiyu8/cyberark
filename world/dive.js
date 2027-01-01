import { leviathans, createOceanLife } from './ocean-life.js'
import { collection, grades, rollSpecimen, keepSpecimen, createAquarium } from './aquarium.js'
import { nearestUnseen, marineLife, populateReef, journalCount, firstBonus, drawBottom } from './reef-life.js'
import { createDiveHero } from './dive-hero.js'
import { createDiveFluid } from './dive-fluid.js'
import { createDiveMotion } from './dive-motion.js'
import { blocked, clearShot, reefFloor, ruins, waypoint } from './reef-space.js'
export { reefFloor }
import { reefMaterials, fishGeometry, fishSkin, bubbleSkin, swimSchool } from './reef-render.js'
import { mountTrials } from './dive-trials.js'
import * as T from '../vendor/three.module.min.js'

// Depth ranges in metres.
const shoals = [
  ['小丑鱼', 0xff6825, 0xfff4db, 0, 1.8],
  ['蓝唐王鱼', 0x246eff, 0xffde51, 0, 4.4],
  ['蝴蝶鱼', 0xffcb16, 0x263753, 0, 6.8],
  ['红鲷', 0xf64664, 0xffb789, 8, 10.1],
  ['狮子鱼', 0xaf2549, 0xffdfaa, 11, 13.1],
  ['灯笼鱼', 0x3955a5, 0x4dfbde, 16, 16.6],
]
const originalCount = shoals.length
for (const a of marineLife) shoals.push([a.name])
const clamp = T.MathUtils.clamp
const surface = -1.04
export function airCapacity(relic, level = 0) {
  return 100 + (relic ? 45 : 0) + clamp(Math.floor(Number(level) || 0), 0, 3) * 20
}

// Both passages keep the same simulation and camera as free swimming.
export function waterPassage(enter, start, progress) {
  const t = T.MathUtils.smoothstep(progress, 0, 1)
  const arc = Math.sin(Math.PI * t)
  if (enter) {
    return {
      x: -4.3 + 2.3 * t,
      y: 0.05 - 4.45 * (1 - (1 - t) ** 1.7),
      pitch: -1.17 * (1 - t * t),
      zoom: 1 - 0.38 * (1 - t),
      lift: -0.3 * arc,
    }
  }
  return {
    x: start.x + 0.27 * start.dir * t,
    y: start.y + (1.1 - start.y) * t,
    pitch: 1.25 * t,
    zoom: 1 - 0.43 * t,
    lift: 0.22 * arc,
  }
}

export function catchFish(state, kind) {
  const name = shoals[kind][0]
  const fresh = !state.species.includes(name)
  if (fresh) state.species.push(name)
  state.total++
  state.food++
  const profile = marineLife[kind - originalCount]
  const count = journalCount(state.species)
  return { fresh, count, bonus: fresh && profile ? firstBonus(profile, count) : 0 }
}
export function consumeFish(state, energy) {
  if (!state.food || energy >= 100) return energy
  state.food--
  return Math.min(100, energy + 40)
}
export function openRelic(state, x, y, z = 0) {
  if (state.relic || state.species.length < 3 || Math.hypot(x - 24, y + 18.8, z) > 2.2) return false
  state.relic = true
  return true
}

// Shared, instanced shapes keep the cost of growing a reef independent of coral density.
function palette(scene, clock, camera) {
  const bed = reefMaterials(scene, clock, reefFloor)
  const skin = fishSkin(clock)
  const shapes = {
    bubble: new T.PlaneGeometry(2, 2),
    jelly: new T.SphereGeometry(1, 32, 16, 0, Math.PI * 2, 0, 1.74),
    tendril: new T.CylinderGeometry(1, 0.12, 2, 5, 18),
    leaf: new T.SphereGeometry(1, 7, 12),
    halo: new T.PlaneGeometry(2, 2),
    rock: new T.DodecahedronGeometry(1, 1),
    ball: new T.SphereGeometry(1, 16, 10),
    box: new T.BoxGeometry(),
    tube: new T.CylinderGeometry(1, 1, 1, 9),
    peak: new T.ConeGeometry(1, 1, 8),
    glow: new T.SphereGeometry(1, 8, 6),
    wave: new T.TorusGeometry(1, 0.012, 5, 72),
    ring: new T.TorusGeometry(1, 0.055, 5, 14),
  }
  const matte = new T.MeshStandardMaterial({ roughness: 0.74 })
  const gloss = new T.MeshStandardMaterial({ roughness: 0.33 })
  gloss.onBeforeCompile = (shader) => {
    shader.uniforms.tide = clock
    shader.vertexShader =
      'varying vec3 diverPos;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      diverPos=(instanceMatrix*vec4(transformed,1.)).xyz;`,
      )
    shader.fragmentShader =
      'uniform float tide;varying vec3 diverPos;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 uvSea=diverPos.xz+diverPos.y*vec2(.42,.75);
      uvSea+=.15*sin(uvSea.yx*4.+tide*.73);
      float ray=abs(sin(uvSea.x*4.1+tide)+sin(uvSea.y*5.2-tide*.49));
      float sun=exp(min(diverPos.y,0.)*.104);
      outgoingLight*=mix(vec3(.32,.57,.86),vec3(.87,1.,1.),sun);
      outgoingLight+=vec3(.37,.74,.83)*sun*max(normal.y,0.)*(.13+.58*exp(-ray*6.));
      #include <opaque_fragment>`,
      )
  }
  const glow = new T.MeshBasicMaterial()
  matte.onBeforeCompile = (shader) => {
    shader.uniforms.diveClock = clock
    shader.vertexShader =
      'varying vec3 reefPosition;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nreefPosition=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 reefPosition;uniform float diveClock;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
       vec2 uvReef=reefPosition.xz+reefPosition.y*vec2(.4,.55);
       uvReef+=.22*sin(uvReef.yx*2.5+.5*diveClock);
       float wave=sin(uvReef.x*2.7+diveClock)+sin(uvReef.y*3.2-.35*diveClock)+.6*sin(dot(uvReef,vec2(3.2,1.8)));
       float caustic=1.-smoothstep(0.,.26,abs(wave));
       outgoingLight+=vec3(.08,.21,.17)*caustic*smoothstep(-17.,-4.,reefPosition.y)*max(normal.y,0.);
       vec2 sand=reefPosition.xz*vec2(2.,6.);
       float ripples=sin(sand.y+.66*sin(sand.x)+sin(sand.y*.42+sand.x));
       float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
       outgoingLight*=1.+(.068*ripples+.085*(grain-.5))*smoothstep(.28,.92,normal.y);
       float distant=smoothstep(1.,9.,-reefPosition.z);
       float deep=smoothstep(-16.,-6.,reefPosition.y);
       outgoingLight*=mix(vec3(.23,.26,.56),vec3(.78,1.,1.),deep);
       outgoingLight=mix(outgoingLight,vec3(.002,.10,.24)*(.19+.81*deep),distant*.83);
       #include <opaque_fragment>
    `,
      )
  }
  const leaf = new T.MeshStandardMaterial({ roughness: 0.55 })
  leaf.onBeforeCompile = (shader) => {
    shader.uniforms.flow = clock
    shader.vertexShader =
      'uniform float flow; varying float blade;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
       blade = position.y*.5+.5;
       float phase=instanceMatrix[3].x*2.1+flow*1.25;
       transformed.x += blade*(1.55*sin(phase+blade*5.)+.45*sin(blade*11.+phase));`,
      )
    shader.fragmentShader =
      'varying float blade;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `outgoingLight *= mix(vec3(.05,.12,.31),vec3(1.2,1.,.87),blade);
       #include <opaque_fragment>`,
      )
  }
  const halo = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v; varying vec3 tint;
      void main(){
        v=position.xy;
        tint=instanceColor;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 v; varying vec3 tint;
      void main(){
        float d=dot(v,v);
        gl_FragColor=vec4(tint,.42*exp(-6.*d)+.4*exp(-35.*d));
      }`,
  })
  const jelly = new T.ShaderMaterial({
    uniforms: { flow: clock },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `uniform float flow; varying vec3 tint; varying vec2 v; varying float rim;
    void main(){
      tint=instanceColor;
      vec3 q=position;
      v=uv;
      float a=uv.x*50.265;
      float t=flow*2.4+instanceMatrix[3].x;
      if(instanceMatrix[0][0]>.04){
        q.y+=.077*sin(a*2.+t)*pow(1.-uv.y,3.);
      }else{
        q.x+=sin(7.*uv.y+t)*7.*(1.-uv.y);
        q.z+=cos(5.*uv.y+t)*5.*(1.-uv.y);
      }
      vec4 eye=modelViewMatrix*instanceMatrix*vec4(q,1.);
      rim=1.-abs(dot(normalize(mat3(modelViewMatrix*instanceMatrix)*normal),normalize(-eye.xyz)));
      gl_Position=projectionMatrix*eye;
    }`,
    fragmentShader: `varying vec3 tint;varying vec2 v;varying float rim;
    void main(){
      float c=.085+.32*pow(rim,3.)+.09*pow(.5+.5*cos(v.x*50.265),9.)+.35*exp(-v.y*29.);
      gl_FragColor=vec4(tint,c);
    }`,
  })
  const materials = { halo, jelly, tendril: jelly, leaf, wave: glow, ring: glow, glow, ball: gloss }
  materials.bubble = bubbleSkin()
  materials.rock = bed.rock
  shapes.masonry = shapes.box.clone()
  shapes.pillar = shapes.tube.clone()
  materials.masonry = materials.pillar = bed.rock
  for (let i = 0; i < shoals.length; i++) {
    const profile = marineLife[i - originalCount]
    if (profile?.depth === 0) continue
    shapes['fish' + i] = fishGeometry(i, profile)
    materials['fish' + i] = skin
  }
  const obj = new T.Object3D()
  const color = new T.Color()
  const meshes = []
  function batch(animated, destination = scene, lens = camera) {
    const pools = {}
    function add(shape, col, x, y, z, w, h, d, angle = 0, yaw = 0) {
      if (shape === 'rock') col = 0xbdebea
      if (!animated && (shape === 'tube' || shape === 'box') && z < -3 && w > 0.3) {
        shape = shape === 'tube' ? 'pillar' : 'masonry'
        col = 0xb7ddcf
      }
      const pool = (pools[shape] ??= { items: [], count: 0 })
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      if (['halo', 'bubble'].includes(shape)) obj.quaternion.copy(lens.quaternion)
      else obj.rotation.set(0, yaw, angle, 'YXZ')
      obj.updateMatrix()
      if (!pool.mesh) pool.items.push([col, obj.matrix.clone()])
      else {
        pool.mesh.setMatrixAt(pool.count, obj.matrix)
        pool.mesh.setColorAt(pool.count++, color.setHex(col))
      }
    }
    function commit() {
      for (const [key, pool] of Object.entries(pools)) {
        if (!pool.mesh) {
          const material = materials[key] ?? matte
          // Each ranked swimmer has its own geometry and one resident.
          const capacity = key.startsWith('fish')
            ? Number(key.slice(4)) < originalCount
              ? 16
              : 1
            : pool.items.length + (animated ? 500 : 0)
          const m = new T.InstancedMesh(shapes[key], material, capacity)
          if (animated) {
            m.frustumCulled = false
            m.instanceMatrix.setUsage(T.DynamicDrawUsage)
          }
          pool.items.forEach(([col, matrix], i) => {
            m.setMatrixAt(i, matrix)
            m.setColorAt(i, color.setHex(col))
          })
          m.count = pool.items.length
          pool.items = []
          destination.add(m)
          meshes.push(m)
          pool.mesh = m
        } else {
          pool.mesh.count = pool.count
          pool.mesh.instanceMatrix.needsUpdate = true
          pool.mesh.instanceColor.needsUpdate = true
          pool.count = 0
        }
      }
    }
    return { add, commit }
  }
  return {
    batch,
    dispose() {
      bed.dispose()
      skin.dispose()
      materials.bubble.dispose()
      for (const m of meshes) m.dispose()
      for (const resource of [...Object.values(shapes), matte, gloss, glow, leaf, halo, jelly])
        resource.dispose()
    },
  }
}

function reef(batch) {
  let seed = 545
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pick = (arr) => arr[Math.floor(rnd() * arr.length)]
  const add = batch.add
  const stone = [0x254769, 0x345c78, 0x377280, 0x25657a, 0x336383]
  const coral = [0xff7847, 0xff477e, 0xfba840, 0xd467cd, 0xed345d]
  for (let x = -44; x < 58; x += 1.5) {
    add('rock', pick(stone), x, reefFloor(x) - 3.5, -7, 3, 2 + rnd() * 3, 2, rnd() * 0.65)
    add('rock', pick(stone), x, reefFloor(x) - 1.5, -4, 2, 1.8, 1.8)
    add('rock', pick(stone), x, reefFloor(x) - 3.95, 1.35, 1.82, 2.7, 1.5)
  }
  // Remnants of an archway frame the treasure chamber.
  for (const [x, base] of ruins) {
    for (const side of [-1, 1]) {
      const u = x + side * 2.6
      add('tube', 0x386373, u, base - 2.6, -4, 0.78, 5.4, 0.78)
      for (let j = 0; j < 6; j++)
        add('tube', j % 2 ? 0x629394 : 0x59868a, u, base + j * 0.91, -4, 0.58, 0.88, 0.58)
      for (const j of [0, 5]) add('box', 0x93bdac, u, base + j, -4, 1.75, 0.47, 1.74)
    }
    add('box', 0x66958e, x, base + 5.6, -4, 7, 0.7, 1.8)
    for (let j = -3; j <= 3; j++)
      add('box', 0x599189, x + j, base + 6.1, -4, 1.1, 0.7 + (3 - Math.abs(j)) * 0.43, 1.6)
    for (const side of [-1, 1]) {
      const u = x + side * 2.6
      for (const h of [0.4, 0.62, 4.36, 4.6]) add('tube', 0x93bdac, u, base + h, -4, 0.69, 0.115, 0.69)
      for (let i = -2; i <= 2; i++)
        add('tube', 0x467678, u + i * 0.195, base + 2.48, -3.47 - i * i * 0.035, 0.055, 3.66, 0.055)
      for (let i = 0; i < 8; i++)
        add('rock', 0x257673, u + rnd() * 1.4 - 0.7, base + 6.27, -3.5, 0.45, rnd() * 0.46, 0.45)
    }
    add('halo', 0x53ffec, x, base + 5.6, -2.8, 1.8, 1.8, 1)
    add('box', 0x365273, x, base + 5.6, -3.06, 0.86, 0.86, 0.1, Math.PI / 4)
    add('glow', 0xc0fff6, x, base + 5.6, -2.9, 0.12, 0.28, 0.1)
    add('ring', 0x8cf4cb, x, base + 5.6, -3, 0.46, 0.46, 0.46)
  }
  // Fan corals taper at each fork. The rounded nodes hide the joins.
  function branch(x, y, z, angle, len, level, pigment, tip) {
    const u = x + Math.sin(angle) * len
    const v = y + Math.cos(angle) * len
    const radius = 0.015 + 0.13 * len
    const c = level === 0 ? tip : pigment
    add('tube', c, (x + u) / 2, (y + v) / 2, z, radius, len, radius, -angle)
    add('glow', c, u, v, z, radius, radius, radius)
    if (level > 0) {
      for (const side of [-1, 1])
        branch(
          u,
          v,
          z,
          angle * 0.76 + side * (0.22 + rnd() * 0.56),
          len * (0.57 + rnd() * 0.34),
          level - 1,
          pigment,
          tip,
        )
    } else if (rnd() < 0.17) {
      add('halo', tip, u, v, z + 0.05, 0.26, 0.26, 1)
    }
  }
  for (let i = 0; i < 146; i++) {
    const x = -19 + rnd() * 53
    const front = i % 4 === 0 && x < 2
    const z = front ? 1.1 + rnd() : -2.1 - rnd() * 11.8
    const y = reefFloor(x, z) - (front ? 0.42 : 0.18)
    const size = 0.35 + rnd() ** 2 * 1.12
    add('rock', pick(stone), x, y, z, size, size * 0.72, size * 0.68, rnd())
    if (i % 3 === 0) {
      const c = pick(coral)
      const tip = x > 12 ? 0x71faff : pick([0xffdf99, 0xffaab8, 0xff96ef])
      for (let j = -1; j <= 1; j++)
        branch(x, y + size * 0.42, z + j * 0.08, j * 0.83, (0.26 + rnd() * 0.28) * size, 3, c, tip)
    } else if (i % 3 === 1) {
      const c = pick([0x0fc7ac, 0x20bdaa, 0x62de95, 0x35aabc])
      for (let j = -3; j <= 3; j++) {
        const h = (0.32 + rnd() * 0.85) * size
        const a = j * (0.14 + rnd() * 0.2)
        add(
          'leaf',
          c,
          x + Math.sin(a) * h,
          y + Math.cos(a) * h,
          z + rnd() * 0.3,
          0.07 + rnd() * 0.09,
          h,
          0.05,
          -a,
        )
      }
    } else {
      const c = pick([0x984dc6, 0x6476df, 0xf18a38])
      const tip = x > 10 ? 0x61faff : 0xffdf95
      for (let j = 0; j < 5; j++) {
        const h = size * (0.55 + rnd() * 0.66)
        const u = x + (j - 2) * 0.195
        const w = z + 0.27 * Math.sin(j * 3.8)
        add('tube', c, u, y + h / 2, w, 0.097, h, 0.097)
        add('glow', tip, u, y + h, w, 0.102, 0.046, 0.102)
        add('ball', 0x392058, u, y + h + 0.022, w, 0.078, 0.039, 0.078)
        if (x > 10) add('halo', tip, u, y + h, w + 0.1, 0.48, 0.48, 1)
      }
    }
  }
  // Kelp gardens and weathered shelves surround the open navigation lanes.
  for (let i = 0; i < 420; i++) {
    const x = -22 + 59 * rnd(),
      z = i % 2 ? 2.3 + rnd() * 10 : -7 - rnd() * 13
    const y = reefFloor(x, z)
    const size = 0.32 + 1.24 * rnd()
    add('rock', pick(stone), x, y - size * 0.31, z, size, 0.63 * size, size * 0.87, rnd() * 0.6, rnd() * 6)
    if (i % 3 === 0) {
      const h = (0.4 + rnd() ** 2 * 1.65) * size
      for (let j = 0; j < 6; j++) {
        const a = j * 2.4,
          w = h * (0.46 + 0.5 * rnd())
        add(
          'leaf',
          pick([0x197958, 0x289470, 0x85ae58, 0x478659]),
          x + 0.2 * Math.cos(a),
          y + w * 0.83,
          z + 0.2 * Math.sin(a),
          0.11,
          w,
          0.038,
          (rnd() - 0.5) * 0.54,
          a,
        )
      }
    }
  }
  for (const x of [-17.5, 32.5])
    for (let j = 0; j < 9; j++) add('rock', pick(stone), x, 1 - j * 3, -1.4, 1.6 + rnd(), 3.4, 2, rnd())
  // Gold strapped chest against the last arch.
  add('box', 0x693115, 24, -19.28, 0, 1.95, 1, 0.94)
  for (const k of [-1, 1]) add('box', 0xffba40, 24 + k * 0.71, -19.26, 0, 0.17, 1, 1)
  add('box', 0xffcc58, 24, -18.99, 0.54, 0.31, 0.36, 0.1)
  for (const y of [-19.73, -18.84]) add('box', 0xe39837, 24, y, 0.48, 1.96, 0.075, 0.08)
  for (const side of [-1, 1])
    for (let j = 0; j < 3; j++)
      add('ball', 0xffeb99, 24 + side * 0.71, -19.6 + j * 0.32, 0.5, 0.042, 0.042, 0.035)
  add('ball', 0x412939, 24, -18.96, 0.6, 0.054, 0.055, 0.02)
  add('box', 0x412939, 24, -19.02, 0.6, 0.045, 0.11, 0.018)
  batch.commit()
}

function drift(add, t) {
  for (const [x, y, size, color] of [
    [4, -3.7, 0.87, 0x8addff],
    [5.4, -4.35, 0.54, 0x80ceff],
    [10, -7.3, 1.18, 0xe4a1ff],
    [12, -8, 0.72, 0x9fcaff],
    [18, -5, 0.94, 0x8cfeff],
    [24, -10, 1.4, 0xd687ff],
    [27, -12, 0.7, 0xafbaff],
    [28, -15, 0.96, 0xc478ff],
    [-8, -4, 0.72, 0xaaafff],
  ]) {
    const z = -3 + 4 * Math.sin(x * 1.8 + t * 0.19)
    const u = x + 0.58 * Math.sin(t * 0.36 + x)
    const v = y + 0.34 * Math.sin(t * 0.74 + y) - 0.08 * Math.cos(t * 2.4 + u)
    const pulse = 1 + 0.12 * Math.sin(2.4 * t + x)
    add(
      'jelly',
      color,
      u,
      v + size * 0.46,
      z,
      size * 0.58 * pulse,
      (size * 0.48) / pulse,
      size * 0.58 * pulse,
    )
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4
      add(
        'tendril',
        color,
        u + Math.cos(a) * 0.29 * size,
        v - 0.19 * size,
        z + Math.sin(a) * 0.29 * size,
        0.016,
        size * (0.62 + 0.14 * Math.sin(j)),
        0.016,
        0.1 * Math.cos(a),
        a,
      )
    }
    add('halo', color, u, v + size * 0.63, z, size * 1.7, size * 1.52, 1)
  }
}

function drawFish(add, f, t, distance) {
  const { x, y, z, kind, specimen } = f
  const scale = f.scale * specimen.size
  if (specimen.grade >= 2) {
    const radius = scale * (0.66 + 0.09 * specimen.grade)
    add('halo', grades[specimen.grade][2], x, y, z, radius, radius, 1)
    if (specimen.grade >= 4)
      for (let k = 0; k < 5; k++) {
        const a = t * 2 + k * 1.257
        add(
          'glow',
          grades[specimen.grade][2],
          x + 0.52 * scale * Math.cos(a),
          y + 0.37 * scale * Math.sin(a),
          z + 0.28 * Math.cos(a * 2),
          0.024,
          0.024,
          0.024,
        )
      }
  }
  const yaw = f.heading + 0.085 * Math.sin(t * 4.1 + f.phase)
  const girth =
    f.profile?.form === 'puff' ? scale * (1.35 - 0.62 * T.MathUtils.smoothstep(distance, 1.5, 4)) : scale
  add(
    'fish' + kind,
    [0xffffff, 0xd5ffed, 0xbdeeff, 0xf2bbff, 0xffcb58, 0xff94ef][specimen.grade],
    x,
    y,
    z,
    scale,
    girth,
    girth,
    clamp(f.vy * 0.36, -0.34, 0.34),
    yaw,
  )
  if (kind === 5) {
    const u = x + Math.cos(yaw) * 0.46 * scale,
      tipZ = z - Math.sin(yaw) * 0.46 * scale
    add('glow', 0xb8ffed, u, y + 0.32 * scale, tipZ, 0.055, 0.055, 0.055)
    add('halo', 0x4dfbde, u, y + 0.32 * scale, tipZ, 0.47, 0.47, 1)
    add(
      'tube',
      0x297e8e,
      x + 0.33 * scale * Math.cos(yaw),
      y + 0.19 * scale,
      z - Math.sin(yaw) * 0.33 * scale,
      0.015,
      0.34 * scale,
      0.015,
      -0.76,
      yaw,
    )
  }
}

export function startDive({ root, exit, state, save, passage = false, equipment = {}, earn = () => {} }) {
  state.species ??= []
  state.total ??= 0
  state.food ??= 0
  state.relic ??= false
  const renderer = new T.WebGLRenderer({ antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(59, 1, 0.065, 110)
  scene.fog = new T.FogExp2(0x08769a, 0.062)
  const lamp = new T.DirectionalLight(0xfff5dc, 2.5)
  lamp.position.set(-7, 17, 7)
  scene.add(lamp, new T.HemisphereLight(0xd3ffff, 0x8591d2, 1.9))
  const torch = new T.SpotLight(0xb8eeff, 16, 13, 0.51, 0.75, 1.4)
  scene.add(torch, torch.target)
  const clock = { value: 0 }
  const exhaled = Array.from({ length: 46 }, () => ({ pos: new T.Vector3(), age: 10 }))
  let breath = 0,
    nextBubble = 0
  function bubbles(dt) {
    breath += dt
    if (breath > 0.085) {
      const bubble = exhaled[nextBubble++ % exhaled.length]
      bubble.pos.copy(hero.bubbles)
      bubble.age = 0
      breath = 0
    }
    for (let i = 0; i < exhaled.length; i++) {
      const bubble = exhaled[i],
        b = bubble.pos
      if (bubble.age > 3 || b.y > -0.025) continue
      bubble.age += dt
      const cur = fluid.current(b.x, b.z)
      b.x += dt * (cur.x + 0.19 * Math.sin(i + time * 5))
      b.z += dt * (cur.z + 0.19 * Math.cos(time * 3 + i))
      b.y += dt * (1.14 + 0.32 * Math.sin(i * 2.3))
      const r = (0.017 + 0.013 * (i % 3)) * (1 + 0.24 * bubble.age) * Math.min(1, 3 - bubble.age)
      if (r > 0) add('bubble', 0xcaffff, b.x, b.y, b.z, r, r * 0.93, 1)
    }
  }
  const fluid = createDiveFluid(scene)
  const hero = createDiveHero(scene)
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const ocean = createOceanLife(scene, clock, reduced)
  const shapes = palette(scene, clock, camera)
  reef(shapes.batch(false))
  const { add, commit } = shapes.batch(true)
  const ui = document.createElement('div')
  ui.className = 'diveWorld'
  ui.innerHTML = `<div class="diveVignette"></div>
  <div class="diveStick" aria-label="游泳摇杆"><i></i></div>
  <div class="diveVertical"><button data-swim="Space">↑ 上浮</button><button data-swim="ShiftLeft">↓ 下潜</button></div>
  <div class="diveLock"><b></b></div>
  <div class="diveStats diveGlass">
    <div class="diveRow"><strong>珊瑚浅湾</strong><b>4 m</b></div>
    <div class="diveMeter">氧气<i><span></span></i><b></b></div>
    <div class="diveMeter">体力<i><span></span></i><b></b></div>
  </div>
  <div class="diveGoal diveGlass"><div></div><small></small></div>
  <button class="diveExit">返回群岛 ×</button>
  <button class="diveSurface" hidden><kbd>X</kbd>浮出水面 ↑</button>
  <div class="diveNotice" role="status"></div>
  <div class="diveActions">
    <div class="diveGlass diveMove"><kbd>WASD</kbd>游泳　<kbd>空格</kbd>上浮　<kbd>Shift</kbd>下潜</div>
    <button data-action="KeyJ"><kbd>J</kbd>手刀</button>
    <button data-action="KeyK"><kbd>K</kbd>鱼叉</button>
    <button data-action="KeyE"><kbd>E</kbd>吃鱼 × <span></span></button>
    <button class="trialSkill"><kbd>F</kbd><span>冲刺</span></button>
  </div>`
  ui.prepend(renderer.domElement)
  root.append(ui)
  const get = (sel) => ui.querySelector(sel)
  get('.diveExit').onclick = () => exit()
  const rise = get('.diveSurface')
  rise.onclick = surfaceReturn
  const lock = get('.diveLock'),
    notice = get('.diveNotice')
  const keys = new Set()
  const p = { x: -2, y: -4.4, z: 0, dir: 1 }
  const rig = createDiveMotion(camera, p, reefFloor, blocked)

  const forward = new T.Vector3(1, 0, 0)
  const facing = new T.Vector3()
  const bolt = new T.Vector3()
  const wake = new T.Vector3()
  const deep = new T.Color(0x03172c)
  let pace = 0
  const maxO2 = () => airCapacity(state.relic, equipment.sea)
  let phase = passage && !reduced ? 'enter' : 'swim',
    progress = 0,
    returnOrigin,
    pitch = 0
  ui.toggleAttribute('data-passage', phase !== 'swim')
  let time = 0,
    energy = 100,
    oxygen = maxO2(),
    lastAttack = -Infinity,
    strike = 0,
    shot = null,
    aim = null,
    held = null,
    target = null,
    frame,
    last = performance.now(),
    until = 0

  const project = new T.Vector3()
  const visible = new T.Frustum()
  const cameraMatrix = new T.Matrix4()
  const bounds = new T.Sphere()
  const fish = Array.from({ length: 54 }, (_, i) => {
    const kind = i % originalCount,
      [, , , start, depth] = shoals[kind]
    const base =
      i === 0
        ? -0.6
        : i === 1
          ? -4.9
          : i === 2
            ? 1.6
            : start - (!start ? 13 : 0) + ((i * 13.73) % 1) * (28 - start + (!start ? 13 : 0))
    return {
      kind,
      base,
      depth: i === 0 ? 4.25 : depth + 0.59 * Math.cos(i * 3.55),
      phase: i * 3.7,
      scale: 0.8 + (i % 5) * 0.09,
      respawn: 0,
      z: 0,
      lane: i === 0 ? 0.48 : i === 2 ? 1.2 : -11.5 + ((i * 7.137) % 15),
      x: base,
      y: -depth,
      dir: 1,
    }
  })
  const ranked = populateReef(originalCount)
  fish.push(...ranked.filter((f) => f.depth))
  const residents = [...fish, ...ranked.filter((f) => !f.depth)]
  for (const resident of residents) resident.specimen = rollSpecimen(resident)
  const names = shoals.map((row) => row[0])
  const log = (state.aquarium = collection(state.aquarium, state.species, names))
  let giantTarget = -1
  let tracked = null,
    autoTrack = false
  const trials = mountTrials({
    tracking: {
      current: () => tracked,
      select(rank) {
        giantTarget = -1
        autoTrack = rank === 'auto'
        tracked = autoTrack ? nearestUnseen(ranked, state.species, p) : (ranked[rank - 1] ?? null)
        tell(tracked ? '追踪 · ' + tracked.profile.name + ' · ' + tracked.profile.zone : '已取消追踪', 1.5)
      },
    },
    ui,
    state,
    p,
    floor: reefFloor,
    bearingTo: ([x, y]) => waypoint(p, x, y, 0, rig.yaw),
    save: persist,
    earn,
    tell,
    resume,
    ready: () => phase === 'swim',
  })
  const tank = createAquarium({
    ui,
    renderer,
    batch: shapes.batch,
    drawFish,
    names,
    log,
    save,
    resize,
    resume,
    reduced,
    locate(index) {
      giantTarget = index
      tracked = null
      autoTrack = false
      until = time
    },
    ready: () => phase === 'swim' && !trials.paused && !trials.active,
  })
  function surfaceReturn() {
    if (phase !== 'swim' || trials.active || p.y < surface) return
    phase = 'leave'
    progress = 0
    returnOrigin = { ...p, pitch, yaw: rig.yaw }
    ui.setAttribute('data-passage', '')
    resume()
  }
  function resume() {
    keys.clear()
    held = aim = null
    stick.onlostpointercapture()
    last = performance.now()
  }
  function resize() {
    if (tank.active) return tank.fit()
    const w = ui.clientWidth,
      h = ui.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.fov = w < h ? 71 : 59
    camera.updateProjectionMatrix()
  }
  resize()
  const observer = new ResizeObserver(resize)
  observer.observe(ui)
  function tell(text, duration = 2.4) {
    notice.textContent = text
    until = time + duration
  }
  function updateInventory() {
    get('[data-action="KeyE"] span').textContent = state.food
    get('.diveGoal div').textContent =
      '鱼谱 ' +
      state.species.length +
      '/' +
      shoals.length +
      '　·　珍稀 ' +
      journalCount(state.species) +
      '/50'
    get('.diveGoal small').textContent = state.relic
      ? '潮汐明珠 · 氧气容量 +45%'
      : state.species.length < 3
        ? '集齐 3 种鱼，解开海沟宝箱'
        : '前往沉城，寻找海沟宝箱'
    get('.diveGoal').title = '累计捕获 ' + state.total + ' · ' + state.species.join('、')
    const airLabel = ui.querySelector('.diveMeter')
    airLabel.title = '氧气容量 ' + maxO2() + '%'
  }
  function persist() {
    updateInventory()
    save()
  }
  function capture(f) {
    if (f.respawn > time) return
    const { fresh, count, bonus } = catchFish(state, f.kind)
    const record = keepSpecimen(log, names[f.kind], f.specimen)
    const { grade, cm } = f.specimen
    const reward = 1 + bonus + [0, 0, 1, 2, 4, 8][grade]
    const gain = earn('sea', reward) ?? reward
    if (tracked === f) tracked = autoTrack ? nearestUnseen(ranked, state.species, p) : null
    f.respawn = time + 13
    if (target === f) target = null
    f.phase += 2
    if (f === fish[0]) f.base = 4.2
    persist()
    const label = bonus && count % 10 === 0 ? '珍稀图鉴 ' + count + '/50 · ' : fresh ? '新图鉴 · ' : '捕获 · '
    tell(
      (record && !fresh ? '刷新纪录 · ' : label) +
        names[f.kind] +
        ' · ' +
        grades[grade][0] +
        ' ' +
        cm +
        ' cm　海珠 +' +
        gain +
        (state.total === 1 ? ' · 已入住水族馆' : ''),
      3,
    )
    f.specimen = rollSpecimen(f)
  }
  function act(code) {
    if (phase !== 'swim' || trials.paused) return
    if (code === 'KeyE') {
      if (!state.food) return tell('先用手刀或鱼叉捕获一条鱼')
      if (energy >= 100) return tell('体力已满，可以留着下潜后再吃')
      energy = consumeFish(state, energy)
      persist()
      tell('享用鱼获，体力恢复至 ' + Math.round(energy) + '%')
      return
    }
    if (trials.active) return
    if (performance.now() - lastAttack < 420 || shot) return
    const close = code === 'KeyJ'
    if (energy < (close ? 4 : 9)) return tell('体力不足，吃鱼或上浮休息')
    const f = target
    if (!f || f.distance > (close ? 2.12 : 6.9))
      return tell(close ? '再靠近一点，金色锁定圈内可用手刀' : '游近鱼群，鱼叉会自动瞄准')
    p.dir = f.x >= p.x ? 1 : -1
    lastAttack = performance.now()
    energy -= close ? 4 : 9
    if (close) {
      strike = 0.38
      capture(f)
    } else shot = { f, tip: hero.muzzle.clone() }
  }
  const actions = ['KeyJ', 'KeyK', 'KeyE']
  const controls = [
    'KeyR',
    'Space',
    'ShiftLeft',
    'ShiftRight',
    'KeyH',
    'KeyQ',
    'KeyF',
    'KeyX',
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowLeft',
    'ArrowDown',
    'ArrowRight',
    ...actions,
  ]
  function down(e) {
    if (!controls.includes(e.code) || e.altKey || e.ctrlKey || e.metaKey) return
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'KeyH') return tank.toggle()
    if (tank.active) return
    if (e.code === 'KeyQ') return trials.toggle()
    if (trials.paused) return
    if (e.code === 'KeyR') return rig.reset()
    if (e.code === 'KeyF') return trials.activate()
    if (e.code === 'KeyX') return surfaceReturn()
    if (actions.includes(e.code)) act(e.code)
    else keys.add(e.code)
  }
  function up(e) {
    keys.delete(e.code)
  }
  const cv = renderer.domElement
  for (const b of ui.querySelectorAll('[data-action]')) b.onclick = () => act(b.dataset.action)
  cv.onpointerdown = (e) => {
    if (tank.active) return
    held = e.pointerId
    cv.setPointerCapture(held)
    aim = { x: e.clientX, y: e.clientY }
  }
  cv.onpointermove = (e) => {
    if (e.pointerId !== held || !aim || trials.paused) return
    rig.turn(e.clientX - aim.x, e.clientY - aim.y)
    aim.x = e.clientX
    aim.y = e.clientY
  }
  cv.onlostpointercapture = () => {
    held = aim = null
  }
  cv.onwheel = (e) => {
    if (tank.active) return
    e.preventDefault()
    rig.zoom(e.deltaY)
  }
  cv.oncontextmenu = (e) => e.preventDefault()
  const stick = get('.diveStick')
  const axis = { x: 0, y: 0 }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    stick.onpointermove(e)
  }
  stick.onpointermove = (e) => {
    if (!stick.hasPointerCapture(e.pointerId)) return
    const rect = stick.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2,
      y = e.clientY - rect.top - rect.height / 2
    const len = Math.max(29, Math.hypot(x, y))
    axis.x = x / len
    axis.y = -y / len
    stick.firstChild.style.transform = 'translate(' + axis.x * 27 + 'px,' + -axis.y * 27 + 'px)'
  }
  stick.onlostpointercapture = () => {
    axis.x = axis.y = 0
    stick.firstChild.style.transform = ''
  }
  for (const button of ui.querySelectorAll('[data-swim]')) {
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId)
      keys.add(button.dataset.swim)
    }
    button.onlostpointercapture = () => keys.delete(button.dataset.swim)
  }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', resume)
  document.addEventListener('visibilitychange', resume)
  updateInventory()
  const tip = matchMedia('(pointer: coarse)').matches
    ? '左侧游泳 · 右侧转向 · 潜水挑战可追踪珍稀生物'
    : '拖动转向 · 滚轮调距离 · Q 追踪珍稀生物'
  tell(tip, 5)

  function swim(dt) {
    const key = (a, b) => Number(keys.has(a) || keys.has(b))
    const dx = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft') + axis.x
    const dy = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown') + axis.y
    const vertical = Number(keys.has('Space')) - key('ShiftLeft', 'ShiftRight')
    const speed = trials.boosting ? 9.2 : energy > 0 ? 4.4 : 2.65
    const current = fluid.current(p.x, p.z)
    const gain = 0.65 * Math.exp(p.y * 0.065)
    pace = clamp(
      rig.step(dt, dy, dx, vertical, speed, { x: current.x * gain, z: current.z * gain }) / 4.4,
      0,
      1,
    )
    pitch = rig.pitch
    forward.copy(rig.forward)
    forward.x -= 0.56 * Math.sin(rig.yaw) * dx
    forward.z += 0.56 * Math.cos(rig.yaw) * dx
    if (vertical) forward.y += vertical * 0.85
    forward.normalize()
    p.dir = forward.x >= 0 ? 1 : -1
    if (p.y >= surface) {
      oxygen = Math.min(maxO2(), oxygen + dt * 48)
      energy = Math.min(100, energy + dt * 19)
    } else {
      oxygen -= dt * (0.96 - p.y * 0.043)
      energy = Math.max(0, energy - dt * (dx || dy || vertical ? 0.65 : 0.14))
    }
    if (oxygen <= 0) {
      p.y = -0.48
      rig.reset()
      oxygen = maxO2()
      energy = 100
      shot = null
      trials.fail()
      resume()
      tell('氧气耗尽，已自动上浮 · 鱼获保留', 4)
    }
    if (openRelic(state, p.x, p.y, p.z)) {
      oxygen = maxO2()
      earn('sea', 3)
      persist()
      tell('潮汐明珠 · 永久提升 45% 氧气容量　海珠 +3', 5)
    }
  }

  function hud() {
    rise.hidden = trials.active || phase !== 'swim' || p.y < surface
    const depth = -p.y
    get('.diveStats strong').textContent = depth > 13 ? '沉城遗迹' : p.x > 7 ? '蓝光海沟' : '珊瑚浅湾'
    get('.diveStats b').textContent = depth.toFixed(1) + ' m'
    const meters = ui.querySelectorAll('.diveMeter')
    ;[oxygen / maxO2(), energy / 100].forEach((n, i) => {
      meters[i].querySelector('span').style.transform = 'scaleX(' + n + ')'
      meters[i].querySelector('b').textContent = Math.ceil(i === 0 ? oxygen : energy) + '%'
    })
    get('.diveStats').toggleAttribute('data-low', oxygen < 25)
    if (p.y >= surface && phase === 'swim' && time > until) notice.textContent = '水面补氧中 · 向下游继续探险'
    else if (time > until) {
      notice.textContent =
        oxygen < 25
          ? '氧气不足！向上游到水面补氧 ↑'
          : energy < 15
            ? '吃鱼补充体力，或游到水面休息'
            : !state.relic && state.species.length >= 3
              ? '沉城宝箱　' + waypoint(p, 24, -18.8, 0, rig.yaw).text
              : !state.relic && Math.hypot(p.x - 24, p.y + 18.8, p.z) < 4
                ? '宝箱还需 ' + (3 - state.species.length) + ' 种新鱼谱'
                : state.species.length < shoals.length
                  ? '海沟　' + waypoint(p, 18, -14, 0, rig.yaw).text
                  : '全图鉴已集齐 · 自由探游'
    }
    if (trials.active && time > until && oxygen >= 25 && energy >= 15) notice.textContent = ''
    if (!trials.active && tracked && time > until && oxygen >= 25 && energy >= 15) {
      notice.textContent =
        (autoTrack ? '连续追踪 · ' : '') +
        tracked.profile.name +
        ' · ' +
        (tracked.respawn > time
          ? Math.ceil(tracked.respawn - time) + ' 秒后回归'
          : waypoint(p, tracked.x, tracked.y, tracked.z, rig.yaw).text)
    }
    if (!trials.active && giantTarget >= 0 && time > until && oxygen >= 25 && energy >= 15) {
      const { x, y, z } = ocean.giants[giantTarget].position
      notice.textContent = '寻找' + leviathans[giantTarget] + ' · ' + waypoint(p, x, y, z, rig.yaw).text
    }
    lock.hidden = !target || trials.active
    lock.toggleAttribute('data-tracked', !!target && tracked === target)
    if (!lock.hidden) {
      project.set(target.x, target.y, target.z).project(camera)
      lock.style.left = (project.x + 1) * 50 + '%'
      lock.style.top = (1 - project.y) * 50 + '%'
      lock.toggleAttribute('data-melee', target.distance <= 2.12)
      lock.firstChild.textContent =
        (target.profile ? '#' + target.profile.rank + ' ' : '') +
        shoals[target.kind][0] +
        ' · ' +
        grades[target.specimen.grade][0] +
        ' · ' +
        (target.distance <= 2.12 ? '手刀' : '鱼叉')
    }
  }

  function animate(now) {
    const dt = clamp((now - last) / 1000, 0, 0.09)
    last = now
    if (tank.active) {
      if (!reduced) clock.value += dt
      tank.draw(dt)
      frame = requestAnimationFrame(animate)
      return
    }
    if (trials.paused) {
      frame = requestAnimationFrame(animate)
      return
    }
    time += dt
    if (phase === 'swim') {
      swim(dt)
      trials.step(dt)
    } else {
      const enter = phase === 'enter'
      const previous = progress
      progress = Math.min(1, progress + dt / (enter ? 1.55 : reduced ? 0.05 : 0.83))
      // The island's return veil fades in as the diver breaks the waves.
      if (!enter && previous < 0.54 && progress >= 0.54) {
        exit('surface')
        if (disposed) return
      }
      const motion = waterPassage(enter, returnOrigin, progress)
      p.x = motion.x
      p.y = motion.y
      pitch = motion.pitch + (enter ? 0 : returnOrigin.pitch * (1 - progress))
      const yaw = enter ? 0 : returnOrigin.yaw
      forward.set(Math.cos(pitch) * Math.cos(yaw), Math.sin(pitch), Math.cos(pitch) * Math.sin(yaw))
      if (progress >= 1) {
        if (!enter) return
        phase = 'swim'
        ui.removeAttribute('data-passage')
        tell(tip, 5)
      }
    }
    rig.follow(dt)
    camera.updateMatrixWorld()
    clock.value = reduced ? 0 : time
    scene.fog.color.setHex(0x087f91).lerp(deep, T.MathUtils.smoothstep(-p.y, 2, 19))
    scene.background = scene.fog.color
    lamp.intensity = 2.42 * Math.exp(p.y * 0.057)
    fluid.update(dt, clock.value, p, camera)
    drift(add, clock.value)
    ocean.update(dt, p, time)
    if (phase === 'swim' && !trials.active)
      ocean.giants.forEach((m, i) => {
        const name = leviathans[i]
        if (giantTarget !== i && log.seen.includes(name)) return
        if (m.position.distanceTo(p) > 8.5 || !clearShot(p, m.position)) return
        project.copy(m.position).project(camera)
        if (project.z < 0 || project.z > 1 || Math.abs(project.x) > 0.84 || Math.abs(project.y) > 0.82) return
        const following = giantTarget === i
        if (following) giantTarget = -1
        if (log.seen.includes(name)) {
          if (following) tell('再次相遇 · ' + name, 3)
          return
        }
        log.seen.push(name)
        const gain = earn('sea', 5) ?? 5
        save()
        tell('首次目击 · ' + name + '　海珠 +' + gain + '　已记入水族馆', 4)
      })
    strike = Math.max(0, strike - dt)
    hero.update(time, dt, p, forward, pace, Math.sin((strike / 0.38) * Math.PI))
    hero.group.visible = camera.position.distanceTo(p) > 1.09
    torch.position.copy(p).addScaledVector(forward, 0.88)
    torch.target.position.copy(torch.position).add(forward)
    torch.intensity = 6 + 31 * T.MathUtils.smoothstep(-p.y, 4, 16)
    target = null
    swimSchool(fish, time, dt, reefFloor, p, fluid.current)
    visible.setFromProjectionMatrix(
      cameraMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    for (const f of residents) {
      if (f.respawn > time) continue
      const d = Math.hypot(f.x - p.x, f.y - p.y, f.z - p.z)
      if (d > 29 || blocked(f.x, f.y, f.z, 0.12)) continue
      bounds.center.set(f.x, f.y, f.z)
      bounds.radius = Math.max(1.5, f.scale * f.specimen.size)
      if (!visible.intersectsSphere(bounds)) continue
      // Keep the third-person camera clear when a large fish crosses behind the diver.
      if (
        bounds.center.distanceTo(camera.position) < Math.min(2.6, bounds.radius * 1.25) &&
        facing.subVectors(bounds.center, p).dot(rig.forward) < -0.1
      )
        continue
      if (f.depth) drawFish(add, f, time, d)
      else {
        drawBottom(add, f, clock.value)
        if (f.specimen.grade >= 2) add('halo', grades[f.specimen.grade][2], f.x, f.y, f.z, 1.15, 1.15, 1)
      }
      if (
        f.profile &&
        !trials.active &&
        (tracked === f || (d < 9 && !state.species.includes(f.profile.name)))
      ) {
        const r = tracked === f ? 0.67 : 0.31
        add('halo', tracked === f ? 0x73ffe6 : 0xffbc47, f.x, f.y + 0.55 * f.scale, f.z, r, r, 1)
        add('glow', 0xffeda3, f.x, f.y + 0.55 * f.scale, f.z, 0.037, 0.065, 0.037)
      }
      if (d > 6.9) continue
      project.set(f.x, f.y, f.z).project(camera)
      const off = Math.hypot(project.x, project.y)
      if (project.z > 1 || project.z < 0 || off > 0.86 || !clearShot(p, f)) continue
      if (facing.set(f.x - p.x, f.y - p.y, f.z - p.z).dot(rig.forward) < -0.1) continue
      f.distance = d
      f.score = d + off * 3 - (tracked === f ? 10 : 0)
      if (!target || f.score < target.score) target = f
    }
    if (shot) {
      const { tip, f } = shot
      const d = bolt.set(f.x, f.y, f.z).sub(tip).length()
      if (!clearShot(tip, f) || tip.distanceTo(p) > 10) {
        shot = null
        tell('鱼叉落空')
      } else if (d < 0.24 + dt * 13) {
        capture(f)
        shot = null
      } else {
        tip.addScaledVector(bolt.normalize(), dt * 13)
        const yaw = Math.atan2(-bolt.z, bolt.x),
          angle = Math.asin(bolt.y)
        add('box', 0xb6cecf, tip.x, tip.y, tip.z, 0.94, 0.032, 0.032, angle, yaw)
        add(
          'peak',
          0xffc961,
          tip.x + bolt.x * 0.48,
          tip.y + bolt.y * 0.48,
          tip.z + bolt.z * 0.48,
          0.085,
          0.28,
          0.085,
          angle - Math.PI / 2,
          yaw,
        )
        bolt.copy(tip).sub(hero.muzzle)
        const length = bolt.length()
        wake.copy(tip).lerp(hero.muzzle, 0.5)
        add(
          'box',
          0x94b9bf,
          wake.x,
          wake.y,
          wake.z,
          length,
          0.009,
          0.009,
          Math.atan2(bolt.y, Math.hypot(bolt.x, bolt.z)),
          Math.atan2(-bolt.z, bolt.x),
        )
      }
    }
    bubbles(dt)
    add('halo', 0xffbc3e, 24, -18.22, -0.6, 3.5, 3.5, 1)
    for (const side of [-1, 1])
      add(
        'box',
        0xffc25b,
        24 + side * 0.71,
        state.relic ? -18.32 : -18.62,
        state.relic ? -0.47 : 0,
        0.18,
        0.42,
        1.07,
      )
    for (let i = 0; i < 18; i++) {
      const age = (i * 0.381 + clock.value * 0.27) % 1
      const size = 0.14 * Math.sin(Math.PI * age)
      add('halo', 0xffcc51, 24 + Math.sin(i * 2.3 + age) * 1.12, -18.8 + age * 2, 0.64, size, size, 1)
    }
    add('box', 0xab5f30, 24, state.relic ? -18.32 : -18.62, state.relic ? -0.47 : 0, 2, 0.39, 1.04, 0)
    if (state.relic) {
      for (let i = 0; i < 12; i++)
        add(
          'glow',
          0xffce45,
          23.23 + (i % 6) * 0.29,
          -18.76 + i * 0.014,
          0.29 - i * 0.035,
          0.14,
          0.073,
          0.154,
        )
    } else {
      const y = -17.77 + 0.14 * Math.sin(time * 2)
      add('glow', 0xffdf94, 24, y, 0, 0.18, 0.18, 0.18)
      add('ring', 0xffdf94, 24, y, 0.1, 0.39, 0.39, 0.39)
    }
    ui.toggleAttribute('data-trial', trials.active)
    trials.draw(add, reduced ? 0 : time)
    commit()
    hud()
    renderer.render(scene, camera)
    frame = requestAnimationFrame(animate)
  }
  let disposed = false
  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    observer.disconnect()
    window.removeEventListener('keydown', down)
    window.removeEventListener('keyup', up)
    window.removeEventListener('blur', resume)
    document.removeEventListener('visibilitychange', resume)
    tank.dispose()
    ocean.dispose()
    trials.dispose()
    shapes.dispose()
    hero.dispose()
    fluid.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
    ui.remove()
  }
  try {
    animate(last)
  } catch (e) {
    dispose()
    throw e
  }
  return dispose
}
