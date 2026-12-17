import {
  world,
  addPlayer,
  action,
  tick,
  drive,
  goods,
  near,
  destination,
  dist,
  angle,
  delta,
  clamp,
  town,
  camp,
  hide,
  hunt,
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
const clean = (s) =>
  String(s || '')
    .replace(/[^a-zA-Z0-9 _-]/g, '')
    .trim()
    .slice(0, 14) || 'Rider'
const prefs = { name: 'Rider', color: 0, volume: 0.45, sens: 1, quality: 1, ...read('prefs') }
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
  hasSave = read('save')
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
let audio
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
function sound(s, vol = 1) {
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
  if (ev.msg) toast(ev.msg)
  if (ev.s) sound(ev.s, ev.x != null && me ? 1 / (1 + dist(me, ev) * 0.08) : 1)
  if (ev.hit === id) {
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
  if (!write('save', me)) toast('Storage unavailable. This ride will not be saved.')
  else hasSave = read('save')
}
function resetInput() {
  keys.clear()
  look.aim = false
  drag = false
}
function lock() {
  if (!running || modal) return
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
  $('panel').innerHTML =
    '<button class="close" aria-label="Close" id="back">×</button><h2>' + title + '</h2>' + html
  $('back').onclick = back
}
function close(pointer = true) {
  modal = ''
  $('shade').hidden = true
  if (running && pointer) lock()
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
  $('posse').textContent = 'Play with friends'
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
 <p><strong>The bank job</strong> &nbsp; Walk into the bank on the right. Use E near the counter, crack the safe, and stay inside for four seconds. Leave, whistle for your horse, and ride to the gold marker. Press E at the fire.</p>
 <p><strong>Earn an honest dollar</strong> &nbsp; Take a bounty at the sheriff’s office, hunt deer and sell pelts, or carry mail from the post office. Pick any destination on the map.</p>
 <p><strong>Riding with friends</strong> &nbsp; One rider hosts. The rest join with the six-character code. The host keeps their progress. Guests start fresh and share the spoils of bounties and robberies.</p>
 <p><strong>Controls</strong><br>WASD move &nbsp; · &nbsp; Shift sprint or gallop &nbsp; · &nbsp; Mouse look &nbsp; · &nbsp; Wheel zoom<br>Right click aim &nbsp; · &nbsp; Left click shoot &nbsp; · &nbsp; R reload &nbsp; · &nbsp; Q heal<br>E interact, mount or dismount &nbsp; · &nbsp; H whistle &nbsp; · &nbsp; M map &nbsp; · &nbsp; Esc or P menu<br>Arrow keys turn and tilt &nbsp; · &nbsp; Space fires &nbsp; · &nbsp; F toggles aim</p>
 <small>Click the scene to capture the mouse, or drag to turn. Red marks hostiles, white marks your horse. Friendly fire is off. You lose up to $15 and any unstashed loot if you fall or quit while wanted.</small>`,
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
 <label>Mouse speed <input id="sens" type="range" min="0.3" max="2" step=".05"></label>
 <label>Volume <input id="volume" type="range" min="0" max="1" step=".05"></label>
 <div class="stack"><small>Rider name and shirt apply on the next ride. Posse colors follow join order.</small>
 <button id="apply" class="primary">Save settings</button></div>`,
  )
  $('rider').value = prefs.name
  for (const k of ['quality', 'color']) $(k).selectedIndex = prefs[k]
  for (const k of ['volume', 'sens']) $(k).value = prefs[k]
  $('apply').onclick = () => {
    prefs.name = clean($('rider').value)
    for (const k of ['quality', 'color']) prefs[k] = $(k).selectedIndex
    for (const k of ['volume', 'sens']) prefs[k] = Number($(k).value)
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
 <small id="warn">Share the six-character code privately. Keep the host tab open and active. Guests ride for this session only. Online rooms use PeerJS signaling and a direct connection between browsers.</small></div>`,
  )
  $('rider').value = prefs.name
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
  const places = [...town, hunt, camp, hide]
  dialog(
    'map',
    'Outlaw County',
    `<div class="chart"><canvas id="atlas" width="780" height="780"></canvas><div><p>Set your trail</p>
 <div class="places">` +
      places
        .map(
          (b, i) =>
            '<button data-trail="' +
            i +
            '" class="' +
            (me.trail === i ? 'primary' : '') +
            '">' +
            b.name +
            '</button>',
        )
        .join('') +
      '</div><p style="margin:14px 0 0"><strong>$' +
      me.cash +
      ' &nbsp; · &nbsp; ' +
      me.pelts +
      ' pelts</strong><br>' +
      me.wins +
      ' getaways &nbsp; · &nbsp; ' +
      me.contracts +
      ' bounties</p><small>Gold marks your destination. Your horse is white. Red marks hostiles.</small></div></div>',
    true,
  )
  map($('atlas'), w, me, true)
  for (const button of document.querySelectorAll('[data-trail]'))
    button.onclick = () => {
      doAction('trail', Number(button.dataset.trail))
      close()
    }
}
function shop(i) {
  const detail = [
    'Pelts fetch $12 each. You have ' + me.pelts + '.',
    'The strongbox holds $125. Stay inside during the job, then stash the cash at Coyote Hollow.',
    'Clear the Red Bluff camp for $60 per rider. Return here to get paid.',
    'Stew and coffee restore health and stamina.',
    'Call your horse out front or buy a faster saddle.',
    'The heavy revolver drops a bandit in one hit.',
    'A night’s rest restores health and stamina.',
    'Ride to Coyote Hollow with the mail for $20.',
  ][i]
  dialog(
    'shop',
    town[i].name,
    '<p>' +
      detail +
      '</p><div class="stack">' +
      goods[i]
        .map(
          ([act, title, cost]) =>
            '<button data-act="' +
            act +
            '">' +
            (act === 'bounty' && w.bandits && !w.actors.some((n) => n.type === 'bandit' && !n.down)
              ? 'Collect bounty'
              : title) +
            (cost ? ' &nbsp; $' + cost : '') +
            '</button>',
        )
        .join('') +
      '</div>',
  )
  for (const b of document.querySelectorAll('[data-act]'))
    b.onclick = () => {
      doAction(b.dataset.act)
      close()
    }
}
function interact() {
  const it = near(w, me)
  if (it?.act === 'shop') shop(it.shop)
  else if (it) doAction('use')
  else toast('Move closer to your horse, a local or a shop counter.')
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
    if (kind !== 'join') {
      me = addPlayer(w, id, prefs.name, read('save'))
      if (kind === 'solo') me.slot = prefs.color
    }
    function enter() {
      if (ticket !== startup || running) return
      wait = false
      running = true
      look.a = me.a
      look.pitch = 0.195
      look.aim = false
      $('loading').hidden = true
      $('splash').hidden = true
      $('hud').hidden = false
      $('nickname').textContent = me.name
      $('notice').textContent = ''
      close(false)
      sound('start')
      toast(
        mode === 'host'
          ? 'Room ' + code + '  ·  Share this code with your posse.'
          : 'Click to look around  ·  E to interact  ·  M to pick a destination',
        5100,
      )
      prev = performance.now()
      lastSave = prev
      refresh = 0
      requestAnimationFrame(loop)
    }
    if (kind === 'solo') enter()
    else {
      $('loading').hidden = true
      dialog('waiting', kind === 'host' ? 'Opening room' : 'Joining posse', '<p>Connecting riders…</p>')
      net = connect({
        host: kind === 'host',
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
function hud() {
  const item = near(w, me),
    b = destination(w, me),
    range = Math.round(dist(me, b))
  $('hp').style.width = me.hp + '%'
  $('energy').style.width = me.energy + '%'
  $('money').textContent = '$' + me.cash
  $('heat').textContent = me.heat ? 'WANTED  ★★' + (me.loot ? '' : '  ' + Math.ceil(me.heat) + 's') : ''
  $('ammo').textContent = me.reload ? 'Reload' : me.ammo + ' / ' + me.reserve
  $('tonic').textContent = me.tonic + ' tonic'
  $('prompt').innerHTML = item
    ? '<kbd>E</kbd> &nbsp;' + item.label
    : !me.ammo
      ? '<kbd>R</kbd> Reload'
      : ''
  $('room').textContent = mode === 'solo' ? '' : code + '  ·  ' + w.players.length + '/4'
  const a = delta(look.a, angle(me, b))
  const tip = me.loot
    ? 'Stash $125'
    : w.players.some((q) => q.loot)
      ? 'Escort the haul'
      : w.heist
        ? 'Cracking safe · ' + w.heist.left.toFixed(1) + 's'
        : me.parcel && b === hide
          ? 'Deliver mail'
          : b === town[1]
            ? 'Bank job'
            : b === camp
              ? 'Clear the camp'
              : 'On the trail'
  $('trail').innerHTML =
    '<small>' +
    tip +
    '</small><br>' +
    (range > 3 && a < -0.56 ? '◀ ' : '') +
    b.name +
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
    if (me.pace && now > nextStep) {
      nextStep = now + (me.mounted ? 260 : me.pace > 5 ? 280 : 421)
      sound('step', me.mounted ? 1.2 : 0.49)
    }
    view.frame(w, me, look, dt)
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
  if (document.pointerLockElement) fire()
  else {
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
  if (me.reload || me.shot > 0.05) return
  me.a = look.a
  doAction('fire', view.target())
  look.pitch = Math.max(-0.67, look.pitch - 0.014)
}
window.addEventListener('keydown', (e) => {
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
  if (e.code === 'KeyE') interact()
  if (e.code === 'KeyH') doAction('whistle')
  if (e.code === 'KeyQ') doAction('heal')
  if (e.code === 'KeyR') doAction('reload')
  if (e.code === 'KeyF') look.aim = !look.aim
  if (e.code === 'Space' || e.code === 'Digit1') fire()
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
$('solo').onclick = () => start('solo')
$('settings').onclick = settings
$('guide').onclick = guide
$('posse').onclick = posse
home()
