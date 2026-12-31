# Faint Pulse

Working title. The repository, the save key and the folder names still say dungeon crawler.

A turn-based co-op dungeon crawler for the browser. Clear six rooms and a boss, then move on to a harder level with a new theme.

**Current stage: 3 of 6, done.** Solo runs through eight worlds, each with six random rooms and a boss, with three lives a world. XP, a shop with upgrades, saving in the browser and recovery codes. Enemies grow with the worlds and with your upgrades. There is also a practice fight, and a testing area on the start screen with every world, enemy, boss, weapon, animation and sound.

## Run it

```bash
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the game locally |
| `npm test` | Tests the combat rules, including teams of 4 |
| `npm run build` | Type-checks and builds into `dist/` |
| `npm run playtest` | Plays the built game in Chromium on four screen shapes (needs Playwright) |
| `npm run playtest:puzzles` | Solves a puzzle room of every kind on the same screens |
| `npm run playtest:testing` | The same for the testing area, with the new weapons and look |
| `npm run playtest:screen` | Points at every enemy and boss on eight screen shapes: nothing may move, be cut off or hide a tile |

## How it fits together

| Folder | Role |
|---|---|
| `src/engine` | All the rules. No graphics or browser code, so a server can run it unchanged |
| `src/render` | Three.js view. Plays back the events the engine returns and never decides rules |
| `src/main.ts` | Controls and on-screen text |

- The look is in `src/render/real.ts` (materials, the old player and the first enemies), `src/render/body/` (the player and their weapons; `chosen.ts` says which of the two players is used), `src/render/foes*.ts` and `bosses.ts` (everyone else), `src/render/worlds/` (walls, lights and props of each world), `src/render/stunts.ts` (attack animations) and `src/render/set.ts` (the stage). Fire, smoke, water and ice are in `src/render/effects.ts`, and move with the air in `src/render/air.ts`, a grid of small cubes of smoke and warmth. They are only for show, and are off for people who ask their device for less motion. New enemies are in `src/engine/foes.ts`, bosses in `src/engine/bosses.ts`, upgrades in `src/engine/upgrades.ts` and tougher worlds in `src/engine/scaling.ts`. How they are meant to play, and what was measured, is in `notes/`. The testing area is `src/ui/testing.ts`, and is to be removed before release. Pressing anything in it lists its animations and sounds (`src/ui/theatre.ts`, `src/ui/sounds.ts`). The sound files go in `public/sounds`, which is not in the repository: they are on the test page, and `sounds/real/README.md` on the `sounds` branch says how to make them again.
- Floors are drawn in `src/render/floors/`, one file for each world, and put together in `src/render/ground.ts`: a quiet main floor for each room, with others laid into it from the room's seed. A floor with `small` is too bold to fill a room. What fills the puzzle rooms (the machine, the lines between lamps, the things lying about) is in `src/render/works.ts`; it is only for show and may never stand where somebody can walk.
- Tuning numbers are in `src/engine/balance.ts`. Rooms are laid out in `src/engine/rooms.ts`, and the practice fights in `src/engine/scenarios.ts`.
- `applyAction` is the only way to change a fight. It treats every action as untrusted.
- Attacks never miss. The only chance is the seed passed to `createFight`, which decides how each enemy thinks.

## Decisions

- **Weapon range belongs to the weapon.** Players and enemies holding the same weapon reach equally far. Only a future upgrade may change that.
- **Tapping a tile while an enemy is chosen** only closes the attack box, to prevent accidental moves.
- **Undo in co-op:** any teammate's action other than a move clears everyone's undo.
- **Melee reaches the 8 squares around you**, diagonals included, for players and enemies alike. Not through the gap between two crates (or barrels) that touch at a corner, because nobody can walk through it. Two tall ones stop shots there as well.
- **Nobody stays stuck.** Enemies go round fire if there is a way. If not, they wait one turn at most and then walk through it. After a turn of getting nowhere they also look for a way round their own side.
- **Many ways to win.** No fight may depend on one set of tactics. `tests/variety-*.test.ts` plays every fight in eight styles, with mistakes, and fails if one stops being viable.
- **No predictions.** The game does not say what enemies will do or how much damage is coming. The one exception is the brute's red tiles, because its smash is meant to be dodged.
- **Enemies are individuals.** Two of the same kind can think differently: see `Nature` in `src/engine/types.ts`.
- **Rewards for bold play.** Finishing an enemy gives the action back. Aliens drop med cells (3 health); troopers do not.
- **The brute keeps up the pressure.** It charges down straight lines, readies a new attack in the same turn it lands one, and hits its own side too.
- **Easy must not mean dull.** Early rooms stay simple but should still ask for choices, including for upgraded characters. Stage 2 should add optional goals or twists to early rooms, and stage 3 should scale enemies with upgrades.
- **Players leave when they choose.** Once a room is clear there are no turns: walk 4 tiles at a time, pick things up, then click any tile of the passage behind a door. The passage counts as 4 more tiles of floor, so the outline of where you can walk runs on into it, but its tiles do not show. `exits` is a list so secret doors can be added.
- **Teams leave together.** Everyone standing must click the same exit. Walking off or cancelling takes you back out, so a teammate can go after a secret. Stage 4 adds the buttons, shows who is waiting, and gives a 3-second countdown anyone can cancel.
- **Healing.** Leaving a room heals a third of missing health, on top of any med cells picked up.
- **Special doors.** There is always an ordinary door. Two or three times a run a special one stands beside it, with a sign. It leads to a safer room (unaware enemies, a med bay with 2 med cells, or a barrel store with 3 barrels) or a harder one (crawler nest, guard post, or brute's lair) with a bonus goal. What signs mean is dealt out anew every run and never shown, not even after going in: remembering is the player's job. The room's name shows for a moment on entering. The last special door always repeats the first one's sign, so remembering pays off. Once a run an ordinary door leads to unaware enemies. In stage 4 the server must keep `meanings`, `offer` and the run's seed to itself, and use a separate secret for them, because a seed could be worked out from a room's layout.
- **Puzzle rooms.** Every run has two different ones of five kinds, one early and one late: pushing three crates onto plates, turning mirrors until one or two beams reach their lamps, sliding over ice and stopping on every plate, walking a circuit in one unbroken line round one gap in the plates (two in late rooms), and lamps that also switch the ones beside them. They are behind ordinary doors with no special door beside them, so they cannot be dodged. There are no enemies and no turns, and the door stays locked until the puzzle is solved. Ice stays slippery after the door has opened; sliding then counts for nothing, and a test checks that there is always a way back off. The last step can be undone, once, for the sake of slips; it still counts towards the bonus goal. Hints can be bought, and are free and unlimited after 12 steps in a room (40 on a circuit), so that nobody stays stuck behind a locked door. Lamp rooms were far too hard at first: someone who just tried things needed 88 presses in the late ones, and one in ten never got there. Now it is 22, and the answer never needs a lamp that is already on. Resetting the room is always possible, but costs whoever does it 2 health, never the last one, which is why the free Restart button is hidden there. Solving it in few steps is the bonus goal, in runs that have it there. The layouts were searched for beforehand: `lab/boards.ts` looks for ones that take the most working out, `lab/pick.py` writes the best to `src/engine/layouts.ts`, and `src/engine/boards.ts` shows each in one of four mirror images. `src/engine/hint.ts` solves them, for hints and tests. Puzzles that need two or more players come with stage 4.
- **Bonus goals** are rare: the harder rooms have one, and one other room at most in a run (`goalRoom`). They are never needed to get out. They give XP, and 4 extra health, which can go above full, for the next room only. There is no "win within so many rounds", because the game should not rush anyone.
- **Rooms are random,** laid out from a seed in `src/engine/rooms.ts` and thrown away until they are fair. Rooms get harder in order.
- **Shove.** One action pushes an enemy beside you one tile straight back. Into a crate, a wall or someone else it does 4 damage and costs them their next turn, and whoever they were pushed into gets the same. Brutes are too heavy to push or to stun that way.
- **Weaknesses.** Everything in the jungle is weak to fire: a fuel barrel does 9 to it instead of 6, and burning 4 a turn instead of 2. Everything in the volcano is weak to water: a water barrel does 8 instead of 2, and puddles do 2 to whoever steps or stands in one, so they walk round them. "Weak!" shows over them. Numbers are in `WEAK` in `balance.ts`.
- **Defend** halves damage until your next turn. Whoever hits you up close is struck for 3 and loses their next turn, except bosses, or standing still and defending would beat them. The Parry upgrade makes the first such hit do nothing, and strikes back with full force. Aim was left alone on purpose: the user likes it as it is.
- **Unaware enemies.** Some rooms, found behind doors, are bigger, and nobody has noticed the players. Each enemy notices for itself: someone within 4 tiles in plain sight (not behind a crate), a shot or an explosion within 5 tiles, or being hit. Whoever notices warns those within 3 tiles, who do not pass it on. Until then an enemy takes half as much damage again. They wander one tile a turn, within 2 tiles of their post, and stand in two groups. In about one room in four there is a hidden way past them from the start; in the others it only opens once one of them is dead, along with whoever they would warn (the user: "occasionally", not always). While nobody has noticed, a player on their own can leave: the doors stand open, and slam shut on the first alarm. XP is the room's share for those killed. Not in boss rooms. Tried in `lab/stealth.ts`: with one enemy more than usual these rooms cost an average player as much health as a plain one (31% and 30%). With 4 players there is often no hidden way, so look at this again in stage 4. Bright eyes on the floor mark where a player is noticed now, dim ones where the next step of an enemy could notice them.
- **No boss can be led round in circles.** `lab/loops.ts` hunts for ways to keep hitting a boss that never gets to attack. The Warden lost his turn every time he had to turn, so going to and fro beat him in every fight: now that works once, and the turn after he turns and attacks. The Foreman only threw barrels on every other turn, so staying out of range on those was enough: now he throws as soon as he can. The Twins can still be kept running in some fights, which they make up for in every other way.
- **Explosions break crates.** Fuel barrels, grenades, cannonballs, dynamite and exploding cinders: tall ones become low, low ones are gone. Of the Commander's guns only the shells that come down on one, or he would leave no cover at all.
- **Clever crawlers respect an aiming player, but not always.** They go round if they can, sometimes hang back for a turn, never two turns running, and otherwise risk it.
- **Barrels work after the fight too.** In a cleared room they cost nothing to set off, leave no fire and cannot put anyone down. Secrets may use this later.
- **One colour, one meaning.** Purple is only what an enemy can hit: bright on its very next turn, faint where it first has to get ready (`strikesNow`). Being noticed is shown with eyes.
- **Tall crates** stop every shot both ways, aimed shots included. They turn up from room 3, and are drawn slightly see-through so nobody is hidden behind them.
- **Fuel barrels break crates.** Fire and scorch marks cover all 8 tiles round the blast. A tall crate beside it is knocked down to a low one, and a low one to wreckage that anyone can stand on. Barrels of ice and water spill just as far, but break nothing.
- **Rooms are joined up.** A tunnel leads out of every exit, and the door you came in by shuts behind you. Leaving slides the camera along the tunnel into the next room, which already stands at its far end (`travel` in `src/render/view.ts`). The way in and the way out are somewhere at random along their walls (`placeDoors` in `src/engine/rooms.ts`). Where there are two doors the ways part: behind the lower one the next room is entered near its top, and behind the upper one near its bottom, so that the room never lies across the other tunnel (`side` in a run, `entry` in a fight). `lab/sides.ts` checks that it is as hard either way. Skipped for anyone who has asked their device for less motion.
- **Enemies have names.** Ordinary ones get everyday names (Space trooper Steven, Crawler Joe). Bosses and specialised enemies get over the top ones (Jason the Bloodthirsty).
- **Enemies are numbered in turn order.** The number is fixed for the fight and shown on the board and in the turn order. Pointing at an enemy shows everywhere it could reach, never what it plans to do.
- **Three lives per world.** A world is six rooms and a boss. Going down costs a life and restarts that room with the health you came in with, but never less than half, so losing is never a way to heal. If the last enemy goes down too (the Foreman's burning barrels all go off when he falls), the room stays won: it costs the life (but never the last one) and whatever was dropped, and only the walk to the exit is left. Losing the third ends the run; XP is kept either way. Later, extra lives can be found in rooms, above all in secret ones. See `notes/secrets.md`. A team shares its lives (`notes/multiplayer.md`).
- **XP and the shop.** Every room left earns 10 XP, a bonus goal 5, a boss 30, and a fifth more in each later world (`XP` in `src/engine/balance.ts`). It counts the moment a room is left, whatever becomes of the run. Weapons cost 40 to 60 XP once. Every upgrade costs 5 XP more than the one before, starting at 25. The shop is open between worlds and between runs, never during one, and takes purchases back until it is left.
- **Saving.** Progress, the run and the room are kept in the browser after every action, before its animation, so that closing the page takes nothing back (`src/ui/save.ts`). A room half way through is only taken up again by the build that saved it; otherwise the room begins afresh. The recovery code holds XP and purchases, not the run. Until there is a server it can be made up by anyone who tries, so stage 4 must not trust codes or saves from a browser.
- **Later worlds.** After a boss comes another world, one not seen yet in this run, with full health and three new lives. Losing all three ends the run and the next starts on the space station again.
- **Aim and aimed shot.** Aim is what you do, Aiming is what you are until then, and an aimed shot is what comes of it. Use no other words for it. Aim at any tile for one action, at any angle. It covers what is within 45 degrees of that line and in handgun range. The first enemy to move inside the gold tiles is shot for 8 (a healthy crawler dies) and its turn ends, though a brute keeps coming. It uses a bullet, follows you if you walk, and lasts until your next turn. Flankers and hunters go round the gold tiles when they can.
- **Every enemy is slower than the player,** so keeping your distance and picking your ground pays off.
- **Looks tell enemies apart.** Each `Nature` has its own model, so players can learn who does what. The game never explains it or says what comes next.
- **Actions must be impossible to miss.** The count is in words beside the buttons, a kill announces its bonus action, End turn only lights up when no actions are left, and asks once more if some are.
- **You live aboard a small ship between runs.** The menu is laid over it: whatever you pick, you walk there. The world your run is in hangs below. Code in `src/ship/`.
- **Rules are learned on the way.** The start screen has one paragraph. Rooms give one tip each, and the full list is folded away.
- **Restart button (T)** is for testing only. Remove it before release.
- **Troopers either move or shoot each turn.** Doing both made killing them first the only good plan. The exception: a marksman who is hit in the open by someone behind cover goes round that cover for up to three turns, firing from the hip at half damage. Before, both stood still and traded shots. Sending him to cover instead made that worse, and making him move without firing gave him away for free. Hunters go round cover anyway.
- **Art direction, for stage 5:** less like a children's drawing and more realistic. Keep the alien crawler's shape, which works well, but raise the quality of its style. Rework everything else to match.
- **The players' ship, still to build:** the passage they come out of at the start of each world becomes a ship or some other vessel, the one they travel from world to world in. The way out of the boss room leads back into it. Until then both are an ordinary passage.
- **Eyes and attack range, for stage 5:** the user wants a new look for the eyes that show where you would be noticed, and for the attack range of players and enemies, in the way the movement range became an outline. The "Unaware" tag over enemies might become a closed eye, to say that they have not seen the player yet.
- **Enemies notice when the blow lands.** They stay unaware, on screen too, until the first hit reaches them. Eyes behind a crate show through it faintly.
- **Fight screen.** The inside of a helmet (`src/ui/visor.ts`, with the glass and its cracks by themselves in `src/ui/glass.ts`). The room fills the window, and the camera keeps clear of what lies over it by `--top`, `--right`, `--bottom` and `--left` in `visor.css`, which go by the shape of the window and never by any text. The old screen is behind "Fight screen" under "For testing". Once the user agrees, take out the switch, `#order`'s old chips in `main.ts`, and what only the old screen uses in `style.css`.
- **Attack animations, for stage 5:** the user's picks (`animations/PICKS.md`) are made and in this branch, and played in the game since 31 December. "New animations" under "For testing" (`src/render/moves/chosen.ts`) switches them off. Enemy turns took about a third longer with them on when they were added. Take the switch out before release. See `animations/STATUS.md`.
- **How fast upgrades come** (the user, 27 December): a long run felt a little light on XP, but as upgrades are kept it makes sense, and nobody should finish the game on their first run. Left as it is.
- **Endless mode, for later:** once you have beaten every world you can choose endless. Enemies are then drawn at random from all of them, so any enemy can turn up in any world. With boss rush beside it, behind a second door, after a screen that says the game is won. Planned in `animations/NIGHT.md`.
- **An eighth world, right after the overnight list:** the Desert tomb, home of the Warden. Planned in `notes/desert-tomb.md`.
- **Accolades, for stage 4:** at the end of a run with friends everyone gets a title from what they did, like The Killer, The Bait or The Box Pusher. Planned under Stats in `animations/NIGHT.md`.
- **Med cells, for later:** the user wants a new model, another drop rate, and to change which enemies drop them. They must be easy to see among the bodies.
- **Helmet HUD, for stage 5:** the blue-green bars above and below the room (health, ammo, lives, turn order, goal, hints, actions and buttons) go. All of it moves inside the game window, maybe in the style of a digital display, as if looking out through the player's helmet. Goes together with the turn order and overhead bars below. It must stay readable on white floors, leave the room itself clear, and keep the buttons big enough for a thumb on a phone.
- **Turn order and overhead bars, for stage 5:** the user does not like how the turn order strip or the health bars above players and enemies look. Redesign both, not just recolour them.
- **Spitter, planned enemy:** fires acid that stays on a tile for a couple of turns. Floor tiles that fade, as fire does, already exist to build it on.
- **Kill feed, planned:** short, entertaining lines when something dies, using the names, such as "Sean sliced Crawler Joe down the middle", with some goofy ones mixed in. Vary by weapon and enemy. Computer screens only: phones are cluttered enough, and it adds no information a player needs.
- **Realistic, not cartoon.** The finished game should look and sound realistic. The cartoon art and the sounds made in code are placeholders. Bosses and worlds are described in `drafts/ideas.md` on the `draft` branch.
- **Movement and range tiles, for stage 5:** the current solid colours are too in your face. Make the move, sword and handgun markings subtle, and restyle the floor tiles so they match. They must still be easy to tell apart, including on a phone and for colour-blind players.

