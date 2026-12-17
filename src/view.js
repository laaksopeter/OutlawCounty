import { T, PI } from './art.js'
import { landscape } from './world.js'
import { cowboy, horse } from './models.js'
import {
  dist,
  angle,
  ground,
  town,
  hide,
  camp,
  hunt,
  blocked,
  clamp,
  destination,
  clear,
} from './sim.js'
const $ = (id) => document.getElementById(id)
const paint = ['#efb444', '#52efd9', '#7abeff', '#e978d6']
export function map(canvas, w, p, full = false) {
  const c = canvas.getContext('2d'),
    size = canvas.width,
    scale = full ? size / 260 : size / 89
  c.save()
  c.fillStyle = '#e9c893'
  c.fillRect(0, 0, size, size)
  c.translate(size / 2, size / 2)
  c.scale(scale, scale)
  if (!full) c.translate(-p.x, -p.z)
  function line(points, width, color) {
    c.beginPath()
    for (const [x, z] of points) c.lineTo(x, z)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function dot(x, z, r, color) {
    c.beginPath()
    c.arc(x, z, r, 0, PI * 2)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = '#492b25'
    c.lineWidth = 0.62
    c.stroke()
  }
  for (let j = 0; j < 1800; j++) {
    c.fillStyle = '#643a231b'
    c.fillRect(Math.sin(j * 3.4) * 129, Math.cos(j * 57.2) * 129, 0.6, 0.5)
  }
  for (let i = 0; i < 7; i++)
    for (const k of [-1, 1]) {
      let x = (i * 1.5 + 82) * k
      line(
        [
          [x, -135],
          [x + 8, -90],
          [x - 6, -32],
          [x, 15],
          [x - 6, 65],
          [x, 130],
        ],
        0.34,
        '#986b4599',
      )
    }
  for (const [x, z] of [
    [46, -83],
    [-48, -55],
    [-67, 44],
    [0, 125],
    [0, -125],
  ])
    line(
      [
        [0, z < 0 ? -27 : 29],
        [x, z],
      ],
      2,
      '#e1af77',
    )
  line(
    [
      [0, 60],
      [0, -64],
    ],
    8,
    '#f4dba4',
  )
  for (const b of town) {
    c.fillStyle = destination(w, p) === b ? '#903931' : '#71513e'
    c.fillRect(b.x - 3.5, b.z - 5.6, 7, 11.2)
    if (full) {
      c.fillStyle = '#352120'
      c.font = 'bold 5px Georgia'
      c.textAlign = b.s === 1 ? 'left' : 'right'
      c.fillText(b.name, b.x + b.s * 5, b.z + 1.5)
    }
  }
  for (const b of [camp, hide, hunt]) {
    dot(b.x, b.z, 2, '#995133')
    if (full) {
      c.fillStyle = '#573728'
      c.textAlign = 'center'
      c.font = 'bold 6px Georgia'
      c.fillText(b.name, b.x, b.z - 5)
    }
  }
  for (const n of w.actors)
    if (!n.down && ((n.type === 'law' && p.heat) || n.type === 'bandit' || n.type === 'deer')) {
      dot(n.x, n.z, n.type === 'deer' ? 1 : 1.4, n.type === 'deer' ? '#b28753' : '#d23923')
    }
  if (!p.mounted) dot(p.horse.x, p.horse.z, 1.7, '#fff6d1')
  const b = destination(w, p),
    a = angle(p, b),
    d = full ? dist(p, b) : Math.min(38, dist(p, b))
  dot(p.x + d * Math.sin(a), p.z - d * Math.cos(a), 2.65, '#ffc022')
  for (const o of w.players) if (o !== p) dot(o.x, o.z, 2, paint[o.slot])
  c.translate(p.x, p.z)
  c.rotate(p.a)
  c.beginPath()
  c.moveTo(0, -4)
  c.lineTo(2.75, 3)
  c.lineTo(0, 1.68)
  c.lineTo(-2.75, 3)
  c.closePath()
  c.fillStyle = '#177478'
  c.strokeStyle = '#fff2be'
  c.lineWidth = 1
  c.fill()
  c.stroke()
  c.restore()
}
export function createView(prefs) {
  const renderer = new T.WebGLRenderer({
    canvas: $('view'),
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(60, 1, 0.055, 480)
  const { sky, sun } = landscape(scene)
  const chars = new Map(),
    actors = [],
    pins = $('pins').getContext('2d')
  let elapsed = 0,
    hitIndex = -1,
    shadowTime = 0,
    prevSize = ''
  const flecks = []
  const powder = new T.Mesh(
    new T.IcosahedronGeometry(0.068, 0),
    new T.MeshBasicMaterial({ color: 0xe2a56c, transparent: true, opacity: 0.57 }),
  )
  for (let i = 0; i < 54; i++) {
    let item = powder.clone()
    item.visible = false
    flecks.push(item)
    scene.add(item)
  }
  let dust = 0
  function resize() {
    const key = innerWidth + 'x' + innerHeight + prefs.quality
    if (key === prevSize) return
    prevSize = key
    const aspect = innerWidth / innerHeight,
      h = Math.min(innerHeight, [405, 648, 960][prefs.quality], 1512 / aspect)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.setSize(Math.round(h * aspect), Math.round(h), false)
    pins.canvas.width = innerWidth
    pins.canvas.height = innerHeight
    sun.castShadow = prefs.quality > 0
    renderer.shadowMap.needsUpdate = true
  }
  function frame(w, p, look, dt) {
    resize()
    elapsed += dt
    const W = innerWidth,
      H = innerHeight,
      aim = look.aim
    const v = new T.Vector3(),
      height = ground(p.x, p.z) + 1.47 + (p.mounted ? 0.97 : 0)
    const sin = Math.sin(look.a),
      cos = Math.cos(look.a),
      pitch = look.pitch
    const boom = aim ? 2.23 : look.zoom + (p.mounted ? 1.49 : 0)
    const anchor = new T.Vector3(p.x, height, p.z)
    const offset = aim ? 0.73 : 0.38
    const desired = new T.Vector3(
      -sin * Math.cos(pitch) * boom + cos * offset,
      Math.sin(pitch) * boom + 0.15,
      cos * Math.cos(pitch) * boom + sin * offset,
    )
    let pull = 1
    for (let t = 0.04; t <= 1.001; t += 0.04) {
      v.copy(anchor).addScaledVector(desired, t)
      if (
        blocked(v.x, v.z, 0.135) ||
        v.y < ground(v.x, v.z) + 0.25 ||
        (Math.abs(v.x) > 4.85 &&
          Math.abs(v.x) < 14.5 &&
          Math.abs(v.z) < 27 &&
          v.y > 3.02 &&
          Math.abs(v.z - Math.round((v.z - 7) / 14) * 14 - 7) < 5.95)
      ) {
        pull = t - 0.04
        break
      }
    }
    camera.position.copy(anchor).addScaledVector(desired, pull)
    camera.rotation.set(-pitch, -look.a, 0, 'YXZ')
    camera.fov = T.MathUtils.lerp(camera.fov, aim ? 43 : 60, Math.min(1, dt * 12))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    sky.position.copy(camera.position)
    pins.clearRect(0, 0, W, H)
    function pin(o, up, col, text = '', size = 6) {
      v.set(o.x, ground(o.x, o.z) + up, o.z).project(camera)
      if (v.z < 0 || v.z > 1 || Math.abs(v.x) > 0.99 || Math.abs(v.y) > 0.94) return
      let x = ((v.x + 1) * W) / 2,
        y = ((1 - v.y) * H) / 2
      pins.save()
      pins.translate(x, y)
      pins.rotate(PI / 4)
      pins.fillStyle = col
      pins.strokeStyle = '#321923'
      pins.lineWidth = 2
      pins.fillRect(-size, -size, size * 2, size * 2)
      pins.strokeRect(-size, -size, size * 2, size * 2)
      pins.restore()
      if (text) {
        pins.textAlign = 'center'
        pins.strokeStyle = '#20121b'
        pins.lineWidth = 3.5
        pins.font = '700 17px Trail, serif'
        pins.fillStyle = '#ffebbe'
        pins.strokeText(text, x, y - 15)
        pins.fillText(text, x, y - 15)
      }
    }
    for (const { r, h } of chars.values()) {
      r.root.visible = false
      h.root.visible = false
    }
    for (const q of w.players) {
      if (!chars.has(q.slot))
        chars.set(q.slot, { r: cowboy(scene, 'player', q.slot), h: horse(scene, q.slot) })
      const { r, h } = chars.get(q.slot)
      const show = q !== p || pull * boom > 1.05
      r.root.visible = show
      h.root.visible = show || !q.mounted
      r.update(q, dt)
      h.update(q.mounted ? { ...q, mounted: false } : { ...q.horse, pace: 0 }, dt)
      if (q !== p) pin(q, q.mounted ? 3.6 : 2.63, paint[q.slot], q.name)
      if (q === p && !q.mounted && dist(q, q.horse) < 36) pin(q.horse, 2.86, '#fff0bc', '', 4)
      if (q.pace > 4 && Math.random() < 0.72) {
        const o = flecks[dust++ % flecks.length]
        o.visible = true
        o.position.set(q.x + 0.5 * (Math.random() - 0.5), ground(q.x, q.z) + 0.12, q.z)
        o.scale.setScalar(0.7 + Math.random() * 1.65)
        o.userData.life = 0.55
      }
    }
    for (const o of flecks)
      if (o.visible) {
        o.userData.life -= dt
        o.position.y += dt * 0.54
        o.scale.multiplyScalar(1 - dt * 1.75)
        o.visible = o.userData.life > 0
      }
    hitIndex = -1
    let best = Infinity
    w.actors.forEach((n, i) => {
      const model = (actors[i] ??= n.type === 'deer' ? horse(scene, 0, true) : cowboy(scene, n.type, i))
      const d = dist(p, n)
      model.root.visible = !n.down && d < (prefs.quality === 0 ? 48 : 84)
      if (!model.root.visible) return
      model.update(n, dt)
      if (n.type === 'local') return
      if (n.type === 'bandit' || (n.type === 'law' && p.heat)) pin(n, 2.51, '#f35233', '', 5)
      if (d > 78) return
      v.set(n.x, ground(n.x, n.z) + (n.type === 'deer' ? 0.96 : 1.22), n.z).project(camera)
      const diff = Math.hypot(v.x * W * 0.5, v.y * H * 0.33)
      if (
        v.z > 0 &&
        v.z < 1 &&
        diff < Math.max(16, (H * 0.56) / (d + 2)) &&
        diff < best &&
        clear(p, n)
      ) {
        hitIndex = i
        best = diff
      }
    })
    const dest = destination(w, p)
    if (dist(p, dest) > 3 && !aim)
      pin(dest, dest.i == null ? 2.65 : 2.52, '#ffc335', Math.round(dist(p, dest)) + ' m')
    $('sight').style.borderColor = hitIndex === -1 ? '' : '#ff4822'
    $('sight').style.backgroundColor = hitIndex === -1 ? '' : '#ff482299'
    $('sight').classList.toggle('aim', aim)
    if (elapsed > shadowTime && prefs.quality > 0) {
      renderer.shadowMap.needsUpdate = true
      shadowTime = elapsed + (prefs.quality === 2 ? 0.07 : 0.19)
    }
    renderer.render(scene, camera)
  }
  return { frame, target: () => hitIndex }
}
