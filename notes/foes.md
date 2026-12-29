# Enemies and bosses

What each one is, what it does to you, and what you can do about it. The numbers come from simulated players, not people, so take them as a rough guide. For now all of it except the crawler, trooper and brute is only in the testing area.

"Red tiles" means the hit is shown one turn ahead. Everything else comes without warning, but always within the reach you see when you point at the enemy.

## Enemies

| Enemy | Health | Who it is | What it does | What to do |
|---|---|---|---|---|
| **Space station** | | | | |
| Crawler, trooper, brute | 8, 12, 24 | As before | As before | As before |
| Spitter | 9 | Messy coward | Spits over cover for 3 and leaves acid (2 more if you stay in it or cross it). One kind aims at you, the other spits where it wants you not to go | Keep moving. Walk up to it: it backs off instead of spitting |
| **Pirate ship** | | | | |
| Crab | 6 | Stubborn, sideways | Runs in straight lines only and pinches for 4. Needs a turn to turn round. Its shell lets a third of a hit through | Stay off its line. Shove it onto its back |
| Pirate | 11 | Show-off | One pistol shot for 6, then a cutlass for 4. The duellist waits for a clean shot | Take the shot in cover. Defend against the blade and he loses his balance |
| Cannoneer (heavy) | 20 | Cheerfully careless | Red tiles: 9 tiles, 7 damage, over everything, his own friends too | Step out, or stand near his friends. Get close: there he only pushes |
| **Frozen mine** | | | | |
| Burrower | 9 | Sneaky | Digs in, then bursts out of the cracks (red tiles) for 6 | Step off the cracks, then hit it before it digs in again. Explosions reach it below |
| Miner | 10 | One is thrifty, one is reckless | One throws his only pickaxe for 6 and has to fetch it. The other throws dynamite (red tiles, 6) | Stand on the pickaxe. Shove or fell the other while the fuse burns: he drops it at his own feet |
| Yeti (heavy) | 22 | Playful and far too strong | Leaps (red tiles, 7) and leaves ice. Up close it swats you across the ice for 5 | Be gone when it lands, and get off the ice |
| **Haunted castle** | | | | |
| Ghost | 8 | Shy | Drifts in and out of coffins, and is safe while it hides in one. It goes round all other cover. Seen from its first step out. Touches for 4. One kind hides after every touch, the other only when hurt | Hit it the turn after it touches you |
| Knight | 9 | Proud, narrow-minded | Nothing hurts him from the front. Sword for 6. The lancer reaches two tiles | He faces the way he last walked, also while he strikes. Get behind him, where he cannot strike, or shove the shield aside. Led about for three turns, he runs at you with it down |
| Suit of armour (heavy) | 20 | Fast asleep | Wakes if you come near or hurt it, then swings an axe over 6 red tiles for 7 | Leave it for last. It dozes off again if you stay away. A dagger does double damage to it asleep |
| **Jungle temple** | | | | |
| Beetle | 9 | Overexcited | Rolls along a red diagonal for 7, bouncing off things | Step off the line. If it bounced and missed, it is dizzy |
| Wasp | 8 | Hit and run | Darts in, stings for 5, is gone again. The pest waits until you are busy | Be ready to fire as it comes in: one shot fells it |
| Snapper (heavy) | 12 | Patient, hungry | Reels you in from up to 6 tiles, bites for 7 a turn later | Any hit makes it let go. Stay out of its sight. Left alone for long, it shuffles closer |
| **Volcano forge** | | | | |
| Cinder | 7 | Hot-headed | One kind blows itself up a turn after reaching you (7), the other leaves a trail of fire. Both burst into flames when they fall | Shove it back to its friends. Do not fell it beside you |
| Stoker | 14 | Slow and windy | Breathes in, then sets a red cone on fire | Get beside him, or shove him so it goes elsewhere |
| Hammerer (heavy) | 24 | Drummer | Red tiles close by (7), then a wave further out (5) | Out for the first, in for the second |
| **Neon rooftops** | | | | |
| Thug | 10 | Brave with a friend, a coward alone | Hits for 5 in company. Alone he keeps away and hits for 2. One kind throws bottles | Split them up |
| Drone | 4 | Snitch | Marks you: everyone else does 2 more | Shoot it first, or get out of its sight |
| Bouncer (heavy) | 22 | Professional | Throws you across the room for 3, and 3 more if something stops you. The doorman stays near his spot | Mind what is behind you. His friends there get hurt too |

