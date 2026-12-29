import * as T from '../vendor/three.module.min.js'
import { passingClouds } from './outdoor-light.js'
import { climates } from './island-climates.js'
import { wind, noiseMap, plantMaterial, grass, flowers, leaves, frond } from './surfaces.js'

// Kept independent of the catalogue: the navigation module imports these functions.
const span = 36,
  shore = 38
const { sin, cos, abs, min, max, PI } = Math
const smooth = T.MathUtils.smoothstep
const centerX = (x) => span * Math.floor(x / span + 0.5)
const centerZ = (z) => shore + 18 + span * Math.floor((z - shore) / span)
const streamLane = (cx) => cx + (Math.round(cx / span) % 2 ? -5.5 : 5.5)
const halfWidth = (z, id) => {
  const dz = abs(z - centerZ(z))
  const bay = id === 'paris' ? 1.32 : id === 'beijing' ? 0.61 : 0
  return (
    0.88 + 0.088 * sin(z * 0.73) + 0.06 * cos(z * 1.18) + bay * smooth(dz, 1.55, 4) * (1 - smooth(dz, 7.3, 9))
  )
}
function bend(cx, z) {
  const dz = abs(z - centerZ(z))
  const meander = 0.52 * sin(z * 0.51 + cx * 0.29) + 0.17 * cos(z * 0.91 - cx * 0.27)
  return meander * smooth(dz, 1.15, 4.4) * smooth(abs(dz - 10.5), 1.4, 3.55) * smooth(abs(dz - 16), 1.2, 2.2)
}
export function riverX(c, z) {
  return streamLane(c.x) + bend(c.x, z)
}
const deckAt = (dz) => dz <= 1.22 || abs(dz - 16) <= 0.94 || abs(dz - 10.5) <= 1.47
export function valleyBlocked(x, z, id) {
  if (z < shore) return false
  const cx = centerX(x),
    dx = x - streamLane(cx)
  if (abs(dx) > 3.45) return false
  const dz = abs(z - centerZ(z))
  if (deckAt(dz)) return false
  return abs(dx - bend(cx, z)) < halfWidth(z, id) + 0.22
}

function bankHeight(x, z, cx, dz, id) {
  const ax = abs(x - cx)
  const d = abs(x - streamLane(cx) - bend(cx, z))
  const w = halfWidth(z, id)
  if (d < w + 0.43) return -0.46 * (1 - smooth(d, w - 0.21, w + 0.43))
  // Ridges fit between exhibition rows. Level pads remain under every stand and building.
  const spine = 13.38 + .56*sin(.29*z+.23*x) + .43*cos(.42*x)
  const ridge = smooth(ax, spine, 17.9) * (1 - smooth(dz, 11.6, 14.5)) * smooth(dz, 1.9, 5.9)
  const bluff = smooth(ax, 10.97, 15.38) * smooth(dz,1.92,4.95) * (1-smooth(dz,6.21,8.72))
  const knobs = .67 + .25*cos(x*.45+z*.35) + .08*sin(x*1.3-z*.68)
  const orchard = smooth(ax, 3.85, 7) * (1 - smooth(ax, 10, 14)) * max(0, 1 - ((dz - 5.5) / 1.73) ** 2)
  const folds = 0.77 + 0.17 * sin(z * 0.53 + x * 0.23) + 0.13 * cos(x * 0.85 - z * 0.26)
  return (
    max((id === 'giza' ? 4.7 : id==='rome'?3.28:2.56) * ridge, (id === 'giza' ? 1.13 : 0.56) * orchard, bluff*knobs*(id==='giza'?2.24:1.57)) *
    folds *
    smooth(d, w + 0.43, w + 1.85)
  )
}
function deckHeight(u, dz) {
  const arch = dz < 2 ? 0.34 : dz > 14 ? 0.19 : 0.015
  return 0.015 + arch * (1 - (u / 2.04) ** 2)
}
export function valleyHeight(x, z, id) {
  if (z < shore) return 0
  const cx = centerX(x),
    dz = abs(z - centerZ(z)),
    u = abs(x - streamLane(cx))
  if (u < 2.04 && deckAt(dz)) return deckHeight(u, dz)
  return bankHeight(x, z, cx, dz, id)
}

