# Sounds

Every sound in the game, made in code with the browser's own audio tools. There are no recordings yet. **None of it is in the game yet.** The listening page is for choosing favourites first.

**Paused.** The user has chosen: see [PICKS.md](PICKS.md). They want realistic sounds, so these are placeholders. [SOURCES.md](SOURCES.md) lists free recordings to start from.

The page lists the current game first. Sounds for things that may never be made (weapons, bosses, worlds, gadgets, classes) are folded away under "Ideas for later" and counted separately. [PLAN.md](PLAN.md) says what each of them is meant to be.

| Command | What it does |
|---|---|
| `npx vite -c sounds/vite.config.ts` | Opens the listening page while working on it |
| `npx vite build -c sounds/vite.config.ts` | Builds it into one file, `sounds/dist/index.html`, which loads nothing else |
| `node sounds/check.mjs` | Renders and measures every version, and updates the list below. Takes two to three minutes |
| `node sounds/check.mjs step/ music` | Only sounds whose id starts with one of these |
| `node sounds/check.mjs --level` | Works out how loud each new version should be and adds it to `levels.ts` |
| `node sounds/check.mjs --level step/` | The same again for these, after changing them. Run it before the check |
| `node sounds/check-page.mjs` | Uses the built page on a computer, on a phone, and without storage |
| `npx tsc -p sounds/tsconfig.json` | Type-checks this folder |

## How it fits together

| File | Role |
|---|---|
| `recipes/` | The sounds. A recipe is a small function that adds layers of notes, noise and voices |
| `recipes/ideas/` | Sounds for ideas that may come later |
| `band.ts`, `instruments.ts` | Music in beats and scale steps, and the instruments that belong to one world |
| `kit.ts` | What recipes are built from, and the mixer with the shared echoes |
| `worlds.ts` | What makes a world sound like itself: floor, crates, walls, echo, scale and tempo |
| `types.ts` | How a sound is described, and how loud and long each kind may be |
| `levels.ts` | Written by the check: how much to turn each version up or down |
| `play.ts` | Playing effects and loops. The game can use it as it is |
| `page.ts` | The listening page only |

A recipe looks like this. Frequencies with several values glide from one to the next, `d` is how long it lasts, `g` how loud it is.

```ts
(s) => {
  s.noise({ kind: 'pink', bp: [260, 1200, 340], d: 0.34, a: 0.13 });
  s.strike(s.world.floor, { t: 0.2 });
}
```

- **Repeats do not grate.** Effects vary a little in pitch and loudness each time. Tunes and anything with a fixed meaning do not.
- **Loops are made once**, then playing them costs almost nothing. What rings on past the end is folded back into the start, so there is no join. A piece of music holds 6 to 10 MB while it is kept, so keep only the ones a room needs.
- **Music starts before it is finished.** `playSoon` makes a loop in blocks and starts playing after the first one. The rest follow while it plays.
- **Loudness** is set for each kind of sound in `types.ts`, so a version is never picked just for being louder.

### How long music takes to make

Measured in Chromium on the build machine. **No real phone has been tried**, and a cheap one will be slower than one core here.

| | Before the first note | Whole loop |
|---|---|---|
| Four cores | 0.05 to 0.6 s | 0.3 to 1.4 s |
| One core | 0.1 to 1.5 s | 0.3 to 2.6 s |

The first version of this took 1.4 to 4.3 s on one core, with nothing to hear until the end. The echo is the dearest part: the castle and the mine, with the longest echoes, take two to three times as long as the jungle and the rooftops. If a phone struggles, shorten `hall` in `worlds.ts` first, then use fewer pads and bowed notes.

## Music that changes over

Calm, sneaking and fighting music in one world share tempo, scale and length, whichever versions are picked. On the ship that is 120 beats a minute, D minor and 16 bars. To change over:

1. Bake sneaking and fighting music when the room is entered.
2. On `alert`, play the "They notice you" sound straight away. It covers the change.
3. On the next beat, start the fighting music at the same place in its loop as the sneaking music. Fade it in over one beat and the sneaking music out over two.

`playSong` in `page.ts` does exactly this. "Hear sneaking turn into fighting" on the page plays it.

