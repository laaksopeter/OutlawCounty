import test from 'node:test'
import assert from 'node:assert/strict'
import {
  world,
  addPlayer,
  near,
  destination,
  action,
  tick,
  drive,
  town,
  hide,
  camp,
  move,
  clear,
  dist,
} from '../src/sim.js'
function make() {
  const w = world(),
    p = addPlayer(w, 'host', 'Rider', null),
    events = [],
    emit = (e) => events.push(e)
  const step = (n, inp = {}) => {
    for (let i = 0; i < Math.round(n * 60); i++) tick(w, { host: inp }, 1 / 60, emit)
  }
  return { w, p, events, step, act: (key, target) => action(w, p, key, target, emit) }
}
function at(p, place) {
  p.x = place.x
  p.z = place.z
}
test('Fresh browser, four riders, unique slots and reconnect', () => {
  const { w, p } = make()
  assert.equal(p.cash, 25)
  for (let i = 1; i < 4; i++) assert.equal(addPlayer(w, 'id' + i, 'Guest').slot, i)
  assert.equal(addPlayer(w, 'id4', 'Fifth'), undefined)
  w.players.splice(2, 1)
  assert.equal(addPlayer(w, 'new', 'Guest').slot, 2)
})
test('Bank robbery on foot through the front door, gallop out and stash', () => {
  const { w, p, step, act } = make()
  const mate = addPlayer(w, 'other', 'Rancher')
  step(4.25, { z: 1, a: 0 })
  step(2.5, { z: 1, a: Math.PI / 2 })
  assert.equal(near(w, p).shop, 1)
  act('rob')
  step(4.1)
  assert.equal(p.loot, 125)
  assert.equal(p.cash, 25)
  assert.equal(destination(w, mate), hide)
  step(2.38, { z: 1, a: -Math.PI / 2 })
  act('whistle')
  act('use')
  assert.ok(p.mounted)
  step(2.8, { z: 1, a: 0, sprint: true })
  assert.ok(p.z < -29)
  for (let i = 0; i < 620 && dist(p, hide) > 2; i++) {
    step(1 / 60, { z: 1, a: Math.atan2(hide.x - p.x, p.z - hide.z), sprint: true })
  }
  assert.equal(near(w, p).act, 'stash')
  act('use')
  assert.equal(p.cash, 150)
  assert.equal(mate.cash, 70)
  assert.equal(p.wins, 1)
  assert.equal(p.loot, 0)
  assert.equal(p.heat, 0)
  act('use')
  assert.equal(p.cash, 150)
})
test('Leaving early cancels the vault and no remote shop purchases', () => {
  const { w, p, act, step } = make()
  act('ammo')
  assert.equal(p.cash, 25)
  at(p, town[1])
  act('rob')
  step(0.5)
  p.x = 3
  step(0.2)
  assert.equal(w.heist, null)
  assert.equal(p.loot, 0)
})
test('Closed walls stop movement and fire, doorway stays open', () => {
  const p = { x: 3, z: 10 }
  move(p, 16, 0)
  assert.ok(p.x < 7)
  assert.equal(clear(p, { x: 9, z: 10 }), false)
  assert.equal(clear({ x: 0, z: 7 }, { x: 10, z: 7 }), true)
})
test('Reload, bandit contract, posse payout once, then reset', () => {
  const { w, p, act, step } = make()
  const mate = addPlayer(w, 'p2', 'Mate')
  at(p, town[2])
  act('bounty')
  assert.equal(destination(w, p), camp)
  at(p, camp)
  for (let i = 0; i < w.actors.length; i++)
    if (w.actors[i].type === 'bandit') {
      for (let j = 0; j < 2; j++) {
        act('fire', i)
        step(0.41)
      }
    }
  assert.equal(p.ammo, 0)
  act('reload')
  step(1.4)
  assert.equal(p.ammo, 6)
  assert.equal(p.reserve, 24)
  at(p, town[2])
  act('bounty')
  act('bounty')
  assert.equal(p.cash, 109)
  assert.equal(mate.cash, 85)
  assert.equal(mate.contracts, 1)
  step(46)
  assert.equal(w.actors.filter((n) => n.type === 'bandit' && !n.down).length, 3)
})
test('Hunting, general store, healing, parcel, and save round trip', () => {
  const { w, p, act, step } = make()
  const i = w.actors.findIndex((n) => n.type === 'deer')
  at(p, w.actors[i])
  act('fire', i)
  assert.equal(p.pelts, 1)
  at(p, town[0])
  act('sell')
  assert.equal(p.cash, 37)
  p.hp = 25
  act('heal')
  assert.equal(p.hp, 80)
  assert.equal(p.tonic, 1)
  at(p, town[7])
  act('parcel')
  at(p, hide)
  step(0.1)
  assert.equal(p.cash, 57)
  const saved = JSON.parse(JSON.stringify(p)),
    q = addPlayer(world(), 'host', 'Rider', saved)
  assert.equal(q.cash, 57)
  assert.equal(q.z, p.z)
  assert.equal(q.ammo, 5)
})
test('Resuming a wanted save or falling forfeits loot and up to $15', () => {
  const { w, p, step } = make()
  p.loot = 125
  p.heat = 60
  p.cash = 7
  const q = addPlayer(world(), 'h', 'Rider', p)
  assert.equal(q.cash, 0)
  assert.equal(q.loot, 0)
  p.hp = 0
  step(0.1)
  assert.equal(p.loot, 0)
  assert.equal(p.cash, 0)
  assert.equal(p.hp, 100)
})
test('Host ignores invalid movement and walls cannot be tunneled at high speed', () => {
  const { w, p } = make()
  drive(w, p, { a: 0, x: NaN, z: 1 }, 0.1)
  assert.equal(p.z, 24)
  move(p, 50, 0)
  assert.ok(p.x < 7.5)
})
