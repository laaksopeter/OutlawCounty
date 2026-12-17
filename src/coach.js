import { angle, dist, hunt, blocked } from './geo.js'

// Waypoints stay on the wide trails through town and out into the flats.
const road = [{ x: 0, z: 47 }, { x: 0, z: -29 }, { x: -20, z: -39 }, hunt]
export const stageName = 'Mail coach'
export function hireCoach(w, emit) {
  w.coach = {
    name: stageName,
    x: -2,
    z: 65,
    a: 0,
    pace: 0,
    leg: 0,
    hp: 100,
    fight: false,
    damage: 0,
    repair: 0,
    waiting: false,
  }
  for (const q of w.players) {
    q.trail = 13
    q.reserve = Math.max(q.reserve, 12)
  }
  emit({
    to: '*',
    msg: 'Guard the blue coach. Stay within 28 m and stop the highwaymen.',
    s: 'whistle',
  })
}
export function cancelCoach(w, emit) {
  for (const n of w.actors) if (n.type === 'robber') n.down = 1
  w.coach = null
  emit({ to: '*', msg: 'Coach lost. Return to South Station for another run.', s: 'fall' })
}
function ambush(w, c, emit) {
  c.fight = true
  c.damage = 5
  c.repair = 0
  const thugs = w.actors.filter((n) => n.type === 'robber')
  const amount = Math.min(thugs.length, 2 + (c.leg === 3 ? 1 : 0) + Math.floor(w.players.length / 2))
  for (let i = 0; i < amount; i++) {
    const n = thugs[i]
    let x, z
    for (let attempt = 0; attempt < 24; attempt++) {
      const a = i * 2.4 + attempt * 0.22 + 0.7
      x = c.x + Math.sin(a) * 15
      z = c.z - Math.cos(a) * 15
      if (!blocked(x, z, 0.75)) break
    }
    Object.assign(n, { x, z, x0: x, z0: z, cd: 3 + (i % 2), hp: 2, down: 0, shot: 0 })
  }
  emit({
    to: '*',
    s: 'alarm',
    msg: 'Ambush! Clear the red markers. Press E at the coach to repair it.',
  })
}
export function escort(w, dt, emit, arrive) {
  const c = w.coach
  if (!c) return
  c.repair = Math.max(0, c.repair - dt)
  c.pace = 0
  if (c.fight) {
    const left = w.actors.filter((n) => n.type === 'robber' && !n.down).length
    if (!left) {
      c.fight = false
      c.hp = Math.min(100, c.hp + 24)
      emit({ to: '*', s: 'buy', msg: 'Road clear. Stay close to the coach.' })
    } else if ((c.damage -= dt) <= 0) {
      c.damage = 3.6
      c.hp = Math.max(0, c.hp - 4 * left)
      if (!c.hp) return cancelCoach(w, emit)
      if (c.hp < 40) emit({ to: '*', msg: 'Coach damaged! Ride alongside and press E to repair.' })
    }
    return
  }
  c.waiting = !w.players.some((q) => !q.down && dist(c, q) < 28)
  if (c.waiting) return
  const target = road[c.leg]
  c.a = angle(c, target)
  c.pace = 4.5
  const step = Math.min(dist(c, target), dt * c.pace)
  c.x += Math.sin(c.a) * step
  c.z -= Math.cos(c.a) * step
  if (dist(c, target) > 0.08) return
  c.leg++
  c.pace = 0
  if (c.leg === 1 || c.leg === 3) ambush(w, c, emit)
  if (c.leg === road.length) {
    w.coach = null
    w.nextCoach = 45
    for (const q of w.players) {
      q.cash += 85
      q.escorts++
      q.renown += 2
      if (q.trail === 13) q.trail = 15
    }
    arrive()
  }
}