## Targets

60 frames a second on an ordinary laptop, a first download under 3 MB, and fewer than 100 draw calls. `npm run playtest` fails if the download or draw calls go over, and reports frame times.

## Build order

1. One solo fight
2. A full level: six rooms, puzzles and a boss
3. XP, shop and saving
4. Multiplayer with room codes and scaling
5. Space theme art, sound and polish
6. The four bigger weapons (`notes/weapons.md`). Classes are dropped: weapons make players different enough. The second theme became eight worlds

## Notes for stage 4 (server)

- **Downed players can crawl 1 tile a turn** while they wait to be revived, so they still have something tactical to do. They cannot attack or pick things up. Still to agree: whether enemies go for them. Today enemies ignore anyone who is down, so check that a crawling player cannot be used to block doorways for free.
- The server picks player ids and the fight's seed.
- An enemy's `nature` can be sent to browsers, because its looks already show it.
- Send `frame-ancestors` as a real header, and add the multiplayer host to `connect-src`.

## Stage 2, part by part

1. Done: runs of random rooms, lives, healing, bigger rooms, tall crates, shove, unaware enemies.
2. Done: explosive barrels, and burning, icy and wet floors. Barrels go off when hit, and enemies can set them off too. Fuel explodes: it hurts everything around and breaks crates. Ice and water only burst, which stings. Fire burns whoever stands in it, ice slows movement, water puts fire out. Few and far between.
3. Done: special doors with signs that change meaning every run, and bonus goals.
4. Done: two puzzle rooms, crates and mirrors.
5. Done: a boss after room 6. Each world has its own (`home` in `src/engine/worlds.ts`).

