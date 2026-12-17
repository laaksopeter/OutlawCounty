import { T, Batch, canvas, pixel, sign, PI } from './art.js'
import { lit } from './lamps.js'
import { cowboy, horse } from './models.js'
import { cropStage, robbery } from './living.js'
import {
  wagons,
  town,
  districts,
  fields,
  pump,
  assay,
  farm,
  foundry,
  hall,
  fort,
  pine,
  wash,
  relay,
  ridge,
  canyon,
  dock,
  ground,
  trackZ,
  rng,
  dist,
  obstacle,
  routes,
  onTrail,
} from './geo.js'

const oak = 0x8e4928,
  trim = 0xf0cb88,
  wood = 0x643225,
  iron = 0x3c3240,
  red = 0xa42b1d,
  blue = 0x33626b
const group = (scene, place) => {
  const g = new T.Group()
  scene.add(g)
  g.position.set(place.x, ground(place.x, place.z), place.z)
  return g
}
function country(scene) {
  const r = rng(7333)
  const c = canvas(3072, 3072),
    scale = 3072 / 860.16
  c.translate(1536, 1536)
  c.scale(scale, scale)
  c.fillStyle = '#d88f50'
  c.fillRect(-431, -431, 862, 862)
  for (const [x, z, rad, color] of [
    [201, 154, 115, '#99a84e'],
    [324, -101, 214, '#748849'],
    [-146, 302, 101, '#9e8846'],
    [-207, -186, 155, '#ad5742'],
    [-90, -305, 168, '#c26339'],
    [160, -321, 141, '#aa8a55'],
  ]) {
    const g = c.createRadialGradient(x, z, rad * 0.4, x, z, rad)
    g.addColorStop(0, color)
    g.addColorStop(1, color + '00')
    c.fillStyle = g
    c.fillRect(x - rad, z - rad, 2 * rad, 2 * rad)
  }
  for (let i = 0; i < 135000; i++) {
    c.fillStyle = i % 3 ? '#662a1c13' : '#ffcf851e'
    c.fillRect((r() - 0.5) * 860, (r() - 0.5) * 860, 0.32 + r() * 3, 0.25 + r() * 1.4)
  }
  for (const path of routes) {
    c.beginPath()
    for (const [x, z] of path) c.lineTo(x, z)
    for (const [width, color] of [
      [6, '#99523448'],
      [4.6, '#e69850bb'],
      [3.8, '#ffbd6e9c'],
      [2.2, '#98552d88'],
      [1.82, '#e79e56'],
    ]) {
      c.strokeStyle = color
      c.lineWidth = width
      c.lineJoin = 'round'
      c.stroke()
    }
  }
  const outer = []
  // Central town keeps its fine collision surface. Surround it with eight terrain tiles.
  const step = 286.72
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      if (!i && !j) continue
      const g = new T.PlaneGeometry(step, step, 80, 80).rotateX(-PI / 2),
        pos = g.attributes.position
      for (let k = 0; k < pos.count; k++) {
        let x = pos.getX(k) + i * step,
          z = pos.getZ(k) + j * step
        // Overlap the town border to hide sub-pixel seams between different grids.
        if (i && Math.abs(x - i * step * 0.5) < 0.01) x -= i * 0.54
        if (j && Math.abs(z - j * step * 0.5) < 0.01) z -= j * 0.54
        pos.setXYZ(k, x, ground(x, z), z)
        g.attributes.uv.setXY(k, 0.5 + x / (3 * step), 0.5 - z / (3 * step))
      }
      g.computeVertexNormals()
      outer.push(g)
    }
  const cells = []
  for (let x0 = -400; x0 < 400; x0 += 50)
    for (let z0 = -400; z0 < 400; z0 += 50) {
      const b = new Batch(),
        under = new Batch()
      for (let i = 0; i < 117; i++) {
        const x = x0 + r() * 50,
          z = z0 + r() * 50
        if (
          Math.max(Math.abs(x), Math.abs(z)) < 120 ||
          Math.abs(z - trackZ) < 4 ||
          wagons.some((o) => Math.hypot(x - o.x, z - o.z) < 7) ||
          districts.some((o) => Math.hypot(x - o.x, z - o.z) < 24) ||
          [wash, pine, canyon].some((o) => Math.hypot(x - o.x - 27, z - o.z - 27) < 17) ||
          onTrail(x, z, 3.1)
        )
          continue
        const y = ground(x, z) - 0.15
        const woods = x > 188 && z < 22,
          prairie = x > 91 && z > 106
        if (i < (woods ? 17 : 4)) {
          const h = (woods ? 5 : 3) + r() * 4
          if (woods || prairie || z < -220) {
            b.add(5, x, y + h * 0.27, z, 0.46, h * 0.73, 0.48, wood)
            for (let j = 0; j < 3; j++) {
              const w = (0.68 - j * 0.13) * h
              const color = woods ? [0x24473b, 0x426039, 0x74823b] : [0x6c4927, 0xbc7124, 0xf6af31]
              b.add(
                woods ? 'tip' : 'o',
                x,
                y + h * (0.45 + j * 0.22),
                z,
                w,
                h * 0.57,
                w,
                color[j],
                0,
                i * 0.24,
              )
            }
          } else {
            b.add(6, x, y + h * 0.21, z, 0.42, h * 0.53, 0.45, 0x476934)
            for (const k of [-1, 1]) {
              b.rod(x, y + h * 0.22, z, x + k * 0.69, y + h * 0.29, z, 0.31, 0x517738, 5)
              b.add(5, x + k * 0.69, y + h * 0.34, z, 0.32, h * 0.17, 0.31, 0x577734)
            }
          }
          obstacle(x, z, 0.46, 0.46, h)
          c.fillStyle = '#59321f55'
          c.beginPath()
          c.ellipse(x, z, 1.85, 1, 0, 0, PI * 2)
          c.fill()
        } else if (i < 20) {
          const s = 0.78 + r() * 1.91
          b.rock(x, y + 0.11, z, s, s * 0.73, s * 0.68, i % 2 ? 0xac5635 : 0x87412c, 0, x, 0.25)
          obstacle(x, z, s * 0.63, s * 0.54, s * 0.37)
        } else {
          const size = 0.4 + r() * 0.86
          for (let k = -1; k <= 1; k++)
            under.add(
              'tip',
              x + k * 0.16,
              y + 0.22,
              z,
              0.29,
              size,
              0.31,
              k === 0 ? 0x9e7a37 : prairie ? 0x728531 : 0xc58c32,
              k * 0.22,
              0,
              -k * 0.44,
            )
        }
      }
      if (b.p.length)
        cells.push({
          x: x0 + 25,
          z: z0 + 25,
          plants: b.mesh(scene),
          brush: under.mesh(scene, 0, 0, 0, false),
        })
    }
  const material = lit(new T.MeshLambertMaterial({ map: pixel(c) }), true)
  for (const geo of outer) {
    const mesh = new T.Mesh(geo, material)
    mesh.receiveShadow = true
    scene.add(mesh)
  }
  const cliffs = new Batch()
  for (const side of [-1, 1])
    for (let ax = 0; ax < 2; ax++)
      for (let i = -410; i < 430; i += 14) {
        if (!ax && Math.abs(i - trackZ) < 20) continue
        let d = side * (402 + r() * 13),
          x = ax ? i : d,
          z = ax ? d : i
        let h = 12 + Math.pow(r(), 2) * 42
        if (ax && side < 0 && Math.abs(i) < 84) h += 38 * Math.pow(Math.sin(i * 0.056), 2)
        for (let j = 0; j < 4; j++)
          cliffs.add(
            7,
            x,
            h * (0.1 + j * 0.23) - 4,
            z,
            38 - j * 2,
            h * 0.29 + 6,
            38 - j * 2,
            [0x8c3a31, 0xb0492d, 0xc1613a, 0xdb7a40][j],
            0,
            i * 0.33,
          )
      }
  cliffs.mesh(scene, 0, 0, 0, false)
  return (p, quality) => {
    for (const cell of cells) {
      const d = dist(p, cell)
      cell.plants.visible = d < [135, 192, 268][quality]
      cell.brush.visible = d < [57, 86, 114][quality]
    }
  }
}
function facade(g, b, name, x, z, width, tint, tall = false) {
  const h = tall ? 6.8 : 4.6
  b.box(x, h / 2 - 0.15, z, width, h + 0.4, 6, tint)
  for (const k of [-1, 1]) {
    b.box(x, h + 0.61, z + 1.55 * k, width + 0.63, 0.2, 3.5, iron, 0.36 * k)
    b.box(x + k * (width / 2 - 0.16), h / 2, z + 3.07, 0.19, h, 0.24, trim)
    b.box(x + width * 0.31 * k, 1.93, z + 3.04, 1.35, 1.72, 0.15, wood)
    b.box(x + width * 0.31 * k, 1.93, z + 3.125, 1.14, 1.48, 0.05, 0xffb037)
    for (let j = -1; j < 2; j++)
      b.box(x + width * 0.31 * k + j * 0.48, 1.93, z + 3.16, 0.06, 1.54, 0.06, iron)
    b.box(x + width * 0.31 * k, 1.93, z + 3.17, 1.2, 0.08, 0.06, wood)
    if (tall) b.box(x + k * 1.44, 5.87, z + 3.05, 0.95, 1.48, 0.16, 0x39293b)
  }
  b.box(x, 0.08, z + 3.6, width + 0.5, 0.24, 1.6, oak)
  b.box(x, 1.48, z + 3.075, 1.65, 2.76, 0.19, wood)
  for (let i = -2; i <= 2; i++) b.box(x + i * 0.3, 1.48, z + 3.19, 0.264, 2.52, 0.055, oak)
  b.box(x, 3.28, z + 3.56, width + 0.4, 0.14, 2, wood, 0.21)
  b.box(x, 4.42, z + 3.1, width + 0.31, 1.96, 0.25, tint)
  b.box(x, 5.49, z + 3.1, width + 0.54, 0.17, 0.55, trim)
  sign(g, name, x, 4.42, z + 3.25, width - 0.55, 1.4, 0, '#39201d')
  sign(g, name, x, 3.05, z - 3.06, width - 0.47, 1.26, PI, '#472621')
  for (const k of [-1, 1]) {
    b.box(x + width * 0.41 * k, 1.67, z + 4.3, 0.19, 3.16, 0.18, oak)
    b.box(x + width * 0.41 * k, 2.4, z + 4.46, 0.25, 0.46, 0.21, 0xffc051)
  }
}
function tower(b, x, z, h, water) {
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      b.rod(x + 1.64 * k, 0, z + j * 1.64, x + k * 0.89, h, z + j * 0.89, 0.18, wood)
      b.rod(x + 1.55 * k, 0.62, z + 1.55 * j, x - 1.06 * k, h * 0.78, z + j * 1.06, 0.13, oak)
    }
  b.box(x, h, z, 3.99, 0.31, 3.99, wood)
  if (water) {
    b.cyl(x, h + 1.64, z, 3.75, 3.1, 3.75, oak)
    for (let j = 0; j < 4; j++) b.cyl(x, h + 0.4 + j * 0.85, z, 3.85, 0.13, 3.85, iron)
    b.add('tip', x, h + 3.78, z, 4.62, 1.35, 4.62, red)
  }
}
function buildings(scene, o) {
  const g = group(scene, o),
    b = new Batch()
  if (o === ridge) {
    const r = rng(147)
    const level = (x, z) => ground(o.x + x, o.z + z) - ground(o.x, o.z)
    // Mirror, summit cairn, prickly pear and the scrub around the lookout.
    const base = level(-8, -1)
    for (let i = 0; i < 5; i++)
      b.rock(
        -8,
        base + i * 0.59,
        -1,
        5 - i * 0.66,
        2.4 - i * 0.25,
        4.21 - i * 0.41,
        [0x943932, 0x9e452d, 0xbc5633, 0xc77641, 0xe08144][i],
        0,
        i * 0.64,
      )
    b.rod(-8, base + 2, -1, -8, base + 4.44, -1, 0.16, wood)
    b.box(-8, base + 4.26, -1, 1.23, 1.01, 0.23, trim, 0.32, -0.29)
    b.box(-8, base + 4.31, -1.12, 1.03, 0.79, 0.16, 0xfffac3, 0.32, -0.29)
    const y = level(6.1, 1)
    b.rod(6.1, y - 0.35, 1, 6.1, y + 1.83, 1, 0.17, wood)
    sign(g, 'EAGLE RIDGE', 6.1, y + 1.57, 1.11, 3.17, 0.61, -0.24)
    for (let i = 0; i < 330; i++) {
      const x = (r() - 0.5) * 34,
        z = (r() - 0.66) * 26,
        y = level(x, z)
      if (Math.abs(x) < 2.7 || onTrail(x + o.x, z + o.z, 2.3)) continue
      if (i < 75) {
        const a = 0.25 + r() * 0.96
        b.rock(x, y - 0.06, z, a, 0.67 * a, a * 0.8, i % 2 ? 0xb55e38 : 0xd07e46, 0, x)
      } else if (i < 104) {
        for (let j = -1; j <= 1; j++) {
          const h = 0.61 + r() * 0.63
          b.oval(x + j * 0.29, y + h * 0.32, z, 0.48, h, 0.33, 0x5b7632, 0, x * 0.22, -0.49 * j)
          b.oval(x + j * 0.47, y + h * 0.77, z, 0.16, 0.2, 0.16, 0xff4334)
        }
      } else
        for (let k = -2; k <= 2; k++)
          b.add(
            'tip',
            x + k * 0.12,
            y + 0.17,
            z + r() * 0.19,
            0.19,
            r() * 0.58 + 0.4,
            0.2,
            k ? 0xae7828 : 0xe9ab48,
            0,
            x,
            -k * 0.36,
          )
    }
  } else if (o === assay) {
    facade(g, b, 'CLAIMS', 1, -4, 5.8, blue)
  } else {
    const color = [red, 0x955135, wood, blue, 0xe6c17c, 0x834832, iron, 0x426563, 0xa56837, 0x843321][
      districts.indexOf(o)
    ]
    facade(g, b, o.name.toUpperCase(), 0, -8, 10, color, [pine, hall, foundry].includes(o))
    if ([pine, hall, foundry].includes(o)) {
      const shops =
        o === pine ? ['TIMBER', 'POST'] : o === hall ? ['COURT', 'PRESS'] : ['ASSAY', 'SUPPLY']
      for (let j = 0; j < 2; j++) facade(g, b, shops[j], j ? 14 : -14, -5, 7, j ? red : 0x994b2d)
    }
    if (o === farm) {
      tower(b, 15.8, 5, 7, false)
      b.cyl(-10, 3, -9, 4, 6.5, 4, 0xbc9c74)
      for (let i = 0; i < 5; i++) b.cyl(-10, 1 + i, -9, 4.12, 0.13, 4.12, wood)
      b.add('tip', -10, 7.17, -9, 4.72, 2.16, 4.72, red)
      for (let i = -5; i <= 5; i++) {
        if (i !== 0) b.box(i * 3, 1, 19, 0.21, 2, 0.21, wood)
        if (i < 5 && i !== -1 && i !== 0)
          for (const k of [0.5, 1.28]) b.box(i * 3 + 1.5, k, 19, 3.12, 0.17, 0.17, oak)
      }
    }
    if (o === fort) {
      for (const k of [-1, 1]) {
        tower(b, k * 11, -5, 6, false)
        b.box(k * 11, 7, -5, 3.9, 2, 4, oak)
        for (let i = 0; i < 15; i++) {
          b.cyl(k * 12, 1.74, -12 + i, 1, 4.55, 1, wood)
          b.add('tip', k * 12, 4.4, -12 + i, 1, 0.88, 1, oak)
        }
      }
    }
    if (o === hall) {
      for (const x of [-4, -2, 2, 4]) b.cyl(x, 1.72, -3.54, 0.35, 3.3, 0.37, trim)
      b.cyl(0, 8.06, -8, 4.1, 2.25, 4.1, trim)
      b.add('tip', 0, 10.25, -8, 5, 2.7, 5, blue)
    }
    if (o === foundry) {
      for (const k of [-1, 1]) {
        b.cyl(k * 4, 5.3, -11, 1.88, 11, 1.9, 0x77352a)
        for (let j = 0; j < 4; j++) b.cyl(k * 4, 8.3 + j * 0.83, -11, 2, 0.23, 2, iron)
      }
    }
    if (o === relay || o === pine || o === dock) {
      const x = o === pine ? 22 : 9
      tower(b, x, -8, 8, true)
      for (let j = 0; j < 5; j++) b.box(-6 - j * 2, 1.3, -10, 0.19, 6, 0.19, oak)
    }
    if (o === dock) {
      for (let i = 0; i < 16; i++) b.box(-9 + i * 1.21, 0.19, 8, 1.15, 0.23, 5.95, oak)
      for (let i = 0; i < 9; i++) b.box(-7 + i * 1.6, 0.69, 10, 0.21, 1.6, 0.2, wood)
    }
    if (o === canyon || o === wash) {
      for (const k of [-1, 1])
        for (let j = 0; j < 4; j++) {
          b.add(
            7,
            k * (16 + j),
            3 + j * 1.28,
            -12,
            12 - j,
            9 + j,
            16 - j * 1.6,
            [0xa2402a, 0xbb5936, 0x843633, 0xc5763b][j],
            0,
            k * 0.37,
          )
        }
    }
  }
  b.mesh(g)
  return g
}
function crops(scene) {
  const groupFarm = group(scene, farm)
  const dirt = new Batch(),
    plants = []
  const rotor = new Batch()
  for (let j = 0; j < 10; j++) {
    const a = (PI * j) / 5
    rotor.box(
      1.62 * Math.sin(a),
      1.62 * Math.cos(a),
      0,
      0.61,
      2.2,
      0.16,
      j % 2 ? 0xd6cd99 : 0xc9431b,
      0,
      0,
      -a,
    )
  }
  rotor.cyl(0, 0, 0, 0.6, 0.6, 0.6, iron, PI / 2)
  const wheel = rotor.mesh(groupFarm, pump.x - farm.x + 1.8, 8.8, 6.8)
  sign(groupFarm, 'WATER', 14, 1.4, 5, 2.29, 0.5, 0)
  for (const plot of fields) {
    const x = plot.x - farm.x
    const corn = new Batch(),
      fruit = new Batch(),
      sprouts = new Batch()
    dirt.box(x, 0.024, 12, 7, 0.12, 9, 0x793c23)
    dirt.box(x - 3, 1.01, 16, 0.14, 2, 0.16, oak)
    sign(groupFarm, plot.name, x - 3, 1.72, 16.09, 1.76, 0.57, 0)
    for (let i = -2; i <= 2; i++) {
      dirt.box(x + i * 1.36, 0.12, 12, 0.81, 0.18, 8.6, 0x995432)
      for (let j = -3; j <= 3; j++) {
        const a = i * 1.36
        corn.rod(a, 0, j, a, 1.77, j, 0.1, 0x858931)
        for (const k of [-1, 1]) corn.rod(a, 0.72, j, a + 0.48 * k, 1.31, j, 0.17, 0x90a43c, 4)
        corn.oval(a + 0.11, 1.3, j, 0.32, 0.56, 0.34, 0xffbe27)
        fruit.rock(a, 0.36, j, 0.96, 0.78, 0.94, 0xff741c)
        fruit.add(5, a, 0.76, j, 0.15, 0.41, 0.12, 0x56692b)
        sprouts.rock(a, 0.19, j, 0.45, 0.35, 0.57, 0x6d8729)
      }
    }
    plants.push([sprouts, corn, fruit].map((b) => b.mesh(groupFarm, x, 0.21, 12)))
  }
  dirt.mesh(groupFarm)
  const pipe = new Batch()
  for (let i = -2; i <= 2; i++) pipe.cyl(i * 8, 0.42, 12, 0.22, 9, 0.22, iron, PI / 2)
  const upgrade = pipe.mesh(groupFarm)
  return (w, p) => {
    groupFarm.visible = dist(p, farm) < 128
    wheel.rotation.z = w.time * 0.79
    upgrade.visible = !!w.life.mill
    plants.forEach((types, i) => {
      const c = w.life.crops[i],
        stage = cropStage(w, c)
      for (const [j, o] of types.entries()) {
        o.visible = stage === 1 ? j === 0 : stage >= 2 && j === c.kind + 1
        o.scale.y = stage === 2 ? Math.min(0.96, 0.23 + (w.time - c.planted) * 0.019) : 1
      }
    })
  }
}
// A transfer changes the nameplate over the door for every rider.
function ownership(scene) {
  const boards = [
    ['farm', farm, 'Grower', 0, 2.97, -4.61],
    ['mine', assay, 'Silver Cut', 1, 2.97, -0.62],
    ['mayor', hall, 'Mayor', 0, 2.97, -4.61],
    ['bank', town[1], 'Banker'],
    ['sheriff', town[2], 'Sheriff'],
    ['saloon', town[3], 'Host'],
  ].map(([key, place, title, dx, y, dz]) => ({ key, place, title, dx, y, dz }))
  return (l, p) => {
    for (const b of boards) {
      const { key, place: o, title, dx, y, dz } = b,
        name = l.deeds[key]?.name
      if (b.last !== name) {
        if (b.panel) {
          scene.remove(b.panel)
          b.panel.geometry.dispose()
          b.panel.material.map.dispose()
          b.panel.material.dispose()
          b.panel = null
        }
        b.last = name
        if (name) {
          const caption = title + ' · ' + name
          b.panel = o.s
            ? sign(scene, caption, o.s * 6.95, 2.93, o.z, 3.17, 0.45, (-o.s * PI) / 2, '#184442')
            : sign(scene, caption, o.x + dx, ground(o.x, o.z) + y, o.z + dz, 3.87, 0.5, 0, '#184442')
        }
      }
      if (b.panel) b.panel.visible = dist(p, o) < 42
    }
  }
}
export function territory(scene, buildWagon) {
  const drivers = wagons.map((o, i) => {
    const cart = new Batch(),
      x = o.x + o.side * 1.9
    buildWagon(cart, 0, 0, 0)
    cart.rod(0, 1.14, 1.22, 0, 3.33, 1.22, 0.09, wood)
    cart.box(0.48, 3.02, 1.22, 1.02, 0.63, 0.074, red)
    return { o, n: cowboy(scene, 'local', i + 1), cart: cart.mesh(scene, x, ground(x, o.z), o.z) }
  })
  const owners = ownership(scene)
  const terrain = country(scene),
    grow = crops(scene)
  const sites = [...districts, assay].map((o) => ({ o, g: buildings(scene, o) }))
  const folk = [farm, foundry, pine, hall, relay, assay, dock, wash, canyon].map((o, i) => ({
    o,
    n: cowboy(scene, 'local', i),
  }))
  const captive = cowboy(scene, 'local', 7),
    ruth = cowboy(scene, 'local', 3),
    mount = horse(scene, 3)
  const lawFlag = new Batch()
    .box(0, 0.92, 0, 0.14, 2, 0.14, wood)
    .box(0.76, 1.68, 0, 1.51, 0.69, 0.13, red)
    .mesh(scene, hall.x - 5, 0, hall.z)
  const crate = new Batch().box(0, 0.45, 0, 1.34, 0.89, 0.8, oak)
  for (const side of [-1, 1]) crate.box(side * 0.38, 0.48, 0, 0.15, 0.94, 0.86, iron)
  const box = crate.mesh(scene)
  const clinic = new Batch()
    .box(0, 0, 0, 0.25, 1.13, 0.14, red)
    .box(0, 0, 0, 1.13, 0.25, 0.14, red)
    .mesh(scene, hall.x, 2.58, hall.z - 4.6)
  const crew = [0, 1, 2].map((i) => cowboy(scene, 'local', i + 1))
  function display(model, o, p, dt, a = PI) {
    model.root.visible = !!o && dist(o, p) < 65
    if (model.root.visible)
      model.update({ x: o.x, z: o.z, a, pace: o.pace || 0, mounted: o.mounted }, dt)
  }
  return (w, p, dt, quality) => {
    terrain(p, quality)
    grow(w, p)
    owners(w.life, p)
    const l = w.life
    for (const { o, n, cart } of drivers) {
      cart.visible = dist(p, o) < 110
      display(n, o, p, dt, PI * 0.62)
    }
    for (const { o, g } of sites) g.visible = dist(p, o) < [139, 194, 252][quality]
    for (const { o, n } of folk) display(n, { x: o.x - 1.8, z: o.z - 2.74 }, p, dt, PI + 0.46)
    crew.forEach((n, i) =>
      display(
        n,
        i < l.crew && { x: -85 + i * 2.75, z: -67 + Math.sin(w.time * 1.31 + i) * 0.7, pace: 1 },
        p,
        dt,
        0,
      ),
    )
    display(
      ruth,
      l.chapter === 2
        ? fort
        : l.chapter === 3
          ? pine
          : l.chapter === 4
            ? hall
            : l.solution === 'union'
              ? farm
              : null,
      p,
      dt,
    )
    const rider = w.players.find((q) => l.case?.captor === q.cid)
    const captiveAt = rider
      ? {
          x: rider.x - Math.sin(rider.a) * 2.8,
          z: rider.z + Math.cos(rider.a) * 2.8,
          mounted: rider.mounted,
          pace: rider.pace,
        }
      : l.case?.stage === 2
        ? l.case.site
        : null
    display(captive, captiveAt, p, dt, rider?.a)
    display(mount, rider?.mounted ? { ...captiveAt, mounted: false } : null, p, dt, rider?.a)
    box.visible = !!l.robbery && !l.robbery.carrier
    if (box.visible) {
      const o = robbery[l.robbery.index]
      box.position.set(o.x, 0, o.z)
    }
    lawFlag.visible = !!l.election
    clinic.visible = l.school
  }
}