## Adding or changing a sound

1. Add or edit it in `recipes/`. New sounds get `{ batch: n }`, and a changed version gets `changed: n`, where n is one more than the last batch handed over. Set `BATCH` in `types.ts` to n. The page then marks them as new or changed.
2. Renaming a version forgets that it was picked.
3. Run the level command, the check, the build and the page check.
4. Update "Still missing" below when the game gains something new.

The check fails on silence, clipping, wrong loudness, sounds that are too long, clicks, DC offset, loops that do not join, sounds a phone speaker would lose, heavy sounds, and versions that are too alike. It also fails a weapon that would cover "They notice you" or a wind-up warning for more than 1.1 seconds. It cannot tell whether something sounds good. It also lists the closest pairs of different sounds, to keep enemies and weapons apart.

## All sounds

A star means it stays the same in every world.

<!-- list -->
### You

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Footsteps | `step` | move, exit, left (player), once per tile | Boot on metal / Soft suit step / Light tap |
| Sword swing | `sword-swing` | attack (style 'sword'), at the lunge | Heavy whoosh / Shimmering edge / Quick slice |
| Sword hit | `sword-hit` | attack (style 'sword'), at the hit | Meaty chop / Tearing slice / Ringing steel |
| Handgun shot | `gun-shot` | attack or burst (style 'gun') | Cracking pistol / Plasma bolt / Rail snap |
| Shot hitting cover | `gun-cover` | attack (hit.cover is true) | Dull crate thud / Ricochet / Splinters |
| Reload | `reload` | reload | Magazine click-clack / Power cell charging / Quick slide |
| Defend | `defend` | defend | Bracing armour / Shield hum / Locking plates |
| Hit blocked | `block` | attack, smash or charge (hit.defended is true) | Deep clang / Shield flare / Solid knock |
| Aim | `aim` | aim | Cocking the hammer / Lock-on / Steady breath |
| Ready shot goes off | `ready-shot` | snap | Snap shot / Locked plasma / Rail strike |
| Shove | `shove` | shove, when it had room | Body check / Pulse push / Quick shove |
| Shove into something solid | `shove-wall` | shove (hits is not empty) | Crunch into the crate / Metal wall slam / Thud and dazed ringing |
| You are hit | `hurt` | any Hit on the player | Grunt / Suit alarm / Sharp sting |
| You go down | `down` | any Hit on the player with hp 0 | Collapse / Suit powering down / Last heartbeats |
| Someone catches fire | `catch-fire` | burning (on is true) | Whoosh of flame / Flash flare / Struck match |
| Burning hurts | `burn` | burn | Sizzle / Lick of flame / Scorch |
| Healing | `heal` | heal | Med spray / Warm rise / Bubbling cell |
| Bonus action * | `bonus` | momentum | Adrenaline / Charged up / Bright double chime |

### Enemies

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| They notice you * | `notice` | alert | Low brass and drum / Alarm jolt / String stab |
| Crawler, unaware | `idle-crawler` | patrol (crawler) | Clicking to itself / Wet snuffling / Curious chirp |
| Trooper, unaware | `idle-trooper` | patrol (trooper) | Radio chatter / Suit breathing / Bored whistle |
| Brute, unaware | `idle-brute` | patrol (brute) | Slow heavy breath / Rumbling belly / Grumbling mutter |
| Crawler steps | `crawler-step` | move or patrol (crawler), once per tile | Claw skitter / Chitin rattle / Pattering feet |
| Crawler bite | `bite` | attack (style 'bite') | Snap of jaws / Wet chomp / Needle strike |
| Crawler hurt | `crawler-hurt` | any Hit on a crawler | Raspy shriek / Gurgling squeal / Sharp yelp |
| Crawler dies | `crawler-death` | any Hit on a crawler with hp 0 | Screech and crack / Splat and hiss / Winding-down chitter |
| Trooper steps | `trooper-step` | move or patrol (trooper), once per tile | Armoured boot / Servo step / Marching tick |
| Trooper shot | `trooper-shot` | attack or burst (style 'gun', enemy) | Rough rifle / Buzzing bolt / Hollow bark |
| Trooper hurt | `trooper-hurt` | any Hit on a trooper | Radio grunt / Armour crack / Static burst |
| Trooper dies | `trooper-death` | any Hit on a trooper with hp 0 | Cut-off cry / Suit failing / Armour clatter |
| Brute steps | `brute-step` | move or patrol (brute), once per tile | Ground shaker / Iron stomp / Padded thump |
| Brute wind-up warning * | `brute-windup` | windup | Rising roar / Charging siren / Three war drums |
| Brute smash | `brute-smash` | smash | Floor breaker / Shockwave / Hammer blow |
| Brute charge | `brute-charge` | charge | Stampede / Rocket rush / Bull snort and gallop |
| Brute hurt | `brute-hurt` | any Hit on a brute | Deep bellow / Thick hide slap / Annoyed huff |
| Brute dies | `brute-death` | any Hit on a brute with hp 0 | Last roar and fall / Slow collapse / Toppling tower |
| Stunned enemy loses its turn * | `stunned` | stunned | Groggy groan / Short circuit / Spinning head |