The user turned down a steady shot bonus, enemies climbing out of vents, and saving actions. Gadgets may come later, as upgrades (stage 3).

## Stage 2 check

All five parts work, and a run plays from room 1 through to the boss on a computer and a phone screen. Simulated whole runs (`lab/stages.ts`), without upgrades: a careful player clears the world 100% of the time, an average one 88% (half of those without losing a life), a clumsy one 46%. Rooms get steadily harder: an average player loses a try at room 1 almost never, at room 6 30%, at the boss 34%. The harder special rooms really are harder, the safer ones safer.

Still open:

- **Pace.** The user felt rushed instead of thinking several moves ahead, and said later changes helped a little. A full run is playable now, so ask again.
- **One bonus goal almost never comes off** (`lab/goals.ts`): getting a brute to hit an alien (4 to 6%). Shoving into something solid now needs one shove instead of two, which works half the time.
- Hiding behind cover every turn stops a hunter trooper from ever firing. Making it fire now and then fixes that but makes the harder fight harder.
- Using only the handgun wins about 15% of harder fights for players who make a lot of mistakes. The other mixed styles win 65% to 78%.

## Balance

Whole careers were simulated with `lab/career.ts`: run after run by one player who spends all they earn.

| Run | 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Worlds cleared by an average player | 1.7 | 2.7 | 2.9 | 3.4 |
| By a careful one | 3.8 | 5.0 | 5.4 | 6.6 |