const landMaterial = new T.MeshLambertMaterial({ vertexColors: true })
landMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.grit = { value: noiseMap() }
  shader.vertexShader =
    'varying vec2 townXZ; varying vec3 lanes; attribute vec3 avenue;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
 #include <begin_vertex>
 townXZ=position.xz;
 lanes=avenue;
 `,
    )
  shader.fragmentShader =
    'varying vec2 townXZ; varying vec3 lanes; uniform sampler2D grit;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
 #include <color_fragment>
 vec3 fine=texture2D(grit,townXZ*.098).rgb-.5;
 vec3 stain=texture2D(grit,townXZ*.0058).rgb-.5;
 vec3 chips=texture2D(grit,townXZ*.023).rgb-.5;
 vec2 road=abs(lanes.xy);
 float walk=min(road.x,road.y);
 float mainWalk=1.-smoothstep(1.09,1.22,walk+.11*chips.y);
 float edge=1.-smoothstep(1.19,1.36,walk+.14*chips.y+.09*stain.y);
 vec2 tile=road.x<road.y?vec2(lanes.x,townXZ.y):vec2(lanes.y,townXZ.x);
 tile*=vec2(2.04,1.48);
 tile.y+=floor(tile.x+.5)*.47;
 vec2 grout=abs(fract(tile+.5)-.5);
 float seam=smoothstep(.461,.499,max(grout.x,grout.y)+.024*fine.g);
 float patina=texture2D(grit,(floor(tile+.5)+.5)/512.).r-.5;
 float trail=1.-smoothstep(.39,.95,lanes.z+.25*stain.y+.11*chips.y);
 vec3 stone=mix(diffuseColor.rgb,vec3(.91,.74,.48),.66);
 diffuseColor.rgb=mix(diffuseColor.rgb,stone,.7*trail);
 stone=mix(stone,vec3(.91,.79,.6),.48);
 stone*=.93+.18*patina-.32*seam;
 diffuseColor.rgb=mix(diffuseColor.rgb,stone*(.64+.36*mainWalk),edge);
 diffuseColor.rgb*=.96+.32*fine.r+.18*chips.g+.18*stain.g;
 `,
    )
}
passingClouds(landMaterial)
const waterMaterial = new T.MeshLambertMaterial({ color: 0x3db4be, side: T.DoubleSide })
waterMaterial.onBeforeCompile = (shader) => {
  shader.uniforms.grit = { value: noiseMap() }
  shader.uniforms.flow = wind
  shader.vertexShader =
    'varying vec2 channel;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nchannel=uv;')
  shader.fragmentShader =
    'varying vec2 channel; uniform sampler2D grit;uniform float flow;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec2 drift=vec2(channel.x*4.,channel.y-flow*.51);
 vec3 chop=texture2D(grit,drift*.016).rgb;
 float wave=sin(drift.y*9.+drift.x*1.71+chop.x*3.);
 float bank=smoothstep(.44,.98,abs(channel.x)+wave*.06);
 vec3 current=mix(vec3(.027,.25,.32),vec3(.18,.69,.64),bank);
 current+=.05*wave+.078*chop.g;
 current+=.62*smoothstep(1.7,1.98,wave+chop.b);
 current+=.36*smoothstep(.85,1.1,abs(channel.x)+chop.x*.13);
 outgoingLight=mix(outgoingLight,current,.73);
 #include <opaque_fragment>
 `,
    )
}

const nightWater = new T.MeshBasicMaterial({ color: 0x153465, side: T.DoubleSide })
nightWater.onBeforeCompile = (shader) => {
  shader.uniforms.flow = wind
  shader.vertexShader =
    'varying vec2 st;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nst=uv;')
  shader.fragmentShader =
    'varying vec2 st;uniform float flow;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 float ripple=sin(st.y*32.+flow*3.)*.13+sin(st.y*13.-flow)*.08;
 float pool=pow(max(0.,cos(st.x*5.+ripple*6.+.7)),6.);
 outgoingLight+=vec3(1.,.28,.06)*pool*(.1+.7*smoothstep(.02,.21,ripple));
 #include <opaque_fragment>
 `,
    )
}
function grid(nx, nz, material, vertex) {
  const xyz = [],
    colors = [],
    lanes = [],
    uv = [],
    triangles = []
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      vertex(i / nx, j / nz, xyz, colors, lanes, uv)
      const k = j * (nx + 1) + i
      if (i && j) triangles.push(k - nx - 2, k - 1, k, k - nx - 2, k, k - nx - 1)
    }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  if (colors.length) geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  if (lanes.length) geometry.setAttribute('avenue', new T.Float32BufferAttribute(lanes, 3))
  if (uv.length) geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(triangles)
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.receiveShadow = true
  return mesh
}
const stone = new T.MeshLambertMaterial({ flatShading: true })
const cube = new T.BoxGeometry(),
  pebble = new T.DodecahedronGeometry(1)
