import {
  wagons,
  clear,
  dist,
  workId,
  fields,
  pump,
  assay,
  farm,
  foundry,
  fort,
  pine,
  hall,
  wash,
  ridge,
  dock,
  relay,
  canyon,
  town,
  mine,
  hide,
  camp,
  ranch,
} from './geo.js'
import { headline } from './county.js'

export const occupations = [
  [
    'Town farmer',
    'Feed Dustwater',
    'Sow and water a crop. Deliver it to Ada at the store. The first delivery earns the farm deed.',
  ],
  [
    'Mine owner',
    'Take Silver Cut',
    'Strike two nuggets at the shaft, then stake them at Iron Creek for the deed. Hire miners and haul bullion to the bank.',
  ],
  [
    'Sheriff',
    'Earn the star',
    'Swear in with Bell. Clear Red Bluff, collect the bounty, then bring a living fugitive back for trial.',
  ],
  [
    'Gang leader',
    'Ride with the Crows',
    'Meet Nell at Coyote Hollow. Steal the payroll and fence it at Blackwater. Player deputies can arrest the carrier.',
  ],
  [
    'Saloon keeper',
    'The Copper Star',
    'Buy the saloon for $90. Stock it with farm produce and host paying crowds.',
  ],
  [
    'Banker',
    'Dustwater Bank',
    'Buy the $180 charter, lend money and finance mine shipments. Robberies eat into profits.',
  ],
  [
    'Mayor',
    'Liberty Hall',
    'Earn 3 standing through honest work. Run for office, set county policy and fund a public clinic.',
  ],
  [
    'The Copper Line',
    'A second story',
    'A broken wire and a missing operator point to trouble. Investigate with your posse.',
  ],
  ['Rancher', 'Juniper Ranch', 'Bring June her strays, buy the ranch and add a barn and windmill.'],
  [
    'Bounty hunter',
    'Cash for warrants',
    'Clear Red Bluff for Bell or help a deputy bring in a fugitive.',
  ],
  [
    'Freight rider',
    'Stranded wagons',
    'Race an urgent shipment across the county or steal the cargo. Friends who meet you at delivery share the reward.',
  ],
]
export const cropNames = ['Corn', 'Pumpkins']
export const policies = ['Open trade', 'Harvest subsidy', 'Gold rush', 'Law and order']
export const tales = [
  'A wire cut clean',
  'Smoke over the ridge',
  'The last operator',
  'A voice on the line',
  'The vote at Liberty Hall',
]
export const suspects = ['Clay Mercer', 'Kit Stroud', 'Boone Pike']
export const dens = [wash, pine, canyon]
export const robbery = [pine, fort, relay]
export const license = ['farm', 'mine', 'sheriff', 'gang', 'saloon', 'bank', 'mayor']
export function settlement() {
  return {
    serial: 0,
    deeds: {},
    crops: [null, null, null, null],
    policy: 0,
    fund: 35,
    mill: 0,
    crew: 0,
    stock: 0,
    pantry: 0,
    grain: 0,
    reserve: 0,
    till: 0,
    vault: 0,
    election: null,
    nextVote: 0,
    school: false,
    freight: null,
    rest: [0, 0, 0],
    case: null,
    arrests: 0,
    robbery: null,
    raids: 0,
    chapter: 0,
    solution: '',
    nextShow: 0,
    nextCredit: 0,
  }
}
export function citizen() {
  return {
    cid: 0,
    path: -1,
    seed: 0,
    water: 0,
    basket: 0,
    harvests: 0,
    ingots: 0,
    shipments: 0,
    deputy: false,
    prisoners: 0,
    robberies: 0,
    loan: 0,
    deposit: 0,
    shows: 0,
    runs: 0,
  }
}
export const owns = (w, p, key) => !!p.cid && w.life.deeds[key]?.id === p.cid
export const isLaw = (w, p) => owns(w, p, 'sheriff') || p.deputy
export function titles(w, p) {
  const tags = license.map((key, i) => (owns(w, p, key) ? occupations[i][0] : '')).filter(Boolean)
  if (!owns(w, p, 'sheriff') && p.deputy) tags.push('Deputy')
  if (!owns(w, p, 'farm') && p.harvests) tags.push('Grower')
  if (!owns(w, p, 'mine') && p.shipments) tags.push('Prospector')
  if (!owns(w, p, 'gang') && p.robberies) tags.push('Crow')
  if (w.ranch) tags.push('Rancher')
  if (p.runs) tags.push('Freight rider')
  if (p.contracts) tags.push('Bounty hunter')
  return tags
}
export function cropStage(w, c) {
  return !c ? 0 : c.ready == null ? 1 : w.time >= c.ready ? 3 : 2
}
const actor = (w, type) => w.actors.find((n) => n.type === type && !n.down)
export function target(w, p, job = p.path) {
  const l = w.life,
    owned = (k) => owns(w, p, k)
  const task = (place, goal) => ({ x: place.x, z: place.z, name: place.name, goal })
  const i = l.crops.findIndex((c) => c?.id === p.cid)
  const c = l.crops[i]
  if (job === 0) {
    if (p.basket) return task(town[0], 'Deliver the harvest')
    if (c) {
      if (c.ready == null && !p.water) return task(pump, 'Fill your watering can')
      return task(
        fields[i],
        c.ready == null
          ? 'Water the plot'
          : c.ready <= w.time
            ? 'Harvest ' + cropNames[c.kind]
            : 'Growing · ' + Math.ceil(c.ready - w.time) + 's',
      )
    }
    if (!p.seed) return task(farm, 'Pick up seeds')
    return task(fields[l.crops.indexOf(null)] || farm, 'Sow a free plot')
  }
  if (job === 1) {
    if (p.ingots) return task(town[1], 'Deliver bullion')
    if (p.ore >= 2) return task(foundry, l.deeds.mine ? 'Smelt two nuggets' : 'Register the deed')
    if (owned('mine') && l.reserve) return task(assay, 'Collect royalties')
    if (l.stock >= 2 || (owned('mine') && !l.crew && p.cash >= 20))
      return task(assay, l.stock >= 2 ? 'Load mine cart' : 'Hire at claim office')
    if (l.crew && w.oreReady > 0)
      return task(
        assay,
        'Ore cart · ' +
          Math.ceil(((2 - l.stock) * 27) / l.crew / (l.solution === 'rail' ? 1.5 : 1)) +
          's',
      )
    return task(
      mine,
      w.oreReady ? 'Seam resets · ' + Math.ceil(w.oreReady) + 's' : 'Strike two nuggets',
    )
  }
  if (job === 2 || job === 9) {
    if (l.case?.captor === p.cid) return task(town[2], 'Book the prisoner')
    if (job === 2 && !isLaw(w, p)) return task(town[2], 'Take the deputy oath')
    const wanted = w.players.find((q) => l.robbery?.carrier === q.cid)
    if (wanted && job === 2) return task({ ...wanted, name: wanted.name }, 'Intercept · L within 5 m')
    const a = l.case
    if (a) {
      if (a.stage === 1) return task(dens[a.index], 'Search for tracks')
      if (a.stage === 2) {
        const enemy = actor(w, 'rustler')
        return enemy
          ? task({ ...enemy, name: suspects[a.index] + '’s crew' }, 'Defeat the guards')
          : task(a.site, 'Arrest ' + suspects[a.index])
      }
      return a.captor === p.cid ? task(town[2], 'Book the prisoner') : task(town[2], 'Await the trial')
    }
    if (w.bounty && (!p.contracts || job === 9))
      return task(town[2], 'New bounty · ' + Math.ceil(w.bounty) + 's')
    if (job === 2 && p.contracts) return task(town[2], 'Take a live warrant')
    if (w.bandits && actor(w, 'bandit')) return task(camp, 'Clear Red Bluff')
    return task(town[2], w.bandits ? 'Claim your bounty' : 'Take Red Bluff bounty')
  }
  if (job === 3) {
    const a = l.robbery
    if (!a) return task(hide, 'Ask Nell about payroll')
    if (a.carrier) return task(dock, 'Fence the payroll')
    return task(robbery[a.index], actor(w, 'guard') ? 'Defeat payroll guards' : 'Lift the strongbox')
  }
  if (job === 4)
    return task(
      town[3],
      !l.deeds.saloon ? 'Buy the Copper Star' : l.pantry ? 'Host a supper' : 'Stock the kitchen',
    )
  if (job === 5) return task(town[1], l.deeds.bank ? 'Manage accounts' : 'Buy the charter')
  if (job === 6)
    return task(
      hall,
      owned('mayor') ? 'Set county policy' : l.election ? 'Cast your ballot' : 'Stand for election',
    )
  if (job === 7) {
    const steps = [
      [relay, 'Inspect the wire'],
      [ridge, 'Read the signal'],
      [fort, actor(w, 'gunman') ? 'Free the operator' : 'Talk to Ruth'],
      [pine, 'Send Ruth’s warning'],
      [hall, 'Decide the line'],
      [l.solution === 'union' ? farm : foundry, 'See the outcome'],
    ]
    return task(...steps[l.chapter])
  }
  if (job === 10) {
    const run = l.freight
    if (run) {
      const o = wagons[run.i],
        sec = Math.max(0, Math.ceil(run.end - w.time))
      return task(o.to, (run.id === p.cid ? o.load : 'Rendezvous') + ' · ' + sec + 's')
    }
    const ranked = wagons.map((o, i) => ({ o, wait: Math.max(0, Math.ceil(l.rest[i] - w.time)) }))
    const next = ranked.sort((a, b) => a.wait - b.wait || dist(p, a.o) - dist(p, b.o))[0]
    return task(next.o, next.wait ? 'New cargo · ' + next.wait + 's' : 'Help a stranded driver')
  }
  if (job === 8) return task(ranch, 'Visit June')
  return task(town[0], 'Choose a career · C')
}

