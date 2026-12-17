import { titles, isLaw, occupations, license, owns } from './living.js'
import { menus } from './menus.js'
import { persistent, restore, objective, clock, ready } from './county.js'
import { dateNum, places, inSpring, spring } from './geo.js'
import {
  world,
  addPlayer,
  action,
  tick,
  drive,
  near,
  destination,
  dist,
  angle,
  delta,
  clamp,
} from './sim.js'
import { createView, map } from './view.js'
import { newCode, connect } from './posse.js'
const $ = (id) => document.getElementById(id)
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem('oc01-' + key))
  } catch {
    return null
  }
}
const write = (key, v) => {
  try {
    localStorage.setItem('oc01-' + key, JSON.stringify(v))
    return true
  } catch {
    return false
  }
}
const escapeHud = (text) => String(text).replace(/[&<>]/g, (c) => '&#' + c.charCodeAt(0) + ';')
const clean = (s) =>
  String(s || '')
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .trim()
    .slice(0, 14) || 'Rider'
let slot = clamp(Number(read('active')) || 1, 1, 3),
  guests = {},
  saveId = () => 'county' + slot
const legacy = () => (slot === 1 ? read('save') : null)
const snapshot = () => read(saveId()) || (legacy() ? { rider: legacy() } : null)
let visitor = read('visitor')
if (typeof visitor !== 'string' || visitor.length !== 32) {
  visitor = Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0'),
  ).join('')
  write('visitor', visitor)
}
const prefs = {
  assist: 1,
  music: 0.38,
  name: 'Rider',
  color: 0,
  volume: 0.45,
  sens: 1,
  quality: 1,
  ...read('prefs'),
}
let mode = 'solo',
  code = '',
  running = false,
  modal = '',
  w,
  me,
  view,
  net,
  id = 'host',
  latest,
  wait = false,
  hasSave = snapshot()
let inputs = {},
  keys = new Set(),
  lastSave = 0,
  prev = 0,
  refresh = 0,
  nextStep = 0,
  startup = 0,
  noticeTimer,
  hurtTimer
const look = { a: 0, pitch: 0.195, zoom: 4.68, aim: false }
let audio,
  done = false,
  hitTime = 0
const book = menus({
  state: () => ({ w, p: me, mode, code, modal }),
  act: doAction,
  dialog,
  close,
  sound,
  toast,
  save,
})
let barTime = 0,
  barIndex = 0
function score(now) {
  if (!prefs.music || !audio || now < barTime) return
  const hot = me.heat || w.battle === 1 || w.coach?.fight
  const tune = hot
    ? [110, 164.81, 110, 146.83, 98, 146.83, 98, 130.81]
    : [
        146.83, 220, 293.66, 349.23, 164.81, 220, 261.63, 329.63, 130.81, 196, 261.63, 293.66, 110,
        164.81, 220, 196,
      ]
  const note = tune[barIndex % tune.length],
    volume = prefs.music * (hot ? 0.26 : 0.18)
  tone(note, note * 0.998, 1.62, volume, 'triangle')
  tone(note * 2, note * 1.99, 0.55, volume * 0.43, 'sine', 0.03)
  if (barIndex % 4 === 0) tone(note * 0.5, note * 0.499, 2.5, volume, 'sine')
  if (!hot && barIndex % 8 === 3) tone(note * 1.48, note * 1.5, 1.36, volume * 0.42, 'sine', 0.16)
  barTime = now + (hot ? 248 : 486) + (!hot && barIndex % 16 === 15 ? 3500 : 0)
  barIndex++
}
function tone(start, end, len, vol = 0.15, kind = 'sine', offset = 0) {
  if (!audio || !prefs.volume) return
  const osc = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime + offset
  osc.type = kind
  osc.frequency.setValueAtTime(start, now)
  osc.frequency.exponentialRampToValueAtTime(end, now + len)
  g.gain.setValueAtTime(vol * prefs.volume, now)
  g.gain.exponentialRampToValueAtTime(0.0001, now + len)
  osc.connect(g)
  g.connect(audio.destination)
  osc.start(now)
  osc.stop(now + len + 0.01)
}
// Overlap short filtered washes so pausing or leaving naturally fades the falls.
let washTime = 0,
  waterNoise
