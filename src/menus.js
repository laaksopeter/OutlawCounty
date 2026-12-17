import { owns, occupations, target, titles, license, policies, tales, workMenu } from './living.js'
import { hide, workId } from './geo.js'
import { places, dist, dateNum, placeId } from './geo.js'
import { goods, near } from './sim.js'
import {
  offer,
  clock,
  leads,
  train,
  ready,
  goldPrice,
  countHand,
  bountyPay,
  trainPay,
} from './county.js'
import { map } from './view.js'
const $ = (id) => document.getElementById(id)
const one = (id, fn) => {
  const elem = $(id)
  if (elem) elem.onclick = fn
}
const safe = (str) => String(str).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
const cost = (n) => (n ? ' &nbsp; · &nbsp; $' + n : '')
const rank = (p) =>
  p.renown >= 5
    ? 'Local hero'
    : p.renown >= 2
      ? 'Trusted'
      : p.renown <= -5
        ? 'Notorious'
        : p.renown <= -2
          ? 'Troublemaker'
          : 'Drifter'
const today = (w) => 'Day ' + dateNum(w.time) + ' &nbsp; ✦ &nbsp; ' + clock(w)
const status = (w, p) => '<div class="stamp">' + today(w) + ' &nbsp; ✦ &nbsp; $' + p.cash + '</div>'
const go = (i, label, primary = false) =>
  '<button data-track="' + i + '" class="' + (primary ? 'primary' : '') + '">' + label + '</button>'
const button = (key, title, num = -1, cls = '') =>
  '<button class="' + cls + '" data-act="' + key + '" data-num="' + num + '">' + title + '</button>'
const crew = (w) =>
  w.players
    .map(
      (p) =>
        '<div class="riderline"><b>' +
        safe(p.name) +
        '</b><span>' +
        safe(titles(w, p)[0] || rank(p)) +
        '</span><span>$' +
        p.cash +
        '</span></div>',
    )
    .join('')
const choice = (w, p) =>
  '<p>Rook is gone. The spring can belong to every family in Dustwater, or to the highest bidder. The decision is permanent for this county.</p><div class="row">' +
  go(2, 'Sheriff · $150 each') +
  go(10, 'Fence · $300 each') +
  '</div>'
