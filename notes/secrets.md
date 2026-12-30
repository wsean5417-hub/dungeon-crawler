# Secret rooms

Agreed with the user on 29 December, from a picture they drew on. Nothing is built yet: the user wants it after the weekly credits come back.

- **The wall.** One section of the back wall, one tile wide, is cracked, faintly. The game never points it out.
- **Opening it.** A fuel barrel that goes off on one of four tiles brings it down: the tile in front of the cracks, the ones left and right of that along the wall, and the one straight out from the middle.

  ```
      [cracks]
   x     x     x
         x
  ```

  Any weapon sets the barrel off, and so can an enemy. It works during a fight and after it, when barrels cost nothing and cannot put anyone down.
- **There is always a fuel barrel on one of the four** in a room with a cracked wall, so nobody needs to own grenades. The barrel is still a weapon: using it on an enemy there opens the wall too.
- A grenade opens it as well, landing on the same four tiles, and is used up.
- **Inside:** a small room with one good thing, such as an extra life, XP or a med cell. Then back out, and choose a door as always. In multiplayer an extra life goes to the team's.
- **How often:** about one in each world, never in the first room.

How it looks (the user, 30 December): the wall opens like a hole broken out of it, with rough edges, not like a door. A little rubble stays in front of the hole. The room behind looks as if it is underground, and has props in it.

- Suggested: the same idea in every world, in what that world is made of (on the ship and the station, a forgotten space below deck), with that world's props.
- The rubble is flat enough to walk over, so it never blocks the way in.

To watch when building:

- The four tiles must be free of crates, and reachable. The barrel must not be somewhere that makes the start of the fight unfair.
- Leaving a room always walks to the right; this needs its own direction (see the README).
- A restarted room gets its wall and its barrel back, but what was inside is only given once.

Mock-ups for all eight worlds, made with the game itself: `node lab/secrets.mjs OUT station,castle hole,room` (`lab/secrets.ts`). Waiting for what the user thinks.

The wall before it breaks: the user chose `faint` (30 December): thin dark cracks and a few crumbs on the floor, no light coming through. When building: make them sharper, like broken stone and not like twigs; the cracks go behind lamps and signs, so pick a plain section of wall; in the volcano and the neon world they need more contrast; and the middle of the hole must be in the middle of a tile.
