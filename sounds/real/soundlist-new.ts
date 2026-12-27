// New entries for src/ui/soundlist.ts on the `next` branch, made by sounds/real/export.py.
// Put the lines of NEW inside SOUNDS, and add to CREDITS those of NEW_CREDITS that are not there yet.
// When each one plays:
//   dagger-swing: attack, sword, with the dagger: as it begins
//   dagger-hit: the hit of a dagger attack
//   dagger-finish: a dagger hit that leaves 0 health
//   axe-swing: attack or sweep with the axe: as it begins
//   axe-hit: the hit of an axe attack or sweep
//   axe-finish: an axe hit that leaves 0 health
//   shotgun-fire: spray
//   shotgun-impact: each hit of a spray
//   shotgun-reload: reload, with the shotgun
//   shotgun-empty: shooting with no shells: the “invalid” moment
//   frag-throw: throw
//   frag-bounce: throw: when the grenade lands
//   frag-blast: bang
//   spit: spitter attack, throw: as it begins
//   acid-land: the hit of a spitter or queen throw
//   acid: while any floor tile is acid
//   queen-roar: the boss room opens
//   queen-attack: queen attack, throw
//   queen-sting: queen attack, bite
//   queen-dive: queen strike, dive
//   queen-call: queen windup, eggs
//   queen-hurt: a hit on the queen
//   queen-half: queen stance, angry
//   queen-death: a hit that leaves her at 0
//   commander-entrance: the boss room opens
//   commander-attack: order
//   commander-barrage: strike, barrage
//   commander-sabre: commander attack, sword
//   commander-lunge: commander charge or strike, lunge
//   commander-hurt: a hit on the Commander
//   commander-half: commander stance, angry or draw
//   commander-death: a hit that leaves him at 0
//   warden-entrance: the boss room opens
//   warden-attack: fling, knock, by the Warden
//   warden-thrust: strike, thrust or lunge
//   warden-quake: strike, quake
//   warden-throw: strike, shield
//   warden-shield: a hit on the Warden: the first two from the front, the third from behind
//   warden-hurt: a hit on the Warden that does damage
//   warden-half: warden stance, angry
//   warden-death: a hit that leaves him at 0
//   twins-entrance: the boss room opens
//   twins-attack: twin attack
//   twins-throw: fling, throw, by a twin; strike, leap
//   twins-hurt: a hit on a twin
//   twins-half: twin stance, angry
//   twins-death: a hit that leaves a twin at 0
//   foreman-entrance: the boss room opens
//   foreman-attack: lob
//   foreman-hammer: strike, smash, by the Foreman
//   foreman-shoulder: fling, knock, by the Foreman
//   foreman-hurt: a hit on the Foreman
//   foreman-half: foreman stance, angry
//   foreman-death: a hit that leaves him at 0
//   pirate-shot: pirate attack, gun
//   cannoneer-land: strike, cannonball
//   miner-fuse: miner windup, dynamite
//   miner-blast: strike, dynamite
//   yeti-land: strike, leap, by a yeti
//   beetle-roll: strike, roll
//   thug-bottle: thug attack, throw
//   commander-theme: music in that boss room, instead of music-boss
//   warden-theme: music in that boss room, instead of music-boss
//   twins-theme: music in that boss room, instead of music-boss
//   foreman-theme: music in that boss room, instead of music-boss
//   pirate-floor: your steps (move) in the pirate world, instead of step
//   pirate-door: the door in the pirate world
//   pirate-air: a loop while in the pirate world
//   mine-floor: your steps (move) in the mine world, instead of step
//   mine-door: the door in the mine world
//   mine-air: a loop while in the mine world
//   castle-floor: your steps (move) in the castle world, instead of step
//   castle-door: the door in the castle world
//   castle-air: a loop while in the castle world
//   jungle-floor: your steps (move) in the jungle world, instead of step
//   jungle-door: the door in the jungle world
//   jungle-air: a loop while in the jungle world
//   volcano-floor: your steps (move) in the volcano world, instead of step
//   volcano-door: the door in the volcano world
//   volcano-air: a loop while in the volcano world
//   neon-floor: your steps (move) in the neon world, instead of step
//   neon-door: the door in the neon world
//   neon-air: a loop while in the neon world
//   crab-step: walks (move)
//   crab-attack: pincers (attack, bite)
//   crab-hurt: a hit on it
//   crab-death: a hit that leaves it at 0
//   pirate-step: walks (move)
//   pirate-attack: cutlass (attack, sword)
//   pirate-hurt: a hit on it
//   pirate-death: a hit that leaves it at 0
//   cannoneer-step: walks (move)
//   cannoneer-attack: fires the cannon (windup, cannonball)
//   cannoneer-hurt: a hit on it
//   cannoneer-death: a hit that leaves it at 0
//   burrower-step: digs closer (move while burrowed)
//   burrower-attack: bursts out (strike, burst) and bites
//   burrower-hurt: a hit on it
//   burrower-death: a hit that leaves it at 0
//   miner-step: walks (move)
//   miner-attack: pickaxe, swung or thrown (attack)
//   miner-hurt: a hit on it
//   miner-death: a hit that leaves it at 0
//   yeti-step: walks (move)
//   yeti-attack: roars and readies a leap (windup, leap); also the swat (fling, knock)
//   yeti-hurt: a hit on it
//   yeti-death: a hit that leaves it at 0
//   ghost-step: drifts (move)
//   ghost-attack: wails as it touches (attack)
//   ghost-hurt: a hit on it
//   ghost-death: a hit that leaves it at 0
//   knight-step: walks (move): armour plates
//   knight-attack: sword (attack, sword)
//   knight-hurt: a hit on it
//   knight-death: a hit that leaves it at 0
//   armour-step: walks (move)
//   armour-attack: great swing (strike, cleave)
//   armour-hurt: a hit on it
//   armour-death: a hit that leaves it at 0
//   beetle-step: walks (move)
//   beetle-attack: horns (attack, bite)
//   beetle-hurt: a hit on it
//   beetle-death: a hit that leaves it at 0
//   wasp-step: flies (move)
//   wasp-attack: darts in and stings (attack)
//   wasp-hurt: a hit on it
//   wasp-death: a hit that leaves it at 0
//   snapper-step: shuffles or stretches (move)
//   snapper-attack: lashes out (fling, pull) and bites (attack)
//   snapper-hurt: a hit on it
//   snapper-death: a hit that leaves it at 0
//   cinder-step: walks (move)
//   cinder-attack: blows itself up (strike, selfdestruct)
//   cinder-hurt: a hit on it
//   cinder-death: a hit that leaves it at 0
//   stoker-step: walks (move)
//   stoker-attack: gout of flame (strike, flames)
//   stoker-hurt: a hit on it
//   stoker-death: a hit that leaves it at 0
//   hammerer-step: walks (move)
//   hammerer-attack: the hammer waves (strike, inner and outer)
//   hammerer-hurt: a hit on it
//   hammerer-death: a hit that leaves it at 0
//   thug-step: walks (move)
//   thug-attack: hits with a bat (attack)
//   thug-hurt: a hit on it
//   thug-death: a hit that leaves it at 0
//   drone-step: flies (move)
//   drone-attack: marks you (mark) and zaps (attack)
//   drone-hurt: a hit on it
//   drone-death: a hit that leaves it at 0
//   bouncer-step: walks (move)
//   bouncer-attack: grabs and throws (fling, throw), or punches (attack)
//   bouncer-hurt: a hit on it
//   bouncer-death: a hit that leaves it at 0

