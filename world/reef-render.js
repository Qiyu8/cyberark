import * as T from '../vendor/three.module.min.js'

// A cross-section of a submerged canyon. The strip at z=0 follows the collision floor.
export function canyonGeometry(floor) {
  const geometry = new T.PlaneGeometry(90, 60, 300, 200)
  geometry.rotateX(-Math.PI / 2)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i) + 6,
      z = position.getZ(i) - 4
    const far = T.MathUtils.smoothstep(Math.abs(z + 4), 10, 22)
    const crag =
      Math.sin(x * 0.72 + z * 0.38) +
      0.63 * Math.sin(x * 1.25 - z * 0.8) +
      0.36 * Math.cos(2.42 * x + z * 2) +
      0.16 * Math.sin(5 * x - z)
    const ridge = far * (4.3 + 2.2 * Math.cos(x * 0.49) + 1.2 * Math.sin(x + z * 0.39) + 1.05 * crag)
    const y =
      floor(x, z) - 0.24 + 0.075 * crag + ridge + 0.14 * Math.sin(z * 2.1 + x) * Math.min(1, Math.abs(z))
    position.setXYZ(i, x, Math.min(-1.3, y), z)
    uv.setXY(i, x / 3, (z - y * 0.49) / 3)
  }
  geometry.computeVertexNormals()
  return geometry
}

export function reefMaterials(scene, clock, floor) {
  const textures = [],
    materials = []
  const loader = new T.TextureLoader()
  function map(name, normal) {
    const texture = loader.load(
      new URL('./reef/' + name + (normal ? 'N' : '') + '.jpg', import.meta.url).href,
    )
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.anisotropy = 4
    if (!normal) texture.colorSpace = T.SRGBColorSpace
    textures.push(texture)
    return texture
  }
  function stone(name) {
    const mat = new T.MeshStandardMaterial({
      map: map(name, false),
      normalMap: map(name, true),
      roughness: 0.77,
      normalScale: new T.Vector2(0.69, 0.69),
    })
    materials.push(mat)
    mat.onBeforeCompile = (s) => {
      s.uniforms.tide = clock
      s.vertexShader =
        'varying vec3 seabed;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          `
        #include <project_vertex>
        vec4 point=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          point=instanceMatrix*point;
        #endif
        seabed=(modelMatrix*point).xyz;`,
        )
      s.fragmentShader =
        'varying vec3 seabed;uniform float tide;\n' +
        s.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
        vec2 p=seabed.xz+seabed.y*vec2(.48,.31);
        vec2 w=p*2.45+vec2(.5,-.27)*tide;
        w+=.59*sin(w.yx*1.75+tide*.83)+.27*sin(w.yx*3.1-tide*.5);
        float ridge=abs(sin(w.x)+sin(w.y)+.48*sin(dot(w,vec2(.8,1.3))+tide));
        float caustic=exp(-ridge*8.)+.38*exp(-ridge*1.7);
        float sun=exp(min(0.,seabed.y)*.092);
        float haze=1.-exp(-max(0.,distance(seabed,cameraPosition)-5.)*.045);
        vec3 bounce=vec3(.009,.085,.12)*sun;
        outgoingLight=outgoingLight*vec3(.64,1.08,1.12)*(.45+sun)*(1.+caustic*sun*4.)+bounce;
        outgoingLight=mix(outgoingLight,vec3(.002,.135,.17)*(.08+sun),haze);
        #include <opaque_fragment>`,
        )
    }
    return mat
  }
  const floorMesh = new T.Mesh(canyonGeometry(floor), stone('gravel'))
  scene.add(floorMesh)
  return {
    rock: stone('rock'),
    dispose() {
      floorMesh.removeFromParent()
      floorMesh.geometry.dispose()
      for (const r of [...materials, ...textures]) r.dispose()
    },
  }
}

