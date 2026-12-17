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
    (Math.min(Math.hypot(x - hide.x, z - hide.z), Math.hypot(x - camp.x, z - camp.z)) - 8) / 11,
    0,
    1,
  )
  return raw * flat
}
export const walls = []
function wall(x, z, w, d) {
  walls.push({ x, z, w: w / 2, d: d / 2 })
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
export function blocked(x, z, r = 0.34) {
  return walls.some((o) => Math.abs(o.x - x) < o.w + r && Math.abs(o.z - z) < o.d + r)
}
export function clear(a, b, r = 0) {
  const n = Math.ceil(dist(a, b) / 0.24)
  for (let i = 1; i < n; i++)
    if (blocked(a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n, r)) return false
  return true
}
export function move(p, dx, dz, r = 0.34) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.27))
  for (let i = 0; i < n; i++) {
    const x = clamp(p.x + dx / n, -limit, limit),
      z = clamp(p.z + dz / n, -limit, limit)
    if (!blocked(x, p.z, r)) p.x = x
    if (!blocked(p.x, z, r)) p.z = z
  }
}
export function player(id, name, saved = {}) {
  const p = {
    id,
    name,
    slot: 0,
    x: 0,
    z: 24,
    a: 0,
    hp: 100,
    energy: 100,
    cash: 25,
    ammo: 6,
    reserve: 30,
    tonic: 2,
    pelts: 0,
    horse: { x: 2.1, z: 22.7, a: -0.6 },
    mounted: false,
    loot: 0,
    heat: 0,
    ride: 0,
    pace: 0,
    shot: 0,
    reload: 0,
    trail: 1,
    wins: 0,
    contracts: 0,
    rifle: false,
    saddle: false,
    aim: false,
  }
  for (const k of [
    'hp',
    'cash',
    'ammo',
    'reserve',
    'tonic',
    'pelts',
    'wins',
    'contracts',
    'rifle',
    'saddle',
    'trail',
    'x',
    'z',
    'a',
    'horse',
    'mounted',
  ])
    if (saved[k] != null) p[k] = saved[k]
  if (saved.heat || saved.loot || saved.hp <= 0) {
    p.x = 0
    p.z = 24
    p.mounted = false
    p.hp = 100
    p.cash = Math.max(0, p.cash - 15)
  }
  return p
}
export function addPlayer(w, id, name, saved) {
  const slot = [0, 1, 2, 3].find((i) => !w.players.some((p) => p.slot === i))
  if (slot == null || w.players.some((p) => p.id === id)) return
  const p = player(id, name, saved || {})
  p.slot = slot
  if (!saved) {
    p.x = -slot * 0.85
    p.horse.z -= slot * 2.5
  }
  w.players.push(p)
  return p
}
export function world() {
  const w = { time: 0, players: [], actors: [], safe: 0, heist: null, bounty: 0, bandits: false }
  function actor(type, x, z, a = 0) {
    w.actors.push({
      type,
      x,
      z,
      a,
      x0: x,
      z0: z,
      hp: type === 'deer' ? 1 : 2,
      cd: 1.3,
      down: 0,
      pace: 0,
      phase: w.actors.length * 1.93,
      shot: 0,
    })
  }
  for (let i = 0; i < 8; i++)
    actor('local', i % 2 === 0 ? -3.55 : 3.55, 23 - i * 6.35, i % 2 ? 0 : Math.PI)
  actor('law', -5, -4)
  actor('law', -3, -10)
  actor('law', 2, -26)
  for (let i = 0; i < 3; i++) actor('bandit', camp.x + (i - 1) * 5, camp.z + (i % 2) * 5, 2)
  for (let i = 0; i < 12; i++)
    actor(
      'deer',
      (i < 5 ? hunt.x : i < 9 ? 50 : -76) + Math.sin(i * 2.5) * 12,
      (i < 5 ? hunt.z : i < 9 ? 26 : 7) + Math.cos(i * 1.86) * 11,
      i,
    )
  return w
}
export function destination(w, p) {
  if (w.players.some((q) => q.loot)) return hide
  if (w.heist) return town[1]
  if (w.bandits && p.trail === 2)
    return w.actors.some((n) => n.type === 'bandit' && !n.down) ? camp : town[2]
  return p.trail === 8 ? hunt : p.trail === 9 ? camp : p.trail === 10 ? hide : town[p.trail] || town[1]
}
export function near(w, p) {
  if (p.loot && dist(p, hide) < 5) return { label: 'Stash the haul', act: 'stash' }
  if (w.heist?.id === p.id) return { label: 'Abandon robbery', act: 'cancel' }
  if (p.mounted) return { label: 'Dismount', act: 'ride' }
  const b = town.find((b) => dist(b, p) < 2.95)
  if (b) return { label: b.name, act: 'shop', shop: b.i }
  if (dist(p, p.horse) < 2.65) return { label: 'Mount up', act: 'ride' }
  const n = w.actors.find((n) => n.type === 'local' && dist(n, p) < 2.5)
  if (n) return { label: 'Talk', act: 'talk' }
  return null
}
export const goods = [
  [
    ['ammo', '24 cartridges', 5],
    ['tonic', 'Healing tonic', 8],
    ['sell', 'Sell all pelts', 0],
  ],
  [['rob', 'Crack the vault', 0]],
  [
    ['bounty', 'Red Bluff bounty', 0],
    ['pardon', 'Settle your warrant', 15],
  ],
  [
    ['food', 'Stew & coffee', 4],
    ['rumor', 'Ask the bartender', 0],
  ],
  [
    ['horse', 'Call your horse', 0],
    ['saddle', 'Racing saddle', 65],
  ],
  [
    ['rifle', 'Heavy revolver', 85],
    ['ammo', '24 cartridges', 5],
  ],
  [['sleep', 'Room & hot bath', 6]],
  [['parcel', 'Take a delivery', 0]],
]
export const tips = [
  'The safe takes four seconds. Keep your nerve.',
  'Take pelts to the general store. Twelve dollars apiece.',
  'Whistle outside. Your horse knows the way.',
  'The sheriff pays for clearing Red Bluff. Bring friends.',
  'The hollow is past the north end of town, up to the right.',
  'Take cover behind buildings when the law opens fire.',
]
export function action(w, p, key, id, emit) {
  const say = (msg, to = p.id) => emit({ msg, to })
  const sound = (s) => emit({ s, x: p.x, z: p.z })
  const all = (msg) => say(msg, '*')
  if (!p || p.hp <= 0) return
  if (key === 'trail') {
    if (Number.isInteger(id) && id >= 0 && id <= 10) p.trail = id
    return
  }
  if (key === 'whistle') {
    if (p.mounted) return
    if (Math.abs(p.x) > 6.55 && Math.abs(p.x) < 15 && Math.abs(p.z) < 28)
      return say('Step outside to whistle.')
    const a = p.a + 0.67
    for (let i = 0; i < 12; i++) {
      const x = p.x + Math.sin(a + i * 0.52) * 1.95,
        z = p.z - Math.cos(a + i * 0.52) * 1.95
      if (
        !blocked(x, z, 0.6) &&
        Math.abs(x) < limit &&
        Math.abs(z) < limit &&
        (Math.abs(z) > 28 || Math.abs(x) <= 6.8 || Math.abs(x) > 14.6)
      ) {
        p.horse = { x, z, a: p.a }
        sound('whistle')
        return say('Your horse is here. Press E to ride.')
      }
    }
    return
  }
  if (key === 'use') {
    const it = near(w, p)
    if (it?.act === 'ride') {
      p.mounted = !p.mounted
      if (!p.mounted) {
        p.horse = { x: p.x, z: p.z, a: p.a }
        move(p, -1.3 * Math.cos(p.a), -1.3 * Math.sin(p.a))
      } else {
        p.x = p.horse.x
        p.z = p.horse.z
        p.a = p.horse.a
      }
      sound('step')
    }
    if (it?.act === 'stash') {
      const payout = p.loot
      p.loot = 0
      p.heat = 0
      p.wins++
      p.cash += payout
      p.trail = 3
      for (const q of w.players)
        if (q !== p) {
          q.cash += 45
          q.heat = 0
        }
      sound('win')
      all(
        p.name +
          ' stashed $' +
          payout +
          '!' +
          (w.players.length > 1 ? ' Posse earns $45 each.' : ' Head back for a drink.'),
      )
    }
    if (it?.act === 'cancel') {
      w.heist = null
      all('Robbery abandoned.')
    }
    if (it?.act === 'talk') say(tips[Math.floor(w.time) % tips.length])
    return
  }
  if (key === 'heal') {
    if (p.hp === 100) return say('Already at full health.')
    if (!p.tonic) return say('Out of tonic. Visit the general store.')
    p.tonic--
    p.hp = Math.min(100, p.hp + 55)
    sound('buy')
    return
  }
  if (key === 'reload') {
    if (p.ammo < 6 && p.reserve > 0 && !p.reload) {
      p.reload = 1.35
      sound('reload')
    } else if (!p.reserve) say('Buy cartridges at the store or gunsmith.')
    return
  }
  if (key === 'fire') {
    if (p.shot > 0 || p.reload > 0) return
    if (!p.ammo) return action(w, p, 'reload', null, emit)
    p.shot = 0.39
    p.ammo--
    sound('gun')
    const n = w.actors[id]
    if (!n || n.down || n.type === 'local' || dist(p, n) > 78 || !clear(p, n)) return
    if (n.type === 'law') p.heat = Math.max(p.heat, 42)
    n.hp -= p.rifle ? 2 : 1
    if (n.hp > 0) {
      say('Hit!')
      return
    }
    n.down = n.type === 'law' ? 24 : n.type === 'deer' ? 60 : 120
    if (n.type === 'deer') {
      p.pelts++
      say('Deer pelt collected  ·  $12 at the store')
    }
    if (n.type === 'bandit') {
      p.cash += 8
      if (w.actors.every((o) => o.type !== 'bandit' || o.down)) {
        w.bandits = true
        for (const q of w.players) q.trail = 2
        all('Red Bluff is clear. Collect $60 at the sheriff’s office.')
      } else say('Bandit down  ·  +$8')
    }
    return
  }
  const shop = near(w, p)?.shop
  if (shop == null) return
  const item = goods[shop].find((o) => o[0] === key)
  if (!item) return
  const price = item[2]
  if (p.cash < price) return say('You need $' + (price - p.cash) + ' more.')
  if (key === 'rob') {
    if (w.safe > 0) return say('Vault refills in ' + Math.ceil(w.safe) + ' seconds.')
    if (w.heist || w.players.some((q) => q.loot)) return say('A robbery is already in progress.')
    w.heist = { id: p.id, left: 4 }
    p.heat = 60
    all(p.name + ' is cracking the safe! Stay inside the bank.')
    sound('alarm')
    return
  }
  if (key === 'bounty') {
    if (!p.ammo && !p.reserve) p.ammo = 6
    if (w.bounty > 0) return say('New contract in ' + Math.ceil(w.bounty) + ' seconds.')
    if (w.bandits && !w.actors.some((n) => n.type === 'bandit' && !n.down)) {
      for (const q of w.players) {
        q.cash += 60
        q.contracts++
        q.trail = 5
      }
      w.bounty = 45
      w.bandits = false
      sound('win')
      all('Bounty paid  ·  $60 each')
    } else {
      w.bandits = true
      p.trail = 2
      say('Clear three bandits at Red Bluff, then come back.')
    }
    return
  }
  if (key === 'parcel') {
    if (p.parcel) return say('Ride to Coyote Hollow to deliver the mail.')
    p.parcel = true
    p.trail = 10
    return say('Deliver the mail to Coyote Hollow  ·  $20')
  }
  if (key === 'rumor') return say(tips[Math.floor(w.time) % tips.length])
  if (key === 'horse') {
    p.horse = { x: 3, z: 20, a: 0 }
    return say('Your horse is outside the stable.')
  }
  if (key === 'pardon') {
    if (p.loot || !p.heat) return say('No warrant you can settle here.')
    p.heat = 0
  }
  if (key === 'sell') {
    if (!p.pelts) return say('Look for deer in Pronghorn Flats.')
    const money = p.pelts * 12
    p.cash += money
    p.pelts = 0
    sound('buy')
    return say('Sold pelts for $' + money)
  }
  if (key === 'rifle' || key === 'saddle') {
    if (p[key]) return say('Already equipped.')
    p[key] = true
  }
  if (key === 'ammo') p.reserve += 24
  if (key === 'tonic') p.tonic++
  if (key === 'sleep' || key === 'food') {
    p.hp = 100
    p.energy = 100
  }
  p.cash -= price
  sound('buy')
  say(item[1] + '  ·  −$' + price)
}
export function drive(w, p, input, dt) {
  let { x = 0, z = 0, a = 0, sprint, aim } = input || {}
  if (![x, z, a].every(Number.isFinite)) return
  const n = Math.hypot(x, z)
  if (n > 1) {
    x /= n
    z /= n
  }
  const run = sprint && p.energy > 1 && !aim && n > 0.1
  p.energy = clamp(p.energy + dt * (run ? (p.mounted ? -5 : -11) : 9), 0, 100)
  const speed = p.mounted ? (run ? (p.saddle ? 17 : 14) : 7.4) : aim ? 2.5 : run ? 7 : 4
  p.pace = n > 0.1 ? speed : 0
  p.aim = !!aim
  if (aim || n > 0.1) p.a = aim ? a : a + Math.atan2(x, z)
  const dx = (z * Math.sin(a) + x * Math.cos(a)) * speed * dt,
    dz = (-z * Math.cos(a) + x * Math.sin(a)) * speed * dt
  if (
    p.mounted &&
    Math.abs(p.x) < 7.2 &&
    Math.abs(p.x + dx) > 6.94 &&
    Math.abs(p.x + dx) > Math.abs(p.x) &&
    Math.abs(p.z) < 28
  )
    move(p, 0, dz, 0.49)
  else move(p, dx, dz, p.mounted ? 0.49 : 0.34)
  if (p.mounted) p.horse = { x: p.x, z: p.z, a: p.a }
}
function revive(n) {
  n.x = n.x0
  n.z = n.z0
  n.down = 0
  n.hp = n.type === 'deer' ? 1 : 2
  n.cd = 1.8
}
export function tick(w, inputs, dt, emit) {
  w.time += dt
  w.safe = Math.max(0, w.safe - dt)
  if (w.bounty > 0) {
    w.bounty = Math.max(0, w.bounty - dt)
    if (!w.bounty) w.actors.filter((n) => n.type === 'bandit').forEach(revive)
  }
  for (const p of w.players) {
    drive(w, p, inputs[p.id], dt)
    p.shot = Math.max(0, p.shot - dt)
    if (p.reload > 0) {
      p.reload = Math.max(0, p.reload - dt)
      if (!p.reload) {
        const k = Math.min(6 - p.ammo, p.reserve)
        p.ammo += k
        p.reserve -= k
      }
    }
    if (p.heat && !p.loot) p.heat = Math.max(0, p.heat - dt)
    if (p.parcel && dist(p, hide) < 5) {
      p.cash += 20
      p.parcel = false
      p.trail = 7
      emit({ msg: 'Mail delivered  ·  +$20', to: p.id, s: 'win' })
    }
  }
  const h = w.heist
  if (h) {
    const p = w.players.find((o) => o.id === h.id)
    if (!p || dist(town[1], p) > 3) {
      w.heist = null
      emit({ msg: 'Robbery interrupted. Stay inside next time.', to: '*' })
    } else if ((h.left -= dt) <= 0) {
      p.loot = 125
      p.heat = 60
      w.heist = null
      w.safe = 95
      emit({ msg: 'Ride to Coyote Hollow. Stash the cash at the campfire!', to: '*', s: 'alarm' })
    }
  }
  for (const n of w.actors) {
    n.shot = Math.max(0, n.shot - dt)
    if (n.down) {
      if (n.type !== 'bandit' && (n.down -= dt) <= 0) revive(n)
      continue
    }
    const home = { x: n.x0, z: n.z0 }
    let target,
      pace = 0,
      d = Infinity
    if (n.type === 'local') {
      const z = n.z0 + Math.sin(w.time * 0.24 + n.phase) * 4.4
      n.a = z < n.z ? 0 : Math.PI
      n.pace = Math.abs(z - n.z) > 0.025 ? 0.95 : 0
      n.z += clamp(z - n.z, -dt, dt)
      continue
    }
    for (const p of w.players) {
      if (n.type === 'law' && !p.heat) continue
      let gap = dist(n, p)
      if (gap < d) {
        target = p
        d = gap
      }
    }
    if (n.type === 'deer') {
      if (d < 13) {
        n.a = angle(target, n)
        pace = 5.4
      } else if (dist(n, home) > 16) {
        n.a = angle(n, home)
        pace = 1.4
      } else if (Math.sin(w.time * 0.5 + n.phase) > 0.4) {
        pace = 0.7
        n.a += dt * 0.4
      }
    } else if (target && (n.type === 'law' || d < 26)) {
      n.a = angle(n, target)
      if (d > 8 || !clear(n, target)) pace = n.type === 'law' ? 6.1 : 2.5
      else pace = 0
      n.cd -= dt
      if (d < 24 && n.cd < 0 && clear(n, target)) {
        n.cd = 2.7 + Math.random()
        n.shot = 0.35
        const hit = Math.random() < (target.pace > 5 ? 0.38 : 0.73)
        emit({ s: 'gun', x: n.x, z: n.z, hit: hit ? target.id : null })
        if (hit) target.hp -= n.type === 'law' ? 10 : 13
      }
    } else if (dist(n, home) > 1.8) {
      n.a = angle(n, home)
      pace = 2.4
    }
    n.pace = pace
    if (pace) {
      let x = Math.sin(n.a) * pace * dt,
        z = -Math.cos(n.a) * pace * dt
      if (blocked(n.x + x, n.z + z, 0.33)) {
        if (Math.abs(n.x) < 7) {
          x = -Math.sign(n.x) * dt * pace
          z = 0
        } else {
          x = 0
          z = Math.sign(Math.round((n.z - 7) / 14) * 14 + 7 - n.z) * pace * dt
        }
      }
      move(n, x, z, 0.3)
    }
  }
  for (const p of w.players)
    if (p.hp <= 0) {
      const lost = Math.min(p.cash, 15)
      if (w.heist?.id === p.id) w.heist = null
      Object.assign(p, {
        x: 0,
        z: 24,
        a: 0,
        hp: 100,
        energy: 100,
        heat: 0,
        loot: 0,
        mounted: false,
        cash: p.cash - lost,
        ammo: 6,
        horse: { x: 2, z: 23, a: 0 },
      })
      emit({
        msg: 'Patched up in Dustwater. Lost $' + lost + ' and any stolen cash.',
        to: p.id,
        s: 'fall',
      })
    }
}
