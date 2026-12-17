import { horse } from './models.js'
import { Batch, T, PI, sign, pointShadow } from './art.js'
import { ranch, mine, grave, depot, trackZ, ground, rng, dist, delta } from './geo.js'
import { train } from './county.js'
const iron = 0x302c34,
  gold = 0xecac52,
  white = 0xf8d59a,
  wood = 0x7e4534,
  oak = 0xb87142,
  red = 0xa32d26,
  green = 0x21534a,
  coal = 0x211c27
const random = rng(661)
function group(scene, o) {
  const g = new T.Group()
  g.position.set(o.x, ground(o.x, o.z), o.z)
  scene.add(g)
  return g
}
function cabin(g, x, z, w, d, col, wallH = 3.8) {
  const b = new Batch()
  b.box(x, wallH / 2, z, w, wallH, d, col)
  for (let i = 0; i < Math.round(w / 0.32); i++)
    b.box(x - w / 2 + i * 0.32 + 0.08, wallH * 0.49, z + d / 2 + 0.015, 0.052, wallH, 0.042, wood)
  for (const k of [-1, 1]) {
    b.box(x + k * (w / 2 - 0.08), wallH / 2, z + d / 2 + 0.07, 0.18, wallH, 0.18, white)
    b.box(x + k * w * 0.31, 1.93, z + d / 2 + 0.12, 1.12, 1.31, 0.13, white)
    b.box(x + k * w * 0.31, 1.93, z + d / 2 + 0.2, 0.94, 1.15, 0.1, 0xf19a41)
    b.box(x + k * w * 0.31, 1.93, z + d / 2 + 0.27, 0.074, 1.15, 0.06, wood)
    b.box(x + k * w * 0.31, 1.93, z + d / 2 + 0.27, 1, 0.088, 0.06, wood)
    b.box(x, wallH + 0.37, z + k * d * 0.28, w + 0.86, 0.24, d * 0.62, iron, k * 0.42)
  }
  b.box(x, 1.19, z + d / 2 + 0.13, 1.5, 2.38, 0.16, wood)
  b.box(x + 0.45, 1.21, z + d / 2 + 0.22, 0.15, 0.15, 0.15, gold)
  b.box(x, wallH - 0.1, z + d / 2 + 0.1, w + 0.52, 0.22, 0.45, white)
  b.box(x - w * 0.27, wallH + 0.86, z - 0.55, 0.58, 2, 0.68, wood)
  b.mesh(g)
}
function stockyard(scene) {
  const g = group(scene, ranch),
    b = new Batch()
  cabin(g, 0, -6, 10, 6, 0x9f4b35)
  sign(g, 'JUNIPER RANCH', 0, 3, -2.77, 5, 0.83, 0)
  for (let k of [-1, 1]) {
    for (let i = 0; i < 10; i++) {
      b.box(k * 12, 0.74, -9 + i * 2.46, 0.14, 1.48, 0.14, wood)
      if (i < 9) for (let y of [0.49, 1.1]) b.box(k * 12, y, -7.78 + i * 2.46, 0.12, 0.16, 2.5, oak)
    }
    for (const z of [-10, 13.4]) {
      for (let i = 0; i < 5; i++) b.box((3.2 + i * 2.2) * k, 0.77, z, 0.16, 1.54, 0.17, wood)
      for (const y of [0.5, 1.12]) b.box(7.6 * k, y, z, 8.88, 0.17, 0.14, oak)
    }
    b.box(k * 3.2, 2.6, 13.4, 0.28, 5.2, 0.3, wood)
    b.box(k * 5, 1.46, -2.5, 0.17, 2.9, 0.18, wood)
  }
  b.box(0, 5.02, 13.4, 7.2, 0.38, 0.36, wood)
  for (let i = 0; i < 5; i++)
    b.box(8 + (i % 2) * 1.5, 0.47 + Math.floor(i / 2) * 0.91, -1.1, 1.45, 0.9, 1.05, 0xd99d41)
  b.box(-7, 0.49, 2, 3.3, 0.91, 1.32, wood)
  b.box(-7, 0.97, 2, 3.08, 0.08, 1.12, 0x5493a0)
  b.mesh(g)
  sign(g, 'JUNIPER', 0, 4.47, 13.65, 4.66, 1.11, 0)
  const barn = new T.Group()
  g.add(barn)
  cabin(barn, 0, -6, 10.1, 6.2, 0xb13425, 5.63)
  sign(barn, 'JUNIPER RANCH', 0, 4.36, -2.66, 6.3, 1.03, 0)
  const draw = new Batch()
  for (let k of [-1, 1]) {
    draw.box(k * 1.015, 1.85, -2.63, 2, 3.66, 0.19, 0x742621)
    for (let j of [-1, 1]) draw.box(k * 1.015, 1.85, -2.49, 0.12, 4.04, 0.09, white, 0, 0, j * 0.49)
  }
  draw.mesh(barn)
  const mill = new T.Group()
  g.add(mill)
  const base = new Batch(),
    wheel = new Batch()
  for (let j = 0; j < 4; j++) {
    const a = j * PI * 0.5
    base.rod(-9 + Math.cos(a), 0, -6 + Math.sin(a), -9, 9, -6, 0.19, wood)
  }
  base.mesh(mill)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    wheel.box(
      Math.sin(a) * 1.63,
      Math.cos(a) * 1.63,
      0,
      0.54,
      1.44,
      0.076,
      j % 2 ? white : 0xbe6a4a,
      0,
      0.2,
      -a,
    )
    wheel.rod(0, 0, 0, Math.sin(a) * 1.24, Math.cos(a) * 1.24, 0, 0.062, iron)
  }
  wheel.cyl(0, 0, 0.04, 0.52, 0.35, 0.52, iron, PI / 2)
  const sail = wheel.mesh(mill, -9, 8.68, -5.27)
  const owned = new Batch()
    .box(-4, 1.43, 8, 0.12, 2.9, 0.12, wood)
    .box(-4, 2.46, 8, 3.21, 0.87, 0.17, green)
    .mesh(g)
  const tag = new T.Group()
  g.add(tag)
  sign(tag, 'POSSE LAND', -4, 2.46, 8.11, 3.1, 0.77, 0)
  return (w) => {
    owned.visible = tag.visible = w.ranch >= 1
    barn.visible = w.ranch >= 2
    g.children[0].visible = w.ranch < 2
    g.children[1].visible = w.ranch < 2
    mill.visible = w.ranch >= 3
    sail.rotation.z = w.time * 0.85
  }
}
function silver(scene) {
  const g = group(scene, mine),
    b = new Batch()
  for (let i = 0; i < 25; i++)
    b.rock(
      (random() - 0.5) * 14,
      1.3 + random() * 2,
      -7 - random(),
      4 + random() * 4,
      5 + random() * 6,
      5 + random() * 2,
      [0x943f2c, 0x8a4938, 0xb45a34][i % 3],
      0,
      random(),
    )
  b.box(0, 2, -3.18, 5.1, 4.8, 2, coal)
  for (const k of [-1, 1]) {
    b.box(k * 2.48, 2.57, -2.05, 0.55, 5.25, 0.61, wood)
    b.box(k * 0.79, 0.1, 2, 0.12, 0.18, 8.8, iron)
    b.box(k * 3.78, 1.53, -2.26, 2, 3.01, 0.89, 0x694238)
    for (let i = 0; i < 12; i++)
      b.rock(k * (2.8 + random() * 2), random() * 3, -1.82, 0.44, 0.48, 0.38, gold, random(), random())
  }
  for (let j = 0; j < 12; j++) b.box(0, 0.06, j * 0.74 - 2, 2.6, 0.083, 0.21, wood)
  b.box(0, 4.67, -2.01, 6.06, 0.77, 0.75, wood)
  b.box(-4, 0.85, 2, 2.21, 1.24, 1.55, iron)
  for (let j = 0; j < 10; j++)
    b.rock(
      -4 + random() * 1.64 - 0.82,
      1.52,
      2 + random() - 0.5,
      0.69,
      0.63,
      0.52,
      j % 2 ? gold : 0x987452,
      0,
      random(),
    )
  b.mesh(g)
  sign(g, 'SILVER CUT', 0, 4.72, -1.58, 5, 0.78, 0)
}
function chapel(scene) {
  const g = group(scene, grave)
  cabin(g, 6, -5, 6, 9, 0xd8c19b, 5.25)
  const b = new Batch()
  b.box(6, 6.4, -2.6, 2.52, 4.35, 2.51, white)
  b.add('tip', 6, 9.68, -2.6, 3.81, 3, 3.81, iron, 0, PI / 4)
  b.box(6, 11.6, -2.6, 0.15, 1.84, 0.15, wood)
  b.box(6, 11.84, -2.6, 1.05, 0.15, 0.15, wood)
  b.box(0, 0.068, 0.43, 1.6, 0.12, 2.75, 0x68402d)
  for (let j = 0; j < 11; j++) {
    const x = -3.6 * (j % 3),
      z = -1 - Math.floor(j / 3) * 3.6
    b.box(x, 0.85, z, 0.22, 1.72, 0.22, wood)
    b.box(x, 1.23, z, 1.14, 0.22, 0.23, wood)
    if (j) b.rock(x, 0.09, z + 1.13, 1.47, 0.45, 2.5, 0xba7151)
  }
  b.cyl(1, 0.44, 0, 0.32, 0.62, 0.32, gold)
  b.mesh(g)
  sign(g, 'S. ROOK', 0, 1.14, -0.87, 1.24, 0.39, 0)
}
function locomotive(scene) {
  const g = new T.Group()
  scene.add(g)
  const b = new Batch()
  for (const x of [-10, 0, 10]) {
    b.box(x, 1.12, 0, 9.87, 0.42, 3.15, iron)
    const engine = x === 10
    if (!engine) {
      b.box(x, 2.81, 0, 9.28, 3.41, 3, x === 0 ? green : red)
      b.box(x, 4.56, 0, 9.75, 0.23, 3.47, iron)
      for (const side of [-1, 1]) {
        for (const y of [1.48, 3.88, 4.34]) b.box(x, y, side * 1.53, 9.21, 0.087, 0.08, gold)
        for (const i of [-3, -2, 2, 3]) {
          b.box(x + i * 1.15, 2.98, side * 1.52, 0.87, 1.12, 0.095, white)
          b.box(x + i * 1.15, 2.98, side * 1.58, 0.72, 0.99, 0.08, 0xe28435)
        }
        sign(g, x ? 'COPPER LINE' : 'U.S. MAIL', x, 2.97, side * 1.61, 3.2, 0.94, side === 1 ? 0 : PI)
      }
    }
    for (const k of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const X = x - 3.47 + j * 2.31
        b.cyl(X, 0.74, k * 1.12, 1.36, 0.25, 1.36, coal, PI / 2)
        b.cyl(X, 0.74, k * 1.29, 1.08, 0.093, 1.08, red, PI / 2)
        b.cyl(X, 0.74, k * 1.36, 0.45, 0.094, 0.45, gold, PI / 2)
      }
  }
  b.box(7, 2.89, 0, 2.89, 3.42, 3, 0x8a3825)
  b.box(7, 4.57, 0, 3.42, 0.28, 3.47, iron)
  b.cyl(11.51, 2.39, 0, 2.51, 6.51, 2.51, coal, 0, 0, PI / 2)
  for (const x of [9, 12, 14.5]) b.cyl(x, 2.39, 0, 2.6, 0.16, 2.6, gold, 0, 0, PI / 2)
  b.cyl(13.36, 4.39, 0, 1, 1.94, 1, iron)
  b.cyl(13.36, 5.28, 0, 1.42, 0.35, 1.42, coal)
  b.cyl(10.47, 3.79, 0, 1, 1.23, 1, gold)
  b.cyl(14.92, 2.46, 0, 0.83, 0.3, 0.83, 0xffde80, 0, 0, PI / 2)
  for (const k of [-1, 1]) b.box(7.31, 3.14, k * 1.54, 1.18, 1.34, 0.12, 0xfdbc67)
  b.mesh(g)
  const bar = new Batch()
  for (const k of [-1, 1]) bar.box(10, 0.66, k * 1.44, 7.27, 0.15, 0.12, white)
  const rod = bar.mesh(g)
  const steam = []
  const smoke = new T.Mesh(
    new T.DodecahedronGeometry(0.78),
    new T.MeshLambertMaterial({ color: 0xcebbc0, transparent: true, opacity: 0.55, depthWrite: false }),
  )
  for (let i = 0; i < 10; i++) {
    steam.push(smoke.clone())
    g.add(steam[i])
  }
  const railbed = new Batch()
  for (const k of [-1, 1]) railbed.box(0, 0.112, trackZ + k * 1.077, 282, 0.137, 0.13, iron)
  for (let x = -135; x < 135; x += 0.94) railbed.box(x, 0.06, trackZ, 0.35, 0.09, 3.4, wood)
  railbed.mesh(scene, 0, 0, 0, false)
  const station = group(scene, depot)
  cabin(station, -9, -3, 10, 6, green)
  sign(station, 'SOUTH STATION', -9, 3.15, 0.26, 6.4, 0.83, 0)
  const platform = new Batch()
  platform.box(-4, 0.13, 2.36, 21.5, 0.25, 4.33, oak)
  platform.box(1.28, 1.9, 0, 0.24, 3.81, 0.24, wood)
  platform.box(1.28, 2.11, 0, 0.89, 1, 0.52, iron)
  platform.box(1.28, 3.31, 0, 1.81, 0.29, 0.29, red)
  platform.mesh(station)
  sign(station, 'SIGNAL', 1.28, 2.3, -0.28, 1.6, 0.49, PI)
  return (w, p) => {
    const t = train(w)
    g.position.set(t.x, 0, trackZ)
    g.visible = dist(t, p) < 142
    rod.position.y = t.stopped ? 0 : 0.18 * Math.sin(w.time * 9)
    for (let i = 0; i < steam.length; i++) {
      const a = (w.time * 0.46 + i * 0.1) % 1
      steam[i].position.set(13.35 - a * (t.stopped ? 1.5 : 12), 5.68 + a * 6, a * 0.86)
      steam[i].scale.setScalar(0.32 + 1.32 * Math.sin(a * 2.85))
    }
  }
}
function steer(scene, i, shadow) {
  const g = new T.Group(),
    b = new Batch(),
    color = [0x974731, 0x57362e, 0xa86345][i % 3]
  b.oval(0, 1.18, 0, 1.12, 1.19, 2.32, color)
  b.oval(0, 1.25, 0.62, 1.15, 1.24, 1.24, color)
  b.oval(0, 1.38, -1, 0.87, 0.94, 0.93, white)
  b.oval(0, 1.22, -1.39, 0.73, 0.48, 0.4, 0xc78568)
  for (let k of [-1, 1]) {
    b.rod(k * 0.17, 1.52, -1, k * 0.78, 1.66, -1, 0.13, white)
    b.rod(k * 0.78, 1.66, -1, k * 0.92, 1.94, -1, 0.075, white)
    b.oval(k * 0.18, 1.52, -1.38, 0.066, 0.089, 0.12, coal)
    for (let l of [-1, 1]) b.cyl(k * 0.33, 0.51, l * 0.71, 0.21, 1.01, 0.23, color)
  }
  b.mesh(g)
  const shade = shadow.clone()
  shade.position.y = 0.14
  g.add(shade)
  scene.add(g)
  return g
}
export function frontier(scene) {
  const stock = stockyard(scene),
    engine = locomotive(scene),
    coach = mailCoach(scene)
  chapel(scene)
  silver(scene)
  const shade = pointShadow(),
    herd = Array.from({ length: 3 }, (_, i) => steer(scene, i, shade))
  const light = new T.PointLight(0xffa540, 0, 13, 1.65)
  scene.add(light)
  return (w, p, dt, dark) => {
    engine(w, p)
    stock(w)
    coach(w, p, dt)
    for (let i = 0; i < herd.length; i++) {
      const o =
          w.cattle[i] || (w.ranch ? { x: ranch.x - 6 + i * 5, z: ranch.z + 6, a: 0.88 * i - 1 } : null),
        g = herd[i]
      g.visible = !!o && dist(p, o) < 94
      if (!o) continue
      g.position.set(o.x, ground(o.x, o.z) + (o.pace ? 0.073 * Math.abs(Math.sin(w.time * 9)) : 0), o.z)
      g.rotation.y += delta(g.rotation.y, -o.a) * Math.min(1, dt * 8)
    }
    const outdoors = Math.min(1, Math.max(0, Math.max(Math.abs(p.x) - 13, Math.abs(p.z) - 26) / 5))
    light.position.set(
      p.x + 0.78 * Math.cos(p.a),
      ground(p.x, p.z) + 3.22 + (p.mounted ? 0.98 : 0),
      p.z + 0.78 * Math.sin(p.a),
    )
    light.intensity = dark * (4 + 9.5 * outdoors)
  }
}

