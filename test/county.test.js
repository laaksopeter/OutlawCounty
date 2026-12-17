import test from 'node:test'
import assert from 'node:assert/strict'
import {
  world,
  addPlayer,
  near,
  destination,
  action,
  tick,
  town,
  hide,
  grave,
  depot,
  mine,
  ranch,
  trackZ,
  blocked,
  angle,
  dist,
} from '../src/sim.js'
import { persistent, restore, train, countHand, ready } from '../src/county.js'

function ride() {
  const w = world(),
    p = addPlayer(w, 'host', 'Bell'),
    events = [],
    emit = (e) => events.push(e)
  const act = (key, target = -1, player = p) => action(w, player, key, target, emit)
  const advance = (seconds, input = {}) => {
    for (let i = 0; i < Math.round(seconds * 40); i++) tick(w, { host: input }, 0.025, emit)
  }
  const at = (site) => {
    p.x = site.x
    p.z = site.z
  }
  return { w, p, act, advance, at, events }
}

test('A perfect heist only files evidence once the money is safe', () => {
  const { w, p, advance, at, act } = ride()
  at(town[1])
  act('rob', 3)
  advance(4.1)
  assert.ok(!w.proof[0])
  assert.equal(destination(w, p), hide)
  at(hide)
  act('use')
  assert.equal(p.cash, 175)
  assert.equal(w.proof[0], 'Dustwater Bank')
  assert.equal(destination(w, p), mine)
})

test('The survey needs two good strikes, the seam has a cooldown, and gold has a market', () => {
  const { w, p, at, act } = ride()
  act('strike', 3)
  assert.equal(p.ore, 0)
  at(mine)
  act('strike', 1)
  assert.equal(w.proof[1], '')
  act('strike', 2)
  act('strike', 3)
  assert.equal(w.proof[1], 'Silver Cut')
  assert.equal(p.ore, 2)
  at(town[0])
  w.time = 91
  act('gold')
  assert.equal(p.cash, 71)
  assert.equal(p.ore, 0)
})

test('Signal, intercept and escape with only one manifest per dispatch', () => {
  const { w, p, at, act, advance } = ride()
  w.time = 27
  at(depot)
  assert.equal(train(w).stopped, false)
  act('signal')
  advance(4.2)
  assert.equal(destination(w, p).name, 'Green mail car')
  act('express')
  assert.equal(p.trains, 0)
  p.z = trackZ - 3
  assert.equal(near(w, p).act, 'express')
  act('express')
  act('express')
  assert.equal(w.proof[2], 'South Station')
  assert.equal(p.cash, 80)
  assert.equal(p.heat, 28)
  assert.equal(w.actors.filter((n) => n.type === 'law' && dist(n, p) < 22).length, 2)
  advance(0.5)
  assert.equal(p.trains, 1)
})

test('Ranch investment, leading cattle, shared drive payout and saved income', () => {
  const { w, p, at, act, advance } = ride()
  const q = addPlayer(w, 'q', 'Lucky')
  at(ranch)
  p.cash = 525
  for (const n of [150, 150, 125, 225]) act('buyRanch', n)
  assert.equal(p.cash, 25)
  assert.equal(w.ranch, 3)
  act('drive')
  p.mounted = true
  for (const o of w.cattle) {
    at(o)
    advance(0.1)
    assert.equal(o.lead, p.id)
    assert.equal(destination(w, p).name, 'South gate')
    for (let i = 0; i < 120 && !o.home; i++) {
      const dest = destination(w, p)
      advance(0.05, { a: angle(p, dest), z: dist(p, dest) > 1 ? 1 : 0 })
    }
    assert.ok(o.home, JSON.stringify([o, p.x, p.z]))
  }
  at(ranch)
  act('drive')
  act('drive')
  assert.equal(w.proof[1], 'Juniper Ranch')
  assert.equal(q.cash, 115)
  assert.equal(p.cash, 115)
  advance(5)
  const loaded = world()
  restore(loaded, JSON.parse(JSON.stringify(persistent(w))))
  assert.equal(loaded.ranch, 3)
  assert.equal(loaded.rent, w.rent)
  const wages = Math.floor(w.rent)
  assert.ok(wages >= 2)
  act('rent')
  act('rent')
  assert.equal(p.cash, 115 + wages)
})

