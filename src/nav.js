import { limit, blocked, clear, angle, dist, move } from './geo.js'
// Local detours are cached per actor and kept out of the room snapshots.
const routes = new WeakMap()
function detour(n, target) {
  const sx = Math.round(n.x),
    sz = Math.round(n.z)
  const todo = [{ x: sx, z: sz, g: 0, f: 0 }],
    score = new Map(),
    closed = new Set()
  let best = todo[0],
    gap = dist(best, target)
  for (let k = 0; k < 420 && todo.length; k++) {
    let low = 0
    for (let j = 1; j < todo.length; j++) if (todo[j].f < todo[low].f) low = j
    const node = todo[low]
    todo[low] = todo[todo.length - 1]
    todo.pop()
    const id = node.x * 1024 + node.z
    if (closed.has(id)) continue
    closed.add(id)
    const d = dist(node, target)
    if (d < gap) {
      best = node
      gap = d
    }
    if (d < 1.6) break
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        if (!i && !j) continue
        const x = node.x + i,
          z = node.z + j,
          key = x * 1024 + z,
          g = node.g + (i && j ? 1.42 : 1)
        if (
          closed.has(key) ||
          g >= (score.get(key) ?? Infinity) ||
          Math.abs(x) > limit ||
          Math.abs(z) > limit
        )
          continue
        if (blocked(x, z, 0.32) || blocked(node.x + i * 0.5, node.z + j * 0.5, 0.31)) continue
        score.set(key, g)
        todo.push({ x, z, g, f: g + Math.hypot(x - target.x, z - target.z) * 1.1, from: node })
      }
  }
  const path = []
  for (let p = best; p.from; p = p.from) path.push({ x: p.x, z: p.z })
  return path
}
export function walkTo(n, target, speed, dt, time) {
  let state = routes.get(n)
  if (!state || state.retry <= time) {
    state = {
      retry: time + 0.55 + (n.phase % 0.19),
      path: clear(n, target, 0.32) ? [] : detour(n, target),
    }
    routes.set(n, state)
  }
  const path = state.path
  while (path.length && dist(n, path.at(-1)) < 0.47) path.pop()
  const goal = path.at(-1) || target
  n.a = angle(n, goal)
  const step = Math.min(dist(n, goal), speed * dt)
  move(n, Math.sin(n.a) * step, -Math.cos(n.a) * step, 0.3)
}
