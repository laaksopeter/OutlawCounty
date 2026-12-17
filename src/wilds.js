import { Batch, PI, T } from './art.js'
import {
  routes,
  onTrail,
  rng,
  ground,
  spring,
  trackZ,
  mine,
  depot,
  camp,
  hide,
  grave,
  ranch,
} from './geo.js'

// Paint soft occlusion into the ground once. Even low graphics retains
// contact shadows without a draw call for every rock, shrub and cactus.
export function groundShade(ctx) {
  const tile = document.createElement('canvas')
  tile.width = tile.height = 48
  const c = tile.getContext('2d'),
    g = c.createRadialGradient(24, 24, 0, 24, 24, 24)
  g.addColorStop(0, '#4d2526b0')
  g.addColorStop(0.43, '#55243356')
  g.addColorStop(1, '#50213500')
  c.fillStyle = g
  c.fillRect(0, 0, 48, 48)
  return (x, z, sx, sz = sx, alpha = 1) => {
    ctx.globalAlpha = alpha
    ctx.drawImage(
      tile,
      1024 + (x - sx) / 0.14,
      1024 + (z - sz) / 0.14,
      (2 * sx) / 0.14,
      (2 * sz) / 0.14,
    )
    ctx.globalAlpha = 1
  }
}

export function paintTrails(c, shade) {
  const random = rng(4001)
  c.save()
  c.translate(1024, 1024)
  c.scale(1 / 0.14, 1 / 0.14)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  for (const path of routes) {
    for (const [width, color] of [
      [5.2, '#96503626'],
      [4.7, '#cf81547d'],
      [3.8, '#ffbf7763'],
    ]) {
      c.beginPath()
      for (const [x, z] of path) c.lineTo(x, z)
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    }
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        dx = path[i][0] - x,
        dz = path[i][1] - z,
        d = Math.hypot(dx, dz)
      c.save()
      c.translate(x, z)
      c.rotate(Math.atan2(dz, dx))
      for (const side of [-1, 1])
        for (let t = 0; t < d; t += 0.16) {
          const off = side * (0.95 + 0.09 * Math.sin(0.7 * t) + random() * 0.05)
          c.fillStyle = random() < 0.22 ? '#efaa626e' : '#87412854'
          c.fillRect(t, off, 0.28 + random() * 0.15, 0.1 + random() * 0.12)
          c.fillStyle = '#ffda8f64'
          c.fillRect(t, off + 0.16, 0.22, 0.09)
          c.fillStyle = side === 1 ? '#71352261' : '#954a3075'
          if (random() < 0.53) c.fillRect(t, side * (1.86 + 0.55 * random()), random() * 0.37, 0.17)
          if (random() < 0.22) c.fillRect(t, side * (0.26 + 0.24 * random()), 0.19, 0.16)
        }
      c.restore()
    }
  }
  c.restore()
  for (let z = -27; z < 28; z += 2) for (const k of [-1, 1]) shade(5.2 * k, z, 2, 2.7, 0.47)
  for (const [x, z] of [
    [-4.55, 14],
    [4.65, -15],
    [-4.7, -25],
  ])
    shade(x, z, 2, 3)
  for (const o of [ranch, mine, depot, grave, camp, hide]) shade(o.x, o.z - 3, 7, 4, 0.57)
}