for (const end of ['public', 'private'])
  test('Boot Hill, saved showdown and permanent ' + end + ' ending', () => {
    const { w, p, advance, at, act } = ride()
    const q = addPlayer(w, 'q', 'Lucky')
    at(grave)
    act('grave')
    assert.equal(w.battle, 0)
    w.proof = ['Sheriff Bell', 'Juniper Ranch', 'South Station']
    assert.ok(ready(w))
    act('grave')
    assert.equal(w.battle, 1)
    const enemies = w.actors.filter((n) => n.type === 'raider')
    assert.equal(
      enemies.reduce((s, n) => s + n.hp, 0),
      12,
    )
    p.rifle = true
    for (const n of enemies) {
      n.x = p.x
      n.z = p.z + 5
      for (let i = 0; i < (n.boss ? 3 : 1); i++) {
        act('fire', w.actors.indexOf(n))
        advance(0.425)
      }
      assert.ok(n.down)
      const loaded = world()
      restore(loaded, JSON.parse(JSON.stringify(persistent(w))))
      assert.ok(loaded.actors[w.actors.indexOf(n)].down)
    }
    assert.equal(w.battle, 2)
    const key = end === 'public' ? 'file' : 'sellDeed'
    act(key)
    assert.equal(w.ending, '')
    at(end === 'public' ? town[2] : hide)
    act(key)
    act(key)
    assert.equal(w.ending, end)
    assert.equal(q.cash, end === 'public' ? 175 : 325)
    assert.equal(p.kills, 4)
    const loaded = world()
    restore(loaded, JSON.parse(JSON.stringify(persistent(w))))
    assert.equal(loaded.ending, end)
    assert.equal(loaded.battle, 3)
    assert.equal(loaded.news[0].title, w.news[0].title)
  })

test('A nearby teammate can rescue a downed rider before the timer runs out', () => {
  const { w, p, advance, act } = ride()
  const q = addPlayer(w, 'q', 'Lucky')
  q.hp = 0
  advance(0.25)
  assert.ok(q.down > 17)
  assert.equal(near(w, p).act, 'revive')
  act('use')
  assert.equal(q.hp, 62)
  assert.equal(q.down, 0)
  q.hp = 0
  advance(18.2)
  assert.equal(q.hp, 100)
  assert.equal(q.cash, 10)
})

test('Quickdraw requires acceptance, penalizes early shots and pays once', () => {
  const { w, p, advance, act, at } = ride()
  const q = addPlayer(w, 'q', 'Lucky')
  act('challenge', q.slot)
  act('accept')
  assert.equal(w.duel.status, 'offer')
  act('accept', -1, q)
  act('draw')
  act('draw')
  assert.equal(q.cash, 30)
  assert.equal(p.duels, 0)
  advance(3.1)
  assert.equal(w.duel, null)
  at(town[3])
  act('practice')
  advance(w.duel.draw - w.time + 0.1)
  assert.equal(w.duel.status, 'draw')
  act('draw')
  assert.equal(p.cash, 33)
  assert.equal(p.duels, 1)
})

test('Saloon blackjack handles aces and settles each hand at most once', () => {
  const { p, at, act } = ride()
  assert.equal(countHand([0, 13, 8]), 21)
  act('deal')
  assert.equal(p.hand, null)
  at(town[3])
  act('deal')
  assert.equal(
    new Set(p.hand.player.concat(p.hand.dealer)).size,
    p.hand.player.length + p.hand.dealer.length,
  )
  p.hand = { player: [0, 9], dealer: [7, 10], done: '' }
  const money = p.cash
  act('stand')
  act('stand')
  assert.equal(p.cash, money + 10)
})

