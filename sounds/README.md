# Sounds

Every sound in the game, made in code with the browser's own audio tools. There are no recordings, so there is nothing to download and no licence to worry about. **None of it is in the game yet.** The listening page is for choosing favourites first.

Plans for other worlds, bosses and weapons are in [PLAN.md](PLAN.md).

| Command | What it does |
|---|---|
| `npx vite -c sounds/vite.config.ts` | Opens the listening page while working on it |
| `npx vite build -c sounds/vite.config.ts` | Builds it into one file, `sounds/dist/index.html`, which loads nothing else |
| `node sounds/check.mjs` | Renders and measures every version, and updates the list below. Takes about two minutes |
| `node sounds/check.mjs --level` | Works out how loud each version should be and writes `levels.ts`. Run it after changing any recipe, then run the check |
| `node sounds/check-page.mjs` | Uses the built page on a computer, on a phone, and without storage |
| `npx tsc -p sounds/tsconfig.json` | Type-checks this folder |

## How it fits together

| File | Role |
|---|---|
| `recipes/` | The sounds. A recipe is a small function that adds layers of notes, noise and voices |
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
- **Loops are made once.** `bake` renders a loop ahead of time, so playing it costs almost nothing. What rings on past the end is folded back into the start, so there is no join. A piece of music takes 1 to 4 seconds to make here and more on a phone, and holds 6 to 10 MB while it is kept. In the game, make the next piece while the current one plays.
- **Loudness** is set for each kind of sound in `types.ts`, so a version is never picked just for being louder.

## Music that changes over

Calm, sneaking and fighting music all run at 120 beats a minute in D minor and last 16 bars, whichever versions are picked. To change over:

1. Bake sneaking and fighting music when the room is entered.
2. On `alert`, play the "They notice you" sound straight away. It covers the change.
3. On the next beat, start the fighting music at the same place in its loop as the sneaking music. Fade it in over one beat and the sneaking music out over two.

`playSong` in `page.ts` does exactly this. "Hear sneaking turn into fighting" on the page plays it.

## Adding or changing a sound

1. Add or edit it in `recipes/`. New sounds get `{ batch: n }`, and a changed version gets `changed: n`, where n is one more than the last batch handed over. Set `BATCH` in `types.ts` to n. The page then marks them as new or changed.
2. Renaming a version forgets that it was picked.
3. Run the level command, the check, the build and the page check.
4. Update "Still missing" below when the game gains something new.

The check fails on silence, clipping, wrong loudness, sounds that are too long, clicks, DC offset, loops that do not join, sounds a phone speaker would lose, heavy sounds, and versions that are too alike. It cannot tell whether something sounds good. It also lists the closest pairs of different sounds, to keep enemies and weapons apart.

## All sounds

A star means it stays the same in every world.

<!-- list -->
### You

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Footsteps | `step` | move, exit, left (player), once per tile | Boot on metal, Soft suit step, Light tap |
| Sword swing | `sword-swing` | attack (style 'sword'), at the lunge | Heavy whoosh, Shimmering edge, Quick slice |
| Sword hit | `sword-hit` | attack (style 'sword'), at the hit | Meaty chop, Tearing slice, Ringing steel |
| Handgun shot | `gun-shot` | attack or burst (style 'gun') | Cracking pistol, Plasma bolt, Rail snap |
| Shot hitting cover | `gun-cover` | attack (hit.cover is true) | Dull crate thud, Ricochet, Splinters |
| Reload | `reload` | reload | Magazine click-clack, Power cell charging, Quick slide |
| Defend | `defend` | defend | Bracing armour, Shield hum, Locking plates |
| Hit blocked | `block` | attack, smash or charge (hit.defended is true) | Deep clang, Shield flare, Solid knock |
| Aim | `aim` | aim | Cocking the hammer, Lock-on, Steady breath |
| Ready shot goes off | `ready-shot` | snap | Snap shot, Locked plasma, Rail strike |
| Shove | `shove` | shove, when it had room | Body check, Pulse push, Quick shove |
| Shove into something solid | `shove-wall` | shove (hits is not empty) | Crunch into the crate, Metal wall slam, Thud and dazed ringing |
| You are hit | `hurt` | any Hit on the player | Grunt, Suit alarm, Sharp sting |
| You go down | `down` | any Hit on the player with hp 0 | Collapse, Suit powering down, Last heartbeats |
| Someone catches fire | `catch-fire` | burning (on is true) | Whoosh of flame, Flash flare, Struck match |
| Burning hurts | `burn` | burn | Sizzle, Lick of flame, Scorch |
| Healing | `heal` | heal | Med spray, Warm rise, Bubbling cell |
| Bonus action * | `bonus` | momentum | Adrenaline, Charged up, Bright double chime |

