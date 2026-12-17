import { T, PI, canvas, Batch, sign } from './art.js'
import { town, camp, hide, grave, rng } from './geo.js'
const oak = 0x985232,
  gilt = 0xe4a54f,
  bronze = 0x875533,
  wood = 0x603027,
  ink = 0x32222a,
  canvasWhite = 0xfbdc9b
function tub(b, x, y, z, h, col) {
  b.cyl(x, y + h * 0.5, z, h * 0.94, h, h * 0.92, col)
  for (const k of [0.11, 0.79, 0.95]) b.cyl(x, y + h * k, z, h, 0.066, h, ink)
  b.cyl(x, y + h, z, h * 0.92, 0.036, h * 0.92, 0x3c2121)
}
function flowerBarrel(b, x, y, z, i) {
  tub(b, x, y, z, 0.64, oak)
  for (let j = 0; j < 10; j++) {
    const X = x + Math.sin(j * 2.4) * 0.28,
      Z = z + Math.cos(j * 2.4) * 0.28
    b.add('tip', X, y + 0.81, Z, 0.18, 0.55, 0.2, j % 2 ? 0x70923e : 0x445631, 0.5, j * 0.7)
    if (j % 3)
      b.oval(
        X,
        y + 1 + 0.096 * Math.sin(j),
        Z,
        0.19,
        0.19,
        0.2,
        [0xd93421, 0xffb323, 0xff7743][(i + j) % 3],
      )
  }
}
function crate(b, x, y, z, s) {
  b.box(x, y + s * 0.5, z, s, s, s, 0xb26d38)
  for (const k of [-1, 1]) {
    for (const h of [0.11, 0.88]) {
      b.box(x, y + s * h, z + k * s * 0.52, s * 1.06, 0.09, 0.06, wood)
      b.box(x + s * k * 0.52, y + s * h, z, 0.06, 0.09, s * 1.12, wood)
    }
    b.box(x, y + s * 0.48, z + s * k * 0.52, s * 1.28, 0.074, 0.08, oak, 0, 0, 0.7 * k)
    b.box(x + s * k * 0.52, y + s * 0.48, z, 0.08, 0.074, s * 1.28, oak, 0.7 * k)
  }
}
function streetFurniture(b, s, z, i) {
  // Keep doorways and the riding lane open.
  for (const k of [-1, 1]) {
    const zz = z + k * 3.68
    b.box(s * 4.96, 1.07, zz, 0.44, 0.18, 2.57, 0x77452c)
    for (let j = -3; j <= 3; j++) {
      const color = i === 4 || i === 5 ? 0xb7823e : (j + i) % 2 ? 0x834424 : 0x415f30
      const X = s * 4.96,
        Z = zz + j * 0.32
      b.oval(X, 1.26, Z, 0.39, 0.43, 0.43, color)
      if (i !== 4 && i !== 5)
        b.oval(X, 1.49, Z, 0.17, 0.19, 0.19, [0xffad21, 0xf34c32, 0xded23c][(j + 3 + i) % 3])
    }
    flowerBarrel(b, s * 5.52, 0.09, z + k * 1.98, i)
    if (i === 1) {
      // Sandstone pilasters and arched masonry.
      for (let j = 0; j < 11; j++)
        b.box(7.03 * s, 0.17 + j * 0.288, z + k * 1.63, 0.36, 0.275, 0.44, j % 2 ? 0xd4a87a : 0xf6cc8b)
      for (let j = 0; j < 13; j++)
        b.box(7.08 * s, 0.17 + j * 0.29, z + k * 5.33, 0.31, 0.279, 0.51, j % 2 ? 0xdfb986 : 0xffd59b)
    }
    for (let m = 0; m < 5; m++) {
      const h = 0.15 + 0.052 * m
      b.box(
        7.18 * s,
        5.12 - h,
        z + k * (5.27 - 0.26 * m),
        0.42,
        0.16,
        0.24,
        i === 1 ? 0x92522e : canvasWhite,
      )
    }
    for (const m of [-1, 1]) {
      b.box(6.93 * s, 2.32, z + k * 1.89 + m * 0.17, 0.085, 0.57, 0.054, ink)
      b.box(s * 5.09, 3.17, zz + m * 0.93, 0.18, 0.24, 0.16, gilt)
    }
    if ([0, 3, 6].includes(i)) {
      b.box(5.18 * s, 4.58, zz, 0.71, 0.36, 2.65, oak)
      for (let j = 0; j < 11; j++) {
        const height = 4.86 + 0.055 * Math.sin(j)
        b.oval(s * 5.14, height, zz + (j - 5) * 0.238, 0.52, 0.46, 0.42, 0x5a742f)
        if (j % 2)
          b.oval(
            s * 4.92,
            height + 0.17,
            zz + (j - 5) * 0.238,
            0.24,
            0.22,
            0.19,
            i === 3 ? 0xed4925 : 0xfac622,
          )
      }
    }
  }
  const tall = [0, 3, 6].includes(i),
    h = tall ? 7.7 : 5.1
  b.box(s * 7.49, h + 0.88, z, 0.43, 0.78, 7.52, i === 1 ? 0xad7b4c : wood)
  b.box(s * 7.49, h + 1.28, z, 0.75, 0.16, 7.72, canvasWhite)
  for (const k of [-1, 1]) {
    b.box(s * 7.44, h + 0.77, z + k * 3.81, 0.49, 1.45, 0.34, oak)
    b.cyl(s * 7.44, h + 1.58, z + k * 3.81, 0.43, 0.26, 0.43, gilt)
  }
  b.box(12.23 * s, h + 0.87, z + 3.54, 0.87, 2.32, 0.95, 0x773830)
  for (let j = 0; j < 3; j++) b.box(s * 12.23, h + 1.74 + j * 0.126, z + 3.54, 1, 0.07, 1.09, wood)
  if (i === 0 || i === 3) {
    for (let k = 0; k < 10; k++) {
      const color = k % 2 === 0 ? canvasWhite : i === 3 ? 0xbc2925 : 0x267069
      b.box(4.22 * s, 3.03, z - 5.1 + k * 1.11, 0.12, 0.29, 1.11, color)
      b.oval(4.22 * s, 2.9, z - 5.1 + k * 1.11, 0.145, 0.35, 1.1, color)
    }
  }
  if (i === 4 || i === 5) {
    for (const k of [-1, 1]) {
      b.add(
        'ring',
        s * 4.79,
        1.72,
        z + 3.08 + k * 0.11,
        1.03,
        1.03,
        0.86,
        k > 0 ? 0xdca951 : 0xc69047,
        0,
        PI / 2,
      )
    }
  }
  if (i === 0) {
    crate(b, s * 4.51, 0.08, z + 4.54, 0.9)
    for (let j = 0; j < 12; j++)
      b.oval(
        s * (4.3 + 0.18 * (j % 3)),
        1.05,
        z + 4.22 + 0.195 * Math.floor(j / 3),
        0.24,
        0.22,
        0.22,
        j % 3 ? 0xc6301d : 0x99ab31,
      )
  }
}
function interior(b, s, z, i, light) {
  const c = 0x52271d
  for (let j = -3; j <= 3; j++) {
    // Wood panels and brass fittings at counter height.
    b.box(12.041 * s, 0.68, z + j * 1.012, 0.092, 0.92, 0.916, c)
    b.box(11.986 * s, 0.68, z + j * 1.012, 0.052, 0.77, 0.79, oak)
    b.oval(11.942 * s, 1, z + j * 1.012, 0.061, 0.092, 0.091, gilt)
  }
  b.box(s * 11.86, 1.213, z, 0.104, 0.075, 7.6, bronze)
  b.box(s * 12.08, 0.19, z, 0.17, 0.23, 7.3, wood)
  for (const k of [-1, 1]) {
    b.box(s * 8.33, 3.32, z + k * 3.87, 0.28, 0.31, 3.21, wood)
    b.box(s * 10.79, 3.32, z + k * 2.67, 6.29, 0.32, 0.28, wood)
    const x = 10.98 * s,
      Z = z + k * 2.64
    b.cyl(x, 3.02, Z, 0.069, 0.64, 0.069, ink)
    b.add('tip', x, 2.82, Z, 0.85, 0.33, 0.85, i === 3 ? 0x266644 : brassShade(i))
    light.oval(x, 2.62, Z, 0.38, 0.44, 0.38, 0xffd685)
    b.cyl(x, 2.44, Z, 0.37, 0.09, 0.37, bronze)
  }
  b.box(s * 12.37, 1.34, z + 0.83, 0.61, 0.042, 0.78, 0x562b20)
  b.box(s * 12.37, 1.376, z + 0.83, 0.56, 0.024, 0.7, 0xffda99)
  for (let j = 0; j < 6; j++)
    b.box(s * (12.21 + 0.067 * j), 1.392, z + 0.84, 0.016, 0.016, 0.51, 0x5c3421)
  b.cyl(s * 12.51, 1.43, z - 0.7, 0.13, 0.23, 0.13, ink)
  b.rod(s * 12.54, 1.46, z - 0.7, s * 12.69, 1.94, z - 0.93, 0.041, canvasWhite)
  if (i === 1) {
    const x = 11.28 * s,
      Z = z + 2.86
    b.box(x, 1.04, Z, 0.088, 1.69, 1.49, ink)
    b.box(11.226 * s, 1.04, Z, 0.079, 1.51, 1.32, 0x44444d)
    b.add('ring', 11.172 * s, 1.06, Z, 1.04, 1.04, 1.04, gilt, 0, PI / 2)
    b.cyl(11.07 * s, 1.06, Z, 0.29, 0.29, 0.29, bronze, 0, 0, PI / 2)
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      b.rod(
        s * 11.087,
        1.06,
        Z,
        s * 11.12,
        1.06 + 0.52 * Math.cos(a),
        Z + 0.52 * Math.sin(a),
        0.066,
        gilt,
      )
    }
    for (let j = 0; j < 10; j++)
      b.cyl(
        12.45 * s,
        1.34 + 0.048 * (j % 4),
        z - 1.62 - 0.21 * Math.floor(j / 4),
        0.19,
        0.052,
        0.19,
        gilt,
      )
  } else if (i === 3) {
    for (const k of [-1, 1])
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2,
          X = 9.96 * s + 0.62 * Math.cos(a),
          Z = z + k * 3.96 + 0.62 * Math.sin(a)
        b.box(X, 1.29, Z, 0.18, 0.026, 0.26, canvasWhite, 0, a)
        b.box(X, 1.31, Z, 0.05, 0.01, 0.07, j % 2 ? ink : 0xcc261b)
        b.cyl(X + 0.12, 1.31, Z + 0.12, 0.082, 0.084, 0.082, 0xc42a1b)
      }
  }
}
function brassShade(i) {
  return i % 2 ? 0xb27131 : 0x582f26
}