// Body rings narrow into a caudal peduncle. Fin membranes and the eyes are
// part of the same deforming mesh so they stay attached during turns.
export function fishGeometry(kind, profile) {
  const form = profile?.form
  const accent = profile?.accent
  const slender = ['eel', 'dragon', 'lines', 'stripe', 'tuna', 'spots', 'blade'].includes(form)
  const pos = [],
    rgb = [],
    indices = []
  const tall = profile
    ? form === 'eel'
      ? 0.068
      : slender
        ? 0.155
        : form === 'puff'
          ? 0.35
          : 0.294
    : [0.233, 0.237, 0.322, 0.202, 0.263, 0.184][kind]
  const color = new T.Color()
  function vertex(x, y, z, c, shade = 1) {
    pos.push(x, y, z)
    color.setHex(c).multiplyScalar(shade)
    rgb.push(color.r, color.g, color.b)
    return pos.length / 3 - 1
  }
  const base = profile?.base ?? [0xf87514, 0x197de7, 0xffda38, 0xdc5c46, 0x9e4230, 0x275473][kind]
  const fin = profile?.fin ?? [0xf58922, 0xffdb2b, 0xeab734, 0xea7767, 0xd48865, 0x65bdc7][kind]
  for (let i = 0; i <= 48; i++) {
    const t = i / 48,
      x = 0.56 - t * 1.05,
      r = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.76))), 0.73) + t ** 5 * 0.19
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        u = Math.cos(a),
        v = Math.sin(a)
      let col = base
      if (profile) {
        if (form === 'tuna') col = u < -0.14 ? accent : u < 0.22 ? 0x72aece : base
        else if (form === 'mask' && t < 0.24) col = accent
        else if (form === 'split' && t < 0.52) col = accent
        else if (form === 'band' && Math.abs(t - 0.56) < 0.105) col = accent
        else if (form === 'spot' && Math.hypot(t - (profile.rank === 38 ? 0.81 : 0.29), u * 0.29) < 0.1)
          col = accent
        else if (form === 'stripe' && Math.abs(u) < 0.29) col = accent
        else if (form === 'lines' && Math.sin(15 * u + 2 * t) > 0.26) col = accent
        else if (form === 'maze' && Math.sin(t * 39 + Math.sin(u * 8) * 2) > 0.23) col = accent
        else if (['puff', 'dots', 'eel', 'spots', 'dragon'].includes(form)) {
          const period = form === 'spots' ? 6 : 4
          if ((i + Math.floor(j / 3) * 2) % period < (period === 6 ? 3 : 1) && j % 3 === 1) col = accent
        } else if (['bars', 'tiger', 'bands', 'banner', 'beak', 'blade'].includes(form)) {
          const wave =
            t * (form === 'banner' ? 15 : form === 'bars' ? 34 : 23) + u * (form === 'tiger' ? 2.7 : 0.67)
          if (Math.sin(wave) > 0.22) col = accent
          if (form === 'banner' && t > 0.65) col = fin
        }
      } else if (kind === 0) {
        const d = Math.min(Math.abs(t - 0.25 - 0.04 * u), Math.abs(t - 0.55 + 0.054 * u), Math.abs(t - 0.88))
        if (d < 0.075) col = d < 0.049 ? 0xfff4de : 0x201617
      } else if (kind === 1 && u > -0.15 && u < 0.47 && t > 0.18 && !(t > 0.31 && t < 0.55 && u < 0.24))
        col = 0x0a2142
      else if (kind === 2 && Math.abs(t - 0.19 + 0.065 * u) < 0.065) col = 0x231c1a
      else if (kind === 4 && Math.sin(t * 51 + u * 2) > 0) col = 0xf8dbbc
      else if (kind === 5 && j % 12 === 4 && i % 4 === 1) col = 0x8effef
      else if (u < -0.65) col = 0xece7ca
      const nose = form === 'beak' || form === 'dragon' ? 0.2 * Math.max(0, 1 - t * 7) ** 2 : 0
      vertex(
        x + nose,
        tall * r * u,
        (form === 'puff' ? 0.285 : 0.127) * r * v,
        col,
        (0.9 - 0.23 * u) * (1 + 0.076 * Math.sin(i * 4.1 + j * 7)),
      )
      if (i) {
        const k = i * 24 + j,
          l = i * 24 + ((j + 1) % 24)
        indices.push(k, l, k - 24, l, l - 24, k - 24)
      }
    }
  }
  function fan(x, y, z, dx, dy, dz, width, n, split) {
    for (let j = 0; j <= n; j++) {
      const f = j / n - 0.5,
        l = split ? 0.65 + Math.abs(f) * 0.66 : 1 - 0.8 * f * f
      const length = kind === 4 && j % 2 ? l * 0.64 : l
      const k = vertex(x + f * width * 0.29, y + f * dy * 0.13, z, base)
      vertex(
        x + dx * length + (split ? 0 : f * width),
        y + dy * length + (split ? f * width : 0),
        z + dz * length,
        fin,
        j % 2 ? 0.68 : 1.12,
      )
      if (j) indices.push(k - 2, k - 1, k, k, k - 1, k + 1)
    }
  }
  if (form === 'eel') {
    fan(0, tall * 0.68, 0, -0.18, 0.062, 0, 0.78, 16, false)
  } else {
    if (form === 'dragon')
      for (let i = 0; i < 6; i++)
        fan(0.29 - i * 0.13, 0, 0, -0.105, (i % 2 ? 1 : -1) * 0.33, 0, 0.13, 6, false)
    if (form === 'banner' || form === 'blade') fan(0.12, 0.14, 0, -0.32, 0.66, 0, 0.08, 8, false)
    if (form === 'tuna')
      for (let i = 0; i < 5; i++)
        for (const side of [-1, 1])
          fan(-0.18 - i * 0.06, side * (0.11 - i * 0.014), 0, -0.04, side * 0.055, 0, 0.052, 4, false)
    fan(-0.42, 0, 0, -0.31, 0, 0, 0.45, 16, true)
    fan(0, tall * 0.69, 0, -0.16, kind === 4 ? 0.34 : 0.16, 0, 0.48, 16, false)
    fan(-0.14, -tall * 0.58, 0, -0.16, -0.13, 0, 0.25, 10, false)
  }
  for (const s of [-1, 1]) {
    fan(0.12, 0, 0.108 * s, -0.26, -0.12, 0.07 * s, 0.21, 10, false)
    for (const [radius, c, z] of [
      [0.054, 0xeac677, 0.125],
      [0.038, 0x071523, 0.131],
      [0.014, 0xffffff, 0.138],
    ]) {
      const x = 0.347 + (radius < 0.02 ? 0.012 : 0),
        y = tall * 0.245 + (radius < 0.02 ? 0.013 : 0)
      const eye = form === 'puff' ? z * 1.95 : z
      const k = vertex(x, y, eye * s, c)
      for (let j = 0; j <= 16; j++) {
        vertex(
          x + radius * Math.cos((j * Math.PI) / 8),
          y + radius * Math.sin((j * Math.PI) / 8),
          (eye - 0.004) * s,
          c,
        )
        if (j) indices.push(k, k + j, k + j + 1)
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function fishSkin(clock) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.37,
    metalness: 0.13,
  })
  mat.onBeforeCompile = (s) => {
    s.uniforms.tide = clock
    s.vertexShader =
      'uniform float tide;varying vec3 localFish;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      localFish=position;
      float tail=max(.0,.38-position.x);
      transformed.z+=.155*tail*tail*sin(7.7*tide+5.1*position.x+instanceMatrix[3].x);
      transformed.y+=.014*tail*sin(tide*6.+position.x*4.);
    `,
      )
    s.fragmentShader =
      'varying vec3 localFish;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 grid=localFish.xy*vec2(33.,45.);
      grid.x+=mod(floor(grid.y),2.)*.5;
      float scale=length(fract(grid)-.5);
      outgoingLight*=.89+.15*smoothstep(.29,.47,scale);
      outgoingLight+=vec3(.035,.085,.098)*pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      #include <opaque_fragment>`,
      )
  }
  return mat
}

