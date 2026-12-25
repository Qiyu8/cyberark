import * as T from '../vendor/three.module.min.js'

// Independent of the island seed so botanical details never move a landmark.
let seed = 13241
function rnd() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
export const wind = { value: 0 }
let grain
export function noiseMap() {
  if (grain) return grain
  const n = 512,
    pixels = new Uint8Array(n * n * 4)
  for (let i = 0; i < pixels.length; i += 4) {
    pixels[i] = rnd() * 256
    pixels[i + 1] = rnd() * 256
    pixels[i + 2] = rnd() * 256
    pixels[i + 3] = 255
  }
  grain = new T.DataTexture(pixels, n, n)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  return grain
}

// Continuous world coordinates keep the grain scale constant on differently sized blocks.
export function stoneFinish(material) {
  material.onBeforeCompile = (s) => {
    s.uniforms.grit = { value: noiseMap() }
    s.vertexShader =
      'varying vec3 surfacePoint; varying vec3 localPoint;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
 localPoint=position;
 surfacePoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
 #include <project_vertex>`,
      )
    s.fragmentShader =
      'uniform sampler2D grit; varying vec3 surfacePoint; varying vec3 localPoint;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 vec3 axis=abs(cross(dFdx(surfacePoint),dFdy(surfacePoint)));
 vec2 coord=axis.y>max(axis.x,axis.z)?surfacePoint.xz:(axis.x>axis.z?surfacePoint.zy:surfacePoint.xy);
 vec3 fleck=texture2D(grit,coord*.147).rgb;
 vec3 grain=texture2D(grit,coord*.032).rgb;
 vec3 blot=texture2D(grit,coord*.006).rgb;
 float stain=texture2D(grit,coord*.0016).r;
 float value=dot(fleck-.5,vec3(.56,.21,.18))+dot(grain-.5,vec3(.16,.13,.12))+.19*(blot.g-.5)+.19*(stain-.5);
 float paving=step(.48,localPoint.y)*step(surfacePoint.y,.09);
 float edge=max(abs(localPoint.x),abs(localPoint.z));
 float seam=smoothstep(.47,.5,edge)*paving*step(edge,.501);
 float dirt=smoothstep(1.05,1.48,blot.r+stain*.65)*paving;
 float shade=mix(.70,1.,smoothstep(.0,.68,surfacePoint.y))+.18*paving;
 diffuseColor.rgb*=max(.24,shade+value-.25*seam-.34*dirt);
 diffuseColor.rgb*=mix(vec3(.96,.94,.90),vec3(1.,.84,.61),dirt);
 `,
      )
  }
}

export const cloudShader = `
uniform sampler2D grit;
uniform float time;
float billows(vec2 p){
 vec2 v=vec2(.5);
 float f=0.;
 float amp=.52;
 for(int i=0;i<6;i++){
   f+=amp*texture2D(grit,(p+v)/512.).r;
   p=mat2(1.76,1.01,-1.01,1.76)*p+13.8;
   amp*=.51;
 }
 return f;
}
vec3 skyClouds(vec3 color,vec3 ray){
 vec2 p=ray.xz/(.16+max(.0,ray.y))*2.9;
 p.x+=time*.027;
 float f=billows(p);
 float shadow=billows(p+vec2(-.14,.27));
 float body=smoothstep(.44,.61,f)*smoothstep(.005,.11,ray.y);
 vec3 light=mix(vec3(1.,.986,.94),vec3(.58,.68,.79),smoothstep(.44,.79,shadow));
 return mix(color,light,body*.95);
}`

const plants = new Map()
export function plantMaterial(geo) {
  return plants.get(geo)
}
export const leaves = new T.PlaneGeometry(1, 1, 2, 3),
  grass = new T.PlaneGeometry(1, 1, 2, 3),
  flowers = new T.PlaneGeometry(1, 1, 2, 3),
  frond = new T.PlaneGeometry(1, 1, 2, 4)
export function grow() {
  if (plants.size) return
  const blades = frond.attributes.position
  for (let i = 0; i < blades.count; i++) {
    const t = blades.getY(i) + 0.5
    blades.setZ(i, 0.18 * Math.sin(t * Math.PI) - 0.055 * t - 0.08 * Math.abs(blades.getX(i)))
  }
  frond.computeVertexNormals()
  for (const type of [leaves, grass, flowers, frond]) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 256
    const c = canvas.getContext('2d')
    function oval(x, y, w, h, a, tint) {
      c.fillStyle = tint
      c.beginPath()
      c.ellipse(x, y, w, h, a, 0, Math.PI * 2)
      c.fill()
    }
    function line(x, y, a, b, width, tint) {
      c.strokeStyle = tint
      c.lineWidth = width
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(a, b)
      c.stroke()
    }
    if (type === leaves) {
      for (let i = 0; i < 470; i++) {
        const r = Math.sqrt(rnd()),
          a = rnd() * 6.283,
          x = 128 + 117 * r * Math.cos(a),
          y = 128 + 116 * r * Math.sin(a)
        const v = Math.floor(113 + 76 * rnd() + 66 * (1 - y / 256))
        oval(x, y, 5 + rnd() * 10, 3 + rnd() * 4, a + rnd() * 1.8, 'rgb(' + v + ',' + v + ',' + v + ')')
      }
    } else if (type === frond) {
      line(127, 256, 127, 2, 5, '#d0d297')
      for (let i = 0; i < 30; i++) {
        const t = i / 30,
          y = t * 240,
          w = 100 * Math.sin(t * 2.95) ** 0.7
        for (const d of [-1, 1]) {
          c.fillStyle = i % 3 ? '#deebac' : '#96b778'
          c.beginPath()
          c.moveTo(126, y)
          c.quadraticCurveTo(128 + d * w * 0.65, y + 6, 128 + d * w, y + 38)
          c.lineTo(128, y + 12)
          c.fill()
        }
      }
    } else if (type === grass) {
      for (let i = 0; i < 92; i++) {
        const x = 20 + 215 * rnd(),
          h = 35 + rnd() ** 2 * 209,
          dx = (x - 128) * 0.21 + 48 * (rnd() - 0.5)
        const g = c.createLinearGradient(0, 256, 0, 256 - h)
        g.addColorStop(0, '#22381c')
        g.addColorStop(0.36, '#62762f')
        g.addColorStop(1, i % 3 ? '#bace58' : '#ecdc87')
        c.fillStyle = g
        c.beginPath()
        c.moveTo(x, 256)
        c.quadraticCurveTo(x + dx * 0.2, 256 - h * 0.65, x + dx, 256 - h)
        c.quadraticCurveTo(x + dx * 0.2 + 4, 256 - h * 0.65, x + 5, 256)
        c.fill()
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const x = 27 + i * 40,
          y = 24 + rnd() * 115,
          r = 9 + rnd() * 12
        line(125 + (x - 128) * 0.67, 256, x, y, 3.4, '#566f31')
        for (let k = 0; k < 6; k++)
          oval(
            x + (128 - x) * 0.13 + 12 * (k % 2 ? 1 : -1),
            y + 35 + k * 14,
            16,
            5,
            k % 2 ? -0.65 : 0.65,
            '#759330',
          )
        for (let k = 0; k < 12; k++) {
          const a = (k * Math.PI) / 6
          oval(
            x + Math.cos(a) * r * 0.6,
            y + Math.sin(a) * r * 0.6,
            r * 0.58,
            r * 0.21,
            a,
            k % 2 ? '#ffffff' : '#f5e5da',
          )
        }
        oval(x, y, r * 0.39, r * 0.39, 0, '#d49016')
        oval(x - 1, y - 1, r * 0.23, r * 0.23, 0, '#ffdf52')
      }
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    const mat = new T.MeshLambertMaterial({ map, alphaTest: 0.38, side: T.DoubleSide, alphaToCoverage: true })
    mat.customProgramCacheKey = () => (type === flowers ? 'petals' : 'canopy')
    mat.onBeforeCompile = (s) => {
      s.uniforms.breeze = wind
      s.vertexShader =
        'uniform float breeze;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `
 #include <begin_vertex>
 float phase=instanceMatrix[3].x*1.67+instanceMatrix[3].z;
 transformed.x+=uv.y*uv.y*(.048*sin(phase+breeze*2.1)+.023*sin(phase*.57+breeze*3.7));
 `,
        )
      if (type === flowers)
        s.fragmentShader = s.fragmentShader.replace(
          '#include <color_fragment>',
          `
 if(diffuseColor.b>.59)diffuseColor.rgb*=vColor.rgb*1.25;
 `,
        )
      s.fragmentShader = s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 outgoingLight=mix(outgoingLight,diffuseColor.rgb*vec3(1.24,1.19,.98),.48);
 #include <opaque_fragment>`,
      )
    }
    plants.set(type, mat)
  }
}

