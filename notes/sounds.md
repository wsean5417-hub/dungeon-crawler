# Putting the sounds in the game

Agreed with the owner. The order is fixed:

1. All the owner's sound picks are in: `sound-picks.md`. 107 sounds were made on 31 December and are waiting to be picked in the testing area.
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

## Crates

The owner's choice: one sound for a crate that breaks, whatever breaks it (`break-wood`, `break-steel`, `break-stone`, heard in `breakCrates`), and a knock for one that is hit and stays whole (`on-...`). The Captain and the statue only have their own part before it. Nothing that breaks crates gets a crate in its own sound.

## Attacks that take more than one turn

The owner's rule: **the sound of the first turn is the reason for the wait.** The cannoneer lights his fuse on the turn he takes aim. It has to burn down before the cannon can fire, and that is why it takes him a turn. The same thinking goes for every attack like it.

- **First turn:** what gets it ready, and nothing that sounds like the attack itself.
- **Second turn:** the attack, from its first moment to where it lands.
- If he is stunned or killed in between, whatever was still going on stops: a fuse goes out.

These announce themselves a turn before (from `src/render/moves/catalog.ts`). The middle columns are proposals, to be held against the owner's picks and the finished animations:

| Who and what | First turn | Second turn |
| --- | --- | --- |
| Cannoneer fires (**the owner's**) | fuse lit and burning | boom as the ball leaves, then the landing |
| Captain: broadside and salvo | fuses lit, one after another | a boom for each gun, then the landings |
| Blaster's dynamite | fuse lit | throw, then the blast |
| Commander calls the guns | whistle | shells coming down, a blast for each |
| Yeti leaps, a Twin jumps, the Queen dives | crouching, breath drawn; for her, wings speeding up | take-off, then the landing |
| One Twin throws the other | picked up, protesting | the throw, then the landing |
| Brute, Foreman and hammerer smash; walking armour swings | the weight lifted, a groan of effort or metal | the swing, then the hit |
| Warden: line, quake, charge, shield | shield or feet set, metal scraping | the thrust, slam, run or throw, then what it hits |
| Commander charges | sabre drawn, boots set | the run, then the cut |
| Captain: anchor, axe all the way round | chain rattling; axe dragged back | the throw or swing, then the hit |
| Headliner lights up the floor | the beat building up | the drop |
| Mother Root: vines come up, lashes; a vine slams or lashes | roots creaking, stretching | breaking through, or the whip and the hit |

Look for others in the code before starting, as this list may have grown.

In the testing area these have a sound for their first turn now, all but a Twin who jumps by himself (`WINDUPS` in `src/ui/cues.ts`), and the shot is heard in the turn it is fired, with the ball and the yeti heard as they land. Sounds that are still one piece but hold several parts have to be cut when they go in the game.

## Borrowed or missing

Made on 31 December, two or three versions each, waiting to be picked. Before that these borrowed from others:

- A Twin who jumps on you by himself borrowed the sound of one Twin throwing the other.
- The Commander's gun borrowed the sound of him giving an order.
- The spitter borrowed how the crawler walks, bites, is hurt and dies. Only its spitting was its own.

These had nothing of their own at all, as they were built after the sounds were made:

- **Desert tomb.** The scarabs borrowed from the beetle, the mummy from the ghost, the statue from the suit of armour. Each got how it moves, attacks, is hurt and dies. The scarabs' attack: "needs to be lots of littler noises" (the owner). The mummy also falls to pieces, gets up again and pulls you in with its bandages; the statue wakes up, dozes off and smashes a crate. The room got footsteps, a door and a background.
- **The three newest bosses.** The Captain borrowed from the Foreman, the Headliner from the Commander (his speakers from the drone), Old Mother Root from the Hive Queen (her vines from the snapper). Each got an arrival, every attack, hurt, half health, death and a theme.
- **The Hive Queen** had no theme of her own either.

