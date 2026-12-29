// Adapted from handcraft-3d-studio/templates/storybook/popup-book.js (MIT).
import * as THREE from '../../vendor/three.module.min.js'
export const HALF_W = 7.9,
  BOOK_D = 9.02
export function makeFlexPageGeo() {
  const geo = new THREE.PlaneGeometry(HALF_W, BOOK_D, 28, 8)
  geo.rotateX(-Math.PI / 2)
  geo.translate(HALF_W * 0.5, 0, 0)
  geo.userData.basePos = Float32Array.from(geo.attributes.position.array)
  return geo
}

export function deformFlexPage(geo, turnT, dir = 1) {
  const pos = geo.attributes.position
  const base = geo.userData.basePos
  const archAmp = Math.sin(turnT * Math.PI) * 1.45
  const angle = dir === 1 ? turnT * Math.PI : (1 - turnT) * Math.PI
  const cosA = Math.cos(angle)
  const sinA = Math.sin(angle)

  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3]
    const bz = base[i * 3 + 2]
    const u = bx / HALF_W
    const localY = Math.sin(u * Math.PI) * archAmp + u * u * Math.sin(turnT * Math.PI) * 0.38
    const rx = bx * cosA - localY * sinA
    const ry = bx * sinA + localY * cosA
    pos.setXYZ(i, rx, ry + 0.045, bz)
  }
  pos.needsUpdate = true
  geo.computeVertexNormals()
}
