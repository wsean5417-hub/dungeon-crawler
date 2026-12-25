# Sound plan

How every world, enemy, boss and weapon gets a sound of its own, so that you could tell them apart with your eyes closed. Everything beyond the ship is a draft and may change with the game. All of it can be heard on the listening page, under "Ideas for later".

**Sound work is paused** until the game is more fleshed out. When it starts again, read [PICKS.md](PICKS.md) first, then [SOURCES.md](SOURCES.md) for free recordings. Both win over anything below.

## The user's picture

Everything should look and sound realistic. The sounds made in code are placeholders, to be replaced by recordings or things worked from them.

| Boss | The user's picture | Points the sound towards |
|---|---|---|
| Hive Queen | A giant bee | Wings and buzzing first, a shrieking bellow on top. She dies in a buzz that slowly fades |
| Commander | Military, prim and proper | A realistic bugle, a strict and repetitive parade beat, orders given as a roar |
| Warden | An ancient guardian of a tomb | Stone, dust and three deep tolls |
| The Twins | Two of the same thing in different clothes | One tune passed between them line by line, at slightly different pitch and from different sides |
| The Foreman | A working man, like a blacksmith | Hammer, anvil and bellows, and a start-of-shift bell |

| World | The user's picture | Points the sound towards |
|---|---|---|
| Derelict ship | An old wooden pirate ship. The current first theme is in space, so whether this is a separate world is still open | Waves, creaking timber, rope, a ship's bell |
| Frozen mine | An Indiana Jones mineshaft in snow and ice | Wind in the shaft, snow crunch with the odd tink of ice |
| Haunted castle | Dracula's castle | Storm, organ, ravens, plate armour |
| Jungle temple | Vines, overgrowth, carved stone and rocks | Insects and birds, leaves brushed aside at the door |
| Volcano forge | Inside a volcano, on burnt rock | A gentle bubble of lava, hammers in time |
| Neon rooftops | An 80s disco or club, almost Hotline Miami | Synth music, and the crowd heard through a door |

Where a table below disagrees, this one is right.

## Three rules

1. **One owner per trick.** The bold words below are each used in one place only. Anything new has to pick one that is free.
2. **Meaning never changes.** Being noticed, a wind-up warning, stunned, your turn, enemy turn, bonus action, room cleared, a lost life and all menu sounds are the same in every world (`fixed` in the code). They must carry on a phone, which plays little below 300 Hz, and nothing else may be louder at that moment: when sound goes into the game, music should drop by 6 dB while a warning plays.
3. **A world is mostly settings.** `worlds.ts` holds its floor, crate and wall, its echoes, scale and tempo. Steps, doors, shoves and knocks ask the world what they sound like. Only its instruments and creatures need new recipes.

## Worlds

| World | Music | Scale and tempo | Floor, doors, knocks | Echo |
|---|---|---|---|---|
| Derelict ship (now) | **Detuned synths**, sub bass, machine drums | D minor, 120 | Hollow metal that rings unevenly; airlock hiss | Short, bright, metal |
| Frozen mine | **Bowed glass**, music box, creaking rope and wood | E Lydian, 90, with long silences | Crunch, then a crack that runs away; a door of ice breaking free | Long, bright, late |
| Haunted castle | **Pipe organ**, harpsichord, choir | G harmonic minor, 108, in three | Dull stone, no ring; wooden door on a groaning hinge | Longest, dark |
| Jungle temple | **Wooden bars, clay pots, breathy flute**, hand drums | A minor pentatonic, 100, in five | Leaves and wet earth; a stone slab grinding | Almost none; insects instead |
| Volcano forge | **Anvils, bellows**, low brass, big drums | C Phrygian dominant, 132 | Iron grating over a rumble; a chain hauling a gate up | Medium, thick, low |
| Neon rooftops | **Slap bass, gated snare, electric piano** | F sharp Dorian, 112, swung | Wet concrete; a door that buzzes and clicks | Open air: one slap back, no tail |

Calm, sneaking and fighting music in a world always share a tempo, scale and length, so they can cross over on a beat.

## Enemies

A family shares a voice. Each kind in it differs in size and rhythm.

