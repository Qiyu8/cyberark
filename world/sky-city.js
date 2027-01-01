import * as T from '../vendor/three.module.min.js'

const tau = 2 * Math.PI
const gold = 0xe5ad54,
  pearl = 0xffedcf,
  slate = 0x394370
const horizontal = [Math.PI / 2, 0, 0]

// The sky is drawn at infinity. Intersect the view ray with the orbital plane
// so that the near half of each ring passes in front of the planet.
export const skyFragment = `
uniform vec3 eye,weather;
varying vec3 p;
float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
float noise(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
             mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
}
void main(){
  vec3 v=normalize(p), sun=normalize(vec3(-.39,.205,-1.));
  float d=max(dot(v,sun),0.);
  vec3 c=mix(vec3(1.,.51,.33),vec3(.085,.27,.67),smoothstep(-.06,.22,v.y));
  c=mix(c,vec3(.022,.029,.19),smoothstep(.13,.43,v.y));
  c+=vec3(1.,.51,.17)*(.46*pow(d,12.)+1.15*pow(d,230.)+2.*smoothstep(.9991,.99935,d));
  vec2 uv=v.xz/max(.08,v.y+.15);
  float n=noise(uv*2.)+.5*noise(uv*5.)+.23*noise(uv*11.)+.12*noise(uv*26.);
  c=mix(c,vec3(1.,.78,.74),.44*smoothstep(.95,1.47,n)*smoothstep(-.05,.09,v.y));
  vec2 st=uv*70.;
  c+=smoothstep(.07,.27,v.y)*step(.978,hash(floor(st)))*(1.-smoothstep(.0,.16,length(fract(st)-.5)));
  if(v.z<-.48){
    vec2 q=v.xy/-v.z-vec2(.43,.222);
    q=mat2(.94,-.34,.34,.94)*q;
    float r=length(q)/.096;
    c+=vec3(.38,.22,.54)*exp(-abs(r-1.)*6.);
    if(r<1.){
      vec3 normal=vec3(q/.096,sqrt(1.-r*r));
      float band=noise(vec2(q.x*12.,q.y*105.));
      c=mix(vec3(.14,.065,.35),vec3(1.,.59,.45),smoothstep(-.55,.97,dot(normal,vec3(-.78,.58,.22))+band*.2));
      c+=vec3(.56,.53,.72)*pow(r,10.);
    }
    float a=length(q*vec2(1.,4.6));
    if(r>=1. || q.y<0.){
      float rings=smoothstep(.114,.116,a)*(1.-smoothstep(.15,.152,a));
      rings*=.66+.23*sin(a*1100.)+.11*cos(a*370.);
      rings+=.74*(1.-smoothstep(.0004,.0016,abs(a-.163)));
      c=mix(c,vec3(1.,.83,.63),rings);
    }
  }
  if(v.y<0.){
    // Project two sheets of sunlit mist below the flight path.
    vec2 pos=(eye.xz+v.xz*(eye.y+6.)/max(.025,-v.y))*.042;
    float m=noise(pos)+.55*noise(pos*2.3)+.29*noise(pos*5.1)+.15*noise(pos*12.3);
    vec3 cloud=mix(vec3(.23,.21,.52),vec3(.92,.64,.72),smoothstep(.34,1.18,m));
    cloud=mix(cloud,vec3(1.,.88,.78),smoothstep(.96,1.54,m));
    c=mix(c,cloud,smoothstep(.024,.23,-v.y));
  }
  c=mix(c,c*vec3(.68,1.,1.32),weather.y);
  c=mix(c,c*vec3(.055,.105,.29)+vec3(.01,.01,.06),weather.x);
  c=mix(c,vec3(.28,.34,.43),weather.z*.52);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`

