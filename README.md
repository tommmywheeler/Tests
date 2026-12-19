# The Last Expedition (v2.79)

## v2.79 — The new map: 30 × 30 km, made offline and baked in
- The world is the new map from tools/landform-proto.cjs (eroded terrain, rivers, designed lakes, biomes), baked
  into js/landdata.js at 75 m a cell. The game adds finer relief, finds its own rivers and lakes, and draws the
  beaches along its own coast. The atlas builds faster than before (about 9 s headless), on a larger map.
- The land: an irregular continent with fjords and islands. The deep, snowy ranges cover the north, the
  rainforest the south, and the temperate country lies between. The Three Fingers is three sheer spires, the
  west one 1394 m high with the lookout on top.
- The start valley sits in a block of fells raised to meet its rims, and the main river runs round their west
  side: from Hollowmere it runs nearly flat for 10.6 km north to a landing at the foot of the mountains, with a
  gorge of falls above.
- New biome: the snowy forest (snow-laden spruce and fir round and below the snow; reindeer, wolves, lynx,
  wolverines). The snowfields and the snowy forest are white whatever their height; the snow line is the bake's
  (about 430 m on the front ranges, 270 m deep in the north). No bare-rock mountain biome.
- Lakes only where the map designs them (37), never on the main river or any big river.
- The summit path was re-planned for the new peak: from Frostgate on the tarn's shore in the cirque below, about
  3 km of switchbacks and 1000 m of climb to Halvard's door.
- Re-sited: Cragfold in the highlands, Emberwood in the autumn woods, Gullhaven on the east coast, Reedmere by a
  lake in the south-west, Millbrook on a river in the western plains. The great tepui has a rock ramp (a broad
  buttress) on its north-east side, with Yawari Camp at its foot. Other places find their own ground as before.
- Checks: expedition-check's goat-cliff and grizzly tests look for their ground on the new map; landscape-check
  loads the summit path and copes without a single big falls.


## v2.78 — Hit markers
- When an arrow or blade lands, a small cross flashes over the crosshair: yellow for a hit, red (and a
  little bigger) for a kill. Birds brought down count as kills.

## v2.77 — The big map: a continent four times the size
- The world is now 20 × 20 km (it was 10 × 10), with about 3½ times the land. The old island is the middle of
  it and keeps its places and coordinates; the land runs on north and south.
- The north: four rows of mountains one behind another, about 3–4 km deep, with long lake-filled valleys
  between them, draining east and west, and gaps cut through each row. Beyond them, tundra to a northern coast.
- The Three Fingers Lookout has moved 2.2 km north, onto the third row, deep in the ranges. Frostgate now
  stands by the lake below it, and a new mountain path (about 2 km, 440 m of climb) runs from Frostgate to
  Halvard's door. The Pale King's ice is searched for round the new lookout.
- The south: the old wetlands are now the floor of a broad lowland running east to the sea. Beyond it the land
  rises into the jungle: rainforest on the outskirts, then the deep selva (a new biome, denser, with more of the
  giant trees and no clearings), with five tepuis (sheer-walled table mountains) standing out of it.
- New southern biomes, after South America: the deep selva; tepui tops (black rock, wet heath, pitcher plants);
  a cordillera down the south-west with a great snow-capped volcano, cloud forest on its slopes and páramo
  above (golden tussock grass and frailejones); a high desert in its rain shadow with cardón cacti and a
  white salt flat; and mangroves along the southern shores. Each has its own animals and a viewpoint.
- Rivers: wherever a river drops ten metres or more in a short run it now goes over a fall: a lip, a curtain of
  water, foam, a little mist and rock on either side (about 220 of them). Any river with a noticeable fall is
  rocky, from a few stones on a gentle run to a bed of boulders on steep ones.
- New quests in the deep jungle, from Inês at Tamarind Landing: find the naturalist Luzia Ferraz's camp
  (Yawari Camp) in the selva, climb the great tepui by its rock ramp (the one way up), and deal with the
  anaconda in the river below the camp.
- The Gullhaven coast is kept as a sound running in from the east.


## v2.76 — Polish pass: houses you can walk into, numbered actions, settings
- Houses: walk in through an open doorway (stone steps up to it). Inside: plank floor, the hearth under the
  chimney, a table and stools, a shelf of jars, a barrel, a rug, a hanging lantern, windows that glow; in
  the bigger houses a staircase along the back wall to a railed loft with a bed (else the bed is
  downstairs). Walls, furniture, stairs and the loft all have proper floors and collision. 15 in Hollowmere.
- Actions: what you can do with what you're looking at is listed big, just under the crosshair, numbered
  1–5; press the number (or F for the first). The obvious one comes first: at a shelter by day the fire,
  at night sleep; at a fire, add a log; at the pit, light it. Number keys pick the hotbar otherwise.
- Pick-ups: each item slides in at the right with its picture, name and count, bumps as more arrive.
- One kind of log. Each swing of the axe gives a log (3–4 a tree); a lean-to is 12 logs, each upgrade 12.
- Shelters worn to nothing fall in: shudder, lurch, topple sideways and sink, with splinters and a crash.
- Animals can't pass through each other (bodies push apart, the bigger moving less).
- A soft warm glow round the screen while you warm up by a fire or in a shelter.
- Esc: Settings (view distance, mouse sensitivity, field of view, invert Y, volume, all saved) and Leave.
  Coordinates now only show on the Esc screen.
- Spectating: Esc steps you off beside the animal you were watching.
- Developer view: flying only there; no damage, hunger, thirst or cold there.

## v2.75 — Title buttons the same size
- Play and Multiplayer are the same width, height and lettering.

## v2.74 — Rounded title buttons again
- Play and Multiplayer are back to the original rounded pills, stacked and centred; Multiplayer keeps a
  small live count of who's in World 1.

## v2.73 — Animals keep their distance, birds can be shot, a proper multiplayer menu
- Animals give each other room, as wild animals do: prey sees hunters from its own sighting distance
  (deer ~70 m) and bolts from one that's stalking, keeps clear of one that isn't; smaller hunters keep
  away from bigger ones (wolves from bears, lynx and coyotes from wolves); big beasts get room; herds of
  one kind spread out. A grazer moves off if something it should avoid comes close.
- Animals stuck on rocks: once they find a way round a stone they keep to it for a moment instead of
  turning back into it; the last-resort squeeze-past comes sooner.
- Birds can be shot: a hit brings the bird down, it falls and lies there, F picks it up for meat.
- Arrows: other players see yours fly and stick (theirs never do damage on your screen); any arrow is
  gone after a minute.
- Multiplayer deaths: each animal keeps one identity across games, so when one dies the same animal
  falls where it stood on every screen (no herd members jumping, no second copy).
- Esc now has a Leave button: back to the main menu (single player saves first; multiplayer leaves).
- The Visuals bar is gone from Esc; the look is fixed at Ink everything II, 15%, 60% lines.
- The Multiplayer menu is a full screen of its own: world cards with who's online, your name, Back.
- Moorland heather: low lumpy cushions with purple flower spikes, instead of a purple-tinted bush.
- Rivers: no more loops near X −2300 (a river ran out of the lake it flows into); the river at
  X 111 Z 1319 no longer stands dry where two carving systems met; the river at X 4453 Z −774 runs on
  into its lake.
- Animal tracks a third as common (v2.72 change, every 7.5–12 m).
- Deer, red deer, roe deer, marsh deer and elk are about a third less skittish (easier to stalk).
- Title screen: Play and Multiplayer are a matching pair in the title lettering; Multiplayer shows a
  live count of who's in World 1.

## v2.72 — Polished players, animals that keep moving, fewer tracks
- Animals froze for everyone when the keeper's tab was in the background (browsers nearly stop hidden
  tabs). A worker thread now wakes the game 10 times a second while hidden, so the keeper keeps running
  the full animal behaviour and sending it out.
- Other players have their own skeleton (js/avatar.js): shoulders, elbows, hips, knees, a leaning body.
  Walk, run (lean, bent arms, long stride), crouch, sit on the seat log (hands on knees), lie down to sleep.
- Proper tools in the right hand: axe (blade on the striking side), hammer with a head, knife, rod,
  tinderbox; the bow in the left hand with its string drawn back by the right.
- One-armed work: chopping and hammering wind up overhead and strike with the right arm only, the knife
  draws back and stabs; each swing plays exactly once (swings are counted, not flagged).
- Heads follow where players look, up and down and up to 60° to the side before the body turns.
- Players and animals are shown a fraction of a second in the past and glide between updates.
- Animal tracks: a third as many (one print every 7.5–12 m).

## v2.71 — The world doesn't stop when you pause in multiplayer
- In multiplayer, Esc and the pack no longer freeze the game: animals, fires, the clock, other players,
  your warmth and hunger all go on (as in Minecraft multiplayer). Single player still pauses.
- In a background tab the world keeps going too (about once a second), so a keeper who switches tabs
  doesn't freeze everyone's animals.