export function buildValley(c, model) {
  const group = new T.Group()
  group.name = 'Valley paths and creek'
  const theme = climates[model],
    cx = c.x,
    cz = c.z,
    rx = streamLane(cx)
  const meadow = new T.Color(theme.lawn),
    mineral = new T.Color(theme.paving[1]),
    dark = meadow.clone().multiplyScalar(0.54)
  const color = new T.Color()
  const id = c.island
  const dry = model === 'pyramid'
  let seed = 87123 + Math.abs(9239 * cx + 17239 * cz)
  function rand() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  const floor = grid(72, 72, landMaterial, (u, v, xyz, colors, lanes) => {
    const x = cx + (u - 0.5) * span,
      z = cz + (v - 0.5) * span
    const dx = x - cx,
      dz = z - cz
    const y = bankHeight(x, z, cx, abs(dz), id)
    xyz.push(x, y, z)
    const river = abs(x - riverX(c, z))
    const wet = 1 - smooth(river, halfWidth(z, id) + 0.19, halfWidth(z, id) + 0.83)
    color.copy(meadow).lerp(dark, 0.25 + 0.14 * sin(z * 0.68 + x * 0.48) + 0.13 * cos(z * 0.82 - x * 0.61))
    color.lerp(mineral, wet * 0.82)
    // Warm exposed rock above the grass line. Soft contact darkening anchors the houses.
    color.lerp(mineral, .52*smooth(y,.7,2.4))
    const rowDist=Math.abs(abs(dz)-10.5)
    const houseDist=min(max(abs(abs(dx)-5.5),rowDist),max(abs(abs(dx)-10.5),rowDist),max(abs(abs(dx)-16.4),abs(abs(dz)-16.4)))
    color.multiplyScalar(.61+.39*smooth(houseDist,.68,1.94))
    color.multiplyScalar(1 + min(y, 0.5) * 0.29)
    colors.push(color.r, color.g, color.b)
    const along =
      dx - 0.94 * sin(0.37 * z + cx * 0.051) * smooth(abs(dz), 0.15, 3.55) * (1 - smooth(abs(dz), 12, 15))
    const across =
      dz - 0.86 * sin(0.46 * x - cz * 0.044) * smooth(abs(x - rx), 1.53, 4.3) * smooth(abs(dx), 0.95, 3.7)
    const trail = min(
      abs(abs(dz) - 5.5 + 0.56 * sin(x * 0.77)),
      abs(abs(dx) - 10.5 + 0.68 * cos(z * 0.55)),
      abs(abs(dz) - 16 + 0.31 * cos(x * 0.75)),
      abs(abs(dx) - 5.5 + 0.59 * cos(z * 0.7)),
    )
    lanes.push(along, across, trail)
  })
  group.add(floor)
  const stream = grid(
    1,
    96,
    model === 'palace' ? nightWater : waterMaterial,
    (u, v, xyz, colors, lanes, uv) => {
      const z = cz + (v - 0.5) * span
      xyz.push(riverX(c, z) + (u * 2 - 1) * (halfWidth(z, id) + 0.44), -0.082, z)
      uv.push((u * 2 - 1) * 1.28, z)
    },
  )
  group.add(stream)
  const batches = new Map(),
    transform = new T.Object3D()
  function add(geo, paint, x, y, z, w, h, d, roll = 0, yaw = 0) {
    if (!batches.has(geo)) batches.set(geo, [])
    transform.position.set(x, y, z)
    transform.rotation.set(0, yaw, roll)
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    batches.get(geo).push([transform.matrix.clone(), paint])
  }
  // Arched flagstone decks over the stream. Two masonry flumes support the riverside houses.
  for (const off of [-16, -10.5, 0, 10.5, 16]) {
    const dz = abs(off),
      width = dz === 0 ? 2.8 : dz === 16 ? 2.1 : 3.1
    for (let k = -5; k <= 5; k++) {
      const x = k * 0.37,
        h = deckHeight(x, dz),
        roll = Math.atan((deckHeight(x + 0.01, dz) - deckHeight(x - 0.01, dz)) / 0.02)
      add(cube, theme.paving[(k + 6) % 3], rx + x, h - 0.088, cz + off, 0.374, 0.176, width, roll)
      for (const sign of [-1, 1]) {
        const z = cz + off + sign * (width * 0.5 - 0.047)
        add(cube, theme.paving[2], rx + x, h - 0.041, z, 0.386, 0.27, 0.17, roll)
        if (!off && abs(k) < 4) {
          add(cube, theme.accent, rx + x, h + 0.52, z, 0.398, 0.088, 0.135, roll)
          if (k % 3 === 0) {
            add(cube, theme.paving[1], rx + x, h + 0.316, z, 0.187, 0.56, 0.18)
            add(cube, 0xffbc53, rx + x, h + 0.631, z, 0.194, 0.086, 0.192)
          }
        }
      }
    }
  }
  function patch(x, z, h) {
    const floor = bankHeight(x, z, cx, abs(z - cz), id)
    const paint = theme.flowers[Math.floor(rand() * 3)]
    for (let j = 0; j < 2; j++) {
      const heading = j * PI * 0.5 + rand() * 0.45
      add(grass, dry ? 0xffce60 : 0xffffff, x, floor + h * 0.44, z, h * 1.5, h, 1, 0, heading)
      if (h > 0.37) add(flowers, paint, x, floor + h * 0.55, z, h * 1.28, h * 1.22, 1, 0, heading)
    }
  }
  for (let i = 0; i < 78; i++) {
    const z = cz - 17.84 + rand() * 35.68,
      sign = i % 2 ? 1 : -1
    const x = riverX(c, z) + sign * (halfWidth(z, id) + 0.16 + rand() * 0.29)
    if (deckAt(abs(z - cz))) continue
    const h = 0.052 + rand() * 0.129
    add(
      pebble,
      theme.paving[i % 3],
      x,
      bankHeight(x, z, cx, abs(z - cz), id),
      z,
      h * 1.36,
      h,
      h * 1.48,
      0,
      rand() * PI,
    )
    patch(x + sign * 0.12, z, 0.23 + rand() * 0.33)
  }
  for (const sign of [-1, 1]) {
    for (let k = 0; k < 52; k++) {
      const x = cx + sign * (14.24 + rand() * 3.54),
        z = cz - 13 + rand() * 26
      if (abs(z - cz) < 2.17) continue
      patch(x, z, 0.24 + rand() * 0.57)
      if (k % 6 === 0)
        add(pebble, dry ? 0xad8050 : 0x877e63, x, valleyHeight(x, z, id), z, 0.53, 0.38, 0.54, 0, rand() * PI)
    }
    for (let i = 0; i < 33; i++) {
      const x = cx + sign * (1.65 + rand() * 0.82) + 0.74 * sin(cz * 0.37 + i * 0.37),
        z = cz - 16 + i
      if (abs(z - cz) < 2 || abs(z - cz) > 14) continue
      patch(x, z, 0.16 + rand() * 0.3)
    }
  }
  // Small stands of island-specific foliage along the high verges. The open
  // centre and the 10.5 m door approaches stay clear on every street.
  for (const sign of [-1,1]) {
    for(const end of [-1,1]){
      const x=cx+sign*(14+rand()*2.26),z=cz+end*(4.42+rand()*3.18)
      const y=valleyHeight(x,z,id),a=rand()*PI
      if(dry){
        for(let k=0;k<9;k++){
          const t=a+k*2.4,r=.49+rand()*.38
          add(frond,k%2?0x6b9a6d:0x91b15d,x+r*.45*cos(t),y+r*.41,z+r*.45*sin(t),.62,r*1.64,1,-.98,-t)
        }
      } else {
        const tall=model==='arena'
        const blossom=model==='palace' || (model==='tower'&&rand()<.42)
        const foliage=blossom?0xf98395:tall?0x255e43:model==='temple'?0x4b8b38:0x4b907a
        const tint=blossom?0xffbec3:tall?0x478647:0x94be55
        const h=(tall?3.85:2.53)+rand()*1.78
        const w=tall?.68:1.07+rand()*.57
        add(cube,0x70452d,x,y+.28*h-.19,z,.18,.56*h+.4,.2,.07,a)
        for(let i=0;i<3;i++){
          const t=a+i*2.094, r=i===0?0:.53*w
          const u=x+r*cos(t),v=z+r*sin(t),top=y+h*(i===0?.84:.66)
          add(pebble,i===0?tint:foliage,u,top,v,w*.72,h*(tall?.38:.235),w*.71,0,t)
          for(let j=0;j<3;j++)
            add(leaves,j===1?tint:foliage,u,top,v,2.12*w,h*(tall?.94:.73),1,tall?0:.15,t+j*PI/3)
        }
      }
      for(let j=0;j<9;j++){
        const t=j*2.4
        patch(x+1.19*sin(t),z+1.11*cos(t),.28+rand()*.46)
      }
    }
  }
  for (const [geo, items] of batches) {
    const plants = plantMaterial(geo)
    if (!plants && (geo === grass || geo === flowers || geo === leaves || geo === frond)) continue
    const mesh = new T.InstancedMesh(geo, plants || stone, items.length)
    items.forEach(([matrix, paint], i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color.setHex(paint))
    })
    mesh.castShadow = geo === cube || geo === pebble
    mesh.receiveShadow = true
    group.add(mesh)
  }
  return {
    group,
    dispose() {
      group.removeFromParent()
      for (const child of group.children)
        if (child.isInstancedMesh) child.dispose()
        else child.geometry.dispose()
    },
  }
}
