# Attack animations: the brief

A set of attack animations with several versions of each, for the user to choose from later on one page.
Nothing here goes into the game until they have picked.

## What the user asked for

- Trooper: the aimed shot and the new hip fire must look clearly different. The hip fire happens when a marksman
  who was hit in the open goes round your cover: he moves, then shoots at half damage in the same turn.
- Better attack animations for the others too.

## What the user likes and dislikes, from earlier rounds

- Likes the mix of realism and "almost like clay motion characters": bodies move in 12 poses a second. Keep that.
- Wants it as realistic as this style allows. Dislikes anything cartoony or like a children's drawing.
- Did not like a full spin when swinging the battle axe. Did not like sword kills on a boss that just stands still.
- Hates things passing through each other: check blades, arms, guns and walls.
- Likes a slight bob and idle movement, volumetric smoke, embers, scorch marks, and effects that die out slowly.
- The Commander is a short Napoleon-like person on an obvious machine. The Foreman is human. The twins are egg-shaped.
- Sound picks lean gory and weighty: slicing flesh for crawlers, metal crunch for troopers.

## Order of work

1. Trooper: aimed shot, hip fire while moving, and how he brings the gun up between the two.
2. The player: sword, dagger, battle axe, energy sword, handgun, machine gun, shotgun, laser rifle, acid gun,
   ready shot, shove, grenade throw.
3. Being hit: flinch, stagger, blocked, stunned, and dying, for each body shape.
4. Crawler, brute, spitter. Then the six other worlds' enemies. Then the five bosses.

Two or three versions of each that truly differ (weight, timing, stance), not the same one at three speeds.
Fewer, better ones beat a long list. One version is always "as it is now", to compare with.

## Limits

- The rules of the game stay as they are: `src/engine` only gets, at most, a mark on an event that says a shot was from the hip.
- An attack holds up play, so about as long as now: roughly 0.3 to 0.8 s, a little more for bosses and killing blows.
- Must run well on a phone: no extra draw calls worth mentioning, no new downloads, nothing made anew each frame.
- Respect "less motion" as the game does. Every attack must stay readable from the game's own camera, both landscape
  and upright phone, not just close up.
- Steam-safe: only things made here, or free for commercial use with the source and licence noted in `animations/SOURCES.md`.

## What has to be checked before the user sees anything

The user found the same faults over and over and does not want to have to look for them. Every new or changed move goes
through all of this first, and nothing is shown until it passes:

1. `CHECK=1 node animations/probe.mjs` (three at a time with `PART=0/3` and so on) ends in "All good", for every attack.
   It looks at every frame for: a hand that comes off its arm, a wrist bent or rolled further than a real one, an elbow
   inside the chest or above the shoulder, and weapons in the owner, the floor, a wall or a crate.
2. `npx vitest run tests/arms.test.ts tests/clear.test.ts` for everything done aboard the ship: the same for arms, and
   every point of the body against every solid piece of the ship, on every way somebody can walk.
3. Look at the pictures (`animations/sheet.mjs`) from the front, from behind and close by, also just after a weapon is put
   away and on the way back to standing. The user notices these: arms that are odd only after something was put away, and
   stretches, sitting and reaching that are not natural.

Rules that follow from it:

- The skeleton itself keeps wrists within limits (`limit` in `rig.ts`). If a move needs more, move the elbow or the body.
- An empty hand is `loose`: straight on from the forearm, not as if it still held the weapon.
- A raised hand has its elbow below or beside it, not behind.
- Who sits, sits on something, steps up to it, and has their arms on top of the table.
- Never let a body walk closer to a post, railing or corner than its arms swing.
- Nothing appears in a hand from nowhere: it is taken from the thigh, the belt or the back, where it can be seen, and put back there.