### Barrels and floor

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Hitting a barrel | `barrel-hit` | burst | Hollow drum / Punctured tank / Short clonk |
| Fuel barrel explodes | `blast-fire` | blast (barrel.leaves 'fire') | Rolling fireball / Double blast / Whump and flames |
| Coolant barrel explodes | `blast-ice` | blast (barrel.leaves 'ice') | Burst and freeze over / Shattering glass / Frozen gasp |
| Water barrel explodes | `blast-water` | blast (barrel.leaves 'water') | Crashing splash / Deep plunge / Burst water balloon |
| Fire burning | `fire` | loop while state.floor holds 'fire' | Campfire crackle / Roaring blaze / Small flicker |
| Fire goes out | `fire-out` | burning (on is false); floor (a 'fire' tile is gone) | Long hiss / Steam puff / Snuffed candle |
| Stepping on ice | `step-ice` | move onto an 'ice' tile | Creaking crunch / Glassy slide / Icy tinkle |
| Stepping in water | `step-water` | move onto a 'water' tile | Splashy step / Squelch / Single plip |

### Rooms and menus

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Your turn * | `your-turn` | round | Low double knock / Console wake-up / Soft bell |
| Enemy turn * | `enemy-turn` | enemyPhase | Dark drum / Falling signal / Muted gong |
| Button press * | `press` | main.ts: any click that does something | Solid switch / Soft blip / Tiny tick |
| Not allowed * | `invalid` | main.ts: applyAction returns ok false | Dead thunk / Low buzz / Falling boop |
| Undo * | `undo` | undo | Rewind swish / Tape flutter / Backwards blips |
| End turn asks again * | `end-ask` | main.ts: endTurn, first press | Two dull knocks / Question beeps / Held chime |
| Door opens | `door` | cleared (view.openDoor) | Heavy airlock / Powered slide / Quick swish |
| Med cell drops | `drop` | drop | Metal bounce / Humming cell / Glass clink |
| Room cleared * | `cleared` | cleared | Deep relief / Systems green / Rising bells |
| Run starts * | `run-start` | main.ts: play-run | Engines on / Launch sequence / Call to adventure |
| Life lost * | `life-lost` | lost, with lives left | Hollow toll / System restart / Falling notes |
| Run over * | `run-over` | lost, with no lives left | Into the dark / Signal lost / Slow farewell |
| Run won * | `run-won` | main.ts: the last room is cleared | Triumphant brass / Bright circuits / Bell celebration |

### Music

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Menu | `music-menu` | main.ts: the overlay is open | Drifting hull / Signal in the dark / Old machine hymn |
| Calm exploring | `music-calm` | state.status is 'exploring' | Empty corridors / Soft pulse / Distant machinery |
| Sneaking | `music-sneak` | state.status is 'fighting' and alertedAt is null | Held breath / Ticking clock / Something below |
| Fighting | `music-fight` | state.status is 'fighting' and alertedAt is set | Full drive / Slow burn / Breakout |
| Boss fight | `music-boss` | planned: boss room | The hive wakes / Queen's march / Swarm |

