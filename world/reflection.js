import * as T from '../vendor/three.module.min.js'
import { noiseMap } from './surfaces.js'

const seaLevel = -1.78
const vertexShader = `
  uniform mat4 mirrorVP;
  varying vec3 world;
  varying vec4 reflected;
  void main(){
    vec4 p = modelMatrix * vec4(position, 1.);
    world = p.xyz;
    reflected = mirrorVP * p;
    gl_Position = projectionMatrix * viewMatrix * p;
  }
`

// The main sky and ocean use display-space color. Geometry in the mirror
// target is linear, so convert it before blending it with the surface.
const fragmentShader = `
  uniform float time, strength;
  uniform sampler2D grit, mirrorMap;
  uniform vec2 coast;
  uniform vec3 horizon, ocean;
  varying vec3 world;
  varying vec4 reflected;

  float shoreDistance(vec2 q){
    float d = min(length(q+vec2(0.,4.))-15.,
        min(length(q-vec2(0.,8.))-7.7,length(q-vec2(0.,14.))-6.6));
    if(coast.x > 0.) {
      // Recover the nearest terrace edge and approximate the waterline
      // of the sloping coast built in terraces.js, including the bridge gap.
      vec2 edge = clamp(q,vec2(-coast.x,38.),coast);
      vec2 outward = q-edge;
      float distanceToEdge = length(outward);
      vec2 axis = outward / max(.0001,distanceToEdge);
      float phase = dot(edge,vec2(.067,.043))+dot(axis,vec2(1.57,.46));
      float width = 14.+6.*sin(phase)+3.*cos(phase*2.6)+1.7*sin(phase*7.);
      if(edge.y==38.) width*=smoothstep(3.,38.,abs(edge.x));
      d=min(d,distanceToEdge-.89*width);
    }
    return d;
  }

  void main(){
    vec2 q = world.xz;
    float d = shoreDistance(q);
    float t = time;
    float altitude = smoothstep(60.,200.,cameraPosition.y);
    vec3 eye = normalize(cameraPosition-world);
    float grazing = 1.-clamp(eye.y,0.,1.);
    float range = length(cameraPosition.xz-q);
    vec2 a = texture2D(grit,q*vec2(.0019,.0057)+t*vec2(.00072,-.0014)).rg-.5;
    vec2 b = texture2D(grit,(q.yx+.18*a)*vec2(.015,.0049)+t*vec2(.0021,.00081)).gb-.5;
    vec2 c = texture2D(grit,(q+.08*b)*vec2(.011,.041)-t*vec2(.003,.004)).br-.5;
    vec2 waves = a + .53*b + .24*c;
    vec2 roll = vec2(sin(.87*q.x+1.2*q.y+t),sin(3.4*q.y+.55*q.x-1.6*t+a.x));
    vec2 slope = waves + .17*roll;
    vec3 normal = normalize(vec3(slope.x*.16,1.,slope.y*.22));
    vec3 skyRay = reflect(-eye,normal);

    float shallows = smoothstep(.2,22.,d+.96*a.x+.49*roll.y);
    vec3 lagoon = mix(vec3(.13,.76,.69), ocean, .23);
    vec3 color = mix(lagoon,ocean,shallows);
    color += .052*waves.y + .024*roll.x + .047*sin(.25*q.x+.19*q.y+.2*t);
    color += .078*(1.-shallows)*smoothstep(.25,.6,waves.x);
    float fresnel = .085+.79*pow(grazing,2.65);
    vec3 reflection = horizon;
    if(strength>0. && reflected.w>.001){
      vec2 uv=.5+.5*reflected.xy/reflected.w;
      uv+=vec2(.011,.031)*slope*mix(1.,.4,smoothstep(5.,50.,range));
      vec2 border=min(uv,1.-uv);
      float inside=smoothstep(0.,.047,min(border.x,border.y));
      vec3 mirrored=texture2D(mirrorMap,clamp(uv,.001,.999)).rgb;
      reflection=mix(horizon,pow(max(mirrored,vec3(0.)),vec3(.455)),strength*inside);
      fresnel+=.17*strength*inside*(1.-grazing);
    }
    color=mix(color,reflection,fresnel);
    float light=max(dot(skyRay,normalize(vec3(-.52,.37,-1.))),0.);
    color+=vec3(1.,.87,.63)*(.23*pow(light,19.)+.81*pow(light,520.));
    color+=vec3(.74,.93,1.)*.64*smoothstep(.69,.98,slope.x+.41*c.y);

    // Successive breakers run inland; wind breaks their crests into streaks.
    float depth=d+.36*waves.x+.22*sin(q.x*1.8+q.y*.46);
    float crest=abs(fract((depth+.66*t+.16*a.y)/2.6)-.5);
    float foam=(1.-smoothstep(.01,.123,crest))*smoothstep(.6,2.1,d)*(1.-smoothstep(3.,6.,d));
    color=mix(color,vec3(.87,1.,.98),foam*clamp(.67+.76*b.y,0.,1.));
    color=mix(color,horizon,smoothstep(42.,145.,range)*(1.-altitude));
    color=mix(color,ocean,altitude*.89);
    gl_FragColor=vec4(color,1.);
  }
`

