# Attack animations: where it stands

## How it works

- `src/render/rig.ts`: joints for the models. Off in the game (`rig.on`) until something is chosen, and then nothing changes.
- `src/render/moves/`: the animations. `catalog.ts` lists every attack with its versions, the present one first.
- `src/render/moves/chosen.ts`: what the game itself uses. Empty, so the game looks as it did.
- `animations/`: the page to choose on. `npx vite build -c animations/vite.config.ts` makes one file, `animations/dist/index.html`.
- `node animations/sheet.mjs <folder> <attack>[/<version>]` makes contact sheets. `node animations/probe.mjs` looks for weapons that pass through things.

To put a pick in the game, name it in `chosen.ts`: `CHOSEN = { 'trooper 0/gun': trooper.kneeling }`. The keys are in `catalog.ts`.

An entry with a wind-up has two moves (`{ 'windup smash': ..., smash: ... }`): choose both. The stance is held until the blow.

## Done

82 attacks and reactions. "New" does not count the present version, which is always there to compare with.

- Trooper: aimed shot (3 new), shot from the hip (3), the orange trooper's shot (2), carrying the gun (2).
- You: sword, dagger, axe, handgun (3 each), shove, grenade, shotgun, ready shot (2 each).
- Crawler, brute (smash and charge), spitter, and the enemies of the six other worlds: 2 each, except the digger's claws (1).
- Hive Queen, Commander, Warden, Twins, Foreman: 2 for each attack, except the shield coming back (1), one twin throwing the other (1), and how the queen and the Commander go down (1 each).
- Being hit, blocking, stunned and going down, for each shape of body: 2 each, except the stunned crawlers (1).
- Weapons that are only ideas (energy sword, machine gun, laser rifle, acid gun; 2 each): the models in `animations/armoury.ts` are rough and only on the page.

## Left

- Nothing until there are picks. Then put them in `chosen.ts`, and play a few fights with them.
- With new ways of dying, `scripts/playtest.mjs` waits only two seconds for the bonus action after a kill, which is tight on a slow machine. Give it five.

## Weak spots

- A thrown pickaxe, bottle, dynamite or keg can still be seen in the hand while it flies. It is one piece with the hand, and it is like that now as well.
- The Foreman and the Warden are so big that in the close-up their hands touch you at the end of some blows. From the game's camera it does not show.
- When a knight sinks into a heap, or you drop to your knees, the blade goes a little into the floor for a moment.
- The Twins still fall and crack as they do now.

## Open questions

- Should the dead smoulder away, as they do in all the new versions, or stay on the floor until the fight is over?
- The grenade throw leaves both hands full, so it comes from the hand that holds the gun.
- Should the four idea weapons get real models?
