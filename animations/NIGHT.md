# Tonight, in this order

1. The player's model (last part of this file). First, because every animation of theirs has to be checked on the body they end up with.
2. The big animation check and fix.
3. The missing sounds.

# The big animation check and fix

Asked for on 27 December: "There are still a lot of animations that involve weird wrist or arm movements like the hammer smash for the foreman, and then lots of clipping through other objects like the wardens shield charge. Get these fixes lined up to be an overnight big test and fix."

Work in `dungeon-next` (branch `next`), then bring `stage3` and the test link up to date. The main game stays as it is. Keep what the user picked (`PICKS.md`, their words win): make the same animation cleaner, do not swap it for another.

## 1. Teach the checker to see it

`probe.mjs` finds nothing wrong with `foreman-smash` or `warden-lunge`, so it does not measure what the user sees. `faults()` only knows a weapon in its owner's head or chest, and out of reach. Add, for every frame:

- **Wrists:** the angle between forearm and hand, and how far the hand is rolled round it. More than a person can do is a fault (about 70 degrees up or down, 30 to the side, 85 of roll each way).
- **Elbows and shoulders:** bent backwards, an elbow above the shoulder for no reason, an upper arm through the chest.
- **Jumps:** a hand, elbow or weapon that moves or turns much further in one frame than in those around it.
- **Two-handed grips:** the second hand off the handle.
- **Passing through things:** weapon, shield, arms and body against the other fighter (before and after the blow, not at it), crates low and tall, barrels, walls, the floor, and the arms and legs of its owner.
- **In real rooms too:** the scenes have few crates. Play each charge, leap, throw, knock and long weapon beside crates, walls, corners and other enemies, in all eight directions.

It must flag both of the user's examples before anything is fixed. If it does not, it is not done.

## 2. Go through all of them

All 81 picks, the four versions of the eggs, and those with no new version (walking, being shoved, catching fire, stances). The probe first, then contact sheets from two sides, looked at one by one. List every fault in this file with how bad it is.

## 3. Fix, worst first

1. Foreman's hammer smash. Warden's shield charge.
2. The other bosses and big ones: Warden's thrust, quake and shield throw, Foreman's keg and push, Commander's sword and charge, twins, yeti, brute, bouncer, hammerer, cannoneer.
3. You: sword, dagger, axe, guns, grenade, shove, in every pair of weapons.
4. Everyone else, then being hit and dying.

Fix the cause once where many share it: wrist limits and elbow direction in `rig.ts`, stopping short of whatever is in the way in `moves/act.ts`. Then see that nothing that was good has changed.

## 4. Before it goes on the test link

- The probe clean, or each thing left written down with the reason.
- Before and after sheets of everything that was changed, looked at.
- All tests, both playthroughs with new animations on, `scripts/testing.mjs`, and no slower to draw.
- A short list for the user of what changed and what is worth a look, with anything that needs their choice.

## Found

(To be filled in.)

---

# Second job for the same night: the missing sounds

Asked for on 27 December: "add the missing sounds to the overnight work". After the animations, or beside them while something slow runs. The animations come first if credits are short.

Work in `/home/user/dungeon-sounds` (branch `sounds`), the way `sounds/real/README.md` says. The user's words are in `sounds/PICKS.md` under "Ideas for later", and they win. Realistic, two to four versions of each. Where they wrote "not sure what I want", make versions that differ clearly from each other.

In this order:

1. **What is in the game already and silent:** battle axe and dagger (swing, hit), shotgun (shot, hit, reload, empty), grenade (pin and throw, bounce, bang), spitter (spit, landing, sizzle).
2. **Bosses:** Hive Queen, Commander, Warden, Twins, Foreman: arrive, each attack, hurt, half health, die. Themes last.
3. **The other worlds' enemies:** steps, attack, hurt and death for crab, pirates, cannoneer, burrower, miners, yeti, ghost, knights, suit of armour, beetle, wasp, snapper, cinder, stoker, hammerer, thugs, drone, bouncer. Several kinds are newer than the user's notes: go by what they are made of and how they move.
4. **If credits are left:** doors, footsteps, backgrounds and music of the other worlds, and the weapons that are not in the game yet.

Rules:

- Only what may go into a game sold on Steam: CC0 first, then CC BY 4.0 with the credit written down (page, author, licence). Never non-commercial, share-alike, unclear or paid.
- Freesound, OpenGameArt, kenney.nl, sonniss and pixabay turn automated visitors away: do not fetch from them. Use the GitHub collections already set up.
- Loudness by kind, as in `spec.py`. The user found it very loud at first.

Then into the testing area: `src/ui/soundlist.ts`, the packs in `public/sounds` and their upload, the cues in `src/ui/theatre.ts` (`Score`, `VOICED`, the "no sounds of its own yet" note), the credits, and the sounds page. Check with a run through every world that each one plays at the right moment, and nothing asks for a file that is not there.

---

# The player's model

Asked for on 27 December: "Also throw in some work on the players model for tonight, make it higher res and more realistic."

- **Keep who it is:** the rust-orange armoured spacesuit with the dark visor, the pale chest plates, the light on the chest and the pack on the back. Finer and more real, not somebody else. The user likes the mix of realism and clay, and dislikes goofy wrists.
- **Shape:** proper proportions, and shoulders, elbows, knees, neck and waist that join up where there are gaps between blocks now. Real hands with fingers round the grips. Boots with soles. A helmet with a rim, a seal and a visor that reflects. Plates with edges and thickness, straps, buckles, hoses, seams and folds in the cloth.
- **Surface:** more detail in the material: scratched paint with metal under it, worn edges, dirt in the creases, woven cloth, rubber, a little shine on the visor. Sharp when the camera is close, not only from above.
- **Weapons too**, where they look rough beside the new body: sword, dagger, axe, handgun, shotgun, grenade.
- **It still has to work with everything:** the joints (`rig.ts`), all weapon pairs, scorch marks and blood, being see-through, dying, up to four players in different colours later on.
- **And run well:** measure triangles and frame time before and after with four players on screen, on the phone settings as well. A lighter version for far away if it needs one. The main cost must not be the download either.
- Made in code, or from assets that may go into a game sold on Steam, with the source written down.
- **To compare:** the old one stays in the testing area as a switch, Old and New body, until the user has chosen. Pictures of both from the front, side, back and close up, looked at before it goes on the link.