Enemies grow with every world (`LEVELS` in `src/engine/scaling.ts`), and make up for 40% of any upgrades beyond three for each world (`CATCH_UP`). At 65%, players did worse the more they owned. Shove went from 0.4% to 2.4% of a simulated player's actions and Defend from 4.5% to 7%, with Aim still at 9% (`lab/moves.ts`).

## Notes for later stages

The rules for playing together are in `notes/multiplayer.md`.

**Stage 4 (multiplayer)**
- **The lobby is your ship, a slightly bigger one** (the user's idea). Whoever joins comes in through the airlock and potters about with you. Everyone is seen going where they went: to the racks for the armoury, to the door when they are ready. Whoever leaves walks to the airlock and out. Only "where they are off to" and their kit need sending, not every step. Somebody whose connection drops waits a while before they walk off, so that they can come back.
- Recovery codes and saves come from the browser, so the server needs its own record of XP and purchases.
- The circuit can only be carried on by whoever began it. The other kinds can be shared.
- In a four-player fight, some enemies at the back never reach a player who stands still.
- A player can stand on a downed teammate after a fight, so revive must handle two players on one tile.
- Leaving always walks to the right. A secret door on another wall needs its own direction.
- Boss fights are easier with a team than alone, so their scaling needs work.

**Before release**
- Remove Restart, the practice fight and the testing area.
- Try it on real phones and a real graphics card. So far it has only run in a browser without one.
