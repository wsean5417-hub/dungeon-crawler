# What the picks ask for

All of it is done; kept to check against. See `STATUS.md`.

Made from `PICKS.md`, which has the user's own words and wins if the two differ. Anything not listed here was picked without a note and can go in as it is.

## Fix once, use in many places

- **Wrists with a pistol.** Handgun, boarder, duellist. Keep the present handgun move and straighten the wrist. The duellist's arm is fully stretched, in proper duelling form.
- **Overarm throw.** You (gun put away first, then throw), thug's bottle, Foreman's keg all use the same move.
- **Things leave the hand they were in.** The miner's own pickaxe, and dynamite that moves with the hand before it is let go.
- **Under the ribs.** Your dagger and the boarder's: the arm clips into the chest.
- **Rears up and spits.** Spitter and Hive Queen are the same.
- **One sword move for everyone: down from the shoulder.** You, the knight, the duellist and the energy sword. This replaces "Run through", which was picked for you first.
- **Shotgun** (loaded with one hand) is also the machine gun and laser rifle. The other weapon crosses underneath so that the left arm supports the barrel, and stays by the side at all other times.
- **Dying does not grow the body.** Crawlers and the plant.
- **Stunned lasts.** On one knee, or shaking its head, until the stun is over, not just once.

## One at a time

- Trooper, three wild shots: the misses go low, into the floor or by the leg, never towards someone else in the room (there will be other players).
- Orange trooper: you flinch at both shots, and the damage comes off at the end.
- Axe, wide hew: the user asks if it is held the wrong way round. By the numbers the big blade leads, so check in the close-up what it looks like.
- Ready shot: already aims down the middle of the cone, then turns to whoever comes in.
- Cannoneer: the cannon points the way the ball goes.
- Digger: really burrows up through the tiles, with more frames. Scratches several times with each claw.
- Ghost: pulls back further, reaches in deeper. When it dies it slowly sinks through the floor.
- Walking armour: the left hand does something odd.
- Beetle: rolls up like an armadillo and does not clip into the floor.
- Snapper: a real tongue takes you by the arm or neck, and you react.
- Cinder: pulls its legs in, sits on the floor, and the fuse burns down.
- Stoker: the pipe comes off the arm, and sparks come out of the left elbow.
- Hammerer: does not turn to the right, and only the hammer hand on the right slams.
- Thug: sets up like a baseball player, then looks into the distance with a hand over the eyes.
- Bouncer: pushes with open hands. Sort out the rings on the fingers.
- Hive Queen: the wings stop and droop as she dies. Eggs: the user does not know yet, so make some to choose from.
- Commander: the little man does something to make the machine fire, his waving is in time with the shells, and he wobbles on top as it falls.
- Warden, punch: the hand is not attached, and there is a shift backwards in the middle.
- Warden, floor: slams the shield down upright, on its bottom edge.
- Warden, charge: shield in front, held with both hands.
- Warden, throw: does not clip through the body. Catch: in the right hand, and it throws him back, heavy and fast. The game now throws and catches in one go (`ricochet` in `src/render/view.ts` on `main`), so both belong to that move.
- Twins, heaves: the movement happens twice.
- Foreman: a massive hammer head that drags behind him and is swung over from behind. The shoulder should simply be a push.
- A person dies: arms are odd, make it a full starfish flop.
- A big one dies: the feet clip into the floor.
- Knight: falls apart standing, without going down on a knee.
- A flying one dies: the blades fly off, but look odd doing it.

## The dead stay

- Bodies lie there until you leave the room. None of the new deaths smoulder away. Except those that leave nothing: the ghost sinks through the floor, and the cinder blows up.
- A body is scorched if fire or an explosion killed it, or if either reaches it later.
- Med cells must be easy to see among the bodies.
- Bodies are only for show: they block nobody, and must not hide red tiles or the pointer. Watch the draw calls with a room full of them.

## When it goes in

- Merge `main` first: the Warden's trick `return` is gone there.
- `scripts/playtest.mjs` needs five seconds for the bonus action, not two.