### Coming soon

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Spitter spits | `spit` | planned: spitter attack | Hacking spit / Pressure squirt |
| Acid lands | `acid-land` | planned: an acid tile appears | Thick splat / Bubbling spill |
| Acid sizzling | `acid` | planned: loop while state.floor holds 'acid' | Fizzing hiss / Slow bubbling |
| Parry * | `parry` | planned: parry | Blade deflect / Shield snap-back |
| Puzzle solved * | `puzzle-solved` | planned: puzzle solved | Locks releasing / Power flows |
| Puzzle failed * | `puzzle-failed` | planned: puzzle failed | Bolts slam shut / Refused |
| Secret found * | `secret` | planned: secret found | Something shifts / Curious sparkle |
| XP gained * | `xp` | planned: XP gained | Counting up / Warm absorb |
| Upgrade bought * | `upgrade` | planned: shop | Bolted on / Power up |
| Hive Queen roars | `queen-roar` | planned: boss entrance | Thousand throats / Shrieking bellow |
| Hive Queen calls her brood | `queen-call` | planned: boss calls | Clicking summons / Eerie song |
| Hive Queen dies | `queen-death` | planned: boss death | Long collapse / Bursting hive |

### Weapons

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Dagger swing | `dagger-swing` | idea: weapon swing | Two flicks / Sleeve and steel |
| Dagger hit | `dagger-hit` | idea: weapon hit | In and out, twice / Needle points |
| Dagger finishing blow | `dagger-finish` | idea: weapon hit, target falls | Stab and twist / Three in a row |
| Battle axe swing | `axe-swing` | idea: weapon swing | Long low arc / Heave and swing |
| Battle axe hit | `axe-hit` | idea: weapon hit | Chop and pull free / Split log |
| Battle axe finishing blow | `axe-finish` | idea: weapon hit, target falls | Felled like a tree / Double chop |
| Energy sword switches on | `energy-on` | idea: weapon ready | Snap and rise / Catching, then lit |
| Energy sword humming | `energy-hum` | idea: loop while it is held | Slow breathing hum / Restless crackle |
| Energy sword swing | `energy-swing` | idea: weapon swing | Bending hum / Passing roar |
| Energy sword hit | `energy-hit` | idea: weapon hit | Spitting contact / Clean burn |
| Energy sword finishing blow | `energy-finish` | idea: weapon hit, target falls | Through and through / Overload |
| Machine gun burst | `machine-fire` | idea: weapon fires | Soft chatter / Rattling mechanism |
| Machine gun hits | `machine-impact` | idea: shot lands | Row of taps / Walking up the target |
| Machine gun reload | `machine-reload` | idea: weapon reload | Feeding the belt / Drum and bolt |
| Machine gun empty | `machine-empty` | idea: fire with no ammo | Clicks running down / Motor with no load |
| Shotgun shot | `shotgun-fire` | idea: weapon fires | Boom, pump, shell / Barn door |
| Shotgun hits | `shotgun-impact` | idea: shot lands | Spray of pellets / Knocked off its feet |
| Shotgun reload | `shotgun-reload` | idea: weapon reload | Shell by shell / Break and slam |
| Shotgun empty | `shotgun-empty` | idea: fire with no ammo | Hollow clack / Loose pump |
| Laser rifle beam | `laser-fire` | idea: weapon fires | Whine, then beam / Three ticks, held note |
| Laser rifle hits | `laser-impact` | idea: shot lands | Burning through / Melting edge |
| Laser rifle reload | `laser-reload` | idea: weapon reload | Cooling vent / Turning the crystal |
| Laser rifle empty | `laser-empty` | idea: fire with no ammo | Whine that fails / Dying blink |
| Acid gun shot | `acidgun-fire` | idea: weapon fires | Pump, squirt, sizzle / Pressure hose |
| Acid gun hits | `acidgun-impact` | idea: shot lands | Slap and fizz / Eating through |
| Acid gun reload | `acidgun-reload` | idea: weapon reload | Tank filling / Canister twist |
| Acid gun empty | `acidgun-empty` | idea: fire with no ammo | Spitting air / Last drops |
| Frag grenade thrown | `frag-throw` | idea: grenade thrown | Pin and toss / Lever flies off |
| Frag grenade bounces | `frag-bounce` | idea: grenade lands | Iron clinks / Heavy roll |
| Frag grenade goes off | `frag-blast` | idea: grenade goes off | Crack and raining metal / Ripped steel |
| Stun grenade thrown | `stun-throw` | idea: grenade thrown | Set and toss / Static toss |
| Stun grenade bounces | `stun-bounce` | idea: grenade lands | Plastic taps / Beeping faster |
| Stun grenade goes off | `stun-blast` | idea: grenade goes off | Bang, then ringing ears / Static web |
| Cluster grenade thrown | `cluster-throw` | idea: grenade thrown | Rattling toss / Shaken tin |
| Cluster grenade bounces | `cluster-bounce` | idea: grenade lands | Splits open / Marbles |
| Cluster grenade goes off | `cluster-blast` | idea: grenade goes off | String of fireworks / Popping, then done |
| Shockwave grenade thrown | `shock-throw` | idea: grenade thrown | Humming toss / Winding up |
| Shockwave grenade lands | `shock-bounce` | idea: grenade lands | Magnet clamp / Rubber thump |
| Shockwave grenade goes off | `shock-blast` | idea: grenade goes off | Breath in, push out / Bass drop ring |
| Fireball gathers | `fireball-charge` | idea: spell starts | Growing roar / Kindling |
| Fireball thrown | `fireball-cast` | idea: spell cast | Roaring away / Whip of flame |
| Fireball lands | `fireball-impact` | idea: spell lands | Blooming flame / Splash of embers |
| Ice ball gathers | `iceball-charge` | idea: spell starts | Gathering glass / Frost creeping |
| Ice ball thrown | `iceball-cast` | idea: spell cast | Snap and streak / Cold rush |
| Ice ball lands | `iceball-impact` | idea: spell lands | Locks solid / Shard burst |