## Bosses

They hunt you from the start, change at half health and never call for help without end.

- **Hive Queen** (46 health). A furious mother. Stings for 5, spits acid, dives onto 9 red tiles for 6, and lays 4 eggs in all when you are alone (2 more per extra player). *Counter:* a dive that misses leaves her stuck for a turn. Standing on an egg squashes it. *Second half:* no longer gets stuck, dives leave acid, and she stings straight after.
- **Commander** (30 health). Has others do the work and keeps his uniform clean. Calls 3 helpers in all (2 more per extra player), sends one of them an extra time, calls guns onto a big red area, and shoots for 5. *Counter:* go for him, as he only backs away every other turn. *Second half, or once he is alone:* draws his sabre (6) and lunges along a red line (7).
- **Warden** (32 health). A wall with a spear. Nothing hurts him from the front. He always stands square on to the room, never at an angle, and turns a quarter of a circle at a time, which costs him that turn's attack. Bashes for 8, thrusts and charges along red tiles for 9, stamps when someone is behind him. *Counter:* get behind him, shove the shield aside, or step out of a thrust, which leaves him open for a turn. *Second half:* throws his shield (8), only at someone in front of him, and never over his shoulder. It bounces off walls and crates, so cover does not help, and it is back on his arm in the same turn. The red tiles show the whole flight a turn ahead, and while he aims nothing covers him.
- **The Twins** (25 health each). Two enormous eggs in circus coats, one boiling over and one frozen solid. Punch for 3, or 5 with both beside you. Walk 2, or run 4 at someone far away, without punching that turn: before, walking away and shooting kept them off (`lab/dodge.ts`: beside you after 24% of rounds, now 44%, for the same wins). If they stand close together, one throws the other at you (9 red tiles, 7). *Counter:* keep them apart, and wear both down evenly. *When one falls:* the other does 3 more, is faster and leaps by himself.
- **The Foreman** (56 health). Throws two barrels beside you that go off a turn later, shoulders you aside for 5 and swings a hammer over red tiles for 8. *Counter:* set the barrels off early while he is beside them. They hurt him double. *Second half:* one more barrel, and faster.
- **The Captain** (48 health). A drowned captain wearing the bow, the mast and what is left of the sail. Fires his anchor along a red line, up to 6 tiles: whoever is on it takes 5 and is hauled in beside him. His ship, somewhere out there, fires along whole rows for 6, from the right-hand side as far as the first crate, which breaks. Up close he swings a boarding axe for 7, every other turn, or all the way round if you are between him and his ship. *Counter:* step off the line when there is a crate behind you. The chain goes round it, and he loses his next turn tearing it loose. A crate also stops a cannonball, once. *Second half:* faster, and two rows, or a row and the anchor, at the same time.
- **The Headliner** (32 health). A walking boombox with four arms: two for his decks, one for the microphone and one for a foam finger. The dance floor turns red in patterns, one turn ahead: rows, chequers, columns, or rings round him. Whoever stands on it when the beat drops takes 6. The next half of a pattern follows straight away, so step from the dark tiles onto the ones that were just lit. Then he takes a break: he slaps you away for 4 if you are beside him, or throws a record for 3 if you are at least 5 tiles away. Speaker stacks (8 health) stand about the room, one more than there are players, and while any of them stands, direct attacks on him do half damage. *Counter:* smash the speakers between beats, and learn the turn on which he rests. *Second half:* no more rests, and only every third row stays dark, which moves on by one each time.
- **Old Mother Root** (32 health). A flower with a taste for visitors, who has not moved in a hundred years. The floor turns red in crosses, and a turn later vines come up there: 7 damage, or nothing comes up if you stay on the spot and take it. A vine (7 health) slams along a line of 4 or lashes round itself for 6, always red a turn ahead. In between she spits a seed for 3, which cover halves, and whoever stands beside her is lashed for 7 every other turn. Her heart is behind bars, so direct attacks do half damage. *Counter:* cut two vines, one more per extra player. Each one cut hurts her too, and then the bars are open for three turns. Fire does extra damage to her and to the vines, like to everyone in the jungle. A vine with nobody near it goes back into the ground, and vines never come up where they would wall somebody in. *Second half:* one more vine at a time.

