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
export const farm = { x: 185, z: 138, name: 'Sunrise Farm' },
  foundry = { x: -203, z: -153, name: 'Iron Creek' },
  fort = { x: 140, z: -268, name: 'Fort Mercy' },
  pine = { x: 281, z: -88, name: 'Pine Crossing' },
  hall = { x: 64, z: 246, name: 'Liberty Hall' },
  wash = { x: -238, z: 177, name: 'Dry Gulch' },
  ridge = { x: -34, z: 157, name: 'Eagle Ridge' },
  dock = { x: -146, z: 296, name: 'Blackwater' },
  relay = { x: -320, z: 0, name: 'West Relay' },
  canyon = { x: -90, z: -304, name: 'Devil’s Pass' }
export const districts = [farm, foundry, fort, pine, hall, wash, ridge, dock, relay, canyon]
export const fields = [-1.5, -0.5, 0.5, 1.5].map((k, i) => ({
  x: farm.x + k * 8,
  z: farm.z + 12,
  name: 'Plot ' + (i + 1),
}))
export const pump = { x: farm.x + 14, z: farm.z + 5, name: 'Windpump' }
export const assay = { x: mine.x + 9, z: mine.z + 2, name: 'Claim office' }
export const wagons = [
  {
    x: 129,
    z: 108,
    name: 'Bell’s wagon',
    side: -1,
    to: hall,
    load: 'Medicine',
    story: 'The axle snapped. My daughter’s fever is rising. Please take her medicine to Liberty Hall.',
    seconds: 48,
    pay: 47,
  },
  {
    x: -157,
    z: -124,
    name: 'Pike’s wagon',
    side: -1,
    to: relay,
    load: 'Copper wire',
    story: 'A washout broke the line. The West Relay crew needs this spool before the next train.',
    seconds: 65,
    pay: 60,
  },
  {
    x: -159,
    z: 110,
    name: 'Miller’s wagon',
    side: -1,
    to: foundry,
    load: 'Pump parts',
    story: 'Silver Cut is flooding. Get these valves to the Iron Creek foundry before the water rises.',
    seconds: 72,
    pay: 68,
  },
]
export const workId = 40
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
const link = (...sites) => routes.push(sites.map((p) => (Array.isArray(p) ? p : [p.x, p.z])))
link([71, 53], [109, 73], [143, 124], farm, [245, 121], [296, 34], pine)
link(
  [-81, -66],
  [-96, -65],
  [-131, -78],
  [-161, -141],
  foundry,
  [-254, -73],
  [-299, -2],
  relay,
  [-274, 101],
  [-270, 177],
  wash,
)
link([46, -82], [58, -81], [71, -117], [114, -162], [149, -206], fort)
link([86, -30], [152, -14], [215, -48], pine, [314, -85], [284, -192], [207, -232], fort)
link([-9, 73], [12, 116], [20, 193], [38, 251], hall, [89, 251], [122, 201], [147, 142], farm)
link(
  [-62, 44],
  [-112, 71],
  [-185, 140],
  [-206, 176],
  wash,
  [-190, 236],
  [-168, 296],
  dock,
  [-48, 268],
  hall,
)
link([12, 116], ridge, [-107, 188], wash)
link([-48, -55], [-65, -119], [-27, -204], canyon, [-178, -249], [-175, -149], foundry)
link(canyon, [23, -253], [130, -260], fort)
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
export const places = [...town, hunt, camp, hide, ranch, mine, depot, grave, springStop, ...districts]
export const placeId = (i) => (i >= 15 ? i + 1 : i)
export const dayTime = (t) => (16.5 + t / 30) % 24
export const dateNum = (t) => 1 + Math.floor((16.5 + t / 30) / 24)
export function rail(t) {
  // A 90-second loop. The mail car sits in front of the platform for 26 seconds.
  const phase = (t + 47) % 90
  return {
    x: depot.x + (phase < 32 ? (phase - 32) * 14 : phase < 58 ? 0 : (phase - 58) * 14),
    z: trackZ,
    stopped: phase >= 32 && phase < 58,
    wait: Math.ceil(phase < 32 ? 32 - phase : phase < 58 ? 58 - phase : 122 - phase),
  }
}
export const limit = 380
function outerHeight(x, z) {
  const t = clamp((Math.max(Math.abs(x), Math.abs(z)) - 100) / 95, 0, 1)
  if (!t) return 0
  const lookout = Math.max(0, 1 - ((x - ridge.x) / 62) ** 2 - ((z - ridge.z) / 49) ** 2)
  return (
    t * (6 * Math.sin(0.026 * x + 0.031 * z) + 3 * Math.sin(0.059 * z) + 4 * Math.cos(0.034 * x)) +
    lookout * lookout * 33
  )
}
export function ground(x, z) {
  const f = clamp(Math.max(Math.abs(x) - 18, Math.abs(z) - 32) / 32, 0, 1)
  const raw =
    f *
      (1.55 * Math.sin(x * 0.084 + z * 0.051) +
        0.87 * Math.sin(z * 0.148 - 0.34) +
        0.64 * Math.cos(x * 0.193)) +
    outerHeight(x, z)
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
  let outerFlat = 1
  if (Math.max(Math.abs(x), Math.abs(z)) > 107)
    for (const p of districts) {
      if (p === ridge || Math.abs(x - p.x) > 52 || Math.abs(z - p.z) > 52) continue
      outerFlat = Math.min(outerFlat, clamp((Math.hypot(x - p.x, z - p.z) - 30) / 20, 0, 1))
    }
  const sx = x - spring.x,
    sz = z - spring.z
  const valley = clamp((Math.hypot(sx, sz) - 17) / 10, 0, 1)
  const pool = Math.hypot(sx / 11, sz / 8)
  const creek =
    clamp((2.3 - Math.abs(sz)) / 0.91, 0, 1) * clamp((26 - sx) / 2, 0, 1) * clamp((sx - 6) / 2, 0, 1)
  const riverbed = Math.max(clamp((1 - pool) * 6, 0, 1), creek)
  const bridge = clamp((2.6 - Math.abs(sx - 16)) * 1.45, 0, 1) * clamp((6 - Math.abs(sz)) * 0.51, 0, 1)
  return raw * outerFlat * flat * valley * (1 - creek) - riverbed * 0.44 * (1 - bridge) + 0.37 * bridge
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
// Doors, machinery and platforms line the approach to each square.
for (const b of [farm, foundry, fort, pine, hall, wash, dock, relay, canyon]) {
  obstacle(b.x, b.z - 8, 10, 6, 6.5)
}
for (const b of [pine, foundry, hall]) {
  for (const side of [-1, 1]) obstacle(b.x + side * 14, b.z - 5, 7, 8, 6)
}
obstacle(pump.x + 1.8, pump.z, 1.6, 1.6, 8)
obstacle(assay.x + 1, assay.z - 3.4, 5.8, 3.8, 4)
obstacle(farm.x - 10, farm.z - 9, 3.8, 3.8, 7)
for (const side of [-1, 1]) {
  obstacle(farm.x + 9 * side, farm.z + 19, 12, 0.22, 1.39)
  obstacle(fort.x + 12 * side, fort.z - 5, 1, 15, 4.1)
  obstacle(fort.x + 11 * side, fort.z - 5, 3.3, 3.3, 7)
  for (const b of [wash, canyon]) obstacle(b.x + side * 16, b.z - 12, 10.9, 14, 11)
}
for (const o of [pine, relay, dock]) obstacle(o.x + (o === pine ? 22 : 9), o.z - 8, 3, 3, 9)
for (const o of wagons) obstacle(o.x + o.side * 1.9, o.z, 1.65, 2.88, 1.6)
obstacle(ridge.x - 8, ridge.z - 1, 3, 3, 3)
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
