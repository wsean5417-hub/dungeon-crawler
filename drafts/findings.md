# What the drafts taught us

For each stage, tell the user only the TL;DR when the stage is reached. The numbers are kept for whoever builds it.

**How it was measured.** A simulated player who makes mistakes played the last three rooms of a run, one idea at a time (`lab/`). Base game: wins 97%, ends with 61% health, 13.4 rounds. Differences under about 4 points of health mean nothing. It looks one turn ahead and always starts a room at full health, so movement, handguns and medkits are probably worth more than shown. Room shapes have no barrels, so compare those with 58%, not 61%. The simulated player is not a person: it does not get bored, scared or clever. "New player" is an agent that had never seen the game, playing by real clicks; it did not finish a room.

## Stage 2: rooms, puzzles, doors, boss

**TL;DR**
- Boss: the queen should hunt you from the start. If she sits still first, the fight drags past 30 rounds. Never let her call help without limit.
- The alarm code needs 5 tries, not the planned 3: at 3 tries even careful players fail half the time.
- Best puzzles: pushing crates onto plates and laser mirrors, since they use the game's own rules. Drop the memory path.
- Drop "win within 5 rounds" as a goal: rooms take about 13, and it rushes a slow game.
- Ledges and conveyors must never kill outright, or shoving someone off beats every other attack. Glass walls need a short way round.
- Trenches are the hardest room shape and pillars the easiest, so save them for late and early.

**Numbers**
- Queen sitting still until half health, 40 health, 4 crawlers: 69% won, 30 rounds, a fifth unfinished after 40. Endless crawlers: 12%, most never finished. Hunting from the start with 4 crawlers: 98% at 32 to 50 health, 13 to 18 rounds. A little easy, so start at 50 and give her one more trick.
- Commander, 24 health, sitting still, 2 calls: 80%, 22 rounds. Same cure.
- Alarm code, 3 symbols out of 4: 3 tries 54% careful, 38% sloppy. 5 tries 100% and 91%. Out of 5 symbols with 5 tries: 98% and 81%, a good harder version.
- Power routing: always solvable; 3x3 needs about 6 turns, 5x4 about 10.
- Laser mirrors: most random boards are too easy, so keep only those needing 3 bounces. A random setting then works 1 time in 10.
- Crate pushing: only 39% of random boards can be solved (18% with two crates), so every board has to be checked first, and it needs a reset button, as crates jam in corners.
- Room shapes, health left: pillars 76%, two lanes 67%, ring 61%, open arena 59%, cluttered 58%, trenches 49% (90% won).

## Stage 3: upgrades and gadgets

**TL;DR**
- Leave out "+1 action": it halves the length of a fight and beats every other upgrade put together.
- +2 sword and +2 handgun are too strong as single steps, because they kill crawlers in one or two hits. Make them late and costly, or +1.
- Safe and useful: health, ammo, movement, stronger shove, parry, fireproof.
- All seven gadgets are safe at one use a room. Grapple, swap, decoy and frost feel the most tactical; the grenade doubles up with barrels.
- Swap should not work on brutes: it cancels their big attack. Flash and grapple stay at one use a room, or stuns can be chained.
- Do not sell handgun, ammo and movement upgrades together untested: backing away and shooting is already strong.
- After five upgrades, the second world needs about 50% more enemy health and 2 more damage to feel like today.

**Numbers**, health left: +1 action 93% in 6 rounds. +2 handgun 76%, +2 sword 74%, +1 move 68%, +4 health 66%, +2 ammo 66%, +1 handgun 64%, +1 ammo 63%, +2 shove 60%, +4 ready to fire 60%. Five at once 88%. Medkit 68%, grenade and grapple 67%, frost and decoy 66%, flash 64%, swap 62%. +2 sword with +1 action: 90% in under 5 rounds. Five upgrades against +50% health and +2 damage: 97% won, 61% left, though 18 rounds, so prefer more damage and new enemies over more health. No upgrades against +25% and +1: 79% won, so nobody should reach the second world empty-handed. The new player wants parry most.

## Stage 4: multiplayer

**TL;DR**
- Best team puzzle: one player sees the code, another has the keypad. Then two plates held at once.
- Two decoys a room, or shared gadgets, could stall a team fight, so limit them per team.
- Puzzle answers, door meanings and the run's seed must stay on the server, or players could read them. Gadget uses and puzzle guesses are checked there too.

Not simulated.

## Stage 5: art

**TL;DR**
- Pick from the pictures in `drafts/art/`. The new player found comic the clearest and stylised the best looking.
- Recommended: stylised with outlines. It looks the most finished while staying readable, and runs at about today's cost.
- Realistic is possible, but enemies vanish into the dark floor unless each has a coloured edge, and it is far heavier on phones. It would also need properly made 3D models.
- On phones the board is too small, with empty space above and below.

**Numbers:** triangles in a frame: cartoon 15,000, stylised with outlines 23,000, realistic 135,000, or 204,000 with coloured edges, plus lighting effects drawn over every pixel. Not timed on a real phone.

## Stage 6: classes and worlds

**TL;DR**
- Start with Marine, Breaker and Scout. All seven classes came out close to the Marine, so none is broken.
- The Sharpshooter and Engineer are the weakest alone, which suits a team role.
- Best worlds: castle and volcano, which look the most different and keep enemies easy to see.
- Lasting fires can wall enemies off, so volcano rooms need a route check that treats fire as a wall.
- Ice hides blue troopers and steel crates, and jungle hides green crawlers, so enemies need their own colours in each world.

**Numbers**, health left: Marine 61%, Breaker 69%, Medic 68%, Scout 66%, Demolitions 66%, Engineer 55%, Sharpshooter 54%. Shares are of each class's own health. Shoving brutes and healing friends were not simulated. Frozen, volcanic and flooded floors barely change the difficulty (60 to 62%); volcanic floors sometimes leave enemies waiting behind fire.

## Useful now

- Barrels do not change the difficulty: 97% won with them, 99% without.
- Backing away and shooting is strong but not the one right answer. A careful player who can foresee the next enemy turn (`lab/kite.ts`) wins 93% with only the handgun, 54% health left, in 14.5 rounds; 99%, 59% and 9.7 rounds using everything; 68%, 34% and 16.8 with only the sword. The sword alone is the weak one.
- The new player's top problems with the current game:
  1. The board is too small on phones, and the attack box covers what it describes.
  2. Purple means two things: tiles that give you away, and tiles an enemy can hit.
  3. Tapping something behind a brute picks the brute.
  4. End turn gives no warning when actions are left.
  5. The start screen has 11 rules. Teach one in each early room instead.
- A trooper can hit you by shooting a barrel beside you from outside its purple reach. Decide whether purple should include that.
- The new player also asked for a button that shows every enemy's reach at once, and for unaware enemies to patrol.