import type { Sound } from './soundlist';

export const NEW: Record<string, Sound> = {
  'dagger-swing': { pack: 'more-weapons', name: "Dagger swing", versions: [["Two soft swishes", "dagger-swing-two-soft-swishes"], ["Sleeve and steel", "dagger-swing-sleeve-and-steel"], ["Barely a whisper", "dagger-swing-barely-a-whisper"]] },
  'dagger-hit': { pack: 'more-weapons', name: "Dagger hit", versions: [["Stab and draw", "dagger-hit-stab-and-draw"], ["Quick slice", "dagger-hit-quick-slice"], ["Twice in and out", "dagger-hit-twice-in-and-out"]] },
  'dagger-finish': { pack: 'more-weapons', name: "Dagger finishing blow", versions: [["Deep in and across", "dagger-finish-deep-in-and-across"], ["Open throat", "dagger-finish-open-throat"], ["Wrenched out", "dagger-finish-wrenched-out"]] },
  'axe-swing': { pack: 'more-weapons', name: "Battle axe swing", versions: [["Heave and swing", "axe-swing-heave-and-swing"], ["Long heavy arc", "axe-swing-long-heavy-arc"], ["Two hands and leather", "axe-swing-two-hands-and-leather"]] },
  'axe-hit': { pack: 'more-weapons', name: "Battle axe hit", versions: [["Cleaver bite", "axe-hit-cleaver-bite"], ["Split and wrench", "axe-hit-split-and-wrench"], ["Wet and heavy", "axe-hit-wet-and-heavy"]] },
  'axe-finish': { pack: 'more-weapons', name: "Battle axe finishing blow", versions: [["Through and down", "axe-finish-through-and-down"], ["Butchers block", "axe-finish-butchers-block"], ["Cry cut short", "axe-finish-cry-cut-short"]] },
  'shotgun-fire': { pack: 'more-weapons', name: "Shotgun shot", versions: [["Model 12 boom", "shotgun-fire-model-12-boom"], ["Nova thunder", "shotgun-fire-nova-thunder"], ["Charles Daly then pump", "shotgun-fire-charles-daly-then-pump"]] },
  'shotgun-impact': { pack: 'more-weapons', name: "Shotgun hits", versions: [["Spray into flesh", "shotgun-impact-spray-into-flesh"], ["Rattle on armour", "shotgun-impact-rattle-on-armour"], ["Thuds and splinters", "shotgun-impact-thuds-and-splinters"]] },
  'shotgun-reload': { pack: 'more-weapons', name: "Shotgun reload", versions: [["Three shells and pump", "shotgun-reload-three-shells-and-pump"], ["Two shells and rack", "shotgun-reload-two-shells-and-rack"], ["Thumbed in then slammed", "shotgun-reload-thumbed-in-then-slammed"]] },
  'shotgun-empty': { pack: 'more-weapons', name: "Shotgun empty", versions: [["Dry snap", "shotgun-empty-dry-snap"], ["Two clicks", "shotgun-empty-two-clicks"], ["Click and rattle", "shotgun-empty-click-and-rattle"]] },
  'frag-throw': { pack: 'more-weapons', name: "Grenade thrown", versions: [["Pin and whoosh", "frag-throw-pin-and-whoosh"], ["Ring scrape spoon throw", "frag-throw-ring-scrape-spoon-throw"], ["Sharp pull long throw", "frag-throw-sharp-pull-long-throw"]] },
  'frag-bounce': { pack: 'more-weapons', name: "Grenade bounces", versions: [["On metal", "frag-bounce-on-metal"], ["On stone", "frag-bounce-on-stone"], ["On earth or wood", "frag-bounce-on-earth-or-wood"]] },
  'frag-blast': { pack: 'more-weapons', name: "Grenade goes off", versions: [["Bang and flame", "frag-blast-bang-and-flame"], ["Dry crack and metal", "frag-blast-dry-crack-and-metal"], ["Deep concussion", "frag-blast-deep-concussion"]] },
  'spit': { pack: 'station', name: "Spitter spits", versions: [["Hawk and spit", "spit-hawk-and-spit"], ["Wet launch", "spit-wet-launch"], ["Short ptoo", "spit-short-ptoo"]] },
  'acid-land': { pack: 'station', name: "Acid lands", versions: [["Heavy splat", "acid-land-heavy-splat"], ["Slop and hiss", "acid-land-slop-and-hiss"], ["Thick glob", "acid-land-thick-glob"]] },
  'acid': { name: "Acid sizzling", loop: true, versions: [["Slight sizzle", "acid-slight-sizzle"], ["Sizzle and bubbles", "acid-sizzle-and-bubbles"], ["Spitting embers", "acid-spitting-embers"]] },
  'queen-roar': { pack: 'bosses', name: "Hive Queen arrives", versions: [["Shrieking bellow", "queen-roar-shrieking-bellow"], ["Insect queen", "queen-roar-insect-queen"], ["Hiss then shriek", "queen-roar-hiss-then-shriek"]] },
  'queen-attack': { pack: 'bosses', name: "Hive Queen spits acid", versions: [["Great gob", "queen-attack-great-gob"], ["Retch and launch", "queen-attack-retch-and-launch"], ["Pumping sac", "queen-attack-pumping-sac"]] },
  'queen-sting': { pack: 'bosses', name: "Hive Queen stings", versions: [["Lance through", "queen-sting-lance-through"], ["Chitin jab", "queen-sting-chitin-jab"], ["Snap and skewer", "queen-sting-snap-and-skewer"]] },
  'queen-dive': { pack: 'bosses', name: "Hive Queen dives", versions: [["Wings then crash", "queen-dive-wings-then-crash"], ["Screaming stoop", "queen-dive-screaming-stoop"], ["Body slam", "queen-dive-body-slam"]] },
  'queen-call': { pack: 'bosses', name: "Hive Queen lays eggs", versions: [["Laying and clicking", "queen-call-laying-and-clicking"], ["Call to the brood", "queen-call-call-to-the-brood"], ["Wet clutch", "queen-call-wet-clutch"]] },
  'queen-hurt': { pack: 'bosses', name: "Hive Queen hurt", versions: [["Shriek", "queen-hurt-shriek"], ["Cracked shell", "queen-hurt-cracked-shell"], ["Angry squeal", "queen-hurt-angry-squeal"]] },
  'queen-half': { pack: 'bosses', name: "Hive Queen at half health", versions: [["Drums and shriek", "queen-half-drums-and-shriek"], ["Low horns of the hive", "queen-half-low-horns-of-the-hive"], ["Furious", "queen-half-furious"]] },
  'queen-death': { pack: 'bosses', name: "Hive Queen dies", versions: [["Long collapse", "queen-death-long-collapse"], ["Fading buzz", "queen-death-fading-buzz"], ["Last rattle", "queen-death-last-rattle"]] },
  'commander-entrance': { pack: 'bosses', name: "Commander arrives", versions: [["Bugle call", "commander-entrance-bugle-call"], ["Parade ground", "commander-entrance-parade-ground"], ["Sharp fanfare", "commander-entrance-sharp-fanfare"]] },
  'commander-attack': { pack: 'bosses', name: "Commander gives an order", versions: [["Bellowed order", "commander-attack-bellowed-order"], ["Roar and snare", "commander-attack-roar-and-snare"], ["Hoarse hup", "commander-attack-hoarse-hup"]] },
  'commander-barrage': { pack: 'bosses', name: "Commander’s shells land", versions: [["Walking shells", "commander-barrage-walking-shells"], ["Whistle and impact", "commander-barrage-whistle-and-impact"], ["All at once", "commander-barrage-all-at-once"]] },
  'commander-sabre': { pack: 'bosses', name: "Commander’s sabre", versions: [["Sabre cut", "commander-sabre-sabre-cut"], ["Steel slash", "commander-sabre-steel-slash"], ["Heavy backhand", "commander-sabre-heavy-backhand"]] },
  'commander-lunge': { pack: 'bosses', name: "Commander lunges", versions: [["Stamp and thrust", "commander-lunge-stamp-and-thrust"], ["Running steel", "commander-lunge-running-steel"], ["Battle cry lunge", "commander-lunge-battle-cry-lunge"]] },
  'commander-hurt': { pack: 'bosses', name: "Commander hurt", versions: [["Stiff grunt", "commander-hurt-stiff-grunt"], ["Curse under breath", "commander-hurt-curse-under-breath"], ["Winded", "commander-hurt-winded"]] },
  'commander-half': { pack: 'bosses', name: "Commander at half health", versions: [["Wounded roar", "commander-half-wounded-roar"], ["Cracked voice", "commander-half-cracked-voice"], ["Draws himself up", "commander-half-draws-himself-up"]] },
  'commander-death': { pack: 'bosses', name: "Commander dies", versions: [["Last bellow", "commander-death-last-bellow"], ["Falls at attention", "commander-death-falls-at-attention"], ["The bugle fails", "commander-death-the-bugle-fails"]] },
  'warden-entrance': { pack: 'bosses', name: "Warden arrives", versions: [["Three deep tolls", "warden-entrance-three-deep-tolls"], ["Iron bell and drum", "warden-entrance-iron-bell-and-drum"], ["Locked gate tolls", "warden-entrance-locked-gate-tolls"]] },
  'warden-attack': { pack: 'bosses', name: "Warden bashes with the shield", versions: [["Shield bash", "warden-attack-shield-bash"], ["Wall of iron", "warden-attack-wall-of-iron"], ["Gong hit", "warden-attack-gong-hit"]] },
  'warden-thrust': { pack: 'bosses', name: "Warden thrusts or charges", versions: [["Spear lunge", "warden-thrust-spear-lunge"], ["Long iron point", "warden-thrust-long-iron-point"], ["Grunt and stab", "warden-thrust-grunt-and-stab"]] },
  'warden-quake': { pack: 'bosses', name: "Warden stamps", versions: [["Shield into floor", "warden-quake-shield-into-floor"], ["Floor cracks", "warden-quake-floor-cracks"], ["Ringing shockwave", "warden-quake-ringing-shockwave"]] },
  'warden-throw': { pack: 'bosses', name: "Warden throws the shield", versions: [["Spinning iron", "warden-throw-spinning-iron"], ["Heavy discus", "warden-throw-heavy-discus"], ["Ricochet", "warden-throw-ricochet"]] },
  'warden-shield': { pack: 'bosses', name: "Hitting the Warden", versions: [["Dull thud", "warden-shield-dull-thud"], ["Flat clank", "warden-shield-flat-clank"], ["Bell rings open", "warden-shield-bell-rings-open"]] },
  'warden-hurt': { pack: 'bosses', name: "Warden hurt", versions: [["Grunt in the iron", "warden-hurt-grunt-in-the-iron"], ["Deep huh", "warden-hurt-deep-huh"], ["Plates jolt", "warden-hurt-plates-jolt"]] },
  'warden-half': { pack: 'bosses', name: "Warden at half health", versions: [["The bell cracks", "warden-half-the-bell-cracks"], ["Sour bell and roar", "warden-half-sour-bell-and-roar"], ["Iron splits", "warden-half-iron-splits"]] },
  'warden-death': { pack: 'bosses', name: "Warden dies", versions: [["The wall falls", "warden-death-the-wall-falls"], ["Knees shield bell", "warden-death-knees-shield-bell"], ["Last toll", "warden-death-last-toll"]] },
  'twins-entrance': { pack: 'bosses', name: "The Twins arrive", versions: [["Question and answer", "twins-entrance-question-and-answer"], ["Stamp stamp hah", "twins-entrance-stamp-stamp-hah"], ["Cracking knuckles", "twins-entrance-cracking-knuckles"]] },
  'twins-attack': { pack: 'bosses', name: "A Twin punches", versions: [["One then the other", "twins-attack-one-then-the-other"], ["Double slam", "twins-attack-double-slam"], ["Swing swing hit", "twins-attack-swing-swing-hit"]] },
  'twins-throw': { pack: 'bosses', name: "One Twin throws the other", versions: [["Hup and away", "twins-throw-hup-and-away"], ["Heave ho", "twins-throw-heave-ho"], ["Cannon throw", "twins-throw-cannon-throw"]] },
  'twins-hurt': { pack: 'bosses', name: "Twin hurt", versions: [["Oof and ow", "twins-hurt-oof-and-ow"], ["Other twin", "twins-hurt-other-twin"], ["Big wince", "twins-hurt-big-wince"]] },
  'twins-half': { pack: 'bosses', name: "One Twin is left", versions: [["Nobody answers", "twins-half-nobody-answers"], ["Rage", "twins-half-rage"], ["Calls then screams", "twins-half-calls-then-screams"]] },
  'twins-death': { pack: 'bosses', name: "The last Twin dies", versions: [["Big top falls", "twins-death-big-top-falls"], ["Tumbles and lands", "twins-death-tumbles-and-lands"], ["Last bow", "twins-death-last-bow"]] },
  'foreman-entrance': { pack: 'bosses', name: "Foreman arrives", versions: [["Start of shift bell", "foreman-entrance-start-of-shift-bell"], ["Works bell and anvil", "foreman-entrance-works-bell-and-anvil"], ["Clang clang shift", "foreman-entrance-clang-clang-shift"]] },
  'foreman-attack': { pack: 'bosses', name: "Foreman throws a barrel", versions: [["Keg heave", "foreman-attack-keg-heave"], ["Barrel lobbed", "foreman-attack-barrel-lobbed"], ["Grunt and hurl", "foreman-attack-grunt-and-hurl"]] },
  'foreman-hammer': { pack: 'bosses', name: "Foreman’s hammer", versions: [["Anvil slam", "foreman-hammer-anvil-slam"], ["Sledge into plate", "foreman-hammer-sledge-into-plate"], ["Stone breaker", "foreman-hammer-stone-breaker"]] },
  'foreman-shoulder': { pack: 'bosses', name: "Foreman shoulders you off", versions: [["Shoulder barge", "foreman-shoulder-shoulder-barge"], ["Belly bump", "foreman-shoulder-belly-bump"], ["Out of my way", "foreman-shoulder-out-of-my-way"]] },
  'foreman-hurt': { pack: 'bosses', name: "Foreman hurt", versions: [["Oi", "foreman-hurt-oi"], ["Gravel grunt", "foreman-hurt-gravel-grunt"], ["Winded bulk", "foreman-hurt-winded-bulk"]] },
  'foreman-half': { pack: 'bosses', name: "Foreman at half health", versions: [["Bell quickens", "foreman-half-bell-quickens"], ["Steam whistle", "foreman-half-steam-whistle"], ["Faster you lot", "foreman-half-faster-you-lot"]] },
  'foreman-death': { pack: 'bosses', name: "Foreman dies", versions: [["Fall as the bell dies", "foreman-death-fall-as-the-bell-dies"], ["Hammer drops first", "foreman-death-hammer-drops-first"], ["Last shift", "foreman-death-last-shift"]] },
  'pirate-shot': { pack: 'pirate', name: "Pirate’s pistol", versions: [["Flintlock", "pirate-shot-flintlock"], ["Powder crack", "pirate-shot-powder-crack"], ["Old boom", "pirate-shot-old-boom"]] },
  'cannoneer-land': { pack: 'pirate', name: "Cannonball lands", versions: [["Ball through planks", "cannoneer-land-ball-through-planks"], ["Iron crash", "cannoneer-land-iron-crash"], ["Splintering blast", "cannoneer-land-splintering-blast"]] },
  'miner-fuse': { pack: 'mine', name: "Miner lights dynamite", versions: [["Match and fuse", "miner-fuse-match-and-fuse"], ["Spitting fuse", "miner-fuse-spitting-fuse"], ["Strike and sizzle", "miner-fuse-strike-and-sizzle"]] },
  'miner-blast': { pack: 'mine', name: "Dynamite goes off", versions: [["Dynamite in the mine", "miner-blast-dynamite-in-the-mine"], ["Rock blown apart", "miner-blast-rock-blown-apart"], ["Sharp charge", "miner-blast-sharp-charge"]] },
  'yeti-land': { pack: 'mine', name: "Yeti lands", versions: [["Crash and freeze", "yeti-land-crash-and-freeze"], ["Ice shatters", "yeti-land-ice-shatters"], ["Stamp and crackle", "yeti-land-stamp-and-crackle"]] },
  'beetle-roll': { pack: 'jungle', name: "Beetle rolls", versions: [["Rumbling ball", "beetle-roll-rumbling-ball"], ["Stone wheel", "beetle-roll-stone-wheel"], ["Crashing through", "beetle-roll-crashing-through"]] },
  'thug-bottle': { pack: 'neon', name: "Bottle thrown", versions: [["Bottle smash", "thug-bottle-bottle-smash"], ["Green glass", "thug-bottle-green-glass"], ["Clink and shatter", "thug-bottle-clink-and-shatter"]] },
  'commander-theme': { name: "Commander: theme", loop: true, versions: [["Parade ground on real drums", "commander-theme-parade-ground-on-real-drums"], ["Tighter march", "commander-theme-tighter-march"]] },
  'warden-theme': { name: "Warden: theme", loop: true, versions: [["Locked gate on organ", "warden-theme-locked-gate-on-organ"], ["Locked gate in chains", "warden-theme-locked-gate-in-chains"]] },
  'twins-theme': { name: "The Twins: theme", loop: true, versions: [["Harp and marimba", "twins-theme-harp-and-marimba"], ["Two pianos", "twins-theme-two-pianos"]] },
  'foreman-theme': { name: "The Foreman: theme", loop: true, versions: [["Smithy work song", "foreman-theme-smithy-work-song"], ["Anvils and brass", "foreman-theme-anvils-and-brass"]] },
  'pirate-floor': { pack: 'pirate', name: "Pirate ship: footsteps", versions: [["Planks", "pirate-floor-planks"], ["Creaking deck", "pirate-floor-creaking-deck"], ["Wet boards", "pirate-floor-wet-boards"]] },
  'pirate-door': { pack: 'pirate', name: "Pirate ship: door", versions: [["Creaking hatch", "pirate-door-creaking-hatch"], ["Bolt and timbers", "pirate-door-bolt-and-timbers"], ["Rope and chain", "pirate-door-rope-and-chain"]] },
  'pirate-air': { name: "Pirate ship: background", loop: true, versions: [["Waves on the hull", "pirate-air-waves-on-the-hull"], ["Creaking at sea", "pirate-air-creaking-at-sea"], ["Below deck", "pirate-air-below-deck"]] },
  'mine-floor': { pack: 'mine', name: "Frozen mine: footsteps", versions: [["Snow and a tink", "mine-floor-snow-and-a-tink"], ["Crunch and ice", "mine-floor-crunch-and-ice"], ["Deep powder", "mine-floor-deep-powder"]] },
  'mine-door': { pack: 'mine', name: "Frozen mine: door", versions: [["Breaking free", "mine-door-breaking-free"], ["Long crack then give", "mine-door-long-crack-then-give"], ["Ice falls away", "mine-door-ice-falls-away"]] },
  'mine-air': { name: "Frozen mine: background", loop: true, versions: [["Cold wind", "mine-air-cold-wind"], ["Dripping cold", "mine-air-dripping-cold"], ["Ice groans", "mine-air-ice-groans"]] },
  'castle-floor': { pack: 'castle', name: "Haunted castle: footsteps", versions: [["Flagstones in a hall", "castle-floor-flagstones-in-a-hall"], ["Boots that echo", "castle-floor-boots-that-echo"], ["Grit on stone", "castle-floor-grit-on-stone"]] },
  'castle-door': { pack: 'castle', name: "Haunted castle: door", versions: [["Great oak", "castle-door-great-oak"], ["Stone grinding", "castle-door-stone-grinding"], ["Portcullis", "castle-door-portcullis"]] },
  'castle-air': { name: "Haunted castle: background", loop: true, versions: [["Draughty hall", "castle-air-draughty-hall"], ["Crypt", "castle-air-crypt"], ["Clock somewhere", "castle-air-clock-somewhere"]] },
  'jungle-floor': { pack: 'jungle', name: "Jungle temple: footsteps", versions: [["Leaf litter", "jungle-floor-leaf-litter"], ["Grass and twigs", "jungle-floor-grass-and-twigs"], ["Damp earth", "jungle-floor-damp-earth"]] },
  'jungle-door': { pack: 'jungle', name: "Jungle temple: door", versions: [["Brush through leaves", "jungle-door-brush-through-leaves"], ["Vines torn back", "jungle-door-vines-torn-back"], ["Leaves then stone", "jungle-door-leaves-then-stone"]] },
  'jungle-air': { name: "Jungle temple: background", loop: true, versions: [["Forest birds", "jungle-air-forest-birds"], ["Night insects", "jungle-air-night-insects"], ["Falls nearby", "jungle-air-falls-nearby"]] },
  'volcano-floor': { pack: 'volcano', name: "Volcano forge: footsteps", versions: [["Cinders", "volcano-floor-cinders"], ["Black gravel", "volcano-floor-black-gravel"], ["Iron walkway", "volcano-floor-iron-walkway"]] },
  'volcano-door': { pack: 'volcano', name: "Volcano forge: door", versions: [["Forge gate", "volcano-door-forge-gate"], ["Steam and iron", "volcano-door-steam-and-iron"], ["Chains haul it", "volcano-door-chains-haul-it"]] },
  'volcano-air': { name: "Volcano forge: background", loop: true, versions: [["Slow lava", "volcano-air-slow-lava"], ["Thick bubbles", "volcano-air-thick-bubbles"], ["Lava and embers", "volcano-air-lava-and-embers"]] },
  'neon-floor': { pack: 'neon', name: "Neon rooftops: footsteps", versions: [["Wet roof", "neon-floor-wet-roof"], ["Dry concrete", "neon-floor-dry-concrete"], ["Roof grating", "neon-floor-roof-grating"]] },
  'neon-door': { pack: 'neon', name: "Neon rooftops: door", versions: [["Sliding door", "neon-door-sliding-door"], ["Fire exit", "neon-door-fire-exit"], ["Roller shutter", "neon-door-roller-shutter"]] },
  'neon-air': { name: "Neon rooftops: background", loop: true, versions: [["City below", "neon-air-city-below"], ["Vents and hum", "neon-air-vents-and-hum"], ["Busy streets", "neon-air-busy-streets"]] },
  'crab-step': { pack: 'pirate', name: "Crab moves", versions: [["Sideways scuttle", "crab-step-sideways-scuttle"], ["Hard shell steps", "crab-step-hard-shell-steps"], ["Claws on planks", "crab-step-claws-on-planks"]] },
  'crab-attack': { pack: 'pirate', name: "Crab attacks", versions: [["Pincer clack", "crab-attack-pincer-clack"], ["Snip and crunch", "crab-attack-snip-and-crunch"], ["Shears", "crab-attack-shears"]] },
  'crab-hurt': { pack: 'pirate', name: "Crab hurt", versions: [["Shell tick and hiss", "crab-hurt-shell-tick-and-hiss"], ["Chitter", "crab-hurt-chitter"], ["Bubbling squeak", "crab-hurt-bubbling-squeak"]] },
  'crab-death': { pack: 'pirate', name: "Crab dies", versions: [["Cracked open", "crab-death-cracked-open"], ["Legs curl", "crab-death-legs-curl"], ["Flips on its back", "crab-death-flips-on-its-back"]] },
  'pirate-step': { pack: 'pirate', name: "Pirate moves", versions: [["Boots on deck", "pirate-step-boots-on-deck"], ["Boots and buckles", "pirate-step-boots-and-buckles"], ["Peg and boot", "pirate-step-peg-and-boot"]] },
  'pirate-attack': { pack: 'pirate', name: "Pirate attacks", versions: [["Cutlass swipe", "pirate-attack-cutlass-swipe"], ["Blade rings", "pirate-attack-blade-rings"], ["Yar and slash", "pirate-attack-yar-and-slash"]] },
  'pirate-hurt': { pack: 'pirate', name: "Pirate hurt", versions: [["Sailors oof", "pirate-hurt-sailors-oof"], ["Gruff bark", "pirate-hurt-gruff-bark"], ["Winded growl", "pirate-hurt-winded-growl"]] },
  'pirate-death': { pack: 'pirate', name: "Pirate dies", versions: [["Falls to the deck", "pirate-death-falls-to-the-deck"], ["Gurgle and cutlass", "pirate-death-gurgle-and-cutlass"], ["Overboard cry", "pirate-death-overboard-cry"]] },
  'cannoneer-step': { pack: 'pirate', name: "Cannoneer moves", versions: [["Heavy on planks", "cannoneer-step-heavy-on-planks"], ["Planks groan", "cannoneer-step-planks-groan"], ["Rolls his gun", "cannoneer-step-rolls-his-gun"]] },
  'cannoneer-attack': { pack: 'pirate', name: "Cannoneer attacks", versions: [["Cannon fire", "cannoneer-attack-cannon-fire"], ["Ships gun", "cannoneer-attack-ships-gun"], ["Lit and loosed", "cannoneer-attack-lit-and-loosed"]] },
  'cannoneer-hurt': { pack: 'pirate', name: "Cannoneer hurt", versions: [["Deep bellow", "cannoneer-hurt-deep-bellow"], ["Gut grunt", "cannoneer-hurt-gut-grunt"], ["Big oi", "cannoneer-hurt-big-oi"]] },
  'cannoneer-death': { pack: 'pirate', name: "Cannoneer dies", versions: [["Down like a mast", "cannoneer-death-down-like-a-mast"], ["Topples with his shot", "cannoneer-death-topples-with-his-shot"], ["Sigh and slump", "cannoneer-death-sigh-and-slump"]] },
  'burrower-step': { pack: 'mine', name: "Burrowing beast moves", versions: [["Rumble under the floor", "burrower-step-rumble-under-the-floor"], ["Grinding through", "burrower-step-grinding-through"], ["Scrabbling claws", "burrower-step-scrabbling-claws"]] },
  'burrower-attack': { pack: 'mine', name: "Burrowing beast attacks", versions: [["Bursts out", "burrower-attack-bursts-out"], ["Ice and jaws", "burrower-attack-ice-and-jaws"], ["Rock shatter and snap", "burrower-attack-rock-shatter-and-snap"]] },
  'burrower-hurt': { pack: 'mine', name: "Burrowing beast hurt", versions: [["Raw squeal", "burrower-hurt-raw-squeal"], ["Grating growl", "burrower-hurt-grating-growl"], ["Thick hide", "burrower-hurt-thick-hide"]] },
  'burrower-death': { pack: 'mine', name: "Burrowing beast dies", versions: [["Sinks back", "burrower-death-sinks-back"], ["Curls and stills", "burrower-death-curls-and-stills"], ["Last screech in rubble", "burrower-death-last-screech-in-rubble"]] },
  'miner-step': { pack: 'mine', name: "Miner moves", versions: [["Boots on gravel", "miner-step-boots-on-gravel"], ["Snow and tools", "miner-step-snow-and-tools"], ["Hobnails on rock", "miner-step-hobnails-on-rock"]] },
  'miner-attack': { pack: 'mine', name: "Miner attacks", versions: [["Pickaxe swing", "miner-attack-pickaxe-swing"], ["Pickaxe thrown", "miner-attack-pickaxe-thrown"], ["Heavy pick", "miner-attack-heavy-pick"]] },
  'miner-hurt': { pack: 'mine', name: "Miner hurt", versions: [["Cough and curse", "miner-hurt-cough-and-curse"], ["Old mans oof", "miner-hurt-old-mans-oof"], ["Ngh", "miner-hurt-ngh"]] },
  'miner-death': { pack: 'mine', name: "Miner dies", versions: [["Drops his pick", "miner-death-drops-his-pick"], ["Coughing fall", "miner-death-coughing-fall"], ["Cry in the shaft", "miner-death-cry-in-the-shaft"]] },
  'yeti-step': { pack: 'mine', name: "Yeti moves", versions: [["Deep snow", "yeti-step-deep-snow"], ["Ice underfoot", "yeti-step-ice-underfoot"], ["Snorting tread", "yeti-step-snorting-tread"]] },
  'yeti-attack': { pack: 'mine', name: "Yeti attacks", versions: [["Roar and leap", "yeti-attack-roar-and-leap"], ["Beast howl", "yeti-attack-beast-howl"], ["Swat", "yeti-attack-swat"]] },
  'yeti-hurt': { pack: 'mine', name: "Yeti hurt", versions: [["Bellow", "yeti-hurt-bellow"], ["Snarling yelp", "yeti-hurt-snarling-yelp"], ["Low grunt", "yeti-hurt-low-grunt"]] },
  'yeti-death': { pack: 'mine', name: "Yeti dies", versions: [["Falls into snow", "yeti-death-falls-into-snow"], ["Long moan", "yeti-death-long-moan"], ["Last snarl", "yeti-death-last-snarl"]] },
  'ghost-step': { pack: 'castle', name: "Ghost drifts", versions: [["Deep sliding vowel", "ghost-step-deep-sliding-vowel"], ["Two voices sliding", "ghost-step-two-voices-sliding"], ["Breath and hum", "ghost-step-breath-and-hum"]] },
  'ghost-attack': { pack: 'castle', name: "Ghost attacks", versions: [["Rising wail", "ghost-attack-rising-wail"], ["Reaching through", "ghost-attack-reaching-through"], ["Howl from the wall", "ghost-attack-howl-from-the-wall"]] },
  'ghost-hurt': { pack: 'castle', name: "Ghost hurt", versions: [["Hollow cry", "ghost-hurt-hollow-cry"], ["Sucked breath", "ghost-hurt-sucked-breath"], ["Sour note", "ghost-hurt-sour-note"]] },
  'ghost-death': { pack: 'castle', name: "Ghost fades", versions: [["Lets go", "ghost-death-lets-go"], ["Sinking vowel", "ghost-death-sinking-vowel"], ["Sigh into stone", "ghost-death-sigh-into-stone"]] },
  'knight-step': { pack: 'castle', name: "Knight moves", versions: [["Plates clink", "knight-step-plates-clink"], ["Heavy harness", "knight-step-heavy-harness"], ["Uneven and empty", "knight-step-uneven-and-empty"]] },
  'knight-attack': { pack: 'castle', name: "Knight attacks", versions: [["Arm then blade", "knight-attack-arm-then-blade"], ["Creak and cut", "knight-attack-creak-and-cut"], ["Lance step", "knight-attack-lance-step"]] },
  'knight-hurt': { pack: 'castle', name: "Knight hurt", versions: [["Plate struck", "knight-hurt-plate-struck"], ["Hollow clank", "knight-hurt-hollow-clank"], ["Rattled", "knight-hurt-rattled"]] },
  'knight-death': { pack: 'castle', name: "Knight dies", versions: [["Falls apart", "knight-death-falls-apart"], ["Plates on flagstones", "knight-death-plates-on-flagstones"], ["Scatter and roll", "knight-death-scatter-and-roll"]] },
  'armour-step': { pack: 'castle', name: "Suit of armour moves", versions: [["Iron tread", "armour-step-iron-tread"], ["Grinding joints", "armour-step-grinding-joints"], ["Stone floor clank", "armour-step-stone-floor-clank"]] },
  'armour-attack': { pack: 'castle', name: "Suit of armour attacks", versions: [["Great swing", "armour-attack-great-swing"], ["Cleaving blow", "armour-attack-cleaving-blow"], ["Halberd scrape", "armour-attack-halberd-scrape"]] },
  'armour-hurt': { pack: 'castle', name: "Suit of armour hurt", versions: [["Bell dull", "armour-hurt-bell-dull"], ["Dented", "armour-hurt-dented"], ["Rings hollow", "armour-hurt-rings-hollow"]] },
  'armour-death': { pack: 'castle', name: "Suit of armour dies", versions: [["Comes to pieces", "armour-death-comes-to-pieces"], ["Topples whole", "armour-death-topples-whole"], ["Helmet rolls away", "armour-death-helmet-rolls-away"]] },
  'beetle-step': { pack: 'jungle', name: "Beetle moves", versions: [["Many hard legs", "beetle-step-many-hard-legs"], ["Heavy carapace", "beetle-step-heavy-carapace"], ["Through the undergrowth", "beetle-step-through-the-undergrowth"]] },
  'beetle-attack': { pack: 'jungle', name: "Beetle attacks", versions: [["Horn butt", "beetle-attack-horn-butt"], ["Mandibles", "beetle-attack-mandibles"], ["Ramming", "beetle-attack-ramming"]] },
  'beetle-hurt': { pack: 'jungle', name: "Beetle hurt", versions: [["Shell knock", "beetle-hurt-shell-knock"], ["Angry chitter", "beetle-hurt-angry-chitter"], ["Crack", "beetle-hurt-crack"]] },
  'beetle-death': { pack: 'jungle', name: "Beetle dies", versions: [["Shell splits", "beetle-death-shell-splits"], ["Legs in the air", "beetle-death-legs-in-the-air"], ["Burst", "beetle-death-burst"]] },
  'wasp-step': { pack: 'jungle', name: "Wasp flies", versions: [["Angry hum", "wasp-step-angry-hum"], ["Deep drone", "wasp-step-deep-drone"], ["Passing buzz", "wasp-step-passing-buzz"]] },
  'wasp-attack': { pack: 'jungle', name: "Wasp attacks", versions: [["Dart and sting", "wasp-attack-dart-and-sting"], ["Needle", "wasp-attack-needle"], ["Whine and jab", "wasp-attack-whine-and-jab"]] },
  'wasp-hurt': { pack: 'jungle', name: "Wasp hurt", versions: [["Buzz stutters", "wasp-hurt-buzz-stutters"], ["Squeak", "wasp-hurt-squeak"], ["Swatted", "wasp-hurt-swatted"]] },
  'wasp-death': { pack: 'jungle', name: "Wasp dies", versions: [["Spins down", "wasp-death-spins-down"], ["Splat and twitch", "wasp-death-splat-and-twitch"], ["Buzz dies away", "wasp-death-buzz-dies-away"]] },
  'snapper-step': { pack: 'jungle', name: "Snapping plant moves", versions: [["Vines stretch", "snapper-step-vines-stretch"], ["Roots drag", "snapper-step-roots-drag"], ["Leans in", "snapper-step-leans-in"]] },
  'snapper-attack': { pack: 'jungle', name: "Snapping plant attacks", versions: [["Whip and reel", "snapper-attack-whip-and-reel"], ["Jaws close", "snapper-attack-jaws-close"], ["Lashing vine", "snapper-attack-lashing-vine"]] },
  'snapper-hurt': { pack: 'jungle', name: "Snapping plant hurt", versions: [["Stem snaps", "snapper-hurt-stem-snaps"], ["Wet hiss", "snapper-hurt-wet-hiss"], ["Shrinks back", "snapper-hurt-shrinks-back"]] },
  'snapper-death': { pack: 'jungle', name: "Snapping plant dies", versions: [["Dries and drops", "snapper-death-dries-and-drops"], ["Withering sigh", "snapper-death-withering-sigh"], ["Bursts and sags", "snapper-death-bursts-and-sags"]] },
  'cinder-step': { pack: 'volcano', name: "Cinder moves", versions: [["Crackling feet", "cinder-step-crackling-feet"], ["Hot skitter", "cinder-step-hot-skitter"], ["Little puffs", "cinder-step-little-puffs"]] },
  'cinder-attack': { pack: 'volcano', name: "Cinder attacks", versions: [["Blows itself up", "cinder-attack-blows-itself-up"], ["Flash of flame", "cinder-attack-flash-of-flame"], ["Spits sparks", "cinder-attack-spits-sparks"]] },
  'cinder-hurt': { pack: 'volcano', name: "Cinder hurt", versions: [["Hiss and pop", "cinder-hurt-hiss-and-pop"], ["Coal splits", "cinder-hurt-coal-splits"], ["Yelping spit", "cinder-hurt-yelping-spit"]] },
  'cinder-death': { pack: 'volcano', name: "Cinder dies", versions: [["Quenched", "cinder-death-quenched"], ["Crumbles to embers", "cinder-death-crumbles-to-embers"], ["Fizzles out", "cinder-death-fizzles-out"]] },
  'stoker-step': { pack: 'volcano', name: "Stoker moves", versions: [["Boots and shovel", "stoker-step-boots-and-shovel"], ["Ash underfoot", "stoker-step-ash-underfoot"], ["Iron shod", "stoker-step-iron-shod"]] },
  'stoker-attack': { pack: 'volcano', name: "Stoker attacks", versions: [["Gout of flame", "stoker-attack-gout-of-flame"], ["Flamethrower", "stoker-attack-flamethrower"], ["Flung shovelful", "stoker-attack-flung-shovelful"]] },
  'stoker-hurt': { pack: 'volcano', name: "Stoker hurt", versions: [["Smoky grunt", "stoker-hurt-smoky-grunt"], ["Cough of ash", "stoker-hurt-cough-of-ash"], ["Growled ugh", "stoker-hurt-growled-ugh"]] },
  'stoker-death': { pack: 'volcano', name: "Stoker dies", versions: [["Falls into the embers", "stoker-death-falls-into-the-embers"], ["Shovel clatters", "stoker-death-shovel-clatters"], ["Scorched cry", "stoker-death-scorched-cry"]] },
  'hammerer-step': { pack: 'volcano', name: "Hammerer moves", versions: [["Forge floor boom", "hammerer-step-forge-floor-boom"], ["Apron and iron", "hammerer-step-apron-and-iron"], ["Grunting tread", "hammerer-step-grunting-tread"]] },
  'hammerer-attack': { pack: 'volcano', name: "Hammerer attacks", versions: [["Hammer waves", "hammerer-attack-hammer-waves"], ["Molten blow", "hammerer-attack-molten-blow"], ["Sledge", "hammerer-attack-sledge"]] },
  'hammerer-hurt': { pack: 'volcano', name: "Hammerer hurt", versions: [["Bull grunt", "hammerer-hurt-bull-grunt"], ["Hnnh", "hammerer-hurt-hnnh"], ["Struck apron", "hammerer-hurt-struck-apron"]] },
  'hammerer-death': { pack: 'volcano', name: "Hammerer dies", versions: [["Hammer then body", "hammerer-death-hammer-then-body"], ["Down on the anvil", "hammerer-death-down-on-the-anvil"], ["Bellows stop", "hammerer-death-bellows-stop"]] },
  'thug-step': { pack: 'neon', name: "Gang member moves", versions: [["Light trainers", "thug-step-light-trainers"], ["Scuffing run", "thug-step-scuffing-run"], ["Jacket and chain", "thug-step-jacket-and-chain"]] },
  'thug-attack': { pack: 'neon', name: "Gang member attacks", versions: [["Bat crack", "thug-attack-bat-crack"], ["Snap then hit", "thug-attack-snap-then-hit"], ["Aluminium ping", "thug-attack-aluminium-ping"]] },
  'thug-hurt': { pack: 'neon', name: "Gang member hurt", versions: [["Yelp", "thug-hurt-yelp"], ["Argh", "thug-hurt-argh"], ["Spat grunt", "thug-hurt-spat-grunt"]] },
  'thug-death': { pack: 'neon', name: "Gang member dies", versions: [["Out cold", "thug-death-out-cold"], ["Whistle dies", "thug-death-whistle-dies"], ["Cry and clatter", "thug-death-cry-and-clatter"]] },
  'drone-step': { pack: 'neon', name: "Drone flies", versions: [["Rotor hum and whoosh", "drone-step-rotor-hum-and-whoosh"], ["Buzzing quad", "drone-step-buzzing-quad"], ["Low hover", "drone-step-low-hover"]] },
  'drone-attack': { pack: 'neon', name: "Drone attacks", versions: [["Zap", "drone-attack-zap"], ["Charge and fire", "drone-attack-charge-and-fire"], ["Marks you", "drone-attack-marks-you"]] },
  'drone-hurt': { pack: 'neon', name: "Drone hurt", versions: [["Sparks and wobble", "drone-hurt-sparks-and-wobble"], ["Casing cracks", "drone-hurt-casing-cracks"], ["Glitch", "drone-hurt-glitch"]] },
  'drone-death': { pack: 'neon', name: "Drone dies", versions: [["Stalls and crashes", "drone-death-stalls-and-crashes"], ["Burns out", "drone-death-burns-out"], ["Power down clatter", "drone-death-power-down-clatter"]] },
  'bouncer-step': { pack: 'neon', name: "Bouncer moves", versions: [["Slow heavy shoes", "bouncer-step-slow-heavy-shoes"], ["Leather and creak", "bouncer-step-leather-and-creak"], ["Rooftop stomp", "bouncer-step-rooftop-stomp"]] },
  'bouncer-attack': { pack: 'neon', name: "Bouncer attacks", versions: [["Grab and heave", "bouncer-attack-grab-and-heave"], ["Heave you over", "bouncer-attack-heave-you-over"], ["Straight right", "bouncer-attack-straight-right"]] },
  'bouncer-hurt': { pack: 'neon', name: "Bouncer hurt", versions: [["Barely bothered", "bouncer-hurt-barely-bothered"], ["Big oof", "bouncer-hurt-big-oof"], ["Annoyed", "bouncer-hurt-annoyed"]] },
  'bouncer-death': { pack: 'neon', name: "Bouncer dies", versions: [["Big man down", "bouncer-death-big-man-down"], ["Knees then face", "bouncer-death-knees-then-face"], ["Grunt and timber", "bouncer-death-grunt-and-timber"]] },
};