### Enemies

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| They notice you * | `notice` | alert | Low brass and drum, Alarm jolt, String stab |
| Crawler, unaware | `idle-crawler` | patrol (crawler) | Clicking to itself, Wet snuffling, Curious chirp |
| Trooper, unaware | `idle-trooper` | patrol (trooper) | Radio chatter, Suit breathing, Bored whistle |
| Brute, unaware | `idle-brute` | patrol (brute) | Slow heavy breath, Rumbling belly, Grumbling mutter |
| Crawler steps | `crawler-step` | move or patrol (crawler), once per tile | Claw skitter, Chitin rattle, Pattering feet |
| Crawler bite | `bite` | attack (style 'bite') | Snap of jaws, Wet chomp, Needle strike |
| Crawler hurt | `crawler-hurt` | any Hit on a crawler | Raspy shriek, Gurgling squeal, Sharp yelp |
| Crawler dies | `crawler-death` | any Hit on a crawler with hp 0 | Screech and crack, Splat and hiss, Winding-down chitter |
| Trooper steps | `trooper-step` | move or patrol (trooper), once per tile | Armoured boot, Servo step, Marching tick |
| Trooper shot | `trooper-shot` | attack or burst (style 'gun', enemy) | Rough rifle, Buzzing bolt, Hollow bark |
| Trooper hurt | `trooper-hurt` | any Hit on a trooper | Radio grunt, Armour crack, Static burst |
| Trooper dies | `trooper-death` | any Hit on a trooper with hp 0 | Cut-off cry, Suit failing, Armour clatter |
| Brute steps | `brute-step` | move or patrol (brute), once per tile | Ground shaker, Iron stomp, Padded thump |
| Brute wind-up warning * | `brute-windup` | windup | Rising roar, Charging siren, Three war drums |
| Brute smash | `brute-smash` | smash | Floor breaker, Shockwave, Hammer blow |
| Brute charge | `brute-charge` | charge | Stampede, Rocket rush, Bull snort and gallop |
| Brute hurt | `brute-hurt` | any Hit on a brute | Deep bellow, Thick hide slap, Annoyed huff |
| Brute dies | `brute-death` | any Hit on a brute with hp 0 | Last roar and fall, Slow collapse, Toppling tower |
| Stunned enemy loses its turn * | `stunned` | stunned | Groggy groan, Short circuit, Spinning head |

### Barrels and floor

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Hitting a barrel | `barrel-hit` | burst | Hollow drum, Punctured tank, Short clonk |
| Fuel barrel explodes | `blast-fire` | blast (barrel.leaves 'fire') | Rolling fireball, Double blast, Whump and flames |
| Coolant barrel explodes | `blast-ice` | blast (barrel.leaves 'ice') | Burst and freeze over, Shattering glass, Frozen gasp |
| Water barrel explodes | `blast-water` | blast (barrel.leaves 'water') | Crashing splash, Deep plunge, Burst water balloon |
| Fire burning | `fire` | loop while state.floor holds 'fire' | Campfire crackle, Roaring blaze, Small flicker |
| Fire goes out | `fire-out` | burning (on is false); floor (a 'fire' tile is gone) | Long hiss, Steam puff, Snuffed candle |
| Stepping on ice | `step-ice` | move onto an 'ice' tile | Creaking crunch, Glassy slide, Icy tinkle |
| Stepping in water | `step-water` | move onto a 'water' tile | Splashy step, Squelch, Single plip |

