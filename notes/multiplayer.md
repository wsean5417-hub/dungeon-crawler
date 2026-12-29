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

## Marks

Agreed: everyone can mark things for the team, alive, down or dead, for the whole run. Details are our suggestion:

- At any time, also while others have their turn. It costs nothing and changes nothing in the fight.
- Hold a finger on something, or right-click it, so that it can never be mistaken for a move or an attack. Check that neither is in use for anything else.
- What it means follows from what is marked, with a small symbol and no menu: an enemy is "attack this one", an empty tile "go here", a barrel, fire or acid "careful", someone who is down "help them", a door "this way", and a thing in a puzzle room "try this".
- In the colour of the player's suit with their name, so the symbol is never told by colour alone. A short sound, and an arrow at the edge of the screen if it is out of the picture.
- One mark for each player: a new one replaces the old one, and marking the same thing again takes it away. It goes after two rounds, or as soon as it makes no sense any more, such as when the enemy is dead.
- At most one a second for each player, and anyone can mute the marks of someone else.
- Not there when playing alone.

## Build in this order

1. Two players in one fight with a room code, and marks.
2. A whole run together: doors, puzzles, going down, rejoining.
3. Up to four players: balance and stealth rooms.
4. Lobby ship with its airlock, suit colours, accolades.