### Bosses

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Hive Queen spits acid | `queen-attack` | planned: boss attack | Three throats at once / Swelling and bursting |
| Hive Queen at half health | `queen-half` | planned: boss at half health | Faster and faster / Tearing free |
| Commander: theme | `commander-theme` | idea: boss room | Parade ground / Orders under fire |
| Commander arrives | `commander-entrance` | idea: boss entrance | Bugle call / Attention! |
| Commander orders a volley | `commander-attack` | idea: boss attack | Fire! / Artillery |
| Commander at half health | `commander-half` | idea: boss at half health | Call in the wrong key / Loudspeaker screams |
| Commander dies | `commander-death` | idea: boss death | Last call, unfinished / Radio goes quiet |
| Warden: theme | `warden-theme` | idea: boss room | The missing stroke / Locked gate |
| Warden arrives | `warden-entrance` | idea: boss entrance | Three tolls / Shield set down |
| Warden slams the shield | `warden-attack` | idea: boss attack | Bell slam / Edge of the shield |
| Hitting the Warden | `warden-shield` | idea: Hit on the Warden | From the front, then behind / Dull, then cracked |
| Warden at half health | `warden-half` | idea: boss at half health | Cracked bell / The fourth stroke |
| Warden dies | `warden-death` | idea: boss death | The bell falls / One last toll |
| The Twins: theme | `twins-theme` | idea: boss room | Question and answer / Two drummers |
| The Twins arrive | `twins-entrance` | idea: boss entrance | One calls, one answers / Footsteps on both sides |
| The Twins strike | `twins-attack` | idea: boss attack | Left, right / Clap together |
| One Twin is left | `twins-half` | idea: one of the Twins dies | No answer / Calling the other name |
| The last Twin dies | `twins-death` | idea: boss death | Both fall silent / Echo of an answer |
| The Foreman: theme | `foreman-theme` | idea: boss room | Work song / Double shift |
| The Foreman arrives | `foreman-entrance` | idea: boss entrance | Start of the shift / Hammer on barrels |
| The Foreman throws a barrel | `foreman-attack` | idea: boss attack | Rolling, rising, blowing / Heave and crash |
| The Foreman at half health | `foreman-half` | idea: boss at half health | Double time / Steam valve bursts |
| The Foreman dies | `foreman-death` | idea: boss death | End of the shift / Buried in barrels |