export const isHostile = (n) => ['guard', 'rustler', 'gunman'].includes(n.type)
export function crime(w, p, emit) {
  if (!isLaw(w, p)) return
  if (owns(w, p, 'sheriff')) delete w.life.deeds.sheriff
  p.deputy = false
  headline(w, 'A star surrendered', p.name + ' crossed the law and lost the badge.')
  emit({ to: '*', msg: p.name + ' lost the badge.' })
}
export function abandonCargo(w, p) {
  const l = w.life
  if (l.case?.captor === p.cid) {
    l.case.stage = 2
    l.case.captor = 0
  }
  if (l.robbery?.carrier === p.cid) l.robbery.carrier = 0
}
export function livingTick(w, dt, emit) {
  const l = w.life
  const run = l.freight
  if (run) {
    const driver = w.players.find((q) => q.cid === run.id)
    if (!driver || driver.hp <= 0 || w.time >= run.end) {
      l.freight = null
      l.rest[run.i] = w.time + 40
      emit({ to: '*', msg: 'The shipment was lost. Look for another wagon on the trails.' })
    } else if (dist(driver, wagons[run.i].to) < 5) {
      const o = wagons[run.i]
      for (const q of w.players) {
        if (q.down || dist(q, o.to) > 20) continue
        q.cash += q === driver ? o.pay : 20
        q.renown++
        q.runs++
      }
      l.freight = null
      l.rest[run.i] = w.time + 125
      if (run.i === 0) l.fund += 20
      if (run.i === 1) l.grain += 3
      if (run.i === 2) l.stock = Math.min(12, l.stock + 3)
      const bonus = [
        'The clinic fund got $20.',
        'Ada ordered three more crates.',
        'Three nuggets were recovered.',
      ][run.i]
      const msg =
        driver.name +
        ' delivered ' +
        o.load.toLowerCase() +
        ' for $' +
        o.pay +
        '. Riders nearby earned $20. ' +
        bonus
      headline(w, 'Just in time', msg)
      emit({ to: '*', msg, s: 'win' })
    }
  }
  if (l.crew) l.stock = Math.min(12, l.stock + (dt * l.crew * (l.solution === 'rail' ? 1.5 : 1)) / 27)
  if (l.election && w.time >= l.election.end) {
    const e = l.election
    let winner = { name: 'Judge Ward', score: 3, id: 0 }
    for (const a of e.candidates) {
      const score = Object.values(e.votes).filter((v) => v === a.id).length * 2 + Math.min(6, a.fame)
      if (score > winner.score) winner = { ...a, score }
    }
    if (winner.id) l.deeds.mayor = { name: winner.name, id: winner.id }
    else {
      delete l.deeds.mayor
      l.policy = 0
    }
    l.election = null
    l.nextVote = w.time + 220
    const msg = winner.name + ' won Liberty Hall with ' + winner.score + ' votes.'
    headline(w, 'Election returns', msg)
    emit({ to: '*', msg, s: 'win' })
  }
  for (const k of ['case', 'robbery']) {
    const a = l[k],
      id = a?.captor || a?.carrier
    if (!id) continue
    const p = w.players.find((q) => q.cid === id)
    if (!p || p.hp <= 0) abandonCargo(w, { cid: id })
  }
}
function spawn(w, type, site, count) {
  let i = 0
  for (const n of w.actors.filter((n) => n.type === type)) {
    const x = site.x + [-7, 8, 1, -11][i],
      z = site.z + [5, 4, 10, 9][i]
    Object.assign(n, { x, z, x0: x, z0: z, hp: 2, cd: 1.65, shot: 0, down: i < count ? 0 : 1 })
    i++
  }
}
// The host checks the current plot, prices and entitlement on each request.
export function worksite(w, p) {
  const l = w.life,
    near = (o, d = 4.8) => dist(o, p) < d
  if (l.case?.stage === 2 && near(l.case.site)) return l.case.site
  for (const o of fields) if (near(o, 3.9)) return o
  for (const o of [
    ...wagons,
    pump,
    assay,
    farm,
    foundry,
    fort,
    pine,
    hall,
    wash,
    ridge,
    dock,
    relay,
    canyon,
  ])
    if (near(o)) return o
  return null
}
export function workMenu(w, p, place) {
  const l = w.life,
    d = l.deeds,
    options = [],
    notes = []
  const add = (id, label, run) => options.push({ id, label, run })
  const own = (k) => owns(w, p, k)
  const track = (i) => {
    p.path = i
    p.trail = workId
  }
  const assign = (k, i) => {
    d[k] = { id: p.cid, name: p.name }
    track(i)
  }
  const announce = (title, text) => {
    headline(w, title, text)
    return text
  }
  const earn = (n, credit = 1) => {
    p.cash += n
    p.renown += credit
    l.fund += Math.ceil(n * 0.1)
  }
  const wait = (t) => Math.max(0, Math.ceil(t - w.time))
  const at = place
  const c = l.case,
    r = l.robbery
  if (wagons.includes(at)) {
    const i = wagons.indexOf(at)
    notes.push(at.story)
    if (l.freight)
      notes.push(
        'A shipment is already on the road. Track Freight rider to meet the courier at the destination.',
      )
    else if (wait(l.rest[i])) notes.push('Next shipment in ' + wait(l.rest[i]) + 's.')
    else {
      notes.push(
        'Ride within five metres of the destination before time runs out. Each friend within 20 m earns $20.',
      )
      add(80, 'Ride to ' + at.to.name + ' · ' + at.seconds + 's · $' + at.pay, () => {
        l.freight = { id: p.cid, i, end: w.time + at.seconds }
        track(10)
        return announce(
          'Express freight',
          p.name +
            ' is carrying ' +
            at.load.toLowerCase() +
            ' to ' +
            at.to.name +
            '. Meet the wagon delivery for $20.',
        )
      })
      add(81, 'Steal supplies · $30 · wanted', () => {
        l.rest[i] = w.time + 125
        crime(w, p, () => {})
        p.cash += 30
        p.renown -= 2
        p.heat = Math.max(p.heat, 45)
        return announce(
          'A highway robbery',
          p.name + ' robbed ' + at.name + ' and is wanted by the law.',
        )
      })
    }
  }
  if (at === farm) {
    notes.push(
      d.farm
        ? 'Each harvest supplies Dustwater and pays you at the store.'
        : 'Ada Bell • “The store shelves are bare. Bring the first crop to my counter and I’ll sign the whole place over.”',
      d.farm ? 'Owner · ' + d.farm.name : 'Deed available · first harvest delivered',
      'One plot per rider. Corn takes 28 seconds, pumpkins 48. Use the windpump after sowing.',
    )
    if (!l.crops.some((c) => c?.id === p.cid)) {
      for (const [i, name] of cropNames.entries())
        add(10 + i, name + ' seeds · free', () => {
          p.seed = i + 1
          track(0)
          return 'Ride to a plot south of the farmhouse.'
        })
    }
    if (own('farm') && !l.mill)
      add(12, 'Install irrigation · $65', () => {
        if (p.cash < 65) return 'You need $65.'
        p.cash -= 65
        l.mill = 1
        return 'Watering now takes care of itself.'
      })
  }
  if (at === pump) {
    notes.push('The windpump fills one watering can. Take it back to your plot.')
    add(13, 'Fill the can', () => {
      p.water = 1
      track(0)
      return 'Can filled.'
    })
  }
  if (fields.includes(at)) {
    const i = fields.indexOf(at),
      c = l.crops[i],
      stage = cropStage(w, c)
    if (!c) {
      notes.push('Fresh soil. Pick up seeds at Sunrise Farm to the north.')
      if (p.seed && !l.crops.some((c) => c?.id === p.cid))
        add(14, 'Sow ' + cropNames[p.seed - 1], () => {
          l.crops[i] = {
            id: p.cid,
            name: p.name,
            kind: p.seed - 1,
            ready: l.mill ? w.time + (p.seed === 1 ? 18 : 32) : null,
            planted: w.time,
          }
          p.seed = 0
          track(0)
          return l.mill ? 'Irrigation on.' : 'Fill your can at the windpump.'
        })
    } else {
      notes.push(
        c.name +
          ' · ' +
          cropNames[c.kind] +
          ' · ' +
          ['', 'Needs water', wait(c.ready) + 's to harvest', 'Ready to harvest'][stage],
      )
      if (c.id === p.cid) {
        if (stage === 1 && p.water)
          add(15, 'Water the furrows', () => {
            p.water = 0
            c.ready = w.time + (c.kind ? 48 : 28)
            track(0)
            return 'Watered. Time passes while riding.'
          })
        if (stage === 3)
          add(16, 'Pick the crop', () => {
            l.crops[i] = null
            p.basket += c.kind ? 6 : 4
            track(0)
            return 'Take your crates to the General Store.'
          })
      } else if (w.time - c.planted > 240 && !w.players.some((q) => q.cid === c.id))
        add(17, 'Clear abandoned plot', () => {
          l.crops[i] = null
          return 'Plot cleared.'
        })
    }
  }
  if (at === town[0] && p.basket) {
    const pay = p.basket * (12 + (l.policy === 1 ? 5 : 0) + (l.solution === 'union' ? 3 : 0))
    add(18, 'Deliver ' + p.basket + ' crates · $' + pay, () => {
      earn(pay)
      l.grain += p.basket
      p.basket = 0
      p.harvests++
      track(0)
      if (!d.farm) {
        assign('farm', 0)
        return announce('The fields are green', p.name + ' became town farmer and owns Sunrise Farm.')
      }
      if (!own('farm')) l.tillFarm = (l.tillFarm || 0) + 8
      return 'Produce sold to Ada for $' + pay + '.'
    })
  }
  if (at === farm && own('farm') && l.tillFarm)
    add(19, 'Collect leases · $' + l.tillFarm, () => {
      p.cash += l.tillFarm
      l.tillFarm = 0
      return 'Leases collected.'
    })
  if (at === foundry) {
    notes.push(
      'Inez Pike • “The railroad buys promises. I want two real nuggets from Silver Cut.”',
      d.mine
        ? 'Owner · ' + d.mine.name + ' · Any rider can smelt ore here.'
        : 'Bring two nuggets to take the mine deed.',
      'You have ' + p.ore + ' nuggets.',
    )
    if (p.ore >= 2 && !d.mine)
      add(20, 'File claim · 2 nuggets', () => {
        p.ore -= 2
        p.renown++
        assign('mine', 1)
        return announce(
          'New claim at Silver Cut',
          p.name + ' owns the mine. Hire a crew at the claim office.',
        )
      })
    if (p.ore >= 2 && d.mine)
      add(21, 'Smelt 2 nuggets into bullion', () => {
        p.ore -= 2
        p.ingots++
        track(1)
        return 'Deliver the bar to Dustwater Bank.'
      })
  }
  if (at === assay) {
    notes.push(
      d.mine
        ? 'Owner · ' + d.mine.name + ' · Crew ' + l.crew + '/3 · Ore ' + Math.floor(l.stock) + '/12'
        : 'Strike gold at the shaft west of here. Register two nuggets at Iron Creek for ownership.',
    )
    if (own('mine') && l.crew < 3) {
      const price = [20, 65, 110][l.crew]
      add(22, 'Hire miner · $' + price, () => {
        if (p.cash < price) return 'Short of cash? Smelt two nuggets and take the bar to the bank.'
        p.cash -= price
        l.crew++
        track(1)
        return 'Crew hired. Each miner produces a nugget every 27 seconds.'
      })
    }
    if (l.stock >= 2)
      add(23, 'Haul 2 nuggets to Iron Creek', () => {
        l.stock -= 2
        p.ore += 2
        track(1)
        return 'Loaded two nuggets.'
      })
    if (own('mine') && l.reserve)
      add(24, 'Collect royalties · $' + l.reserve, () => {
        p.cash += l.reserve
        l.reserve = 0
        return 'Royalties collected.'
      })
  }
  if (at === town[1] && p.ingots) {
    const value = l.policy === 2 ? 105 : 80
    add(25, 'Deliver gold bar · $' + value, () => {
      p.ingots--
      p.shipments++
      earn(value)
      l.reserve += 12
      if (d.bank) l.vault += 10
      track(1)
      return announce(
        'Gold on Main Street',
        p.name + ' delivered bullion. Silver Cut earned $12 in royalties.',
      )
    })
  }
  if (at === town[2]) {
    notes.push(
      d.sheriff
        ? 'Sheriff · ' + d.sheriff.name
        : 'Bell is retiring. The first deputy to finish Red Bluff and book a live fugitive takes the star.',
    )
    if (!isLaw(w, p) && !p.heat && !p.loot)
      add(30, 'Take the deputy oath', () => {
        p.deputy = true
        track(2)
        if (!p.contracts && !w.bounty) w.bandits = true
        if (!p.reserve) p.reserve = 18
        return p.contracts
          ? 'Deputy sworn. Take a warrant here.'
          : 'Deputy sworn. Clear Red Bluff and return to Bell.'
      })
    if (isLaw(w, p) && p.contracts && !c)
      add(31, 'Take warrant · ' + suspects[l.arrests % 3], () => {
        l.case = { stage: 1, index: l.arrests % 3 }
        track(2)
        return 'Search ' + dens[l.case.index].name + ' for tracks.'
      })
    if (c?.captor === p.cid)
      add(32, 'Book ' + suspects[c.index] + ' alive', () => {
        if (p.heat) return 'Settle your warrant first.'
        l.case = null
        l.arrests++
        p.prisoners++
        earn(l.policy === 3 ? 125 : 90, 2)
        if (!d.sheriff && p.deputy && p.contracts) {
          assign('sheriff', 2)
          return announce(
            'A new star',
            p.name + ' is the sheriff of Dustwater. Bell turns over the jail keys.',
          )
        }
        return announce('Trial by jury', p.name + ' brought in ' + suspects[c.index] + ' alive.')
      })
    if (own('sheriff')) {
      if (l.fund >= 15)
        add(33, 'Issue posse supplies · $15 public funds', () => {
          l.fund -= 15
          for (const q of w.players) {
            q.reserve += 12
            q.tonic++
          }
          return 'Each rider got 12 rounds and a tonic.'
        })
      add(34, 'Retire and open the office', () => {
        delete d.sheriff
        p.deputy = false
        return 'Another deputy can earn the star.'
      })
    }
  }
  if (c?.stage === 1 && at === dens[c.index]) {
    notes.push(
      'A dropped spur and fresh tracks point to the gang’s campsite. Take down the guards. The suspect will surrender.',
    )
    add(35, 'Follow the tracks', () => {
      c.site = { x: at.x + 27, z: at.z + 27, name: suspects[c.index] + '’s camp' }
      c.stage = 2
      spawn(w, 'rustler', c.site, Math.min(4, 1 + w.players.length))
      track(2)
      return 'Clear the camp, then approach the fugitive.'
    })
  }
  if (c?.stage === 2 && at === c.site) {
    if (actor(w, 'rustler')) notes.push('The gang still has guns on you. Defeat the guards first.')
    else {
      notes.push('“You have me. Take me back alive or take my money and tell Bell I slipped away.”')
      add(36, 'Arrest and escort to jail', () => {
        c.stage = 3
        c.captor = p.cid
        track(2)
        return 'Prisoner secured. Ride to the sheriff’s office.'
      })
      add(37, 'Take $120 bribe · lose badge', () => {
        l.arrests++
        l.case = null
        p.cash += 120
        p.renown -= 3
        crime(w, p, () => {})
        return announce('Fugitive slips away', p.name + ' returned with an empty pair of cuffs.')
      })
    }
  }
  if (at === hide) {
    notes.push(
      d.gang
        ? 'Gang leader · ' + d.gang.name + ' · The Crows need a new rider.'
        : 'Nell Crow • “We’ll make you captain if you can move a payroll box. You’ll lose any badge.”',
    )
    if (!r)
      add(40, 'Plan a payroll raid', () => {
        const index = l.raids % 3
        crime(w, p, () => {})
        track(3)
        l.robbery = { index, carrier: 0 }
        spawn(w, 'guard', robbery[index], Math.min(4, w.players.length + 1))
        return 'Break the guard at ' + robbery[index].name + '.'
      })
  }
  if (r && !r.carrier && at === robbery[r.index]) {
    notes.push(
      'Carrying the box lets a player sheriff or deputy arrest you with L from five metres away. A fall or arrest loses the box.',
    )
    if (actor(w, 'guard')) notes.push('Armed guards surround the strongbox.')
    else
      add(41, 'Steal payroll · become wanted', () => {
        crime(w, p, () => {})
        r.carrier = p.cid
        p.heat = 70
        p.renown -= 2
        track(3)
        const law = w.actors.filter((n) => n.type === 'law')
        law.forEach((n, i) => {
          n.x = p.x + 14 + i * 2
          n.z = p.z + 11
          n.down = 0
          n.hp = 2
          n.cd = 1.9
        })
        return 'The law is coming. Get to Blackwater.'
      })
  }
  if (at === dock && r?.carrier === p.cid)
    add(42, 'Fence payroll · $145', () => {
      l.raids++
      l.robbery = null
      p.cash += 145
      p.heat = 0
      p.robberies++
      if (!d.gang) assign('gang', 3)
      else if (!own('gang')) l.cut = (l.cut || 0) + 25
      return announce(
        'The Crows strike again',
        p.name + ' fenced the payroll. ' + d.gang.name + ' leads the gang.',
      )
    })
  if (at === hide && own('gang')) {
    if (l.cut)
      add(43, 'Collect gang cut · $' + l.cut, () => {
        p.cash += l.cut
        l.cut = 0
        return 'The Crows paid their dues.'
      })
    if (p.heat && !p.loot && !r?.carrier)
      add(44, 'Disappear into the gang', () => {
        p.heat = 0
        return 'The trail went cold.'
      })
  }
  if (at === town[1] || at === town[3]) {
    const bank = at === town[1],
      key = bank ? 'bank' : 'saloon',
      price = bank ? 180 : 90
    notes.push(d[key] ? 'Proprietor · ' + d[key].name : 'For sale · $' + price)
    if (!d[key])
      add(bank ? 51 : 50, bank ? 'Buy bank charter · $180' : 'Buy saloon · $90', () => {
        if (p.cash < price || p.heat) return 'You need $' + price + ' and a clean record.'
        p.cash -= price
        assign(key, bank ? 5 : 4)
        l.fund += 20
        return announce('New proprietor', p.name + ' bought the ' + at.name + '.')
      })
    if (bank) {
      notes.push(
        'Your savings $' +
          p.deposit +
          ' · Loan due $' +
          p.loan +
          '. Deposits are insured. A bank robbery can cost the owner up to $40 of profits.',
      )
      if (p.cash >= 25)
        add(52, 'Deposit $25', () => {
          p.cash -= 25
          p.deposit += 25
          return 'Deposit secured.'
        })
      if (p.deposit)
        add(53, 'Withdraw savings · $' + p.deposit, () => {
          p.cash += p.deposit
          p.deposit = 0
          return 'Savings withdrawn.'
        })
      if (!p.loan && !p.heat)
        add(54, 'Borrow $60 · repay $70', () => {
          p.loan = 70
          p.cash += 60
          return 'Loan recorded. Return here to repay it.'
        })
      if (p.loan)
        add(55, 'Settle loan · $70', () => {
          if (p.cash < 70) return 'You need $70.'
          p.loan = 0
          p.cash -= 70
          p.renown++
          if (d.bank) l.vault += 10
          return 'Loan repaid. Standing improved.'
        })
      if (own('bank')) {
        notes.push('Bank profit $' + l.vault + ' · Earn $10 per settled loan or gold bar.')
        if (l.vault)
          add(56, 'Draw profits · $' + l.vault, () => {
            p.cash += l.vault
            l.vault = 0
            return 'Profits collected.'
          })
        if (w.time >= l.nextCredit)
          add(57, 'Finance a mine shipment · $35', () => {
            if (p.cash < 35) return 'You need $35.'
            p.cash -= 35
            l.stock = Math.min(12, l.stock + 4)
            l.nextCredit = w.time + 60
            return 'Four nuggets ready to haul at the claim office.'
          })
      }
    } else if (d.saloon) {
      notes.push(
        'Kitchen · ' +
          l.pantry +
          ' suppers. Store · ' +
          l.grain +
          ' crates. ' +
          (wait(l.nextShow) ? 'Next seating in ' + wait(l.nextShow) + 's.' : 'Tables open.'),
      )
      if (own('saloon')) {
        const cost = l.grain ? 6 : 18
        add(58, 'Stock two suppers · $' + cost, () => {
          if (p.cash < cost) return 'Short of cash.'
          p.cash -= cost
          if (l.grain) l.grain--
          l.pantry += 2
          return 'The kitchen is ready.'
        })
        if (l.till)
          add(59, 'Collect house receipts · $' + l.till, () => {
            p.cash += l.till
            l.till = 0
            return 'Till emptied.'
          })
      }
      if (l.pantry && !wait(l.nextShow))
        add(60, 'Host supper · $15 wages', () => {
          l.pantry--
          l.nextShow = w.time + 40
          l.till += 20
          earn(15)
          p.shows++
          for (const q of w.players) if (dist(q, at) < 15) q.hp = 100
          return announce(
            'Full house',
            p.name + ' hosted a supper. Everyone nearby recovered their health.',
          )
        })
    }
  }
  if (at === hall) {
    notes.push(
      'County treasury $' +
        l.fund +
        ' · ' +
        policies[l.policy] +
        ' · ' +
        (d.mayor ? 'Mayor ' + d.mayor.name : 'Judge Ward holds office.'),
    )
    if (l.election || !wait(l.nextVote)) {
      notes.push(
        'Ward has 3 votes. Candidates bring up to 6 votes from standing. Each rider can cast 2 more for a single candidate. Ward wins a tie at 3. Higher ties go to the first entrant.',
      )
      if (!l.election?.candidates.some((a) => a.id === p.cid))
        add(61, 'Run for mayor · 3 standing', () => {
          if (p.renown < 3 || p.heat) return 'Earn 3 standing and lose the law first.'
          l.election ??= { end: w.time + 50, votes: {}, candidates: [] }
          l.election.candidates.push({ name: p.name, id: p.cid, fame: p.renown })
          track(6)
          return 'Polls open. Press C to vote. Time runs while riding.'
        })
    } else notes.push('Next election in ' + wait(l.nextVote) + 's.')
    if (own('mayor')) {
      for (let i = 0; i < 4; i++)
        if (i !== l.policy)
          add(
            62 + i,
            policies[i] + [' · reset', ' · +$5 per crate', ' · +$25 per bar', ' · +$35 per arrest'][i],
            () => {
              l.policy = i
              return announce('New county ordinance', p.name + ' enacted ' + policies[i] + '.')
            },
          )
      if (!l.school)
        add(66, 'Build a clinic · $80 public funds', () => {
          if (l.fund < 80) return 'Fill the treasury with trade or arrests.'
          l.fund -= 80
          l.school = true
          return announce('A new clinic', 'Liberty Hall now offers free care.')
        })
    }
    if (l.school)
      add(67, 'Visit the clinic', () => {
        p.hp = 100
        p.energy = 100
        return 'All patched up.'
      })
  }
  if (l.chapter === 0 && at === relay) {
    notes.push(
      'A strip of punched paper hangs from the broken wire. “They took Ruth. Look for the mirror on Eagle Ridge.”',
    )
    add(70, 'Pocket the message', () => {
      l.chapter = 1
      track(7)
      return 'Find the signal on Eagle Ridge.'
    })
  } else if (l.chapter === 1 && at === ridge) {
    notes.push(
      'Three flashes, a pause, three more. The light comes from Fort Mercy. Through the station glass you spot a woman bound to a chair.',
    )
    add(71, 'Signal back and ride to the fort', () => {
      l.chapter = 2
      spawn(w, 'gunman', fort, Math.min(4, 2 + w.players.length))
      track(7)
      return 'Rescue Ruth from Fort Mercy.'
    })
  } else if (l.chapter === 2 && at === fort) {
    if (actor(w, 'gunman'))
      notes.push('The railroad’s hired hands have the fort surrounded. Finish the fight.')
    else {
      notes.push(
        'Ruth • “Ward offered me my life if I’d swear the railroad owns this wire. My father built it. There’s a copy of his contract at Pine Crossing.”',
      )
      add(72, 'Free Ruth and take her key', () => {
        l.chapter = 3
        earn(45)
        track(7)
        return 'Unlock the telegraph at Pine Crossing.'
      })
    }
  } else if (l.chapter === 3 && at === pine) {
    notes.push(
      'The deed reads “Held in trust until the first public vote.” Ward will buy silence. Ruth has just enough wire left for a single telegram.',
    )
    add(73, 'Send the contract to Liberty Hall', () => {
      l.chapter = 4
      track(7)
      return announce(
        'The wire is live',
        'Judge Ward must answer for the missing telegraph operator at Liberty Hall.',
      )
    })
  } else if (l.chapter === 4 && at === hall) {
    notes.push(
      'Ruth • “A public line gets the farmers city prices. A railroad line puts a second shift in the mine. Whoever signs decides for the whole county, permanently.”',
    )
    for (let i = 0; i < 2; i++)
      add(
        74 + i,
        i ? 'Sign with Ward · mine +50% · $180 each' : 'Give Ruth the wire · +$3 per crate · $90 each',
        () => {
          l.chapter = 5
          l.solution = i ? 'rail' : 'union'
          for (const q of w.players) {
            q.cash += i ? 180 : 90
            q.renown += i ? -2 : 3
          }
          return announce(
            'The Copper Line',
            i
              ? 'Ward’s second shift starts tonight. Ruth leaves town.'
              : 'Ruth opened the line. The first order is for Sunrise Farm.',
          )
        },
      )
  } else if (l.chapter === 5 && (at === foundry || at === farm))
    notes.push(
      l.solution === 'rail'
        ? 'Ward owns the wire. Silver Cut produces 50% faster.'
        : 'Ruth sends market prices every dawn. Crops earn $3 more per crate.',
    )
  return { notes, options }
}

