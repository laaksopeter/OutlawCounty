import { settlement, crime, livingTick, isHostile } from './living.js'
import { limit, workId } from './geo.js'
import { escort, hireCoach, cancelCoach } from './coach.js'
import {
  trackZ,
  gate,
  springStop,
  hide,
  camp,
  grave,
  ranch,
  mine,
  depot,
  town,
  rail,
  dist,
  angle,
  clamp,
  dateNum,
  dayTime,
} from './geo.js'

export const leads = [
  [
    'The forged signature',
    'Crack the bank vault and escape, or collect the Red Bluff bounty.',
    'Sheriff Bell found the same crooked signature on fourteen deeds. The man signing them died years ago.',
  ],
  [
    'The survey',
    'Strike gold at Silver Cut, or round up three strays for June.',
    'The survey puts the entire spring on public ground. Rook moved the boundary stakes.',
  ],
  [
    'The missing manifest',
    'Steal the dispatch or defend the mail coach at South Station.',
    'Rook paid the gravedigger to hide the original deed in the empty plot at Boot Hill.',
  ],
]
export function county() {
  return {
    life: settlement(),
    proof: ['', '', ''],
    ending: '',
    battle: 0,
    news: [],
    ranch: 0,
    rent: 0,
    cattle: [],
    nextDrive: 0,
    oreReady: 0,
    express: 0,
    railOffset: 0,
    duel: null,
    raid: 0,
    coach: null,
    nextCoach: 0,
  }
}
export const bountyPay = (w) => (w.ending === 'public' ? 90 : 60)
export const trainPay = (w) => (w.ending === 'private' ? 85 : 55)
export const ready = (w) => w.proof.every(Boolean)
export const train = (w) => rail(w.time + w.railOffset)
export const clock = (w) => {
  const h = dayTime(w.time),
    m = Math.floor((h % 1) * 60)
  return (Math.floor(h) % 12 || 12) + ':' + ('0' + m).slice(-2) + (h >= 12 ? ' PM' : ' AM')
}
export function headline(w, title, story) {
  w.news.unshift({ title, story, day: dateNum(w.time), at: clock(w) })
  w.news.length = Math.min(9, w.news.length)
}
export function evidence(w, n, p, source, emit) {
  if (w.proof[n]) return
  w.proof[n] = source
  headline(w, leads[n][0], p.name + ' brought in evidence from ' + source + '. ' + leads[n][2])
  emit({
    to: '*',
    s: 'win',
    discovery: n,
    msg: ready(w)
      ? 'All three clues found. Search the empty grave on Boot Hill.'
      : leads[n][0] + '  ·  Evidence filed in your journal [J]',
  })
}
export function trailId(w, p) {
  if (w.battle === 1) return 14
  if (w.coach && p.trail === 15) return 13
  if (p.trail !== 15) return p.trail
  if (w.battle === 2) return 2
  if (w.ending) return 11
  if (!w.proof[0]) return w.bandits ? 2 : 1
  if (!w.proof[1]) return 12
  if (!w.proof[2]) return 13
  return 14
}
export function objective(w, p, b) {
  if (b.goal) return b.goal
  if (p.loot) return 'Stash the haul'
  if (w.players.some((q) => q.loot)) return 'Cover the getaway'
  if (w.heist) return 'Hold the vault · ' + w.heist.left.toFixed(1) + 's'
  if (w.battle === 1)
    return (
      'Stand against Rook · ' + w.actors.filter((n) => n.type === 'raider' && !n.down).length + ' left'
    )
  if (w.battle === 2 && (b === town[2] || b === hide))
    return b === hide ? 'Sell the deed' : 'File the deed'
  if (w.cattle.length && p.trail === 11)
    return w.cattle.every((o) => o.home)
      ? 'Collect your pay'
      : 'Round up strays · ' + w.cattle.filter((o) => o.home).length + '/3'
  if (p.parcel && b === hide) return 'Deliver the mail'
  if (b === town[1]) return w.safe ? 'Vault locked · ' + Math.ceil(w.safe) + 's' : 'Bank job'
  if (b === camp)
    return w.actors.some((n) => n.type === 'bandit' && !n.down) ? 'Clear the camp' : 'Explore Red Bluff'
  if (b === town[2]) return w.bandits ? 'Claim the bounty' : 'Meet Sheriff Bell'
  if (b === mine) return 'Work the seam'
  if (b === grave) return ready(w) && !w.ending ? 'Search the grave' : 'Explore the cemetery'
  if (b === w.coach)
    return (b.fight ? 'Ambush' : b.waiting ? 'Catch up' : 'Escort') + ' · ' + b.hp + '%'
  if (b === depot || b.mail) return train(w).stopped ? 'Take the dispatch' : 'Signal the train'
  if (b === springStop) return 'Rest at the spring'
  if (b === ranch) return w.ranch ? 'Tend your ranch' : 'Talk to June'
  return 'On the trail'
}
export function countyNear(w, p) {
  const car = train(w)
  if (w.coach && w.coach.fight && dist(p, w.coach) < 4.5 && w.coach.hp < 100)
    return {
      label: w.coach.repair ? 'Repair in ' + Math.ceil(w.coach.repair) + 's' : 'Repair coach',
      act: 'repair',
    }
  if (!w.coach && car.stopped && dist(p, car) < 5.8 && Math.abs(p.x - car.x) < 4.9)
    return { label: 'Lift the dispatch', act: 'express' }
  if (dist(p, springStop) < 4.3) return { label: 'Willow Springs', act: 'spring' }
  if (dist(p, grave) < 4.2)
    return { label: w.battle === 1 ? 'Hold Boot Hill' : 'Inspect empty grave', act: 'grave' }
  if (dist(p, ranch) < 5) return { label: 'Juniper Ranch', act: 'ranch' }
  if (dist(p, mine) < 5) return { label: 'Work Silver Cut', act: 'mine' }
  if (dist(p, depot) < 4.5) return { label: 'Railroad telegraph', act: 'station' }
  if (dist(p, hide) < 4.8) return { label: 'Coyote Hollow', act: 'fence' }
  if (dist(p, camp) < 3.2 && !w.actors.some((n) => n.type === 'bandit' && !n.down))
    return { label: 'Search the firepit', act: 'camp' }
  return null
}
export function offer(w, p) {
  if (!w.ending && w.battle === 2)
    return [
      'The last deed',
      'Give the spring back to the town at the sheriff’s office or sell the deed at Coyote Hollow. One choice decides it for the whole posse.',
    ]
  if (w.battle === 1)
    return [
      'Hold the hill',
      'Silas Rook and his hired guns are riding you down. Drop the red coats. The man in the white hat can take six hits.',
    ]
  if (w.ending)
    return w.ending === 'public'
      ? [
          'The spring runs free',
          'The town kept its water. Sheriff Bell deputized your posse. Every Red Bluff bounty now pays $90 per rider.',
        ]
      : [
          'A private fortune',
          'The syndicate owns the water. The syndicate will pay extra for stolen dispatches. Each train job now pays $85.',
        ]
  if (ready(w))
    return [
      'An empty grave',
      'Find the lantern at the foot of Boot Hill chapel. Bring ammunition and tonic. Rook will be waiting.',
    ]
  return [
    'The Last Deed',
    'Silas Rook is stealing Dustwater’s only spring with forged deeds. Pick one route for each lead. Your posse can split up to cover more ground.',
  ]
}
const order = (w, k, sec) => (w[k] = Math.max(0, w[k] - sec))
export function countyTick(w, dt, emit) {
  livingTick(w, dt, emit)
  for (const k of ['express', 'oreReady', 'nextDrive', 'nextCoach']) order(w, k, dt)
  escort(w, dt, emit, () => {
    headline(
      w,
      'The surveyor reaches Pronghorn Flats',
      'The posse fought off two ambushes on the mail road. The grateful surveyor handed over a copy of Rook’s manifest.',
    )
    evidence(w, 2, w.players[0], 'the mail coach', emit)
    emit({ to: '*', msg: 'Coach safe! $85 per rider. The surveyor shared his manifest. [J]', s: 'win' })
  })
  if (w.ranch) w.rent = Math.min(100, w.rent + dt * w.ranch * 0.16)
  if (w.cattle.length) {
    for (const [i, o] of w.cattle.entries()) {
      if (o.home) continue
      const rider = w.players.find((p) => p.id === o.lead)
      if (!rider || dist(o, rider) > 26) o.lead = ''
      if (!o.lead) {
        const q = w.players.find((p) => p.mounted && dist(p, o) < 8)
        if (q) {
          o.lead = q.id
          emit({ to: q.id, msg: 'The steer is following. Ride to the south gate.' })
        }
      }
      const p = w.players.find((q) => q.id === o.lead)
      o.pace = 0
      if (p) {
        const gap = dist(p, o)
        o.a = angle(o, p)
        if (gap > 2.2 + i * 0.6) {
          o.pace = Math.min(16, 4 + gap * 1.35)
          o.x += Math.sin(o.a) * o.pace * dt
          o.z -= Math.cos(o.a) * o.pace * dt
        }
      }
      if (dist(o, gate) < 5.9 || dist(o, ranch) < 11.5) {
        o.home = true
        o.lead = ''
        o.x = ranch.x - 6 + i * 5
        o.z = ranch.z + 6
        o.pace = 0
        emit({
          to: '*',
          s: 'buy',
          msg: w.cattle.every((c) => c.home)
            ? 'Herd is safe. See June at the ranch for your pay.'
            : 'One more steer back at Juniper Ranch.',
        })
      }
    }
  }
  if (w.battle === 1 && w.actors.every((n) => n.type !== 'raider' || n.down)) {
    w.battle = 2
    headline(
      w,
      'Rook falls at Boot Hill',
      'A battered tin box held the deed all along. The county now waits for the riders to decide who gets the spring.',
    )
    for (const p of w.players) p.trail = 2
    emit({
      msg: 'Deed recovered! File it with the sheriff or sell it at Coyote Hollow. [J]',
      s: 'win',
      to: '*',
    })
  }
  const d = w.duel
  if (d) {
    if (d.status === 'offer' && w.time > d.expires) w.duel = null
    if (d.status === 'wait' && w.time >= d.draw) {
      d.status = 'draw'
      emit({ s: 'alarm', to: '*' })
    }
    if (d.status === 'draw' && w.time > d.draw + (d.b === 'cpu' ? d.delay : 3))
      resolveDuel(w, d.b === 'cpu' ? 'cpu' : '', emit)
    if (d.status === 'done' && w.time > d.expires) w.duel = null
  }
}
export function resolveDuel(w, winner, emit, early = false) {
  const d = w.duel
  if (!d || d.status === 'done') return
  const q = w.players.find((p) => p.id === winner)
  if (q) {
    q.duels++
    q.cash += d.b === 'cpu' ? 8 : 5
  }
  d.status = 'done'
  d.expires = w.time + 3
  d.line =
    (early ? 'Early draw! ' : '') +
    (winner === 'cpu' ? 'Dutch wins' : q ? q.name + ' wins!' : 'Standoff') +
    (!early && winner ? ' · ' + Math.max(0, Math.round((w.time - d.draw) * 1000)) + ' ms' : '')
  emit({ to: '*', msg: d.line, s: 'gun' })
}
export function countHand(hand) {
  let score = 0,
    aces = 0
  for (const card of hand) {
    const v = (card % 13) + 1
    score += v === 1 ? 11 : Math.min(v, 10)
    if (v === 1) aces++
  }
  while (score > 21 && aces-- > 0) score -= 10
  return score
}
export function cards(p, key, say, sound) {
  let hand = p.hand
  function deal() {
    const used = hand.player.concat(hand.dealer)
    const deck = Array.from({ length: 52 }, (_, i) => i).filter((i) => !used.includes(i))
    return deck[Math.floor(Math.random() * deck.length)]
  }
  if (key === 'deal') {
    if (hand && !hand.done) return
    if (p.cash < 5) return say('A hand costs five dollars.')
    p.cash -= 5
    hand = p.hand = { player: [], dealer: [], done: '' }
    for (let i = 0; i < 2; i++) {
      hand.player.push(deal())
      hand.dealer.push(deal())
    }
    if (countHand(hand.player) < 21) return sound('reload')
  } else if (!hand || hand.done) return
  if (key === 'hit') hand.player.push(deal())
  const val = countHand(hand.player)
  if (key === 'hit' && val < 21) return sound('reload')
  while (val <= 21 && countHand(hand.dealer) < 17) hand.dealer.push(deal())
  const dealer = countHand(hand.dealer)
  const win = val <= 21 && (dealer > 21 || val > dealer)
  const tie = val <= 21 && val === dealer
  hand.done = win
    ? 'You win · +$5'
    : tie
      ? 'Push · $5 returned'
      : val > 21
        ? 'Bust · −$5'
        : 'House wins · −$5'
  p.cash += win ? 10 : tie ? 5 : 0
  sound(win ? 'win' : 'buy')
}
export function countyAction(w, p, key, id, emit) {
  const say = (msg, to = p.id) => emit({ msg, to }),
    sound = (s) => emit({ s, to: p.id }),
    all = (msg) => say(msg, '*')
  const site = countyNear(w, p)?.act
  const atShop = (i) => !p.mounted && dist(p, town[i]) < 2.95
  if (key === 'drink') {
    if (site !== 'spring') return true
    const fee = w.ending === 'private' ? 5 : 0
    if (p.heat || w.battle === 1 || w.coach?.fight) {
      say('Lose the law and finish the fight before resting.')
      return true
    }
    if (p.hp >= 100 && p.energy >= 99) {
      say('Already rested.')
      return true
    }
    if (p.cash < fee) {
      say('The syndicate charges $5 for water.')
      return true
    }
    p.cash -= fee
    p.hp = 100
    p.energy = 100
    sound('buy')
    say('Rested at Willow Springs' + (fee ? '  ·  −$5' : ''))
    return true
  }
  if (key === 'jump') {
    if (
      !p.air &&
      p.energy > 10 &&
      Math.abs(p.x) <= limit &&
      !(Math.abs(p.x) > 5 && Math.abs(p.x) < 15 && Math.abs(p.z) < 28)
    ) {
      p.air = p.mounted ? 0.96 : 0.72
      p.energy -= 9
    }
    return true
  }
  if (key === 'challenge' || key === 'practice') {
    if (w.duel) {
      say('A duel is already underway.')
      return true
    }
    const npc = key === 'practice',
      q = w.players.find((v) => v.slot === id && v !== p)
    if (npc && !atShop(3)) return true
    if (!npc && (!q || dist(q, p) > 35)) {
      say('Meet within 35 m of each other.')
      return true
    }
    w.duel = {
      a: p.id,
      b: npc ? 'cpu' : q.id,
      an: p.name,
      bn: npc ? 'Dutch' : q.name,
      status: npc ? 'wait' : 'offer',
      expires: w.time + 15,
      draw: w.time + 2 + Math.random() * 3,
      delay: 0.52 + Math.random() * 0.39,
    }
    return true
  }
  if (key === 'accept' || key === 'decline' || key === 'draw') {
    const d = w.duel
    if (!d || ![d.a, d.b].includes(p.id)) return true
    if (d.status === 'offer') {
      if (key === 'decline') w.duel = null
      if (key === 'accept' && d.b === p.id) {
        d.status = 'wait'
        d.draw = w.time + 2 + Math.random() * 3
      }
    } else if (key === 'draw')
      resolveDuel(w, w.time >= d.draw ? p.id : d.a === p.id ? d.b : d.a, emit, w.time < d.draw)
    return true
  }
  if (['deal', 'hit', 'stand'].includes(key)) {
    if (atShop(3)) cards(p, key, say, sound)
    return true
  }
  if (key === 'escort' && site === 'station') {
    if (w.coach || w.nextCoach) return true
    if (w.heist || w.battle === 1 || w.players.some((q) => q.heat || q.loot)) {
      say('Clear all warrants and finish active fights first.')
      return true
    }
    hireCoach(w, emit)
    return true
  }
  if (key === 'abandon' && w.coach && p.id === 'host') {
    cancelCoach(w, emit)
    return true
  }
  if (key === 'repair' && site === 'repair') {
    if (!w.coach.repair) {
      w.coach.hp = Math.min(100, w.coach.hp + 22)
      w.coach.repair = 12
      sound('buy')
      say('Coach repaired · ' + w.coach.hp + '%')
    }
    return true
  }
  if (key === 'express') {
    if (site !== 'express') return true
    if (w.express) {
      say('Rook’s next dispatch arrives in ' + Math.ceil(w.express) + ' s.')
      return true
    }
    crime(w, p, emit)
    w.express = 72
    const pay = trainPay(w)
    p.cash += pay
    p.heat = Math.max(p.heat, 28)
    p.renown--
    p.trains++
    p.trail = 15
    for (const n of w.actors.filter((n) => n.type === 'law').slice(0, 2)) {
      if (!n.down && !w.players.some((q) => q.loot)) {
        n.x = clamp(p.x + 14, -110, 110)
        n.z = trackZ - 10 + (n.phase % 8)
        n.cd = 2
      }
    }
    headline(
      w,
      'Dispatch stolen from the Copper Line',
      p.name +
        ' slipped away with $' +
        pay +
        ' and the railway manifest. Two deputies took up the chase.',
    )
    all(p.name + ' took $' + pay + ' off the mail car. Ride clear of the law!')
    evidence(w, 2, p, 'South Station', emit)
    return true
  }
  if (key === 'signal' && site === 'station') {
    const t = train(w)
    if (!t.stopped) {
      w.railOffset += t.wait - 4
      all('Signal sent. The green mail car will stop here.')
    }
    p.trail = 13
    sound('whistle')
    return true
  }
  if (key === 'strike' && site === 'mine') {
    if (w.oreReady) {
      say('This seam needs ' + Math.ceil(w.oreReady) + ' s to settle.')
      return true
    }
    if (id < 2 || id > 3) {
      say('The vein slipped away. Try another swing.')
      return true
    }
    w.oreReady = 28
    p.ore += id
    p.renown++
    p.trail = workId
    p.path = 1
    say('Mined ' + id + ' nuggets. Ride to Iron Creek or sell at the store.')
    sound('buy')
    evidence(w, 1, p, 'Silver Cut', emit)
    return true
  }
  if (key === 'gold' && atShop(0)) {
    if (!p.ore) {
      say('Strike the seam at Silver Cut first.')
      return true
    }
    const value = goldPrice(w) * p.ore
    p.cash += value
    p.ore = 0
    sound('buy')
    say('Sold gold for $' + value)
    return true
  }
  if (key === 'drive' && site === 'ranch') {
    if (w.nextDrive > 0) {
      say('The next drive starts in ' + Math.ceil(w.nextDrive) + ' s.')
      return true
    }
    p.trail = 11
    if (!w.cattle.length) {
      w.cattle = [
        [51, 65],
        [82, 69],
        [103, 52],
      ].map(([x, z]) => ({ x, z, lead: '', home: false, a: 0, pace: 0 }))
      all('Three strays! Ride close to each one, then lead them home.')
    } else if (w.cattle.every((c) => c.home)) {
      const pay = 45 + 15 * w.ranch
      w.cattle = []
      w.nextDrive = 48
      for (const q of w.players) {
        q.cash += pay
        q.drives++
        q.renown++
      }
      p.trail = 15
      headline(
        w,
        'Three strays back at Juniper',
        p.name + ' brought the herd home before the rustlers could catch up.',
      )
      all('Drive complete · $' + pay + ' per rider')
      sound('win')
      evidence(w, 1, p, 'Juniper Ranch', emit)
    } else say('Follow the cattle markers. Keep the herd within 26 metres.')
    return true
  }
  if (key === 'buyRanch' && site === 'ranch') {
    const cost = [150, 125, 225][w.ranch]
    if (!cost || cost !== id) {
      say('The ranch has changed. Reopen its books.')
      return true
    }
    if (p.cash < cost) {
      say('You need another $' + (cost - p.cash) + '.')
      return true
    }
    p.cash -= cost
    w.ranch++
    p.renown += 2
    headline(
      w,
      ['', 'Juniper finds a new owner', 'Barn raised at Juniper', 'Windmill fills the troughs'][
        w.ranch
      ],
      p.name + ' invested $' + cost + ' at the ranch. The whole posse has a share.',
    )
    sound('win')
    all('Juniper Ranch · ' + ['', 'Property purchased', 'New barn', 'New windmill'][w.ranch])
    return true
  }
  if (key === 'rent' && site === 'ranch') {
    const cash = Math.floor(w.rent)
    if (!cash) {
      say('No wages to collect yet.')
      return true
    }
    w.rent -= cash
    p.cash += cash
    sound('buy')
    say('Collected $' + cash + ' in cattle sales.')
    return true
  }
  if (key === 'grave' && site === 'grave') {
    if (w.coach) {
      say('Finish the coach run before opening the grave.')
      return true
    }
    if (w.ending || w.battle || !ready(w)) {
      say(w.ending ? 'The grave stands empty.' : 'Check your journal for the missing evidence.')
      return true
    }
    w.battle = 1
    for (const n of w.actors.filter((n) => n.type === 'raider')) {
      n.down = 0
      n.hp = n.boss ? 6 : 2
      n.x = n.x0
      n.z = n.z0
      n.cd = 2.7 + (n.phase % 2)
    }
    for (const q of w.players) {
      q.reserve = Math.max(q.reserve, 18)
      q.tonic = Math.max(q.tonic, 1)
      q.trail = 14
    }
    all('Rook has come for the deed! Take cover and defeat his gang.')
    sound('alarm')
    return true
  }
  if ((key === 'file' && atShop(2)) || (key === 'sellDeed' && site === 'fence')) {
    if (w.battle !== 2 || w.ending) return true
    const good = key === 'file'
    w.ending = good ? 'public' : 'private'
    w.battle = 3
    for (const q of w.players) {
      q.cash += good ? 150 : 300
      q.renown += good ? 8 : -8
      if (good) q.deputy = true
      q.trail = 11
      if (!q.loot) q.heat = 0
    }
    headline(
      w,
      good ? 'Dustwater keeps its spring' : 'Syndicate buys the spring',
      p.name +
        (good
          ? ' filed the deed with Bell. Every family now has a permanent claim to clean water. The posse earned badges and $150 each.'
          : ' delivered the deed to the syndicate. The water now carries a price. The posse rode away with $300 each.'),
    )
    emit({
      to: '*',
      ending: w.ending,
      s: 'win',
      msg: 'The Last Deed · ' + (good ? 'Water for all' : 'Sold to the syndicate'),
    })
    return true
  }
  if (key === 'cache' && site === 'camp' && !w.raid) {
    p.cash += 22
    w.raid = 1
    p.reserve += 12
    say('Found $22 and twelve cartridges.')
    return true
  }
  return false
}
export function goldPrice(w) {
  return [18, 23, 15, 21][Math.floor(w.time / 90) % 4]
}
export function persistent(w) {
  const {
    life,
    time,
    proof,
    ending,
    battle,
    news,
    ranch,
    rent,
    coach,
    nextCoach,
    cattle,
    nextDrive,
    oreReady,
    express,
    railOffset,
    raid,
    bounty,
    bandits,
    safe,
  } = w
  return {
    life,
    time,
    proof,
    ending,
    battle,
    news,
    ranch,
    rent,
    coach,
    nextCoach,
    cattle: cattle.map((o) => ({ ...o, lead: '' })),
    nextDrive,
    oreReady,
    express,
    railOffset,
    raid,
    bounty,
    bandits,
    safe,
    defeated: w.actors
      .filter((n) => n.type === 'bandit' || n.type === 'raider' || n.type === 'robber' || isHostile(n))
      .map((n) => [n.hp, n.down, n.x, n.z, n.x0, n.z0]),
  }
}
export function restore(w, data) {
  if (!data || !Array.isArray(data.proof)) return
  for (const k of Object.keys(persistent(w))) if (k !== 'defeated' && data[k] != null) w[k] = data[k]
  let i = 0
  for (const n of w.actors)
    if (n.type === 'bandit' || n.type === 'raider' || n.type === 'robber' || isHostile(n)) {
      const pair = data.defeated?.[i++]
      if (pair) {
        n.hp = pair[0]
        n.down = pair[1]
        if (pair.length === 6) [n.x, n.z, n.x0, n.z0] = pair.slice(2)
      }
    }
}
