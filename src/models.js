import { T, PI, Batch, pointShadow } from './art.js'
import { ground, delta } from './sim.js'
const skin = 0xd59461,
  shoe = 0x482523,
  leather = 0x76361c,
  gold = 0xf8ad3f,
  red = 0xc53221
const ink = 0x191724,
  steel = 0x676779
export const colors = [0x138083, 0xc64a29, 0x4262ad, 0xdb942c, 0x83533b, 0x3a4147]
const hats = [0x231f26, 0xf7c987, 0x4f3127, 0x241e22, 0x744124, 0x261b21]
let shadow
function creature(parent) {
  const root = new T.Group(),
    pivot = new T.Group(),
    shade = (shadow ??= pointShadow()).clone()
  shade.position.y = 0.125
  root.add(shade, pivot)
  parent.add(root)
  return { root, pivot, shade, phase: 0 }
}
export function cowboy(scene, type, index) {
  const model = creature(scene),
    { pivot } = model
  const law = type === 'law',
    bad =
      type === 'robber' ||
      type === 'bandit' ||
      type === 'raider' ||
      type === 'rook' ||
      ['guard', 'gunman', 'rustler'].includes(type),
    npc = type === 'local'
  const c = law ? 0x253656 : bad ? 0x9a3824 : colors[index % 6],
    hat = type === 'rook' ? 0xffe9ab : law ? 0xcd9051 : bad ? ink : hats[index % 6]
  const b = new Batch()
  const cloth = law
    ? gold
    : bad
      ? 0x362232
      : npc
        ? [0xe09827, 0x392846, 0x3d664d, 0xbd4e2e][index % 4]
        : red
  const jacket = bad ? 0x542128 : npc ? [0x723a22, 0x3b4751, 0x985128, 0x352631][index % 4] : 0x563827
  b.oval(0, 1.23, 0, 0.7, 0.84, 0.49, c)
  b.cyl(0, 1.05, 0, 0.532, 0.29, 0.426, c)
  b.box(0, 1.28, -0.207, 0.088, 0.47, 0.04, 0x36282a)
  for (const k of [-1, 1]) {
    b.oval(k * 0.188, 1.29, 0, 0.21, 0.63, 0.48, c)
    b.rod(k * 0.23, 1.47, -0.125, k * 0.17, 0.99, -0.19, 0.094, leather, 5)
    b.box(k * 0.119, 1.78, -0.196, 0.043, 0.045, 0.043, ink)
    b.oval(k * 0.2, 1.72, 0, 0.093, 0.16, 0.095, skin)
  }
  for (const side of [-1, 1]) {
    if (npc || bad || law) {
      b.oval(side * 0.174, 1.242, -0.142, 0.246, 0.588, 0.259, jacket)
      b.rod(side * 0.224, 1.491, -0.232, side * 0.079, 1.193, -0.247, 0.041, 0xa66437, 5)
    }
    b.box(side * 0.123, 1.825, -0.218, 0.091, 0.022, 0.041, shoe, 0, 0, side * 0.15)
    b.box(side * 0.118, 1.775, -0.219, 0.04, 0.061, 0.036, ink)
    b.oval(side * 0.178, 1.84, 0.041, 0.158, 0.26, 0.334, shoe)
    b.oval(side * 0.294, 1.937, 0, 0.355, 0.063, 0.596, hat, 0.043, 0, side * 0.18)
    b.box(side * 0.162, 0.796, 0.19, 0.169, 0.177, 0.067, 0x20293a, 0.14)
    if (type === 'player') {
      b.rod(0, 1.374, 0.239, side * 0.21, 1.448, 0.152, 0.036, 0xabcabe, 5)
      b.box(side * 0.25, 1.516, 0.025, 0.137, 0.058, 0.329, shoe)
    }
  }
  for (let i = 0; i < 3; i++) b.oval(0, 1.14 + i * 0.12, -0.253, 0.034, 0.043, 0.029, gold)
  b.box(0.249, 2.001, 0.112, 0.066, 0.084, 0.11, gold, 0, -0.41)
  if (type === 'player' || type === 'rook') {
    b.oval(-0.136, 0.881, 0.249, 0.278, 0.321, 0.17, leather)
    b.box(-0.136, 0.932, 0.338, 0.267, 0.119, 0.051, shoe)
    b.box(-0.136, 0.906, 0.37, 0.055, 0.069, 0.026, gold)
  }
  if (type === 'player' || bad) {
    for (let n = 0; n < 6; n++)
      b.cyl(-0.17 + 0.069 * n, 1.416 - n * 0.073, 0.225, 0.039, 0.126, 0.04, gold, 0, 0, -0.71)
    b.cyl(0, 1.07, 0, 0.58, 0.033, 0.44, leather)
  }
  b.rod(-0.245, 1.488, 0.132, 0.208, 0.997, 0.228, 0.105, leather, 5)
  b.cyl(0, 0.947, 0, 0.602, 0.141, 0.51, shoe)
  b.box(0, 0.952, -0.249, 0.162, 0.124, 0.042, gold)
  for (let i = 0; i < 7; i++)
    b.cyl(-0.145 + i * 0.05, 0.963, 0.252 - 0.009 * Math.abs(3 - i), 0.032, 0.124, 0.035, gold)
  b.box(0.293, 0.84, 0, 0.155, 0.29, 0.235, leather, 0.22)
  b.box(0.305, 1.02, 0.088, 0.081, 0.175, 0.109, shoe, -0.4)
  b.oval(0, 1.763, -0.034, 0.44, 0.513, 0.439, skin)
  b.oval(0, 1.78, 0.064, 0.474, 0.5, 0.408, shoe)
  if (!npc || index % 3 === 0) b.oval(0, 1.646, -0.103, 0.403, 0.25, 0.337, npc ? 0x887658 : 0x442827)
  else b.oval(0, 1.691, -0.234, 0.245, 0.065, 0.08, shoe)
  b.box(0, 1.744, -0.242, 0.086, 0.093, 0.092, skin)
  b.cyl(0, 1.93, 0, 0.89, 0.056, 0.81, hat, 0.043)
  b.cyl(0, 1.915, 0, 0.895, 0.017, 0.814, leather, 0.043)
  b.cyl(0, 2.038, 0.006, 0.54, 0.224, 0.55, hat, 0.044)
  b.cyl(0, 1.99, 0.008, 0.565, 0.062, 0.56, leather, 0.044)
  b.cyl(0, 1.535, 0, 0.5, 0.112, 0.509, cloth)
  b.rock(0, 1.47, -0.245, 0.355, 0.25, 0.144, cloth)
  if (law) b.cyl(-0.2, 1.368, -0.21, 0.136, 0.052, 0.136, gold, PI / 2)
  if (bad) b.box(0, 1.678, -0.208, 0.357, 0.16, 0.11, ink)
  const body = b.mesh(pivot)
  body.scale.set(0.93, 1, 0.93)
  const scarf = new Batch()
    .oval(0, 0, 0.071, 0.17, 0.143, 0.167, cloth)
    .box(0.11, -0.04, 0.244, 0.184, 0.056, 0.407, cloth, 0.18, 0.52)
    .box(0.292, -0.141, 0.574, 0.158, 0.041, 0.287, cloth, 0.44, 0.33)
    .box(0.241, -0.108, 0.468, 0.164, 0.046, 0.224, cloth, 0.29, 0.62)
    .box(0.268, -0.112, 0.509, 0.171, 0.06, 0.033, 0xf6aa51, 0.29, 0.62)
    .box(0.072, -0.118, 0.29, 0.114, 0.042, 0.38, cloth, 0.51, 0.09)
    .mesh(pivot, 0, 1.55, 0.17)
  const limbs = []
  for (const k of [-1, 1]) {
    const leg = new Batch()
    leg.rod(0, 0, 0, 0, -0.48, -0.036, 0.245, 0x283244)
    const thigh = leg.mesh(pivot, k * 0.149, 0.943, 0)
    const shin = new Batch()
    shin.rod(0, -0.36, -0.034, 0, -0.84, 0, 0.213, 0x30394b)
    shin.cyl(0, -0.7, 0, 0.237, 0.394, 0.24, shoe)
    shin.cyl(0, -0.535, 0, 0.247, 0.054, 0.25, leather)
    shin.box(0, -0.836, -0.056, 0.202, 0.155, 0.35, shoe)
    shin.box(k * 0.076, -0.77, 0.012, 0.126, 0.061, 0.272, leather)
    shin.cyl(0, -0.824, 0.174, 0.122, 0.052, 0.127, gold, 0, 0, PI / 2)
    shin.box(0, -0.914, -0.056, 0.232, 0.043, 0.411, ink)
    const knee = shin.mesh(thigh, 0, -0.417, -0.036)
    knee.geometry.translate(0, 0.417, 0.036)
    const arm = new Batch()
    arm.rod(0, 0, 0, k * 0.078, -0.34, 0, 0.22, c)
    arm.rod(k * 0.077, -0.285, 0, k * 0.056, -0.545, -0.132, 0.161, skin)
    arm.cyl(k * 0.075, -0.281, 0, 0.232, 0.082, 0.223, c)
    arm.oval(k * 0.056, -0.566, -0.147, 0.159, 0.203, 0.178, leather)
    if (k === 1 && !npc) {
      arm.box(0.05, -0.75, -0.189, 0.102, 0.41, 0.104, steel)
      arm.cyl(0.051, -0.679, -0.179, 0.159, 0.142, 0.158, ink)
      arm.box(0.051, -0.63, -0.113, 0.085, 0.116, 0.19, leather)
    }
    limbs.push({
      k,
      leg: thigh,
      knee,
      arm: arm.mesh(pivot, k * 0.319, 1.411, 0),
    })
  }
  const badge = new Batch()
    .add('tip', 0, 0, 0, 0.24, 0.24, 0.06, gold)
    .add('tip', 0, 0, 0, 0.24, 0.24, 0.06, gold, 0, 0, PI)
    .mesh(pivot, -0.17, 1.38, -0.218)
  const loot = new Batch()
    .oval(0, 0, 0, 0.68, 0.78, 0.66, 0xd99e59)
    .cyl(0, 0.334, 0, 0.258, 0.163, 0.23, 0xb48039)
    .cyl(0, 0.307, 0, 0.32, 0.056, 0.264, shoe)
    .mesh(pivot, -0.224, 1.276, 0.319)
  const satchel = new Batch()
  satchel.box(0, 0, 0, 0.72, 0.48, 0.49, 0xa25a26)
  for (const k of [-1, 1]) {
    satchel.box(k * 0.23, 0, 0.24, 0.067, 0.49, 0.04, 0x3a1d1c)
    satchel.box(k * 0.23, 0.08, 0.263, 0.095, 0.062, 0.035, gold)
  }
  const parcel = satchel.mesh(pivot, 0, 1.22, 0.412)
  const flash = new Batch()
    .rock(0, 0, 0, 0.24, 0.44, 0.22, 0xffbe3a)
    .mesh(limbs[1].arm, 0.04, -1.12, -0.193)
  model.update = (p, dt) => {
    pose(model, p, dt)
    const t = model.phase,
      v = Math.min(1, p.pace / 4),
      ride = p.mounted
    pivot.position.y = (ride ? 1.01 : 0) + Math.abs(Math.sin(t)) * v * 0.075
    badge.visible = !!p.badge
    body.rotation.x = -v * 0.051 + 0.006 * Math.sin(t * 1.6)
    body.rotation.y = ride ? 0 : -Math.sin(t) * v * 0.14
    body.position.y = 0.009 * Math.sin(t * 1.6)
    pivot.rotation.y = ride ? Math.sin(t) * 0.027 : Math.sin(t) * v * 0.071
    scarf.rotation.z = Math.sin(t) * 0.21
    scarf.rotation.y = 0.18 * Math.cos(t * 1.6) + 0.31 * v
    scarf.rotation.x = 0.17 - v * 0.43
    pivot.rotation.z = p.down ? -1.18 : p.hit ? -0.21 : 0
    pivot.position.y += p.rise || 0
    if (p.down) pivot.position.y -= 0.14
    loot.visible = !!p.loot
    parcel.visible = !!p.carry
    flash.visible = p.shot > 0.27
    for (const { k, leg, arm, knee } of limbs) {
      const swing = Math.max(0, k * Math.cos(t)) * v
      leg.rotation.x = ride ? 0.96 : k * Math.sin(t) * v * 0.61 + 0.27 * swing
      knee.rotation.x = ride ? -0.93 : -0.81 * swing
      leg.rotation.z = ride ? k * 0.45 : 0
      arm.rotation.x =
        (p.aim || p.shot > 0 || (law && p.heat)) && k === 1
          ? 1.41
          : ride
            ? 0.77
            : -k * Math.sin(t) * v * 0.57 + 0.11
      arm.rotation.z = k * 0.09
    }
  }
  return model
}
function pose(model, p, dt) {
  const { root, shade } = model,
    y = ground(p.x, p.z)
  root.position.set(p.x, y + 0.016, p.z)
  root.rotation.y += delta(root.rotation.y, -p.a) * Math.min(1, dt * 17)
  shade.visible = !p.mounted
  model.phase += dt * (p.pace > 0 ? Math.min(15, p.pace * 1.12 + 5) : 1.5)
}
export function horse(scene, index, deer = false) {
  const model = creature(scene),
    { pivot, shade } = model
  const c = deer ? 0xba713f : [0xf2d9b2, 0x8f4928, 0x4b3329, 0xb76534][index],
    mane = deer ? 0xf9e5bf : 0x40221f
  const b = new Batch()
  b.oval(0, 1.23, 0.04, 0.946, 1.02, 2.19, c)
  b.oval(0, 1.28, 0.619, 0.947, 1.012, 1.11, c)
  b.oval(0, 1.26, -0.617, 0.84, 1.026, 1.02, c)
  b.rod(0, 1.2, -0.574, 0, 2.129, -1.039, 0.56, c, 8)
  b.oval(0, 1.78, -0.807, 0.628, 1.12, 0.69, c, -0.42)
  b.oval(0, 2.09, -1.197, 0.545, 0.641, 0.799, c, -0.51)
  b.oval(0, 1.965, -1.466, 0.445, 0.462, 0.579, deer ? mane : c, -0.52)
  b.oval(0, 1.89, -1.63, 0.416, 0.34, 0.344, mane)
  for (const k of [-1, 1]) {
    b.add('tip', k * 0.168, 2.45, -1.089, 0.171, 0.436, 0.236, c, 0.14, 0, -k * 0.23)
    b.oval(k * 0.223, 2.181, -1.304, 0.084, 0.098, 0.106, ink)
    if (deer) {
      b.rod(k * 0.13, 2.23, -1.08, k * 0.54, 2.95, -0.87, 0.065, shoe)
      b.rod(k * 0.413, 2.74, -0.947, k * 0.36, 3.105, -1.087, 0.059, shoe)
    } else {
      b.rod(k * 0.253, 2.29, -1.123, k * 0.207, 1.92, -1.487, 0.058, leather)
      b.rod(k * 0.24, 1.96, -1.412, k * 0.35, 1.723, -0.164, 0.034, leather)
      b.box(k * 0.397, 1.389, 0.389, 0.224, 0.47, 0.61, leather)
      b.box(k * 0.455, 1.452, 0.389, 0.144, 0.053, 0.627, gold)
    }
  }
  if (!deer) {
    b.cyl(0, 1.47, 0.051, 1, 0.343, 1.21, 0xaf3826)
    b.cyl(0, 1.56, 0.051, 1.018, 0.065, 1.25, gold)
    b.oval(0, 1.701, 0, 0.931, 0.29, 1.19, leather)
    b.cyl(0, 1.87, -0.44, 0.172, 0.27, 0.134, 0x703321)
    b.oval(0, 1.987, -0.705, 0.346, 1.074, 0.456, mane, -0.55)
  }
  if (!deer) {
    for (let i = 0; i < 7; i++)
      b.oval(0, 1.72 + i * 0.094, -0.58 - i * 0.062, 0.194, 0.26, 0.28, mane, -0.61)
    b.cyl(0, 1.81, 0.715, 0.389, 0.943, 0.395, 0x665341, 0, 0, PI / 2)
    for (const k of [-1, 1]) {
      b.cyl(0.326 * k, 1.81, 0.715, 0.409, 0.069, 0.414, shoe, 0, 0, PI / 2)
      b.cyl(0.468 * k, 1.81, 0.715, 0.28, 0.026, 0.276, 0xb8966d, 0, 0, PI / 2)
      b.box(k * 0.484, 1.336, 0.502, 0.227, 0.388, 0.526, leather, 0.19)
      b.box(k * 0.576, 1.439, 0.497, 0.088, 0.178, 0.524, shoe, 0.19)
      b.box(k * 0.618, 1.373, 0.478, 0.028, 0.116, 0.083, gold, 0.19)
      b.rod(k * 0.19, 1.722, -0.23, k * 0.51, 0.836, -0.21, 0.056, leather)
      b.add('ring', k * 0.518, 0.836, -0.21, 0.29, 0.267, 0.257, gold, 0, PI / 2)
      b.oval(k * 0.247, 2.181, -1.304, 0.088, 0.087, 0.099, ink)
      b.cyl(k * 0.267, 2.067, -1.316, 0.088, 0.05, 0.088, gold, 0, 0, PI / 2)
    }
  }
  const trunk = b.mesh(pivot)
  const tail = new Batch()
    .oval(0, -0.44, 0.129, 0.346, 1.17, 0.408, mane, -0.31)
    .mesh(pivot, 0, 1.46, 1.059)
  const legs = []
  for (const k of [-1, 1])
    for (const j of [-1, 1]) {
      const l = new Batch()
      l.oval(0, -0.178, 0, 0.343, 0.776, 0.383, c)
      l.rod(0, -0.305, 0, 0, -1.06, -0.061, 0.17, c)
      l.cyl(0, -1.09, -0.078, 0.219, 0.18, 0.251, ink)
      legs.push({ k, j, m: l.mesh(pivot, k * 0.251, 1.18, j * 0.698) })
    }
  if (deer) pivot.scale.set(0.56, 0.66, 0.579)
  shade.scale.set(1.35, 2, 1)
  model.update = (p, dt) => {
    pose(model, p, dt)
    const t = model.phase,
      v = Math.min(1, (p.pace || 0) / 4)
    pivot.position.y = Math.abs(Math.sin(t)) * v * 0.07 + (p.rise || 0)
    trunk.rotation.x = deer ? 0 : 0.013 * Math.sin(t * 1.24) + v * 0.034 * Math.sin(t)
    tail.rotation.z = 0.26 * Math.sin(t)
    tail.rotation.x = -v * 0.39
    for (const { j, k, m } of legs) m.rotation.x = v * 0.57 * Math.sin(t + k * 1.35 + (j > 0 ? PI : 0))
  }
  return model
}
