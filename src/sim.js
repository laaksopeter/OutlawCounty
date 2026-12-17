import {
  abandonCargo,
  citizen,
  crime,
  isHostile,
  isLaw,
  livingAction,
  target,
  worksite,
} from './living.js'
import { placeId, workId } from './geo.js'
import {
  county,
  countyNear,
  countyAction,
  countyTick,
  trailId,
  evidence,
  headline,
  train,
  bountyPay,
} from './county.js'
import { walkTo } from './nav.js'
import {
  clamp,
  dist,
  angle,
  gate,
  springStop,
  town,
  hide,
  camp,
  hunt,
  blocked,
  move,
  clear,
  limit,
  places,
  trackZ,
} from './geo.js'
export * from './geo.js'
export function player(id, name, saved = {}) {
  const p = {
    ...citizen(),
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
    trail: 15,
    escorts: 0,
    renown: 0,
    trains: 0,
    duels: 0,
    drives: 0,
    ore: 0,
    parcel: false,
    air: 0,
    hand: null,
    down: 0,
    delivery: 0,
    kills: 0,
    wins: 0,
    contracts: 0,
    rifle: false,
    saddle: false,
    aim: false,
  }
  for (const k of [
    ...Object.keys(citizen()),
    'escorts',
    'renown',
    'duels',
    'drives',
    'ore',
    'trains',
    'parcel',
    'delivery',
    'kills',
    'hand',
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
  // New scenery or a save taken mid-jump may leave a returning rider inside a solid prop.
  const radius = p.mounted ? 0.49 : 0.34
  if (blocked(p.x, p.z, radius)) {
    let point
    for (let ring = 0.5; ring <= 12 && !point; ring += 0.5)
      for (let j = 0; j < 24; j++) {
        const x = p.x + ring * Math.sin((j * Math.PI) / 12),
          z = p.z + ring * Math.cos((j * Math.PI) / 12)
        if (Math.abs(x) < limit && Math.abs(z) < limit && !blocked(x, z, radius)) {
          point = { x, z }
          break
        }
      }
    Object.assign(p, point || { x: 0, z: 24 })
  }
  if (p.mounted) p.horse = { x: p.x, z: p.z, a: p.a }
  else if (blocked(p.horse.x, p.horse.z, 0.6)) p.horse = { x: 2, z: 23, a: 0 }
  return p
}
export function addPlayer(w, id, name, saved) {
  const slot = [0, 1, 2, 3].find((i) => !w.players.some((p) => p.slot === i))
  if (slot == null || w.players.some((p) => p.id === id)) return
  const p = player(id, name, saved || {})
  if (w.ending === 'public' && saved && saved.deputy == null) p.deputy = true
  if (saved?.heat && w.life.robbery?.carrier === p.cid) w.life.robbery.carrier = 0
  if (!p.cid || w.players.some((q) => q.cid === p.cid)) p.cid = ++w.life.serial
  w.life.serial = Math.max(w.life.serial, p.cid)
  p.slot = slot
  if (!saved) {
    p.x = -slot * 0.85
    p.horse.z -= slot * 2.5
  }
  w.players.push(p)
  return p
}
export function world() {
  const w = {
    ...county(),
    time: 0,
    players: [],
    actors: [],
    safe: 0,
    heist: null,
    bounty: 0,
    bandits: false,
  }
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
  for (let i = 0; i < 4; i++) {
    actor('raider', [69, 100, 99, 74][i], [-43, -25, -46, -18][i], i)
    Object.assign(w.actors.at(-1), { down: 1, boss: i === 0 })
  }
  for (let i = 0; i < 5; i++) {
    actor('robber', 0, 46, i)
    w.actors.at(-1).down = 1
  }
  for (const kind of ['guard', 'rustler', 'gunman'])
    for (let i = 0; i < 4; i++) {
      actor(kind, 0, 0)
      w.actors.at(-1).down = 1
    }
  return w
}
export function destination(w, p) {
  if (w.life.robbery?.carrier === p.cid) return target(w, p, 3)
  if (w.life.freight?.id === p.cid && !p.loot && !w.heist) return target(w, p, 10)
  if (p.loot || (p.trail !== workId && w.players.some((q) => q.loot))) return hide
  if (w.heist && (w.heist.id === p.id || p.trail !== workId)) return town[1]
  const id = trailId(w, p)
  if (w.battle !== 2 && w.bandits && id === 2)
    return w.actors.some((n) => n.type === 'bandit' && !n.down) ? camp : town[2]
  if (id === 11 && w.cattle.length && w.cattle.some((n) => !n.home)) {
    if (w.cattle.some((n) => n.lead === p.id)) return gate
    const steer = w.cattle.filter((n) => !n.home && !n.lead).sort((a, b) => dist(p, a) - dist(p, b))[0]
    if (steer) return { ...steer, name: 'Stray steer' }
  }
  if (id === 13 && w.coach) return w.coach
  if (id === 13 && train(w).stopped) return { ...train(w), name: 'Green mail car', mail: true }
  if (id === workId) return target(w, p)
  if (id >= 16) return places[id - 1] || springStop
  return places[id] || town[1]
}
export function near(w, p) {
  if (p.down) return { label: 'Wait for help', act: 'down' }
  const q = w.players.find((q) => q.down && q !== p && dist(p, q) < 3)
  if (q) return { label: 'Revive ' + q.name, act: 'revive', who: q.id }
  if (p.loot && dist(p, hide) < 5) return { label: 'Stash the haul', act: 'stash' }
  if (w.heist?.id === p.id) return { label: 'Abandon robbery', act: 'cancel' }
  const spot = worksite(w, p)
  if (spot) return { label: spot.name, act: 'work', spot }
  const site = countyNear(w, p)
  if (site) return site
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
  'Rook’s buried something up on Boot Hill. Find the three clues first.',
  'The station offers two jobs. Guard the coach for honest pay, or rob the train.',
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
  if (
    w.life.robbery?.carrier === p.cid &&
    ['pardon', 'rob', 'express', 'file', 'sellDeed', 'bounty'].includes(key)
  )
    return say('Deliver the payroll first.')
  if (livingAction(w, p, key, id, emit)) return
  if (countyAction(w, p, key, id, emit)) return
  if (key === 'dismount' && p.mounted) {
    p.mounted = false
    p.horse = { x: p.x, z: p.z, a: p.a }
    move(p, -1.35 * Math.cos(p.a), -1.35 * Math.sin(p.a))
    return
  }
  if (key === 'trail') {
    if (Number.isInteger(id) && id >= 0 && id <= placeId(places.length - 1)) p.trail = id
    return
  }
  if (key === 'mount' && !p.mounted && dist(p, p.horse) < 2.65 && clear(p, p.horse, 0.25)) {
    p.mounted = true
    p.x = p.horse.x
    p.z = p.horse.z
    p.a = p.horse.a
    sound('step')
    return
  }
  if (key === 'mount') key = 'whistle'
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
        return say('Your horse is here. Press H to ride.')
      }
    }
    return
  }
  if (key === 'use') {
    const it = near(w, p)
    if (it?.act === 'revive') {
      const q = w.players.find((q) => q.id === it.who)
      q.hp = 62
      q.down = 0
      all(p.name + ' got ' + q.name + ' back in the fight.')
      sound('win')
      return
    }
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
      p.renown -= 2
      headline(
        w,
        'Bank cleaned out',
        p.name + ' escaped with $' + payout + '. A forged deed was tucked under the banknotes.',
      )
      evidence(w, 0, p, 'Dustwater Bank', emit)
      p.cash += payout
      p.trail = 15
      for (const q of w.players)
        if (q !== p && !isLaw(w, q)) {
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
    if (it?.act === 'talk') {
      if (w.ending === 'public')
        say('My kids still have water because of you, Deputy. Bell has extra pay for your posse.')
      else if (w.ending === 'private')
        say('Five dollars for a drink of water. The syndicate must have paid you well.')
      else if (w.battle === 2)
        say('Please take the deed to Bell. We can’t afford to buy our water back.')
      else if (w.proof.every(Boolean))
        say('The grave with the lantern. That’s the one the railroad men came to see.')
      else say(tips[Math.floor(w.time) % tips.length])
    }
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
    const n = w.actors[id]
    emit({
      s: 'gun',
      x: p.x,
      z: p.z,
      gun: p.id,
      actor: n && !n.down && n.type !== 'local' && clear(p, n) ? id : -1,
      a: p.a,
    })
    if (!n || n.down || n.type === 'local' || dist(p, n) > 78 || !clear(p, n)) return
    if (n.type === 'guard') crime(w, p, emit)
    if (n.type === 'law') {
      crime(w, p, emit)
      p.heat = Math.max(p.heat, 42)
      p.renown--
    }
    n.hit = 0.19
    n.hp -= p.rifle ? 2 : 1
    if (n.hp > 0) {
      if (n.boss) say('Silas Rook · ' + n.hp + ' hits left')
      return
    }
    if (n.type === 'raider' || n.type === 'robber' || n.type === 'bandit' || isHostile(n)) p.kills++
    n.down = n.type === 'law' ? 24 : n.type === 'deer' ? 60 : 120
    if (n.type === 'deer') {
      p.pelts++
      say('Deer pelt collected  ·  $12 at the store')
    }
    if (n.type === 'bandit') {
      p.cash += 8
      if (w.actors.every((o) => o.type !== 'bandit' || o.down)) {
        w.bandits = true
        for (const q of w.players) if (q.trail !== workId) q.trail = 2
        all('Red Bluff is clear. Collect $' + bountyPay(w) + ' at the sheriff’s office.')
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
    if (w.coach) return say('Finish the escort before robbing the bank.')
    if (w.safe > 0) return say('Vault refills in ' + Math.ceil(w.safe) + ' seconds.')
    if (w.heist || w.players.some((q) => q.loot)) return say('A robbery is already in progress.')
    crime(w, p, emit)
    w.heist = { id: p.id, left: 4, bonus: id === 3 ? 25 : 0 }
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
        q.cash += bountyPay(w)
        q.contracts++
        q.renown += 2
        if (q.trail !== workId) q.trail = 15
      }
      headline(
        w,
        'Red Bluff gang scattered',
        p.name + ' collected the bounty. Bell turned over a forged signature from the gang’s papers.',
      )
      evidence(w, 0, p, 'Sheriff Bell', emit)
      w.bounty = 45
      w.bandits = false
      sound('win')
      all('Bounty paid  ·  $' + bountyPay(w) + ' each')
    } else {
      w.bandits = true
      if (p.trail !== workId || !isLaw(w, p)) p.trail = 2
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
  if (p.down) return
  if (p.energy <= 1) p.wind = true
  if (p.energy > 22) p.wind = false
  const run = sprint && !p.wind && !aim && n > 0.1
  p.air = Math.max(0, (p.air || 0) - dt)
  p.rise =
    Math.sin(Math.PI * clamp(p.air / (p.mounted ? 0.96 : 0.72), 0, 1)) * (p.mounted ? 1.95 : 1.57)
  p.energy = clamp(p.energy + dt * (run ? (p.mounted ? -5 : -11) : 9), 0, 100)
  const speed = p.mounted ? (run ? (p.saddle ? 17 : 14) : 7.4) : aim ? 2.5 : run ? 7 : 4
  p.pace = n > 0.1 ? speed : 0
  const ox = p.x,
    oz = p.z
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
    move(p, 0, dz, 0.49, p.rise)
  else move(p, dx, dz, p.mounted ? 0.49 : 0.34, p.rise)
  const rad = p.mounted ? 0.49 : 0.34
  if (!blocked(p.x, p.z, rad)) {
    p.lastX = p.x
    p.lastZ = p.z
  } else if (!p.air && p.lastX != null) {
    p.x = p.lastX
    p.z = p.lastZ
  }
  const car = train(w)
  if (Math.abs(p.z - trackZ) < 2.16 && p.x > car.x - 15.5 && p.x < car.x + 15.5)
    p.z = trackZ + Math.sign(oz - trackZ || 1) * 2.17
  if (Math.hypot(p.x - ox, p.z - oz) < 0.0001) p.pace = 0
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
  countyTick(w, dt, emit)
  w.safe = Math.max(0, w.safe - dt)
  if (w.bounty > 0) {
    w.bounty = Math.max(0, w.bounty - dt)
    if (!w.bounty) {
      w.actors.filter((n) => n.type === 'bandit').forEach(revive)
      w.raid = 0
    }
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
    if (w.life.robbery?.carrier === p.cid) p.heat = 70
    else if (p.heat && !p.loot) p.heat = Math.max(0, p.heat - dt)
    if (p.parcel && dist(p, hide) < 5) {
      p.cash += 20
      p.delivery++
      p.renown++
      p.parcel = false
      p.trail = 7
      emit({ msg: 'Mail delivered  ·  +$20', to: p.id, s: 'win' })
    }
  }
  const h = w.heist
  if (h) {
    const p = w.players.find((o) => o.id === h.id)
    if (!p || p.down || dist(town[1], p) > 3) {
      w.heist = null
      emit({ msg: 'Robbery interrupted. Stay inside next time.', to: '*' })
    } else if ((h.left -= dt) <= 0) {
      p.loot = 125 + (h.bonus || 0)
      p.heat = 60
      w.heist = null
      w.safe = 95
      w.life.vault = Math.max(0, w.life.vault - 40)
      emit({ msg: 'Ride to Coyote Hollow. Stash the cash at the campfire!', to: '*', s: 'alarm' })
    }
  }
  for (const [idx, n] of w.actors.entries()) {
    n.hit = Math.max(0, (n.hit || 0) - dt)
    n.shot = Math.max(0, n.shot - dt)
    if (n.down) {
      if (!isHostile(n) && !['bandit', 'raider', 'robber'].includes(n.type) && (n.down -= dt) <= 0)
        revive(n)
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
      if (p.down) continue
      if (n.type === 'law' && !p.heat) continue
      if (n.type === 'guard' && p.path !== 3 && !p.heat) continue
      let gap = dist(n, p)
      if (gap < d) {
        target = p
        d = gap
      }
    }
    if (n.type === 'law' && target && d > 65 && w.life.robbery?.carrier === target.cid) {
      const x = target.x + Math.sin(target.a + n.phase * 0.03) * 31,
        z = target.z - Math.cos(target.a + n.phase * 0.03) * 31
      if (!blocked(x, z, 0.4) && Math.max(Math.abs(x), Math.abs(z)) < limit) {
        n.x = x
        n.z = z
        n.cd = 2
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
    } else if (target && (n.type === 'law' || (n.type === 'raider' && d < 44) || d < 26)) {
      n.a = angle(n, target)
      if (d > (n.boss ? 13 : 8) || !clear(n, target))
        pace = n.type === 'law' ? 6.1 : n.boss ? 3.55 : 2.5
      else pace = 0
      n.cd -= dt
      if (d < 24 && n.cd < 0 && clear(n, target)) {
        n.cd = (n.boss ? 1.85 : 2.7) + Math.random()
        n.shot = 0.35
        const hit = Math.random() < (target.pace > 5 ? 0.38 : 0.73)
        emit({ s: 'gun', x: n.x, z: n.z, actor: idx, victim: target.id, hit: hit ? target.id : null })
        if (hit) target.hp -= n.type === 'law' ? 10 : n.boss ? 17 : 13
      }
    } else if (dist(n, home) > 1.8) {
      n.a = angle(n, home)
      pace = 2.4
    }
    n.pace = pace
    const chase = target && (n.type === 'law' || d < (n.type === 'raider' ? 44 : 26))
    n.aim = !!chase && d < 24
    if (pace) {
      if (n.type === 'deer') move(n, Math.sin(n.a) * pace * dt, -Math.cos(n.a) * pace * dt, 0.3)
      else walkTo(n, chase ? target : home, pace, dt, w.time)
    }
  }
  const survivor = w.players.some((q) => q.hp > 0)
  for (const p of w.players)
    if (p.hp <= 0) {
      abandonCargo(w, p)
      if (!p.down && survivor) {
        p.down = 18
        p.mounted = false
        p.pace = 0
        if (w.heist?.id === p.id) w.heist = null
        emit({ to: '*', msg: p.name + ' is down! Get close and press E to help.' })
      }
      if (p.down && (p.down = Math.max(0, p.down - dt)) > 0 && survivor) continue
      p.down = 0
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