### World: Derelict ship

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Derelict ship: background | `ship-air` | idea: loop under everything | Sleeping engines / Drips and vents |

### World: Frozen mine

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Frozen mine: fight | `mine-fight` | idea: fight in this world | Cracking ice / Runaway cart |
| Frozen mine: calm | `mine-calm` | idea: room cleared in this world | Music box in the snow / Lamps far below |
| Frozen mine: sneaking | `mine-sneak` | idea: nobody aware in this world | Thin ice / Held breath |
| Frozen mine: background | `mine-air` | idea: loop under everything | Wind through the shaft / Creaking supports |
| Frozen mine: door | `mine-door` | idea: cleared, in this world | Breaking free of the ice / Frozen gate |
| Frozen mine: footsteps | `step-mine` | idea: move, in this world | Crunching frost / Squeaky snow |
| Beast digs closer | `burrower-move` | idea: enemy moves | Rumble under the floor / Chewing stone |
| Beast bursts out | `burrower-attack` | idea: enemy attacks | Up through the floor / Grinding bite |
| Beast dies | `burrower-death` | idea: enemy dies | Teeth wind down / Tunnel falls in |

### World: Haunted castle

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Haunted castle: fight | `castle-fight` | idea: fight in this world | Danse macabre / Full organ |
| Haunted castle: calm | `castle-calm` | idea: room cleared in this world | Empty chapel / Old clock waltz |
| Haunted castle: sneaking | `castle-sneak` | idea: nobody aware in this world | Behind the tapestry / Whispering stairs |
| Haunted castle: background | `castle-air` | idea: loop under everything | Draught and distant voices / Candles and rattling windows |
| Haunted castle: door | `castle-door` | idea: cleared, in this world | Groaning hinge / Bolt, then oak |
| Haunted castle: footsteps | `step-castle` | idea: move, in this world | Dull stone / Heel on flagstone |
| Knight walks | `knight-step` | idea: enemy moves | Clanking plates / Chain and boot |
| Knight strikes | `knight-attack` | idea: enemy attacks | Creak and cleave / Whole suit swings |
| Knight falls apart | `knight-death` | idea: enemy dies | Heap of armour / Helmet rolls away |
| Ghost drifts | `ghost-move` | idea: enemy moves | Sliding vowel / Breath on your neck |
| Ghost wails | `ghost-attack` | idea: enemy attacks | Breathed-in wail / Cold choir |
| Ghost fades | `ghost-death` | idea: enemy dies | Falling sigh / Blown out like a candle |

### World: Jungle temple

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Jungle temple: fight | `jungle-fight` | idea: fight in this world | Five drums / Clay and bark |
| Jungle temple: calm | `jungle-calm` | idea: room cleared in this world | Flute over the canopy / Rain on wooden bars |
| Jungle temple: sneaking | `jungle-sneak` | idea: nobody aware in this world | Eyes in the leaves / Snake rattle |
| Jungle temple: background | `jungle-air` | idea: loop under everything | Insects at noon / Night by the water |
| Jungle temple: door | `jungle-door` | idea: cleared, in this world | Stone slab grinding / Vines snap |
| Jungle temple: footsteps | `step-jungle` | idea: move, in this world | Wet leaves / Soft mud |
| Plant stretches | `plant-move` | idea: enemy turns or warns | Rubbery creak / Uncoiling |
| Plant grabs | `plant-attack` | idea: enemy attacks | Snap and pull / Wrapped tight |
| Plant withers | `plant-death` | idea: enemy dies | Dry and brittle / Burst pod |