function waterSound(length, level, cutoff) {
  if (!audio || !prefs.volume) return
  if (!waterNoise) {
    waterNoise = audio.createBuffer(1, audio.sampleRate * 3, audio.sampleRate)
    const a = waterNoise.getChannelData(0)
    for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1
  }
  const now = audio.currentTime,
    src = audio.createBufferSource(),
    filter = audio.createBiquadFilter(),
    g = audio.createGain()
  src.buffer = waterNoise
  filter.type = 'lowpass'
  filter.frequency.value = cutoff
  const gain = level * prefs.volume
  g.gain.setValueAtTime(0, now)
  g.gain.linearRampToValueAtTime(gain, now + (length < 1 ? 0.022 : length / 2))
  g.gain.linearRampToValueAtTime(0, now + length)
  src.connect(filter).connect(g).connect(audio.destination)
  src.start(now, Math.random() * (3 - length), length)
}
function sound(s, vol = 1) {
  if (s === 'dot' || s === 'dash') return tone(726, 726, s === 'dot' ? 0.075 : 0.23, 0.14, 'sine')
  if (s === 'step') {
    tone(123, 42, 0.105, 0.15 * vol, 'triangle')
    tone(187, 50, 0.068, 0.1 * vol, 'triangle', 0.09)
  }
  if (s === 'whistle') {
    tone(828, 1568, 0.22, 0.3)
    tone(1280, 1012, 0.28, 0.19, 'sine', 0.16)
  }
  if (s === 'reload') {
    tone(420, 196, 0.08, 0.12, 'square')
    tone(232, 97, 0.11, 0.16, 'square', 0.87)
  }
  if (s === 'gun') {
    tone(206, 31, 0.55, 0.65 * vol, 'triangle')
    tone(137, 48, 0.22, 0.3 * vol, 'sawtooth')
    if (audio) {
      const src = audio.createBufferSource(),
        b = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.32), audio.sampleRate)
      const a = b.getChannelData(0)
      for (let i = 0; i < a.length; i++)
        a[i] = (Math.random() - 0.5) * Math.exp((-i / a.length) * 8) * vol * prefs.volume
      src.buffer = b
      src.connect(audio.destination)
      src.start()
    }
  }
  if (s === 'alarm') for (let i = 0; i < 4; i++) tone(644, 641, 0.59, 0.23, 'triangle', i * 0.39)
  if (s === 'fall') tone(271, 49, 0.82, 0.29, 'triangle')
  if (s === 'buy' || s === 'win' || s === 'start') {
    const notes =
      s === 'start'
        ? [147, 220, 294, 349, 330, 294, 220, 196, 147]
        : s === 'win'
          ? [330, 440, 556, 660]
          : [660, 880]
    notes.forEach((n, i) =>
      tone(
        n,
        n * 0.992,
        s === 'start' ? 1.55 : 0.58,
        0.27,
        'triangle',
        i * (s === 'start' ? 0.205 : 0.124),
      ),
    )
  }
}
function toast(text, ms = 3500) {
  $('notice').textContent = text
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => ($('notice').textContent = ''), ms)
}
function emit(ev) {
  if (mode === 'host') net?.sendEvent(ev)
  if (ev.to && ev.to !== '*' && ev.to !== id) return
  if (ev.s === 'gun' && me) view?.trace(ev, w)
  if (ev.gun === id && ev.actor >= 0) hitTime = performance.now() + 180
  if (ev.msg) toast(ev.msg)
  if (ev.s) sound(ev.s, ev.x != null && me ? 1 / (1 + dist(me, ev) * 0.08) : 1)
  if (ev.hit === id) {
    $('hud').classList.remove('scenic')
    $('hurt').style.opacity = 1
    clearTimeout(hurtTimer)
    hurtTimer = setTimeout(() => ($('hurt').style.opacity = 0), 310)
  }
}
function doAction(act, target = -1) {
  if (!me) return
  if (mode === 'join') net?.command(act, target)
  else action(w, me, act, target, emit)
}
function save() {
  if (!running || mode === 'join' || !me) return
  net?.remember()
  if (
    !write(saveId(), {
      rider: me,
      camera: { a: look.a, pitch: look.pitch, zoom: look.zoom },
      county: persistent(w),
      guests,
      stamp: Date.now(),
    })
  )
    toast('Storage unavailable. This ride will not be saved.')
  else hasSave = snapshot()
}
function resetInput() {
  keys.clear()
  look.aim = false
  drag = false
}
function lock() {
  if (!running || modal) return
  lockStarted = performance.now()
  try {
    $('view')
      .requestPointerLock?.()
      ?.catch(() => {})
  } catch {}
}
function dialog(kind, title, html, wide = false) {
  modal = kind
  resetInput()
  document.exitPointerLock?.()
  $('shade').hidden = false
  $('panel').className = wide ? 'wide' : ''
  $('panel').scrollTop = 0
  $('panel').innerHTML =
    '<button class="close" aria-label="Close" id="back">×</button><h2>' + title + '</h2>' + html
  $('back').onclick = back
}
function close(pointer = true) {
  modal = ''
  $('shade').hidden = true
  if (running && pointer && mouseLook) lock()
}
function back() {
  if (modal === 'waiting') {
    leave()
    return
  }
  if (running && ['guide', 'settings'].includes(modal)) return pause()
  close()
}
function home() {
  $('splash').hidden = false
  $('hud').hidden = true
  $('loading').hidden = true
  $('solo').textContent = hasSave ? 'Continue ride' : 'Ride solo'
  $('chapter').textContent = hasSave
    ? 'County ' + slot + '   ·   ' + clean(hasSave.rider.name) + '   ·   $' + (hasSave.rider.cash ?? 25)
    : 'Make your name in Dustwater'
  $('posse').textContent = 'Play with friends'
}
function saves() {
  const listing = [1, 2, 3]
    .map((i) => {
      const data = read('county' + i) || (i === 1 && read('save') ? { rider: read('save') } : null)
      return (
        '<button data-slot="' +
        i +
        '" class="' +
        (slot === i ? 'primary' : '') +
        '">County ' +
        i +
        ' · ' +
        (data
          ? clean(data.rider.name) +
            ' · $' +
            data.rider.cash +
            ' · ' +
            (data.county?.ending
              ? 'Complete'
              : (data.county?.proof?.filter(Boolean).length || 0) + '/3 leads')
          : 'New game') +
        '</button>'
      )
    })
    .join('')
  dialog(
    'saves',
    'Choose a county',
    '<p>Each county keeps its own land, riders and story. Pick a new slot to start fresh. Your current progress stays in its slot.</p><div class="stack">' +
      listing +
      (hasSave ? '<button id="fresh">Restart county ' + slot + '</button>' : '') +
      '</div>',
  )
  if ($('fresh'))
    $('fresh').onclick = () => {
      dialog(
        'restart',
        'Restart county ' + slot + '?',
        '<p>This replaces this county’s story, land, cash and guest records. The other counties are untouched.</p><div class="row"><button id="no">Cancel</button><button id="yes">Start over</button></div>',
      )
      $('no').onclick = saves
      $('yes').onclick = () => {
        const original = snapshot()
        const rider = addPlayer(world(), 'host', prefs.name)
        if (
          !write('previous' + slot, original) ||
          !write(saveId(), { rider, guests: {}, county: persistent(world()), stamp: Date.now() })
        ) {
          dialog(
            'saves',
            'Storage full',
            '<p>Could not make a backup. Your original county is still here.</p>',
          )
          return
        }
        hasSave = snapshot()
        close(false)
        home()
      }
    }
  for (const b of document.querySelectorAll('[data-slot]'))
    b.onclick = () => {
      slot = Number(b.dataset.slot)
      write('active', slot)
      hasSave = snapshot()
      close(false)
      home()
    }
}
function leave() {
  startup++
  wait = false
  save()
  running = false
  net?.close()
  net = null
  latest = null
  me = null
  document.exitPointerLock?.()
  close(false)
  resetInput()
  home()
}
function pause() {
  if (mode !== 'join') save()
  dialog(
    'pause',
    mode === 'solo' ? 'Ride paused' : 'Posse menu',
    '<div class="stack">' +
      (mode === 'solo'
        ? ''
        : '<p>Room <strong>' +
          code +
          '</strong> &nbsp; ' +
          w.players.length +
          '/4 riders<br><small>The county stays live while this menu is open.</small></p>') +
      '<button class="primary" id="resume">Back to the trail</button><div class="row"><button id="openMap">County map</button><button id="how">Field guide</button></div><button id="options">Settings</button><button id="quit">' +
      (mode === 'host'
        ? 'Save & close room'
        : mode === 'solo'
          ? 'Save & return to title'
          : 'Leave room') +
      '</button></div>',
  )
  $('resume').insertAdjacentHTML('afterend', '<button id="journal">Journal & posse</button>')
  $('journal').insertAdjacentHTML('beforebegin', '<button id="jobs">Careers & property · C</button>')
  $('jobs').onclick = () => book.journal('jobs')
  $('journal').onclick = () => book.journal()
  $('resume').onclick = () => close()
  $('quit').onclick = leave
  $('options').onclick = settings
  $('how').onclick = guide
  $('openMap').onclick = atlas
}
function guide() {
  dialog(
    'guide',
    'Field guide',
    `
 <p><strong>Build a life</strong> &nbsp; C opens careers. Choose a trail and press E at each gold marker. At a town shop use H to dismount and walk to the counter. Careers are optional. Keep your deeds while switching jobs. Watch the Gazette for elections and new owners.</p>
 <p><strong>The Copper Line</strong> &nbsp; Track it from C. Find the operator and decide who gets the telegraph. The outcome affects every farm delivery or every hired miner in the county.</p>
 <p><strong>On opposite sides</strong> &nbsp; Deputies can use L within five metres and clear sight of a player carrying stolen payroll. Only a rider who takes the payroll can be arrested by a player.</p>
 <p><strong>The Last Deed</strong> &nbsp; Rook is stealing the town’s spring. Open J to follow three leads, then take the fight to Boot Hill. The posse decides the fate of the town together. Keep riding after the ending.</p>
 <p><strong>On the trail</strong> &nbsp; WASD moves. Hold Shift to sprint. Space jumps. Click to capture your mouse, or drag to turn. Scroll to zoom. E interacts or mounts. H calls, mounts or dismounts your horse.</p>
 <p><strong>In a fight</strong> &nbsp; Hold right click or press F to aim. Aim assist centers a nearby target when you raise the gun. Fire with left click or 1. R reloads. Q uses a tonic. Get close to a fallen friend and press E to revive them. Friendly fire is off.</p>
 <p><strong>Finding your way</strong> &nbsp; J opens the journal, N reads the Gazette and M sets a route. P opens the menu. Press V to hide or restore the HUD for a clear view. Red marks danger, white marks your horse, and gold shows the trail.</p>
 <small>Solo pauses in menus. In a posse time keeps moving. If you fall or quit while wanted, you lose up to $15 and unstashed cash. Save slots live in the host’s browser. Returning guests need the same browser and the same host county.</small>`,
    true,
  )
}
function settings() {
  dialog(
    'settings',
    'Settings',
    `
 <label>Rider name <input id="rider" maxlength="14" autocomplete="off"></label>
 <label>Shirt <select id="color"><option>Turquoise</option><option>Vermilion</option><option>Blue</option><option>Ochre</option></select></label>
 <label>Graphics <select id="quality"><option>Low</option><option>Balanced</option><option>High</option></select></label>
 <label>Aim assist <select id="assist"><option>Off</option><option>On first aim</option></select></label>
 <label>Mouse speed <input id="sens" type="range" min="0.3" max="2" step=".05"></label>
 <label>Music <input id="music" type="range" min="0" max="1" step=".05"></label>
 <label>Volume <input id="volume" type="range" min="0" max="1" step=".05"></label>
 <div class="stack"><small>Rider name and shirt apply on the next ride. Posse colors follow join order.</small>
 <button id="apply" class="primary">Save settings</button></div>`,
  )
  $('rider').value = prefs.name
  for (const k of ['quality', 'color', 'assist']) $(k).selectedIndex = prefs[k]
  for (const k of ['volume', 'music', 'sens']) $(k).value = prefs[k]
  $('apply').onclick = () => {
    prefs.name = clean($('rider').value)
    for (const k of ['quality', 'color', 'assist']) prefs[k] = $(k).selectedIndex
    for (const k of ['volume', 'music', 'sens']) prefs[k] = Number($(k).value)
    write('prefs', prefs)
    back()
  }
}
function posse() {
  dialog(
    'posse',
    'Gather your posse',
    `
 <label>Rider name <input id="rider" maxlength="14" autocomplete="off"></label>
 <div class="stack"><button class="primary" id="host">Host a ride</button>
 <div class="row"><input id="code" placeholder="Room code" maxlength="6" aria-label="Room code" style="width:55%;text-transform:uppercase"><button id="join">Join ride</button></div>
 <small id="warn">Share the six-character code privately. Keep the host tab open and active. Rejoin the same host’s county from this browser to recover your gear. Online rooms use PeerJS signaling and a direct connection between browsers.</small></div>`,
  )
  $('rider').value = prefs.name
  if (/^#posse=[A-Z0-9]{6}$/.test(location.hash)) $('code').value = location.hash.slice(7)
  function begin(kind) {
    const key = $('code').value.toUpperCase().trim()
    if (kind === 'join' && !/^[A-Z0-9]{6}$/.test(key)) {
      $('warn').textContent = 'Enter the six-character room code.'
      return
    }
    prefs.name = clean($('rider').value)
    write('prefs', prefs)
    start(kind, key)
  }
  $('host').onclick = () => begin('host')
  $('join').onclick = () => begin('join')
  $('code').onkeydown = (e) => {
    if (e.key === 'Enter') begin('join')
  }
}
function atlas() {
  book.atlas()
}
function error(msg) {
  leave()
  dialog('error', 'Trail closed', '<p id="why"></p><button id="return">Return to title</button>')
  $('why').textContent = msg
  $('return').onclick = () => close(false)
}
async function start(kind, key) {
  if (wait || running) return
  wait = true
  const ticket = ++startup
  mode = kind
  id = 'host'
  code = kind === 'host' ? newCode() : key
  close(false)
  $('loading').hidden = false
  try {
    if (window.AudioContext) {
      audio ??= new AudioContext()
      audio.resume().catch(() => {})
    }
    await Promise.all([document.fonts.load('22px Rye'), document.fonts.load('700 18px Trail')])
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
    if (ticket !== startup) return
    view ??= createView(prefs)
    inputs = {}
    w = world()
    const stored = snapshot()
    guests = stored?.guests || {}
    if (kind !== 'join') {
      restore(w, stored?.county)
      me = addPlayer(w, id, prefs.name, stored?.rider)
      if (kind === 'solo') me.slot = prefs.color
    }
    function enter() {
      if (ticket !== startup || running) return
      wait = false
      running = true
      mouseLook = false
      done = !!w.ending
      barTime = performance.now() + 2100
      barIndex = 0
      look.zoom = 4.68
      const camera = kind !== 'join' && !stored?.rider?.heat && stored?.camera
      look.a = camera ? camera.a : me.a
      look.pitch = camera ? camera.pitch : 0.195
      if (camera) look.zoom = camera.zoom
      look.aim = false
      $('loading').hidden = true
      $('splash').hidden = true
      $('hud').hidden = false
      $('hud').classList.remove('scenic')
      region = regionOf(me)
      $('region').textContent = ''
      $('nickname').textContent = me.name
      $('notice').textContent = ''
      $('duel').textContent = ''
      $('track').classList.remove('found')
      close(false)
      sound('start')
      toast(
        mode === 'host'
          ? 'Room ' + code + '  ·  Share this code with your posse.'
          : w.ending
            ? 'C · Careers, property and The Copper Line'
            : w.proof.some(Boolean)
              ? 'C · Careers and property   /   J · The Last Deed'
              : 'C · Choose a career    /    J · Investigate the deed    /    E · Interact',
        5100,
      )
      prev = performance.now()
      lastSave = prev
      refresh = 0
      requestAnimationFrame(loop)
      if (kind === 'solo' && key === 'careers')
        requestAnimationFrame(() => {
          if (running && !modal) book.journal('jobs')
        })
    }
    if (kind === 'solo') enter()
    else {
      $('loading').hidden = true
      dialog('waiting', kind === 'host' ? 'Opening room' : 'Joining posse', '<p>Connecting riders…</p>')
      net = connect({
        host: kind === 'host',
        passport: visitor,
        guests,
        code,
        name: prefs.name,
        w,
        inputs,
        emit,
        ready: (newId) => {
          id = newId
          if (kind === 'host') enter()
        },
        receive: (snap) => {
          if (ticket !== startup) return
          if (!running) {
            w = snap
            me = w.players.find((q) => q.id === id)
            if (me) enter()
          } else latest = snap
        },
        error: (msg) => {
          if (ticket === startup) error(msg)
        },
      })
    }
  } catch (e) {
    console.error(e)
    error(
      'The game could not start. Enable WebGL 2 and hardware acceleration, then reload. ' + e.message,
    )
  }
}
function syncGuest(dt, input) {
  if (latest) {
    const old = me
    w = latest
    latest = null
    me = w.players.find((q) => q.id === id)
    if (!me) return error('You are no longer in the room.')
    if (dist(old, me) < 2.75 && old.mounted === me.mounted) {
      me.x += (old.x - me.x) * 0.68
      me.z += (old.z - me.z) * 0.68
    }
  }
  drive(w, me, input, dt)
}
let region = ''
function regionOf(p) {
  if (Math.abs(p.x) < 16 && Math.abs(p.z) < 30) return 'Dustwater'
  return places.slice(8).find((o) => dist(o, p) < (o.name === 'Willow Springs' ? 19 : 16))?.name || ''
}
function hud() {
  const here = regionOf(me)
  if (here !== region && here && !me.heat && !w.heist && !me.down && !w.duel && w.battle !== 1) {
    const label = $('region')
    label.textContent = here
    label.getAnimations().forEach((a) => a.cancel())
    label.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.16 }, { opacity: 1, offset: 0.71 }, { opacity: 0 }],
      { duration: 2350 },
    )
  }
  region = here
  const item = near(w, me),
    b = destination(w, me),
    range = Math.round(dist(me, b))
  $('hp').style.width = Math.max(0, me.hp) + '%'
  $('energy').style.width = me.energy + '%'
  $('money').textContent = '$' + me.cash
  $('heat').textContent =
    w.life.robbery?.carrier === me.cid
      ? 'PAYROLL · WANTED'
      : me.heat
        ? 'WANTED  ★★' + (me.loot ? '' : '  ' + Math.ceil(me.heat) + 's')
        : ''
  $('ammo').textContent = me.reload ? 'Reload' : me.ammo + ' / ' + me.reserve
  $('horse').textContent = me.mounted ? 'Get off' : dist(me, me.horse) < 2.65 ? 'Mount' : 'Whistle'
  $('tonic').textContent = me.tonic + ' tonic'
  $('prompt').innerHTML = item
    ? '<kbd>E</kbd> &nbsp;' + escapeHud(item.label)
    : !me.ammo
      ? '<kbd>R</kbd> Reload'
      : ''
  $('room').textContent = mode === 'solo' ? '' : code + '  ·  ' + w.players.length + '/4'
  if (w.life.robbery?.carrier && isLaw(w, me)) {
    const thief = w.players.find((q) => q.cid === w.life.robbery.carrier)
    if (thief && dist(thief, me) < 5) $('prompt').innerHTML = '<kbd>L</kbd> Arrest payroll thief'
  } else if (range < 8 && range > 2.8 && Math.abs(b.x) === 10.6) {
    $('prompt').innerHTML = me.mounted
      ? '<kbd>H</kbd> Dismount and walk inside'
      : 'Walk through the center of the porch'
  }
  const a = delta(look.a, angle(me, b))
  const tip = objective(w, me, b)
  $('time').textContent = 'Day ' + dateNum(w.time) + '  ·  ' + clock(w)
  $('track').textContent = w.ending
    ? w.ending === 'public'
      ? 'Public spring'
      : 'Syndicate'
    : w.battle === 2
      ? 'Choose an ending  ·  J'
      : ready(w)
        ? 'Boot Hill  ·  J'
        : 'The Last Deed  ·  ' + w.proof.filter(Boolean).length + '/3  ·  J'
  const jobs = titles(w, me)
  $('nickname').textContent =
    me.name +
    (jobs.length ? ' · ' + (owns(w, me, license[me.path]) ? occupations[me.path][0] : jobs[0]) : '')
  $('track').textContent =
    me.trail === 40 ? 'C · Careers  /  J · Stories' : 'C · Careers    /    ' + $('track').textContent
  $('track').classList.toggle('found', !!w.proof.find(Boolean))
  $('sight').classList.toggle('impact', performance.now() < hitTime)
  $('trail').innerHTML =
    '<small>' +
    escapeHud(tip) +
    '</small><br>' +
    (range > 3 && a < -0.56 ? '◀ ' : '') +
    escapeHud(b.name) +
    '  ·  ' +
    range +
    ' m' +
    (range > 3 && a > 0.56 ? ' ▶' : '')
  map($('mini'), w, me)
}
function loop(now) {
  if (!running) return
  const dt = Math.min(0.09, Math.max(0, (now - prev) * 0.001))
  prev = now
  if (!modal || mode !== 'solo') {
    look.a += (keys.has('ArrowRight') - keys.has('ArrowLeft')) * dt * 2.28
    look.pitch = clamp(
      look.pitch + (keys.has('ArrowDown') - keys.has('ArrowUp')) * dt * 1.2,
      -0.67,
      0.97,
    )
    const input = {
      a: look.a,
      x: keys.has('KeyD') - keys.has('KeyA'),
      z: keys.has('KeyW') - keys.has('KeyS'),
      sprint: keys.has('ShiftLeft') || keys.has('ShiftRight'),
      aim: look.aim,
    }
    if (mode === 'join') syncGuest(dt, input)
    else {
      inputs[id] = input
      tick(w, inputs, dt, emit)
    }
    if (!running) return
    net?.update(now, input)
    if (!running) return
    if (now > washTime) {
      washTime = now + 700
      const proximity = 1 - Math.hypot(me.x - spring.x, me.z - spring.z + 6.9) / 30
      if (proximity > 0) waterSound(1.4, 0.25 * proximity * proximity, 740 + proximity * 1600)
    }
    if (me.pace && !me.air && now > nextStep) {
      nextStep = now + (me.mounted ? 260 : me.pace > 5 ? 280 : 421)
      if (inSpring(me.x, me.z)) {
        waterSound(0.22, me.mounted ? 0.24 : 0.13, 2150 + Math.random() * 1000)
        tone(322, 81, 0.14, 0.083, 'sine')
      } else {
        sound('step', me.mounted ? 1.2 : 0.49)
        if (Math.abs(me.x + 33) < 1.9 && Math.abs(me.z + 6) < 4.3)
          tone(367, 168, 0.11, 0.09, 'triangle')
      }
    }
    score(now)
    view.frame(w, me, look, dt)
    if (me.down || w.duel) $('hud').classList.remove('scenic')
    if (me.down && modal) close(false)
    if (w.ending && !done) {
      done = true
      book.finish()
    }
    book.update()
    if (now > refresh) {
      hud()
      refresh = now + 70
    }
    if (now - lastSave > 4500) {
      save()
      lastSave = now
    }
  }
  requestAnimationFrame(loop)
}
let lockStarted = 0,
  mouseLook = false