### Rooms and menus

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Your turn * | `your-turn` | round | Low double knock, Console wake-up, Soft bell |
| Enemy turn * | `enemy-turn` | enemyPhase | Dark drum, Falling signal, Muted gong |
| Button press * | `press` | main.ts: any click that does something | Solid switch, Soft blip, Tiny tick |
| Not allowed * | `invalid` | main.ts: applyAction returns ok false | Dead thunk, Low buzz, Falling boop |
| Undo * | `undo` | undo | Rewind swish, Tape flutter, Backwards blips |
| End turn asks again * | `end-ask` | main.ts: endTurn, first press | Two dull knocks, Question beeps, Held chime |
| Door opens | `door` | cleared (view.openDoor) | Heavy airlock, Powered slide, Quick swish |
| Med cell drops | `drop` | drop | Metal bounce, Humming cell, Glass clink |
| Room cleared * | `cleared` | cleared | Deep relief, Systems green, Rising bells |
| Run starts * | `run-start` | main.ts: play-run | Engines on, Launch sequence, Call to adventure |
| Life lost * | `life-lost` | lost, with lives left | Hollow toll, System restart, Falling notes |
| Run over * | `run-over` | lost, with no lives left | Into the dark, Signal lost, Slow farewell |
| Run won * | `run-won` | main.ts: the last room is cleared | Triumphant brass, Bright circuits, Bell celebration |

### Music

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Menu | `music-menu` | main.ts: the overlay is open | Drifting hull, Signal in the dark, Old machine hymn |
| Calm exploring | `music-calm` | state.status is 'exploring' | Empty corridors, Soft pulse, Distant machinery |
| Sneaking | `music-sneak` | state.status is 'fighting' and alertedAt is null | Held breath, Ticking clock, Something below |
| Fighting | `music-fight` | state.status is 'fighting' and alertedAt is set | Full drive, Slow burn, Breakout |
| Boss fight | `music-boss` | planned: boss room | The hive wakes, Queen's march, Swarm |

### Coming later

| Sound | Id | Set off by | Versions |
|---|---|---|---|
| Spitter spits | `spit` | planned: spitter attack | Hacking spit, Pressure squirt |
| Acid lands | `acid-land` | planned: an acid tile appears | Thick splat, Bubbling spill |
| Acid sizzling | `acid` | planned: loop while state.floor holds 'acid' | Fizzing hiss, Slow bubbling |
| Parry * | `parry` | planned: parry | Blade deflect, Shield snap-back |
| Puzzle solved * | `puzzle-solved` | planned: puzzle solved | Locks releasing, Power flows |
| Puzzle failed * | `puzzle-failed` | planned: puzzle failed | Bolts slam shut, Refused |
| Secret found * | `secret` | planned: secret found | Something shifts, Curious sparkle |
| XP gained * | `xp` | planned: XP gained | Counting up, Warm absorb |
| Upgrade bought * | `upgrade` | planned: shop | Bolted on, Power up |
| Hive Queen roars | `queen-roar` | planned: boss entrance | Thousand throats, Shrieking bellow |
| Hive Queen calls her brood | `queen-call` | planned: boss calls | Clicking summons, Eerie song |
| Hive Queen dies | `queen-death` | planned: boss death | Long collapse, Bursting hive |
<!-- end of list -->

## Still missing

- Everything in [PLAN.md](PLAN.md) beyond the ship: other worlds, bosses, weapons, gadgets and classes.
- Hits on the player or an enemy have no sound for each weapon that caused them. They use the target's own hurt sound.
- `stay` (stop waiting at the exit) and `exit` while waiting for teammates: only matter with more players. For now they use a button press and footsteps.
- A second player's or teammate's own voice, being revived, and crawling while down (stage 4).
- Puzzle rooms: pressing a symbol, turning a pipe or a mirror, a crate sliding onto a plate.
- The two door hints of stage 2, part 3. Each needs a sound that gives nothing away by itself.
- Room ambience: the ship's hum under everything.
