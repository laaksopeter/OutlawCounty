import { wagons } from '../src/geo.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  world,
  addPlayer,
  action,
  destination,
  near,
  tick,
  town,
  mine,
  foundry,
  farm,
  fields,
  pump,
  assay,
  hall,
  fort,
  relay,
  ridge,
  pine,
  hide,
  dock,
  camp,
  wash,
  limit,
  districts,
  blocked,
} from '../src/sim.js'
import { restore, persistent } from '../src/county.js'
import { owns, workMenu, target, titles, worksite } from '../src/living.js'
function game() {
  const w = world(),
    hero = addPlayer(w, 'host', 'Pete'),
    other = addPlayer(w, 'two', 'Sam')
  const events = []
  const emit = (e) => events.push(e)
  const act = (p, k, n = -1) => action(w, p, k, n, emit)
  const work = (p, id) => act(p, 'work', id)
  const pass = (sec) => {
    for (let i = 0; i < sec * 20; i++) tick(w, {}, 0.05, emit)
  }
  function defeat(type, p = hero) {
    for (const [i, a] of w.actors.entries()) {
      if (a.type !== type || a.down) continue
      const pos = { x: p.x, z: p.z }
      at(p, { x: a.x, z: a.z + 1 })
      for (let j = 0; j < 2 && !a.down; j++) {
        act(p, 'fire', i)
        pass(0.45)
      }
      assert.ok(a.down, type + ' survived')
      at(p, pos)
    }
  }
  return { w, hero, other, act, work, pass, defeat, events }
}
function at(p, o) {
  p.x = o.x
  p.z = o.z
}
test('Four players can plant four different plots and first delivery transfers the deed', () => {
  const { w, hero, other, pass, work, act } = game()
  const players = [hero, other, addPlayer(w, '3', 'Three'), addPlayer(w, '4', 'Four')]
  for (const [i, p] of players.entries()) {
    act(p, 'path', 0)
    assert.equal(destination(w, p).name, farm.name)
    at(p, farm)
    work(p, 10 + (i % 2))
    at(p, destination(w, p))
    assert.equal(worksite(w, p), fields[i])
    work(p, 14)
    at(p, pump)
    work(p, 13)
    at(p, fields[i])
    work(p, 15)
  }
  at(other, fields[0])
  work(other, 16)
  assert.equal(other.basket, 0)
  pass(29)
  work(other, 16)
  assert.equal(other.basket, 0)
  work(hero, 16)
  assert.equal(hero.basket, 4)
  assert.equal(destination(w, hero).name, town[0].name)
  at(hero, town[0])
  work(hero, 18)
  work(hero, 18)
  assert.equal(hero.cash, 73)
  assert.equal(w.life.grain, 4)
  assert.ok(owns(w, hero, 'farm'))
  at(hero, farm)
  work(hero, 12)
  assert.equal(w.life.mill, 1)
  pass(20)
  at(other, fields[1])
  work(other, 16)
  at(other, town[0])
  work(other, 18)
  assert.equal(other.cash, 97)
  assert.ok(owns(w, hero, 'farm'))
  work(hero, 19)
  assert.equal(hero.cash, 16)
})
test('Prospecting, mine registration, wages, smelting and royalties persist across guest reconnection', () => {
  const { w, hero, other, work, pass, act } = game()
  at(other, mine)
  act(other, 'strike', 2)
  assert.equal(destination(w, other).name, foundry.name)
  work(other, 20)
  assert.ok(!w.life.deeds.mine)
  at(other, foundry)
  work(other, 20)
  assert.ok(owns(w, other, 'mine'))
  assert.equal(other.ore, 0)
  at(other, assay)
  work(other, 22)
  assert.equal(w.life.crew, 1)
  pass(55)
  at(hero, assay)
  work(hero, 23)
  assert.equal(hero.ore, 2)
  at(hero, foundry)
  work(hero, 21)
  at(hero, town[1])
  work(hero, 25)
  assert.equal(hero.cash, 105)
  assert.equal(w.life.reserve, 12)
  const copy = world()
  restore(copy, JSON.parse(JSON.stringify(persistent(w))))
  const q = addPlayer(copy, 'newKey', 'New name', JSON.parse(JSON.stringify(other)))
  assert.ok(owns(copy, q, 'mine'))
  action(copy, q, 'work', 24, () => {})
  assert.equal(q.cash, 17)
  assert.equal(copy.life.reserve, 0)
})
test('A deputy earns the sheriff’s star through pursuit, capture, booking and loses it on crime', () => {
  const { w, hero: p, work, pass, act, defeat } = game()
  act(p, 'path', 2)
  at(p, town[2])
  work(p, 30)
  assert.equal(p.deputy, true)
  assert.equal(destination(w, p).name, camp.name)
  defeat('bandit')
  act(p, 'bounty')
  assert.equal(p.contracts, 1)
  work(p, 31)
  assert.equal(destination(w, p).name, wash.name)
  at(p, wash)
  work(p, 35)
  act(p, 'reload')
  pass(1.5)
  defeat('rustler')
  at(p, w.life.case.site)
  work(p, 36)
  assert.equal(destination(w, p).name, town[2].name)
  at(p, town[2])
  work(p, 32)
  assert.ok(owns(w, p, 'sheriff'))
  work(p, 33)
  assert.equal(p.tonic, 3)
  at(p, town[1])
  act(p, 'rob', 3)
  assert.equal(p.deputy, false)
  assert.ok(!w.life.deeds.sheriff)
})
test('The Copper Line saves an active rescue and the permanent outcome reaches both players', () => {
  for (const end of [74, 75]) {
    const { w, hero: p, other: q, work, act, defeat } = game()
    act(p, 'path', 7)
    at(p, relay)
    work(p, 70)
    at(p, ridge)
    work(p, 71)
    const save = world()
    restore(save, JSON.parse(JSON.stringify(persistent(w))))
    assert.equal(save.actors.filter((n) => n.type === 'gunman' && !n.down).length, 4)
    at(q, fort)
    work(q, 72)
    assert.equal(w.life.chapter, 2)
    p.rifle = true
    defeat('gunman')
    at(q, fort)
    work(q, 72)
    at(p, pine)
    work(p, 73)
    at(q, hall)
    work(q, end)
    work(q, 149 - end)
    assert.equal(w.life.solution, end === 74 ? 'union' : 'rail')
    assert.equal(q.cash, p.cash + 45)
    assert.equal(p.cash, end === 74 ? 115 : 205)
  }
})
test('Charters, savings, local supplies, a contested ballot and investment in the clinic', () => {
  const { w, hero: p, other: q, work, act, pass } = game()
  p.cash = 320
  at(p, town[1])
  work(p, 51)
  work(p, 52)
  work(p, 53)
  at(q, town[1])
  work(q, 54)
  work(q, 54)
  work(q, 55)
  assert.equal(q.cash, 15)
  work(p, 56)
  assert.equal(p.cash, 150)
  at(p, town[3])
  work(p, 50)
  work(p, 58)
  work(q, 60)
  assert.equal(w.life.pantry, 2)
  at(q, town[3])
  work(q, 60)
  work(q, 60)
  assert.equal(w.life.pantry, 1)
  work(p, 59)
  at(p, hall)
  work(p, 61)
  assert.equal(w.life.election, null)
  p.renown = 3
  q.renown = 4
  at(q, hall)
  work(p, 61)
  work(q, 61)
  act(p, 'ballot', p.cid)
  act(p, 'ballot', p.cid)
  act(q, 'ballot', p.cid)
  pass(51)
  assert.ok(owns(w, p, 'mayor'))
  work(p, 63)
  assert.equal(w.life.policy, 1)
  w.life.fund = 90
  work(p, 66)
  assert.equal(w.life.school, true)
  assert.deepEqual(titles(w, p), ['Saloon keeper', 'Banker', 'Mayor'])
})
test('Payroll can be fenced or intercepted only by a nearby officer', () => {
  for (const arrest of [true, false]) {
    const { w, hero: p, other: q, work, act, defeat } = game()
    at(q, town[2])
    work(q, 30)
    at(p, hide)
    work(p, 40)
    at(p, pine)
    defeat('guard')
    work(p, 41)
    act(q, 'arrest')
    assert.equal(w.life.robbery.carrier, p.cid)
    if (arrest) {
      at(q, pine)
      act(q, 'arrest')
      assert.equal(q.cash, 95)
      assert.ok(!w.life.deeds.gang)
    } else {
      at(p, dock)
      work(p, 42)
      assert.ok(owns(w, p, 'gang'))
      assert.equal(p.cash, 170)
    }
    assert.equal(w.life.robbery, null)
  }
})
test('All regional interactions are inside playable land and available on horseback', () => {
  const { w, hero: p } = game()
  p.mounted = true
  for (const o of [...districts, assay, pump, ...fields]) {
    assert.ok(Math.max(Math.abs(o.x), Math.abs(o.z)) < limit)
    assert.ok(!blocked(o.x, o.z, 0.49))
    at(p, o)
    assert.equal(near(w, p).spot, o)
    assert.ok(workMenu(w, p, o))
  }
  assert.equal(target(w, p, 0).name, farm.name)
})

