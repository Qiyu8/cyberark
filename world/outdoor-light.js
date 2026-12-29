import * as T from '../vendor/three.module.min.js'
import { wind, noiseMap } from './surfaces.js'

// Sample the same moving cloud field on masonry, the town paths and the headlands.
// Shared uniforms let weather change without recompiling or duplicating materials.
const exposure = { value: 1 }
const night = { value: 0 }
export function updateOutdoorLight(darkness, overcast) {
  night.value = darkness
  exposure.value = (1 - darkness) * (1 - 0.8 * overcast)
}
export function passingClouds(material) {
  const prepare = material.onBeforeCompile
  const key = material.customProgramCacheKey()
  material.customProgramCacheKey = () => key + ':cloud-canopy'
  material.onBeforeCompile = (s, renderer) => {
    prepare.call(material, s, renderer)
    s.uniforms.cloudNoise = { value: noiseMap() }
    s.uniforms.cloudTime = wind
    s.uniforms.dayStrength = exposure
    s.vertexShader =
      'varying float passingShade; uniform float cloudTime; uniform sampler2D cloudNoise;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
        vec4 posCloud = vec4(transformed,1.);
        #ifdef USE_INSTANCING
        posCloud=instanceMatrix*posCloud;
        #endif
        vec3 cloudWorld=(modelMatrix*posCloud).xyz;
        vec2 uvShadow=(cloudWorld.xz+cloudWorld.y*vec2(.7,-.48)+cloudTime*vec2(.86,-.37))/16.;
        float skyCover=texture2D(cloudNoise,(uvShadow+.5)/512.).r;
        float wisps=texture2D(cloudNoise,(uvShadow*2.65+.5)/512.).g;
        passingShade=smoothstep(.32,.74,.74*skyCover+.26*wisps);
        #include <project_vertex>`,
      )
    s.fragmentShader =
      'varying float passingShade; uniform float dayStrength;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        outgoingLight*=mix(vec3(1.),mix(vec3(1.065,1.035,1.),vec3(.70,.80,.91),passingShade),dayStrength);
        #include <opaque_fragment>`,
      )
  }
}

// Only the warm panes and sconces in the close detail batch emit light after dusk.
export function windowLights(material) {
  material.onBeforeCompile = (s) => {
    s.uniforms.duskGlow = night
    s.fragmentShader =
      'uniform float duskGlow;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      float pane=1.-smoothstep(.004,.026,distance(diffuseColor.rgb,vec3(1.,.70838,.20864)));
      float aqua=1.-smoothstep(.004,.026,distance(diffuseColor.rgb,vec3(.1441,.5841,.5647)));
      outgoingLight+=duskGlow*(pane*vec3(1.,.53,.12)+aqua*vec3(.13,.72,.63));
      #include <opaque_fragment>`,
      )
  }
}

export function meadowActive({ weather, overcast }, altitude, overview) {
  return !overview && altitude < 4 && overcast < 0.7 && weather !== 'snow' && weather !== 'rain'
}

// Single draw call for the lepidoptera. Trails follow the two flowering verges;
// color and wingbeats fade into firefly lights at dusk.
export function butterflies() {
  const body = new T.BufferGeometry()
  const vertices = [],
    tint = []
  const colors = [0xffb438, 0x59cdff, 0xff9468, 0xfdf3cf]
  for (let i = 0; i < 18; i++) {
    const paint = new T.Color(colors[i % colors.length])
    for (const side of [-1, 1]) {
      const fan = [
        [0, 0, 0.04],
        [0.108, 0, 0.108],
        [0.144, 0, 0.06],
        [0.098, 0, -0.004],
        [0.093, 0, -0.053],
        [0.055, 0, -0.084],
        [0, 0, -0.028],
      ]
      for (let j = 1; j < fan.length - 1; j++)
        for (const k of [0, j, j + 1]) {
          const [x, , z] = fan[k]
          vertices.push(x * side, i, z)
          const f = k === 0 || k === 2 || k === 5 ? 0.17 : 1
          tint.push(paint.r * f, paint.g * f, paint.b * f)
        }
    }
  }
  body.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  body.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { clock: wind, dusk: night },
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `
      uniform float clock,dusk;
      varying vec3 shade;
      void main(){
        float i=position.y,t=clock*(.69+.21*sin(i)),s=i*53.17;
        float flap=sin(27.*clock+s)*1.08;
        vec3 local=vec3(position.x*cos(flap),abs(position.x)*sin(flap),position.z);
        local*=1.-.68*dusk;
        float a=t+s;
        local.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*local.xz;
        vec3 pos=vec3((mod(i,2.)*2.-1.)*(2.18+.96*sin(a)),.78+.24*sin(t*3.+s)+.21*cos(a),mod(i*7.1,24.)-12.+1.54*cos(a));
        shade=mix(color*1.35,vec3(1.35,.94,.21)*(.8+.34*cos(s+t*3.)),dusk);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(pos+local,1.);
      }`,
    fragmentShader: `
      varying vec3 shade;
      void main(){
        gl_FragColor=vec4(shade,1.);
        #include <colorspace_fragment>
      }`,
  })
  const swarm = new T.Mesh(body, mat)
  swarm.name = 'Meadow visitors'
  swarm.frustumCulled = false
  swarm.visible = false
  return swarm
}