export function menus({ state, dialog, close, act, sound, toast, save }) {
  let stopGame = null,
    cardStamp = '',
    mood = ''
  function trip(i) {
    act('trail', i)
    close()
  }
  function bind() {
    for (const b of document.querySelectorAll('[data-track]'))
      b.onclick = () => trip(Number(b.dataset.track))
    for (const b of document.querySelectorAll('[data-act]'))
      b.onclick = () => {
        if (b.dataset.act === 'work' && b.dataset.num === '73') return telegraph()
        act(b.dataset.act, Number(b.dataset.num))
        close()
      }
  }
  function telegraph() {
    const code = ['.--', '..', '.-.', '.']
    const signal = (c) => c.replaceAll('.', '•').replaceAll('-', '━')
    let letter = 0,
      n = 0
    dialog(
      'wire',
      'Pine Crossing',
      '<div class="stamp">Ruth’s telegraph · to Liberty Hall</div><p>Send WIRE to authenticate the contract. Match the marks beneath each letter. A wrong tap restarts that letter.</p><div class="wirecode"></div><p id="readback" aria-live="polite"></p><div class="row"><button id="dot">• &nbsp; Short</button><button id="dash">━ &nbsp; Long</button></div>',
    )
    function show(message) {
      document.querySelector('.wirecode').innerHTML = code
        .map(
          (bits, i) =>
            '<div class="' +
            (i === letter ? 'active' : '') +
            '"><b>' +
            'WIRE'[i] +
            '</b><br>' +
            [...bits]
              .map(
                (c, j) =>
                  '<span class="' +
                  (i < letter || (i === letter && j < n) ? 'sent' : '') +
                  '">' +
                  signal(c) +
                  '</span>',
              )
              .join('') +
            '</div>',
        )
        .join('')
      $('readback').textContent = message
    }
    function tap(c) {
      if (c !== code[letter][n]) {
        n = 0
        sound('fall')
        show('Static. Start the letter ' + 'WIRE'[letter] + ' again.')
        return
      }
      sound(c === '.' ? 'dot' : 'dash')
      n++
      if (n === code[letter].length) {
        letter++
        n = 0
      }
      if (letter === code.length) {
        act('work', 73)
        close()
        return
      }
      show(
        [
          'The line is open.',
          'Ward forged the transfer.',
          'The original is intact.',
          'Send the final letter to call the hearing.',
        ][letter],
      )
    }
    show('The line is open.')
    one('dot', () => tap('.'))
    one('dash', () => tap('-'))
  }
  function workControls(w, p, place) {
    const menu = workMenu(w, p, place)
    return (
      (menu.notes.length ? '<p class="note">' + menu.notes.map(safe).join(' ') + '</p>' : '') +
      menu.options.map((o, i) => button('work', safe(o.label), o.id, i === 0 ? 'primary' : '')).join('')
    )
  }
  function progress(w, p, i, blurb) {
    const l = w.life,
      key = license[i]
    if (owns(w, p, key)) {
      return [
        (l.mill ? 'Fields irrigated.' : 'Install irrigation for $65.') +
          ' Collect $8 at Sunrise Farm for each harvest another rider sells. Leases due $' +
          (l.tillFarm || 0) +
          '.',
        l.crew +
          '/3 miners · ' +
          Math.floor(l.stock) +
          ' ore in the cart. Collect $' +
          l.reserve +
          ' in royalties from the claim office beside Silver Cut.',
        'Take live warrants, intercept stolen payroll with L, and issue supplies to the posse. Retire at the jail to open the office.',
        'Plan the next raid at Coyote Hollow. Collect $25 for each load a gang member fences. Your cut is $' +
          (l.cut || 0) +
          '.',
        l.pantry +
          ' suppers ready. Buy produce and collect $' +
          l.till +
          ' at the Copper Star. Farm deliveries lower your costs.',
        'Earn $10 for each gold bar and settled loan. Draw $' +
          l.vault +
          ' at the bank or finance a shipment.',
        'Set trade, farming, mining or arrest incentives. ' +
          (l.school ? 'The public clinic is open.' : 'Build the clinic for $80 from the treasury.'),
      ][i]
    }
    if (l.deeds[key])
      return [
        'Plant one of four plots at Sunrise Farm. You get full pay at the store. The owner earns a separate lease payment.',
        'Take ore from the claim office or mine it yourself. Smelt it at Iron Creek and deliver bars to the bank for pay.',
        'Work as a deputy. Bring fugitives to jail and use L to intercept payroll thieves. The office opens when the sheriff retires.',
        'Join the gang at Coyote Hollow. Steal the strongbox and make it to Blackwater to get paid.',
        'Host supper at the Copper Star for $15. Ask the owner to stock the kitchen when supplies run short.',
        'Deposit savings, take a loan or deliver a gold bar for cash.',
        'Earn 3 standing, then run against the mayor in the next election at Liberty Hall.',
      ][i]
    if (i === 7)
      return [
        blurb,
        'A torn message mentions a mirror on Eagle Ridge. Find out who is signaling.',
        'A gang is holding Ruth at Fort Mercy. Fight through and bring back the key.',
        'Ruth has the original deed. Send the telegram at Pine Crossing.',
        'Ward wants your signature. Choose who gets the wire at Liberty Hall.',
        l.solution === 'union'
          ? 'The farmers own the line. Every crate pays $3 more.'
          : 'Ward owns the line. Every miner produces 50% faster.',
      ][l.chapter]
    return blurb
  }
  function careers(w, p) {
    const l = w.life,
      owned = titles(w, p),
      e = l.election
    let html =
      '<div class="careertop"><b>' +
      safe(owned.join(' · ') || 'New arrival') +
      '</b><span>$' +
      p.cash +
      ' &nbsp; / &nbsp; ' +
      p.renown +
      ' standing</span></div>'
    if (e) {
      html +=
        '<div class="election">Polls close in ' +
        Math.ceil(e.end - w.time) +
        's of riding. Select a candidate. ' +
        e.candidates
          .map((a) => button('ballot', (e.votes[p.cid] === a.id ? '✓ ' : '') + safe(a.name), a.id))
          .join('') +
        '</div>'
    }
    html +=
      '<small>Pick a trail. Use E at the marker. You can change paths freely and keep your deeds.</small><div class="careers">'
    for (const i of [0, 1, 2, 7, 3, 6, 4, 5, 8, 9, 10]) {
      const [name, chapter, blurb] = occupations[i],
        next = target(w, p, i),
        owner = l.deeds[license[i]]
      const credit = owner
        ? 'Held by ' + owner.name
        : i === 7
          ? tales[l.chapter] || 'Chapter complete'
          : chapter
      html +=
        '<section class="career ' +
        (p.path === i ? 'selected' : '') +
        '"><small>' +
        safe(credit) +
        '</small><h4>' +
        name +
        '</h4><p>' +
        safe(progress(w, p, i, blurb)) +
        '</p>' +
        button('path', safe(next.goal) + ' ›', i, p.path === i ? 'primary' : '') +
        '</section>'
    }
    return (
      html +
      '</div><p>' +
      policies[l.policy] +
      ' · Treasury $' +
      l.fund +
      ' · ' +
      l.grain +
      ' crates in store · ' +
      Math.floor(l.stock) +
      ' ore at Silver Cut</p>'
    )
  }
  function journal(tab = 'case') {
    const { w, p, mode, code } = state()
    const [title, text] = offer(w, p),
      isNew = tab === 'news'
    const nav =
      '<nav>' +
      [
        ['jobs', 'Careers'],
        ['case', 'The Last Deed'],
        ['stats', 'Saddlebags'],
        ['crew', 'Posse'],
        ['news', 'Gazette'],
      ]
        .map(
          ([k, v]) =>
            '<button class="' +
            (tab === k ? 'primary' : '') +
            '" data-tab="' +
            k +
            '">' +
            v +
            '</button>',
        )
        .join('') +
      '</nav>'
    let body = tab === 'jobs' ? careers(w, p) : ''
    if (tab === 'case') {
      body = '<div class="chapter"><h3>' + title + '</h3><p>' + text + '</p></div>'
      body +=
        '<div class="lineStory"><span>The Copper Line &nbsp; · &nbsp; ' +
        (tales[w.life.chapter] || 'Complete') +
        '</span>' +
        button('path', 'Track story', 7) +
        '</div>'
      if (!w.ending && !w.battle)
        body +=
          '<div class="evidence">' +
          leads
            .map(([name, hint, quote], i) => {
              const found = !!w.proof[i]
              return (
                '<div class="clue ' +
                (found ? 'found' : '') +
                '"><small>' +
                (found ? '✓  ' + safe(w.proof[i]) : 'Lead 0' + (i + 1)) +
                '</small><h4>' +
                name +
                '</h4><p>' +
                (found ? quote : hint) +
                '</p>' +
                (found
                  ? ''
                  : i === 0
                    ? go(1, 'Rob the bank') + go(2, 'Take the bounty')
                    : i === 1
                      ? go(12, 'Strike gold') + go(11, 'Round up strays')
                      : go(13, 'South Station')) +
                '</div>'
              )
            })
            .join('') +
          '</div>'
      if (w.battle === 2) body += choice(w, p)
      else if (w.ending)
        body += '<div class="row">' + go(11, 'Visit Juniper') + go(3, 'Play cards') + '</div>'
      else
        body +=
          '<button class="primary full" data-track="15">' +
          (ready(w) ? 'Ride to Boot Hill' : 'Follow the next lead') +
          '</button>'
    }
    if (tab === 'case' && w.coach)
      body +=
        '<p>Guard the blue mail coach. Press E beside it to repair ambush damage. Stay within 28 m to keep moving.</p><div class="row">' +
        go(13, 'Find the coach') +
        (p.id === 'host' ? button('abandon', 'End escort') : '') +
        '</div>'
    if (tab === 'stats') {
      const entries = [
        ['Reputation', rank(p) + ' (' + p.renown + ')'],
        ['Harvests', p.harvests + ' · ' + p.basket + ' crates aboard'],
        ['Gold shipments', p.shipments + ' · ' + p.ingots + ' bars aboard'],
        ['Arrests', p.prisoners],
        ['Freight runs', p.runs],
        ['Payroll raids', p.robberies],
        ['Suppers', p.shows],
        ['Accounts', '$' + p.deposit + ' saved · $' + p.loan + ' due'],
        ['Sidearm', p.rifle ? 'Heavy revolver' : 'Six-shooter'],
        ['Rounds', p.ammo + ' loaded · ' + p.reserve + ' spare'],
        ['Horse', p.saddle ? 'Racing tack' : 'Trail saddle'],
        ['Gold', p.ore + ' nuggets · $' + p.ore * goldPrice(w)],
        ['Trade', p.pelts + ' pelts · $' + p.pelts * 12],
        ['Tonic', p.tonic + ' bottles'],
        ['Juniper', ['Unowned', 'Ranch', 'Barn', 'Windmill'][w.ranch] + ' · $' + Math.floor(w.rent)],
        ['Getaways', p.wins],
        ['Bounties', p.contracts],
        ['Quickdraw wins', p.duels],
        ['Mail runs', p.delivery],
        ['Coach runs', p.escorts],
        ['Train jobs', p.trains],
        ['Outlaws beaten', p.kills],
        ['Herds returned', p.drives],
      ]
      body =
        '<h3>' +
        safe(p.name) +
        ' &nbsp; · &nbsp; $' +
        p.cash +
        '</h3><div class="ledger">' +
        entries
          .map(([a, b]) => '<div><span>' + a + '</span><strong>' + b + '</strong></div>')
          .join('') +
        '</div><div class="row">' +
        go(0, 'Trade goods') +
        go(5, 'Buy gear') +
        go(11, 'Ranch books') +
        '</div>'
    }
    if (tab === 'crew') {
      body = '<h3>' + (mode === 'solo' ? 'Riding solo' : 'Room ' + code) + '</h3>' + crew(w)
      if (mode === 'solo')
        body +=
          '<p>Save and return to the title to host this county. Or visit Dutch at the saloon for a quickdraw.</p>' +
          go(3, 'Find Dutch')
      else
        body +=
          '<p>Stand within 35 m and challenge a friend. Wait for DRAW, then press Space. The winner takes a $5 prize. A false start forfeits the round.</p><div class="stack">' +
          w.players
            .filter((q) => q !== p)
            .map(
              (q) =>
                button(
                  'challenge',
                  'Challenge ' + safe(q.name) + ' · ' + Math.round(dist(q, p)) + ' m',
                  q.slot,
                ) + button('gift', 'Give ' + safe(q.name) + ' $10', q.slot),
            )
            .join('') +
          (mode === 'host' ? '<button id="copy">Copy invite link</button>' : '') +
          '</div>'
    }
    if (isNew) {
      body =
        '<div class="gazette"><header>The Dustwater Gazette</header><div class="date">' +
        today(w) +
        ' &nbsp; • &nbsp; Territory edition</div>' +
        (w.news.length
          ? w.news
          : [
              {
                title: 'Who owns the spring?',
                story:
                  'A forged signature, a missing survey and a freight manifest have vanished. Sheriff Bell wants answers before Silas Rook can buy the spring.',
                day: 1,
                at: '4:30 PM',
              },
            ]
        )
          .slice(0, 5)
          .map(
            (n) =>
              '<article><h4>' +
              safe(n.title) +
              '</h4><p>' +
              safe(n.story) +
              '</p><small>Day ' +
              n.day +
              ' • ' +
              n.at +
              '</small></article>',
          )
          .join('') +
        '<div class="date">Gold $' +
        goldPrice(w) +
        ' per nugget &nbsp; • &nbsp; Deer pelts $12 &nbsp; • &nbsp; Telegraph open</div></div>'
    }
    dialog('journal', 'Rider’s journal', nav + body, true)
    for (const b of document.querySelectorAll('[data-tab]')) b.onclick = () => journal(b.dataset.tab)
    one('copy', async () => {
      const link = location.origin + location.pathname + '#posse=' + code
      try {
        await navigator.clipboard.writeText(link)
        $('copy').textContent = 'Invite copied'
      } catch {
        $('copy').textContent = link
        $('copy').style.userSelect = 'text'
      }
    })
    bind()
  }
  function finish() {
    const { w, p } = state()
    const [title, text] = offer(w, p)
    save()
    dialog(
      'end',
      'The Last Deed',
      '<div class="ending"><div class="stamp">Dustwater &nbsp; ✦ &nbsp; ' +
        today(w) +
        '</div><h3>' +
        title +
        '</h3><p>' +
        text +
        '</p>' +
        '<div class="results"><strong>3 / 3 leads</strong><strong>' +
        p.kills +
        ' outlaws beaten</strong><strong>$' +
        p.cash +
        ' in hand</strong></div>' +
        crew(w) +
        '<div class="row"><button id="edition">Read the gazette</button><button class="primary" id="ride">Keep riding</button></div></div>',
      true,
    )
    one('edition', () => journal('news'))
    one('ride', () => close())
  }
  function atlas() {
    const { w, p } = state()
    dialog(
      'map',
      'Outlaw County',
      '<div class="chart"><canvas id="atlas" width="940" height="940" title="Click a landmark to track it"></canvas><div>' +
        status(w, p) +
        '<div class="places">' +
        places.map((b, i) => go(placeId(i), b.name, p.trail === placeId(i))).join('') +
        '</div>' +
        '<div class="row mapactions">' +
        go(15, 'Follow story', p.trail === 15) +
        '<button id="book">Journal</button></div>' +
        '<small>Gold marks your route. Shops are in Dustwater. Press C to track work.</small></div></div>',
      true,
    )
    map($('atlas'), w, p, true)
    $('atlas').onclick = (e) => {
      const r = e.target.getBoundingClientRect(),
        q = {
          x: (820 * (e.clientX - r.left)) / r.width - 410,
          z: (820 * (e.clientY - r.top)) / r.height - 410,
        }
      const b = places.reduce((a, b) => (dist(q, b) < dist(q, a) ? b : a))
      if (dist(b, q) < 16) trip(placeId(places.indexOf(b)))
    }
    one('book', () => journal())
    bind()
  }
  function meter(kind) {
    const mine = kind === 'mine',
      goal = mine ? 2 : 3
    dialog(
      'meter',
      mine ? 'Silver Cut' : 'Vault tumbler',
      '<p>' +
        (mine
          ? 'Hit two marks in three swings. Ride to Iron Creek with two nuggets to claim this mine. The claim office stands just east of the shaft.'
          : 'Hit all three brass marks to lift an extra $25. Even a missed attempt sets off the alarm after the third pin. Stay in the bank for four seconds after the alarm.') +
        '</p><div class="dial"><div id="band"></div><div id="needle"></div></div><div class="row"><span id="score"></span><button class="primary" id="strike">' +
        (mine ? 'Strike' : 'Set pin') +
        ' · Space</button></div>',
    )
    let t = performance.now(),
      i = 0,
      good = 0,
      value = 0
    const area = $('band'),
      needle = $('needle'),
      bar = $('score')
    const marks = mine ? [0.48, 0.68, 0.31] : [0.4, 0.71, 0.27]
    const broad = mine ? 0.16 : 0.125
    function draw(now) {
      if (state().modal !== 'meter' || !needle.isConnected) return
      value = 0.5 - 0.5 * Math.cos((now - t) * (0.0025 + i * 0.00035))
      needle.style.left = value * 100 + '%'
      area.style.left = (marks[i] - broad) * 100 + '%'
      area.style.width = 200 * broad + '%'
      requestAnimationFrame(draw)
    }
    bar.textContent = '0 / ' + goal + ' · 3 tries'
    stopGame = () => {
      if (performance.now() - t < 120) return
      const hit = Math.abs(value - marks[i]) <= broad
      if (hit) good++
      sound(hit ? 'buy' : 'step')
      i++
      t = performance.now()
      if (i === 3) {
        act(mine ? 'strike' : 'rob', good)
        close()
        stopGame = null
        return
      }
      bar.textContent = (hit ? 'Hit' : 'Miss') + ' · ' + good + '/' + goal + ' · ' + (3 - i) + ' left'
    }
    $('strike').onclick = stopGame
    draw(t)
  }
  function blackjack() {
    const { p } = state(),
      hand = p.hand
    cardStamp = JSON.stringify(hand) + p.cash
    const suit = ['♠', '♥', '♦', '♣']
    const paint = (arr) =>
      '<div class="hand">' +
      arr
        .map((n) =>
          n < 0
            ? '<div class="backs">✦</div>'
            : '<div class="' +
              (n >= 13 && n < 39 ? 'redcard' : '') +
              '">' +
              ['A', 2, 3, 4, 5, 6, 7, 8, 9, 10, 'J', 'Q', 'K'][n % 13] +
              '<br>' +
              suit[Math.floor(n / 13)] +
              '</div>',
        )
        .join('') +
      '</div>'
    let content =
      '<p>Five dollars a hand. Beat the house without going over 21. Aces count as one or eleven. The dealer stands on 17.</p>'
    if (hand)
      content =
        '<div class="felt">House ' +
        (hand.done ? countHand(hand.dealer) : '') +
        paint(hand.done ? hand.dealer : [hand.dealer[0], -1]) +
        'You · ' +
        countHand(hand.player) +
        paint(hand.player) +
        '<strong>' +
        (hand.done || 'Your move') +
        '</strong></div>'
    dialog(
      'cards',
      'Saloon blackjack',
      content +
        '<div class="stamp">Purse &nbsp; $' +
        p.cash +
        '</div><div class="row">' +
        (!hand || hand.done
          ? p.cash >= 5
            ? button('deal', 'Deal · $5', -1, 'primary')
            : '<span>Bring $5 to play.</span>'
          : button('hit', 'Hit') + button('stand', 'Stand')) +
        '<button id="fold">Leave</button></div>',
    )
    for (const b of document.querySelectorAll('[data-act]'))
      b.onclick = () => {
        act(b.dataset.act)
        save()
        if (state().mode !== 'join') blackjack()
      }
    one('fold', () => close())
  }
  function finalChoice(good) {
    dialog(
      'choice',
      good ? 'File the deed' : 'Sell the spring',
      '<p>' +
        (good
          ? 'Keep the water public. Everyone earns a badge, $150, and a $30 bonus on future bounties.'
          : 'Give the syndicate control. Everyone gets $300, loses standing and earns $30 extra on future train jobs.') +
        ' This closes the story for the entire posse. Free riding stays open.</p><div class="row"><button id="no">Go back</button><button class="primary" id="yes">Sign the deed</button></div>',
    )
    one('no', () => close())
    one('yes', () => {
      close()
      act(good ? 'file' : 'sellDeed')
    })
  }
  function shop(i) {
    const { w, p } = state()
    const text = [
      'Pelts fetch $12 each. Gold trades at $' +
        goldPrice(w) +
        ' per nugget. You carry ' +
        p.pelts +
        ' pelts and ' +
        p.ore +
        ' nuggets.',
      w.safe
        ? 'The lock resets in ' + Math.ceil(w.safe) + ' seconds.'
        : 'The vault holds $125 and a forged deed. Crack the lock, stay inside for four seconds, then stash the cash in Coyote Hollow.',
      w.bounty
        ? 'New bounty in ' + Math.ceil(w.bounty) + ' seconds.'
        : '“Rook’s men took my witness statement. Clear Red Bluff and you get the evidence and $' +
          bountyPay(w) +
          ' apiece.”',
      'Sit down for a hand, test your draw against Dutch, or ask the bartender for a tip.',
      'A racing saddle raises gallop speed. Keep it for life.',
      'The heavy revolver deals double damage.',
      'A hot bath restores health and stamina.',
      'Carry a sealed envelope to Coyote Hollow. Stay in the saddle for the $20 delivery.',
    ][i]
    const names = [
      'Ada Bell',
      'Silas & Co.',
      'Sheriff Bell',
      'The Copper Star',
      'Joe Bell',
      'Eli Rhodes',
      'Mae Winter',
      'June Wells',
    ]
    const property = [null, 'bank', 'sheriff', 'saloon'][i]
    const shopOwner = property && w.life.deeds[property]
    let choices = goods[i]
      .map(([key, label, n]) => {
        if (key === 'rob')
          return w.safe ? '' : '<button class="primary" id="vault">Crack the safe · up to $150</button>'
        if (key === 'bounty' && w.bounty) return ''
        if (key === 'bounty' && w.bandits && w.actors.every((o) => o.type !== 'bandit' || o.down))
          label = 'Claim bounty · $' + bountyPay(w) + ' each'
        if (key === 'pardon' && (!p.heat || p.loot)) return ''
        if ((key === 'rifle' || key === 'saddle') && p[key]) return ''
        return button(key, label + cost(n))
      })
      .join('')
    const work = workControls(w, p, places[i])
    choices =
      [0, 5, 2, 4][i] === p.path || (i === 0 && p.basket) || (i === 1 && p.ingots)
        ? work + choices
        : choices + work
    if (i === 0 && p.ore) choices += button('gold', 'Sell all gold · $' + p.ore * goldPrice(w))
    if (i === 2 && w.battle === 2)
      choices = '<button class="primary" id="file">File the deed</button>' + choices
    if (i === 3)
      choices =
        '<div class="row"><button id="cards">Blackjack</button>' +
        button('practice', 'Quickdraw') +
        '</div>' +
        choices
    if (i === 3 || i === 7) choices += '<button id="paper">Read the gazette</button>'
    dialog(
      'shop',
      places[i].name,
      '<div class="stamp">' +
        safe(shopOwner?.name || names[i]) +
        ' &nbsp; ✦ &nbsp; $' +
        p.cash +
        '</div><p>' +
        text +
        '</p><div class="stack">' +
        choices +
        '</div>',
    )
    bind()
    one('vault', () => meter('bank'))
    one('file', () => finalChoice(true))
    one('cards', blackjack)
    one('paper', () => journal('news'))
  }
  function interact() {
    const { w, p } = state()
    const it = near(w, p),
      k = it?.act
    if (!it) return toast('Approach a counter or press H to call your horse.')
    if (k === 'work') {
      const panel = workControls(w, p, it.spot)
      const next = p.trail === workId ? target(w, p) : null
      dialog(
        'place',
        it.spot.name,
        status(w, p) +
          '<div class="stack">' +
          (panel || '<p>Quiet today. Check the careers board for local work.</p>') +
          (next
            ? '<small>On your trail · ' + safe(next.goal) + ' · ' + safe(next.name) + '</small>'
            : '') +
          '<button id="paths">Careers</button></div>',
      )
      one('paths', () => journal('jobs'))
      bind()
      return
    }
    if (k === 'shop') return shop(it.shop)
    if (k === 'repair' || k === 'express') return act(k)
    if (['revive', 'cancel', 'stash', 'talk', 'ride'].includes(k)) return act('use')
    let name = '',
      text = '',
      buttons = ''
    if (k === 'spring') {
      name = 'Willow Springs'
      text =
        w.ending === 'public'
          ? 'Bell nailed a copy of the deed to the pump. Nobody in Dustwater has paid a cent for water since.'
          : w.ending === 'private'
            ? 'The syndicate has put a toll on the water. A fresh coat of paint covers the old public notice.'
            : 'This is the spring Rook wants. A crooked line of survey stakes cuts the whole town off from the water.'
      text += ' A drink restores your health and stamina.'
      buttons = button('drink', w.ending === 'private' ? 'Drink · $5' : 'Drink from the spring')
    } else if (k === 'ranch') {
      name = 'Juniper Ranch'
      const amount = [150, 125, 225][w.ranch]
      text =
        '“Three strays got out. Ride within eight metres of each one and lead them to the south gate. If you get too far ahead, circle back.”'
      if (w.ranch)
        text +=
          ' Your posse owns the ranch. Sales earn $' +
          (w.ranch * 0.16 * 60).toFixed(2) +
          ' per minute, up to $100.'
      if (!w.nextDrive)
        buttons += button(
          'drive',
          w.cattle.length
            ? w.cattle.every((n) => n.home)
              ? 'Collect drive pay'
              : 'Track strays'
            : 'Round up strays · $' + (45 + w.ranch * 15),
        )
      else text += ' Next drive in ' + Math.ceil(w.nextDrive) + 's.'
      if (amount)
        buttons += button(
          'buyRanch',
          ['Buy land', 'Build barn', 'Raise windmill'][w.ranch] + cost(amount),
          amount,
        )
      if (w.ranch) buttons += button('rent', 'Collect cattle sales · $' + Math.floor(w.rent))
    } else if (k === 'station') {
      const t = train(w)
      name = 'South Station'
      text = w.express
        ? 'Next dispatch in ' + Math.ceil(w.express) + 's.'
        : t.stopped
          ? 'The green mail car is here. Press E alongside it for the manifest and $' +
            trainPay(w) +
            '. The deputies will follow.'
          : 'Signal the engine, then move to the green mail car. Press E alongside it for the manifest and $' +
            trainPay(w) +
            '. The deputies will follow.'
      if (!w.express)
        buttons = t.stopped ? go(13, 'Track mail car') : button('signal', 'Call the express')
      if (w.coach) {
        text = 'The mail coach is already on the road.'
        buttons = go(13, 'Find the coach')
      } else if (w.nextCoach) text += ' The next coach leaves in ' + Math.ceil(w.nextCoach) + 's.'
      else {
        text +=
          ' For a clean record, guard the surveyor’s coach to Pronghorn Flats. Survive two ambushes for his copy of the manifest and $85 each.'
        buttons += button('escort', 'Guard the coach · $85 each')
      }
    } else if (k === 'grave') {
      name = 'The empty grave'
      text = w.ending
        ? 'Rook is gone. The truth is in print.'
        : w.battle
          ? 'The posse has opened this grave.'
          : ready(w)
            ? 'The cross bears Rook’s name. Pry up the lid and his gang will rush the hill. Two tonics and a heavy revolver will help.'
            : 'The plot is too new. Follow the three leads in your journal to find what lies here.'
      if (ready(w) && !w.battle) buttons = button('grave', 'Open the grave')
    } else if (k === 'mine') {
      if (w.oreReady)
        return toast(
          'Seam resets in ' + Math.ceil(w.oreReady) + 's · Claim office east · C for mine deed',
        )
      return meter('mine')
    } else if (k === 'fence') {
      name = 'Coyote Hollow'
      text = '“If you’re carrying anything hot, bring it to the campfire. No questions asked.”'
      buttons = workControls(w, p, hide)
      if (w.battle === 2) buttons += '<button class="primary" id="sell">Sell the deed</button>'
    } else if (k === 'camp') {
      name = 'Red Bluff'
      text = w.raid
        ? 'The firepit has been picked clean.'
        : 'A tin of cash and cartridges sits under a flat stone. Report to the sheriff for your bounty.'
      buttons = (w.raid ? '' : button('cache', 'Take the tin')) + go(2, 'Find the sheriff')
    } else return
    dialog(
      'place',
      name,
      status(w, p) +
        '<p>' +
        text +
        '</p><div class="stack">' +
        buttons +
        '<button id="review">Open journal</button></div>',
    )
    bind()
    one('review', () => journal())
    one('sell', () => finalChoice(false))
  }
  function update() {
    const { w, p, modal } = state()
    if (modal === 'cards' && JSON.stringify(p.hand) + p.cash !== cardStamp) blackjack()
    const d = w.duel,
      own = d && [d.a, d.b].includes(p.id)
    let line = ''
    if (own) {
      if (d.status === 'offer')
        line =
          d.b === p.id
            ? safe(d.an) + ' challenges you · Y accept / N pass'
            : 'Challenge sent · N cancel'
      else if (d.status === 'wait') line = 'Steady… &nbsp; Wait for the signal'
      else if (d.status === 'draw') line = 'DRAW &nbsp; · &nbsp; Space'
      else line = safe(d.line)
    }
    if (p.down) line = 'Downed · ' + Math.ceil(p.down) + 's &nbsp; Call for a rider to help'
    if (line !== mood) {
      mood = line
      $('duel').innerHTML = line
      $('duel').className = d?.status === 'draw' ? 'draw' : ''
    }
  }
  return { journal, atlas, interact, finish, update, hit: () => stopGame?.() }
}
