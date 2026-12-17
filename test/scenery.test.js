import test from 'node:test'
import assert from 'node:assert/strict'
import { world, addPlayer, action, near, destination } from '../src/sim.js'
import { skyState } from '../src/daylight.js'
import {
  springStop,
  springId,
  placeId,
  places,
  routes,
  inSpring,
  move,
  blocked,
  ground,
  town,
} from '../src/geo.js'

test('The sky follows county time across midnight and repeats after a day', () => {
  const sunset = skyState(45),
    midnight = skyState(225),
    morning = skyState(435),
    noon = skyState(585)
  assert.equal(midnight.night, 1)
  assert.equal(noon.night, 0)
  assert.equal(noon.noon, 1)
  assert.ok(sunset.night > 0 && sunset.night < 1)
  assert.ok(morning.sun[2] > 0 && sunset.sun[2] < 0)
  assert.deepEqual(skyState(765), sunset)
})

test('The spring and the automatic story route have distinct saved markers', () => {
  const w = world(),
    p = addPlayer(w, 'p', 'Ace', { trail: 15 })
  const ids = places.map((_, i) => placeId(i))
  assert.equal(ids.includes(15), false)
  assert.equal(new Set(ids).size, places.length)
  assert.equal(placeId(places.indexOf(springStop)), springId)
  assert.equal(destination(w, p), town[1])
  action(w, p, 'trail', springId, () => {})
  assert.equal(destination(w, p), springStop)
  action(w, p, 'trail', 15, () => {})
  assert.equal(destination(w, p), town[1])
})

test('Water honors the county deed and does not charge for a full refill twice', () => {
  for (const ending of ['', 'public', 'private']) {
    const w = world(),
      p = addPlayer(w, 'p', 'Ace', { x: springStop.x, z: springStop.z, hp: 40, cash: 17 })
    w.ending = ending
    p.energy = 33
    assert.equal(near(w, p).act, 'spring')
    const drink = () => action(w, p, 'drink', -1, () => {})
    p.heat = 1
    drink()
    assert.equal(p.hp, 40)
    p.heat = 0
    drink()
    drink()
    assert.equal(p.hp, 100)
    assert.equal(p.energy, 100)
    assert.equal(p.cash, ending === 'private' ? 12 : 17)
    p.hp = 11
    p.x = 0
    drink()
    assert.equal(p.hp, 11)
  }
})

test('A horse can cross the bridge without wading and the rail blocks a sideways fall', () => {
  const p = { x: -33, z: 0 }
  assert.ok(inSpring(-49, -6))
  assert.ok(inSpring(-29, -6))
  assert.ok(!inSpring(-33, -6))
  assert.ok(ground(-33, -6) > 0.3)
  move(p, 0, -12, 0.49)
  assert.ok(Math.abs(p.z + 12) < 0.01)
  p.z = -6
  move(p, 5, 0, 0.49)
  assert.ok(p.x > -33 && p.x < -31.5)
})

test('Wagon tracks pass through the gates with space for a mounted rider', () => {
  for (const path of routes)
    for (let j = 1; j < path.length; j++) {
      const [x, z] = path[j - 1],
        [tx, tz] = path[j]
      const n = Math.ceil(Math.hypot(tx - x, tz - z) * 5)
      for (let i = 0; i <= n; i++)
        assert.ok(!blocked(x + ((tx - x) * i) / n, z + ((tz - z) * i) / n, 0.49), path.join(' to '))
    }
})
