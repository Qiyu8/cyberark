import * as T from '../vendor/three.module.min.js'

// Metres, seconds. Cell centres store elevation; u and w live on the positive
// x and z faces. The 2D gravity waves ride on a deeper, slow tidal circulation.
const nx = 160,
  nz = 96,
  size = nx * nz,
  cell = 0.375
const x0 = -22,
  z0 = -22,
  step = 1 / 32
const clamp = T.MathUtils.clamp

export function createWaveField() {
  const h = new Float32Array(size),
    u = new Float32Array(size),
    w = new Float32Array(size)
  const damping = new Float32Array(size)
  const pixels = new Uint8Array(size * 4)
  let remaining = 0,
    elapsed = 0
  for (let j = 0; j < nz; j++)
    for (let i = 0; i < nx; i++) {
      const margin = Math.min(i, nx - 1 - i, j, nz - 1 - j)
      damping[i + j * nx] = 0.991 - 0.22 * Math.max(0, 1 - margin / 12) ** 2
    }

  // A horizontal force leaves a trailing wake. A radial force from vertical
  // entry displaces water in a ring without adding fluid to the grid.
  function disturb(x, z, vx, vz, radial) {
    const cx = (x - x0) / cell,
      cz = (z - z0) / cell
    for (let j = Math.max(1, Math.floor(cz) - 4); j <= Math.min(nz - 2, Math.ceil(cz) + 4); j++)
      for (let i = Math.max(1, Math.floor(cx) - 4); i <= Math.min(nx - 2, Math.ceil(cx) + 4); i++) {
        const k = i + j * nx,
          a = i - cx,
          b = j - cz
        u[k] += Math.exp(-0.48 * ((a + 0.5) ** 2 + b * b)) * (vx + radial * (a + 0.5))
        w[k] += Math.exp(-0.48 * (a * a + (b + 0.5) ** 2)) * (vz + radial * (b + 0.5))
      }
  }

  function integrate() {
    elapsed += step
    // CFL sqrt(gH) * dt / dx = .26, below the two-dimensional limit .707.
    const gradient = (9.81 * step) / cell
    for (let k = nx; k < size - nx; k++) {
      u[k] = (u[k] + gradient * (h[k] - h[k + 1])) * damping[k]
      w[k] = (w[k] + gradient * (h[k] - h[k + nx])) * damping[k]
    }
    const flux = step / cell
    for (let k = nx; k < size - nx; k++)
      h[k] = (h[k] + flux * (u[k - 1] - u[k] + w[k - nx] - w[k])) * damping[k]
  }

  function encode() {
    for (let k = nx; k < size - nx; k++) {
      const dx = h[k + 1] - h[k - 1],
        dz = h[k + nx] - h[k - nx]
      pixels[4 * k] = clamp(128 + dx * 465, 0, 255)
      pixels[4 * k + 1] = clamp(128 + dz * 465, 0, 255)
      pixels[4 * k + 2] = clamp(128 + h[k] * 400, 0, 255)
      pixels[4 * k + 3] = clamp((dx * dx + dz * dz) * 12500, 0, 255)
    }
  }
  encode()
  function advance(dt) {
    remaining += clamp(dt, 0, 0.16)
    if (remaining < step) return false
    while (remaining >= step) {
      integrate()
      remaining -= step
    }
    encode()
    return true
  }
  function sample(values, x, z) {
    const a = clamp((x - x0) / cell, 0, nx - 1.001),
      b = clamp((z - z0) / cell, 0, nz - 1.001)
    const i = Math.floor(a),
      j = Math.floor(b),
      k = i + j * nx
    return T.MathUtils.lerp(
      T.MathUtils.lerp(values[k], values[k + 1], a - i),
      T.MathUtils.lerp(values[k + nx], values[k + nx + 1], a - i),
      b - j,
    )
  }
  return {
    disturb,
    advance,
    pixels,
    height: (x, z) => sample(h, x, z),
    current(x, z) {
      const a = x * 0.23 + elapsed * 0.18,
        b = z * 0.31 + elapsed * 0.13
      // Rotated gradient of a stream function supplies a divergence-free tide.
      return {
        x: 0.09 + 0.16 * Math.sin(a) * Math.cos(b) + clamp(sample(u, x - cell * 0.5, z), -0.5, 0.5),
        z: -0.119 * Math.cos(a) * Math.sin(b) + clamp(sample(w, x, z - cell * 0.5), -0.5, 0.5),
      }
    },
  }
}

