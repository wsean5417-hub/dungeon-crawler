# The owner's sound picks

Sent on 1 January, all 326 and no notes: all are settled, and the pick is the sound to use. File names are in `src/ui/soundlist.ts`, the whole list in `sounds/real/newyear.json` on the branch `sounds`. They go in the game after the animations of the overhaul: see `sounds.md` for how they are matched to the movements.

**Notes beside a pick do not count.** All of them were older than the pick: "whatever I have picked is the sound I want", and "any that I have picked in this latest batch, ignore/clear the notes on them". The testing area has cleared them.

## Still to pick (4)

For the ship, asked for on 1 January: "a robotic arm moving for the arms in the armoury, maybe a slight humming tune for the barman and a radio/radar kind of beeping from the friends station". They are on the Sounds page under "Your ship": `arm-move`, `arm-grip`, `barman-hum`, `ship-radar` (made in `sounds/real/ship.py`).

When they go in the game: the arm's motor runs for as long as it moves, and the claw is heard as it closes. The barman only hums now and then, when you are near the bar, and never over somebody talking. The station is only heard on the friends page, quietly.

## About timing, when the sounds go in the game

- The Warden's death: the slams go with his body and with his shield landing.
- The yeti, the cannoneer's shot and his death: on the landing or the shot.
- Commander's shells: one whistle for each shell, and cut the other ("Commander's shells land" and "come down" both have one).
- "One sound per egg": every glob the Queen spits and every egg is heard once.
- The Warden's shield, a thrown Twin and a grenade each have a sound of their own for every bounce and landing.

