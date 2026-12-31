# How the animation check of quality 10 works

The owner wants the best check there can be, not the checks and tests there are so far, and all of it checked again. Those tests passed while the owner found 43 things by eye, and more in the game since (`picks.md`). So passing them counts for nothing here: they are only a start.

The strongest model available does this, with nothing else to do. It is not the one who made the models or the animations.

## 1. It proves itself first

- It gets the animations as they are now, **without** `picks.md` and without being told that there are notes. It writes down everything that is wrong.
- That is laid next to the owner's notes. Each clipping, loose part, odd bend, wrong hand, float and pause that the owner saw and it did not is a hole in the method. The method is changed until it would find that kind of thing anywhere, and it tries again.
- Then somebody else puts new faults in on purpose, a few of every kind, small ones too: a hand swapped, a foot 2 cm off, a wrist 20 degrees over, a part that goes through for three frames. It has to find them without being told. Only when it finds all of them does the real check start.
- The same is done now and then during the real check, so that it stays sharp.

## 2. Everything there is, on a list

Made from the code and not by hand, so that nothing can be missing: every model x every animation x every weapon it can hold x the ways it starts and ends (from standing, walking, hurt, stunned; cut short halfway; into the next one). Also: every direction, next to a wall, a crate and another body, on stairs and seats, the smallest and the biggest body, slow and fast, less motion. Ordinary standing, walking, turning and dying count as animations too. So does every pose somebody stays in, above all how each of them is left lying: the player sees that for the rest of the room.

## 3. Measured, each frame at 60 a second

With the real shapes as they are drawn, after bending, and not with boxes or bones:

- **Phasing:** every part against every other part of the same body, what it holds, clothes, hair, the floor and whatever stands near. How deep, how long, and where. Parts that belong together, such as an arm in its sleeve, are listed one by one with a reason; there are no broad exceptions.
- **Loose parts:** the gap between parts that belong together: foot and ankle, claw and finger, hand and handle, tongue and mouth. No gap in the first pose may grow.
- **Joints:** for everybody, knees and ankles as well as arms, also while lying down, how far each one bends, to which side, how fast, and where it is between shoulder and hand. Every kind of body has limits of its own.
- **Hands:** left on left, right on right, thumb and palm the right way, fingers round what they hold.
- **Weight:** feet that slide, hang above the floor or go into it, bodies that lie down without touching it, balance outside the feet.
- **Flow:** jumps in place, turn, size or speed from frame to frame, needless spins, the long way round, twitches, bounces, and pauses that are too long.

What is unusual for that body is reported as well, even within the limits.

## 4. Looked at, as measuring does not see what looks silly

- Whole body and close-ups of hands, wrists, elbows, feet, neck and everything held, from the front, both sides, behind, above and the camera of the game.
- In rows of pictures close together in time, large enough to see fingers, not only the middle of a movement. The worst frames of the measurements always get a close-up.
- For each animation it writes what every limb does and why, and answers: would a real body do it like this? Where does the force come from? Does it look like what its name says? "Looks fine" is not an answer.

### It looks things up

The checker, and whoever repairs what it finds, may look up anything they need, and do so rather than guess:

- **How things really move:** how far joints bend, how a sword, axe, hammer, lance or bat is swung and carried, how guns kick and are held and reloaded, how people fall, limp, throw and breathe, how crabs, wasps, beetles, snakes, big cats and plants move. For what does not exist, the nearest thing that does, and how good animators solve it.
- **How to do something:** ways to find phasing, to bend skin and cloth, to place hands and feet, to make a movement have weight, and how the tools they use work.
- Before judging a kind of movement for the first time it writes down in a few lines what is right for it, and where that comes from. That list is kept, so that the second checker and the repairs go by the same.
- To learn from, not to take: no footage, animation or model goes into the game unless its licence allows a paid game on Steam (CC0 first, then CC BY with credit; page, author and licence written down).
- Sites that refuse automated visitors are left alone. If one that is needed cannot be reached, it asks the owner, and says so where it had to do without.

## 5. Checked, and checked again

1. **First round** by the checker, all of the list.
2. **Second round** by another one who sees neither the results of the first nor what was changed, in another order and from other sides.
3. Whatever only one of them found shows what the other misses. That kind is then looked for again everywhere.
4. **After every repair:** that animation and all others that share a pose, a model or code with it start again from 1, as repairs break other things.
5. Rounds go on until **two complete ones in a row, by two different ones, find nothing new**.
6. **Last of all** the sounds against the final movements, and then once more in the real game: played, not posed.

Every fault that is found becomes a test of its own, so that it cannot come back. **Such a test runs over every animation of every model**, not only where the fault was seen: what the owner has sent are examples of kinds of faults, and never the whole list.

## 6. What the owner gets

A page with every animation, playing, slowly if wanted and from any side, with before and after for each note of `picks.md`. Doubts are listed openly and not decided quietly. It is never called perfect: it says what was checked, how often, and what is still not certain.
