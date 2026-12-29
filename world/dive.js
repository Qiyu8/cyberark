import { mountTrials } from './dive-trials.js'
import * as T from '../vendor/three.module.min.js'

// Dive coordinates use metres. The hero swims on the reef's vertical cross section.
const shoals = [
  ['小丑鱼', 0xff6825, 0xfff4db, 0, 1.8],
  ['蓝唐王鱼', 0x246eff, 0xffde51, 0, 4.4],
  ['蝴蝶鱼', 0xffcb16, 0x263753, 0, 6.8],
  ['红鲷', 0xf64664, 0xffb789, 8, 10.1],
  ['狮子鱼', 0xaf2549, 0xffdfaa, 11, 13.1],
  ['灯笼鱼', 0x3955a5, 0x4dfbde, 16, 16.6],
]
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

export function reefFloor(x) {
  return -8.9 - 11.5 * T.MathUtils.smoothstep(x, 2, 20) + 0.42 * Math.sin(x * 0.8) + 0.22 * Math.sin(x * 1.76)
}
export function catchFish(state, kind) {
  const name = shoals[kind][0]
  if (!state.species.includes(name)) state.species.push(name)
  state.total++
  state.food++
}
export function consumeFish(state, energy) {
  if (!state.food || energy >= 100) return energy
  state.food--
  return Math.min(100, energy + 40)
}
export function openRelic(state, x, y) {
  if (state.relic || state.species.length < 3 || Math.hypot(x - 24, y + 18.8) > 2.2) return false
  state.relic = true
  return true
}