// Billboard light halos use one texture and one draw call.
function halos(scene, positions) {
  const c = canvas(64, 64),
    g = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, '#fff9d4ef')
  g.addColorStop(0.12, '#ffa13588')
  g.addColorStop(0.38, '#ff8b262d')
  g.addColorStop(1, '#ff4a1b00')
  c.fillStyle = g
  c.fillRect(0, 0, 64, 64)
  const geo = new T.BufferGeometry().setAttribute(
    'position',
    new T.Float32BufferAttribute(positions, 3),
  )
  const material = new T.PointsMaterial({
    size: 3,
    map: new T.CanvasTexture(c.canvas),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  const lights = new T.Points(geo, material)
  scene.add(lights)
  return material
}
export function street(scene) {
  const detail = []
  const b = new Batch(),
    panes = new Batch(),
    bulbs = new Batch(),
    r = rng(221)
  const lamps = [camp.x, 0.86, camp.z, hide.x, 0.86, hide.z, grave.x + 1, 0.52, grave.z]
  for (const { s, z, i } of town) {
    const block = new Batch()
    streetFurniture(block, s, z, i)
    const weeds = rng(328 + i)
    for (let j = 0; j < 25; j++) {
      const X = s * (3.93 + weeds() * 0.95),
        Z = z + (j % 2 ? -1 : 1) * (1.88 + weeds() * 4.67)
      block.rock(
        X,
        0.016,
        Z,
        0.24 * weeds() + 0.08,
        0.063 + weeds() * 0.06,
        0.23,
        j % 3 ? 0xae6542 : 0xd29853,
        0,
        i + j,
      )
      if (j % 3) continue
      for (let blade = -2; blade <= 2; blade++) {
        const h = 0.18 + weeds() * 0.44
        block.add(
          'tip',
          X + blade * 0.064,
          h * 0.28,
          Z + weeds() * 0.09,
          0.078,
          h,
          0.14,
          blade % 2 ? 0xad7923 : 0xf1b042,
          0.21,
          0,
          blade * 0.42,
        )
      }
    }
    interior(block, s, z, i, bulbs)
    detail.push({ x: s * 6, z, obj: block.mesh(scene) })
    for (const k of [-1, 1]) {
      lamps.push(6.59 * s, 2.35, z + k * 1.89)
      const rows = [0, 3, 6].includes(i)
        ? [
            [3.34, 1.69],
            [3.67, 6.21],
            [1.34, 6.21],
          ]
        : [[3.34, 1.69]]
      for (const [d, y] of rows) {
        if (y > 3 && r() < 0.19) continue
        for (const side of [-1, 1])
          for (const h of [-1, 1]) {
            panes.box(
              7.119 * s,
              y + h * 0.45,
              z + d * k + side * 0.4,
              0.014,
              0.79,
              0.69,
              r() > 0.62 ? 0xff993b : 0xffcc68,
            )
          }
      }
    }
    sign(
      scene,
      [
        'PROVISIONS',
        'EST. 1854',
        'COUNTY JAIL',
        'THE COPPER STAR',
        'LIVERY',
        'FINE ARMS',
        'VACANCIES',
        'U.S. MAIL',
      ][i],
      s * 7.24,
      ([0, 3, 6].includes(i) ? 7.7 : 5.1) + 0.87,
      z,
      4.52,
      0.65,
      (-s * PI) / 2,
      '#603125',
    )
  }
  // Sagging festoon wires run above the coach clearance.
  for (const z of [-14, 0, 14]) {
    const height = (x) => 5.6 - 0.77 * Math.cos(x * 0.31)
    for (let i = 0; i < 16; i++) {
      const x = i * 0.61 - 4.88
      b.rod(x, height(x), z, x + 0.61, height(x + 0.61), z, 0.023, ink, 4)
      if (i % 2 === 0) {
        b.cyl(x, height(x) - 0.076, z, 0.11, 0.17, 0.12, ink)
        bulbs.oval(x, height(x) - 0.2, z, 0.154, 0.215, 0.151, 0xffca57)
        lamps.push(x, height(x) - 0.21, z)
      } else {
        b.add(
          'tip',
          x,
          height(x) - 0.34,
          z,
          0.53,
          0.74,
          0.084,
          [0xb43723, canvasWhite, 0x287076][(i + 1) % 3],
          PI,
          0.12,
          0.056,
        )
      }
    }
  }
  b.mesh(scene)
  const windows = panes.mesh(scene, 0, 0, 0, false)
  windows.material = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
  })
  const lights = bulbs.mesh(scene, 0, 0, 0, false)
  lights.material = new T.MeshBasicMaterial({ vertexColors: true })
  const halo = halos(scene, lamps)
  return (night, time, p, quality) => {
    for (const o of detail) o.obj.visible = Math.hypot(o.x - p.x, o.z - p.z) < [27, 52, 74][quality]
    windows.visible = night > 0.015
    windows.material.opacity = 0.93 * night
    halo.opacity = 0.08 + 0.7 * night + 0.025 * Math.sin(time * 6)
    lights.material.color.setScalar(0.66 + night * 0.34)
  }
}
