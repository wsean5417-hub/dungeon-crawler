# Attack animations: where it stands

## How it works

- `src/render/rig.ts`: joints for the models. Off in the game (`rig.on`) until something is chosen, and then nothing changes.
- `src/render/moves/`: the animations. `catalog.ts` lists every attack with its versions, the present one first.
- `src/render/moves/chosen.ts`: what the game itself uses. Empty, so the game looks as it did.
- `animations/`: the page to choose on. `npx vite build -c animations/vite.config.ts` makes one file, `animations/dist/index.html`.
- `node animations/sheet.mjs <folder> <attack>[/<version>]` makes contact sheets. `node animations/probe.mjs` looks for weapons that pass through things.

To put a pick in the game, name it in `chosen.ts`: `CHOSEN = { 'trooper 0/gun': trooper.kneeling }`. The keys are in `catalog.ts`.

## Done

- Trooper: aimed shot (3 new), shot from the hip (3), the orange trooper's shot (2), carrying the gun (2).
- You: sword, dagger, axe (3 each), shove, grenade, shotgun, ready shot (2 each), handgun (3).
- Weapons that are only ideas (energy sword, machine gun, laser rifle, acid gun; 2 each): the models in `animations/armoury.ts` are rough and only on the page.

## Left

- Being hit and dying, the other enemies, the bosses.