## v2.70 — Version warning, test worlds
- If another player in the world is on a different version, chat says so and who should reload
  (an older keeper doesn't send animals, so everyone else would see none).
- ?mp=1&w=name opens a separate test world, for trying changes without touching World 1.

## v2.69 — Shared animals, and players that move like players
- Animals are shared in World 1. The keeper's game runs them for everyone: herds are kept around every
  player, are wary of whichever player is nearest, and are sent out four times a second. Other games stop
  running animal minds and move their copies to match (same species and size, since herds come from the
  map seed). Hits, kills, /spawn and finished butchering from any player go through the keeper.
  For now only the keeper can be charged and mauled; fighters hit by others turn and run.
- Other players now show what they're doing: walking, running (longer, quicker stride), crouching,
  sitting on a seat log or sleeping, swinging the axe, hammer or knife, drawing the bow (arms up and level),
  and an axe in hand when holding the axe or hammer.
- Server accepts larger messages (for the animal updates).

## v2.68 — Chat sits above the hotbar
- The chat lines now stack above the health bars and hotbar instead of over their left end.

## v2.67 — Minecraft-style chat
- Chat no longer pauses the game: the world keeps going, you stop walking and the mouse is free to type.
- Bigger and like Minecraft's: lines stack at the bottom left on dark strips and each fades after 10 s;
  with chat open the last 20 show; the input is a full-width bar along the bottom.
- Multiplayer: each tab is its own player (two tabs in one browser no longer kick each other).

## v2.66 — A real world server
- World 1 runs on its own server: a Cloudflare Worker + Durable Object (server/world.js), at
  lastexp-world.lastexpedition.workers.dev. It stores every shelter, fire, felled tree, trap and picked
  bush, sends each change to everyone, and gives the whole world to anyone who joins. It persists.
- Clicking World 1 opens the game straight away, in multiplayer mode (?mp=1). Multiplayer has its own
  save: your single-player shelters and trees no longer appear there, and Leave returns to single player.
- The server names a world keeper (longest in); everyone follows the keeper's clock.
- /join, /leave, and /wipeworld (developer view) to reset World 1 for everyone.

## v2.65 — Always load the newest code
- Every script link now carries the version (js/net.js?v=2.65), so a browser can't mix a new page with
  old cached code after an update (it did: a v2.64 page was running v2.63's multiplayer).

## v2.64 — Multiplayer through a message broker
- Fixed "Joining World 1…" forever: the browser-to-browser link never completed (PeerJS's free relay
  servers give no relay addresses, and direct links fail on many networks).
- Players now talk through a free public MQTT broker over a secure WebSocket (EMQX, HiveMQ as fallback):
  no host and no hand-over, everyone publishes their position and hears everyone else's.
- The longest-present player keeps the clock. Players on different versions don't see each other.

## v2.63 — World 1
- The Multiplayer list now always shows **World 1** (with who is in it). Click it to play; no creating servers.
- No fixed host: the first player in hosts it, everyone after joins them. If the host leaves, the others
  take over by themselves within a few seconds (the cloud lets exactly one claim the world).
- Heartbeat: a host that vanished is noticed after 4 s, a silent player is dropped after 6 s, and
  positions keep flowing when the game is in a background tab.
- /join joins World 1.

## v2.62 — Servers show up in the list
- Fixed: a new server often didn't appear in another tab's list. The search gave up after 6 s, before
  the browser-to-browser link was made. Servers now appear as soon as the cloud confirms the slot is taken
  ("connecting…"), fill in their name and players when they answer, and the search waits up to 15 s.
- The list refreshes itself every 20 s while the Multiplayer menu is open.

## v2.61 — Server list, steady paw tracks, softer cold
- Multiplayer menu now lists the open servers (name, players, how many online); click one to join. No codes.
- Create server from the same menu, with your own name for it. Servers live while their creator has the game open (6 slots).
- Players on a different version are told to reload, so everyone's map matches.
- Tracks: one print every 2.5–4 m along an animal's route, a steady line to follow, instead of the odd cluster.
- The frosty edge when you're cold is about half as strong.

## v2.60 — Multiplayer, stage 1
- New **Multiplayer** button on the title screen (and a people icon by the pause buttons) with the number online.
- Host a game to get a 5-letter room code; friends type it in and join. Up to 5 players.
- Everyone sees everyone else walking around, in their own coat colour, with a name tag and distance.
- Chat (T, then type without a /) goes to everyone. /host, /join CODE, /leave and /online work too.
- The host's time of day is shared. Animals, trees and quests are still each player's own (stage 2–3).
- Uses PeerJS (loaded only when you open Multiplayer): browsers link directly, no server to run. js/net.js.

## v2.59 — Animals no longer stuck in the water

- **The cause:** an animal that ended up in water past its depth had every step refused, because each step it tried led to water deeper than it allows itself to wade. So it stood there for ever. A wolf was reproduced stuck in 0.8 m of water for over 2 minutes.
- **The fix:**
  - When it's out of its depth, any step that isn't deeper is allowed.
  - If it's in the water and gets nowhere (under 2.5 m in 2.5 s), it gives up whatever it was after and wades for the nearest dry ground, and keeps going until it's out.
  - A deliberate river crossing keeps moving, so it isn't affected.
- **In testing:** wolves dropped into water 0.8–2.1 m deep got out, most in 7–11 s, and none stayed stuck.


## v2.58 — The last climb walkable, less white in the snow

- **The path just below the hut, at 113/-1441, can now be walked up.** At the first hairpin under the hut, the baked route crossed back over itself 3 m below its own upper leg. That cut the lower leg's tread out of the bank beside the upper one, so there was nothing to walk on. The top 12 points of the route are redone:
  - It leaves from the same hut door, and the first leg goes down the east edge of the knoll as before.
  - The turn is taken about 3 m further south, and the second leg runs east, 3.5–5 m clear of the first.
  - It rounds a second turn and joins the baked route where it carries on.
  - A walking test up from below followed it point by point, in order, all the way to the hut door.
- **Snow is less hazy.** Falling snow fogs the distance about half as much as before (0.12 instead of 0.25), and less in snowstorms too. The sky's whitening in snow is also halved.


## v2.57 — Halvard's woodshed, a tidier last climb, arrows that stay in

- **Halvard's woodshed** stands on the snowy ledge just below the hut, at 127/-1428: the flattest spot within a few metres of 121/-1431.
  - It's a lean-to roofed with shakes, with a dusting of snow on top, open towards the path.
  - Inside, a floor of poles keeps six rows of logs, stacked end-on, off the snow: a winter's firewood, all carried up.
  - Out front are a chopping block and some split pieces. The shed is solid.
- **The last stretch of path below the hut** had two hairpins that doubled back on themselves. Both are rounded into easy curves, so it winds up instead of jinking.
- **Arrows in animals no longer float.** There were three causes, all fixed:
  - On a hit, the arrow was pulled back 1.5 steps, which at arrow speed is most of a metre, so it hung in the air off the hide. Now the game finds the exact point where the arrow went in and leaves it sunk 15 cm past it.
  - The hit box is a generous cube, much bigger than the body. The arrow is now brought in onto a barrel the shape of the body.
  - The arrow was drawn at its original, unturned offset, so it drifted off the animal whenever the animal turned. It's now drawn where it really is, turning with the animal.


## v2.56 — Pixel fire, plain knife, a clear crosshair, stronger wind

- **Fire in pixel blocks, the Minecraft way.**
  - Four crossed sheets of square "pixels" make up the flame. Each column licks up to its own flickering height.
  - The colour runs yellow-white at the root, orange through the body and red at the tips.
  - The flame steps at ten frames a second, like a sprite, and has gaps here and there near the top. The stones, logs and rising sparks stay.
- **Knife:** plain like the other tools: a block of wood for a handle, a dark guard, and a flat blade with a bright edge.
- **Bow at full draw:** it no longer slides in over the crosshair. Drawing now moves it only slightly sideways and a little down.
- **Trees in wind:** they swing about twice as far at weather 10, and a good deal further and a little faster through 5–9. Calm weather is as before.


## v2.55 — Calmer flight, wind you can feel, softer beacon

- **Zoom while waiting:** R now zooms while you sit on the log and fast-forward, and the fast-forward keeps running.
- **Fleeing is mostly straight again.** v2.49 made prey jink left and right every second or so. Now, every 1.5–4 s, a running animal changes line by a few degrees, about half the time. The weave of each animal is barely there.
- **The light at Halvard's hut, seen from far off, is half as bright.**
- **Trees in wind:** the swing gets wider with the weather level, but its speed rises with the square of it.
  - Level 6: the crowns bend well over at a steady, moderate pace.
  - Level 10: they thrash, fast and wide.


## v2.54 — /heal fixed

- **`/heal` now sets health, hunger, water and warmth to 100.** An older `/heal` further down the command list (a copy of `/warm`) had the same name and replaced the new one, so it only restored warmth. That old one is removed.


## v2.53 — Plain low-poly tools

- **The fingers are gone.** The four finger blocks and the thumb that were drawn round every grip have been removed; this is what was sticking out of the hand cube. The hand is now just the skin-coloured cube coming out of the sleeve, and the turned-back cuff is gone too.
- **Axe:** the handle is a plain cut branch in one wood colour: a few six-sided lengths with a kink, no leather wraps. The head is a block with a flat wedge of blade and a bright edge.
- **Hammer:** the same branch handle, and the head is one iron block with a bright striking face. The leather lashing is gone.
- **Turned in the hand:** the axe and hammer are turned about 45° on the handle, so the edge (or the striking face) points towards what you hit, rather than the flat side.
- **Bow:** each limb is three straight lengths of one wood, with a square grip and a plain string. When drawn, the arrow is a plain shaft with a block of fletching and an iron tip.
- **Tinderbox:** a plain tin with its lid open, the tinder inside and a flint on top.


## v2.52 — Rivers and lakes tidied

A pass over the drainage (js/continent.js, run before the rivers are carved), covering every place reported. The hand-placed fixes are listed in `RIVER_FIX`.

- **Thin straight strips and scraps of grid water are dried out.** These were the straight "rivers" along the coast: at 4546/-769, 4755/-548 and 4193/558, the one near 4036/423, and the one beside the lake at -1167/5870. 539 pieces were dried; broad lakes are kept.
- **The lump of lake at 2606/434 is removed.**
- **Stub rivers under 60 m are dropped**, such as the stub at the lake edge at 1888/4258.
- **Rivers no longer appear out of nowhere:**
  - A river's first stretch now starts narrow and widens, instead of starting at full width.
  - A river that begins within 450 m of a lake now runs out of the lake. That covers 3668/-685, -1650/5528 (to the lake at -1283/5504), 3281/1052, 3357/592 and -2640/3305.
  - 3404/-146 runs out of the lake at 3729/-429, as asked.
  - Every other river begins in the hills as two or three small channels that run down and join. That covers 2097/-790, -3169/5005, -1014/5006, -734/4581, -895/4431, -191/5959, 1018/4502 and 4036/423.
  - Extra mountain channels feed the river heads at -143/-1077 and -2004/-1042.
- **Steep rivers run over rocks:** boulders sit in and along the channel wherever a river falls fast, more the steeper it is.


## v2.51 — The hand, simply

- **The hand is now one plain skin-coloured cube coming out of the cuff.** The wrist rings and the rounded fist are gone, and the axe and hammer handles start at the hand instead of poking out below it.
- **Axe, hammer and knife:** held leaning about 30° to the right, as in your marked screenshot, instead of tipped slightly left. The chop starts from there, lifts back, and comes over and down towards the crosshair.


## v2.50 — Hands and swings

- **Square hand:** the traveller's hand is now a single square block closed round the grip, with no fingers.
- **Axe and hammer:** the swing is a proper chop. A short lift back, then the head comes over the top, down and forward onto the crosshair, and back up. It used to swing out to the side.
- **Knife:** now a quick forward stab.
- **Bow:** held nearly upright, a little left of centre, leaning slightly to the left, with the arrow along the line of sight.


## v2.49 — A long list of fixes, new animal models, rivers that matter

**Player**
- **New `/heal` command:** puts health, hunger, water and warmth back to 100.
- **Dying:** you now come round at full health, hunger, water and warmth.
- **Wading:** walking through water over your ankles is half speed, and deep water is slower still. Animals wade at the same reduced pace.
- **The walk-home timelapse (O) is gone.**
- **Copying coordinates:** in the pause menu, click the coordinates in the corner to copy them.

**Camp**
- **What F does depends on what you're looking at** within 4 m: the fire (add a log, or light an unlit fire pit at any hour), the log (sit), or the shelter (sleep). It used to go by distance alone and picked the wrong one. Standing right on something counts as looking at it.
- **Collision:** the log seat and a burning fire are now solid.
- **The sleep view** looks into the shelter from out in front, so you can see yourself lying under the blanket, the fire and the pack. The old view was from behind and looked into the back of the roof.
- **The pack** lies on its side by the log, so it no longer looks like someone standing there.

**Tracks**
- Only one stride in ten leaves prints, a tenth of before.
- Prints are flat, see-through marks pressed into the ground.
- They fade into the ground as they age.

**Animals**
- **Hollowmere:** wild animals keep 190 m from the village, and game trails go round it rather than through it.
- **Speed:** animals are much faster, close to life. A deer runs at 16 m/s (it outruns you), a pronghorn at 19, a wolf at 12.5, a grizzly at 11. Walking speeds are up by a third.
- **Fleeing prey** jink left and right every second or so where the ground allows, and each animal weaves a little on its own.
- **Getting stuck:** fixed animals stuck on trees on the way to water. In a 4-minute test, 3 herds had been stuck (one for 2 minutes); now none are.
- **Rivers:**
  - A hunter only goes after prey it can actually reach. A shallow, narrow stream it splashes through; across a river or deep pool it watches and lets the prey be.
  - A chase is given up if the prey gets across deep water.
- **Spread out:** herds now live across an area about two and a half times as large (11×11 cells instead of 7×7), with the same number of herds in total, so they're further apart.
- **More attack moves:**
  - Bears: a one-two of swipes, and rearing up to come down on you with both forepaws.
  - Wolves: a low lunge at the legs, and a twisting side-to-side snap.
  - Big cats: a double rake and a long, high spring.
  - Moose and deer: rear and stamp.
  - Boar and peccary: a sideways slash of the tusks.
- **Arrows in a kill** come down with the body when it falls, instead of hanging in the air.
- **New models** for animals that were using another animal's body, all in the same blocky style:

| Animal | Was | Now |
|---|---|---|
| Wolverine | a wolf | low and heavy, pale flank bands, bushy tail |
| Beaver | a boar | flat paddle tail, orange teeth |
| Badger | a boar | wide and grey, striped face |
| Otter | a wolf | long and sleek, thick tapering tail |
| Coati | a wolf | ringed tail held up, long nose |
| Capybara | a boar | barrel body, blunt head |
| Tapir | a boar | trunk-like snout, white-rimmed ears |
| Giant anteater | a boar | long tube snout, huge tail, shoulder band |
| Capuchin and howler monkeys | bears | long arms and curled tail |
| Guanaco and vicuña | deer | long necks, big ears |
| Foxes (red, Arctic, Andean) | wolves | slim muzzle, big ears, long brush |

**Halvard:** fixed a bug that sometimes swapped his model for the traveller's.


## v2.48 — Wary animals, and one look

**Animals react to you, each kind in its own way** (js/wary.js). Every species has four numbers: how far off it notices you, how close you can get before it bolts, how far it runs, and for how long. A few examples:

| Animal | Notices you | Bolts at | Runs |
|---|---|---|---|
| Deer | 75 m | 32 m | 190 m |
| Pronghorn | 110 m | 48 m | 300 m |
| Elk | 85 m | 36 m | 220 m |
| Moose | 55 m | 16 m | 90 m |
| Bison | 55 m | 16 m | 70 m |
| Musk ox | 50 m | 14 m | 60 m |
| Hare | 30 m | 10 m | 70 m |
| Lone wolf | 80 m | 40 m | 230 m |

- **Prey:** when it notices you, it stops, lifts its head and watches. Take another 5 m towards a deer (8 m for slower kinds) and it's off. Linger without coming closer and it moves away at a walk, keeping an eye on you.
- **How you move matters:**
  - Crouching lets you get about half as close again before anything notices you.
  - Running gets you noticed from 45% further away.
  - Standing still helps a little.
  - At night everything notices you later.
- **Wolves:** a lone wolf, or a pair, is as shy as a fox and slips away early. A **pack of three or more** is bold:
  - It holds its ground and watches you, backing off only a short way if you push right up to it.
  - If the pack is hungry and it's dark, it may close in on you.
  - **Shoot one of a pack and the whole pack comes for you.** Shoot a lone wolf and it runs.
- **Bears** amble off when you come close. A mother with cubs may bluff-charge you briefly if you get too near.
- **Missed shots:** everything near where the arrow lands bolts, and so does anything near you. A bold pack bristles and turns to face you instead.

**One look: Ink everything II at 15%.** The other filters are off the menu. The Visuals panel in the pause menu has just Original or Ink everything II, its strength, and the line width.

**Sharper animals in the ink look.** The colour-edge samples now land on whole pixels; before, linear filtering smeared a soft halo round small things like animals. The lines are now crisp rather than soft ramps.


## v2.47 — The story grows, three bows, and fixes

**The story restructure.** The main story now runs to 14 quests across six chapters, and the farms are part of it.
- **Chapter II · The Farms**
  - Aldric sends you to **Oakfield**. Tom Barlow's wheat is being dug up by two boar. Read their prints, kill them, and Tom gives you **Halvard's yew longbow**, about a third of the way through the story.
  - Maud asks you to take a sack of flour to her sister **Agnes at Brackenhill**. A black bear has been breaking into Agnes's grain store; hunt it down and she gives you a **sheepskin jerkin** (+8°).
- **Chapter III · The Trail North:** Ewan, then Sigrid's wolf-fur coat (+12°). Then a new quest, **The Trapper's Way**: Sigrid has you snare three hares and makes you a **hare-fur hood and mittens** (+16°).
- **Chapter IV · The Lookout:** you now meet Halvard in the last third of the story, and he gives you **his crossbow**.
- **Chapters V–VI:** the Pale King and home, as before.
- **Settlement side quests:** at Ashford, Osric the ferryman wants the wolves at the ford cleared (3 wolves). At Reedmere, Mira wants two big fish from the deep water.

**Three bows on the 4 key** (js/weapons.js). Each one replaces the last, with its own icon.

| Bow | Draw | Arrow speed | Damage |
|---|---|---|---|
| Hunting bow | 0.85 s to full draw | up to 60 m/s | ×1 |
| Yew longbow | 0.7 s to full draw | up to 72 m/s | ×1.5 |
| Crossbow | none: click to shoot, then 1.6 s to reload | 85 m/s, falls only a third as much | ×2 |

The crossbow has its own model in your hands: walnut stock, steel bow, a string that is drawn back when loaded, and a bolt.

**Fixes**
- **Tracks:** a set of prints now appears every 5–8 m instead of at almost every stride. Each one is a single pair of prints and much fainter.
- **Pack zig-zag:** a wolf stalking prey that kept walking away wasn't getting closer, so it was treated as stuck. It was then sent along a grid path, whose steps made it weave left and right. Now only an animal that is actually stuck gets a path round, and paths are followed along their line rather than step by step. In testing, the lead wolf's left-right weaving dropped from 42 direction flips to 3.
- **Animals at the water:**
  - **Spacing:** a group arriving at a bank where another group is already drinking takes places further along the bank, instead of standing inside the other group.
  - **Prey:** drinking animals keep watch, so a predator within 40 m sends them running even from behind. Prey heading to the water turn back if a hunter is already there.
  - **Hunters:** a hunter at the water takes a chance on prey that comes down to drink nearby, even if it is only a little hungry.
- **Beds:** one group to a bedding site. A site another group is lying in, or already heading to (or any within 10 m of it), is skipped.
- **Ink everything II:** lines are thinner by default (60%). A **Line width** slider (20–200%) appears in the pause menu's Visuals panel while this filter is selected.


## v2.46 — The living world: fights, visitors and the night raid

**Animal fights** (js/living.js). Rivals that meet within about 28 m of each other may fight.
- **Who fights:**
  - Two bears.
  - Two big cats.
  - A wolf pack against a bear. The pack fights together, and the bear usually wins.
  - Stags, bulls, rams and moose of the same kind spar, more gently.
- **How it plays:** they rush in, then circle face to face, rearing and striking with their own attack moves. Each blow that lands makes the other flinch, costs it health and (in a real fight) leaves blood on the ground.
- **How it ends:** after 7–16 s, or once one is badly hurt, the worse-off animal runs. The pair then won't fight again for a few minutes.
- **What you see:** a notice tells you when a fight breaks out near you. The fight leaves fresh blood and churned prints to read.

**Animals check out your shelter.** Something passing within 45 m of a finished shelter (while you're away from it, or asleep in it) may come over. It walks up to the front, noses at it and sniffs.
- **Bears** sniff round the side as well, then amble off and keep away for a while.
- **Deer and the like** catch your scent and bolt.

**The pack by the log, and the night raid.**
- **Your pack:** while you sleep it lies beside the log by the fire. If it's been raided, it lies on its side with scraps around it.
- **The raid:** sleep with meat in your pack, where bears live, and there's a good chance a bear smells it. The more meat, and the closer a bear, the likelier.
  - Part way through the night it comes out of the dark (a nearby bear, or one that comes in from about 40 m out). The night slows to watch it.
  - It walks up to the pack, noses it over, paws into it and takes **all** the meat, then wanders off into the dark. The night then carries on.
  - You wake to a message saying what was taken.
- Keeping the meat safe (hanging it, a bear box, smoking it in the village) is the next step.


## v2.45 — Fishing

**Rod fishing** (js/fishing.js).
- **The rod:** Wren sells one for 60 coins. Once you have it, it sits on the **9** key of the hotbar, with a hand-held rod (cork grip, reel).
- **Where fish are:** rings spread on the water, and now and then a fish breaks the surface.
  - **Small fish** (trout, grayling, perch, mackerel) rise close in, 1.5–5 m from the bank.
  - **Big fish** (salmon, pike, lake trout, carp, cod) lie out where it's deep, 8 m or more from the bank.
  - The kind of fish depends on whether it's a river, a lake or the sea.
  - Each spot holds one to three fish, then fades, and new ones rise elsewhere.
- **Casting:** hold the mouse to swing back (the longer you hold, the further it goes, 4–25 m) and let go to cast. The prompt shows the distance and tells you when fish are rising in front of you, and how far out.
- **The bite:** land the float on the rings.
  - A fish noses at it first: the float twitches. Strike now and you spook it.
  - Then it takes the float under. Click then. You have 0.75 s for a small fish and 0.55 s for a big one.
  - A big fish runs after the first strike and dives two or three times, and each dive needs its own strike.
  - Strike too late and it's gone.
- **Off the spots:** a cast that misses the rings will rarely get a bite. Walking more than 34 m away reels the line in.
- **What you catch:** small fish (eat 18, sell 4) and large fish (eat 40, sell 12). Cook and eat them at a fire, sell them to Hettie, or set them as bait away from a fire, like meat.
- New icons for the small and large fish.


## v2.44 — Villages, farms and the lumberjack

**Hollowmere rebuilt** (js/village.js). The ring of houses is gone; the village now grows along its roads.
- **Market:** an irregular square of trampled earth with cobbled patches. It has a stone market cross, the well off to one side, two loose rows of stalls with barrels and crates, carts, and banners.
- **On the edges of the square:** the hall (stone, with a slate-roofed tower) and the tavern.
- **Houses:** they line every road in, about 100 m out, with their doors to the road and front gardens before them. Some are two storeys.
- **Behind the houses:** fenced vegetable gardens, sheds and wood stacks. The shops (outfitter, smokehouse, lodge) sit nearest the square, and there is a smithy with a forge and anvil. Haystacks are scattered at the outskirts.
- All buildings are still rough massing, left for Astra to build out.

**Hamlets** grow along their road the same way. Each has three to six houses, wood stacks and small gardens round its green, and keeps its own trade (mill wheel, nets, sheepfold, jetty).

**Two new settlements**, joined to the footpath network:
- **Ashford:** by a river ford, north-east of Hollowmere.
- **Reedmere:** on a lake to the south-west.

**Three farms**, placed on open meadow and plains: **Oakfield**, **Brackenhill** and **Longacre**.
- **Buildings:** a farmhouse and a barn round a yard, with a haystack, wood and a cart.
- **Fields:** four to six fenced ones of wheat, vegetables, kale and ploughed earth, plus a scarecrow.
- **Farmers:** two to a farm, with hoes. They walk to a row, work along it hoeing (chips of earth fly), rest now and then, and go indoors at dusk.

**Gil the lumberjack** roams the island with his axe.
- **Near you:** he picks a standing tree away from paths and villages, walks up and swings at it, and it falls for real (with its stump left behind). He takes a short rest, fells another, and after three he heads off along the paths to another wood.
- **Far away:** he just travels.
- Felling is now one shared function (fellTree) for you and him.

**Villagers look like the player character.** Everyone uses the traveller's model with their own coat, trousers, boots, hair and skin colours, keeping its shading. Each named person keeps their colours, and passers-by get their own. A work pose (arms swinging a tool, leaning from the hips) drives the hoeing and chopping. Halvard is unchanged.


## v2.43 — Tracking, trapping and trading

**Sign: how you find animals now** (js/sign.js).
- **What animals leave:**
  - Prints as they move. They come in hoof, paw (dog and cat), bear (pad and an arc of five toes), hare, bird and snake shapes, one set or a little group.
  - Droppings now and then.
  - Flattened beds where a herd slept.
  - Salmon remains where a bear fished, which rot from pink to grey to bones.
  - Blood wherever an animal is hurt, by you or by a predator's bite.
- **Reading it:** look at it and press **F**. You learn what made it, how fresh it is (very fresh and minutes old, fresh, earlier today, a day old, weathered) and which way it was heading. Tracks you've read put their heading on your compass (in blue) for two minutes.
- **Arriving animals:** when an animal comes into the world it brings the trail it made getting there, back the way it came and older the further back. A big animal's runs about 380 m and up to 12 hours, so a line of prints leads you in, fresher and fresher.
- **Lifetimes:** sign goes when the animal that made it goes. Blood lasts only a few hours, prints about 30, droppings about 60.
- **Appearance:** fresh prints are pressed dark and fade into the ground as they age. On snow they're blue-grey hollows.

**Trapping and lures** (js/trap.js). Set gear by clicking it in your pack: it goes down in front of you, best on a game trail. Look at it and press F to check it or take it up.
- **Snare:** catches and kills small game that walks through (hares, foxes, ground birds). Reset it to set it again.
- **Foothold trap:** holds a wolf, coyote, fox, lynx, wolverine and the like alive, struggling, while the rest of its pack runs. Take out the knife and press F to finish it.
- **Salt lick:** grazers within about 160 m (deer, elk, moose, bison, goats and more) come in and stand licking for a minute or two. It has 8 visits in it and lasts 3 days.
- **Bait:** click meat in your pack away from a fire and it's set down as bait. Bears, wolves, cats and foxes within 200 m come and feed on it.
- **Quests:** trapped kills count for quests and contracts.

**Trading** (js/trade.js). Talk to someone who trades and choose **Trade**.
- **Wren (outfitters):** sells snares (12), foothold traps (40) and salt licks (25).
- **Edric:** buys hides, pelts, antlers and horn. Predators' pelts fetch the most.
- **Hettie:** buys meat and bones.

The new items have placeholder icons for Astra to redo.

## v2.42 — Running and jumping, jungle rocks, the hut path, story skipper

**Running and jumping.**
- **Keys:** hold **Shift** to run (double-tapping W still works). **C** (or Ctrl) crouches.
- **Running:** faster, 14.5 m/s (it was 11), and walking is a touch quicker too.
- **Momentum:** your speed builds and eases off instead of snapping (about 0.4 s to full run). A jump carries the speed you had, with only a little steering in the air, and a running jump carries a little further. Running into something soaks up your speed.
- **Jumps:**
  - Heavier and quicker than before (gravity 24 m/s², not 19). Held, it still reaches about 2.15 m, enough for 2 m boulders. Let go early for a short hop.
  - A jump still counts a moment after you step off an edge, or if you press it just before you land.
- **Landing:** a heavy landing dips the view.

**Rocks and stuck animals.**
- **Rocks:** boulders and their satellite stones keep their own width plus 3 m clear of the footpaths. They already kept clear of game trails, but not of paths, so big jungle rocks sat on and between paths.
- **Stuck animals:** an animal wedged against ground it can't step onto now feels round it either side, as it does round a stone. After 4 s stuck it scrambles through instead of turning on the spot for ever.

**The path to the hut.**
- **The slot below the hut:** near the top the path was notched up to 8 m into the ridge, a slot between two huge faceted walls. It now cuts and builds up at most about 4.5 m, with a steeper first stretch off the shelf.
- **The valley end:** the ledge now runs on into the valley's own ground. It used to stop dead at the valley's edge, leaving the last 300 m lying on a raw 45° side-slope.
- **Vanishing path:** each path tile's visibility box now spans the tile's real heights. A box set from the tile's middle hid the top of the mountain path from some angles.
- **Halvard's yard:** worn, muddy earth round the fire and across to the foot of his steps.

**Story skipper (developer view).** With /dev on, the pause menu lists every main quest and its steps. Pick one and the story is set as if you'd just reached it, and you're taken there.
- **What counts as done:** everything before it, with its gear and flags, but not its coins.
- **Command:** `/quest` lists the main quests, and `/quest venn 0` jumps to Lord Venn's Coat, first step.

## v2.41 — You died; Ink everything II

**Dying is a scene now (js/death.js).**
- **The screen:** "You died" fades in with what killed you ("Killed by a grizzly bear", "You froze to death", "You starved", "You died of thirst"). The interface clears away.
- **The camera:** the view falls with you and tips to the ground. Then it slowly rises and draws back, circling your body, which lies where you fell (the traveller, in blood that spreads).
- **The animal:** whatever killed you comes in and feeds on you, the way it would on a kill. Its herd stays put, and the camera can't spook it.
- **The world:** it carries on round you.
- **Coming round:** after about 11 s, or a click, Space or Enter once 3 s have passed, it fades and you come round in the village.
- **Other deaths:** exhaustion, cold, hunger and thirst get the same scene without the animal, and come round with your needs topped up as before.
- **The Pale King:** still goes back to its search when it kills you.

**Ink everything II** (`inkall2`). The original stays as it was.
- **Colour edges:** found on all three channels, so a green against a brown of the same tone still gets its line.
- **The ink:** lines are a deep shade of what they outline rather than flat black.
- **Line weight:** about 2 px close by, finer and fainter with distance, and the sky is only lightly touched.
- **Flat colour:** it steps softly instead of banding, and the sky stays smooth.

## v2.40 — Edge-detection looks (a real post pass)

Six new looks build on a new render path (engine.js `POST`, shaders.js `postFS`). It is used only while one of them is on.
- **The render target:** the world and your hand are drawn into a texture with a readable depth buffer (`WEBGL_depth_texture`).
- **The post pass:** one full-screen pass then makes the look from colour plus depth.
- **Why depth is enough:** the depth buffer is affine in 1/z, so on any flat face it changes linearly across the screen. A *jump* in it is a silhouette and a *kink* is a crease between facets, so no separate normals pass is needed.
- **Keeping it clean:** kinks are judged against the local slope, so distant water seen edge-on stays clean. The test samples whole pixels only, so nearest-sampled depth never reads a false crease.
- **The hand:** under these looks it is drawn into a squeezed depth range instead of clearing the depth, so the world's depth survives and the hand is outlined too.

**The looks.**
- **Ink outlines** (`outline`): an even ink line round every silhouette and crease, over the colours as they are.
- **Moebius** (`moebius`): flat, sunny colour in three tones, crosshatched shade, white glints and firm brown-black lines.
- **Hand-drawn lines** (`handdrawn`): the lines pushed about by a slow wobble and redrawn eight times a second, thicker and thinner like a pen, over gently papered colour.
- **One-bit** (`onebit`): two inks, outlines, and an 8×8 ordered dither. As in Return of the Obra Dinn, the dither is fixed to directions in the world (mapped round a sphere about the camera), so it holds still as you turn.
- **Oil paint** (`oilpaint`): a Kuwahara filter. Each pixel takes the mean of the calmest of four regions around it, so colour gathers into painted patches while edges stay sharp. It sits on a light canvas texture.
- **Ink everything** (`inkall`): every colour change is inked, as well as the shapes, over flattened colour. The result is busy, like a comic panel.

**Cost.** The offscreen texture has no multisample anti-aliasing. On the test machine's software renderer that makes these looks about 3× *faster* than Original. On a real GPU expect a small cost for the extra pass and slightly harder polygon edges, which the ink lines mostly hide.

## v2.39 — Drawn looks; no storm shake indoors

**The storm shake stops indoors.** Inside Halvard's cabin, or inside your own finished shelter, the camera no longer shakes in a storm. A shelter used to take off three quarters of it.

**Eight drawn looks.** They share a common base (shaders.js `lookInfo`): three layers of fine hatching and lines where the tone steps.
- **Hatching on upright surfaces:** fixed to the surface, about one line every six pixels at any distance.
- **Hatching on flat ground and water:** drawn on the paper instead (water in level strokes), so the lines never converge in perspective.
- **Graphite sketch** (`sketch`): pencil on cream paper. Hatching is laid in by darkness in up to three directions, with light outlines and the paper's tooth breaking the lines.
- **Ink pen** (`inkpen`): black ink crosshatch and stipple on white, with crisp edges.
- **Coloured pencil** (`colpencil`): the scene's own colours laid in strokes, the paper showing through, and darker strokes in the deeper tones.
- **Charcoal** (`charcoal`): smudged, grainy and dramatic, rubbed along the stroke, on grey toothy paper.
- **Chalkboard** (`chalk`): chalk on a dark green board. Lights are hatched in white with pastel outlines, all of it dusty.
- **Markers** (`marker`): a few flat, saturated tones in overlapping strokes, white paper for the lights, and a fine black liner.
- **Notebook doodle** (`doodle`): blue ballpoint on ruled paper with a red margin.
- **Boiling sketch** (`boil`): the graphite sketch redrawn seven times a second, like hand-drawn animation. The hatching and the paper jump each time. It is the only animated look, on purpose.

## v2.38 — Painted canvas, and ten far-out looks

Same controls: J, /filter, and the Visuals panel in the pause menu. Original is still the default.

- **Painted canvas** (`paintedcanvas`): Gouache's brushwork and colour, laid on Linen's woven fibres.
- **Cyanotype blueprint** (`blueprint`): Prussian-blue drafting paper. The land is in two hill-shaded washes, every facet edge and silhouette is drawn in white, and a faint drafting grid sits over it.
- **Risograph** (`riso`): three spot inks (fluoro pink, teal, yellow) in coarse halftone, each slightly off register, on warm paper.
- **Survey map** (`map`):
  - The land is tinted by height (meadow green, tan, brown, then snow) and hill-shaded.
  - Contour lines run every 10 m, with every 50 m in brown ink. They are world-fixed, so each line is a real height.
  - Water is pale blue and woods green. The sky becomes a cream sheet with a graticule.
- **Synthwave** (`synthwave`): a dark world drawn in neon. A 20 m magenta grid lies on level ground, every facet and silhouette is edged in cyan, and a striped sunset sun hangs in a magenta sky.
- **Pixel art** (`pixel`): the world is rendered at a quarter of the resolution, shown blocky (`image-rendering: pixelated`), and held to six levels a channel with an ordered Bayer dither. The interface stays sharp, and it is about 40% *faster*.
- **Noir** (`noir`): hard black and white with deep shadows, heavy grain and a vignette. Only red keeps its colour.
- **Infrared film** (`infrared`): like Kodak Aerochrome, leaves and grass burn magenta-red, the sky goes deep teal and water goes black.
- **Ink wash** (`inkwash`): sumi-e. Black ink on rice paper in a few washes, edges laid with the brush, and the distance dissolving into the paper as mist.
- **Comic book** (`comic`): flat colour in three tones, inked edges, and halftone dots in the shade.

**How they are drawn.** The surface hands these looks its facts: facet edges, silhouettes, height, sunlight, 10 m and 50 m contours, a 20 m ground grid, water and vegetation (shaders.js `lookInfo`). The grade then builds the look from those (`lookGrade`), still inside the world and sky shaders.

**Cost** (software renderer, worst case): the new looks cost about +5–10%, and Pixel art saves about 40%.

## v2.37 — Visual filters, second batch: Expedition film, Storybook, Woodblock, Watercolour

These sit alongside v2.36's looks, with the same controls (J, /filter, the Visuals panel in the pause menu). Original is still the default.

**Expedition film.**
- A soft shoulder on the highlights, and blacks lifted a touch.
- Warm sunlight and blue-grey shadows, with the warmth held back in the sky so it never turns sepia.
- Slightly less saturation, restrained static grain in the mid-tones, and the gentlest vignette.
- There is no surface pass, so it costs almost nothing.

**Storybook.**
- Richer, more saturated colour near you, with the distance washing into lavender blue, so foreground and background separate.
- Light is laid on in two soft bands, like an illustration, softened on flat ground so terrain doesn't go blotchy. The lit side is warmed.

**Woodblock.**
- About five printed tones, held back in the sky so it doesn't ring around the sun.
- The block's grain shows in the ink, and the ink sits thicker and thinner.
- Fine parallel cuts appear only in the deepest passages. They are judged against the night's light, so they don't flood the screen after dark.
- There are no outlines.

**Watercolour.**
- Paper shows through the lights, and the distance thins into a wash.
- Washes bloom unevenly across large surfaces, and pigment granulates in darker passages and gathers where facets meet.
- Near objects and silhouettes stay crisp.

The Field journal's pencil is now also judged against the night's light.

**Cost** (software renderer, worst case): Film about +1%; Storybook, Woodblock and Watercolour about +5% each.

## v2.36 — Visual filters, first batch: Gouache, Linen canvas, Field journal

Built on ChatGPT's Paper finish (js/prints.js, a4232dd), which is kept unchanged as an option. **Original rendering stays the default.**

**Controls.**
- **J** cycles the filters.
- **/filter** lists them. **/filter gouache 60** sets Gouache at 60%, and **/filter off** goes back to the original.
- **Pause menu:** a **Visuals** panel has a filter selector, a 0–100% strength slider, and a **Hold to compare** button that shows the original while held. The view isn't dimmed while you're over the panel.
- The choice is remembered between sessions.

**How the looks are drawn.** Each has three layers, all inside the existing world and sky shaders (shaders.js `lookSurface`, `lookGrade`), so the interface is never touched.
- **Surface pass:** marks are fixed to the surface. Animals and people use their own model space, so marks stay on them as they move. Marks fade as they shrink below a pixel, so they don't crawl or shimmer. Facet normals come from `OES_standard_derivatives`, with a fallback.
- **Colour treatment:** before the haze and after the atmosphere.
- **Screen finishing:** static, from one 512² tiling texture made once at load (paper tooth and mottle, canvas fibres, grain) and sampled. It is never animated.

**Gouache.**
- Dry-brush strokes are laid along each surface. The paper catches on their ridges, and they fade out beyond about 70 m.
- Pigment drifts warm and cool across a hillside.
- Shadows are richer and cooler and lit faces warmer.
- Colour is held in soft tonal groups with a little more body, and a faint paper tooth sits over it.

**Linen canvas.**
- A woven texture made of uneven warp and weft fibre streaks with a soft tooth, rather than a grid. An earlier thread pattern read as a screen door and was replaced.
- The weave shows most in the mid-tones, with a gentle S-curve and warmer highlights.

**Field journal.**
- Muted, warm colour on aged paper, with faint age at the margins.
- Soft graphite hatching sits in the shade, laid in two directions as it deepens. It is fixed to the surface and keeps its spacing on screen by blending two octaves with distance. It sits only in cast shadow on flat ground, where perspective made it converge.
- There is a whisper of line where facets meet and along silhouettes. It is meant to be about a sixth as strong as a sketch filter.

**Cost.** Timed on the software renderer, the only GPU in the test machine, where shader maths is the whole frame, so this is a worst case.
- **Original and Paper:** unchanged. With the filter off, the looks cost one uniform branch.
- **Canvas:** about +3%.
- **Gouache and Journal:** about +10% each.

Grass blades, water, spray and particles skip the surface pass.

## v2.35 — Storm shake, a cleaner path to the hut

**The camera shakes in the worst snowstorms (weather 7–10, when it's snowing).**
- **How it feels:** the gusts buffet you in bursts, and it gets worse the worse the storm.
- **Easing off:** it fades in and out with the weather. A finished shelter takes most of it off.
- **Not shaken:** sleeping, travelling and watching animals.

**The mountain path was re-planned into one clean line** (tools/summit-bake.js).
- **The old line:** it kept the planner's 3 m grid. It stepped in a staircase and doubled back on itself in short jinks. Its tread jumped up and down, and the cut ledge left jagged, shadowed facets down the face.
- **The new line:** the single-cell reversals are dropped, the staircase is simplified away (keeping the real switchbacks), and the line is smoothed and resampled every 2.5 m.
- **The tread:** it is averaged over about 35 m rather than 20 m, so it rides the slope instead of cutting in and out of it.
- **The top:** the first 100 m off the summit shelf hold an even grade, notched into the arête and built up over the dips, instead of dropping off the shelf in steps.
- **Cut banks:** both the banks and the shoulders below slope back further, so the 4 m mesh doesn't break them into spikes.

The path is now about 2.3 km, and a headless walk from the bottom still reaches Halvard's door.

**Cairn bug.** The mountain path's cairns were meant to be 140 m apart. A mismatched spacing (140 against 130) put one every few metres, a row of stone stacks crowding the path. They are now one every 90 m.

## v2.34 — Animals fight, weaken and die like animals

A new layer of motion sits over every four-legged animal (obmodels.js `actPose`, `deathXf`, `legR`). It covers the whole body: a lift and lunge, a pitch about the hind feet (rearing) or forefeet (head down), a roll and a twist. The legs answer each pose.

**Attacks, by family.** Each strike picks one move, so no two fights look the same.
- **Bears:** a side-swipe that winds up and whips across, a lunging bite, a two-shove maul, or rearing up on the hind legs, forepaws reaching, then slamming down.
- **Wolves and other dogs:** a crouch-and-leap with legs stretched out in the air, a quick snap, or a head-down shake.
- **Big cats:** a higher pounce, a rearing rake, or a snap.
- **Moose, elk and deer:** rear and strike down with the forehooves.
- **Bison, musk ox and boar:** head down and gore, tossing up at the end, or buck.

**Wolves at a kill.**
- **During the chase:** the pack's leaps and bites land on the prey. It flinches and staggers, and the blows weaken it.
- **The kill:** the killer gets it by the throat and shakes.
- **Feeding:** the pack tears at the carcass, heads down, pulling back and worrying at it.

**Hit.** Shot or struck, an animal flinches away from the blow and staggers to one side.

**Dying.** Nothing flops straight onto its side any more. How it falls depends on how fast it was going, and it falls to either side. Its legs fold under it as it goes, like a resting animal folding its legs.
- **Standing still:** either its legs buckle and it sways and topples, or it drops to its knees, then its hindquarters go and it slumps over.
- **At a run:** it pitches onto its chest and rolls, sliding on a few metres.
- **Afterwards:** the legs kick and jerk a few seconds, slower and weaker, until it is still.

**Weak.** Below about 45% health an animal shows it more and more:
- **Pose:** the head hangs and the body sags.
- **Gait:** it favours one leg, which barely lifts and drags. It sways as it walks and stumbles now and then.
- **Breathing:** heavier.
- **Pace and blood:** it can't keep up its pace (down to about half) and leaves blood as it goes.
- **Mending:** wounds slowly mend over about 15 minutes.

## v2.33 — You are the traveller

The traveller from the Birchwater shore is now the player's own body:
- **First-person arm:** it is his maroon coat sleeve, with the turned-back cuff and a bare hand. It used to be a wool sleeve and leather mitten.
- **Asleep in a shelter:** you are him, on your back under the blanket, instead of the old box figure.
- **Travelling home:** you watch him walk (from v2.32).

## v2.32 — Rivers rebuilt

**Fewer rivers, fewer connections.**
- **Fewer rivers.** Only well-fed drainage becomes a river now, so there are about 90 instead of about 150.
- **No joins.** Neighbouring reaches are no longer joined into one another, which had knitted every river to the next.
- **Nothing touches the valley.** Any river that ran into or out of the hand-made valley is gone, along with anything that only fed it. This removes the rivers that stopped dead at its edge, or sprang from it from nowhere.

**Narrower.** Rivers are now about 9 m wide at a source and never much over 20 m, more like the valley's own stream.

**Every river is carved from its own line.** The atlas grid, at 13 m a cell, couldn't hold a river narrower than a cell or two. So small rivers came and went along their length: the mountain chains broke into pools that never reached the main river.
- **How each river is cut.** Each one is now carved from its own line, in `riverCarve` in continent.js. Each reach has its own level (never rising downstream) and width. The water is level across, and the bed dips in the middle.
- **Banks.** The banks rise to meet the land. Where the land beside a river lies lower than the water, a low bank holds the river in.
- **Results.** All 2,657 centreline samples outside the valley are wet. Water standing above dry ground fell from about 300 spots to 42, mostly waterfall lips and mouths. Small ponds perched on slopes fell from 166 to 15.

**The outlet runs with the ground.** The river leaving the valley no longer slopes straight down to the lake. Its level now falls with the ground it crosses, so it never stands above the fields. Past the valley's edge it is carved like the rest.

**v2.31's bank clamp is gone.** Holding every river under its lowest bank had dried long reaches into chains of puddles.

**The summit is flatter, and the cabin overlooks a cliff to the south.** The top is now a level shelf all round the cabin, with room for the fire. The door looks south over a sheer drop. The other sides fall in a short rock step and then steeply. The mountain path now leaves the shelf to the east, along the arête, and was re-planned and re-cut. A headless walk from the junction still reaches the door.

**Travelling home uses the real trees.** A few of each kind of tree are grown once, the first time you travel, then set down along the route as copies, turned and sized to the spot. That costs about 4 ms per 128 m square instead of 16. The traveller is now your own character: it is him you watch walk home, so he no longer stands on the shore at spawn as well.

## v2.31 — Glitch sweep: floating water and the hole in the sea

I scanned the whole island on an 8 m grid for water standing above dry ground, small ponds perched on slopes, terrain seams, and trees or rocks on the paths. I checked what the scans flagged with screenshots, then fixed what was wrong:
- **Rivers no longer float.** Along some reaches, the atlas held the river surface several metres above the fields either side, so the river looked like a slab of water standing on the land. The worst was the outlet river south of the valley, which sat up to 7 m proud. Each river cell is now held at least half a metre under the lowest dry ground within 20 m. This affected about 9,100 cells. Lakes keep their single flat level.
- **No more ponds stuck on hillsides.**
  - Scraps of river a few cells across, left where an atlas river fades out on a slope, are dried out.
  - Where the valley blends into the outer terrain, dry ground's hidden water level was measured from the blended ground. In places this made it come out above the surface, as a flat green pond tilted on the slope. This is fixed.
  - The valley's stream now keeps a level surface as it leaves the valley, instead of a sheet tilted across the hill.
- **The mountain path had ponds in it.** Cutting the ledge into dry ground left the hidden water level above the new tread. The water level is now lowered with the cut, so no point on the path is wet. The ledge also fades out over the last 40 m before the valley, where the ground can't be cut, which removes a 1.7 m step at the edge.
- **The hole in the sea is gone.** Beyond about 4 km, far water was dropped along with far land. That left a gap between the island's own sea and the open sea, which showed the sky as a pale slab on the horizon. Water is now kept out to 12 km.
- **Nothing stands on the footpaths.**
  - Outside the valley, trees and boulders no longer grow within about 3.5 m of a footpath. Before, about one in forty landed on a path.
  - In the valley, where the trees and stones were placed long before the paths, the paths now step round them. 67 were in the way before; now 2 remain, and those are where two sit side by side.

## v2.30 — The Three Fingers, and the long way up

**A new summit.** Astra's square plateau and planar spire are gone. The Three Fingers is now a horn of steep faces between sharp arêtes, with ribs and gullies down every face. It uses the same ridged rock as the rest of the range, and it eases out into the mountain it stands on.
- **The top.** It is a perch just big enough for Halvard's cabin and a scrap of ground in front for his fire. The perch stands on a rock step, so the ground falls away the moment you look over any edge.
- **The cliff.** Behind the cabin, the north face drops away sheer, so the hut sits right on the lip.
- **The surroundings.** A knife-edge arête runs east to the long ridge, and the two lesser fingers stand to the west and south-east. All of this is in `crownHeight`, `crownPeak` and `horn` in continent.js.

**The mountain path.** This is a new path from the footpath junction under the mountain's south-east shoulder up to Halvard's door.
- **The journey.** It climbs about 430 m over roughly 2.5 km, which is about ten minutes on foot. It goes up through the forest, across open slopes, along the spurs and over the arête, with real switchbacks where the faces steepen.
- **How it was planned.** It was laid out once over the mountain's true shape, with a cost for turning so it runs in long legs and proper hairpins. It was then baked into `js/summitpath.js`. The tools are `tools/summit-route.js` and `tools/summit-bake.js`, run through `tools/probe.cjs`, then `tools/summit-write.py`.
- **How it is cut in.** The terrain cuts it in as a ledge: a flat tread about four metres wide, with a cut bank above and a short shoulder below. The banks slope back roughly as far as they are high, so a deep cut reads as a bank, not a wall.
- **How it looks.** It is a worn track, dark against the snow, with cairns along the way.
- **Clear of obstacles.** Trees and boulders keep off it.
- **Steep sections.** Near the top you scramble, slowly, wherever it is steep.
- **Travel.** It joins the footpath network at the junction, so **O** can walk you home from the lookout.
- **Tested.** A headless walk from the junction reaches the door.

**People.** Boots are 10% bigger and hands 20% smaller, in the game and in /test.

**IDEAS.md** collects the story brainstorm for later: farm bounties, trophy antlers, the death in the storm and the paw prints. None of it is built yet.

## v2.29 — Clear windows, a lit room, a deck you can walk round

**Glass.** The cabin's windows are now clear glass, drawn last and see-through. From inside you see the railings and the mountains. From outside you see the lit room.

**The lantern lights the house.** It is about twice as bright as before, so the room glows warm at night and the light carries out through the windows and onto the deck.

**The deck walks properly.** The collision round the cabin was rebuilt to match the real walls and railings. There is a clear walkway all the way round the hut: about 60 cm at the sides and 30 cm along the back. The furniture only blocks you inside. The front wall no longer catches you at the corners. The two porch posts are solid.

## v2.28 — Halvard's home

**Inside the lookout.** The cabin is now furnished as Halvard's home:
- a lantern hung from the tie beam, which is a real light source and glows warm across the room and out onto the deck at night
- a second bed under the front window, made up with a blue blanket
- a chair at the desk, and a table with a plate, a mug and a second chair by the door
- shelves of tins, jars and books over the bunk, a pot on the stove and firewood stacked beside it
- his coat and hat on pegs by the door, and his rifle above it

**The cabin is solid.** You can climb the six steps and walk the deck and the floor inside. You bump into the walls, railings and furniture. **F** opens and closes the door when you face it, and the door takes priority over talking to Halvard while you're looking at it.

**Halvard lives on his balcony.** He walks slowly round the hut and stops at the corners to look out at the mountains. Now and then he sits a while in his chair on the front porch, next to a crate with a mug on it. If you come up to him he stops and turns to you. The new human model walks with swinging legs and arms, and sits with folded legs.

## v2.27 — The new cabin and the new people

**The lookout cabin is Astra's glazed cabin.** The Three Fingers lookout now uses the cabin from /test:
- hewn log walls with real glass windows
- the board door Hollowmere uses, with a brass knob
- a hand-built rake to the roof

The cabin is one piece of code (`glazedWalls`, `hutDoor` and `layLookout` in places.js) shared by the game and the /test study. In /test, the glass stays see-through and the door is hinged.

**The human style.** People are now built from Astra's Halvard and traveller studies, with Halvard in his fur ushanka rather than the hood. The model lives in one place, `humanMesh` in humans.js. The /test portraits and walking pose draw it with their own light; the game draws it standing in the world's light and turns it to face you as you come near. Halvard uses it, and he now stands out on his balcony beside the door, looking down the mountain. A traveller in the same style waits a few steps from where you start on the Birchwater shore, so you can see it up close and have a word.

## v2.26.1 — Market court

Type /test in chat to inspect three character studies, the lookout, four houses and the market. WASD moves, drag or use arrows to look, Space and C change height. Escape returns to the original position. This is a free camera with no collisions or game progression.

## v2.26

**Walking home looks right.** You now face the way the path goes at each step, so you turn with its bends instead of lagging behind them. The camera swings round behind you more gently, always looking at you, so you stay in the middle of the picture through every turn.

## v2.25

**You start at Birchwater.** Play now puts you on the lake shore where the title screen looks out, facing the same way, so the title view simply becomes the game. This applies every time you press Play, not only on a new expedition. Hollowmere is about 2 km north, and O walks you there. Being knocked out still brings you round in Hollowmere. `/tp spawn` (or `/tp lake`) takes you back to the shore.

## v2.24

**Travel timelapse loads properly.** The walk home crosses country hundreds of metres a second, much faster than the full world can be built. So while you travel, the world is streamed in low detail instead:
- **Trees:** each tree is a few simple shapes, such as one or two cones for a conifer or a rounded crown on a trunk for a broadleaf (flat for acacias). They are laid out like the real forest, cost about an eighth as much to build, and are built ahead of you along the route.
- **Left out:** grass, shrubs, rocks, game trails and animal streaming.
- **Terrain:** it uses the coarser step except right round you, and it is also built ahead of you. Each frame gives a larger share of its time to terrain while you travel.
- **Arrival:** the full-detail world is built behind the fade as you arrive.

## v2.23

**Travel home (O).** "O · Travel to Hollowmere" is always shown in the prompt line above the health bars, for now. Press O to walk home as a 5–10 second timelapse:
- **The route.** You head across country to the nearest footpath, going round water and cliffs. Then you follow the footpaths by the shortest way to the village and walk the last few steps in.
- **What you see.** The camera follows from behind and above as you walk with a pack on your back. The caption counts down the distance left and shows the time of day.
- **Time and vitals.** The world runs on for as long as the walk would really take at walking pace, so the light changes, animals move about, and hunger and thirst drop. A long walk can't kill you on the way.
- **Controls.** Esc pauses the walk. O again stops you where you are.

## v2.22

**Drinking spots round Birchwater.** The hand-placed drinking spots now ring Birchwater, the lake on the title screen. There are six spots on its shore: east, north-east, north-west (in view of the title screen), west, south-west and south-east. The river's inflow and outflow are left alone. The three spots from v2.21 are gone, because those coordinates were meant for this lake. Each spot is joined by a trail to the nearest crossroads that a path can reach. If its own trail cell has no crossroads, a neighbouring cell's is used, so a spot is never left unconnected.

## v2.21

**Drinking spots.** There are three new drinking spots, each joined by a short trail from the nearest trail crossroads so herds use them like any other. Each sits at the nearest dry bank to the coordinates you gave:
- X 7 Z 147 is in the river, so its spot is on the bank at X 14 Z 147.
- X 16 Z −8 is at the lakeside, so its spot is right there at X 16 Z −7.
- X −53 Z 197 has no water within 66 m, so its spot is on the nearest bank of the same river, at X −28 Z 137.

**Film mode.** In the developer view, **P** toggles film mode, which removes everything from the screen except the world (no labels, interface or hand), for recording footage while flying.

## v2.20

U hides the interface (and your hand) anywhere in the game, not only in the developer view. Press it again to bring the interface back.

## v2.19

In the developer view, `/animals N` sets how many animals the land holds: `/animals 3` gives three times as many, and `/animals 1` is back to normal (up to 10, and fractions work). Every 128 m square gets N chances at a herd instead of one, each rolled separately, so the extra herds still follow the habitats and trails. Lowering it removes the extras straight away. The old species list is now `/species`.

## v2.18

In night vision, every animal has its own name label instead of one per herd ("Deer", not "Deer ×4"). A notably big or small animal also shows its size. Birds and fish keep one label per flock or shoal. The dotted lines are much fainter in night vision. The normal developer view is unchanged.

## v2.17

In night vision, animals and birds show through trees, hills and everything else. Each one shows just its name (for example "Deer ×3") in plain text in the label font. There are no diamonds, boxes or point labels; the dotted trail and goal lines stay. The normal developer view is unchanged.

## v2.16

**Pause.** Esc now pauses the game exactly as it is, with nothing else changed: you stay in the developer view, flying, sitting or spectating. The interface stays up, and a pause icon in the middle turns into play under the pointer; click to carry on. The landing page appears only when the game first starts, and never shows the developer view. Every session starts outside it.

**Night vision.** It now has a green phosphor tint, with animals and birds white-hot against it.

**Developer view.** Labels have no background boxes, and each animal in a group gets a small diamond in the group's colour.

**Interface.** "Free flight" is no longer shown with the coordinates, and the spectating readout is gone. The command box is small, sits at the bottom right and uses the label font, with its messages above it on a see-through background. The Play button is a softer yellow.

**The lookout beacon.** After dark, the keeper's fire on the Three Fingers glows on the summit from up to 6.5 km away, wherever the ground doesn't block your line of sight to it.

## v2.15

Night vision (B in the developer view) is rebuilt to work like a thermal or night-vision scope. The world is drawn in brightened black and white, lifted out of the dark. Animals and birds are drawn solid green, without fog, so they stand out at any distance and in any light. The quest tracker now sits on the left, vertically centred, with no background.

## v2.14

Flying is now part of the developer view: type `/dev`, then `/fly` or double-tap Space. Leaving the developer view lands you. `/dev` is now the only way into it; the backquote key and `/labels` are gone. The hotbar stays on screen while you fly. In storms, tree crowns lash quickly with a fast shiver, as in high winds, instead of swaying slowly further. The Play button is now a smaller yellow pill, with the same text, and the title and button sit in the middle of the screen.

## v2.13 — Hacker view

Goal lines are now dotted, like the trails. Every label sits centred above its diamond. Marks on the same spot (a herd's goal and a drinking place, say) merge into one nested diamond with a combined label. Labels never overlap: one that would collide lifts clear, with a thin leader line back to its diamond. In the hacker view, **B** (or `/nv`) toggles night vision: the scene turns green and bright, and every animal, bird and person near you glows through it, sized to them. **U** hides the rest of the interface, including the hand, leaving only the view and the labels. Leaving the hacker view turns both off.

## v2.12 — Interface, landing page and performance

**Landing page.** The landing page is now a live view of Birchwater lake. Animals move, the water ripples, and the light follows your own clock. It shows the big title, a Play button, the version at the top left and the sound, controls and fullscreen buttons at the top right. Play takes you to where you left off, or to Hollowmere on a new game. The Fly, Walk and Hollowmere buttons and the Viewpoints menu are gone. Use `/fly` to fly, `/tp home` to go back to Hollowmere, and `/tp` with a place name for anywhere else.

**HUD.** Coordinates are small at the top left, with no icon. The time is under the minimap. Weather and temperature stay at the bottom left; neither panel has a background. Health, hunger and water sit above the hotbar. The warmth bar and the flight-controls strip are gone. The HUD stays up while the pack is open. The main quest's target shows as a yellow marker on the compass with its distance, in place of the arrows on the minimap's rim. Place names appear only as you approach and fade as you arrive.

**Weather.** It changes gradually as you cross into new country: the temperature over about half a minute, and the sky, fog and rain over about ten seconds.

**Camp.** Shelter and fire bars have no frame. Their fill runs green, then yellow, then red, and is slightly transparent. On the log seat, fast-forward is now ×20 and is controlled from the prompt line above the health bars.

**Trees.** Tree canopies sway noticeably more in the wind, and more again in storms. Shrubs and grass stay gentle.

**Hacker view.** `/dev` (or `` ` ``) toggles the hacker view. The developer panel (Ctrl/⌘+S) and the system readout are gone. Game trails now show as dotted white lines.

**Performance.** The hand-built start valley (about 6 million vertices) used to be drawn in full from anywhere on the island. Beyond 1.3 km it is now drawn from a light stand-in made from its own heights, without trees, just like the rest of the island beyond tree range. Per frame, Hollowmere drops from about 7.2 million vertices to 3.7 million, and Pine Hollow from 5.6 million to 4.0 million. The minimap redraws 15 times a second instead of every frame. Small events (a bird landing, a bed taken, a tile finishing) can no longer redraw the whole shadow map more than once every 2.5 seconds. `node tools/soak.cjs [minutes]` stands still and reports the work per frame and the size of everything the game keeps. Over 20 minutes nothing grew.

## v2.11.1 — Three Fingers

South-facing summit cabin at X 99, Z −1435, 789 m. Follow the wider eastern ridge from Frostgate to the porch and keeper’s fire. The fire is a permanent scenic light and does not consume player fuel.

## v2.11 — The northern road

Rebuilt the settlement architecture within the existing plots and gave the summit cabin a snow roof, glazed walls, guy wires and a roped approach. The cast now wears individual trade outfits. Look for paw pads, claw marks and a journal on the wrecked sledge on the Rimeshelf. New first-person meshes live in js/kit.js.

The drainage pass captures nearby parallel tributaries, adds feeder streams and shapes narrow rocky runs on steep ground. The starting valley and atlas share one interpolated river course across their join.

A browser survival prototype. It combines **The Fells**, a 10 × 10 km low-poly island, with the
**wildlife of Outdoor Boys**. You can walk or fly anywhere and watch the animals move along game
trails. You can chop trees, build and upgrade shelters, light fires, keep warm, shoot a bow, and use cheats. Shelters,
fires, felled trees and your logs save in the browser.

Open `index.html` in a desktop browser with WebGL (GitHub Pages works). `The-Fells.html` is the
same thing as a single file; rebuild it with `python3 tools/bundle.py` after editing.

## v2.10 field notes

The game is now called **The Last Expedition**. It no longer crashes when a wounded animal charges with the hacker view on: the charge, bear-fishing and seal events called a log removed in v2.7. Arrows stay stuck in the animal they hit and move with it. Butchering switches to the knife automatically. Shift and a number no longer jump to a viewpoint, which had been sending anyone who crouched while changing tools back to the start. The **Hollowmere** button on the pause screen (or `/tp home`) takes you back to where you arrived, and `/tp` also accepts any settlement name. Coordinates now sit small at the top left, and the biome name is bigger. The hacker view is all white except its diamonds, which keep their colours, and every animal now has a diamond. The yellow hub rings are gone. Bison and musk ox have their own models: a hump, a shaggy mane, a beard and a low head, plus a long skirt and swept horns for the musk ox.

## v2.9 field notes

**The story.** You arrive in Hollowmere. Wren Ashby at the outfitters sends you to Edric Thorne, who needs deer hides for Lord Venn's coat, and Hettie Marlow at the smokehouse starts you on the story of Halvard Lunde. Halvard was a legendary expeditioner who came back alone from the Rimeshelf twenty-two years ago and went up into the mountains. Aldric the Huntmaster, Maud the miller at Millbrook, Ewan the shepherd at Cragfold and Sigrid the trapper at Frostgate lead you north. At the top of the Three Fingers, Halvard tells you about Nanurluk, the Pale King: a polar bear 2.6 times normal size that killed his friend Jonas Brekke. Find its signs on the Rimeshelf (prints, a kill, and Jonas's camp with his journal). Then stay out on the ice until it decides you're food, ideally at night with a fresh kill nearby. Draw full and aim for the head. It won't come close to a burning fire. There are 11 main quests in 5 chapters.

**Places.** Hollowmere, plus six smaller settlements, all on the footpaths: Millbrook (a mill on the western plains), Cragfold (shepherds in the highlands), Gullhaven (fishers on the east coast), Emberwood (woodcutters in the autumn woods), Tamarind Landing (traders at the rainforest edge) and Frostgate (trappers in the north). Each has people with their own tasks, ten side quests in all, including one for Jonas's sister in Gullhaven. Aldric's hunting contracts open once you've proven yourself. The buildings are deliberately simple placeholders for the art pass.

**Three Fingers Lookout.** A bare-bones lookout on the highest peak in the north (735 m), reached by one long, steep path from Frostgate. Off the path, slopes past about 50° can't be climbed. Steep ground slows you everywhere. The summit has its own weather: about 15° colder, constant wind and frequent blizzards.

**Quests on screen.** The tracker under the minimap shows the current chapter, quest, step and progress, plus side quests and contracts. Gold `!` marks people with work for you, `?` people a quest needs, and orange the main story. Where a step sends you is ringed on the minimap, or shown as an arrow on its rim with the distance. Your position now saves, so you continue where you left off.

**Camp.** Every finished shelter has a log seat beside the fire. Sit on it with F, then press Space to wait at ×30. Waiting stops by itself when animals come within 90 m, and tells you what and where. Set up by a trail and let them come to you. The sleep timelapse now watches from behind the shelter, over the fire and out across the country. Placing a shelter clears the scrub around it.

**Animals.** Sizes vary: most are ordinary, but 1 in about 50 is 1.5× normal size and 1 in about 10,000 is twice normal size (the same odds for small ones). Big animals are tougher and hit harder. Big rocks stay well clear of game trails, and animals now walk around obstacles rather than through them. In the hacker view (`` ` ``), hubs where three or more trails cross are ringed and labelled with the herds there. Herds linger at hubs, so that's where the animals are.

**World and interface.** Steep stretches of river (such as at X 3856 Z 767) narrow into rocky cascades instead of tilted sheets. Rivers that stopped short of the sea (such as at X 4412 Z −774) now run on to the shore. The compass is smaller and higher, with the biome or place name beneath it. Weather and time are now at the bottom left. The minimap now lines up with the world. Bushes sway less in storms. The jungle is a little denser, with rain pools in its hollows.

## v2.8 field notes

**Hollowmere.** A medieval market village stands where the footpaths meet in the middle of the island (`/tp village`). It has timber-framed houses with thatch and shingle roofs, striped market stalls, a well, banners and villagers going about the square. Aldric the Huntmaster, by the notice board, shows a `!` when he has work for you and a `?` when you have a finished task to hand in. Press F to talk to him. There are 24 tasks, starting with two deer and rising through wolves, elk, bears, musk ox and pumas to polar bears and jaguars. Each tells you where the animal lives and pays in coins. The current task is shown under the forecast.

**Fighting.** Animals have health: deer drop to one good arrow, while a grizzly takes two or three, and the knife stabs at close range. Wounded bears, wolves, boar, bison, moose, musk ox, big cats and wolverines often turn and charge instead of running, and they will follow you out of their range. A hungry polar bear may come for you unprovoked. A red edge marks each hit. If you are mauled, you wake in Hollowmere.

**Controls.** E opens the pack. F interacts (talk, pick, butcher, feed or light a fire, sleep, drink). Hold R to zoom. Double-tap Space to fly.

**Minimap.** A round, RuneScape-style minimap sits in the top right. It turns so the way you face is up. It shows the land, rivers, footpaths and game trails, Hollowmere, your shelters and fires, and animals as dots: red for those that can hurt you, yellow for the rest, and white for birds. Scroll over it to zoom, and click the compass to face north.

**Camp.** Every log you add makes a fire bigger and hotter. Each shelter type keeps you a different amount warmer, and less so as it wears. Storms wear shelters faster. Bars over shelters and fires show their condition, and G repairs a shelter. Sleeping is a ten-second timelapse that watches you sleep by the fire while the night runs about a hundred times faster, and you wake at dawn.

**Wildlife.** Berry bushes grow in suitable biomes: you can pick them with F, and bears feed at them. Hungry bears fish for salmon in rocky shallows. Animals plan a route round cliffs and steep ground instead of getting stuck below prey on higher ground. Seals haul out on the shore, swim and dive, and bolt for the sea when threatened. They and other non-denning species don't use beds. A carcass that has been eaten or left to rot leaves blood and a few bones, which fade over a day or so. Each animal drops its own unique item, along with bones, big bones or huge bones depending on its size.

## v2.7 field notes

Type `/spectate` to follow the nearest loaded land animal. Move the mouse to orbit. Command or Ctrl with Right or Down advances one animal, including individuals in the same herd. Left or Up goes back. Escape or another `/spectate` restores your original position. Releasing the mouse can also pause the game.

White mountain goats spawn on northern mountain and snow terrain above 205 m. They can seek out steep shelves up to roughly 70°. Other land animals stop near 38°. Individual spawn checks include climate, biome, slope and dry ground. Explicitly named developer spawns still allow testing out of habitat. The AI log is hidden.

Space gives about 2.2 m of lift. Jump toward a boulder and land on its facets. Trees remain solid.

## v2.6 field notes

Fly over Thunder Falls at X −1906, Z −641. The upstream apron shares the lip of the curtain. The drop and channel width determine the plunge pool, and the wider outflow alternates rocky riffles with quieter reaches. The split cascade in the starting valley also extends into the water at both ends. Check the western confluence at X −2406, Z 67. Two tributaries now join the main stem earlier. Shorelines have moved, so inspect nearby saved camps.

Land herds seek beds in groves and beside rock ledges. A pause on the trail is a standing break. Backquote opens the developer overlay. Predator labels show the target species, herd ID and distance. Watch horses for gradual changes of gait, ear flicks and tail swishes. Stride follows distance traveled and animals with jointed legs fold them to settle.

## v2.5 field notes

Press R to toggle 10× zoom. V rotates a building plan. Pause and click the coordinates to copy them. I or Tab unfolds three rows of ten slots above the hotbar. Click meat near a burning fire to cook and eat it. Face fresh water within reach and press E to drink. Sprinting increases consumption. Empty reserves or extreme cold cause damage. High reserves and warmth allow recovery. Exhaustion returns you to Birchwater with your gear.

Coastal slopes are graded before basin filling. River segments interpolate their levels, with rock and foam density driven by slope. This is a static drainage model. Lake volume does not change over time. Check old shoreline camps after the update. Thunder Falls can move as drainage changes.

Run `node expedition-check.cjs` for gameplay checks. Run `node bench.cjs` for a 240-frame simulated flight with a stub graphics context. Columns show samples, median, p95, p99 and worst times in milliseconds. Timings include nested work and exclude GPU costs.

## Controls

| | |
| --- | --- |
| Look · move | mouse · `W A S D`, double-tap `W` to sprint, `Shift` or `C` crouch, `Space` jump |
| Pack | `E`, `I` or `Tab` (right-click an item to drop it) |
| Hotbar | `1` axe · `2` hammer · `3` knife · `4` bow · `5` tinderbox · `6–8` your logs (`Q` previous) |
| Use what you hold | click (hold and release to shoot the bow) |
| Use what you look at | `F`: talk, pick berries, butcher, light or feed a fire, sleep, drink |
| Shelter plan | `V` turn it · right-click cancel · `G` repair |
| **Commands and cheats** | `T`, `/` or `Enter` opens the command box. `/help` lists them all |
| Free flight (developer view only) · find wildlife | `/dev` then `/fly` or double-tap `Space` · `N` |
| Viewpoints · back to Hollowmere | the Viewpoints menu · the Hollowmere button (or `/tp home`) |
| Hacker view (AI goals and lines) · developer panel | `` ` `` · `Ctrl/⌘ S` |
| 10× zoom (hold) · sound · controls · release cursor | `R` · `M` · `H` · `Esc` |

### Commands

`/speed 10` (the whole world runs 10× faster, so you can watch the animals; `/speed 1` to go back) ·
`/time 16` (or `dawn`, `noon`, `dusk`, `night`) · `/timescale 10` (the clock only) · `/freeze` · `/weather storm 4`
(`clear`, `fair`, `cloudy`, `fog`, `rain`, `snow`, `storm 1–6`, `blizzard`, a level `1–10`, or `auto`) ·
`/spawn deer 3`, `/spawn animals 2`, `/spawn birds`, `/spawn eagle`, `/spawn fish`, `/spawn pike`, `/spawn geese`,
`/spawn starlings` · `/despawn` · `/tp 200 -400` or `/tp thunder falls` · `/pos` · `/fly` · `/walkspeed 3` · `/dev` ·
`/give all 30` · `/build cabin` · `/fire` · `/warm` · `/clear` · `/wildlife` · `/labels` · `/fps` ·
`/animals`. Up and down recall earlier commands; Tab completes.

## What's new in v2.4

- **Sprint by double-tapping W**, as in Minecraft: about three times walking pace (11 m/s), with a slight
  widening of the view. **Shift crouches** (C still does too): slower and quieter, and animals let you closer.
- **Butchering**: anything that dies, to your bow or to a predator, leaves a carcass. Hold the knife (3) and
  click it, or press E, a few times to take its meat, bones, and its hide, pelt, antlers, horn, tusk, fleece or
  feathers. Each of the 50-odd animals gives its own.
- **A 30-slot pack** (`I` or `Tab`) with Outdoor Boys' loot icons. Items stack to 50; right-click one to drop it.
  Your logs are listed underneath.

## What's new in v2.3

- **Coordinates**: bottom left shows where you are, `X … Z …` (x runs west to east, z north to south), the same
  numbers `/tp` takes, so you can name a place.
- **Bedding sites** (`js/beds.js`): worn, darker patches of earth just off the game trails, one in most 150 m
  squares, many with a boulder or a clump of bushes at their back. Grazers walk to the nearest one at night (and
  now and then at midday) and lie down there together; hunters lie up at midday after a meal. Hacker view marks them.
- **Footpaths for people** (`js/paths.js`): 31 paths, about 37 km, join the viewpoints and the middle of the
  island, routed round water and steep ground. Near the middle they're wide, well-trodden gravel; towards the
  edges they thin to faint tracks with a cairn here and there.
- **Groups that move like the real thing**: horses, bison, cattle, sheep and reindeer travel as a wide, loose band,
  each drifting about its own place, stopping for a mouthful and trotting to catch up; deer, elk, moose and goats
  walk in file in the leader's footsteps with the gaps opening and closing; wolf and coyote packs keep a loose file
  with one ranging out to the side; bears keep their young close; monkeys, coatis, peccaries and capybara move
  as a tight, busy clump.
- **The whole group drinks**: each animal takes its own place along the bank, side by side, and drinks.

## What's new in v2.2

- **Trails are clear**: trees and rocks only grow once the trails in that area are known, and a stone never sits
  on a trail (big stones shrink or are left out). An animal stalled against a trunk or rock walks through it for a
  few seconds, as in Outdoor Boys, so nothing circles a rock any more.
- **Fleeing that feels real**: each animal runs until it's well clear (deer, elk and pronghorn about 130 m, hares
  70 m, cattle and bison 50 m), tiring as it goes. Then it stops, looks back at what scared it, and moves off
  somewhere else, never straight back towards the threat.
- **Going somewhere on purpose**: at each trail junction an animal takes the trail that turns least from the way it
  was heading. If it has to turn round, it stops and rests for a while first.
- **Hunting**: a hunt now has stamina on both sides. Wolf and coyote packs run prey down over a long chase (up
  to about 75 s), fanning out to come in from both sides; big cats stalk close and make one short rush; bears are
  in between. A hunter that won't make the kill tires, pulls up and stands winded. Tired prey is easier to catch.
  A kill leaves a carcass where the prey fell, and the hunters stay and feed at it.
- The look-at label is gone, and the hacker-view labels are simpler: name, what it's doing, food and water
  (and stamina in a chase).

## What's new in v2.1

- **`/speed 10`** runs the whole world ten times faster (animals, birds, fish, weather, the clock, fires) while
  you move at your own pace, so you can sit and watch the wildlife. A ▶▶ ×10 tag shows in the top bar.
- **Felled trees keep their model**: the tree that falls is the very same tree, rebuilt into its own buffer and
  tipped over (with a small bounce as it lands), not a stand-in.
- **11 more animals**, on Outdoor Boys' bodies with their own coats: black, brown and sun bears, elk, red deer,
  roe deer, pronghorn, bison, coyote, badger and river otter.
- **Animals in the right places**: a hand-written table says which animals live in each of The Fells' 21
  biomes and how common they are (reindeer and musk ox on the tundra, highland cattle and red deer on the
  moors, bison and pronghorn on the plains, capybara and caiman in the wetlands, jaguars and monkeys in the
  rainforest…). Herds pass over trails that lead out of their country, and one that ends up outside it after
  a chase heads home.
- **River crossings** use shallow fords. Herds sample both approaches, check the width and depth, then follow the leader in file. The wading limit scales with species size and never exceeds 60 cm. Deeper channels remain in the landscape.
- **Smarter animals**: predators stalk at a walk while far off and charge when close; herd members each get on
  with their own thing when the herd pauses (grazing, looking about, shuffling).
- **Hacker view** (`` ` `` or `/dev`): every herd shows its id, state, food, water, speed and biome, with a
  line to where it's going (green trail, blue water, cyan river crossing with the ford marked, red to its
  prey, orange from what it's fleeing, yellow to you when it's watching you), birds show their next roost,
  thermals and stoops, and shoals show their target. A system
  readout shows the frame rate, sim speed, weather and counts of every state.

## What's new in v2.0

Most of this comes from Outdoor Boys (OB), ported into The Fells.

- **OB's original blocky animals** (from OB v16.28, before the low-poly restyle), for every land animal,
  and its blocky birds and fish too. `tools/build_ob.py <path to an OB checkout>/js` rebuilds `js/obmodels.js`.
- **Birds that live like OB's** (`js/birds.js`). Roosts across the map: crags and sea stacks streaked white,
  bleached dead snags, standing stones, stones on the bank. Flight lines join each roost to its three
  nearest. A flock works along them from roost to roost as one loose, shifting cloud, and the lead bird
  decides when to move on. The roost decides which birds use it and the climate band decides the species
  (snowy owls in the north, macaws in the rainforest, gulls on the coast, ducks and herons at the water).
  Eagles and condors ride thermals and stoop on hares and grouse. You, big animals and predators flush
  perched birds. Geese cross the sky in long V's by day and starlings wheel at dusk.
- **Fish** (`js/fish.js`): OB's shoals of trout, grayling, salmon, perch, pike, carp, mackerel, cod and more,
  by river, lake or sea and by climate. They swim within the water and dart off when you come close.
- **Wildlife AI polish**: herds start on their trails; grazers stop and stare before they bolt (crouch to
  get closer, sprint and they go); panic spreads from herd to herd; fleeing animals run straight away and
  only bend round water and drops; hunters tire and give up; grazers bed down at night.
- **OB's building** (`js/build.js`): hold the hammer and click for a see-through plan (red, with the reason,
  when it can't go there). `V` turns it; click again to set out the frame, then build it a log at a time.
  Walk off and it stands half-built. Click a finished shelter to upgrade it, lean-to → bivouac → log cabin,
  from the same wood. Better wood lasts longer, storms wear shelters down, `G` repairs. Each has a fire
  patch in front; sleep in it after 19:00 to wake at dawn.
- **You can see what you hold** (`js/held.js`): OB's first-person arm with its axe, hammer, knife, bow and
  tinderbox, bobbing as you walk and swinging as you work. The bow draws and shoots arrows that fly under
  gravity and stick; a full draw drops small and middling animals. Felled trees topple away from you.
- **Weather by place, as in OB** (`js/weather.js`): a 1–10 level from local weather, the climate band, night,
  height, passing fronts and calm spells, moving a step every half minute so storms build and clear.
  Rain and snow fall in 3D and are driven by the wind, fog closes in, lightning flashes with thunder after
  it, trees sway harder in storms, and the sky has dawn, dusk, clouds that thicken and a moon. This also
  fixes v1.3's clock, which kept the world dark until 20:40.
- **Fire and warmth**: light a fire with the tinderbox or `E` (a log each); it lights up the night, burns
  down faster in rain, and can be fed. A warmth bar under the hotbar drains in cold, wind and wet and comes
  back by a fire or under a roof. When you're cold the screen frosts over and you slow down.
- **OB's fonts, icons and sounds**: the RuneScape fonts, OB's hotbar and weather icons, and its chop,
  tree-fall, birdsong, owl, raven, geese and footstep recordings (by surface).

## What's new in v1.2

- **Shadows for everything.** The shadow map now follows you and includes the outer terrain,
  streamed trees, rocks and logs, with soft filtered edges. It's redrawn when you've moved far
  enough or new trees stream in nearby, and widens when you fly high. Animals have their own small
  shadow map, redrawn every frame.
- **Higher-poly terrain** (`js/terrain.js`). 256 m blocks around you are rebuilt at 4 m, then 8 m
  (to 1.8 km, and to 3.2 km on mountains), instead of the old 16 m grid. Mountains get ridged crags,
  lowlands get small relief, biome colours blend and rock shows on steep faces. Vertices are
  jittered so slopes don't read as squares. Tiles build a few milliseconds per frame.
- **Shores like the valley lake.** Water and shorelines are built at 4 m, with stones and ripples,
  reeds in the shallows and lilies on still water. The sea now carries on to the horizon.
- **The valley river reaches the lake.** The stream past Riverbend continues south out of the
  valley to the big lake about 2 km away, falling all the way.
- **Thunder Falls.** A 130 m waterfall in the north-east range, chosen by the hydrology on a
  river that carries on below it, with a gorge, plunge pool, foam, mist and spray. It has its own
  viewpoint.
- Birch bark marks are flush bands (no more spikes), ground cover grows in random drifts rather than
  a lattice, and trails are drawn at 30% opacity.

## What's new in v1.1

- **Outdoor Boys' own animal models.** `js/obmodels.js` is OB's model code (models.js, game.js,
  rangehand.js, items.js, forage.js), lifted unchanged by `tools/build_ob.py` and run in its own
  scope. Its triangles are written in The Fells' vertex format. Each animal is rebuilt in local
  space (every frame close up, less often far away) with OB's gaits, knees, grazing and coat
  variants, and drawn with its position and heading. Re-run the script after changing models in
  Outdoor Boys.
- **Mouse look.** The mouse always turns the camera while you explore, and WASD only moves you.
- **New map** (`js/world.js`): seven climate bands from north to south, as in Outdoor Boys:
  1. Tundra coast and the northern range
  2. Forests and lakes (the starting valley sits here, unchanged)
  3. Highlands and moors
  4. Central plains
  5. Autumn, broadleaf and savanna country with a southern hill range
  6. Wetlands and swamps
  7. Rainforest and cloud forest along the far south

  There are 21 biomes in all, each with its own trees, ground cover and colours (`js/flora.js`).
- **Natural water.** A priority flood fills each basin to its spill height, so lake shores follow
  the terrain's contours. Flow accumulation decides where rivers form and how wide they are.
  River courses are smoothed, meander on flat ground and run straighter on steep ground, join as
  tributaries, and never flow uphill. The starting valley's stream continues south out of the
  valley.
- **Trails are subtle.** They're drawn as a faint, 22%-opacity wear with short grass still on them.
  Developer mode can show them at full strength.
- **Developer mode** (`js/dev.js`): labels over animals (species and behaviour; the herd leader
  is marked ★), trail hubs, lakes (area and level), rivers (width), viewpoints and the biome
  under the ground around you, plus a readout of fps, position, biome and band, and what's
  streamed in.

## Modules

`world.js` (biomes, terrain, hydrology) → `scene.js` (valley inset) → `shaders.js` → `trees.js` →
`falls.js` → `dressing.js` → `continent.js` (outer map) → `terrain.js` (detail tiles) → `trails.js` → `obmodels.js`
(OB's models) → `ecology.js` (herd decisions) → `fauna.js` → `birds.js` → `fish.js` → `jungle.js` → `flora.js` →
`bigfalls.js` → `dev.js` → `camp.js` (timber) → `weather.js` → `build.js` (shelters, fires) → `held.js` (hand, bow,
effects) → `field.js` (HUD, warmth, sounds) → `engine.js` → `input.js` → `console.js` (commands).

`node expedition-check.cjs` runs the game headless and checks weather, chopping, building, sleeping,
commands, hunting and drinking. `node landscape-check.cjs` scans the terrain.

The original Fells build was generated with GPT Astra 6.3.

## Known limits

- The deep rainforest is the heaviest view.
- Animals don't cast shadows (the shadow map is baked once at load).
- Beyond 1.8 km (3.2 km on mountains) the outer map falls back to its 16 m grid.
- Thunder Falls is built in code and is a first pass, ready for a modelling pass.
