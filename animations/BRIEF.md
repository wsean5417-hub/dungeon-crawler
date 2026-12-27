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
