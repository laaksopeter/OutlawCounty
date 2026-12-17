import { isHostile, isLaw } from './living.js'
import { districts, assay, limit, wagons } from './geo.js'
import { ranch, grave, mine, depot, trackZ, springStop, routes, inSpring } from './geo.js'
import { train } from './county.js'
import { T, PI } from './art.js'
import { landscape } from './world.js'
import { cowboy, horse } from './models.js'
import {
  dist,
  angle,
  delta,
  ground,
  town,
  hide,
  camp,
  hunt,
  blocked,
  destination,
  clear,
} from './sim.js'
const $ = (id) => document.getElementById(id)
const paint = ['#efb444', '#52efd9', '#7abeff', '#e978d6']
let chart
function countyChart() {
  const base = document.createElement('canvas')
  base.width = base.height = 1024
  const c = base.getContext('2d')
  c.translate(512, 512)
  c.scale(1024 / 820, 1024 / 820)
  c.fillStyle = '#e9c893'
  c.fillRect(-410, -410, 820, 820)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  function line(points, width, color) {
    c.beginPath()
    for (const [x, z] of points) c.lineTo(x, z)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }

  for (let j = 0; j < 1800; j++) {
    c.fillStyle = '#643a231b'
    c.fillRect(Math.sin(j * 3.4) * 409, Math.cos(j * 57.2) * 409, 0.6, 0.5)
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

  c.strokeStyle = '#88553677'
  c.lineWidth = 0.55
  c.strokeRect(-380, -380, 760, 760)
  for (const path of routes) {
    line(path, 3, '#af75489c')
    line(path, 1.75, '#f9dda4')
  }
  for (const [x, z] of [
    [-96, -86],
    [-91, -91],
    [-86, -86],
    [61, -98],
    [68, -101],
    [98, 9],
    [106, 12],
    [-95, 19],
    [-89, 17],
    [-88, 23],
    [34, 95],
    [41, 94],
  ]) {
    line(
      [
        [x - 3, z],
        [x, z - 4],
        [x + 3, z],
      ],
      0.65,
      '#a36b43',
    )
    line(
      [
        [x - 1, z - 1],
        [x, z - 4],
      ],
      0.5,
      '#a36b43',
    )
  }
  c.fillStyle = '#509596'
  c.beginPath()
  c.ellipse(-49, -6, 11, 7.9, 0, 0, Math.PI * 2)
  c.fill()
  line(
    [
      [-43, -6],
      [-24, -6],
    ],
    3,
    '#509596',
  )
  line(
    [
      [-33, -10],
      [-33, -2],
    ],
    2.3,
    '#915530',
  )
  for (let x = -limit; x <= limit; x += 2)
    line(
      [
        [x, trackZ - 1.2],
        [x, trackZ + 1.2],
      ],
      0.6,
      '#98654c',
    )
  for (const s of [-0.6, 0.6])
    line(
      [
        [-limit, trackZ + s],
        [limit, trackZ + s],
      ],
      0.48,
      '#664232',
    )
  return base
}
function label(c, text, x, z) {
  c.strokeStyle = '#f4d59e'
  c.lineJoin = 'round'
  c.lineWidth = 1.35
  c.strokeText(text, x, z)
  c.fillText(text, x, z)
}
export function map(canvas, w, p, full = false) {
  const c = canvas.getContext('2d'),
    size = canvas.width,
    scale = full ? size / 820 : size / 89
  c.save()
  c.fillStyle = '#e9c893'
  c.fillRect(0, 0, size, size)
  c.translate(size / 2, size / 2)
  c.scale(scale, scale)
  if (!full) c.translate(-p.x, -p.z)
  function dot(x, z, r, color) {
    c.beginPath()
    c.arc(x, z, r, 0, PI * 2)
    c.fillStyle = color
    c.fill()
    c.strokeStyle = '#492b25'
    c.lineWidth = 0.62
    c.stroke()
  }
  chart ??= countyChart()
  c.drawImage(chart, -410, -410, 820, 820)
  const goal = destination(w, p)
  for (const b of town) {
    c.fillStyle = goal.x === b.x && goal.z === b.z ? '#903931' : '#71513e'
    c.fillRect(b.x - 3.5, b.z - 5.6, 7, 11.2)
  }
  const t = train(w)
  c.fillStyle = '#33473a'
  c.fillRect(t.x - 6, trackZ - 1, 12, 2)
  if (w.coach) dot(w.coach.x, w.coach.z, 2.4, '#4af5d5')
  for (const o of w.cattle) if (!o.home) dot(o.x, o.z, 1.7, '#95cecb')
  for (const n of w.actors)
    if (
      !n.down &&
      ((n.type === 'law' && p.heat) ||
        n.type === 'bandit' ||
        n.type === 'raider' ||
        isHostile(n) ||
        n.type === 'robber' ||
        n.type === 'deer')
    ) {
      dot(n.x, n.z, n.type === 'deer' ? 1 : 1.4, n.type === 'deer' ? '#b28753' : '#d23923')
    }
  if (full) {
    c.textAlign = 'center'
    c.fillStyle = '#79331e'
    c.font = 'bold 18px Georgia'
    label(c, 'Dustwater', 10, -42)
  }
  for (const o of wagons) dot(o.x, o.z, full ? 4 : 1.6, '#298578')
  if (!full) dot(assay.x, assay.z, 2, '#995133')
  for (const b of [camp, hide, hunt, ranch, grave, mine, depot, springStop, ...districts]) {
    dot(b.x, b.z, full ? 5 : 2, '#995133')
    if (full) {
      c.fillStyle = '#573728'
      c.textAlign = 'center'
      c.font = 'bold 16px Georgia'
      const offset =
        b === springStop
          ? [-69, 1]
          : b === mine
            ? [-39, -13]
            : b === hunt
              ? [-71, 16]
              : b === grave
                ? [33, 7]
                : b === ranch
                  ? [48, 7]
                  : b === camp
                    ? [-52, 8]
                    : b === depot
                      ? [0, 23]
                      : [0, -13]
      label(c, b.name, b.x + offset[0], b.z + offset[1])
    }
  }
  if (!p.mounted) dot(p.horse.x, p.horse.z, 1.7, '#fff6d1')
  const b = goal,
    a = angle(p, b),
    d = full ? dist(p, b) : Math.min(38, dist(p, b))
  dot(p.x + d * Math.sin(a), p.z - d * Math.cos(a), full ? 8 : 2.65, '#ffc022')
  for (const o of w.players) if (o !== p) dot(o.x, o.z, 2, paint[o.slot])
  c.translate(p.x, p.z)
  if (full) c.scale(2.6, 2.6)
  c.rotate(p.a)
  c.beginPath()
  c.moveTo(0, -4)
  c.lineTo(2.75, 3)
  c.lineTo(0, 1.68)
  c.lineTo(-2.75, 3)
  c.closePath()
  c.fillStyle = '#11676c'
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
    camera = new T.PerspectiveCamera(60, 1, 0.055, 1300)
  const { sky, sun, light, clearSigns } = landscape(scene)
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
  let dust = 0,
    trailing = 1,
    offsetX = 0.38
  const flashes = []
  function trace(ev, w) {
    const who = w?.players.find((q) => q.id === (ev.gun || ev.victim))
    if (!who) return
    const o = w.actors[ev.actor]
    const a = new T.Vector3(who.x, ground(who.x, who.z) + (who.mounted ? 2.43 : 1.45), who.z)
    const direction =
      ev.gun === who.id && ev.a != null
        ? new T.Vector3(Math.sin(ev.a), 0, -Math.cos(ev.a))
        : camera.getWorldDirection(new T.Vector3())
    const b = o
      ? new T.Vector3(o.x, ground(o.x, o.z) + 1.35, o.z)
      : a.clone().add(direction.multiplyScalar(45))
    if (!ev.gun && !ev.hit) a.x += 1.8
    if (ev.gun) {
      a.x += Math.cos(who.a) * 0.38 + Math.sin(who.a) * 0.7
      a.z += Math.sin(who.a) * 0.38 - Math.cos(who.a) * 0.7
    }
    const g = new T.BufferGeometry().setFromPoints([a, b])
    const line = new T.Line(
      g,
      new T.LineBasicMaterial({
        color: ev.gun ? 0xffde92 : 0xff6b35,
        transparent: true,
        opacity: 0.95,
      }),
    )
    scene.add(line)
    flashes.push({ line, left: 0.15 })
  }
  function resize() {
    const key = innerWidth + 'x' + innerHeight + prefs.quality
    if (key === prevSize) return
    prevSize = key
    const aspect = innerWidth / innerHeight,
      h = Math.min(innerHeight, [405, 768, 1080][prefs.quality], 1920 / aspect)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    renderer.setSize(Math.round(h * aspect), Math.round(h), false)
    pins.canvas.width = innerWidth
    pins.canvas.height = innerHeight
    sun.castShadow = prefs.quality > 0
    renderer.shadowMap.needsUpdate = true
  }
  // Give a single nudge when the rider raises the revolver. After that, aim stays manual.
  let wasAiming = false
  function steadyAim(w, p, look, height) {
    let best = 0.33,
      aimAt
    for (const n of w.actors) {
      if (n.down || n.type === 'local' || (n.type === 'law' && !p.heat)) continue
      const d = dist(p, n)
      if (d < 1 || d > 46) continue
      const bearing = angle(p, n),
        turn = delta(look.a, bearing)
      const pitch = Math.atan2(
        height + 0.15 - ground(n.x, n.z) - (n.type === 'deer' ? 0.96 : 1.22),
        Math.sqrt(d * d - 0.74 * 0.74),
      )
      const score = Math.hypot(turn, (pitch - look.pitch) * 0.65)
      if (score < best && clear(p, n)) {
        best = score
        aimAt = { a: look.a + turn - Math.asin(0.74 / d), pitch }
      }
    }
    if (aimAt) {
      look.a = aimAt.a
      look.pitch = Math.max(-0.67, Math.min(0.97, aimAt.pitch))
    }
  }
  function frame(w, p, look, dt) {
    resize()
    elapsed += dt
    light(w, p, dt, prefs.quality)
    for (let i = flashes.length - 1; i >= 0; i--) {
      const f = flashes[i]
      f.left -= dt
      f.line.material.opacity = Math.max(0, f.left / 0.15)
      if (f.left <= 0) {
        scene.remove(f.line)
        f.line.geometry.dispose()
        f.line.material.dispose()
        flashes.splice(i, 1)
      }
    }
    const W = innerWidth,
      H = innerHeight,
      aim = look.aim
    const v = new T.Vector3(),
      height = ground(p.x, p.z) + 1.47 + (p.rise || 0) * 0.62 + (p.mounted ? 0.97 : 0)
    if (aim && !wasAiming && prefs.assist) steadyAim(w, p, look, height)
    wasAiming = aim
    const sin = Math.sin(look.a),
      cos = Math.cos(look.a),
      pitch = look.pitch
    const boom = aim ? 2.23 : p.mounted ? look.zoom + 2.32 : 0.925 * look.zoom + 0.19
    const anchor = new T.Vector3(p.x, height, p.z)
    offsetX += ((aim ? 0.74 : 0.38) - offsetX) * Math.min(1, dt * 14)
    const offset = offsetX
    const desired = new T.Vector3(
      -sin * Math.cos(pitch) * boom + cos * offset,
      Math.sin(pitch) * boom + 0.15,
      cos * Math.cos(pitch) * boom + sin * offset,
    )
    let pull = 1
    for (let t = 0.04; t <= 1.001; t += 0.04) {
      v.copy(anchor).addScaledVector(desired, t)
      if (
        blocked(v.x, v.z, 0.135, v.y - ground(v.x, v.z)) ||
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
    const car = train(w)
    if (Math.abs(v.z - trackZ) < 1.95 && Math.abs(v.x - car.x) < 15.4 && v.y < 4.9)
      pull = Math.min(
        pull,
        Math.max(0.05, (Math.abs(p.z - trackZ) - 1.95) / Math.max(0.001, Math.abs(desired.z))),
      )
    trailing = pull < trailing ? pull : Math.min(pull, trailing + dt * 3)
    camera.position.copy(anchor).addScaledVector(desired, trailing)
    camera.rotation.set(-pitch, -look.a, 0, 'YXZ')
    camera.fov = T.MathUtils.lerp(camera.fov, aim ? 43 : p.mounted ? 65 : 59, Math.min(1, dt * 12))
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    clearSigns(camera.position, anchor)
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
    if (!w.life.freight)
      wagons.forEach((o, i) => {
        if (w.life.rest[i] <= w.time && dist(p, o) < 24 && p.path !== 10)
          pin(o, 2.72, '#67eed3', 'Stranded wagon', 5)
      })
    for (const { r, h } of chars.values()) {
      r.root.visible = false
      h.root.visible = false
    }
    for (const q of w.players) {
      if (!chars.has(q.slot))
        chars.set(q.slot, { r: cowboy(scene, 'player', q.slot), h: horse(scene, q.slot) })
      const { r, h } = chars.get(q.slot)
      const show = q !== p || trailing * boom > 1.05
      r.root.visible = show
      h.root.visible = show || !q.mounted
      q.badge = isLaw(w, q)
      q.carry =
        w.life.freight?.id === q.cid || q.basket || q.ingots || w.life.robbery?.carrier === q.cid
      r.update(q, dt)
      h.update(q.mounted ? { ...q, mounted: false } : { ...q.horse, pace: 0 }, dt)
      if (q !== p)
        pin(
          q,
          q.mounted ? 3.6 : 2.63,
          q.down ? '#ff4d33' : paint[q.slot],
          q.down ? 'Help ' + q.name : q.name,
        )
      if (q === p && !q.mounted && dist(q, q.horse) < 36) pin(q.horse, 2.86, '#fff0bc', '', 4)
      if (q.pace > 4 && !inSpring(q.x, q.z) && Math.random() < 0.72) {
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
    for (const steer of w.cattle)
      if (!steer.home && dist(p, steer) < 55)
        pin(steer, 2.4, '#6bffcc', steer.lead ? 'Following' : 'Stray', 4)
    hitIndex = -1
    let best = Infinity
    w.actors.forEach((n, i) => {
      if (n.down || dist(p, n) > 84) {
        if (actors[i]) actors[i].root.visible = false
        return
      }
      const model = (actors[i] ??=
        n.type === 'deer' ? horse(scene, 0, true) : cowboy(scene, n.boss ? 'rook' : n.type, i))
      const d = dist(p, n)
      model.root.visible = !n.down && d < (prefs.quality === 0 ? 48 : 84)
      if (!model.root.visible) return
      model.update(n, dt)
      if (n.type === 'local') return
      if (
        (n.type === 'bandit' ||
          n.type === 'raider' ||
          isHostile(n) ||
          n.type === 'robber' ||
          (n.type === 'law' && p.heat)) &&
        clear(p, n)
      )
        pin(n, 2.52, '#f35233', n.boss ? 'ROOK  ' + n.hp : n.hit ? 'Hit' : '', 5)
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
    if (w.coach && !aim) pin(w.coach, 3.75, '#68ffda', 'Coach · ' + w.coach.hp + '%', 5)
    if (dest !== w.coach && dist(p, dest) > 3 && !aim)
      pin(
        dest,
        dest.i == null ? 2.65 : 2.52,
        '#ffc335',
        (dest.i != null ? dest.name + '  ' : '') + Math.round(dist(p, dest)) + ' m',
      )
    $('sight').style.borderColor = hitIndex === -1 ? '' : '#ff4822'
    $('sight').style.backgroundColor = hitIndex === -1 ? '' : '#ff482299'
    $('sight').classList.toggle('aim', aim)
    if (elapsed > shadowTime && prefs.quality > 0) {
      renderer.shadowMap.needsUpdate = true
      shadowTime = elapsed + (prefs.quality === 2 ? 0.07 : 0.19)
    }
    renderer.render(scene, camera)
  }
  return { frame, trace, target: () => hitIndex }
}
