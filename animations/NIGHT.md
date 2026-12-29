# Progress

Kept up to date while the work goes on. Started 27 December, 21:45 UTC. Main game untouched.

- [x] Player's model: merged. "Player model: New / Old" in the testing area.
- [x] Floors and lamp rooms: merged, and the ship stands on the new floors too. About a tenth to a quarter slower to draw without a graphics card; slow machines get a simpler version. To be tried on a real phone.
- [x] Missing sounds: 155 more, in the testing area with whoever makes them (`src/ui/cues.ts`). Nobody has listened to them yet. Still missing: music for the other worlds, weapons that are not in the game.
- [x] Stats: the counting (`src/engine/stats.ts`).
- [x] Win screen, two doors, endless, boss rush.
- [x] Stats page.
- [x] Main menu aboard the ship (`src/ship/`, `src/ui/aboard.ts`). The old start screen is behind a testing switch.
- [x] Fight screen: merged. "Fight screen: new / old" in the testing area; `npm run playtest:screen` checks it on eight screen shapes.
- [x] Animation check: see "Found" further down.
- [x] Purple tiles: bright where it can hit this turn, faint where it has to get ready first (`strikesNow`, `lab/purple.ts`). Before, somebody on a purple tile was hit that turn about 28% of the time. Now 70 to 80% on bright ones from 3 tiles away and more, and never on faint ones. Also closed two holes: a tired knight and a beetle beside you could hit tiles that were not purple.
- [x] The Twins being kept running: tried letting them punch after a run once they have been led about for 2 or 3 turns. No difference (34 to 36% of fights, for a player who looks two turns ahead and knows what they will do), so nothing was changed. Not worth more time.
- [x] Animations page and sounds page updated.
- [x] Desert tomb: the eighth world, merged. Left for later: its own sounds (it borrows the ghost's, the beetle's and the castle armour's), a softer edge to the dust under a mummy's remains, a bandage throw that is more than a straight strip, and about 30% more triangles than the castle.

Found on the way: quicksand could finish somebody off without clearing them away, scarabs shot on their way over a crate stayed on it, and a mummy counted as a kill every time it fell. All fixed. The ship could also freeze the page for good when a run started: `walk` in `src/ship/mate.ts` never ended for somebody already on the first point of their way (about one start in three on a slow machine). `boxedIn` in `src/engine/puzzle.ts` lets whoever a solved puzzle has walled in climb out.

# Tonight, in this order

1. The player's model (further down). First, because every animation of theirs has to be checked on the body they end up with.
2. The main menu (part after it), because it shows that body close up.
3. The fight screen (further down), as it shares the helmet with the menu.
4. Stats, then winning the game and the two extras after it (last two parts of this file). The counting itself goes in before anything else tonight, as it is small and only counts from the day it is there.
5. The big animation check and fix.
6. The floors, and things to fill the lamp rooms (near the end of this file).
7. The missing sounds.
8. The eighth world, the Desert tomb (`notes/desert-tomb.md`). Only once the seven above are done: the user, 27 December, "add the desert tomb after tonight's jobs". If the night is over first, it is the next thing to do. Test link only.

Small things to take along:

- The Animations page still shows the beetle's old roll. In the game it follows the red tiles since 27 December. Build the page again.
- Try a fix for the Twins being kept running: `lab/loops.ts` can hit them for four turns or more without an answer in 41% of fights. Going after far players faster did not help. They are already the hardest boss for the simulated players, so it must not make a normal fight harder.
- **The purple tiles that show where an enemy can attack** (`threatened()` in `src/engine/ai.ts`). The user, 27 December: "feel like I'm playing based off them but the enemies only end up moving 1 or 2 tiles so I'm hiding for no reason". First measure, for every kind in many simulated fights: how far it could go against how far it goes, and how often it attacks a player who stands on a purple tile, near its edge and well inside. Then compare the ways out: tiles where an attack is likely in full colour and barely possible ones faint, or only what it does on its very next turn, with attacks that take a turn to prepare told apart from ones that hit at once. It must never leave out a tile where somebody can be hit. Show nothing of their plans (the user's rule). Making enemies come further would change the difficulty: ask first.
- The user said on 27 December to use more agents as and when needed, for this and other jobs.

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

Checked with `probe.mjs` (all 78 picks, drawn from the joints 50 times a second; `CROWD=1` puts crates all round both fighters). 33 of them had something: the full list before is what `git show` of the commit "The animation checker sees wrists" finds.

**One cause for most of it.** A hand was put where a pose said, and turned as it said, and nobody asked the arm. Now, in `rig.ts` (`ease`, `relieve`, `twist`): the elbow goes where that hand needs it, the hand slides round a handle, the forearm takes half of a roll, and only what is left is for the wrist. If that is still too much, the weapon gives way.

| | Before | Now |
|---|---|---|
| Foreman's smash, keg, push | wrist up to 90 degrees too far, hammer 0.4 tiles into the floor | natural, hammer rests on the floor; keg: 45 too far for a moment as it lets go |
| Warden's shield charge | wrist too far, shield 0.13 into you | wrist fine, stops shorter |
| Warden's shield throw | flew through the middle of you, wrist 85 too far | cuts past your side; wrist 50 rolled for two frames |
| Axe, dagger, sword | up to 80 too far | fine; sword 18 for a moment |
| Pirate's knives, captain's sword, sentinel, dynamite | 60 to 100 too far | fine, or under 15; the captain's left hand rolls 46 as it passes |
| Bat, pickaxe, bottle | 30 to 80 | fine; the bat's elbow brushes the chest |
| Anything held beside crates, barrels, walls | up to 0.42 tiles inside | turned away from them (`Rig.near`); a boss in a space of one tile still touches |

Left as they are, on purpose: elbows above the shoulder in overhead blows (brute, yeti, Warden's quake); a weapon in the one it hits, at the moment it hits.

Still there: standing still, a long weapon (your sword, a rifle) reaches into an enemy right in front of you, and the Foreman's hammer into a crate behind him. Nothing moves the arms while somebody only stands. Worth doing together with a stance for "enemy right in front".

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

---

# The main menu

The user on 27 December, about the pictures on "Main menu ideas" (artifact `2776b4a5-06ad-4e2b-a195-797b58c8b810`): "i like the movie style menu items of 5 and the in helmet styling of 12, also like the changing style of 13 to match the world and the idea of 11, being in the ship milling around waiting to be told what to do, then if armoury is picked you walk to somewhere that looks like armoury etc".

**One idea:** you are aboard your ship between runs, and the menu is on the inside of a helmet visor. You potter about until something is picked, then you walk there.

- **The ship:** one small set, seen low and close, in the game's own renderer. Places: a middle to wait in, an armoury (weapons on racks and stands), a door out, somewhere to call friends (a radio table; says "soon" until stage 4), somewhere for settings (a control panel). Built so that more places can be added.
- **Waiting:** walks a few steps, looks out of a window, checks the weapon, leans, sits on a crate. Never the same twice running. The camera drifts a little.
- **Picking something:** you walk there and the camera goes along, and that screen opens at the end. A second press, or a key, skips the walk at once: nobody should have to wait. Back walks you back.
  - **Continue / New run:** to the door. It opens, and the room is behind it, with no loading screen if that can be done.
  - **Armoury:** what the shop does now, by the racks: weapons and upgrades, bought and picked. What you hold changes on you.
  - **Friends, Settings:** as above. Settings has what there is now: sound, animations, less motion, the testing switches.
- **The name on it: Faint Pulse** (the user, 27 December: "I quite like faint pulse actually"; `notes/names.md`). A heartbeat line runs through or under the title, as on a monitor, in the visor's own light: calm on the menu, slower and weaker the less health the saved run has. The same beat fits the cracked visor in the fight screen when badly hurt, quietly. Less motion: a still line. Change every place the player reads the old name (title, page title, start screen, description), on the test link only. Leave the names of files, the repository, links and what saves are stored under as they are, or saves would be lost.
- **Lettering as in 5:** a wide film title, and the choices in one row along the bottom with a line under the one that is on. **Look as in 12:** projected on the visor, glowing a little, bent slightly at the sides, the edge of the helmet round the picture, small readouts (health, weapon, XP, best world).
- **Style as in 13, but only the ship:** its light and what is outside the window follow the world your run is in, or the last one reached. All seven. The lettering and colours on the visor stay the same everywhere, since the user later leaned to one look for the whole game (see the fight screen). Always easy to read.
- **Phones:** upright the choices stack, big enough to press. No less than 30 frames a second on the phone settings, or a simpler set. Less motion: no walking about, straight to the place.
- **Also:** keyboard and screen readers work as now. A saved run, the first start with no XP, and testing buttons all still have their place. Only free fonts that may go into a game sold on Steam, packed with the game.
- Goes on the test link only, with the old start screen behind a testing switch until the user has chosen. Check on a computer, phone upright and sideways, in all seven styles.
- **Ready for friends (stage 4).** The user, 27 December: "for the multiplayer have it be when you are in a lobby you are in a slightly bigger ship milling around and when someone joins they do the same with you and move to armoury if they select it and if they leave they go to the airlock and leave". Not tonight, as there is nothing to join yet, but build the ship for it: up to four people walking about at once without going through each other, each driven only by "where they are off to" (waiting, armoury, door, settings, gone), a second spot at every place, room to make the ship bigger, and an airlock apart from the door to the run.
- **Ship layout: number 8, three levels**, chosen on 27 December ("I like 7 and 8, particularly 8"), on "Ship layout ideas", drawn by `three` in `ship-ideas.ts.txt`. Lounge at the tail (airlock, sofa, beds, the robot), a few steps down to the armoury (weapon wall, bench), and stairs along the back wall up to the cockpit (settings, friends). **The door to the run is in plain sight under the cockpit**: the user thought there was none while the stairs hid it, so nothing may stand in front of it from any camera. The cockpit has to be high enough for a person to walk through the door below it. Also liked: 7, an upper deck along the back.
- **With friends** it is number 12: the armoury in the middle is longer. **Never two of the same station**, which the user disliked in 6: everyone shares one long weapon wall, whose one robot arm slides to whoever stands there, and one long bench with several seats.
- **The one-eyed robot runs a bar** in the lounge (the user, 27 December): "maybe make the one eyed robot like a bar and have him be a bit of an older, more weathered robot like he was the one who used to go into these worlds not you". So he is a retired runner. Bar: a worn counter with stools, bottles and glasses on lit shelves, a tap, and him wiping a glass or polishing the counter. Him: older than in the pictures, with faded and scratched paint, dents, a patched plate, one replaced arm that does not match, a slower and slightly stiff walk, and old marks from the worlds (a scorch, a bite, a claw mark). Behind the bar, his own old gear: a battered helmet, a retired weapon on hooks, and a faded photo or trophies from the worlds. He looks up when you come in and nods at the door when you go. Nothing is bought from him yet and he has no lines to pick: ideas to offer the user later are remarks about your last run, tales that hint at the next world without spoiling a boss's second half, and a trophy on his wall for each boss beaten.
- **The ready area is plain to see from its floor** (the user, 27 December): "make the ready area by the door more obvious via different flooring choices". Its own kind of floor in front of the door to the run, clearly unlike the armoury's (a bold small-area floor such as hazard stripes round the edge with a grating or worn painted plates inside, and light strips set into its edge that go bright for each player who stands on it). Big enough for four, with a place marked for each.
- **Puzzled by their own weapons.** The user, 27 December: "I like the goofiness of some games where the players character is confused by new weapons or confused how they got a new weapon". The first time something new is in their hands, they do not know what it is: the axe upside down, the shotgun held away on two flat palms, the grenade in one hand and its pin in the other, scratching the helmet. Then a shrug, and they hold it properly. Now and then a weapon turns up in their hand while they wait, and they look at it, look about, and put it behind their back. Three or four of these, short, seldom, each skipped by any press. Never in a fight, where it would cost the player time.
- **The armoury is 4 and 2 from "Armoury ideas"** (artifact `4ae2cf08-8871-491c-850d-6ae4f5030b21`, drawn by `armoury-ideas.ts.txt`). The user, 27 December: "I like 2 and 4, and the ideas you have for the puzzled animations". One room with two places:
  - **Weapons: the platform with robot arms (4).** You step on, arms out, seen from the front. The arms bring what you own and hold it round you. Pick one, and an arm puts it in your hand and takes the old one away. What is not bought yet is held further back, dark, with its price.
  - **Upgrades: the workbench (2).** You sit down and the camera goes into the helmet: your own hands, the weapon or piece of kit under the lamp. Buying an upgrade shows it being fitted. Those that are not on a weapon (health, armour, moving) need something on the bench too: a plate, a boot, an injector.
  - **Puzzled goes with both.** After an arm hands over something new, you hold it wrong and the arm turns it the right way up. At the bench, your hands turn the thing over and stop, and there may be a part left over.
  - Everything can also be reached with one press, without watching. Prices, what an upgrade does and what is owned are always readable, on a phone too.

---

# The fight screen (HUD)

**Chosen on 27 December: number 1, the curved visor**, on "Fight screen ideas" (artifact `81b2b266-013f-48d2-bf2a-4d932a03e178`, drawn by `hud-ideas.cjs.txt`). The user: "number 1 is great, small change I would make is take the numbers on the enemies and put them in the info box like they are in option 3. I also like the battered visor idea, need to come up with different levels of damage and it needs to make sense when the player upgrades their health too. I do also really like the idea of changing the HUD by the world youre in but I'm leaning more to keeping it uniform across the whole game".

- **Text must never change the size of the game.** Seen by the user on 27 December: pointing at a boss with a long description (the Warden: "Tutan-Gary, Keeper of the Do Not Touch Sign: His shield stops everything...") wraps the hint onto a second line, and the room on screen shrinks to make space. In the new screen the room fills everything and all text lies over it, in a place kept free for the longest description. Test: point at every enemy and boss, on every screen shape, and the size of `#stage` stays the same.
- **Layout:** health bent along the left edge and shots along the right, faces in turn order at the top left with health as a ring round each, actions and buttons in a row at the bottom, kill messages in the corner (not on phones). The bars above and below the room, the old turn order and the bars over heads go.
- **No numbers over heads.** The number stands in the info box, "1. Deirdre the Unforgivable", and on the faces. So that a face can be matched to its body without a number: pointing at a face, or pressing it on a phone, frames that enemy in the room, and pointing at an enemy lights up its face. Whoever is acting is framed as well.
- **One look in every world:** the same teal and lettering all through. The helmet in the main menu too. What changes with the world there is the ship's light and what is outside.
- **Damage to the glass goes by the share of full health, never by points,** so it still fits after "Tougher":
  - more than 75%: clean
  - A, 75% or less: one small crack
  - B, 50% or less: a second, the first grows, health turns yellow
  - C, 33% or less: more, red edges, some steam
  - D, 15% or less: from every side, deep red, steamed up
  - The cracks are always the same ones and only grow, so nothing jumps about. A new level comes with a crack at the moment of the hit. Healing closes them again. They never cover the room, the buttons or the numbers.
  - Not by colour alone. Less motion: no pulsing.
- **Upgrades:** each level of "Tougher" makes the bar longer up the glass, one slot for each point. "Armour" is a thin white bar outside it that goes first, and the glass does not crack while it takes the hits. "Bigger clip" adds slots on the right.
- **Everything there is now must still have its place:** the round, room 4 of 6, lives, goals and bonuses, tips, status marks on units (burning, stunned, defending, aiming, unaware), hints in puzzle rooms, boss health, grenades, the message when it is not your turn. Readable on white floors, the room clear, and buttons big enough for a thumb.
- Test link only, with the old screen behind a testing switch. Check every world, bosses, puzzles, and a phone upright and sideways.

---

# The floors

The user, 27 December: "Id also like the flooring looked at, similar to the walls, they should be mixed, but might need a lot more textures in order to do that, and also make the tileing on them a little less obvious".

- **Mixed like the walls:** a room has one main floor, with one or two others that belong with it in patches that make sense: a grating along a pipe, plates by the door, a worn path, a carpet in the middle, mud where water has come in. Never a chequerboard at random. Edges run into each other or have a trim, as the user dislikes hard joins. One special floor now and then, not in every room.
- **Many more of them:** about twice as many for each of the seven worlds, and versions of each (cleaner, worn, broken, stained) so that the same square does not come back.
- **Less obvious tiles:** the pattern may run on over several squares instead of one picture for each. Softer seams, not round every square. Large stains, wear, cracks and changes in colour that cross the squares. The user wrote "a little less": it must stay easy to count squares when planning a move, so check with the movement outline on, and off.
- **Fighting comes first:** fire, ice, acid, water, scorch marks, the red danger areas, the outlines and enemies must stand out on every floor. Special floors must not look like something that does something.
- **Run well:** as few draw calls and as little memory as now, or close; measured before and after, on the phone settings as well. Drawn in code, or from CC0 pictures with the source written down.
- Same room, same floor, every time (from the room's seed). Into the testing area with the others, and one sheet with every floor of every world to look at.
- **The main reason, in the user's words:** "some flooring, like the one you have put into the HUD screenshots look great in small areas but as a whole floor they look odd". That one is the station's Rusted plates, with a hazard stripe on every square. So sort all floors, old and new, into **main** ones (quiet, may fill a room) and **small** ones (strong patterns, only in patches, strips or round something). Go by a picture of each filling a whole room. Likely small: Rusted plates, Grating, Hatch grating, Mine rails, Crystal veins, Red carpet, Chess marble, Graves, Sun carving, Rope bridge, Glowing glyphs, Fire grate, Laser grid, Club carpet. A hazard stripe belongs along an edge: before a door, round a drop or a machine. Each world needs at least four main ones. Rooms that always have a certain floor (`STATION` in `looks.ts`, the lair and the nest among them) follow the same rule.

---

# Props for the lamp rooms

The user, 27 December: "Also the lamp rooms seem very empty, need to add some props in there".

- **Make sense of the room:** something the lamps belong to. On the station a dead generator with cables to every lamp, consoles, a fuse box, a toolbox and spare parts, crates in the corners. In the castle candle stands and an altar, in the mine a lift and carts, and so on: something of its own for each of the seven worlds.
- **Show the wiring:** cables or pipes on the floor between lamps that switch each other. That fills the floor and helps to see how the puzzle works. It may only show what is already true, and give no answer away.
- **It comes alive:** when the last lamp goes on, the machine starts, lights come up and things begin to turn.
- **Must not change the puzzle:** solid things only at the edges and in corners. Everyone can still reach every lamp, every door and any secret, checked for all lamp layouts in all four mirror images. Nothing that looks like a lamp to press. Everything else is flat on the floor or on the walls and is walked over.
- Look at the other puzzle rooms (circuit, ice, mirrors, plates) next to it, and give those that are just as bare the same care.
- Draw calls as before, or close.

---

# Winning the game, then endless and boss rush

The user, 27 December: "at the end of the 6 worlds, have the endless mode be one door with some sort of symbol like infinity symbol on it same as we have the other symbols, and the other door be a boss rush style where you go against all of the bosses in random orders in random rooms over and over but dont repeat them in the sequence and keep going after they have beaten each one but keep it random order. However make sure there is a screen of some kind to confirm that they have won already by beating the 6 worlds, and these are just extras for fun".

- **The end:** the game has seven worlds (the space station and six more), and at the moment they simply come round again for ever. The run is won when the boss of the last one falls: `WORLD_IDS.length` worlds, never a fixed number, so that a new world counts by itself.
- **The win screen comes first,** and cannot be mistaken for "next world": you have won, you beat every world. Worlds, bosses beaten, lives lost, rooms, XP earned. It says plainly that the game is finished, and that what follows is extra, for fun. The win is saved at that moment, before anything is chosen, and nothing in the extras can take it away. Choices: go on to the extras, or finish the run and go home.
- **Then a room with two doors,** with nobody in it, and signs on them in the same style as the other doors (`SIGNS`):
  - **Infinity sign: endless.** Rooms one after another, each in a random world's look, with enemies drawn from all worlds at random, so that any can meet any. Tougher as it goes on. A boss now and then, as after every six rooms.
  - **A sign of its own for boss rush** (a crowned skull, say, clearly unlike the others when small). One boss after another, each in a random room of a random world. All five in random order, nobody twice until all have been met, then a new random order, for ever, and never the same one twice in a row across the join. The space station's rule about its own two bosses does not count here. Tougher with each round of five.
- **Both go on until you are out of lives.** Decide with the simulated players: how many lives, how much health comes back between bosses, and how fast it gets harder, so that a good run lasts, but not for ever. The shop between rounds, not between fights.
- **Afterwards** a screen with how far you came and your best, for each of the two kept in the profile (old saves and codes must still work). It says how far you got in the extra, not that you lost: the game stays won.
- **XP:** pays, but must not be the best way to earn it. Compare with normal runs.
- Weaknesses, barrels, tips and names have to be right with enemies from different worlds in one room. Look at pairs that are unfair together (ghosts need coffins, fire and the volcano's enemies, and so on).
- A saved run must come back in either of them, also from the room with the two doors.
- **Later on,** once won, both could be started from the ship. Ask the user first.
- **To try it out:** the testing area gets buttons for the win screen, endless and boss rush, as nobody wants to play seven worlds first.
- Tests: the win comes once and at the right moment, the order of bosses over many rounds, random careers through both, and a playthrough of each in the browser.

---

# Stats

The user, 27 December: "Can we also implement a stats page of some form on the menu, keeps track of how many times youve defeated each enemy, how much damage youve taken, how many boxes youve pushed, that sort of thing, and give that info about that run on the winning screen".

- **Counted from the events of each action,** in one pure function next to `trackGoal`, never in the drawing code. Twice: for this run (in `Run`) and for ever (in the profile). An undone move or puzzle step does not count, and neither does anything in practice or the testing area. A restarted room does count, because it was played. In multiplayer each player has their own.
- **Fights:** kills of every kind of enemy and every boss, damage dealt by weapon, damage taken and from whom, most damage in one hit, health healed, times gone down.
- **How:** kills by melee, projectiles, explosions, hazards, shoves into something, aimed shots, unaware enemies, and enemies killed by each other. Shots fired and grenades thrown. Barrels set off, crates broken.
- **Rooms:** cleared, slipped past unseen, puzzles solved, boxes pushed, mirrors turned, lamps pressed, tiles walked and slid, hints used, bonus goals won, med cells picked up.
- **Runs:** started, won, best world, fastest win, XP earned, time played, best in endless and boss rush.
- **The page:** its own place aboard the ship, not a second one of an existing station (the robot behind the bar kept count in his own running days, so a board or a ledger behind him would fit). Enemies by world with their picture or model and the number, and unmet ones as a dark shape without a name, so that nothing is given away. Everything readable on a phone, by keyboard and by screen reader.
- **The win screen** shows this run: the main numbers large, all kills by kind, and two or three funny ones picked from what stood out ("Boxes pushed: 41. None of them thanked you"). The same, shorter, when a run is over, and at the end of endless and boss rush.
- **Saving:** old saves and codes still work and start at nought. Small numbers only, capped, and checked when loaded like the rest of the profile. Too much for the save code: leave the stats out of it, and say so there.
- Wording as in `notes/wording.md`.
- Tests: each number against made-up fights, undo, reload in the middle of a room, random careers in which this run's kills add up to the enemies that are gone.

## Accolades, with multiplayer (stage 4)

The user, 27 December: "And in multiplayer can we give people accolades like "the box pusher" "the killer" "the bait"".

- Not tonight, as there is nobody to compare with yet. But count tonight whatever they need: how often each player was the one an enemy went for, teammates hurt, picked up or saved, turns ended without doing anything, med cells taken while others needed them more.
- Shown on the win screen and when a run is over: every player stands there with their own title and, always right next to it, how many times they did it, in plain words: "The Box Pusher: 41 boxes pushed". The user, 27 December: "Make sure it lists the number for that next to it so they know just how many times they did it". The same on the stats page.
- Everyone gets exactly one, and nobody the same one. Each goes to whoever stands out most from the others, not just to the highest number, so that one good player does not take them all.
- Ideas: The Killer (most kills), The Bait (attacked most), The Box Pusher, The Wall (most damage stopped by defending), The Ghost (most unaware enemies killed), The Bomber (explosions), The Liability (hurt teammates most), The Medic, The Hoarder (med cells), The Sightseer (most tiles walked), The Philosopher (most turns ended with actions left), The Bowler (shoves into things), Floor Inspector (went down most).
- Teasing, never mean. How often you got each one goes on the stats page.

## The night of 28 December

In this order, with helpers wherever a job stands on its own. Test link only.

1. **Menus in the ship.** The user: "work on the actual ingame menus, like the upgrade window, settings, friends, etc, they should all match the overall theme and style".
2. **Upgrades per weapon.** The user: "you select the weapon on the bench, he pulls it out or an arm places it down if its not equipped and then you can see only the upgrades for that item, have an equip or equipped button on there even though they are supposed to equip it at the loadout spot".
3. **Crates for every world.** "Variations to the crates for all worlds, stay the same sizes but different textures."
   Made clearer by the user: "I mean more crate styles to make them different throughout the levels, pay particular attention to the haunted house levels where the ghosts go into coffins, if the crate isnt a coffin they should not go into it".
   - So: several different kinds of cover per world, not one model in other colours, and mixed so that rooms in one level differ. Same footprint and height, and low ones still read as low, tall ones as tall.
   - **Ghosts only ever go into coffins.** Now they hide in any low crate. The engine has to know which crates are coffins (not only the drawing), and it has to be fixed by the room, so that a saved room and its hints stay the same. A ghost does not enter or stop in anything else. Rooms with ghosts always have enough coffins to hide in, and look like coffins at a glance.
   - Go over every text that says so (`src/engine/worlds.ts`, `src/engine/foes.ts`, `notes/`), test it, and simulate the haunted rooms before and after: they should be as hard as they were.
4. **Mock-ups of a 7 for realism.** "we started at a 1 for graphical realism, id say we are now at a 4, would like to see some mock ups for a 7 on the realism scale for everything." A private page of pictures to look at; nothing goes into the game before the user has picked.

5. **Holster and unholster, by a new agent with fresh eyes.** The user, after two rounds of fixes on 28 December: "the holster and unholster is still bad, give it to a new agent tonight and see what they can do to solve it".
   - Covers every weapon, taken out and put away, standing, walking off, sitting down, at the armoury and at the run door: pistol on the thigh, shotgun, sword, axe and dagger on the back, grenades on the belt.
   - The user did not say what exactly looks bad. So the agent first makes close frame-by-frame sheets (every 0.05 s, from the front, the side and behind) and writes down everything a person would not do, before changing anything.
   - **What the user wants to see:** "maybe have the action be pulling over the shoulder and back, also they still dont look quite attached to the back of the model".
     - Long weapons: the hand goes up and over the shoulder, closes round the handle, pulls the weapon up and forward over the shoulder in an arc, and the same way back. The chest and head turn along with it.
     - Attached to the back: right now they hang beside the tanks with a gap, held by nothing. They have to touch the back or the pack and be visibly held: a sheath for the sword and dagger, a clamp or loop on the pack for the axe, a sling or clip for the shotgun. The holder stays on the back while the weapon is out. Lying across the back at an angle, handle behind the shoulder, will probably look better than straight down. Check it from behind and from the side, also while walking, sitting and bending, and for every weapon.
   - Sitting down with long weapons (sofa, crate) looked awkward to the user too: taking them off, leaning them against the seat, sitting, and all the way back. One flowing movement, with nothing done twice.
   - **Bed:** "bed lay down looks good but he doesnt take the weapons off". Keep the lying down and getting up as they are. Before it he takes off everything, the pistol and grenades too, and puts it somewhere sensible that his legs do not sweep through as they come up (they swing to his left; the pillow is on his right), such as a hook or rack at the head of the bed. Afterwards he puts it all back on. Now they only slide up his back a little (`SEATS.bunk` in `src/ship/mate.ts`), which can go.
     The user sent a picture of this again, from the game's own camera, so do it first. Seen from there: the sword lies along his side in the air, a grenade is pressed into the mattress behind him, and the other sticks up from his hip. In bed nothing but the suit may be left on him, no holster or empty holders in the mattress either. A good spot is between the pillow and the lockers (about x -6.75, z 1.9), which he can pass on the way there and back.
   - **The dagger goes on the left thigh**, not on the back (the user: "maybe do the dagger as on the left thigh"). In a sheath of its own, the mirror of the pistol's holster on the right, strapped on, handle up, drawn straight up with the left hand. It must not touch the grenade on the left hip, nor go through the sofa, the stools or the bed when he sits or lies. Sword and axe stay on the back. The balancing trick starts and ends there too.
   - **Start from real people, not from guesses** (the user: "is it possible for you to look things up and mimic them?"). The motion capture recordings of Carnegie Mellon University are free for commercial projects and can be fetched here: https://github.com/sfd158/cmu-mocap (`data/002/02_07.bvh`, list in `cmu-mocap-index-text.txt`, terms in `READMEFIRST.txt`: "This data is free for use in research and commercial projects worldwide"). Fetch only what is needed, into the scratchpad.
     Useful: sword practice 02_07 to 02_09; sitting on a high stool and getting up 13_01 to 13_03, 14_27, 15_10; on a low one 14_31, 14_32; sits of three heights 75_17 to 75_20; drinking 13_07 to 13_09; picking up and putting down 69_68 to 69_75; look in the list for stairs, and for lying down and getting up.
     How: read the angles of the shoulder, elbow, hips and knees, carry them over to our own proportions, keep a key only where the movement needs it, and write them like `swings()` in `src/ship/acts.ts`, which already takes arms by their joints. Hands and feet still go exactly where our stool, handle or step is. There is no recording of drawing from the back, so that one is built from how far a shoulder can really go. The sword practice as it is now (rebuilt this afternoon) is compared with 02_07 to 02_09 too.
     Credit goes in the game's credits: "The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217." Write down in `notes` which recordings were used. The user wants to sell the game on Steam one day: no recordings from anywhere with other terms (one repackaged copy of this same data forbids commercial use; do not use that one).
   - Elbows no longer jump aboard: `Rig.calm` lets them swing round only so fast, and `tests/elbow.test.ts` measures it. What is still quickest is drawing and putting away the sword (12 tiles a second, as the hand passes close to the shoulder): the new way must stay under 7.5, and then the exceptions in that test go.
   - Not bound to how it works now. Free to change where weapons hang, how they are held on, which hand, the timing, or to write a proper reach, grip, draw and settle movement of the whole upper body instead of a few poses. Known weak spots: only the arm moves while the body stays stiff; the hand goes in a straight line between a few poses; the weapon changes from back to hand in one moment; the reach over the shoulder is at the limit of the arm; everything takes the same time whatever it weighs.
   - Code: `src/ship/acts.ts` (`HOLSTER`, `BACK_R`, `BACK_L`, `take`, `stow`, `pull`, `putBack`), `src/ship/mate.ts` (`worn`, `shift`, `show`), `src/render/rig.ts`. Rules: `animations/BRIEF.md`. `tests/arms.test.ts`, `tests/clear.test.ts` and `tests/ship.test.ts` have to pass.
   - Done only when somebody who did not build it has looked at the sheets of every weapon and finds nothing odd.

6. **Legs on the stairs, by the same new agent.** The user: "look at the stairs cuz legs still sometimes buckle weirdly especially the first step going up the bar stairs". Reported three times now, so find out why instead of adjusting numbers.
   - "Sometimes": it depends on which foot arrives first and where in the stride he is. Go up and down both flights from many starting points in the stride (at least 16), at both speeds, from every place that leads there, also setting off or arriving right beside the stairs and turning on to them.
   - Measure it, every frame: how the knee bends (forwards only, no sudden change, never folded right up or locked straight), how far the hip drops, and whether a foot on a step slides or is out of reach. Make that a test that fails on what the user sees now, and then fix it.
   - Look at the worst cases as frame-by-frame sheets from the side, close to the legs, before and after.
   - Code: `gait`, `walk`, `early` and `steep` in `src/ship/mate.ts`, `footing` and `stairsAt` in `src/ship/plan.ts`. A step planned beforehand (last step on the floor, which foot goes first, one foot per tread) may work better than correcting the stride on the way.

7. **Click the ship itself.** The user: "allow clicking on the armoury pad or the workbench to enter them, maybe a very faint highlight like the tiles movement highlight."
   - From the ship's home view, tap or click the pad in the armoury or the upgrade bench and he goes there, just as with the buttons. The same for the bar, the friends' corner and the way out if they have a button already.
   - A very faint outline round each, in the style of the outline round the tiles you can move to in a room, a little stronger while the mouse is on it. It must not flicker, cover him, or show while a menu is open, and must work by touch. Buttons and keys stay as they are.
   - Goes well with job 1. Check that a tap on him, on a robot arm in front of the pad, or on the menu does nothing odd.

8. **Boss name on narrow windows.** At about 900 by 540 a long boss name touches "Round 1, your turn" beside it (seen with "Barrelthrower Bert, Banned from Six Forges"). They must never touch, at any width.

9. **Machine gun and laser rifle.** The user, 28 December: "the machine gun and laser rifle recoil weirdly but shoot straight, shouldnt do that."
   - `burst`, `machinegun` and `laserrifle` in `src/render/moves/player.ts`. The gun kicks one way while the shots leave dead straight, so the two do not belong together.
   - The barrel and the shots must agree: every bullet leaves the muzzle along the barrel as it points on that very frame. Machine gun: a short, quick push straight back into the shoulder, climbing only a little over the burst, with the shots following it. Laser rifle: no kick to speak of, as it fires light; at most the heat vents and he steadies it.
   - Check frame by frame that the angle between barrel and shot stays under 2 degrees, look at it from the side and from the game's camera, then put it on the Animations page. Look at the shotgun and handgun for the same fault while there.

10. **Hits sound like what is hit.** The user, 28 December: "all of the sounds need to depend on what they are hitting too, like a sword hitting a bug should be different to it hitting a trooper", and then "Add to tonight".
   - The plan, with what everybody is made of, is in `sounds/PICKS.md` under "WHAT IS HIT" on the branch `sounds` (worktree `/home/user/dungeon-sounds`). Work there, the way `sounds/real/README.md` says, and only with sources that a game sold on Steam may use: page, author and licence written down.
   - A job for an agent of its own beside the others. The weapon's layer keeps the user's picks. Two to four versions of each material on the Sounds page to choose from, and the first of each in the testing area (`src/ui/cues.ts`, `src/ui/soundlist.ts`), with a test that every kind of enemy has a material.
   - Comes after the animation jobs if credits are short. Nobody here can hear them: measure loudness and length, look at the spectra, and say plainly that they have not been listened to.

11. **The user's sound picks of 28 December.** Word for word in `sounds/PICKS.md` on the branch `sounds`, last section. Same agent as job 10, and before it, because the hits are built on these.
   - **Settle the 65 that were picked as they are:** the picked version becomes the first and `settled` in `src/ui/soundlist.ts`.
   - **Change the fifteen that were nearly right, keeping what was liked:** water barrel; sword swing (beefier; the axe's still the heavier of the two); shove (a few steps in it); shotgun shot (keep the pump, a far bigger and more real shot); shotgun reload (shells that sound like shells, not like bugs); shotgun empty (beefier clicks); Hive Queen spits acid (see below); Commander arrives (several bugles together, not one); Commander's shells (see below); Commander dies (an electric sizzle from his legs added); Warden stamps (more of a thud in it); Warden throws the shield (a sound of its own each time it bounces off a wall, on that very frame: `ricochet` in `src/render/view.ts`); one Twin throws the other (a bigger thud on landing); one Twin is left (no echo); the Foreman's hammer (a bigger thud at the end).
   - **Make the 29 again that were turned down:** (footsteps are done: the user, later that day, "wheres the trooper walking sound, that should be the player walking sound", so `trooper-step` is both, `step` is gone from the list and must stay out of it) sword on armour, handgun and rifle shot (more real), hit blocked (just a grunt, not cartoony), aim, you are hit, catching fire, trooper hurt, trooper dies, brute steps (hefty, you hear the weight), Hive Queen arrives, Commander lunges (very mechanical, his legs moving: servos, pistons, metal feet), Warden thrusts or charges (a solid punch, a thud with a short groan, like the brute's slam), a Twin punches, Twin hurt, Foreman arrives ("none fit my thoughts": very different ones, unless the user has said more), Foreman at half health (steam out of his ears as in a cartoon: a steam train's whistle and chuffing), Foreman dies, Warden at half health, Warden dies (like the brute's; his shield now drops beside him, lands on its edge and then falls flat, so it needs its two clangs on those frames), hitting a barrel, fire goes out (sizzle), door opens, sneaking music, your turn, run starts, life lost, run over, run won, grenade bounces (depends on what it hits). Where there is no new note, the older one further up in `sounds/PICKS.md` still says what they want. Three or four new versions each that differ clearly from one another and from those turned down; the old ones go.
   - **Hive Queen's eggs:** the note on "Great gob" is "neds to be differnt from the spitting one, and one sound per egg". When she lays her eggs (`strike` with the trick `eggs`), `src/ui/cues.ts` has nothing of its own for it, so it falls back to `queen-attack`, her acid spit, and once for all of them. Give each egg a sound of its own (wet and heavy, no hiss, in the line of "Wet clutch"), once per egg, at the moment that egg appears. "Great gob" stays for the acid only.
   - **Commander's shells:** "time it with each cannonball as they land". One whistle and impact for each shell, the impact on the very frame that one lands (`barrage` in `src/render/stunts.ts` and its new version in `src/render/moves/bosses.ts`), not one sound for the whole barrage. Cut the recording into whistle and impact, so that both fit whatever the flight takes; vary the pitch a little from shell to shell.
   - **The Twins as gremlins:** "would like to add some more gremlin sounding versions of ones I've picked, like higher pitched". For every voice of theirs (arrive, throw, one is left, the last one dies, and the new punch and hurt) two or three versions more, higher, scratchy and cackling. Next to the picked ones, which stay as they are and picked. The user again: "the twins sounds should be higher pitched and even ones I've picked I might want to be higher". So whatever is made new for them (punch, hurt) is high from the start, and the ones they picked ("Question and answer", "Cannon throw", "Calls then screams", "Tumbles and lands") each get the very same sound a little higher and a lot higher as well, marked as new and still to be decided. Small throats, not a deep voice simply played faster: keep the thuds of their bodies as deep as they are.
   - Guns come first: real recordings, close and with their full low end, not thin ones made louder.
   - The user's own picks live in their browser by the version's name. Never use the name of a turned-down version again, and "none of these" for a sound that has new versions must not keep it silent or look as if it were done (`saved.mine` in `src/ui/sounds.ts`); their other picks and notes stay.

12. **Better trooper models.** The user, 28 December: "upgrading the troopers models, not to copy the player but they need to be to that level, need to be different but similar as if they are from earth but also been adapted in space."
   - **As good as the player's body:** the same way of building (`src/render/body`: `mesh.ts`, `suit.ts`, `skin.ts`), so real joints, hands with fingers round the rifle, boots with soles, plates with edges, straps, cloth with folds, worn paint. Its own parts and shapes: do not take the player's suit and paint it another colour.
   - **The idea:** soldiers' kit that was made on Earth, and has lived in space for years since. Underneath, what one knows from Earth: a combat uniform, a plate carrier with pouches, knee pads, webbing, a rifle with a sling, faded unit markings (made up, no real army or flag). On top, what space made them add: a sealed collar and a pressure helmet over the old one, a rebreather with hoses, taped and patched seals, mismatched replacement plates, magnetic soles, a small air tank.
   - **Told apart from the player at a glance,** from the game's camera and on a phone: another outline (lower, broader helmet, no large round visor, no big pack) and their own colours, never the player's rust orange. Two or three of them that differ a little (helmet, pouches, patches), so that a group does not look like copies. The Commander still has to look like their leader: check them side by side.
   - **It must keep working with everything they do:** all their moves and natures, aiming, unaware, stunned, burning, dying and lying there, see-through, with "New animations" on and off, elbows and wrists as checked for the player, nothing through anything.
   - **And run well:** up to five in a room, on phones too. Measure triangles, building time and frame time before and after, built ahead like the rest, a lighter version for phones if it needs one.
   - A job for an agent of its own, after job 5 is under way so that the two do not change the rig at the same time. The old one stays in the testing area as a switch until the user has chosen. Pictures from the front, side, back and in the game, next to the player.

13. **Choosing sounds and animations in the testing area, made again.** The user, 28 December: "I'm not sure I like the way the testing area does the sounds, its hard to tell what I'm doing, and sounds keep playing when I'm trying to hear other ones and its annoying, can it be remade tonight to be better, I liked the old sounds and animations pages". Before job 11 is handed over, as that is where the new versions are chosen.
   - **What is wrong now** (`src/ui/theatre.ts`, `src/ui/sounds.ts`): an animation plays over and over with all its sounds, also while a version is tried; pressing a name both plays and picks it; the sounds only turn up under an animation once that one is pressed, mixed in with the animations.
   - **Like the two old pages:** Sounds page (`sounds/real/page.html` and `page.js` on `sounds`) and Animations page (`animations/page.ts`). Two tabs that do one thing each.
   - **Sounds tab:** every sound in one list under headings (You, Weapons, each world, Bosses, Rooms, Music), a row each: press a name to hear it, a separate **Pick** beside it, "None of these", the note. "Picked" and a tick on what is done, how many are left, "Next to pick", a filter for what is still to pick or new. Volume, Stop and Copy always in reach at the bottom.
   - **Everything is listed, also what is picked already** (the user: "And make it list everything, including ones I have already picked"): every sound and every animation, the settled ones from the older rounds too, with the pick shown, to be heard again and changed at any time. All the versions stay, not only the picked one. The list opens on "All"; the filters only narrow it down. This goes before "the old ones go" in job 11: turned-down versions may go, but a sound itself never leaves the list. "Copy my picks" has the settled ones in it as well.
   - **One sound at a time, always:** a new one stops the last one at once. Nothing else makes a noise in this tab, no animation runs behind it with its own sounds.
   - **Animations tab:** the animation big enough to see, Old and New, play once or repeat, and its sounds off unless switched on. "Hear it in the game" on a sound row plays its animation once with the picked sound, and then is silent.
   - Laid out for a phone upright and sideways first, and with a keyboard. In the style of the new in-game menus (job 1).
   - **All picks and notes so far must still be there** (the same `dungeon-crawler-sounds` in the browser, the same text when copied). Check with their real list of 28 December put in, before and after.
   - A check in the browser that no two sounds ever overlap: press ten in quick succession, leave the tab, close the panel, start an animation.

14. **Three more bosses.** The user, 28 December: "Do we need 3 more bosses now too so we avoid repeats", and to the ideas: "Show me pictures first". The pictures are being made in `/home/user/dungeon-bosses` (branch `bosses`). Do not build any rules until they have chosen.
   - The Captain (pirate ship): an anchor on a chain that hooks you and drags you in; the ship outside fires along whole rows, in red first; the chain round a crate holds him for a turn.
   - The Headliner (neon rooftops): a robot DJ whose dance floor lights up in patterns on the beat; smash the speakers to weaken it.
   - Old Mother Root (jungle temple): a huge plant that never moves; vines come out of the floor; cut them to open its heart. Weak to fire.
   - **Every boss belongs to a world,** not picked at random. The user: "if we base the bosses on worlds it would make sense to make them appear in those worlds rather than random". Agreed ("sure go for it"), and built for the five there are: station Hive Queen, pirate ship the Captain, frozen mine the Commander (Napoleon in the snow), haunted castle the Twins (eggs and all the king's men), jungle Old Mother Root, volcano the Foreman, neon the Headliner, tomb the Warden. The pirate ship, jungle and neon borrow one until theirs is built. `bossOf` in `src/engine/run.ts`; endless and boss rush keep all of them.
   - **Chosen, 28 December: "All B".** The Captain: the drowned one wearing the front of a ship, with a winch for an arm. The Headliner: the walking boombox with four arms. Old Mother Root: the giant flower. Drawn in `lab/boss-ideas.ts` on branch `bosses`. A helper is building all three there since 20:43 UTC, one after the other; look through each and merge it into `next`. Test link only.

15. **The menus in another style, last of all.** The user, 28 December, after seeing job 1: "I dont like the style of the menus, redo them at the end of everything else in the list". So once the fourteen above are done: shop, bench, stats, friends, settings, run start and end, and the testing area. Not the glass with bright corners and thin lines again. What they do stays, also the weapon by weapon bench; phones in both directions have to show as much as now.

**How far this night is (28 December).** Done and on the test link: Old Mother Root (all eight worlds have a boss of their own), weapons over the shoulder (5 and 6), the menus as painted plates (15, `src/ui/menus.css`), the new troopers (12), every gun's aim and kick, wrists, stunned and dying, the stairs, the rack by the bed, the Headliner. The pictures for job 4 are drawn with Blender from the game's own rooms and models: a private page with a slider, "Realism from 4 to 7". Nothing of it goes into the game before the user has picked.

**Left over from this night.** Nobody has heard new sounds for the Captain, the Headliner and Old Mother Root: they borrow. She may be a little easy in worlds 3 and 4 (`BOSS.root` in `src/engine/balance.ts`). CMU's credit line (`notes/motion.md`) still needs a place in the game. An empty hand going up looks like a fist, as the fingers do not open.

**Realism.** The user, after the pictures of a 7: "I like 7, other than the brute and crawler, they look odd, would love to see what you can do for a 10 before I make a decision though". So the brute and the crawler get new models whatever is picked: `lab/real10/beasts.py` has them as sculpts. Pictures of a 10 are on the same private page. After those: "Not a fan of the haunted castle 10, feels like the ghosts and knight have lost a little bit of somethign but not sure. Do think I am leaning towards a 10 though, do not put it in the game yet though". So leaning towards a 10, and **nothing of it goes into the game until the user says so**. Then: "scult them again, let me see, and park the graphical 10 overhaul of the game for now, we will upgrade but will hold off on it for a bit". So the whole overhaul is **parked**. When it comes back: the sculpts of the brute, the crawler, both ghosts and the knight are in `lab/real10`; still the old models are the player, the troopers and every other enemy.

**For 29 December: mock-ups for the menus.** The user, after seeing the painted plates: "note for tomorrow, creat some mock ups for menus cuz that one in now is bad too". So two styles are out: the glass with bright corners and thin lines, and the painted plates in rust and dark steel. Pictures first, on a private page, of several styles that really differ from each other and from those two, each with the shop, the bench and the start of a run, on a computer and on a phone. Nothing goes into the game before the user has picked.

**Not tonight: once the user is happy with drawing and putting away (job 5), the same in battles.** The user: "if this is the new model with the weapons on the sides and pulled out whenever we choose, this should be whats done in the battles, weapons on the back or hip or thigh and pulled out when chosen as an attack. put that as a job for once we are happy with the animations for it all".
   - In a fight every weapon hangs in its holder (back, thigh, belt) and comes out when that attack is chosen. Choosing another one puts the first away. So job 5 has to build it so that the fight can use it: in `src/render`, not only aboard the ship.
   - It must never hold up the game: choosing stays instant, and drawing runs alongside it, quicker than aboard. Fire straight after choosing has to work too.
   - To settle with the user then: whether the weapon stays out after the attack or goes back, what is in the hands while walking and on the enemies' turn (Ready shot and Parry need a weapon out), and whether it goes together with "New animations".
   - Every attack animation starts from the weapon in the hand; check all of them again (`animations/probe.mjs`).

**For stage 4:** every player gets a suit of a different colour ("note different colours of suit for the multiplayer mode").