test('A mounted jump clears a ranch rail that stops a walk', () => {
  const { p, at, act, advance } = ride()
  at({ x: ranch.x + 8, z: ranch.z + 16.8 })
  p.mounted = true
  const rideNorth = { a: 0, z: 1 }
  advance(0.6, rideNorth)
  assert.ok(p.z > ranch.z + 13.4)
  act('jump')
  advance(1.1, rideNorth)
  assert.ok(p.z < ranch.z + 13.4)
  assert.equal(p.air, 0)
  assert.ok(!blocked(p.x, p.z, 0.49))
})

test('Lawful coach run waits for riders, saves mid-ambush, and pays on arrival', () => {
  const { w, p, at, act, advance } = ride()
  at(depot)
  act('escort')
  assert.equal(destination(w, p), w.coach)
  p.rifle = true
  advance(10)
  assert.ok(w.coach.fight)
  assert.equal(w.coach.hp, 92)
  at(w.coach)
  act('repair')
  assert.equal(w.coach.hp, 100)
  const backup = world()
  restore(backup, JSON.parse(JSON.stringify(persistent(w))))
  assert.deepEqual(w.coach, backup.coach)
  const attackers = (s) => s.actors.filter((n) => n.type === 'robber' && !n.down)
  assert.equal(attackers(backup).length, 2)
  assert.equal(attackers(backup)[0].x, attackers(w)[0].x)
  function fight() {
    for (const n of attackers(w)) {
      act('fire', w.actors.indexOf(n))
      advance(0.45)
    }
    assert.equal(attackers(w).length, 0)
  }
  fight()
  advance(10)
  assert.ok(w.coach.waiting)
  for (let i = 0; i < 90 && w.coach; i++) {
    at(w.coach)
    advance(0.5)
    if (w.coach?.fight) fight()
  }
  assert.equal(w.coach, null)
  assert.equal(p.escorts, 1)
  assert.equal(p.cash, 110)
  assert.equal(p.kills, 5)
  assert.equal(p.heat, 0)
  assert.equal(w.proof[2], 'the mail coach')
  at(depot)
  act('escort')
  assert.equal(w.coach, null)
})

test('A failed escort resets its enemies and gives no evidence or payment', () => {
  const { w, p, at, act, advance } = ride()
  at(depot)
  act('escort')
  at(town[3])
  advance(55)
  assert.equal(w.coach.waiting, true)
  at(depot)
  advance(5)
  at(town[3])
  advance(60)
  assert.equal(w.coach, null)
  assert.equal(p.cash, 25)
  assert.equal(w.proof[2], '')
  assert.ok(w.actors.filter((n) => n.type === 'robber').every((n) => n.down))
  at(depot)
  act('escort')
  assert.ok(w.coach)
})

test('Old rider in the new barn resumes outside solid scenery with gear intact', () => {
  const p = addPlayer(world(), 'host', 'Rider', {
    x: ranch.x,
    z: ranch.z - 6,
    cash: 132,
    rifle: true,
    mounted: true,
  })
  assert.ok(!blocked(p.x, p.z, 0.49))
  assert.equal(dist(p, p.horse), 0)
  assert.equal(p.cash, 132)
  assert.equal(p.rifle, true)
})

test('The public and syndicate endings change future jobs', () => {
  const { w, p, at, act } = ride()
  w.ending = 'public'
  w.battle = 3
  w.bandits = true
  for (const n of w.actors) if (n.type === 'bandit') n.down = 1
  at(town[2])
  act('bounty')
  assert.equal(p.cash, 115)
  const run = ride()
  run.w.ending = 'private'
  run.w.battle = 3
  run.at(depot)
  run.p.z = trackZ - 3
  run.act('express')
  assert.equal(run.p.cash, 110)
})