// The team and wheels move with the coach, including when it waits between fights.
function mailCoach(scene) {
  const g = new T.Group()
  scene.add(g)
  const b = new Batch(),
    blue = 0x226092
  b.box(0, 1, 0, 2.12, 0.24, 3.62, wood)
  b.box(0, 1.98, 0.21, 1.94, 1.9, 2.97, blue)
  b.box(0, 3.01, 0.21, 2.13, 0.22, 3.21, iron)
  b.box(0, 2.29, 1.71, 1.46, 0.69, 0.11, coal)
  b.box(0, 1.39, 1.79, 1.65, 0.73, 0.28, oak)
  for (const y of [1.12, 2.86]) b.box(0, y, 0.2, 2, 0.09, 3.04, gold)
  const wheels = []
  for (const k of [-1, 1]) {
    for (const j of [-1, 1]) {
      b.box(k * 0.98, 2.23, 0.2 + j * 0.7, 0.08, 0.77, 1.01, coal)
      for (const h of [-1, 1]) b.box(k * 1.03, 2.23, 0.2 + j * 0.7 + h * 0.51, 0.1, 0.95, 0.085, gold)
      const ring = new Batch()
      ring.add('ring', 0, 0, 0, 1.67, 1.67, 1.67, iron, 0, PI / 2)
      for (let i = 0; i < 7; i++) ring.box(0, 0, 0, 0.082, 0.08, 1.57, oak, (i * PI) / 7)
      ring.cyl(0, 0, 0, 0.35, 0.28, 0.35, gold, 0, 0, PI / 2)
      wheels.push(ring.mesh(g, k * 1.16, 0.819, 1.14 * j))
    }
    b.rod(k * 0.93, 1.19, -1.51, k * 0.76, 1.44, -4.1, 0.11, wood)
    b.box(k * 0.84, 2.83, 1.84, 0.226, 0.46, 0.22, gold)
    sign(g, 'OVERLAND', k * 1.005, 1.62, 0.2, 2.3, 0.41, (k * PI) / 2, '#162b58')
  }
  b.box(0, 3.37, 0.34, 1.72, 0.57, 1.12, oak)
  for (const k of [-1, 1]) b.box(k * 0.42, 3.37, 0.34, 0.11, 0.62, 1.17, iron)
  b.mesh(g)
  sign(g, 'U.S. MAIL', 0, 1.39, 1.94, 1.45, 0.49, 0)
  const team = [horse(scene, 1), horse(scene, 2)]
  return (w, p, dt) => {
    const c = w.coach
    g.visible = !!c && dist(c, p) < 86
    for (const h of team) h.root.visible = g.visible
    if (!g.visible) return
    g.position.set(c.x, ground(c.x, c.z), c.z)
    g.rotation.y += delta(g.rotation.y, -c.a) * Math.min(1, dt * 9)
    for (const m of wheels) m.rotation.x -= (c.pace * dt) / 0.82
    const a = -g.rotation.y
    for (const [i, h] of team.entries()) {
      const offset = (i - 0.5) * 1.43
      h.update(
        {
          a,
          x: c.x + Math.sin(a) * 3.92 + Math.cos(a) * offset,
          z: c.z - Math.cos(a) * 3.92 + Math.sin(a) * offset,
          pace: c.pace,
        },
        dt,
      )
    }
  }
}
