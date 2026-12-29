# The four bigger weapons (stage 6)

On 29 December the user dropped classes: buying weapons already gives progress and makes players different. These weapons take their place. Nothing is built in the game yet. Their models (rough) and animations are in `animations/armoury.ts`.

Prices are first guesses from what a run earns: about 90 XP for world 1, a fifth more of that for each later world, about 1,200 for all eight. Everything there is now costs 40 to 60 XP, upgrades 25 and 5 more each time, from the same XP.

| Weapon | Price to start testing with |
|---|---|
| Machine gun | 180 |
| Energy sword | 200 |
| Acid gun | 240 |
| Laser rifle | 300 |

- **Different, not just better.** Each needs a weakness, so that the cheaper ones are still worth carrying. See below.
- **Set the prices last:** simulate fights with each weapon in several worlds, and price them by how strong they turn out.
- Each needs its own upgrade, like the weapons there are, and friendly fire (`multiplayer.md`).

## What they do

The user likes these for now, and may come back to the strengths and weaknesses. Ask again before building.

| Weapon | Strength | Weakness |
|---|---|---|
| Machine gun | Hits a line of tiles several times: one tough enemy, or a corridor | Uses up its ammo fast, and no moving after firing |
| Energy sword | Cuts straight through armour and shields | Needs a turn to recharge after a couple of hits |
| Acid gun | One big glob that leaves acid on the floor: blocks doorways, splits groups | Little damage at once, and the acid hurts you and teammates too |
| Laser rifle | Goes through every enemy in a straight line, right across the room | Charges for a turn first, so enemies can move out of the way |
