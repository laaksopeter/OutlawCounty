// Shared world coordinates. The host runs the same simulation as solo play.
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const angle = (a, b) => Math.atan2(b.x - a.x, a.z - b.z)
export const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
export const town = [
  ['General Store', -1, 21, 0xa15136],
  ['Bank', 1, 7, 0xd5af78],
  ['Sheriff', -1, -7, 0x935640],
  ['Saloon', 1, -7, 0x427778],
  ['Stable', 1, 21, 0x86533a],
  ['Gunsmith', -1, 7, 0x38605d],
  ['Hotel', 1, -21, 0x9f4331],
  ['Post Office', -1, -21, 0xb58850],
].map(([name, s, z, color], i) => ({ name, s, x: s * 10.6, z, color, i }))
export const hide = { x: 46, z: -83, name: 'Coyote Hollow' },
  camp = { x: -67, z: 44, name: 'Red Bluff' },
  hunt = { x: -48, z: -55, name: 'Pronghorn Flats' }
export const ranch = { x: 71, z: 36, name: 'Juniper Ranch' },
  mine = { x: -82, z: -66, name: 'Silver Cut' },
  depot = { x: -9, z: 72, name: 'South Station' },
  grave = { x: 86, z: -31, name: 'Boot Hill' }
export const spring = { x: -49, z: -6, name: 'Willow Springs' }
export const springStop = { x: -41, z: 1, name: spring.name }
// One set of waypoints for wagon ruts, vegetation clearances and the paper map.
export const routes = [
  [
    [0, 29],
    [-17, 31],
    [-29, 22],
    [-37, 9],
    [springStop.x, springStop.z],
  ],
  [
    [0, 29],
    [8, 33],
    [34, 40],
    [55, 52],
    [71, 53],
    [71, 40],
  ],
  [
    [0, -29],
    [3, -34],
    [39, -36],
    [70, -33],
    [86, -30],
  ],
  [
    [0, -29],
    [-2, -34],
    [-23, -39],
    [-48, -55],
    [-81, -66],
  ],
  [
    [0, 29],
    [-24, 35],
    [-62, 44],
  ],
  [
    [0, -29],
    [16, -49],
    [32, -69],
    [46, -82],
  ],
  [
    [0, 29],
    [-6, 53],
    [-9, 73],
  ],
  [
    [0, -30],
    [0, 30],
  ],
]
export function onTrail(x, z, margin) {
  for (const path of routes)
    for (let j = 1; j < path.length; j++) {
      const [ax, az] = path[j - 1],
        dx = path[j][0] - ax,
        dz = path[j][1] - az
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1)
      if ((x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2 < margin * margin) return true
    }
  return false
}
export const gate = { x: ranch.x, z: ranch.z + 15.5, name: 'South gate' }
export const trackZ = 79
// 15 is reserved for the automatic story trail in older saves.
export const springId = 16
export const places = [...town, hunt, camp, hide, ranch, mine, depot, grave, springStop]
export const placeId = (i) => (i === 15 ? springId : i)
export const dayTime = (t) => (16.5 + t / 30) % 24
export const dateNum = (t) => 1 + Math.floor((16.5 + t / 30) / 24)
export function rail(t) {
  // A 90-second loop. The mail car sits in front of the platform for 26 seconds.
  const phase = (t + 47) % 90
  return {
    x: depot.x + (phase < 32 ? (phase - 32) * 6 : phase < 58 ? 0 : (phase - 58) * 6),
    z: trackZ,
    stopped: phase >= 32 && phase < 58,
    wait: Math.ceil(phase < 32 ? 32 - phase : phase < 58 ? 58 - phase : 122 - phase),
  }
}
export const limit = 119
export function ground(x, z) {
  const f = clamp(Math.max(Math.abs(x) - 18, Math.abs(z) - 32) / 32, 0, 1)
  const raw =
    f *
      (1.55 * Math.sin(x * 0.084 + z * 0.051) +
        0.87 * Math.sin(z * 0.148 - 0.34) +
        0.64 * Math.cos(x * 0.193)) +
    Math.max(0, Math.hypot(x, z) - 120) * 0.12
  const flat = clamp(
    (Math.min(
      Math.hypot(x - hide.x, z - hide.z),
      Math.hypot(x - camp.x, z - camp.z),
      Math.hypot(x - ranch.x, z - ranch.z) - 9,
      Math.hypot(x - mine.x, z - mine.z) - 4,
      Math.hypot(x - grave.x, z - grave.z) - 6,
      Math.abs(z - trackZ) - 4,
    ) -
      8) /
      11,
    0,
    1,
  )
  const sx = x - spring.x,
    sz = z - spring.z
  const valley = clamp((Math.hypot(sx, sz) - 17) / 10, 0, 1)
  const pool = Math.hypot(sx / 11, sz / 8)
  const creek =
    clamp((2.3 - Math.abs(sz)) / 0.91, 0, 1) * clamp((26 - sx) / 2, 0, 1) * clamp((sx - 6) / 2, 0, 1)
  const riverbed = Math.max(clamp((1 - pool) * 6, 0, 1), creek)
  const bridge = clamp((2.6 - Math.abs(sx - 16)) * 1.45, 0, 1) * clamp((6 - Math.abs(sz)) * 0.51, 0, 1)
  return raw * flat * valley * (1 - creek) - riverbed * 0.44 * (1 - bridge) + 0.37 * bridge
}
export function inSpring(x, z) {
  const sx = x - spring.x,
    sz = z - spring.z
  return (
    ((sx * sx) / 121 + (sz * sz) / 64 < 1 || (sx > 5 && sx < 25 && Math.abs(sz) < 2.18)) &&
    ground(x, z) < 0.075
  )
}
export const walls = []
const buckets = new Map()
const cell = (x, z) => Math.floor(x / 6) * 1024 + Math.floor(z / 6)
export function obstacle(x, z, w, d, height = 4) {
  const item = { x, z, w: w / 2, d: d / 2, height }
  walls.push(item)
  for (let a = Math.floor((x - w / 2 - 1) / 6); a <= Math.floor((x + w / 2 + 1) / 6); a++)
    for (let b = Math.floor((z - d / 2 - 1) / 6); b <= Math.floor((z + d / 2 + 1) / 6); b++) {
      const k = a * 1024 + b
      if (!buckets.has(k)) buckets.set(k, [])
      buckets.get(k).push(item)
    }
}

