# The eighth world: Desert tomb

Chosen by the user on 27 December 2026, after miscounting the worlds as six: "part of me wants to make an 8th just to make it even now", and then "Desert tomb" out of three ideas. First meant for stage 6, then the user asked for it straight after the overnight list in `animations/NIGHT.md`. Built on 27 and 28 December, on the test link. A mummy counts as a kill the first time it falls to pieces and never again.

- **Home of the Warden,** who is an Egyptian jackal already. He may still turn up elsewhere, like the other bosses.
- **Who lives there** (each with one trick that can be learned, foreseen and countered, like everyone in `src/engine/foes.ts`):
  - **Mummy:** slow, and gets up again a couple of turns after it falls, unless it burned or its remains are hit once more. Shows plainly that it will. XP and goals count it once.
  - **Scarab swarm:** small, quick, many tiles wide. Little damage each, thins out as it is hit. Fire and explosions are best against it.
  - **Stone guardian:** the heavy one. Only moves when you do, a tile for a tile, so standing still and shooting is safe but the others come. To be tried with the simulated players first: it must not be beatable by never moving, see `lab/loops.ts`.
- **Weak to ice, all three of them** (the user, 28 December: "make enemies in desert weak to ice"). Before that it was fire, which the jungle has already. Fire and explosions still finish a mummy's remains. The older note: The jungle is as well, so see whether they feel too alike, and give the tomb something of its own if they do.
- **The room:** sandstone, painted walls, pillars, torches, jars and sarcophagi instead of crates, light shafts with dust in them, sand blown into the corners. Dunes and stars outside. Realistic, as everywhere.
- **Hazards:** quicksand that slows and pulls towards its middle. Barrels as in the other worlds, in jars.
- **Puzzles:** all kinds in the tomb's look. Mirrors turning light shafts fit best.
- **Needs as well:** room names, signs, enemy names and descriptions, tips, animations, sounds, floors and walls to mix, the testing area, a place aboard the ship's window.
- **Afterwards:** a full run is 56 rooms instead of 49. Check difficulty and XP over eight worlds, and that nothing counts seven anywhere.