| Family | Voice | Moves like |
|---|---|---|
| Crawler | **Dry clicks** and rasping shrieks | Quick claws, five or more a step |
| Trooper | **Helmet radio** | Two-part armoured boot |
| Brute | **Slow rattle in a big chest**, under 120 Hz | One heavy thud |
| Spitter | **Gargle and bubbles** | A wet drag |
| Mine: burrowing beast | **Teeth grinding on rock** | Never steps: a rumble that gets closer |
| Castle: knight, waking armour | **No voice, only plates and chain** | Clanking, uneven |
| Castle: ghost | **A sung vowel sliding between notes**, breathed in and not out | Silent |
| Jungle: grabbing plant | **Rubbery creak**, like a rope under load | A snap when it reaches |
| Volcano: machine | **Steam valve and piston**, strictly in time | Piston, hiss, piston, hiss |
| Neon: gang | **Whistles and finger snaps** | Light trainers |
| Neon: drone | **Four thin rotors that beat against each other** | Whirr that rises as it moves |

## Bosses

Each has a short theme that is also heard in its entrance, its half-health change and its death, so players learn it.

| Boss | Sound | Theme |
|---|---|---|
| Hive Queen | **Three throats at once**, over a swarm | A half step up and back, faster and faster |
| Commander | **Voice through a loudspeaker**, bugle, boots in step | A four-note bugle call. At half health it is played in the wrong key |
| Warden | **Shield like a huge bell**. Dull from the front, open from behind, so you can hear which side you hit | Slow toll, with one note missing |
| The Twins | **Every phrase is asked and answered**, one left, one right | When one dies, its answers go silent. The one left gets louder and faster |
| The Foreman | **Factory whistle and hammer on barrels** | Work song on barrels. The barrel's note rises until it blows |

## Weapons

What you hear is the moving part first and the damage second, so the tail tells you the weapon and the hit tells you the target. Each has its own rhythm, the easiest thing to know with eyes closed.

| Weapon | Rhythm | Sound | Must not be mistaken for |
|---|---|---|---|
| Sword (now) | swing, hit | Air, then steel or flesh | |
| Dagger | **two quick flicks** | Tiny, high, almost no low end | Sword: no whoosh |
| Battle axe | **long wind, late hit, a drag** | Low air, wood handle, deep chop, pulled free | Brute smash: wood, not rubble |
| Energy sword | **always humming** | Switch-on, steady hum that bends with the swing, spitting hit | Laser rifle: hum, not whine |
| Handgun (now) | one crack | Short and dry | |
| Machine gun | **even chatter** | Soft low knocks, each a little different. Only the first and last are bright, and it gets quieter as it goes on, so a burst does not tire | Trooper shot |
| Shotgun | **boom, then pump** | Wide and low, with shells after it | Fuel barrel: no fire, much shorter |
| Laser rifle | **rising whine, straight beam** | One held note cutting through | Handgun: a held line, not a crack |
| Acid gun | **pump, squirt, sizzle** | The spitter's acid, but from a pressurised tank | Spitter: no throat |
| Frag grenade | clink, pause, blast | Dry crack and **metal raining down** | Fuel barrel: no fire |
| Stun grenade | clink, pause, blast | **Crack, then muffled ringing**. Static version crawls and buzzes | Stunned enemy |
| Cluster grenade | clink, pop, **scattered pops** | Like fireworks, each one small | Frag: many, not one |
| Shockwave grenade | clink, **sucks in, pushes out** | Shove's push, room-sized, no fire or shards | Shove: bigger, breathes in first |
| Fireball | **a rising roar, held, let go** | The game's fire, with a low chant under it | Fuel barrel: starts soft |
| Ice ball | **glass notes gathering, one snap** | The game's ice, tight and small | Coolant barrel: no burst of gas |

Empty clicks are small and dull for each gun, never like "not allowed". A finishing blow is the normal hit, held back for a tenth of a second and then lower and longer.

**Loudness.** Steps are quietest, then menus, hits, and explosions. The loudest weapon is still 2 dB below a barrel. A warning must never play under a weapon: hold it until the weapon has made room, which the check keeps under 1.1 seconds for every one.

## Gadgets and classes

Gadgets not covered above: medkit (**zip and spray**), grapple (**reel ratchet**), swap (**two notes trading places**), frost (the ice family, spreading outward), decoy (**toy-like tune, slightly broken**), flash (the stun grenade without its bang).

A class has a two-second signature for choosing it: Marine, snare and boots; Breaker, knuckles and a door giving way; Sharpshooter, breath, click, one far shot; Scout, three quick steps and a blade; Medic, heartbeat that steadies; Engineer, ratchet and a machine starting; Demolitions, fuse and a small laugh of sparks.

## Adding something new

1. Write down what it is made of, how it moves and its rhythm. If two of the three match something above, change one.
2. Reuse the family's recipe and change the rhythm before the tone. Rhythm survives small speakers and noisy rooms.
3. Run `node sounds/check.mjs`. It lists the closest sounds in the whole game, which is the eyes-closed test in numbers.