function wall(x, z, w, d) {
  obstacle(x, z, w, d)
}
for (const { s, z } of town) {
  wall(14 * s, z, 0.36, 11.6)
  for (const k of [-1, 1]) {
    wall(10.75 * s, z + 5.6 * k, 6.6, 0.32)
    wall(7.5 * s, z + 3.55 * k, 0.32, 4.2)
  }
  wall(12.6 * s, z, 0.96, 7.2)
}
export const props = [
  [-4.55, 14, 1.45, 3.1],
  [4.65, -15, 1.25, 3.2],
  [-4.7, -25, 1, 2.5],
]
for (const a of props) wall(...a)
for (const { s, z } of town) for (const k of [-1, 1]) wall(s * 5.1, z + k * 3.7, 0.16, 3.3)
// Walls, rails and solid props use the same broad phase for movement, camera and shots.
for (const b of town) {
  for (const k of [-1, 1]) {
    obstacle(6.36 * b.s, b.z + 4.66 * k, 0.76, 0.76, 0.99)
    obstacle(12.7 * b.s, b.z + 4.59 * k, 1.6, 1.57, 1.76)
  }
}
for (const side of [-1, 1]) {
  for (let i = -2; i <= 2; i++) obstacle(side * 4.88, 14 * i, 0.21, 0.21, 7)
  obstacle(side * 15.4, -31, 19.8, 0.18, 1.32)
}
for (const o of [camp, hide]) {
  obstacle(o.x, o.z - 3, 4.18, 3.9, 2.3)
  obstacle(o.x + 6, o.z - 3, 1.42, 2.86, 1.65)
}
obstacle(-49, -16, 21, 7, 9)
obstacle(-61, -10, 4, 10, 5)
for (const side of [-1, 1]) obstacle(-33 + side * 1.89, -6, 0.16, 8.3, 1.18)
obstacle(ranch.x, ranch.z - 6, 10, 6)
obstacle(ranch.x - 9, ranch.z - 6, 2.2, 2.2, 9)
obstacle(mine.x, mine.z - 6.8, 17, 8.5)
obstacle(depot.x - 9, depot.z - 3, 10, 6)
obstacle(grave.x + 6, grave.z - 5, 6, 9)
for (let k of [-1, 1]) {
  obstacle(ranch.x + k * 12, ranch.z + 2, 0.2, 23, 1.3)
  obstacle(ranch.x + k * 7.6, ranch.z + 13.4, 8.8, 0.2, 1.3)
  obstacle(ranch.x + k * 8, ranch.z - 10, 8, 0.2, 1.3)
}
export function blocked(x, z, r = 0.34, y = 0) {
  return !!buckets
    .get(cell(x, z))
    ?.some((o) => o.height > y && Math.abs(o.x - x) < o.w + r && Math.abs(o.z - z) < o.d + r)
}
export function clear(a, b, r = 0) {
  const n = Math.ceil(dist(a, b) / 0.24)
  for (let i = 1; i < n; i++)
    if (blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r, 1.36)) return false
  return true
}
export function move(p, dx, dz, r = 0.34, y = 0) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.27))
  for (let i = 0; i < n; i++) {
    const x = clamp(p.x + dx / n, -limit, limit),
      z = clamp(p.z + dz / n, -limit, limit)
    if (!blocked(x, p.z, r, y)) p.x = x
    if (!blocked(p.x, z, r, y)) p.z = z
  }
}
