import { Peer } from 'peerjs'
import { addPlayer, action } from './sim.js'
const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => chars[n % chars.length]).join('')
const tag = 'outlawcounty-lands1-'
const send = (c, msg) => {
  if (c?.open && c.dataChannel.bufferedAmount < 128000) c.send(msg)
}
const safeName = (n) =>
  String(n || 'Rider')
    .replace(/[^A-Za-z0-9 _-]/g, '')
    .trim()
    .slice(0, 14) || 'Rider'
export function connect({
  host,
  code,
  name,
  w,
  inputs,
  emit,
  ready,
  receive,
  error,
  passport,
  guests,
}) {
  const peer = new Peer(
    host ? tag + code : undefined,
    location.hostname === 'localhost' && location.search === '?localtest'
      ? { host: 'localhost', port: 9131, path: '/peer', secure: false, config: { iceServers: [] } }
      : { secure: true },
  )
  const guestIds = new Map()
  function remember() {
    for (const [id, key] of guestIds) {
      const rider = w.players.find((q) => q.id === id)
      if (rider && key) guests[key] = { ...rider, updated: Date.now() }
    }
    for (const [key] of Object.entries(guests)
      .sort((a, b) => b[1].updated - a[1].updated)
      .slice(24))
      delete guests[key]
  }
  const clients = new Map(),
    alive = new Map()
  let lastWorld = performance.now()
  let channel,
    closing = false,
    active = false,
    last = 0
  const timeout = setTimeout(
    () => failed('No connection. Check the room code or try a different network.'),
    18000,
  )
  function failed(msg) {
    if (!closing) error(msg)
  }
  function started(id) {
    active = true
    clearTimeout(timeout)
    ready(id)
  }
  function drop(c) {
    const id = clients.get(c)
    if (!id) return
    const p = w.players.find((q) => q.id === id)
    remember()
    guestIds.delete(id)
    if (w.duel && [w.duel.a, w.duel.b].includes(id)) w.duel = null
    w.players = w.players.filter((q) => q.id !== id)
    delete inputs[id]
    clients.delete(c)
    alive.delete(c)
    if (p) emit({ msg: p.name + ' left the posse.', to: '*' })
  }
  peer.on('error', (err) => {
    if (host && active && err.type !== 'server-error') return
    failed(
      err.type === 'peer-unavailable'
        ? 'Room not found. Check the code and make sure the host is riding.'
        : 'Could not connect to the room service. Try again or ride solo.',
    )
  })
  peer.on('open', () => {
    if (closing) return
    if (host) {
      started('host')
      return
    }
    channel = peer.connect(tag + code, { reliable: true, serialization: 'json' })
    channel.on('open', () => send(channel, { join: name, passport }))
    channel.on('data', (m) => {
      if (m.error) return failed(m.error)
      if (m.id && !active) started(m.id)
      if (m.ev) emit(m.ev)
      if (m.w) {
        lastWorld = performance.now()
        if (m.w.compact)
          m.w.actors = m.w.actors.map(([type, x, z, a, hp, down, pace, shot, aim, boss, hit]) => ({
            type,
            x: x * 0.01,
            z: z * 0.01,
            a: a * 0.01,
            hp,
            down,
            pace: pace * 0.1,
            shot: shot * 0.01,
            aim,
            boss,
            hit,
          }))
        receive(m.w)
      }
    })
    channel.on('close', () => failed('The host has left the county.'))
    channel.on('error', () => failed('The connection to the host was lost.'))
  })
  peer.on('connection', (c) => {
    if (!host || closing) {
      c.close()
      return
    }
    if (clients.size >= 3) {
      c.on('open', () => {
        send(c, { error: 'This posse has four riders already.' })
        setTimeout(() => c.close(), 450)
      })
      return
    }
    let prior = 0
    const handshake = setTimeout(() => {
      if (!clients.has(c)) c.close()
    }, 10000)
    c.on('data', (m) => {
      if (!m || typeof m !== 'object') return
      let id = clients.get(c)
      if (id) alive.set(c, performance.now())
      if (!id && m.join) {
        id = 'r' + newCode()
        const key = /^[a-f0-9]{32}$/.test(m.passport) ? m.passport : ''
        if (key && [...guestIds.values()].includes(key)) {
          send(c, {
            error: 'This rider is already connected. Close the other tab and try again in 15 seconds.',
          })
          return
        }
        const p = addPlayer(w, id, safeName(m.join), key ? guests[key] : null)
        if (!p) {
          send(c, { error: 'This posse has four riders already.' })
          setTimeout(() => c.close(), 450)
          return
        }
        clearTimeout(handshake)
        guestIds.set(id, key)
        clients.set(c, id)
        alive.set(c, performance.now())
        send(c, { id, w })
        emit({ to: '*', msg: p.name + ' joined the posse.' })
        return
      }
      const p = w.players.find((q) => q.id === id)
      if (!p) return
      if (m.move) {
        const { a, x, z, sprint, aim } = m.move
        if (
          [a, x, z].every(Number.isFinite) &&
          Math.abs(x) <= 1 &&
          Math.abs(z) <= 1 &&
          Math.abs(a) < 1e6
        )
          inputs[id] = { a, x, z, sprint: !!sprint, aim: !!aim, stamp: performance.now() }
      }
      if (typeof m.act === 'string' && performance.now() - prior > 60) {
        prior = performance.now()
        action(w, p, m.act, Number.isInteger(m.target) ? m.target : -1, emit)
      }
    })
    c.on('close', () => drop(c))
    c.on('error', () => drop(c))
  })
  return {
    remember,
    sendEvent(ev) {
      if (host) for (const c of clients.keys()) send(c, { ev })
    },
    command(act, target) {
      send(channel, { act, target })
    },
    update(now, move) {
      if (!active || now - last < 48) return
      last = now
      if (host) {
        if (!clients.size) return
        const snap = {
          ...w,
          actors: w.actors.map((n) => [
            n.type,
            Math.round(n.x * 100),
            Math.round(n.z * 100),
            Math.round(n.a * 100),
            n.hp,
            n.down ? 1 : 0,
            Math.round(n.pace * 10),
            Math.round(n.shot * 100),
            n.aim ? 1 : 0,
            n.boss ? 1 : 0,
            n.hit ? 1 : 0,
          ]),
          compact: true,
        }
        for (const [c, id] of clients) {
          if (now - alive.get(c) > 12000) {
            drop(c)
            c.close()
            continue
          }
          if (inputs[id] && now - inputs[id].stamp > 600) {
            inputs[id].x = 0
            inputs[id].z = 0
          }
          send(c, { w: snap })
        }
      } else if (now - lastWorld > 15000) failed('Contact lost with the host. Try rejoining the room.')
      else send(channel, { move })
    },
    close() {
      if (host) {
        remember()
        for (const c of clients.keys())
          send(c, { error: 'The host closed this ride. Your progress stays with their county.' })
      }
      closing = true
      clearTimeout(timeout)
      peer.destroy()
    },
  }
}
