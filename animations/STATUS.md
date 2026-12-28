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

81 attacks and reactions, each with the user's pick, changed to their notes (`PICKS.md`), beside the present version. The queen's eggs have four versions, because the user has not settled on one.

Every pick was looked at frame by frame, and `probe.mjs` ran over all of them.

## Left

- The user has to see them. Then name them in `chosen.ts`.

## Weak spots

- `probe.mjs` still finds small things that do not show: a hilt a few hundredths inside a chest (sword, energy sword, sentinel), the foreman's hammer handle against his side as he throws the keg, a rifle butt by the trooper's cheek.
- The models in `animations/armoury.ts` (energy sword, machine gun, laser rifle, acid gun) are rough and only on the page.
- Not tried on a real phone or a computer with a graphics card.

## All attacks checked (28 December)

Every attack passes `CHECK=1 node animations/probe.mjs`. The skeleton now stops wrists where real ones stop, elbows no longer
flip up, and empty hands hang straight. See "What has to be checked before the user sees anything" in `BRIEF.md`.