export function buildCitadels(k, batch) {
  const { rod, cone, gem, box, stone, geom } = k
  const ring = geom(new T.TorusGeometry(1, 0.035, 4, 16))
  const { shape: f, line } = batch
  const roof = geom(
    new T.LatheGeometry(
      [
        [1.18, 0],
        [1.21, 0.055],
        [0.88, 0.17],
        [0.56, 0.36],
        [0.27, 0.63],
        [0.06, 1],
        [0, 1],
      ].map(([x, y]) => new T.Vector2(x, y)),
      16,
    ),
  )
  const arch = geom(new T.TorusGeometry(1, 0.09, 6, 24, Math.PI))
  function tower(x, y, z, w, h, paint) {
    const top = y + h
    f(rod, pearl, x, y + h / 2, z, w, h, w)
    for (const [dy, r, c] of [
      [-0.26, 1.08, gold],
      [-0.22, 1.04, slate],
      [-0.04, 1.12, gold],
      [0, 1.2, slate],
    ]) {
      f(rod, c, x, top + dy * h, z, w * r, 0.18 * w, w * r)
    }
    f(roof, paint, x, top, z, w, w * 2.65, w)
    for (const [dy, r] of [
      [0.14, 1.2],
      [0.93, 0.58],
      [1.7, 0.274],
    ]) {
      f(ring, gold, x, top + w * dy, z, r * w, r * w, r * w, false, horizontal)
    }
    f(cone, gold, x, top + w * 2.94, z, 0.16 * w, w * 1.5, 0.16 * w)
    f(gem, 0xffe990, x, top + w * 3.58, z, w * 0.12, w * 0.32, w * 0.12, true)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6,
        u = Math.sin(a) * w,
        v = Math.cos(a) * w
      const panel = (color, r, dy, width, height, lit = false) =>
        f(box, color, x + u * r, y + h * dy, z + v * r, w * width, h * height, 0.07 * w, lit, [0, a, 0])
      panel(slate, 1, 0.876, 0.6, 0.17)
      panel(0xffbf58, 1.04, 0.866, 0.19, 0.117, true)
      panel(0xbda9ac, 1, 0.365, 0.24, 0.69)
      panel(slate, 1.04, 0.52, 0.14, 0.25)
      panel(0xffcb71, 1.08, 0.52, 0.062, 0.22, true)
    }
  }
  function district(x, y, z, s, paint) {
    f(cone, slate, x, y - 7 * s, z, 9 * s, 14 * s, 9 * s, false, [Math.PI, 0, 0])
    for (let i = 0; i < 13; i++) {
      const a = (i * tau) / 13
      f(
        stone,
        i % 2 ? 0x514776 : 0x736490,
        x + 6 * s * Math.cos(a),
        y - 4 * s,
        z + 6 * s * Math.sin(a),
        2.6 * s,
        (4 + (i % 4)) * s,
        2.6 * s,
      )
    }
    for (const [dy, r, c] of [
      [-1.4, 8, slate],
      [-0.8, 8.6, gold],
      [-0.35, 9, pearl],
      [0, 8.5, 0x428e82],
    ]) {
      f(rod, c, x, y + dy * s, z, r * s, 0.65 * s, r * s)
    }
    tower(x, y, z, 2.55 * s, 14 * s, paint)
    for (let i = 0; i < 7; i++) {
      const a = (i * tau) / 7
      tower(
        x + 5.6 * s * Math.sin(a),
        y,
        z + 5.6 * s * Math.cos(a),
        s * (1.1 + 0.3 * (i % 3)),
        s * (4 + ((i * 5) % 8)),
        paint,
      )
    }
  }
  function bridge(x, y, z, count, span) {
    const end = x + span * count
    for (const h of [0, 1.25]) line(gold, new T.Vector3(x, y + h, z), new T.Vector3(end, y + h, z), 0.12)
    f(box, pearl, (x + end) / 2, y - 0.45, z, end - x, 0.8, 1.6)
    for (let i = 0; i <= count; i++) {
      const u = x + span * i
      if (i < count) f(arch, pearl, u + span / 2, y - span * 0.56, z, span * 0.5, span * 0.5, span * 0.95)
      f(rod, pearl, u, y - span * 0.32, z, 0.65, span * 0.62, 0.65)
      f(cone, slate, u, y - span * 0.85, z, 0.94, span * 0.49, 0.94, false, [Math.PI, 0, 0])
      f(gem, gold, u, y + 1, z, 0.34, 1.46, 0.34)
    }
  }
  for (const side of [-1, 1]) {
    // Keep the eastern skyline clear of the diagonal flight to the starship.
    const z = side < 0 ? -46 : -59
    const x = side < 0 ? -21 : 26
    district(x, 12, z, side < 0 ? 1.24 : 1, side < 0 ? 0x197997 : 0x5846a2)
    district(x + side * 45, 13, z, 0.83, 0x327597)
    bridge(side < 0 ? x - 45 : x, 12, z, 5, 9)
    district(side * 94, 10, 38, 1.3, 0x256787)
    district(side * 23, 14, 95, 1.17, 0x345e9d)
  }
  bridge(-23, 14, 95, 5, 9.2)
  return tower
}

export function waterfalls(scene, k, sites) {
  const clock = { value: 0 }
  const material = k.mat(
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
      varying vec2 flow;
      void main(){
        flow=uv;
        vec3 p=position;
        p.z+=.94*(1.-pow(uv.y,18.));
        p.x*=1.+.25*(1.-uv.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
      fragmentShader: `
      uniform float clock;
      varying vec2 flow;
      void main(){
        float y=flow.y;
        float x=flow.x+.009*sin(y*13.+clock*2.);
        float ribbon=.5+.5*sin(94.*x+sin(x*33.)*6.+y*3.);
        float foam=smoothstep(.65,1.,sin(y*24.+clock*6.+floor(x*39.)*87.));
        float alpha=smoothstep(.0,.14,min(x,1.-x))*smoothstep(.08,.63,y+.12*ribbon);
        vec3 c=mix(vec3(.024,.52,.95),vec3(.85,1.,1.),.38*ribbon+.38*foam+.24*pow(y,14.));
        gl_FragColor=vec4(c,alpha*(.64+.32*ribbon));
        #include <colorspace_fragment>
      }`,
    }),
  )
  const sheet = k.geom(new T.PlaneGeometry(1, 1, 1, 40))
  sites.slice(0, 3).forEach(({ xyz: [x, y, z] }, i) => {
    for (const side of i === 1 ? [-1, 1] : [-1]) {
      const stream = new T.Mesh(sheet, material)
      const height = y + 6
      stream.position.set(x + side * 3.4, y - 4.58 - height / 2, z + 7.7)
      stream.scale.set(i === 1 ? 3.1 : 2.25, height, 1)
      scene.add(stream)
    }
  })
  return (t) => {
    clock.value = t
  }
}