// Shared, instanced shapes keep the cost of growing a reef independent of coral density.
function palette(scene, clock) {
  const shapes = {
    jelly: new T.PlaneGeometry(2, 2),
    minnow: new T.BufferGeometry().setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [
          -0.6, 0, 0, 0, -0.25, 0, 1, 0, 0, 1, 0, 0, 0, 0.28, 0, -0.6, 0, 0, -1, 0.3, 0, -1, -0.3, 0, -0.45,
          0, 0,
        ],
        3,
      ),
    ),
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
  // Each bell and its trailing filaments share one instanced billboard.
  const jelly = new T.ShaderMaterial({
    uniforms: { flow: clock },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v; varying vec3 tint; varying float pulse;
      uniform float flow;
      void main(){
        v=position.xy;
        tint=instanceColor;
        pulse=flow*2.4+instanceMatrix[3].x;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 v; varying vec3 tint; varying float pulse;
      void main(){
        float w=.64+.055*sin(pulse);
        float y=v.y-.32;
        float x=v.x/w;
        float r=length(vec2(x,max(0.,y)*2.5));
        float rim=y+.021*cos(14.*x+pulse);
        float bell=(1.-smoothstep(.95,1.,r))*smoothstep(-.025,.0,rim);
        float shine=.23+.48*pow(r,5.)+.17*pow(.5+.5*cos(17.*x/(1.25-y)),5.);
        float a=bell*shine+.58*exp(-abs(rim)*44.)*(1.-smoothstep(.92,1.,abs(x)));
        for(int i=-3;i<=3;i++){
          float k=float(i);
          float curl=.19*k*(1.+y*.5)+.105*sin(y*8.+pulse+k)*y;
          a+=.63*exp(-abs(x-curl)*64.)*smoothstep(-1.23+.27*abs(k),0.,y)*step(y,0.);
        }
        gl_FragColor=vec4(tint+vec3(.22)*bell,a);
      }`,
  })
  const minnow = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.42,
    side: T.DoubleSide,
    depthWrite: false,
    fog: false,
  })
  const materials = { halo, jelly, minnow, leaf, wave: glow, ring: glow, glow, ball: gloss }
  const obj = new T.Object3D()
  const color = new T.Color()
  const meshes = []
  function batch(animated) {
    const pools = {}
    function add(shape, col, x, y, z, w, h, d, angle = 0, yaw = 0) {
      const pool = (pools[shape] ??= { items: [], count: 0 })
      obj.position.set(x, y, z)
      obj.scale.set(w, h, d)
      obj.rotation.set(0, yaw, angle)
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
          const m = new T.InstancedMesh(shapes[key], material, pool.items.length + (animated ? 500 : 0))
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
          scene.add(m)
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
      for (const m of meshes) m.dispose()
      for (const resource of [...Object.values(shapes), matte, gloss, glow, leaf, halo, jelly, minnow])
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
    add('rock', 0xabcabe, x, reefFloor(x) - 2.34, 0, 3, 2.75, 5)
    add('rock', pick(stone), x, reefFloor(x) - 3.6, 2, 3, 3, 2)
  }
  // Remnants of an archway frame the treasure chamber.
  for (const [x, base] of [
    [-12, -8],
    [16, -18],
    [23.5, -20],
  ]) {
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
        add('rock', 0x257673, u + rnd() * 1.4 - 0.7, base + 6.4, -3.3, 0.45, rnd() * 0.46, 0.45)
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
    const front = i % 4 === 0
    const z = front ? 1.1 + rnd() : -1.6 - rnd() * 2.1
    const y = reefFloor(x) - (front ? 0.42 : 0.18)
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
  // Low foreground outcrops frame the sand while leaving the swim lane clear.
  for (let x = -16; x < 31; x += 0.82) {
    const y = reefFloor(x) - 1.46 - 0.44 * Math.cos(2 * x)
    const z = 3.4 + rnd() * 0.65
    add('rock', 0x143358, x, y - 0.65, z, 1.2, 0.98, 0.78, rnd() * 0.6)
    for (let j = -2; j <= 2; j++) {
      const h = 0.16 + rnd() * 0.39
      add('leaf', 0x127784, x + j * 0.14, y + h * 0.65, z, 0.078, h, 0.04, -j * 0.38)
    }
    if (rnd() < 0.44) branch(x, y, z, rnd() - 0.5, 0.33, 3, 0xbd3865, x > 11 ? 0x74cfff : 0xffb674)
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

function sunbeams(scene) {
  const plane = new T.PlaneGeometry(2, 2)
  const uniforms = { t: { value: 0 }, origin: { value: new T.Vector2() }, range: { value: new T.Vector2() } }
  const mat = new T.ShaderMaterial({
    depthWrite: false,
    uniforms,
    vertexShader: 'varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `
      uniform float t;
      uniform vec2 origin,range;
      varying vec2 v;
      float hash(float x){return fract(sin(x*43.17)*15731.913);}
      float noise(float x){
        float i=floor(x);
        return mix(hash(i),hash(i+1.),smoothstep(0.,1.,fract(x)));
      }
      float shelf(float x){
        return 2.8*noise(x*.34)+1.3*noise(x*.78)+.51*noise(x*2.8)+.17*noise(x*12.);
      }
      void main(){
        vec2 p=(v-.5)*range+origin;
        float depth=-p.y+.06*sin(p.x*2.+t)+.03*sin(3.7*p.x-t*2.);
        float d=max(depth,0.);
        float r=(p.x+2.+d*.32)/(1.+d*.046);
        float shafts=noise(r*1.35+t*.13)*.52+noise(r*3.4-t*.19)*.28+noise(r*9.+t*.21)*.2;
        float light=exp(-.058*pow(abs(r-1.),1.65));
        vec3 c=mix(vec3(.035,.84,.84),vec3(.012,.32,.59),1.-exp(-d*.34));
        c=mix(c,vec3(.026,.038,.16),smoothstep(5.,21.,d));
        c+=vec3(.02,.23,.2)*light*exp(-d*.13);
        // Two distant shelves move more slowly than the playable reef.
        for(int i=0;i<2;i++){
          float k=float(i);
          float x=p.x-origin.x*(.74-.21*k)+k*34.;
          float ridge=6.8+1.9*k-shelf(x)+10.*smoothstep(2.,20.,origin.x);
          c=mix(c,mix(vec3(.015,.24,.45),vec3(.012,.045,.17),smoothstep(5.,18.,d)),
                (.36+.29*k)*smoothstep(ridge-.045,ridge+.045,d));
        }
        c+=vec3(.48,.86,.82)*pow(shafts,3.)*(.39+1.55*light)*exp(-d*.215);
        // Foreshortened reflections along the underside of the waves.
        vec2 q=vec2(p.x*2.,10.*log(1.+d*4.));
        q+=sin(q.yx*1.6+t*.7)+.45*sin(q.yx*3.1-t);
        float ripple=abs(sin(q.x+t*.41)+sin(q.y+t*.6)+.5*sin(q.y*2.-q.x));
        c+=vec3(.55,.84,.88)*(.18+.78*light)*exp(-d*1.56)*(.45+1.-smoothstep(.0,.48,ripple));
        c+=vec3(.68,.98,1.)*exp(-abs(depth)*12.);
        if(depth<0.){
          c=mix(vec3(.94,.99,.88),vec3(.28,.7,.93),smoothstep(0.,4.8,-depth));
          vec2 sun=(v-vec2(.69,.74))*range;
          c+=vec3(.6,.47,.23)*(1.-smoothstep(.44,.48,length(sun))+.57*exp(-dot(sun,sun)*.51));
          float drift=p.x*.45+t*.035;
          float cloud=sin(drift)+.38*sin(drift*2.5)+.14*sin(drift*4.);
          float line=1.25+.34*cos(p.x*.14);
          c=mix(c,vec3(1.,.995,.93),.74*smoothstep(line,line+.055,p.y)*(1.-smoothstep(line+.51*cloud,line+.51*cloud+.07,p.y)));
          c+=vec3(.18,.25,.26)*exp(depth*7.);
        }
        gl_FragColor=vec4(c,1.);
      }`,
  })
  const wall = new T.Mesh(plane, mat)
  wall.frustumCulled = false
  wall.renderOrder = -100
  scene.add(wall)
  return {
    uniforms,
    dispose() {
      plane.dispose()
      mat.dispose()
    },
  }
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
    const u = x + 0.58 * Math.sin(t * 0.36 + x)
    const v = y + 0.34 * Math.sin(t * 0.74 + y) - 0.08 * Math.cos(t * 2.4 + u)
    add('jelly', color, u, v, -3, size, size * 1.4, 1)
    add('halo', color, u, v + size * 0.63, -3, size * 1.7, size * 1.52, 1)
  }
  for (let j = 0; j < 6; j++) {
    const angle = t * 0.105 + j * 4.5
    const u = -9 + j * 7 + 6 * Math.sin(angle)
    const h = [-2.8, -3.4, -5.6, -3, -9, -6][j]
    for (let i = 0; i < 23; i++) {
      const x = u + Math.sin(i * 37.42 + j) * 2.7
      const y = h + 0.55 * Math.sin(i * 27.37 + j) + 0.32 * Math.cos(t + x)
      const r = 0.12 + 0.028 * (i % 5)
      add('minnow', 0x00335d, x, y, -7, r, r, r, 0.14 * Math.sin(x + t), Math.cos(angle) < 0 ? Math.PI : 0)
    }
  }
}

function drawFish(add, f, t) {
  const { x, y, z, dir: s, kind, scale: r } = f,
    [, body, accent] = shoals[kind]
  const part = (g, c, u, v, w, a, b, d, rot = 0) =>
    add(g, c, x + s * u * r, y + v * r, z + w * r, a * r, b * r, d * r, rot * s)
  const tall = kind === 2 ? 0.41 : kind === 5 ? 0.3 : 0.265
  part('ball', body, 0, 0, 0, 0.53, tall, 0.18)
  const flick = Math.sin(t * 9 + x)
  for (const side of [-1, 1])
    part('ball', accent, -0.56 + 0.045 * flick, side * 0.092, flick * 0.085, 0.21, 0.084, 0.042, -side * 0.59)
  part('ball', body, -0.405, 0, 0, 0.128, 0.105, 0.106)
  part('ball', 0xfff1d3, 0.08, -tall * 0.68, 0.013, 0.298, tall * 0.3, 0.12)
  if (kind === 1) {
    part('ball', 0x122060, -0.12, 0.089, 0.142, 0.285, 0.067, 0.048, 0.18)
    part('ball', 0x46c8ff, -0.15, 0.092, 0.179, 0.089, 0.043, 0.023)
  }
  if (kind === 3 || kind === 5)
    for (let i = 0; i < 5; i++)
      part('glow', accent, -0.32 + i * 0.115, 0.086 + 0.034 * Math.sin(i), 0.175, 0.023, 0.023, 0.022)
  part('peak', accent, -0.08, tall * 0.92, 0, 0.18, 0.21, 0.08, 0.38)
  part('ball', accent, -0.08, -0.1, 0.15, 0.16, 0.074, 0.042, 0.48)
  part('ball', 0xffffff, 0.32, 0.057, 0.141, 0.09, 0.09, 0.042)
  part('ball', 0x101938, 0.348, 0.062, 0.174, 0.049, 0.05, 0.026)
  part('glow', 0xffffff, 0.36, 0.083, 0.2, 0.016, 0.016, 0.012)
  if (kind === 0 || kind === 2 || kind === 4)
    for (const q of [-0.31, 0.127])
      part('ball', accent, q, 0, 0, 0.078, tall * (q < 0 ? 0.89 : 1.02), q < 0 ? 0.159 : 0.187, 0.16)
  if (kind === 4)
    for (let j = 0; j < 6; j++)
      part('peak', j % 2 ? body : accent, -0.36 + j * 0.09, 0.32, 0, 0.052, 0.42, 0.05, 0.32)
  if (kind === 5) {
    part('box', accent, 0.3, 0.34, 0, 0.03, 0.38, 0.03, -0.75)
    part('halo', accent, 0.47, 0.48, 0.15, 0.65, 0.65, 1)
    part('glow', accent, 0.47, 0.48, 0, 0.09, 0.09, 0.09)
  }
}

function drawDiver(add, p, t, strike, pitch) {
  const { x, y, dir: s } = p
  const cos = Math.cos(pitch),
    sin = Math.sin(pitch)
  const part = (g, c, u, v, w, a, b, d, rot = 0) =>
    add(g, c, x + s * (u * cos - v * sin), y + u * sin + v * cos, w + 0.4, a, b, d, (rot + pitch) * s)
  const dark = 0x102441,
    gold = 0xffad20,
    blue = 0x116382,
    skin = 0xffb677
  for (const k of [-1, 1]) {
    const kick = Math.sin(t * 6) * k * 0.29
    part('ball', dark, -0.68, kick * 0.57, k * 0.14, 0.48, 0.134, 0.115, -kick * 0.92)
    part('ball', gold, -1.22, kick, k * 0.14, 0.35, 0.094, 0.144, -kick)
    part('box', blue, -1.035, kick * 0.87, k * 0.14, 0.12, 0.18, 0.26, -kick)
  }
  part('ball', dark, -0.095, 0, 0, 0.58, 0.265, 0.284)
  part('ball', blue, 0.16, 0.002, 0, 0.29, 0.29, 0.292)
  part('box', gold, -0.25, 0.02, 0, 0.15, 0.47, 0.57)
  part('ball', 0xbddcda, -0.14, 0.293, -0.037, 0.49, 0.146, 0.199)
  for (const a of [-0.32, 0.061]) part('box', dark, a, 0.29, -0.036, 0.08, 0.3, 0.4)
  part('ball', dark, 0.486, 0.087, 0, 0.4, 0.418, 0.392)
  part('ball', skin, 0.61, 0.055, 0.056, 0.307, 0.322, 0.333)
  part('box', gold, 0.513, 0.127, 0.345, 0.55, 0.104, 0.095)
  part('ball', gold, 0.771, 0.15, 0.176, 0.223, 0.24, 0.28)
  part('ball', 0x043355, 0.8, 0.155, 0.193, 0.217, 0.203, 0.271)
  part('halo', 0x23bbf6, 0.88, 0.18, 0.44, 0.49, 0.4, 1)
  part('ball', 0x57e9ed, 0.855, 0.178, 0.23, 0.157, 0.15, 0.21)
  part('glow', 0xe7fff9, 0.91, 0.245, 0.343, 0.069, 0.033, 0.05, 0.46)
  part('ball', dark, 0.749, -0.104, 0.207, 0.141, 0.12, 0.153)
  for (let i = 0; i < 12; i++)
    part('ball', dark, 0.728 - i * 0.066, -0.117 - 0.305 * Math.sin(i * 0.32), 0.275, 0.049, 0.05, 0.052)
  part(
    'ball',
    dark,
    0.295 + strike * 0.29,
    -0.25,
    0.331,
    0.39 + strike * 0.28,
    0.118,
    0.119,
    -0.39 + strike * 0.55,
  )
  part('ball', gold, 0.65 + strike * 0.59, -0.393 + strike * 0.34, 0.334, 0.16, 0.105, 0.106, 0.1)
  if (strike > 0.35) part('glow', 0xc0fff0, 1.42, -0.36 + strike * 0.59, 0.38, 0.036, 0.44, 0.03, -0.2)
}

export function startDive({ root, exit, state, save, passage = false, equipment = {}, earn = () => {} }) {
  state.species ??= []
  state.total ??= 0
  state.food ??= 0
  state.relic ??= false
  const renderer = new T.WebGLRenderer({ antialias: true })
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(52, 1, 0.1, 80)
  scene.fog = new T.FogExp2(0x08769a, 0.027)
  const lamp = new T.DirectionalLight(0xfff5dc, 2.5)
  lamp.position.set(-7, 17, 7)
  scene.add(lamp, new T.HemisphereLight(0xd3ffff, 0x8591d2, 1.9))
  const sky = sunbeams(scene)
  const shapes = palette(scene, sky.uniforms.t)
  reef(shapes.batch(false))
  const { add, commit } = shapes.batch(true)
  const ui = document.createElement('div')
  ui.className = 'diveWorld'
  ui.innerHTML = `<div class="diveVignette"></div>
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
    <div class="diveGlass diveMove"><kbd>WASD</kbd>游泳 · 贴近水面补氧</div>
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
  const p = { x: -2, y: -4.4, dir: 1 }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const maxO2 = () => airCapacity(state.relic, equipment.sea)
  let phase = passage && !reduced ? 'enter' : 'swim',
    progress = 0,
    returnOrigin,
    pitch = 0,
    zoom = 1,
    lift = 0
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
  let viewWidth, viewHeight
  const project = new T.Vector3()
  const fish = Array.from({ length: 48 }, (_, i) => {
    const kind = i % 6,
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
      scale: 0.68 + (i % 5) * 0.087,
      respawn: 0,
      z: -0.22 - 0.09 * (i % 4),
      x: base,
      y: -depth,
      dir: 1,
    }
  })
  const trials = mountTrials({
    ui,
    state,
    p,
    floor: reefFloor,
    save: persist,
    earn,
    tell,
    resume,
    ready: () => phase === 'swim',
  })
  function surfaceReturn() {
    if (phase !== 'swim' || trials.active || p.y < surface) return
    phase = 'leave'
    progress = 0
    returnOrigin = { ...p, pitch }
    ui.setAttribute('data-passage', '')
    resume()
  }
  function resume() {
    keys.clear()
    held = aim = null
    last = performance.now()
  }
  function resize() {
    const w = ui.clientWidth,
      h = ui.clientHeight
    if (!w || !h) return
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65))
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    updateZoom()
    camera.updateProjectionMatrix()
  }
  function updateZoom() {
    viewHeight = Math.max(9.65, 6.25 / camera.aspect) * zoom
    viewWidth = viewHeight * camera.aspect
    camera.position.z = viewHeight / (2 * Math.tan((camera.fov * Math.PI) / 360))
    sky.uniforms.range.value.set(viewWidth, viewHeight)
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
    get('.diveGoal div').textContent = '鱼谱 ' + state.species.length + '/6　·　累计捕获 ' + state.total
    get('.diveGoal small').textContent = state.relic
      ? '潮汐明珠 · 氧气容量 +45%'
      : state.species.length < 3
        ? '集齐 3 种鱼，解开海沟宝箱'
        : '向右下潜，寻找海沟宝箱'
    get('.diveGoal').title = state.species.join('、')
    const airLabel = ui.querySelector('.diveMeter')
    airLabel.title = '氧气容量 ' + maxO2() + '%'
  }
  function persist() {
    updateInventory()
    save()
  }
  function capture(f) {
    if (f.respawn > time) return
    const fresh = !state.species.includes(shoals[f.kind][0])
    catchFish(state, f.kind)
    earn('sea', 1)
    f.respawn = time + 13
    if (target === f) target = null
    f.phase += 2
    if (f === fish[0]) f.base = 4.2
    persist()
    tell((fresh ? '新鱼谱 · ' : '捕获 · ') + shoals[f.kind][0] + '　鱼获 +1　海珠 +1')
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
    } else shot = { f, x: p.x + 0.54 * p.dir, y: p.y - 0.31 }
  }
  const actions = ['KeyJ', 'KeyK', 'KeyE']
  const controls = [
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
    if (e.code === 'KeyQ') return trials.toggle()
    if (trials.paused) return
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
  function steer(e) {
    if (e.pointerId !== held) return
    const box = cv.getBoundingClientRect()
    aim = {
      x: ((e.clientX - box.left) / box.width - 0.5) * viewWidth,
      y: (0.5 - (e.clientY - box.top) / box.height) * viewHeight,
    }
  }
  cv.onpointerdown = (e) => {
    held = e.pointerId
    cv.setPointerCapture(held)
    steer(e)
  }
  cv.onpointermove = steer
  cv.onlostpointercapture = (e) => {
    if (held === e.pointerId) held = aim = null
  }
  window.addEventListener('keydown', down)
  window.addEventListener('keyup', up)
  window.addEventListener('blur', resume)
  document.addEventListener('visibilitychange', resume)
  updateInventory()
  const tip = '按住画面游动 · 自动锁定附近的鱼，金圈可用手刀'
  tell(tip, 5)

  function swim(dt) {
    const key = (a, b) => Number(keys.has(a) || keys.has(b))
    let dx = key('KeyD', 'ArrowRight') - key('KeyA', 'ArrowLeft'),
      dy = key('KeyW', 'ArrowUp') - key('KeyS', 'ArrowDown')
    if (aim) {
      dx = aim.x
      dy = aim.y
    }
    const power = Math.max(1, Math.hypot(dx, dy))
    const speed = trials.boosting ? 9.2 : energy > 0 ? 4.4 : 2.65
    pitch = T.MathUtils.damp(pitch, shot || strike > 0 ? 0 : (dy / power) * 0.53, 8, dt)
    if (Math.abs(dx) > 0.08) p.dir = Math.sign(dx)
    p.x = clamp(p.x + (speed * dx * dt) / power, -13.6, 28.8)
    p.y = clamp(p.y + (speed * dy * dt) / power, reefFloor(p.x) + 1, -0.44)
    if (p.y >= surface) {
      oxygen = Math.min(maxO2(), oxygen + dt * 48)
      energy = Math.min(100, energy + dt * 19)
    } else {
      oxygen -= dt * (0.96 - p.y * 0.043)
      energy = Math.max(0, energy - dt * (dx || dy ? 0.65 : 0.14))
    }
    if (oxygen <= 0) {
      p.y = -0.48
      oxygen = maxO2()
      energy = 100
      shot = null
      trials.fail()
      resume()
      tell('氧气耗尽，已自动上浮 · 鱼获保留', 4)
    }
    if (openRelic(state, p.x, p.y)) {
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
              ? '沉城宝箱　' +
                (p.x < 22 ? '→' : p.x > 26 ? '←' : '') +
                (p.y > -17 ? ' ↓ ' : '　') +
                Math.ceil(Math.hypot(p.x - 24, p.y + 18.8)) +
                ' m'
              : !state.relic && Math.hypot(p.x - 24, p.y + 18.8) < 4
                ? '宝箱还需 ' + (3 - state.species.length) + ' 种新鱼谱'
                : state.species.length < 6
                  ? '向右探索海沟，发现更多鱼类 →'
                  : '六种鱼谱已集齐 · 自由探游'
    }
    if (trials.active && time > until && oxygen >= 25 && energy >= 15) notice.textContent = ''
    lock.hidden = !target || trials.active
    if (!lock.hidden) {
      project.set(target.x, target.y, target.z).project(camera)
      lock.style.left = (project.x + 1) * 50 + '%'
      lock.style.top = (1 - project.y) * 50 + '%'
      lock.toggleAttribute('data-melee', target.distance <= 2.12)
      lock.firstChild.textContent =
        shoals[target.kind][0] + ' · ' + (target.distance <= 2.12 ? '手刀' : '鱼叉')
    }
  }

  function animate(now) {
    const dt = clamp((now - last) / 1000, 0, 0.09)
    last = now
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
      zoom = motion.zoom
      lift = motion.lift
      updateZoom()
      if (progress >= 1) {
        if (!enter) return
        phase = 'swim'
        ui.removeAttribute('data-passage')
        tell(tip, 5)
      }
    }
    camera.position.x = p.x
    camera.position.y = p.y + lift
    camera.updateMatrixWorld()
    sky.uniforms.origin.value.set(p.x, p.y + lift)
    sky.uniforms.t.value = reduced ? 0 : time
    drift(add, sky.uniforms.t.value)
    scene.fog.color.setHex(0x077ca0).lerp(new T.Color(0x062247), T.MathUtils.smoothstep(-p.y, 5, 19))
    target = null
    for (const f of fish) {
      if (f.respawn > time) continue
      const a = f.phase + time * (0.37 + 0.027 * f.kind)
      f.x = clamp(f.base + (f === fish[0] ? 0.45 : 2.15) * Math.sin(a), -14, 29)
      f.y = Math.max(reefFloor(f.x) + 0.92, -f.depth + 0.46 * Math.sin(a * 1.8))
      f.dir = Math.cos(a) > 0 ? 1 : -1
      if (Math.abs(f.x - p.x) > viewWidth / 2 + 2 || Math.abs(f.y - p.y) > viewHeight / 2 + 2) continue
      drawFish(add, f, time)
      const d = Math.hypot(f.x - p.x, f.y - p.y)
      f.distance = d
      if (
        d <= 6.9 &&
        Math.abs(f.x - p.x) < viewWidth * 0.45 &&
        Math.abs(f.y - p.y) < viewHeight * 0.4 &&
        (!target || d < target.distance)
      )
        target = f
    }
    if (shot) {
      const { x, y, f } = shot,
        a = Math.atan2(f.y - y, f.x - x),
        d = Math.hypot(f.x - x, f.y - y)
      if (d < 0.24 + dt * 13) {
        capture(f)
        shot = null
      } else {
        const u = p.x + 0.66 * p.dir,
          v = p.y - 0.4
        add(
          'box',
          0xc7eeea,
          (x + u) / 2,
          (y + v) / 2,
          0.66,
          Math.hypot(x - u, y - v),
          0.018,
          0.02,
          Math.atan2(y - v, x - u),
        )
        add('box', 0x40546d, x, y, 0.68, 1.17, 0.074, 0.075, a)
        add(
          'peak',
          0xffc961,
          x + Math.cos(a) * 0.59,
          y + Math.sin(a) * 0.59,
          0.68,
          0.164,
          0.43,
          0.13,
          a - Math.PI / 2,
        )
        shot.x += Math.cos(a) * dt * 13
        shot.y += Math.sin(a) * dt * 13
      }
    }
    strike = Math.max(0, strike - dt)
    drawDiver(add, p, time, Math.sin((strike / 0.38) * Math.PI), pitch)
    if (p.y > -1.3 || phase !== 'swim') {
      // Foam expands from the contact point, while air trails the diver under the surface.
      const entering = phase === 'enter'
      const x = entering ? -4.15 : p.x
      for (let j = 0; j < 3; j++) {
        const a = (time * 0.73 + j / 3) % 1
        const r = 0.32 + a * 1.45
        add('ring', 0xd5ffff, x, 0.03, 1.04, r, 0.078 + a * 0.093, 0.11)
      }
      if (phase !== 'swim')
        for (let j = 0; j < 42; j++) {
          const a = (j * 0.413 + progress * 1.5) % 1
          const r = (0.05 + 0.39 * a) * Math.cos(j * 3.5)
          const u = T.MathUtils.lerp(p.x, x, a) + r
          const v = T.MathUtils.lerp(Math.min(0, p.y), 0, a)
          const size = (0.025 + (j % 5) * 0.012) * Math.sin(a * Math.PI)
          if (v < -0.05) add('ring', 0xcaffff, u, v, 0.95, size, size, 0.05)
          const splash = Math.max(0, 1 - Math.abs(entering ? time - 0.28 : progress - 0.57) * 2.2)
          if (splash > 0)
            add(
              'glow',
              0xd8ffff,
              x + Math.cos(j * 3.5) * (0.3 + a * 1.5),
              splash * a * (1 - a) * (1 + (j % 5)),
              0.89,
              size * 0.8,
              size,
              0.05,
            )
        }
    }
    for (let i = 0; i < 36; i++) {
      const age = (time * 0.45 + i * 0.145) % 1
      if (i < 8) {
        const y = p.y + 0.17 + 0.86 * Math.sin(pitch) + 2.96 * age
        if (y < 0)
          add(
            'ring',
            0xafffff,
            p.x + p.dir * 0.86 * Math.cos(pitch) + Math.sin(time * 5 + age * 9) * 0.11,
            y,
            0.91,
            0.079 * age + 0.032,
            0.09 * age + 0.029,
            0.1,
          )
      }
      const x = -14 + ((i * 8.17) % 42),
        y = -19 + 19 * age
      if (y > reefFloor(x)) add('ring', 0xaafff9, x + 0.21 * Math.sin(time + i), y, -1, 0.09, 0.103, 0.08)
    }
    const flow = sky.uniforms.t.value
    for (let i = 0; i < 380; i++) {
      const x = -22 + ((i * 9.47) % 58),
        y = -21 + ((flow * 0.14 + i * 3.455 + Math.sin(i * 24) * 2 + 2) % 21)
      if (Math.abs(p.x - x) < viewWidth * 0.8 && Math.abs(p.y - y) < viewHeight) {
        const r = 0.036 + 0.055 * (0.5 + 0.5 * Math.sin(i + flow * 1.6))
        add('halo', 0xbafff5, x + 0.14 * Math.sin(i + flow), y, -1 - (i % 3), r, r, 1)
      }
    }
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
      const age = (i * 0.381 + sky.uniforms.t.value * 0.27) % 1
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
    trials.dispose()
    shapes.dispose()
    sky.dispose()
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
