import { territory } from './territory.js'
import { motion } from './motion.js'
import { street } from './street.js'
import { lit, lamplight } from './lamps.js'
import { springs } from './springs.js'
import { groundShade, paintTrails, wildGrass, brushMaterial, woodland, rim } from './wilds.js'
import { daylight } from './daylight.js'
import { Batch, T, PI, canvas, pixel, sign } from './art.js'
import {
  ground,
  spring,
  onTrail,
  town,
  hide,
  camp,
  props,
  rng,
  clamp,
  grave,
  ranch,
  mine,
  depot,
  trackZ,
  obstacle,
} from './geo.js'
import { frontier } from './frontier.js'
const r = rng(2708),
  pick = (arr) => arr[Math.floor(r() * arr.length)]
const wood = 0x78432d,
  dark = 0x40282a,
  iron = 0x39404a,
  brass = 0xe79a38
const lumber = [0x985132, 0xbc7041, 0xaa613b, 0x9b5630]
function route(x, z) {
  if (z < -29)
    return Math.min(
      Math.abs(x + 0.72 * (z + 29)),
      Math.abs(x - 2.15 * (z + 29)) * 0.5,
      Math.abs(z + 31) + Math.max(0, -x),
    )
  if (z > 29)
    return Math.min(
      Math.abs(x + 0.21 * (z - 29)),
      Math.abs(z - 29 + x * 0.235) + Math.max(0, x),
      Math.abs(z - 29 - x * 0.301) + Math.max(0, -x),
    )
  return Math.abs(x)
}
export function landscape(scene) {
  scene.fog = new T.FogExp2(0xffbb8b, 0.0082)
  const { sky, sun, update: lightCycle } = daylight(scene)
  const c = canvas(2048, 2048),
    data = c.createImageData(2048, 2048)
  for (let j = 0; j < 2048; j++)
    for (let i = 0; i < 2048; i++) {
      const x = (i - 1024) * 0.14,
        z = (j - 1024) * 0.14,
        road = route(x, z)
      let f =
        (r() - 0.48) * 22 +
        Math.sin(x * 2 + z) * 2 +
        Math.cos(x * 0.88 - z * 1.6) * 3 +
        Math.sin(x * 0.21 + z * 0.54) * 5
      f += road < 5 ? 9 : 0
      if ((Math.abs(road - 2) < 0.12 || Math.abs(road - 1.25) < 0.12) && r() > 0.24) f -= 21
      if (r() < 0.024) f -= 39 * r()
      const m = (j * 2048 + i) * 4
      const oasis = clamp((21 - Math.sqrt((x + 49) ** 2 + (z + 6) ** 2)) / 9, 0, 1)
      const prairie =
        Math.max(0, Math.min(1, (47 - Math.abs(x - 71) * 0.7 - Math.abs(z - 36)) / 15)) *
        Math.min(1, road / 3)
      data.data[m] = 212 + f - prairie * 61 - oasis * 97
      data.data[m + 1] = 138 + f + prairie * 6 + oasis * 3
      data.data[m + 2] = 78 + f * 0.86 - prairie * 12 - oasis * 5
      data.data[m + 3] = 255
    }
  c.putImageData(data, 0, 0)
  const sand = rng(15)
  for (let i = 0; i < 1900; i++) {
    const x = 1024 + (sand() - 0.5) * 77,
      z = 795 + sand() * 458
    c.fillStyle = i % 2 ? '#87412f4a' : '#ffd49552'
    c.fillRect(x, z, sand() * 2.3 + 1, 1)
  }
  for (let j = 0; j < 90; j++) {
    c.fillStyle = '#6736243e'
    const y = 810 + j * 5
    c.fillRect(999 + Math.sin(j) * 1.2, y, 1.42, 1.62)
    c.fillRect(1002 + Math.sin(j + 2) * 1.2, y + 2.18, 1.55, 1.65)
  }
  const shade = groundShade(c)
  paintTrails(c, shade)
  const g = new T.PlaneGeometry(286.72, 286.72, 168, 168).rotateX(-PI / 2),
    p = g.attributes.position
  // Concentrate terrain vertices at the bridge approaches instead of tessellating flat shop floors.
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const axis = (coord, center) => {
      const d = coord - center,
        abs = Math.abs(d)
      return (
        center +
        Math.sign(d) * (abs <= 16 ? abs * 0.43 : abs < 65 ? 6.88 + ((abs - 16) * 58.12) / 49 : abs)
      )
    }
    const X = axis(x, -33),
      Z = axis(z, -6)
    p.setXYZ(i, X, ground(X, Z), Z)
    // Reproject the painted terrain so the tracks stay aligned after subdivision.
    g.attributes.uv.setXY(i, 0.5 + X / 286.72, 0.5 - Z / 286.72)
  }
  g.computeVertexNormals()
  const floor = new T.Mesh(g, lit(new T.MeshLambertMaterial({ map: pixel(c) }), true))
  floor.receiveShadow = true
  scene.add(floor)
  const far = new Batch()
  for (let i = 0; i < 77; i++) {
    const a = i * 2.4,
      d = 161 + r() * 62,
      x = Math.sin(a) * d,
      z = Math.cos(a) * d,
      h = 12 + r() ** 2 * 49,
      w = 9 + r() * 39
    far.add(7, x, h * 0.31 - 3, z, w * 1.28, h * 0.74, w * 1.35, 0x974139, 0, a)
    for (let j = 0; j < 4; j++) {
      const tilt = a + j * 1.57,
        dx = x + Math.sin(tilt) * w * 0.49,
        dz = z + Math.cos(tilt) * w * 0.49
      far.add(6, dx, h * 0.321, dz, w * 0.39, h * (0.58 + r() * 0.4), w * 0.37, 0xa24734, 0, tilt)
      far.add('tip', dx, h * 0.247, dz, w * 0.91, h * 0.64, w * 0.79, 0x9b412f, 0, tilt)
    }
    for (let j = 0; j < 5; j++)
      far.add(
        7,
        x,
        h * (0.56 + j * 0.096),
        z,
        w * (1 - j * 0.042),
        h * 0.105,
        w * (1 - j * 0.04),
        [0xb55540, 0xb3533b, 0xc5633e, 0x973f38, 0xe0844c][j],
        0,
        a,
      )
    far.add('tip', x, h * 0.24, z, w * 2.2, h * 0.92, w * 2.3, 0xb45636, 0, a)
  }
  far.mesh(scene, 0, 0, 0, false).scale.set(4, 1.8, 4)
  rim(scene)
  const { wind, material } = brushMaterial()
  const cells = []
  for (let x0 = -120; x0 < 120; x0 += 40)
    for (let z0 = -120; z0 < 120; z0 += 40) {
      const b = new Batch(),
        detailed = new Batch(),
        distant = new Batch()
      for (let j = 0; j < 186; j++) {
        const x = x0 + r() * 40,
          z = z0 + r() * 40,
          y = ground(x, z) - 0.055
        if (
          Math.abs(z - trackZ) < 5 ||
          Math.hypot(x - depot.x, z - depot.z) < 18 ||
          Math.hypot(x - ranch.x, z - ranch.z) < 20 ||
          Math.hypot(x - grave.x, z - grave.z) < 16 ||
          Math.hypot(x - mine.x, z - mine.z) < 14 ||
          route(x, z) < 4.4
        )
          continue
        if (Math.hypot(x - hide.x, z - hide.z) < 9 || Math.hypot(x - camp.x, z - camp.z) < 9) continue
        if ((Math.abs(x) < 16 && Math.abs(z) < 29) || Math.abs(x - Math.max(0, -z - 29) * 0.72) < 4)
          continue
        if (
          onTrail(x, z, 2.6) ||
          Math.hypot(x - spring.x, z - spring.z) < 17 ||
          (Math.abs(z + 6) < 5 && x < -20 && x > -49)
        ) {
          // Consume the original draws so no tree shifts into an old rider position.
          const calls = j < 10 ? 1 : j < 23 ? 7 : 10
          for (let k = 0; k < calls; k++) r()
          continue
        }
        if (j < 27)
          shade(x, z, j < 10 ? 0.97 : j < 23 ? 1.62 : 2.51, j < 10 ? 0.89 : j < 23 ? 1.18 : 2.24, 0.86)
        if (j < 27 && ![camp, hide].some((p) => Math.hypot(x - p.x, z - p.z) < 12)) {
          const sw = j < 10 ? 0.28 : j < 23 ? 0.88 : 0.36
          obstacle(x, z, sw, sw, j < 10 ? 2.6 : j < 23 ? 0.72 : 4)
        }
        if (j < 10) cactus(b, x, y, z, 0.52 + r() * 0.8)
        else if (j < 23)
          b.rock(
            x,
            y,
            z,
            1 + r() * 2,
            0.56 + r() * 1.5,
            1 + r(),
            pick([0x924631, 0xcc7952, 0xb56543]),
            r(),
            r(),
            r(),
          )
        else if (j < 27) {
          tree(detailed, x, y, z)
          distant.add(5, x, y + 1.68, z, 0.38, 3.36, 0.35, 0x663427)
          distant.rock(x, y + 3.91, z, 4.85, 3.55, 4.3, x < 0 && z < -26 ? 0xcc7a31 : 0x747c34)
        }
        // Preserve seeded prop placement. Wind-driven grass replaces the old solid cones.
        else for (let n = 0; n < 10; n++) r()
      }
      const brush = wildGrass(x0, z0, route, shade, material)
      if (brush) scene.add(brush)
      cells.push({
        brush,
        near: detailed.mesh(scene, 0, 0, 0, false),
        far: distant.mesh(scene, 0, 0, 0, false),
        x: x0 + 20,
        z: z0 + 20,
        obj: b.mesh(scene, 0, 0, 0, false),
      })
    }
  const interiors = []
  const streetSigns = town.map((place) => building(scene, place, interiors))
  const b = new Batch()
  for (let i = 0; i < 510; i++) {
    const x = (r() - 0.5) * 13,
      z = (r() - 0.5) * 61
    if (Math.abs(x) > 4.7 && r() < 0.29) grass(b, x, 0, z)
    else
      b.rock(
        x,
        0,
        z,
        r() * 0.18,
        0.026 + r() * 0.048,
        0.055 + r() * 0.12,
        pick([0xbb7750, 0xffbb75, 0x8c5742]),
        0,
        r() * 5,
      )
  }
  for (const s of [-1, 1])
    for (let i = -2; i <= 2; i++) {
      const x = 4.88 * s,
        z = 14 * i
      b.cyl(x, 3.62, z, 0.17, 7.24, 0.17, wood)
      for (const y of [6.23, 6.86]) {
        b.box(x, y, z, 1.55, 0.13, 0.13, wood)
        for (const k of [-1, 1]) {
          b.cyl(x + k * 0.61, y + 0.13, z, 0.11, 0.21, 0.11, 0x47565a)
          for (let j = 0; j < 8 && i < 2; j++)
            b.rod(
              x + k * 0.61,
              y + 0.19 - 0.62 * Math.sin((PI * j) / 8),
              z + j * 1.75,
              x + k * 0.61,
              y + 0.19 - 0.62 * Math.sin((PI * (j + 1)) / 8),
              z + (j + 1) * 1.75,
              0.024,
              dark,
              4,
            )
        }
      }
      if (i !== 0) tree(b, 15.8 * s, 0, z)
      cactus(b, s * 5.7, 0, z + 0.65, 0.48)
    }
  wagon(b, props[0][0], 0, props[0][1])
  wagon(b, props[1][0], 0, props[1][1])
  for (let j = 0; j < 3; j++) barrel(b, -4.7, 0, -26 + j)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      const x = side * (5.5 + i * 1.8),
        z = -31
      b.cyl(x, 0.67, z, 0.17, 1.34, 0.17, wood)
      if (i < 11) for (const y of [0.46, 1.04]) b.box(x + side * 0.9, y, z, 1.85, 0.16, 0.11, 0x915332)
    }
  }
  waterTower(b, -18, 0, -18)
  b.mesh(scene)
  for (const o of [hide, camp]) {
    const b = new Batch(),
      y = ground(o.x, o.z)
    for (let i = 0; i < 10; i++)
      b.rock(Math.cos(i * 0.63) * 0.83, 0.14, Math.sin(i * 0.63) * 0.83, 0.6, 0.56, 0.57, iron)
    b.add('tip', 0, 0.56, 0, 1.1, 1.5, 0.94, 0xff7115)
    b.add('tip', 0.07, 0.38, 0.22, 0.7, 1.07, 0.7, 0xffce47)
    for (let k of [-1, 1]) {
      b.box(1.13 * k, 1.05, -3, 3.18, 0.14, 4.4, 0xd5ad77, 0, 0, -k * 0.77)
      b.rod(2.26 * k, 0, -0.86, 0, 2.22, -0.86, 0.13, wood)
      barrel(b, 4.8 * k, 0, 0.55)
    }
    wagon(b, 6, 0, -3)
    b.box(-4, 1, 2, 0.18, 2.24, 0.18, wood)
    sign(scene, o.name.toUpperCase(), o.x - 4, 1.88, o.z + 2.1, 3.5, 0.7, 0)
    b.mesh(scene, o.x, y, o.z, false)
  }
  floor.material.map.needsUpdate = true
  const expand = territory(scene, wagon)
  const update = frontier(scene),
    water = springs(scene),
    porches = street(scene),
    ambient = motion(scene)
  return {
    sky,
    sun,
    clearSigns(camera, rider) {
      // A hanging shop sign should never sit between the camera and the rider.
      const dx = rider.x - camera.x,
        dz = rider.z - camera.z
      for (const sign of streetSigns) {
        const x = sign.position.x - camera.x,
          z = sign.position.z - camera.z
        const t = clamp((x * dx + z * dz) / (dx * dx + dz * dz || 1), 0, 1)
        sign.visible = x * x + z * z > 11 && Math.hypot(x - t * dx, z - t * dz) > 1.35
      }
    },
    light(w, p, dt, quality) {
      const darkness = lightCycle(w, p)
      expand(w, p, dt, quality)
      lamplight(w.time, darkness)
      porches(darkness, w.time, p, quality)
      ambient(w, p, darkness, quality)
      wind.value = w.time
      for (const item of interiors)
        item.obj.visible = Math.hypot(p.x - item.x, p.z - item.z) < [18, 24, 32][quality]
      for (const cell of cells) {
        const d = Math.hypot(p.x - cell.x, p.z - cell.z)
        const full = d < [40, 71, 100][quality]
        if (cell.brush) {
          cell.brush.visible = d < [53, 84, 108][quality]
          const fraction = quality === 0 ? 0.48 : d > 61 ? 0.55 : 1
          const geo = cell.brush.geometry
          geo.setDrawRange(0, 3 * Math.floor((geo.attributes.position.count * fraction) / 3))
        }
        cell.obj.visible = d < [83, 116, 156][quality]
        cell.near.visible = full
        cell.far.visible = !full && cell.obj.visible
      }
      water(w, p, darkness, sky.material.uniforms.noon.value)
      update(w, p, dt, darkness)
    },
  }
}
function grass(b, x, y, z) {
  const c = pick([0xb6973f, 0xe7ab44, 0x958139, 0xb87532, 0x788045])
  for (let k = -1; k <= 1; k++)
    b.add(
      'tip',
      x + k * 0.084,
      y + 0.15,
      z + r() * 0.19,
      0.12,
      0.28 + r() * 0.53,
      0.11,
      c,
      r() - 0.5,
      0,
      -k * 0.49,
    )
}
function tree(b, x, y, z) {
  const seed = Math.floor(r() * 0xffffffff)
  for (let i = 1; i < 10; i++) r()
  woodland(b, x, y, z, seed)
}
function cactus(b, x, y, z, h) {
  const col = 0x477452
  b.add(7, x, y + 1.46 * h, z, h * 0.42, 3 * h, h * 0.43, col)
  for (const k of [-1, 1]) {
    const H = y + (k === 1 ? 1.35 : 0.92) * h
    b.rod(x, H, z, x + k * 0.58 * h, H + 0.24 * h, z, 0.34 * h, col)
    b.cyl(x + k * h * 0.58, H + 0.7 * h, z, h * 0.33, h * 1.14, h * 0.33, 0x558255)
  }
  b.rock(x, y + 3 * h, z, 0.28 * h, 0.22 * h, 0.27 * h, 0xe34630)
}
function barrel(b, x, y, z) {
  b.cyl(x, y + 0.49, z, 0.79, 0.98, 0.79, pick(lumber))
  for (const i of [0.12, 0.77, 0.94]) b.cyl(x, y + i, z, 0.82, 0.06, 0.82, iron)
}
function wagon(b, x, y, z) {
  b.box(x, y + 0.78, z, 1.44, 0.19, 2.86, wood)
  for (const k of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      b.box(x + k * 0.65, y + 0.92 + i * 0.2, z, 0.1, 0.17, 2.85, pick(lumber))
    for (const j of [-1, 1]) {
      const X = x + k * 0.82,
        Z = z + j * 0.9
      b.add('ring', X, y + 0.65, Z, 1.34, 1.34, 1.34, dark, 0, PI / 2)
      for (let i = 0; i < 5; i++) b.box(X, y + 0.65, Z, 0.08, 0.065, 1.24, wood, (i * PI) / 5)
      b.cyl(X, y + 0.65, Z, 0.24, 0.28, 0.24, iron, 0, 0, PI / 2)
    }
  }
  b.box(x, y + 1.22, z - 0.56, 1.09, 0.88, 0.96, 0xb16c39)
  barrel(b, x, y + 0.84, z + 0.59)
}
function waterTower(b, x, y, z) {
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    b.rod(
      x + Math.cos(a) * 2,
      0,
      z + Math.sin(a) * 2,
      x + Math.cos(a) * 1.8,
      7,
      z + Math.sin(a) * 1.8,
      0.26,
      wood,
    )
    b.rod(
      x + Math.cos(a) * 2,
      1,
      z + Math.sin(a) * 2,
      x + Math.cos(a + PI / 2) * 1.8,
      6,
      z + Math.sin(a + PI / 2) * 1.8,
      0.2,
      wood,
    )
  }
  b.cyl(x, 8, z, 4.4, 3.7, 4.4, 0x995232)
  for (let i = 0; i < 4; i++) b.cyl(x, 6.4 + i, z, 4.47, 0.16, 4.47, iron)
  b.add('tip', x, 10.62, z, 5.3, 1.8, 5.3, 0x58626a)
}
function building(scene, { s, z, color, i, name }, interiors) {
  let b = new Batch()
  const tall = [0, 3, 6].includes(i),
    H = tall ? 7.7 : 5.1
  const box = (x, y, d, w, h, l, c) => b.box(s * x, y, z + d, w, h, l, c)
  const board = () => new T.Color(color).multiplyScalar(0.77 + r() * 0.39)
  const frame = i === 1 ? 0x6a4031 : 0xe8b674
  const window = (d, y) => {
    box(7.27, y, d, 0.15, 2.03, 1.73, dark)
    for (const l of [-1, 1]) {
      box(7.14, y, d + l * 0.89, 0.22, 2.16, 0.126, frame)
      box(7.12, y + l * 1.044, d, 0.28, 0.14, 2, frame)
      for (const k of [-1, 1])
        box(
          7.16,
          y + l * 0.45,
          d + k * 0.4,
          0.055,
          0.82,
          0.72,
          pick([0x56332b, 0x523531, 0x222433, 0x985334, 0xd27835]),
        )
    }
    box(7.13, y, d, 0.09, 1.94, 0.08, wood)
    box(7.13, y, d, 0.09, 0.08, 1.71, wood)
    if (i === 1) for (let j = -2; j <= 2; j++) box(7.04, y, d + j * 0.31, 0.06, 1.9, 0.054, iron)
  }
  for (let n = 0; n < Math.ceil(H / 0.265); n++) {
    const y = n * 0.265 + 0.13
    if (y > 3.1) box(7.5, y, 0, 0.33, 0.259, 11.55, board())
    else for (const k of [-1, 1]) box(7.5, y, k * 3.63, 0.33, 0.259, 4.27, board())
    for (const k of [-1, 1]) box(10.75, y, k * 5.6, 6.65, 0.267, 0.33, board())
  }
  box(14, H / 2, 0, 0.33, H, 11.5, color)
  box(10.78, 3.56, 0, 6.6, 0.25, 11.42, wood)
  box(10.8, H, 0, 7.36, 0.29, 12.1, iron)
  box(7.45, H + 0.22, 0, 0.46, 0.5, 11.86, color)
  box(7.45, H + 0.5, 0, 0.62, 0.15, 12.06, frame)
  box(6.2, 3.32, 0, 2.83, 0.16, 11.85, wood)
  box(4.94, 3.27, 0, 0.22, 0.32, 11.85, frame)
  for (let k = -13; k <= 13; k++) box(9.34, 0.045, k * 0.425, 9.01, 0.088, 0.41, pick(lumber))
  box(4.7, 0.025, 0, 0.41, 0.064, 11.62, 0xa06741)
  for (const k of [-1, 1]) {
    window(k * 3.34, 1.69)
    if (tall) {
      window(k * 3.67, 6.21)
      window(k * 1.34, 6.21)
    }
    box(7.28, H / 2, 5.54 * k, 0.32, H, 0.26, frame)
    box(7.24, 1.63, 1.53 * k, 0.42, 3.24, 0.25, frame)
    for (const d of [k * 2.1, k * 5.38]) {
      box(5.13, 1.62, d, 0.21, 3.2, 0.21, wood)
      box(5.13, 0.42, d, 0.3, 0.8, 0.3, frame)
      box(5.13, 2.99, d, 0.31, 0.21, 0.32, frame)
      b.rod(s * 5.13, 2.48, z + d, s * 5.94, 3.27, z + d, 0.16, wood, 4)
    }
    for (const d of [k * 3.65]) {
      box(5.1, 1, d, 0.13, 0.12, 3.16, wood)
      for (let a = -4; a <= 4; a++) box(5.1, 0.58, d + a * 0.31, 0.08, 0.87, 0.08, wood)
    }
    const zz = z + 1.89 * k
    b.cyl(s * 6.86, 2.35, zz, 0.32, 0.5, 0.32, 0xffbe5b)
    const light = new T.Mesh(
      new T.CylinderGeometry(0.154, 0.154, 0.39, 8),
      new T.MeshBasicMaterial({ color: 0xffcf75 }),
    )
    light.position.set(s * 6.85, 2.35, zz)
    light.scale.set(1.12, 1, 1.12)
    scene.add(light)
    for (const y of [2.08, 2.62]) b.cyl(s * 6.86, y, zz, 0.4, 0.076, 0.4, iron)
    b.rod(s * 7.3, 2.83, zz, s * 6.86, 2.63, zz, 0.07, iron)
    barrel(b, s * 6.36, 0.09, z + 4.66 * k)
    if (tall) for (let a = 0; a < 11; a++) box(5.1, 3.8, (a * 0.47 + 0.54) * k, 0.09, 1.02, 0.089, wood)
    box(12.7, 0.88, k * 4.59, 1.6, 1.6, 1.57, 0x9d5a33)
  }
  if (tall) box(5.1, 4.36, 0, 0.25, 0.14, 11.49, frame)
  box(7.15, 3.11, 0, 0.32, 0.24, 3.41, frame)
  box(7.28, 4.23, 0, 0.28, 1.52, 9.4, dark)
  sign(
    scene,
    name.toUpperCase(),
    s * 7.121,
    4.23,
    z,
    9.19,
    1.42,
    (-s * PI) / 2,
    i === 1 ? '#e3b378' : i === 3 ? '#662d25' : '#3e2720',
    i === 1 ? '#35212b' : '#ffdc98',
  )
  // Projecting signs can be read while looking down Main Street.
  const icon = ['GOODS', 'BANK', 'LAW', 'SALOON', 'HORSES', 'GUNS', 'BEDS', 'POST'][i]
  const boardGroup = new T.Group()
  boardGroup.position.set(s * 4.02, 2.73, z + 4.4)
  scene.add(boardGroup)
  const frameParts = new Batch()
  frameParts.box(s * 0.1, 0.52, 0, 2.12, 0.12, 0.13, iron)
  for (const x of [-0.46, 0.48]) frameParts.box(s * x, 0.27, 0, 0.06, 0.52, 0.08, iron)
  frameParts.box(0, 0, 0, 1.98, 0.73, 0.14, dark)
  frameParts.mesh(boardGroup, 0, 0, 0, false)
  for (const k of [-1, 1])
    sign(
      boardGroup,
      icon,
      0,
      0,
      k * 0.08,
      1.95,
      0.71,
      k === 1 ? 0 : PI,
      i === 3 ? '#852a24' : i === 1 ? '#85432a' : '#233639',
    )
  if (i === 3 || i === 0) {
    for (let k = 0; k < 10; k++)
      box(
        4.77,
        3.18,
        -5.1 + k * 1.11,
        1.13,
        0.14,
        1.11,
        k % 2 === 0 ? 0xffe0a1 : i === 3 ? 0x922d2b : 0x316b60,
      )
  }
  b.mesh(scene)
  b = new Batch()
  if (i === 3) {
    for (const k of [-1, 1]) {
      b.cyl(9.96 * s, 0.61, z + 3.96 * k, 0.25, 1.21, 0.25, wood)
      b.cyl(9.96 * s, 1.21, z + 3.96 * k, 1.75, 0.14, 1.75, 0x175645)
      b.cyl(9.96 * s, 1.35, z + 3.96 * k, 0.14, 0.29, 0.14, brass)
    }
  }
  if (i === 2) for (let k = 0; k < 9; k++) box(8.15 + 0.43 * k, 1.62, 3.26, 0.065, 3.21, 0.073, iron)
  if (i === 5)
    for (let k = -2; k <= 2; k++) {
      const zz = z + 4.87
      b.rod(s * (10 + 0.45 * k), 0.42, zz, s * (10.35 + 0.45 * k), 2.31, zz, 0.093, iron)
      box(10 + 0.45 * k, 0.59, 4.87, 0.23, 0.84, 0.13, wood)
    }
  // Interiors and shopkeepers
  box(12.58, 0.63, 0, 1, 1.14, 7.32, wood)
  box(12.54, 1.24, 0, 1.28, 0.12, 7.56, 0xd18b4c)
  box(10.25, 0.1, 0, 3.36, 0.026, 4.7, i % 2 === 0 ? 0x753434 : 0x33565e)
  for (const k of [-1, 1]) box(10.25, 0.117, k * 2.16, 3.32, 0.012, 0.08, brass)
  for (let j = 0; j < 3; j++) {
    box(13.6, 0.98 + j * 0.78, 0, 0.67, 0.1, 8, wood)
    for (let u = -6; u <= 6; u++) {
      const h = 1.04 + j * 0.78,
        d = u * 0.55
      const col = pick([0x426848, 0xbb6c37, 0xf9bd6c, 0x46332e])
      if (i === 1) {
        for (let k = 0; k < 2; k++)
          box(13.56, h + 0.09 + k * 0.157, d, 0.4, 0.147, 0.47 - k * 0.045, brass)
      } else if (i === 3) {
        b.add(6, 13.53 * s, h + 0.18, z + d, 0.211, 0.36, 0.21, col)
        b.add(6, 13.53 * s, h + 0.414, z + d, 0.089, 0.156, 0.088, col)
        b.add(6, 13.53 * s, h + 0.185, z + d, 0.219, 0.124, 0.219, 0xeac28a)
        b.add(6, 13.53 * s, h + 0.493, z + d, 0.094, 0.058, 0.094, 0xbf8037)
      } else if (i === 4) {
        b.cyl(s * 13.52, h + 0.048, z + d, 0.51, 0.064, 0.47, col)
        b.cyl(s * 13.52, h + 0.152, z + d, 0.316, 0.19, 0.309, col)
        b.cyl(s * 13.52, h + 0.096, z + d, 0.329, 0.053, 0.324, 0x452421)
      } else if (i === 7 || i === 6) {
        box(13.53, h + 0.34, d + 0.263, 0.61, 0.714, 0.05, wood)
        if (i === 7) {
          box(13.53, h + 0.121, d, 0.54, 0.23, 0.41, 0xd9ab70)
          box(13.529, h + 0.121, d, 0.578, 0.24, 0.039, 0x492322)
        } else {
          box(13.71, h + 0.42, d, 0.15, 0.136, 0.103, brass)
          b.add('ring', s * 13.6, h + 0.32, z + d, 0.171, 0.18, 0.195, brass, 0, PI / 2)
          box(13.55, h + 0.19, d, 0.062, 0.21, 0.054, brass)
        }
      } else {
        box(13.53, h + 0.214, d, 0.5, 0.422, 0.5, i === 5 ? 0x735139 : col)
        box(13.264, h + 0.218, d, 0.042, 0.119, 0.285, 0xefd096)
        if (i === 2 || i === 5) box(13.254, h + 0.21, d, 0.046, 0.08, 0.14, iron)
      }
    }
  }
  for (const k of [-1, 1]) {
    b.oval(s * 12.78, 2.03, z + k * 0.088, 0.043, 0.064, 0.046, dark)
    b.rod(s * 13, 1.78, z + k * 0.28, s * 12.59, 1.33, z + k * 0.31, 0.16, 0x4e4131)
  }
  box(12.76, 1.91, 0, 0.09, 0.064, 0.24, dark)
  box(13, 1.48, 0, 0.48, 0.79, 0.66, 0x29323b)
  b.oval(s * 12.96, 1.99, z, 0.47, 0.58, 0.42, 0xbf7a50)
  b.cyl(s * 12.96, 2.23, z, 0.89, 0.082, 0.89, dark)
  b.cyl(s * 12.96, 2.33, z, 0.55, 0.29, 0.55, dark)
  if (i === 1) {
    box(12, 1.01, 2.86, 1.25, 1.86, 1.32, iron)
    b.cyl(s * 11.32, 1.25, z + 2.86, 0.71, 0.15, 0.71, brass, 0, 0, PI / 2)
  }
  if (i === 2)
    sign(scene, 'WANTED', 6.99 * s, 1.81, z - 2.06, 0.86, 1.18, (-s * PI) / 2, '#eecc90', '#44211c')
  interiors.push({ x: s * 10, z, obj: b.mesh(scene) })
  return boardGroup
}