export function bubbleSkin() {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 xy;
      void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 xy;
      void main(){
        float r=length(xy);
        if(r>1.)discard;
        float glint=exp(-60.*dot(xy-vec2(-.38,.55),xy-vec2(-.38,.55)));
        float edge=smoothstep(.63,.96,r)*(.42+.28*xy.y);
        gl_FragColor=vec4(mix(vec3(.45,.85,.95),vec3(1.),glint+.32),glint+edge+.04);
      }`,
  })
}

// Fish use local separation and cruising speed. Read the whole school before
// integrating positions to avoid propagating movement through a single frame.
export function swimSchool(fish, time, dt, floor, diver, current) {
  for (const f of fish) {
    if (f.respawn > time) continue
    const speed = f.profile ? 0.33 + 0.045 * (f.profile.rank % 6) : 0.37 + 0.027 * f.kind
    const a = f.phase + time * speed
    const range = f.profile?.rank === 1 ? 5 : f === fish[0] ? 0.48 : 2.6
    const x = f.base + range * Math.sin(a)
    const y = -f.depth + 0.52 * Math.sin(a * 1.8) + 0.18 * Math.sin(time * 0.6 + f.phase)
    const phaseZ = f.phase + time * 0.53
    const targetZ = (f.lane ?? 0) + 1.06 * Math.sin(phaseZ)
    if (f.vx === undefined) {
      if (f.lane !== undefined) {
        f.z = targetZ
        f.vz = 0.56 * Math.cos(phaseZ)
      }
      f.x = x
      f.y = y
      f.vx = 0.65 * Math.cos(a)
      f.vy = 0
      f.heading = f.vx < 0 ? Math.PI : 0
    }
    let vx = (x - f.x) * 1.25 + range * speed * Math.cos(a)
    let vy = (y - f.y) * 1.6
    let vz = (targetZ - (f.z ?? 0)) * 1.2 + 0.56 * Math.cos(phaseZ)
    if (current) {
      const flow = current(f.x, f.z ?? 0)
      vx += flow.x * 0.6
      vz += flow.z * 0.6
    }
    for (const n of fish) {
      if (n === f || n.respawn > time) continue
      const dx = f.x - n.x,
        dy = f.y - n.y
      const gap = Math.hypot(dx, dy * 1.7, (f.z ?? 0) - (n.z ?? 0))
      if (gap > 1.48 || gap < 0.001) continue
      vz += (((f.z ?? 0) - (n.z ?? 0)) * (1.48 - gap)) / gap
      vx += (dx * (1.48 - gap)) / gap
      vy += (dy * (1.48 - gap) * 2) / gap
    }
    const dx = f.x - diver.x,
      dy = f.y - diver.y
    const flee = Math.max(0, 1.55 - Math.hypot(dx, dy, (f.z ?? 0) - (diver.z ?? 0)))
    if (f.lane !== undefined) {
      vz += (f.z - (diver.z ?? 0)) * flee * 2.35
      f.vz = T.MathUtils.damp(f.vz, T.MathUtils.clamp(vz, -1.6, 1.6), 4, dt)
    }
    vx += dx * flee * 2.35
    vy += dy * flee * 1.62
    f.vx = T.MathUtils.damp(f.vx, T.MathUtils.clamp(vx, -2, 2), 4, dt)
    f.vy = T.MathUtils.damp(f.vy, T.MathUtils.clamp(vy, -1.1, 1.1), 4, dt)
  }
  for (const f of fish) {
    if (f.respawn > time) continue
    f.x = T.MathUtils.clamp(f.x + dt * f.vx, -14, 29)
    if (f.lane !== undefined) {
      f.z = T.MathUtils.clamp(f.z + dt * f.vz, -13, 5)
    }
    f.y = T.MathUtils.clamp(f.y + dt * f.vy, floor(f.x, f.z) + 0.92, -0.6)
    if (f.lane !== undefined) {
      const delta = Math.atan2(-f.vz, f.vx) - f.heading
      f.heading += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-5 * dt))
    } else if (Math.abs(f.vx) > 0.075) f.heading = T.MathUtils.damp(f.heading, f.vx < 0 ? Math.PI : 0, 6, dt)
  }
}
