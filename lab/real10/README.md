# The same with far more of everything

"A 10 for realism", built on `lab/real7` (put the files of both in one folder). `sdf.py` is clay to sculpt with, and `beasts.py` makes the brute and the crawler from it (needs scikit-image). `ten.py` draws a scene that `grab.cjs` saved with those, taller walls, water and haze, and `ten.sh` has every picture. `look3.py` shows a sculpt from three sides.

`haunt.py` is for the castle. The first try lost what made the ghosts and knights good: their glow, torn edges and beaten steel, all smoothed away and washed out by the light. Now the ghosts are thin cloth that glows where you look along it, and the light is low.

`ghosts.py wraith`, `ghosts.py lady` and `knight10.py` sculpt the castle's people again (`bits.py` has what they share: thin plates, hands, a skull). Their cloth is not shaped by hand: Blender lets it fall over a simple solid body, as cloth slips between ribs and through thin plates. That body must be the right way out, or the cloth is sucked in.

## When it goes in the game

The user's main rule for it: "we need to make a big effort to keep the game running smoothly even with the higher quality, without comprimising on that quality that is your main aim, save performance wherever you can in that overhaul".

So the look of the approved pictures is fixed, and the savings are made where nobody sees them:

- Measure first: frame time, draw calls, triangles, texture memory and loading time of the game as it is, in every world. After each step, measure again. No step may make it slower than before without paying for it somewhere else.
- Sculpted detail goes into normal, roughness and shadow maps on lighter models. Close by and far away use different ones, and a fight only loads what is in it.
- Compressed textures (KTX2), compressed models (meshopt), shared materials, and one draw call for everything alike.
- Light and shade that never change are baked. Only what moves casts a live shadow.
- Work is spread over frames, shaders are ready before a room is seen, and nothing is made while playing.
- The number of pixels gives way before the quality of the models does, and only on a device that cannot keep up.
- One world and its enemies first, tried on the user's own phone, before the rest is made.

## The order, agreed on 1 January

The overhaul comes before multiplayer, and starts after the weekly credits are back and the owner gives the word. Everything goes on the test link. Each stage ends with a game that works, so that it can wait for more credits.

1. Measure the game as it is: speed, loading and memory in every world. **Done on 2 January**, with limits for the new look: [measured](measured/README.md).
2. The Space Station, its enemies and the player. The owner tries it on a phone before anything else is made.
3. The other seven worlds and the ship, one at a time, measured after each.
4. Animations: the picks with their notes, everything found since (`picks.md`), and weapons put away until an attack is chosen.
5. The check of every animation (`checker.md`), by one and then by another.
6. Sounds: all picks in the game, matched to the movements.
7. The owner plays it, and it moves into the main game when they say so.

Then multiplayer.

## Check before any of it is released: every animation, and every sound against it

Asked for by the owner. One helper does only this, once the new models are in, and another one checks it all again. **How that works is in [checker.md](checker.md), and it is much more than the tests there are now.** This is what it looks for.

**After it has proved itself without help** (part 1 of `checker.md`) **it gets a proper briefing:** this file, `notes/wording.md`, how pictures and measurements are taken (stepped clock, close-ups, `tests/clear`, `draws`, `holsters`, `handover`, `stools`), and the list of what has gone wrong before: weapons through heads, hands and forearms, fists that never open, holders through seats, stretched legs, slow or needless spins, jolts when a model is swapped, bent wrists.

**1. Clipping and loose parts.** Every animation of every model, close by and from several sides, frame by frame and measured as well as looked at:
- nothing goes through the body it belongs to, what it holds, the floor or what stands next to it;
- nothing comes loose. Seen in the quality 10 pictures of the lady with the lantern: the claws of one hand float in the air in front of the fingers, and the hair cuts through the veil;
- nothing jumps from one frame to the next, and nothing appears or disappears at once.

**Odd movements**, in the same round. No joint does what a real one could not, or would not: it is the shoulder and the elbow that lower a sword, and the wrist only follows. Seen in the quality 10 pictures: the kneeling knight bends his wrist outwards to get his sword down. Measured for everybody with the limits in `tests/arms.test.ts`, which so far only the player is held to, and looked at as well, since a joint within its limits can still look wrong. Also weight and balance, feet that slide, and movements that are too slow, too stiff or go the long way round.

**Hands the right way round**, for everybody, at rest and in every animation: thumbs forwards or inwards when an arm hangs down, palms towards the body, and the thumb towards the head of whatever is held unless it is meant to be the other way. Seen backwards by the owner, and to be fixed with the rest: both hands of the stone figure with the striped cloth and the blue wristbands, and the hand that holds the hammer of the big bearded man in the apron. A left hand used on the right arm, or the other way round, looks just like this, so check that first.

**The owner's picks and notes** for each of them are in [picks.md](picks.md). They are part of this check: every note is done, and every pick is looked at again with the new models.

**2. Sounds.** Every sound that was picked is at the moment of the movement it belongs to, and as often as that happens. The Hive Queen who shoots three eggs is heard three times, once as each egg leaves her, not once for all three. The same goes for bursts, combos, footsteps, reloads, landings and things that break. Where possible the sound starts from the same event as the movement, so that it stays right when an animation is changed or sped up, and a test compares both times. Sounds with several parts, such as a fuse and then a boom, are cut up and matched part by part: see `notes/sounds.md`.

It keeps a list of all animations with who looked at what, what was wrong and what was done about it.

## Weapons stay put away until an attack is chosen

Asked for before and again on 1 January: in battles the axe or sword stays on the back, the gun on the hip and the dagger on the thigh, and only what the chosen attack needs is drawn (as aboard the ship, see `src/render/carry.ts` and `src/ship/mate.ts`). It goes in together with the overhaul, since it changes how every one of the player's attacks starts and when its sound is heard. To settle then: drawing must not make a turn feel slower, and the weapon stays in the hand between attacks of one turn.
