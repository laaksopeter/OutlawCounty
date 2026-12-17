# Outlaw County

[Ride into Dustwater](https://laaksopeter.github.io/OutlawCounty/) · First playable build · Desktop · 1–4 riders

Outlaw County is a third-person Western sandbox built with Three.js. Ride from town into the desert, make an honest dollar, or take the bank's money and try to outrun the law.

## Your first ride

- Choose **Settings** to enter a name, choose a shirt and set graphics quality. Choose **Ride solo** to start. Click the street to capture your mouse.
- For a bank job, head down Main Street to the bank on the right. Dismount, enter through the middle of the porch, and press **E** near the counter. Crack the vault and stay inside for four seconds. Get back on Main Street, whistle, mount up and gallop north past the last buildings. Follow the gold diamond east to Coyote Hollow. Press **E** near the campfire to collect $125. Each other rider gets $45.
- For a bounty, visit the sheriff's office. Take down the three bandits at Red Bluff and return for $60 per rider.
- For quick cash, take a delivery at the post office or hunt deer in Pronghorn Flats. The general store buys pelts for $12. The gunsmith sells a stronger revolver and the stable sells a racing saddle.

## Controls

| Action | Input |
| --- | --- |
| Move and sprint or gallop | WASD and Shift |
| Look and zoom | Mouse or arrow keys, scroll wheel |
| Interact, mount, dismount or stash | E |
| Call your horse outdoors | H |
| Aim | Hold right mouse or toggle F |
| Fire | Left mouse with cursor captured, or Space |
| Reload and use tonic | R and Q |
| Map and waypoints | M |
| Menu | P or Escape |

## Riding together

Choose **Play with friends** and **Host a ride**. Share the six-character code privately. Up to three friends can enter the code and choose **Join ride**. Posse colors follow join order. The host browser runs the simulation. Keep that tab active. Opening a menu in multiplayer leaves the game running. Friendly fire is disabled.

This prototype uses PeerJS public signaling and WebRTC, including its default network traversal services. Connecting peers may learn one another's network addresses. Only share codes with friends. Some networks block these connections. Closing the host ends the session. There are no accounts, cloud saves, dedicated servers, host migration or protection against cheating.

## Saves and scope

Solo and the host use the same browser-local character save. Cash, equipment, supplies, position and completed job counts persist. Quitting while wanted costs up to $15 and forfeits unstashed money. Guest progress, town activity, timers and active jobs reset when the room closes. The county is one hand-built town and a surrounding region with a map boundary. The opening illustration is concept artwork. Gameplay uses original procedural 3D geometry, pixel textures and real-time lighting.

## Development

Use a current Node.js installation with npm. From the repository root run `npm ci`, `npm test`, then `npm run build`. Serve the root with `python3 -m http.server 8000` and open [localhost](http://localhost:8000/). The game requires WebGL 2. Choose Low in Settings to reduce graphics load.

GitHub Pages serves the root of `main`. Commit the regenerated `docs/game.js`, `docs/game.css` and `docs/NOTICE.txt` with source changes. The title artwork lives in `docs/dustwater.webp`. No build step runs on the production server.

- `src/sim.js` contains movement, collision, AI, interactions, jobs and the economy.
- `src/art.js`, `src/world.js`, `src/models.js` and `src/view.js` build and render the county.
- `src/posse.js` handles rooms and replication. The optional `?localtest` query on localhost uses a development PeerServer listening on port 9131 at `/peer`.
- `src/game.js` controls input, UI, sound and browser saves.
- `test/sim.test.js` exercises the simulation. See [third-party notices](docs/NOTICE.txt) for bundled dependencies and fonts.

