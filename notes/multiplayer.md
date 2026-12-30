# Playing together (stage 4)

Agreed with the user on 29 December. Nothing is built yet, and nothing starts until the user says so. Playing alone stays as it is.
This replaces what the README says about downed players and lives where the two differ.

## Agreed

- **Turn order.** Players take their turns one at a time, then all the enemies. The order is on the screen, and whoever goes first changes every round. Those who wait can look around and plan. A turn timer is optional.
- **Friendly fire.** Melee, guns, grenades and barrels all hit teammates: the axe everyone around it, the shotgun its whole cone, the handgun whoever is in the way. Teammates who would be hit are clearly marked before confirming.
- **Going down.** Teammates have 3 rounds to revive someone: next to them, for one action, back up with a quarter of their health. Meanwhile they crawl 1 tile a turn and cannot attack.
- **Not revived in time:** they died. The team loses a life, they miss the rest of that room, and come back in the corridor to the next one with a quarter of their health.
- **Lives are shared.**
- **Dropping out.** The character stays where it is and is skipped. The same code lets the player back in.
- **XP and upgrades.** Everyone earns the full amount and keeps their own upgrades.
- **Difficulty.** More enemies for more players, not more health.

## Timers and pausing

Agreed: the host can pause the timers, in case somebody needs a break.

- Suggested: one pause for all of them (turns, doors, reviving). Everyone sees that it is paused, and only the host can start it again. A timer goes on from where it was.
- Suggested: only the timers stop. Whoever has their turn can still take it.
- Suggested: if the host drops out while it is paused, the next player becomes host, so the game cannot get stuck.

## Lives

Agreed: with no lives left the run goes on, but whoever dies stays out until the end of the world. Med cells are never carried, so they cannot bring anyone back.

- The run ends when everyone is down or dead at once and there is no life left. With a life left, that costs one life for the whole team, and the room starts again.
- **Bringing someone back sooner costs health** (the user wanted health or XP; health is our pick, the numbers are to be tested). In a corridor, a teammate gives the other a quarter of a full health bar: exactly what one loses, the other comes back with. It must not cost more than it gives (the user). Only someone who has more than that can do it, so nobody goes down from helping.
- **How it is asked** (the user's idea: a zoom into the corridor like those on the ship, the downed player's model, and a box like the attack box). Details are our suggestion:
  - Only when someone is out, there are no lives left and a teammate has enough health. Otherwise the game goes straight on to the next room as it does now.
  - The team stops in the corridor, the camera zooms in on the one lying there, and everyone who can pay sees the box: "Revive <name>? Costs <n> health", with "Revive" and "Leave".
  - The first to press "Revive" pays, kneels and helps them up, and the camera goes back out while everyone walks on.
  - It goes on without them once everyone who can pay has pressed "Leave", or after about 15 seconds. It is asked again in the next corridor.
  - More than one out: one box after another, in the same zoom. Whoever died first is asked about first (the user).
  - Someone who comes back for a life gets up in the corridor as the team passes, without a box or a stop.
- Lives at the start of a world: 3 for two players, 4 for three, 5 for four. To be tested.

## What a dead player sees

Agreed:

- The same room, live, through their own helmet: the colours faded, the visor cracked, and a faint pulse line where their health was. Nothing covers the room.
- They can move the camera freely, or press a teammate to follow them.
- They can place marks like everyone else, see below.
- A line says how they come back: in the next corridor, when a teammate revives them, or at the end of the world.
- They are skipped in the turn order, and still earn the full XP.

## Puzzle rooms

Agreed: one random player solves it. The others watch, and can mark things.

- Suggested: nobody is picked again until everyone has had one, only players who are alive are picked, and the others stand by the entrance, where they cannot be in the way.
- Agreed: what a reset costs comes off the solver's health only.
- Suggested: if they go down or drop out, another player takes over where they were.

## Choosing the next door

Agreed: the door with the most players going through it wins. If it is equal, chance decides. Whoever is at the wrong one runs over to the right one, and only then does the game move on to the next room.

- Suggested: each door shows how many have chosen it, and a choice can be changed until everyone alive has made one. The camera stays on the room until then.
- Suggested: the door that lost shuts and its light goes out. Those behind it come back out and run across the room, quickly, and the camera follows once everyone is in the same corridor. If it was equal, the lights of the doors take turns, slower and slower, until one stays on.
- Suggested: once more than half have chosen the same door, the others have about 15 seconds, so that nobody holds up the team.

## On the ship

Agreed:

- The upgrade bench and the armoury each take one player at a time, but one can be at the bench while another is in the armoury. Everyone sees them at work: the arms move, the weapons are handed over.
- No going straight from one to the other while someone is in there.
- Bar, friends and settings are for any number of players at once.

Suggested: a taken place shows who is in it, by their colour. Whoever chooses it waits next to it and goes in when it is free. The run starts when everyone is ready.

## Joining

Agreed: new players can only join on the ship, before a run or after a world is completed. Whoever was disconnected can come back at any time.

- To settle when building: someone who joins after a world has fewer upgrades than the others.

## Suit colours

Picked by the user on 29 December from pictures of six: orange, blue, pink and white. Green (like orange to colour-blind players, lost in the jungle) and yellow (like orange from afar, like the gun's range) are out.

- The paint of the suit is `RUST` in `src/render/body/kit.ts`; only its colour changes: orange `#8c4524` (as now, and always when playing alone), blue `#1c4380`, pink `#8a2c5c`, white `#b9b4a6`. `src/render/body/index.ts` already has something that swaps that colour for another: start from there.
- Suggested: everyone picks a colour in the lobby, first come first served.
- Marks use a brighter version of the same colour and pulse, because white is also the pointer and orange is close to the sword's range. Check white on the snow of the frozen mine.

## Marks

Agreed: everyone can mark things for the team, alive, down or dead, for the whole run. Details are our suggestion:

- At any time, also while others have their turn. It costs nothing and changes nothing in the fight.
- Hold a finger on something, or right-click it, so that it can never be mistaken for a move or an attack. Check that neither is in use for anything else.
- It only highlights the tile, enemy or thing in the colour of the player's suit: no words, symbols or name (the user). The four suit colours must be easy to tell apart, also for colour-blind players, and must not look like the highlights for moving, attacking and danger.
- A short sound, and an arrow in the same colour at the edge of the screen if it is out of the picture.
- One mark for each player: a new one replaces the old one, and marking the same thing again takes it away. It goes after two rounds, or as soon as it makes no sense any more, such as when the enemy is dead.
- At most one a second for each player, and anyone can mute the marks of someone else.
- Not there when playing alone.

## Build in this order

1. Two players in one fight with a room code, and marks.
2. A whole run together: doors, puzzles, going down, rejoining.
3. Up to four players: balance and stealth rooms.
4. Lobby ship with its airlock, suit colours, accolades.