test('Express freight splits pay only near the receiver and supplies the correct industry', () => {
  for (const [i, site] of wagons.entries()) {
    const { w, hero, other, work, pass, act } = game()
    const third = addPlayer(w, '3', 'Three')
    at(hero, site)
    assert.equal(near(w, hero).spot, site)
    assert.ok(!blocked(site.x, site.z, 0.6))
    work(hero, 80)
    act(other, 'path', 10)
    assert.equal(destination(w, hero).name, site.to.name)
    assert.equal(destination(w, other).name, site.to.name)
    at(other, site.to)
    at(hero, site.to)
    pass(0.2)
    assert.equal(hero.cash, 25 + site.pay)
    assert.equal(other.cash, 45)
    assert.equal(third.cash, 25)
    assert.deepEqual(
      [w.life.fund, w.life.grain, w.life.stock],
      [
        [55, 0, 0],
        [35, 3, 0],
        [35, 0, 3],
      ][i],
    )
    at(hero, site)
    work(hero, 80)
    assert.equal(w.life.freight, null)
  }
})
test('Missed and abandoned runs pay nothing, wagon theft costs the badge and cannot be repeated', () => {
  const { w, hero, other, work, pass } = game()
  at(other, wagons[1])
  work(other, 80)
  w.players.pop()
  pass(0.1)
  assert.equal(w.life.freight, null)
  at(hero, wagons[0])
  work(hero, 80)
  pass(49)
  assert.equal(w.life.freight, null)
  assert.equal(hero.cash, 25)
  at(hero, town[2])
  work(hero, 30)
  assert.ok(hero.deputy)
  at(hero, wagons[2])
  work(hero, 81)
  work(hero, 81)
  assert.ok(hero.heat)
  assert.equal(hero.cash, 55)
  assert.equal(hero.deputy, false)
})
test('Original public deed saves keep deputy status without overriding a later surrender', () => {
  const w = world()
  w.ending = 'public'
  const p = addPlayer(w, 'old', 'Old', { cash: 119 })
  assert.equal(p.deputy, true)
  const other = addPlayer(w, 'returning', 'Returning', { deputy: false })
  assert.equal(other.deputy, false)
})