// A few triangles per blade. The upper vertices move with gusts, the roots stay put.
function blade(b, x, y, z, height, width, a, lean, shade, tip) {
  const dx = Math.cos(a) * width,
    dz = Math.sin(a) * width
  const p = [
    x - dx,
    y,
    z - dz,
    x + dx,
    y,
    z + dz,
    x + Math.sin(a) * lean,
    y + height,
    z - Math.cos(a) * lean,
  ]
  const s = new T.Color(shade),
    t = new T.Color(tip)
  b.p.push(...p)
  b.uv.push(0, 0, 1, 0, 0.5, 1)
  for (let i = 0; i < 3; i++) b.n.push(0.24 * Math.sin(a), 0.97, -0.24 * Math.cos(a))
  b.c.push(s.r, s.g, s.b, s.r, s.g, s.b, t.r, t.g, t.b)
}
export function brushMaterial() {
  const wind = { value: 0 }
  const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  material.onBeforeCompile = (s) => {
    s.uniforms.wind = wind
    s.vertexShader =
      'uniform float wind;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
    vec3 transformed=position;
    transformed.x+=uv.y*(.069*sin(wind*2.4+position.x*.7+position.z*.32)+.03*sin(wind*4.8+position.z));
  `,
      )
  }
  return { wind, material }
}
export function wildGrass(x0, z0, route, shade, material) {
  const b = new Batch(),
    r = rng(78664 + x0 * 740 + z0 * 53)
  for (let j = 0; j < 130; j++) {
    const x = x0 + r() * 40,
      z = z0 + r() * 40
    const meadow = Math.hypot(x - ranch.x, z - ranch.z) < 34
    const wet = Math.hypot(x - spring.x, z - spring.z)
    if (
      (Math.abs(x) < 16 && Math.abs(z) < 29) ||
      route(x, z) < 2.15 ||
      onTrail(x, z, 2.2) ||
      Math.abs(z - trackZ) < 3 ||
      wet < 13 ||
      [mine, grave, hide, camp, depot].some((v) => Math.hypot(v.x - x, v.z - z) < 6)
    )
      continue
    const rich = meadow || wet < 23
    const color = rich ? 0x52622b : r() < 0.6 ? 0x805029 : 0x606134
    const tip = rich ? (r() < 0.5 ? 0xa2bc50 : 0xccce64) : r() < 0.56 ? 0xedaf51 : 0xabb04e
    shade(x, z, 1.5, 1.5, 0.46)
    const n = rich ? 13 : 6
    for (let m = 0; m < n; m++) {
      const X = x + (r() - 0.5) * 2.65,
        Z = z + (r() - 0.5) * 2.65
      const y = ground(X, Z) - 0.11,
        h = (rich ? 0.59 : 0.39) * (0.37 + r())
      for (let k = 0; k < 6; k++)
        blade(
          b,
          X + 0.09 * Math.sin(k),
          y,
          Z + 0.09 * Math.cos(k),
          h * (0.53 + r() * 0.73),
          0.035 + r() * 0.078,
          k * 1.047 + r() * 0.5,
          r() * 0.42,
          color,
          tip,
        )
      if (m === 0 && j % 7 === 0)
        for (let k = 0; k < 4; k++) {
          const a = k * 1.57
          blade(b, X, y + h * 0.64, Z, 0.18, 0.071, a, 0.126, 0xce6027, j % 3 ? 0xffbc38 : 0xff785a)
        }
    }
  }
  if (!b.p.length) return null
  const obj = b.mesh(new T.Group(), 0, 0, 0, false)
  obj.material = material
  return obj
}
export function woodland(b, x, y, z, seed) {
  const r = rng(seed),
    h = 2.25 + r() * 2.6,
    a = r() * PI
  const autumn = (x < 0 && z < -26) || r() > 0.81
  const bark = autumn ? 0x75402e : 0x664029
  b.rod(x, y - 0.22, z, x + 0.25 * Math.sin(a), y + h * 0.64, z, 0.39, bark, 7)
  for (let i = 0; i < 5; i++) {
    const d = i * 2.4 + a
    const X = x + Math.sin(d) * (0.72 + r()),
      Z = z + Math.cos(d) * (0.72 + r())
    const Y = y + h * (0.83 + r() * 0.22) + 0.2 * i
    b.rod(x + 0.14, y + h * 0.44, z, X, Y, Z, 0.17, bark, 6)
    b.rod(x, y + 0.36, z, x + 0.67 * Math.cos(d), y - 0.03, z + 0.67 * Math.sin(d), 0.17, bark, 5)
    b.rock(X, Y - 0.4, Z, 2.6, 1.54, 2.33, autumn ? 0x944229 : 0x46552b, 0, d, 0.12)
    for (let k = 0; k < 3; k++) {
      const size = 1.3 + r() * 0.97
      b.rock(
        X + Math.cos(2 * k) * 0.6,
        Y + r() * 0.69,
        Z + Math.sin(k * 2) * 0.67,
        size,
        1.03 + r(),
        size * 0.88,
        autumn ? [0xc67929, 0xe39630, 0xffb539][k] : [0x727630, 0x85893a, 0x939945][k],
        0.15,
        d + 0.5 * k,
        0.23,
      )
    }
  }
}

// One continuous distant escarpment beneath the freestanding buttes.
export function rim(scene) {
  const r = rng(1307),
    b = new Batch()
  const stone = [0x733249, 0x9c4744, 0xb55540, 0xa64631, 0xde7943, 0xf3a455]
  for (let i = 0; i < 108; i++) {
    const a = (i * PI) / 54,
      d = 181 + 11 * Math.cos(a * 7) + r() * 15,
      x = Math.sin(a) * d,
      z = Math.cos(a) * d
    const high = 4 + 10 * (1 + Math.sin(3 * a) + 0.5 * Math.sin(11 * a)) * 0.5 + r() * 11
    b.add('tip', x, high * 0.42 - 4, z, 53, high * 1.55, 42, stone[i % 4], 0, a)
    b.add(7, x, high * 0.25 - 5, z, 20, high + 3, 18, stone[1 + (i % 3)], 0, a)
    if (i % 5 !== 0) continue
    const h = 20 + r() * 28
    for (let j = 0; j < 4; j++) {
      const ox = x + (r() - 0.5) * 24,
        oz = z + (r() - 0.5) * 20
      let base = 0
      const radius = 6 + r() * 12
      for (let layer = 0; layer < 6; layer++) {
        const k = radius * (1 - layer * 0.086),
          dy = h * [0.33, 0.15, 0.31, 0.07, 0.08, 0.045][layer]
        b.add(7, ox, base + dy * 0.5, oz, k, dy + 0.35, k * 1.3, stone[layer], 0, a)
        base += dy
      }
    }
  }
  b.mesh(scene, 0, 0, 0, false).scale.set(3.65, 2, 3.65)
}