export function createWater(scene, renderer, horizon, ocean, clock) {
  const mirror = new T.PerspectiveCamera()
  const target = new T.WebGLRenderTarget(1, 1)
  target.texture.name = 'Island sea reflection'
  const mirrorVP = new T.Matrix4()
  const coast = new T.Vector2()
  const strength = { value: 0 }
  const sea = new T.Mesh(
    new T.PlaneGeometry(3200, 3200),
    new T.ShaderMaterial({
      uniforms: {
        time: clock,
        horizon,
        ocean,
        strength,
        grit: { value: noiseMap() },
        coast: { value: coast },
        mirrorMap: { value: target.texture },
        mirrorVP: { value: mirrorVP },
      },
      vertexShader,
      fragmentShader,
    }),
  )
  sea.rotation.x = -Math.PI / 2
  sea.position.y = seaLevel
  scene.add(sea)

  const direction = new T.Vector3(),
    size = new T.Vector2(),
    previousEye = new T.Vector3()
  const previousRotation = new T.Quaternion()
  const normal = new T.Vector3(0, 1, 0),
    waterPlane = new T.Plane()
  const clip = new T.Vector4(),
    corner = new T.Vector4()
  let last = -Infinity,
    lastRegion

  function update(camera, p, region) {
    sea.position.set(p.x, seaLevel, p.z)
    coast.set(region ? region.width / 2 : 0, region?.end || 0)
    const eye = camera.position
    const inland = region ? Math.min(coast.x - Math.abs(eye.x), eye.z - 38, coast.y - eye.z) : 0
    if (!camera.isPerspectiveCamera || eye.y <= seaLevel || inland > 48) {
      strength.value = 0
      last = -Infinity
      return
    }
    camera.getWorldDirection(direction)
    // At a steep downward angle the surface mostly transmits light.
    strength.value =
      (1 - T.MathUtils.smoothstep(-direction.y, 0.6, 0.953)) * (1 - T.MathUtils.smoothstep(inland, 24, 48))
    if (strength.value < 0.01) {
      strength.value = 0
      last = -Infinity
      return
    }

    renderer.getDrawingBufferSize(size)
    const compact = size.x < 800 || camera.aspect < 1
    const moving =
      eye.distanceToSquared(previousEye) > 0.0025 ||
      1 - Math.abs(previousRotation.dot(camera.quaternion)) > 0.000002
    const rate = moving ? (compact ? 15 : 24) : 7
    if (region === lastRegion && clock.value >= last && clock.value - last < 1 / rate) return

    const scale = Math.min(0.53, (compact ? 392 : 704) / Math.max(size.x, size.y))
    target.setSize(Math.max(1, Math.round(size.x * scale)), Math.max(1, Math.round(size.y * scale)))
    mirror.position.copy(eye)
    mirror.position.y = 2 * seaLevel - eye.y
    mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(normal)
    mirror.lookAt(direction.reflect(normal).add(mirror.position))
    mirror.updateMatrixWorld()
    mirror.projectionMatrix.copy(camera.projectionMatrix)

    // Replace the near clip plane with the sea in mirror eye space. This
    // excludes submerged rock bases and the underside of the terrain.
    waterPlane.set(normal, -seaLevel).applyMatrix4(mirror.matrixWorldInverse)
    clip.copy(waterPlane.normal)
    clip.w = waterPlane.constant
    corner
      .set(Math.sign(clip.x) || 1, Math.sign(clip.y) || 1, 1, 1)
      .applyMatrix4(camera.projectionMatrixInverse)
    clip.multiplyScalar(2 / clip.dot(corner))
    const m = mirror.projectionMatrix.elements
    m[2] = clip.x
    m[6] = clip.y
    m[10] = clip.z + 1
    m[14] = clip.w
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert()
    mirrorVP.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse)

    const saved = renderer.getRenderTarget()
    const autoShadow = renderer.shadowMap.autoUpdate
    const visible = sea.visible
    try {
      renderer.shadowMap.autoUpdate = false
      sea.visible = false
      renderer.setRenderTarget(target)
      renderer.render(scene, mirror)
      last = clock.value
      lastRegion = region
      previousEye.copy(eye)
      previousRotation.copy(camera.quaternion)
    } finally {
      renderer.setRenderTarget(saved)
      sea.visible = visible
      renderer.shadowMap.autoUpdate = autoShadow
    }
  }
  return {
    sea,
    update,
    dispose() {
      scene.remove(sea)
      sea.geometry.dispose()
      sea.material.dispose()
      target.dispose()
    },
  }
}
