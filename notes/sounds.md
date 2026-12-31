# Putting the sounds in the game

Agreed with the owner. The order is fixed:

1. All the owner's sound picks are in.
2. The animations of the realism overhaul are done and checked (`lab/real10/checker.md`).
3. Then the sounds go in and are matched to the movements, and that is checked as well.

Doing it sooner would mean doing it twice, as the animations still change.

## Sounds with more than one part

Many sounds hold several things that happen one after the other. In the owner's example, the cannoneer's is a fuse that burns and then the boom, and the boom has to come **as the ball leaves the cannon**.

- **Go through every picked sound** and write down its parts and when each begins, in milliseconds: what is heard, and which moment of the movement it belongs to. Listened to or looked at as a wave, never guessed from the name.
- **Cut it there**, so that each part is a sound of its own that starts from its own moment. The fuse goes on burning for as long as the movement takes, and stops at the boom.
- What cannot be cut cleanly (one part rings on into the next) stays whole and is started early, so that its main beat falls on the moment. A test holds the distance between the two.
- The sound follows the movement, not the other way round. A good animation is not stretched to fit a sound.
- Less motion, a faster pace and a movement that is cut short still have to fit: no boom without a shot, and no fuse left burning after he has died or been stunned.
- **The test:** for every part, the time it is heard and the time of its moment differ by no more than 50 ms, at every pace.

## Split over two turns

Some announce their attack in one turn and carry it out in the next. There the parts belong to different turns. Those that have a sound for the first turn now (`WINDUPS` in `src/ui/cues.ts`): the cannoneer, the Captain's broadside and salvo, the miner's dynamite, the yeti's leap, the Hive Queen's eggs, the Headliner's beat, Mother Root's sprouting.

**Known to be wrong:** the cannoneer's whole sound, fuse and boom, is set to play in the turn he takes aim, and in the turn he fires only the landing is heard. It should be: the fuse as he takes aim, the boom as the ball leaves, then the landing. The Captain's broadside and salvo borrow the same sound and have the same fault.