// Two independent ridges. The southern gap keeps the causeway and courts clear.
export function ridges(model) {
  const sand = model === 'pyramid',
    span = 488,
    layers = 16
  const mesh = new T.BufferGeometry(),
    pos = [],
    rgb = [],
    faces = []
  for (let row = 0; row < 2; row++) {
    const offset = pos.length / 3
    for (let i = 0; i <= span; i++) {
      const a = (i / span - 0.5) * 3.26
      const b = a + row * 5.91
      const crest =
        0.51 + 0.23 * Math.sin(b * 6) + 0.13 * Math.cos(17 * b) + 0.09 * Math.sin(37 * b) + rnd() * 0.044
      const height = (11 + crest * 22) * (row ? 0.58 : 1) * (sand ? 0.68 : 1) * (model === 'tower' ? 0.67 : 1)
      for (let j = 0; j <= layers; j++) {
        const t = j / layers,
          r = (row ? 45 : 64) + t * 21 + Math.sin(b * 12) * 4 + rnd() * 2.8
        const y = -4 + t * height + (rnd() - 0.5) * 1.7
        pos.push(Math.sin(a) * r, y, -Math.cos(a) * r)
        const color = new T.Color(sand ? 0xba7144 : row ? 0x3b6657 : 0x4a5a73)
        if (sand) color.lerp(new T.Color(0xf2b769), t)
        else if (!row && y > 26 + 3 * Math.sin(a * 12) + rnd() * 4) color.set(0xbeced4)
        else if (row) color.lerp(new T.Color(0x667041), t * 0.64)
        color.multiplyScalar(0.79 + rnd() * 0.37)
        rgb.push(color.r, color.g, color.b)
        const n = offset + i * (layers + 1) + j
        if (i && j) faces.push(n, n - 1, n - layers - 2, n, n - layers - 2, n - layers - 1)
      }
    }
  }
  mesh.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  mesh.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  mesh.setIndex(faces)
  mesh.computeVertexNormals()
  return new T.Mesh(mesh, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
}

export function outfitFabric() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')
  for (let y = 0; y < 256; y++) {
    const l = 214 + Math.floor(35 * rnd())
    c.fillStyle = 'rgb(' + l + ',' + l + ',' + l + ')'
    c.fillRect(0, y, 256, 1)
  }
  for (let x = 0; x < 256; x += 3) {
    c.fillStyle = 'rgba(85,54,28,.11)'
    c.fillRect(x, 0, 1, 256)
  }
  const map = new T.CanvasTexture(canvas)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(2, 1)
  return map
}
