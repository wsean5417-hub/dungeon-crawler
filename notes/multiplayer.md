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
- Lives at the start of a world: 3 for two players, 4 for three, 5 for four. To be tested.

## Build in this order

1. Two players in one fight with a room code.
2. A whole run together: doors, puzzles, going down, rejoining.
3. Up to four players: balance and stealth rooms.
4. Lobby ship with its airlock, suit colours, accolades.