## Numbers

**Steady player**: simulated, reads red tiles well, misjudges things a little. Full health, no upgrades, all seven worlds mixed. Shown as fights won, then average rounds. 40 fights each, so give or take 7 points.

| Boss | Sword, handgun | Sword, shotgun | Dagger, handgun | Axe, shotgun | Average |
|---|---|---|---|---|---|
| Queen | 73%, 12 | 85%, 13 | 73%, 14 | 68%, 13 | 75%, 13 |
| Commander | 83%, 14 | 80%, 14 | 90%, 13 | 70%, 14 | 81%, 14 |
| Warden | 70%, 11 | 65%, 12 | 85%, 11 | 75%, 13 | 74%, 12 |
| Twins | 85%, 11 | 58%, 12 | 95%, 11 | 63%, 11 | 75%, 11 |
| Foreman | 63%, 10 | 60%, 13 | 85%, 10 | 50%, 13 | 65%, 12 |

Winners had a quarter to a half of their health left. Grenades (30 fights, before the last small changes) helped most against the Twins, 100%, and the Commander, 93%.

**A clumsier player** (the one used for the upgrades, 60 fights, just before the last changes to the Warden and Foreman): Queen 75%, Commander 47%, Warden 63%, Twins 63%, Foreman 85%.

**The Warden since 27 December** (square on, turning costs his attack, one more damage): in `lab/sim.ts` without upgrades a careful player wins 87% (was 83%) and a sloppy one 70% (was 60%).

**Teams** (10 fights each, so very rough): two players won 80 to 100%, four won 90 to 100%, in 11 to 21 rounds.

**Playing badly** (20 fights each, sword and handgun, before the last changes to the Warden and Foreman):

| | Queen | Commander | Warden | Twins | Foreman |
|---|---|---|---|---|---|
| Never moves | 20% | 10% | 0% | 45% | 35% |
| Never leaves a corner | 25% | 5% | 0% | 35% | 15% |

Never leaving the door tile was tried earlier and came out about the same.

**Five enemies of one world at once**, steady player: fights won, health left, rounds. 30 fights each.

| World | Sword, handgun | Axe, shotgun | Dagger, handgun |
|---|---|---|---|
| Station (without spitters) | 97%, 53%, 12 | 97%, 70%, 10 | 97%, 67%, 11 |
| Pirate ship | 97%, 73%, 14 | 100%, 76%, 12 | 100%, 74%, 12 |
| Frozen mine | 90%, 61%, 13 | 93%, 63%, 14 | 97%, 69%, 14 |
| Haunted castle | 97%, 82%, 12 | 100%, 83%, 13 | 100%, 83%, 9 |
| Jungle temple | 100%, 92%, 10 | 100%, 80%, 9 | 100%, 87%, 10 |
| Volcano forge | 100%, 93%, 9 | 100%, 94%, 7 | 100%, 95%, 8 |
| Neon rooftops | 100%, 70%, 8 | 90%, 54%, 9 | 100%, 69%, 9 |

**Whole runs** by the clumsier player, share of health lost per fight: station 20%, castle 16%, pirate 15%, neon 12%, volcano 11%, mine 7% (before its last change), jungle 3%.

## Still to watch

- **Jungle, volcano and mine are easier than the station**, most of all the jungle. Part of that is that simulated players never overlook red tiles, and people do.
- **The dagger with the handgun does best against four of the first five bosses.** Not by a mile, but it may be too good.
- **The shotgun does worst against the Twins and the Foreman.** Both punish standing close.
- **The Twins are too kind to someone who just stands there and fights**: 45% won.
- **Only a sword is hard, only a gun mostly works.** In an early test, a handgun alone beat the Foreman every time, as shooting his barrels is the trick. A blade alone won 13 to 19%.
- **Boss fights with teams are easier than alone.**
- **Red tiles alone rarely hit a careful player.** They mostly cost you a step, and what comes with them does the damage.

## Decided about bosses

- **The Twins stay as hard as they are** (the user, 29 December), although simulated players beat them only 29% of the time in world 1 and 7 to 9% after that.