export const NEW_CREDITS = [
  "Bone snap / 00035, by haus.the.child (https://freesound.org/s/828921/)",
  "Bone snap · crunch / 00156, by abernatchez1 (https://freesound.org/s/503137/)",
  "Breaking glass / 00113, by sgossner (https://freesound.org/s/375118/)",
  "Breath · heavy / 00169, by Nox_Sound (https://freesound.org/s/554906/)",
  "Bubble / 00717, by Sol5 (https://freesound.org/s/447061/)",
  "Bullet drop / 00473, by MPierluissi (https://freesound.org/s/460859/)",
  "Bullet drop · metal / 00103, by BlondPanda (https://freesound.org/s/777990/)",
  "Cloth movement · jacket / 00269, by BlondPanda (https://freesound.org/s/778514/)",
  "Cloth rustle / 00152, by Rico_Casazza (https://freesound.org/s/538930/)",
  "Cloth rustle · jacket / 00558, by brandondelehoy (https://freesound.org/s/494788/)",
  "Cloth rustle · leather / 00273, by ALLANZ10D (https://freesound.org/s/269760/)",
  "Cough / 00038, by obooth3 (https://freesound.org/s/446491/)",
  "Cough · deep / 07577, by ThabzMalik (https://freesound.org/s/767045/)",
  "Cough · loud / 00019, by SoundBiterSFX (https://freesound.org/s/732014/)",
  "Door movement · metal, heavy / 00319, by kyles (https://freesound.org/s/407301/)",
  "Door movement · metal, heavy / 01822, by MRGNZZ (https://freesound.org/s/685782/)",
  "Drip / 00028, by ShadowSilhouette (https://freesound.org/s/489747/)",
  "Fall · heavy / 01789, by CosmicEmbers (https://freesound.org/s/160738/)",
  "Fall · thud / 02774, by OptronTeamFilms (https://freesound.org/s/553741/)",
  "Fall · thud / 03079, by deleted_user_2104797 (https://freesound.org/s/346693/)",
  "Ice break / 00077, by Glitchedtones (https://freesound.org/s/380250/)",
  "Ice break / 00082, by JarredGibb (https://freesound.org/s/263930/)",
  "Ice break / 00216, by Glitchedtones (https://freesound.org/s/380270/)",
  "Ice break · crunch / 00806, by getwecked (https://freesound.org/s/764657/)",
  "Ice break · crunch / 01328, by ABouch (https://freesound.org/s/174943/)",
  "Ice break · crunch / 03107, by ABouch (https://freesound.org/s/507890/)",
  "Ice cube / 00164, by juliadang (https://freesound.org/s/468177/)",
  "Pipe · wood / 00861, by Anthousai (https://freesound.org/s/406490/)",
  "Sword movement · metal / 00162, by AuDRoger (https://freesound.org/s/471147/)",
  "Sword movement · metal / 00180, by Vrymaa (https://freesound.org/s/770035/)",
  "Walking footsteps · sneakers / 00053, by felix.blume (https://freesound.org/s/705746/)",
  "Wood break / 00158, by Garuda1982 (https://freesound.org/s/418500/)",
  "FSD50K, the collection the other field recordings were chosen from, by Eduardo Fonseca, Xavier Favory, Jordi Pons, Frederic Font and Xavier Serra (https://zenodo.org/records/4060432)",
];
