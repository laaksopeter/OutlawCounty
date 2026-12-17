import { lit } from './lamps.js'
import * as T from 'three'
import { rng } from './sim.js'
export { T }
export const PI = Math.PI
export function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
export function pixel(c, repeat = false) {
  const map = new T.CanvasTexture(c.canvas)
  map.magFilter = T.NearestFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.colorSpace = T.SRGBColorSpace
  if (repeat) map.wrapS = map.wrapT = T.RepeatWrapping
  return map
}
let material
const cache = new Map(),
  v = new T.Vector3(),
  e = new T.Euler(),
  matrix = new T.Matrix4(),
  normal = new T.Matrix3(),
  q = new T.Quaternion()
function shape(kind) {
  if (!cache.has(kind)) {
    let g =
      kind === 'b'
        ? new T.BoxGeometry()
        : kind === 'o'
          ? new T.IcosahedronGeometry(0.5, 0)
          : kind === 'egg'
            ? new T.DodecahedronGeometry(0.5, 0)
            : kind === 'ring'
              ? new T.TorusGeometry(0.46, 0.04, 5, 16)
              : kind === 'tip'
                ? new T.ConeGeometry(0.5, 1, 6)
                : new T.CylinderGeometry(0.5, 0.5, 1, kind)
    if (g.index) g = g.toNonIndexed()
    cache.set(kind, g.attributes)
  }
  return cache.get(kind)
}
function grain() {
  const c = canvas(64, 64),
    r = rng(10)
  for (let i = 0; i < 4096; i++) {
    const f = Math.floor(205 + 50 * r())
    c.fillStyle = 'rgb(' + [f, f, f] + ')'
    c.fillRect(i % 64, i >> 6, 1, 1)
  }
  return lit(new T.MeshLambertMaterial({ map: pixel(c, true), vertexColors: true, flatShading: true }))
}
// Bake static pieces into one vertex buffer per terrain cell or moving limb.
export class Batch {
  constructor() {
    this.p = []
    this.c = []
    this.uv = []
    this.n = []
  }
  add(shapeId, x, y, z, w, h, d, col, rx = 0, ry = 0, rz = 0) {
    const a = shape(shapeId),
      co = new T.Color(col)
    q.setFromEuler(e.set(rx, ry, rz, 'YXZ'))
    matrix
      .makeRotationFromQuaternion(q)
      .scale(v.set(w, h, d))
      .setPosition(x, y, z)
    normal.getNormalMatrix(matrix)
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(matrix)
      this.p.push(v.x, v.y, v.z)
      this.uv.push((v.x + v.z * 0.77) * 0.33, (v.y + v.z * 0.43) * 0.32)
      v.fromBufferAttribute(a.normal, i).applyMatrix3(normal).normalize()
      this.n.push(v.x, v.y, v.z)
      this.c.push(co.r, co.g, co.b)
    }
    return this
  }
  box(...args) {
    return this.add('b', ...args)
  }
  oval(...args) {
    return this.add('egg', ...args)
  }
  rock(...args) {
    return this.add('o', ...args)
  }
  cyl(...args) {
    return this.add(10, ...args)
  }
  rod(x, y, z, X, Y, Z, r, col, sides = 6) {
    const dx = X - x,
      dy = Y - y,
      dz = Z - z,
      len = Math.hypot(dx, dy, dz)
    if (len < 0.00001) return
    this.add(
      sides,
      (x + X) / 2,
      (y + Y) / 2,
      (z + Z) / 2,
      r,
      len,
      r,
      col,
      Math.acos(dy / len),
      Math.atan2(dx, dz),
    )
  }
  mesh(parent, x = 0, y = 0, z = 0, cast = true) {
    const g = new T.BufferGeometry()
    for (const [k, arr, size] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['uv', this.uv, 2],
      ['color', this.c, 3],
    ])
      g.setAttribute(k, new T.Float32BufferAttribute(arr, size))
    const m = new T.Mesh(g, (material ??= grain()))
    m.position.set(x, y, z)
    m.castShadow = cast
    m.receiveShadow = true
    parent.add(m)
    return m
  }
}
export function sign(parent, str, x, y, z, w, h, rot, col = '#38251e', ink = '#ffd898') {
  const c = canvas(320, Math.round((320 * h) / w)),
    H = c.canvas.height
  c.fillStyle = col
  c.fillRect(0, 0, 320, H)
  const weather = rng(Math.floor(h * 130 + w * 30))
  for (let i = 0; i < H * 2; i++) {
    c.fillStyle = weather() < 0.5 ? '#16081542' : '#ffdf8e37'
    c.fillRect(weather() * 320, weather() * H, 2 + weather() * 21, 1)
  }
  c.strokeStyle = ink
  c.lineWidth = 1.6
  c.strokeRect(4, 4, 312, H - 8)
  for (const x of [10, 310])
    for (const y of [9, H - 9]) {
      c.fillStyle = '#dba85e'
      c.fillRect(x - 1.5, y - 1.5, 3, 3)
    }
  c.fillStyle = ink
  c.shadowColor = '#28152296'
  c.shadowOffsetY = 2
  c.shadowOffsetX = 1
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font = Math.floor(H * 0.7) + 'px Rye, Georgia, serif'
  c.fillText(str, 160, H * 0.54, 291)
  const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: pixel(c) }))
  m.position.set(x, y, z)
  m.rotation.y = rot
  parent.add(m)
  return m
}
export function pointShadow() {
  const c = canvas(64, 64),
    g = c.createRadialGradient(32, 32, 4, 32, 32, 32)
  g.addColorStop(0, 'rgba(40,14,24,.64)')
  g.addColorStop(1, 'rgba(40,14,24,0)')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  return new T.Mesh(
    new T.PlaneGeometry(1.5, 1.15).rotateX(-PI / 2),
    new T.MeshBasicMaterial({ map: pixel(c), transparent: true, depthWrite: false }),
  )
}
