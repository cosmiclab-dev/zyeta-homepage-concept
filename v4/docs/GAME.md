# Worth the commute: the game

Version 4, second edition. It lives in `v4/play/`. The first ride stays in `v4/`, and versions 1 to 3 stay in their own places. Read it in five minutes.

## The idea
The city starts half asleep. You drive an auto-rickshaw. Each person you bring to a place worth coming to wakes a part of the city: sun reaches the street, shutters roll up, windows light, a new instrument joins the music.

There is no timer, score, damage or way to lose. The city keeps your progress for you.

## One loop, about four minutes
After the first passenger, others wait around every woken district. Each trip earns the auto something small, such as a new horn tune.

1. **Notice.** Someone at the kerb waves. A marigold ring marks the road beside them.
2. **Pick up.** Roll into the ring and slow down. They climb in on their own.
3. **Ride.** A small arrow on the auto's roof turns towards the office. Take any road. Puddles, ramps and pigeons are on the way.
4. **Drop.** Slow down at the office's ring. The passenger gets off and the camera follows them inside.
5. **Play.** One toy, 30 to 60 seconds, taken from the real floor.
6. **Look.** The real photographs of that project, with its facts and a link to its page.
7. **Win.** You keep one piece of that office, and the district wakes up around you.

## The map
One city in two halves, about 700 metres end to end. You can see the next place from the last one.

| District | Built around | What gives it away | Piece you win |
|---|---|---|---|
| **The garage**, Bengaluru | Zyeta's Bengaluru studio, Ashok Nagar | Start here. Paint, stickers and horn tunes | none |
| **The playground quarter**, Bengaluru | 7-Eleven, the first | Snack toss | Stretch the slingshot and throw each order to the person who asked, through the ring swings if you dare. Three rounds: people waiting, people riding the swings, then coffee for everyone. Friends in the room see each other's score as they play |
| 7-Eleven, the second | Neon run | Drive the red Mustang down a tunnel of neon, collect drinks, spend them on nitro |
| IFF | Scent lines | Sweep the air so each scent reaches the ring of its colour; some rings want a blend |
| LinkedIn | Untangle | Drag the lanterns until no threads cross, and the network rises to join the canopy |
| TDCX | Every call | Run the floor, answer before they ring out, take some callers to a colleague; the brick mural paints itself |

Each is played in the room itself, with a finger, the mouse or the keys, and each grows harder as it goes. Nobody can lose. The parts they share are in `src/games.js`; each game is one file in `src/play/`. The first game anyone finishes wakes the city. Best scores are kept in the browser. `build/bots.js` plays all five through the same pointer a visitor uses, once well and once as a newcomer, to check that the stars are fair.

## Driving together

Up to eight people share a street. One opens a room and sends the link; nobody else can join, and rooms are not listed. `src/net.js` (loaded only when needed) uses Trystero: browsers connect directly by WebRTC, and public Nostr relays only introduce them, locked with the code in the link. There is no server of ours, and nothing is stored.

- You see each other's autos, names and paint, hear horns, write, and hold T (or the button) to talk. The microphone is asked for on first use and is off whenever the button is up. Anyone can be muted.
- A race goes once round the block to the slide. Game scores show to everyone, and results list the whole room.
- Friends' autos push each other softly and never as solid bodies: two in one spot used to throw one into the sky.
- Limits: no relay server for strict company networks, so some offices may not connect. People in a room could see each other's network address; the room dialog says so.
- Test: `node build/test.js URL together` (needs the internet, so it is not part of `ship.sh`).

## The streets around the offices

Each office stands in a real street front, made by the same building maker as the first street (`fronts()` and `over()` in `blender/district.py`). LinkedIn: pale walls, pink trees and a lotus pool. The second 7-Eleven: a market with fruit carts and string lights. IFF: balconies, palms and planted boxes. TDCX: old brick, a book stall and a cart. The rows along both side roads used to face away from the road; they now face it, with shops, balconies and signs.

The city comes in two files. `city_a` holds the first street and is all the first screen needs; `city_b` follows as soon as that is showing, with the light for when the city wakes. A link to a stop, or a choice from the menu, waits for both. Someone who has already woken the city only gets the light they will see.

After changing `district.py`: `build`, then `bake` for each of awake, asleep, night and cloudy (3072 pixels, 20 samples), then `export`, `covered.py`, `encode.py` for each, and `pack.sh OUT city_a city_b shutters`.

## Driving, measured

`build/measure.mjs` drives the auto with no pictures and prints how it moves; `build/drive.test.mjs` fails the release if it drifts. The figures follow a loaded three-wheeler: about 540 kg with two people, 2 m between the axles.

| | Before | Now |
|---|---|---|
| Standing | nose 1.2 degrees down | level, and still to a tenth of a millimetre |
| 0 to 30 km/h | 2.0 s | 3.6 s |
| Braking from 30 km/h | 4.8 m | 6.6 m |
| Tightest circle | 9.1 m | 5.8 m (listed for the Bajaj RE: 5.76 m) |
| Steering to full lock | 0.17 s | 0.42 s |

A wheel is felt along its round edge, so kerbs are climbed, not jumped. Grip is shared between turning, pulling and stopping, and is lower in rain and on the park's soft ground. Other autos and friends are pushed and spun when hit; nobody is a wall. `SPECS` in `src/drive.js` holds one entry for each vehicle. Physics takes the same steps at any frame rate.

## Beside the road

`src/map.js` draws the map from the city's own data. The weather button offers Bengaluru as it is, sunny, cloudy and rain; day and night are a separate switch, so a rainy night is possible. The new light is fetched first, then light, sky, rain and wet road change together over 1.8 seconds. In a room the latest choice is everyone's, and someone who arrives takes the room's.

## The two owners' cars

Everyone drives the auto. Two cars belong to two people: a BMW X3 for Amit Prakash and a Tesla Model S for Shilpa Revankar (`blender/cars.py`, `src/motor.js`, `SPECS` in `src/drive.js`). They have the published sizes, wheelbases and weights, four sprung wheels and their own sound; the Tesla is almost silent. Top speed is held to what these streets can take, and the wheels turn a little further than on the real cars. Plates carry the first name in plain letters; no maker's badge is modelled. The colour is one line for each in `src/owners.js`.

A private link ending in `#key=` opens a car. The browser checks it, removes it from the address bar and remembers it on that device; the owner can also take the auto, or remove the car from the device. Only the public half of each key is in the code. In a shared room the owner's browser signs the fingerprints of its encrypted connection to each person, and each person's browser checks that before it shows the car, so a copied proof is worth nothing. Limit: someone could change their own copy of the page to draw a car for themselves, but nobody else would see it.

**A lost or leaked link:** `node build/keys.mjs x3 /a/private/folder` (or `models`), then release. The old link stops working. Links are never written into the project.