export function livingAction(w, p, key, id, emit) {
  const l = w.life,
    say = (msg) => emit({ msg, to: p.id })
  if (key === 'arrest') {
    const fugitive = w.players.find((q) => q.cid === l.robbery?.carrier)
    if (
      !isLaw(w, p) ||
      p.heat ||
      !fugitive ||
      fugitive === p ||
      dist(fugitive, p) > 5 ||
      !clear(p, fugitive)
    ) {
      say('A deputy can stop a payroll thief within five metres in clear sight.')
      return true
    }
    fugitive.heat = 0
    l.raids++
    l.robbery = null
    p.cash += 70
    p.renown += 2
    l.fund += 25
    fugitive.x = -10
    fugitive.z = -7
    fugitive.mounted = false
    fugitive.horse = { x: -2.4, z: -6, a: 0 }
    fugitive.lastX = -10
    fugitive.lastZ = -7
    fugitive.air = 0
    const msg = p.name + ' recovered the payroll and brought ' + fugitive.name + ' in for trial.'
    headline(w, 'The payroll is safe', msg)
    emit({ to: '*', s: 'win', msg })
    return true
  }
  if (key === 'path') {
    if (!Number.isInteger(id) || !occupations[id]) return true
    p.path = id
    p.trail = workId
    if (id === 8) p.trail = 11
    say(target(w, p).goal + ' · ' + target(w, p).name)
    return true
  }
  if (key === 'ballot') {
    if (l.election?.candidates.some((a) => a.id === id)) {
      l.election.votes[p.cid] = id
      say('Your vote has been recorded.')
    }
    return true
  }
  if (key === 'gift') {
    const q = w.players.find((q) => q.slot === id && q !== p)
    if (q && dist(p, q) < 10 && p.cash >= 10) {
      p.cash -= 10
      q.cash += 10
      emit({ msg: p.name + ' gave ' + q.name + ' $10.', to: '*' })
    } else say('Bring $10 and stand within ten metres.')
    return true
  }
  if (key !== 'work') return false
  if (l.robbery?.carrier === p.cid && id !== 42) {
    say('Deliver the payroll to Blackwater first.')
    return true
  }
  if (w.heist?.id === p.id || p.loot) {
    say('Finish the bank job first.')
    return true
  }
  const spot =
    worksite(w, p) ||
    (!p.mounted && town.find((o) => dist(o, p) < 2.95)) ||
    (dist(p, hide) < 4.8 ? hide : null)
  if (!spot) return true
  const option = workMenu(w, p, spot).options.find((o) => o.id === id)
  if (!option) {
    say('The offer has changed. Check again.')
    return true
  }
  const before = w.news[0],
    msg = option.run()
  emit({ msg, to: before !== w.news[0] ? '*' : p.id, s: 'buy' })
  return true
}