### World: Volcano forge

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Volcano forge: fight | `forge-fight` | idea: fight in this world | Hammers in time / River of fire |
| Volcano forge: calm | `forge-calm` | idea: room cleared in this world | Banked fires / Smith alone at work |
| Volcano forge: sneaking | `forge-sneak` | idea: nobody aware in this world | Under the grating / Ticking hot metal |
| Volcano forge: background | `forge-air` | idea: loop under everything | Lava below / Great bellows |
| Volcano forge: door | `forge-door` | idea: cleared, in this world | Chain hauls the gate up / Furnace hatch |
| Volcano forge: footsteps | `step-forge` | idea: move, in this world | Iron grating / Hot cinders |
| Machine walks | `machine-step` | idea: enemy moves | Piston and hiss / Two iron feet |
| Machine stamps | `machine-attack` | idea: enemy attacks | Steam hammer / Three quick presses |
| Machine breaks down | `machine-death` | idea: enemy dies | Losing the beat / Boiler bursts |

### World: Neon rooftops

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Neon rooftops: fight | `neon-fight` | idea: fight in this world | Rooftop chase / Blue lights below |
| Neon rooftops: calm | `neon-calm` | idea: room cleared in this world | Rain on neon / Last train home |
| Neon rooftops: sneaking | `neon-sneak` | idea: nobody aware in this world | Fingers snap in the dark / Security cameras |
| Neon rooftops: background | `neon-air` | idea: loop under everything | City far below / Buzzing sign in the rain |
| Neon rooftops: door | `neon-door` | idea: cleared, in this world | Buzz and click / Key card |
| Neon rooftops: footsteps | `step-neon` | idea: move, in this world | Wet concrete / Tin roof |
| Gang member runs | `gang-step` | idea: enemy moves | Light trainers / Squeaking soles |
| Gang attacks | `gang-attack` | idea: enemy attacks | Snap, then bat / Whistle and rush |
| Gang member is out | `gang-death` | idea: enemy dies | Falling whistle / Last snap |
| Drone flies | `drone-move` | idea: enemy moves | Four thin rotors / Tiny helicopter |
| Drone zaps | `drone-attack` | idea: enemy attacks | Dip and zap / Lock and pulse |
| Drone crashes | `drone-death` | idea: enemy dies | Stall and shatter / Error tone |

### Gadgets

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Flash | `flash` | idea: gadget used | Bulb pops / White-out |
| Medkit | `medkit` | idea: gadget used | Zip and spray / Tape and relief |
| Grapple | `grapple` | idea: gadget used | Hook and reel / Winch at full speed |
| Swap places | `swap` | idea: gadget used | Two notes trading places / Folded space |
| Frost | `frost` | idea: gadget used | Ice running outward / Cold breath |
| Decoy plays | `decoy` | idea: each turn while the decoy stands | Broken toy tune / Wind-up duck |
| Decoy is smashed | `decoy-broken` | idea: the decoy breaks | Tune sags and stops / Spring pops out |

### Classes

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Marine * | `class-marine` | idea: class chosen | Roll and halt / Rack and ready |
| Breaker * | `class-breaker` | idea: class chosen | Knuckles and door / Three hits, then through |
| Sharpshooter * | `class-sharpshooter` | idea: class chosen | Breath, click, far shot / Focus and ricochet |
| Scout * | `class-scout` | idea: class chosen | Quick steps and blade / Gone in a blink |
| Medic * | `class-medic` | idea: class chosen | Heartbeat steadies / Back from the edge |
| Engineer * | `class-engineer` | idea: class chosen | Ratchet and start-up / Third try |
| Demolitions * | `class-demolitions` | idea: class chosen | Fuse and laughing sparks / Three, two, one |
<!-- end of list -->

## Still missing

- In the other worlds: a trooper, crawler or brute that belongs there, enemies being hurt, and calm noises before they notice you.
- Menu music, a boss and secrets for each other world.
- Weapons picked up, put away or swapped, and the hum of an energy sword as it turns off.
- Hits on the player or an enemy have no sound for each weapon that caused them. They use the target's own hurt sound.
- `stay` (stop waiting at the exit) and `exit` while waiting for teammates: only matter with more players. For now they use a button press and footsteps.
- A second player's or teammate's own voice, being revived, and crawling while down (stage 4).
- Puzzle rooms: pressing a symbol, turning a pipe or a mirror, a crate sliding onto a plate.
- The two door hints of stage 2, part 3. Each needs a sound that gives nothing away by itself.