let drag = false,
  dragX = 0,
  dragY = 0
const viewCanvas = $('view')
viewCanvas.oncontextmenu = (e) => e.preventDefault()
viewCanvas.onmousedown = (e) => {
  if (!running || modal) return
  if (e.button === 2) {
    look.aim = true
    return
  }
  if (e.button !== 0) return
  if (document.pointerLockElement || inDuel()) fire()
  else {
    mouseLook = true
    drag = true
    dragX = e.clientX
    dragY = e.clientY
    lock()
  }
}
window.addEventListener('mouseup', (e) => {
  if (e.button === 2) look.aim = false
  drag = false
})
window.addEventListener('mousemove', (e) => {
  if (!running || modal || (!document.pointerLockElement && !drag)) return
  // A browser can send a synthetic move to the canvas center when it captures the cursor.
  if (document.pointerLockElement && performance.now() - lockStarted < 80) return
  const k = prefs.sens * (look.aim ? 0.00155 : 0.003)
  const x = document.pointerLockElement ? e.movementX : e.clientX - dragX,
    y = document.pointerLockElement ? e.movementY : e.clientY - dragY
  dragX = e.clientX
  dragY = e.clientY
  look.a += clamp(x, -350, 350) * k
  look.pitch = clamp(look.pitch + clamp(y, -350, 350) * k, -0.67, 0.97)
})
viewCanvas.onwheel = (e) => {
  look.zoom = clamp(look.zoom + Math.sign(e.deltaY) * 0.44, 2.7, 8.5)
}
function fire() {
  if (inDuel()) {
    doAction('draw')
    return
  }
  if (me.reload || me.shot > 0.05) return
  me.a = look.a
  doAction('fire', view.target())
  look.pitch = Math.max(-0.67, look.pitch - 0.014)
}
function inDuel() {
  const d = w?.duel
  return d && [d.a, d.b].includes(id) && ['wait', 'draw'].includes(d.status)
}
window.addEventListener('keydown', (e) => {
  if (running && e.code === 'Space' && modal === 'meter') {
    e.preventDefault()
    if (!e.repeat) book.hit()
    return
  }
  if (running && w?.duel?.status === 'offer' && e.code === 'KeyN') {
    doAction('decline')
    return
  }
  if (
    running &&
    !e.repeat &&
    ['KeyJ', 'KeyN', 'KeyC'].includes(e.code) &&
    (!modal || modal === 'journal')
  ) {
    if (modal && e.code === 'KeyC' && !document.querySelector('.careers')) book.journal('jobs')
    else if (modal) close()
    else book.journal(e.code === 'KeyC' ? 'jobs' : e.code === 'KeyJ' ? 'case' : 'news')
    return
  }
  if (e.code === 'Escape' && !e.repeat) {
    if (modal) back()
    else if (running) pause()
    return
  }
  if (!running) return
  if (e.code === 'KeyM' && !e.repeat && (!modal || modal === 'map')) {
    if (modal) close()
    else atlas()
    return
  }
  if (modal) return
  e.preventDefault()
  keys.add(e.code)
  if (e.repeat) return
  if (e.code === 'KeyL') doAction('arrest')
  if (e.code === 'KeyV') $('hud').classList.toggle('scenic')
  if (e.code === 'KeyY') doAction('accept')
  if (e.code === 'KeyN') doAction('decline')
  if (e.code === 'KeyE') book.interact()
  if (e.code === 'KeyH')
    doAction(me.mounted ? 'dismount' : dist(me, me.horse) < 2.65 ? 'mount' : 'whistle')
  if (e.code === 'KeyQ') doAction('heal')
  if (e.code === 'KeyR') doAction('reload')
  if (e.code === 'KeyF') look.aim = !look.aim
  if (e.code === 'Space') {
    if (inDuel()) doAction('draw')
    else doAction('jump')
  }
  if (e.code === 'Digit1') fire()
  if (e.code === 'KeyP') pause()
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', () => {
  resetInput()
  if (running && mode === 'solo' && !modal) pause()
})
window.addEventListener('pagehide', () => {
  save()
  net?.close()
})
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) lockStarted = performance.now()
  if (!document.pointerLockElement && running && !modal) {
    resetInput()
    if (mode === 'solo') pause()
  }
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    save()
    resetInput()
  }
})
$('shade').onclick = (e) => {
  if (e.target === $('shade')) back()
}
$('lifepath').onclick = () => start('solo', 'careers')
$('solo').onclick = () => start('solo')
$('settings').onclick = settings
$('guide').onclick = guide
$('posse').onclick = posse
$('saves').onclick = saves
home()
if (/^#posse=[A-Z0-9]{6}$/.test(location.hash)) posse()
