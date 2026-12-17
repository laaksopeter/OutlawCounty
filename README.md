# Outlaw County · Land & Law

[Play on GitHub Pages](https://laaksopeter.github.io/OutlawCounty/) · 1–4 players · Desktop keyboard and mouse · WebGL 2

Settle in Dustwater alone or with up to three friends. The county spans 760 metres each way. You can start work, take a payroll job, run for office or follow either investigation right away.

## Your first day

Choose **Choose a career** on the title screen to open the current solo county, or **Play with friends** to host or join a room. In either mode, press **C** to choose a trail or check who owns a property. Follow the gold marker. Press **E** to interact. At a Dustwater shop, press **H** to dismount, then walk through the middle of the porch to the counter.

| Career | How to get started | What changes |
| --- | --- | --- |
| Town farmer | Take free seeds from Sunrise Farm. Sow one plot, fill the can at the windpump, water, harvest and deliver to the General Store. | The first delivery wins the deed. Buy irrigation and collect $8 per delivery by another grower. Crops supply the saloon. |
| Mine owner | At Silver Cut hit at least two marks with Space. Bring two nuggets to Iron Creek to file the first claim. | Hire up to three miners at the claim office east of the shaft. Anyone can haul two nuggets, smelt them at Iron Creek and deliver a bar to the bank. Each bar earns $12 for the mine. |
| Sheriff | Take Bell’s oath, clear Red Bluff, collect the bounty and ask for a live warrant. Find tracks, defeat the guards, arrest the suspect and return to book them. | The first qualified deputy earns the star. Issue supplies from public funds, intercept payroll thieves or retire. Crime costs you your badge. |
| Gang leader | Plan a raid at Coyote Hollow, fight the payroll guards, take the box and escape to Blackwater. | The first successful fence earns leadership. Player officers can stop a payroll carrier with **L** within five metres and clear sight. |
| Saloon keeper or banker | Buy the Copper Star for $90 or the bank charter for $180. | Stock the kitchen, host suppers, finance shipments or collect profits from loans and bullion. A vault robbery costs the bank up to $40 in profits. |
| Mayor | Earn three standing, enter at Liberty Hall and vote with **C**. The polls close after 50 seconds of play. | Change farm, bullion or arrest rewards and use the treasury to open a clinic. |
| Freight rider | Find a stranded wagon at a teal dot or follow the Freight rider trail. Take the cargo to its destination in time. | Medicine adds to the treasury, wire brings supplies to the store and pump parts recover ore. Other riders within 20 m at delivery earn $20 each. |

The farm and mine have one deed each per county. Other players can still farm or ship gold. Every rider may hold multiple roles. Juniper Ranch remains a shared investment. Job timers advance during play, pause in solo menus and stop when the host closes the county.

## The Copper Line

Choose **C → The Copper Line**. Start at West Relay, follow the mirror to Eagle Ridge, and free the telegraph operator at Fort Mercy. At Pine Crossing match the dots and dashes to transmit her evidence. The first rider to sign at Liberty Hall makes a permanent choice for everyone. A public line adds $3 per crate. A railroad deal speeds hired miners by 50%.

## The Last Deed

Silas Rook is buying up Dustwater’s only spring with forged deeds. Ride out alone or bring a posse. The three leads can be tackled in any order, even by different people. Find the truth, survive Boot Hill and decide who gets the water. The county stays open for free play after the ending.

Press **J** to track a lead. In **Settings** you can name your rider, adjust aim assist and audio or choose a graphics preset.

| Evidence | One route | Another route |
| --- | --- | --- |
| Forged signature | Accept Sheriff Bell’s bounty, clear Red Bluff and return for payment. | Crack the bank vault, hold for four seconds and stash the loot at the Coyote Hollow campfire. |
| Survey | Ride close to each of June’s three strays and lead them to the south gate at Juniper Ranch. Return for pay. | Strike two of three marks at Silver Cut. Sell your nuggets at the general store when the price is right. |
| Manifest | Guard the blue mail coach from South Station to Pronghorn Flats. Keep within 28 m and repair it during ambushes. | Call the train from the station telegraph, approach the green car while it is stopped and lift the dispatch. |

The ending is permanent for the **whole county**. Agree on a route with your posse before anyone signs. A public deed rewards deputies with higher bounties. A private sale pays more up front and increases the value of stolen dispatches.

## Off the main trail

- Set **M → Willow Springs** and ride west from the south end of Main Street. Press **E** by the wooden platform to drink. Water restores health and stamina. It stays free under the public deed and costs $5 after a private sale.
- Follow wagon tracks under a moving sun, cross the creek by the falls and ride back by lantern light. Press **V** for an unobstructed view. A hit or a duel brings the interface back.
- Hunt deer, trade pelts, deliver mail and read about your exploits in the Dustwater Gazette.
- Play $5 blackjack or test your draw against Dutch at the saloon. Challenge another rider from the Posse tab of the journal. All currency is fictional.
- Upgrade to a heavy revolver or racing saddle. Buy Juniper Ranch, build the barn and raise a windmill. The ranch earns up to $100 between collections while the county is running.
- Check **Journal → Saddlebags** for reputation, supplies, equipment, earnings and activity tallies.

## Controls

| Action | Input |
| --- | --- |
| Move, run or gallop | WASD, hold Shift |
| Look and zoom | Click the game to capture the mouse, or use the arrow keys. Scroll to zoom. |
| Interact, mount, stash, repair or revive | E |
| Call, mount or dismount your horse | H |
| Jump, time a strike or draw in a duel | Space |
| Aim | Hold right mouse or toggle F |
| Fire | Left mouse with cursor captured, or 1 |
| Reload or use a tonic | R or Q |
| Careers and voting | C |
| Arrest a payroll carrier | L |
| Journal, Gazette or map | J, N or M |
| Accept or decline a duel | Y or N |
| Hide or restore the HUD | V |
| Menu | P or Escape |

## Riding together and saving

Choose **Play with friends → Host a ride** and share the six-character room code privately. You can also copy an invite link from **J → Posse**. Up to three guests can join. Each player needs a separate browser profile. Friendly fire is off. Get close to a fallen teammate and press **E** within 18 seconds to lift them back up.

The host runs the world. Keep that tab open and active. Solo pauses in menus. In multiplayer the world keeps moving. Rooms use PeerJS public signaling and WebRTC. Peers may learn each other’s network addresses. Play with people you trust. Some networks block connections. There is no dedicated server, host migration or anti-cheat.

The three save slots live in the host’s browser. Returning guests need the same browser profile and the same host county to recover their rider. The host keeps the 24 most recent guest records per county. Changing computers, using a private window or clearing site data can lose progress. A first-build save is read into County 1 and kept as a separate backup. Use **Saves** on the title screen to select a different county or explicitly restart the selected slot.

Progress saves automatically during play and on exit. Falling without rescue or leaving while wanted costs up to $15 and forfeits unstashed money. Story discoveries, equipment, ranch, cattle, coach, job cooldowns and the showdown persist. Duels and the live robbery countdown end when a room closes.

## Development

Run `npm ci`, `npm test` and `npm run build`. Serve the root using `python3 -m http.server 8000` and open [localhost](http://localhost:8000/).

GitHub Pages serves the root of `main`. Commit generated `docs/game.js`, `docs/game.css` and `docs/NOTICE.txt` with source changes. The title illustration is `docs/dustwater.webp`. The game uses `docs/materials.webp` and `docs/sky.webp` for surface detail and the sunset. Gameplay uses real-time Three.js geometry, pixel textures and lighting in one bounded, hand-built county.

- `src/sim.js`, `src/geo.js` and `src/nav.js` handle movement, line of sight, collisions, combat and navigation.
- `src/county.js` and `src/coach.js` handle jobs, story, rewards and saved world state.
- `src/living.js` handles roles, ownership, elections, shipments, the second investigation and warrants. `src/territory.js` renders the outer county, crops and property signs.
- `src/art.js`, `src/world.js`, `src/frontier.js`, `src/models.js` and `src/view.js` build and render Dustwater, its inhabitants and the map.
- `src/daylight.js` and `src/lamps.js` handle moving light and lanterns. `src/springs.js`, `src/motion.js`, `src/street.js` and `src/wilds.js` add scenery and environmental animation.
- `src/posse.js` handles rooms and replication. On localhost, `?localtest` points at a development PeerServer on port 9131 at `/peer`.
- `src/game.js`, `src/menus.js` and `src/style.css` handle input, menus, audio and local saves.
- [Simulation tests](test/) cover both endings, job interactions, rescue, movement and persistence. See [third-party notices](docs/NOTICE.txt) for bundled dependencies and fonts.