const wind = `
  uniform float clock;
  uniform sampler2D wake;
  vec4 fieldAt(vec2 p){
    vec2 tc=((p-vec2(${x0}.0,${z0}.0))/${cell}+.5)/vec2(${nx}.0,${nz}.0);
    vec4 f=texture2D(wake,clamp(tc,vec2(.025),vec2(.975)));
    f.xyz-=vec3(128./255.);
    return f;
  }
  // Wind bands use the deep-water dispersion relation omega^2 = g k.
  vec4 windAt(vec2 p){
    vec4 k=vec4(1.1,1.94,3.67,6.32);
    vec4 kx=k*vec4(.94,.64,-.82,.3),kz=k*vec4(.342,-.768,.572,.954);
    vec4 phase=p.x*kx+p.y*kz-clock*sqrt(k*9.81);
    vec4 amp=vec4(.064,.039,.019,.009);
    vec4 slopes=amp*cos(phase);
    vec4 f=fieldAt(p);
    return vec4(dot(kx,slopes)+f.x*.731,dot(kz,slopes)+f.y*.731,dot(amp,sin(phase))+f.z*.6375,f.w);
  }
`

const waterVertex =
  wind +
  `
  varying vec3 wp;
  varying vec4 waves;
  void main(){
    wp=(modelMatrix*vec4(position,1.)).xyz;
    waves=windAt(wp.xz);
    wp.y+=waves.z;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }
`
const hazeShader = `
  uniform vec3 haze;
  vec3 waterHaze(vec3 r){

    float shallows=exp(-.144*max(0.,-cameraPosition.y));
    float sun=pow(max(0.,dot(r,vec3(.398,.887,-.233))),6.);
    vec3 col=haze*(.75+.4*smoothstep(-.75,.6,r.y));
    col+=vec3(.012,.32,.315)*(.15+.85*shallows)*smoothstep(.0,.84,r.y);
    col+=vec3(.35,.55,.52)*sun*shallows;
    if(cameraPosition.y>0.)col=mix(vec3(.81,.93,1.),vec3(.14,.49,.88),max(.0,r.y));
    return col;
  }
`
const waterFragment =
  hazeShader +
  `
  varying vec3 wp;
  varying vec4 waves;
  uniform float clock;
  const vec3 sun=vec3(.398,.887,-.233);
  vec3 sky(vec3 dir){
    float c=max(0.,dot(dir,sun));
    return mix(vec3(.79,.95,1.),vec3(.15,.56,.91),clamp(dir.y,0.,1.))
      + vec3(1.,.94,.8)*(.58*pow(c,20.)+3.*pow(c,700.));
  }
  void main(){
    vec3 eye=wp-cameraPosition;
    float distanceToEye=length(eye);
    eye/=max(.001,distanceToEye);
    vec2 p=wp.xz+.3*waves.xy;
    vec2 m=vec2(p.x*.74+p.y*.66,p.x*.66-p.y*.74);
    vec2 micro=sin(m*10.+clock*2.7+sin(p.yx*5.-clock*1.7))
      +.61*sin(p.yx*19.+m*11.-clock*3.4)+.36*sin(p*37.+clock*4.7);
    vec2 slope=waves.xy+.036*micro*exp(-.065*distanceToEye);
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 col;
    if(cameraPosition.y<wp.y){
      // At the edge of Snell's window, the underside is a mirror.
      float cosI=clamp(dot(eye,N),.0,1.);
      vec3 ray=refract(eye,-N,1.333);
      vec3 R=reflect(eye,N);
      float transmission=smoothstep(.64,.70,cosI)*(1.-.86*pow(1.-max(0.,ray.y),5.));
      vec3 bounce=mix(vec3(.003,.049,.08),vec3(.04,.47,.443),smoothstep(-.6,.16,R.y));
      bounce+=vec3(.22,.54,.44)*pow(max(.0,dot(R,sun)),6.);
      col=mix(bounce,sky(ray)*vec3(.48,.95,.92),transmission);
      col+=waves.w*vec3(.14,.18,.17);
      col=mix(haze,col,exp(-distanceToEye*vec3(.13,.053,.049)));
    }else{
      vec3 R=reflect(eye,N);
      float fresnel=.021+.979*pow(1.-clamp(-dot(eye,N),0.,1.),5.);
      col=mix(vec3(.014,.21,.27),sky(R),fresnel);
      col+=vec3(.9,.95,.89)*waves.w*.83;
    }
    col=mix(col,waterHaze(eye),smoothstep(10.,26.,distanceToEye));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

const horizonFragment =
  hazeShader +
  `
  varying vec3 ray;
  void main(){
    vec3 col=waterHaze(normalize(ray));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Each shaft is a plane through the local sun ray with its width rotated to
// face the observer. Ordinary depth testing clips beams passing behind rocks.
const shaftVertex =
  wind +
  `
  attribute vec4 beam;
  varying vec3 uvDepth;
  varying float brightness;
  void main(){
    vec3 ray=vec3(-.449,-1.,.263);
    float d=(.5-position.y)*22.;
    vec2 xz=beam.xy+.42*sin(clock*.28+beam.yx);
    vec3 start=vec3(xz.x,0.,xz.y);
    vec3 axis=normalize(cross(ray,cameraPosition-start)+vec3(.0001));
    vec3 p=start+d*ray+axis*position.x*beam.z*(1.+d*.105);
    vec4 f=windAt(xz);
    uvDepth=vec3(position.x+.5,d,beam.w);
    brightness=clamp(.54+f.x*1.9-f.y*.68,.12,1.)*exp(-length(p-cameraPosition)*.048);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }
`
const shaftFragment = `
  uniform float clock;
  varying vec3 uvDepth;
  varying float brightness;
  void main(){
    float u=uvDepth.x,d=uvDepth.y;
    float fade=pow(max(0.,sin(u*3.14159)),2.)*exp(-.148*d)*smoothstep(0.,.4,d);
    float f=sin(uvDepth.z+u*19.+clock*.44)+.53*sin(u*37.-clock*.58);
    gl_FragColor=vec4(.42,.92,.91,fade*brightness*(.19+.053*f));
  }
`

function shafts() {
  const plane = new T.PlaneGeometry(1, 1, 1, 5)
  const geometry = new T.InstancedBufferGeometry().copy(plane)
  plane.dispose()
  const data = []
  for (let i = 0; i < 116; i++)
    data.push(
      -21 + ((i * 23.757) % 68),
      -27 + ((i * 11.149) % 40),
      0.59 + 2.89 * Math.sin(i * 33) ** 2,
      i * 0.73,
    )
  geometry.setAttribute('beam', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  geometry.instanceCount = data.length / 4
  return geometry
}

export function createDiveFluid(scene) {
  const wave = createWaveField()
  const wake = new T.DataTexture(wave.pixels, nx, nz, T.RGBAFormat, T.UnsignedByteType)
  wake.minFilter = wake.magFilter = T.LinearFilter
  wake.needsUpdate = true
  const uniforms = { wake: { value: wake }, clock: { value: 0 }, haze: { value: new T.Color(0x086789) } }
  const objects = []
  function mesh(name, g, vertexShader, fragmentShader, options = {}) {
    const obj = new T.Mesh(g, new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, ...options }))
    obj.name = name
    obj.frustumCulled = false
    scene.add(obj)
    objects.push(obj)
    return obj
  }
  const ocean = mesh(
    'Wind waves and diver wake',
    new T.PlaneGeometry(106, 84, 240, 192).rotateX(-Math.PI / 2),
    waterVertex,
    waterFragment,
    { side: T.DoubleSide },
  )
  ocean.position.set(7, 0, -4)
  const horizon = mesh(
    'Pelagic scattering',
    new T.SphereGeometry(1, 18, 10),
    `
    varying vec3 ray;
    void main(){
      ray=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    horizonFragment,
    { side: T.BackSide, depthWrite: false },
  )
  horizon.renderOrder = -100
  const beams = mesh('Refracted shafts', shafts(), shaftVertex, shaftFragment, {
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    forceSinglePass: true,
  })
  beams.renderOrder = 2
  const points = new T.BufferGeometry(),
    xyz = []
  for (let i = 0; i < 1750; i++)
    xyz.push(-24 + ((i * 29.631) % 64), -0.14 - ((i * 11.693) % 22), -25 + ((i * 19.031) % 41))
  points.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  const dust = new T.Points(
    points,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
      uniform float clock;
      varying float opacity;
      void main(){
        vec3 p=position;
        p.xz+=.46*sin(vec2(.37,.54)*clock+p.zx*.75);
        p.y+=.18*sin(clock*.53+p.x);
        vec4 v=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*v;
        opacity=exp(-.14*length(v.xyz))*(.3+.27*sin(clock+p.x))*smoothstep(.1,1.,-p.y);
        gl_PointSize=clamp(11./max(.1,-v.z),1.2,5.);
      }`,
      fragmentShader: `
      varying float opacity;
      void main(){gl_FragColor=vec4(.62,.98,1.,opacity*(1.-smoothstep(.09,.49,length(gl_PointCoord-.5))));}
    `,
    }),
  )
  dust.name = 'Marine snow'
  dust.frustumCulled = false
  scene.add(dust)
  objects.push(dust)

  const previous = new T.Vector3()
  let started = false
  function update(dt, time, p, camera) {
    uniforms.clock.value = time
    if (scene.fog) uniforms.haze.value.copy(scene.fog.color)
    horizon.position.copy(camera.position)
    horizon.scale.setScalar(camera.far * 0.93)
    if (started && dt > 0 && p.y > -3) {
      const dx = p.x - previous.x,
        dy = p.y - previous.y,
        dz = p.z - previous.z
      const amount = Math.exp(Math.min(p.y + 0.36, 0) * 1.53)
      if (Math.hypot(dx, dy, dz) < 2)
        wave.disturb(p.x, p.z, dx * 0.95 * amount, dz * 0.95 * amount, Math.abs(dy) * 1.7 * amount)
    }
    previous.copy(p)
    started = true
    if (wave.advance(dt)) wake.needsUpdate = true
  }
  return {
    update,
    current: wave.current,
    dispose() {
      for (const o of objects) {
        o.removeFromParent()
        o.geometry.dispose()
        o.material.dispose()
      }
      wake.dispose()
    },
  }
}
