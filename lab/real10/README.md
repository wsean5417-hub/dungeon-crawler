# The same with far more of everything

"A 10 for realism", built on `lab/real7` (put the files of both in one folder). `sdf.py` is clay to sculpt with, and `beasts.py` makes the brute and the crawler from it (needs scikit-image). `ten.py` draws a scene that `grab.cjs` saved with those, taller walls, water and haze, and `ten.sh` has every picture. `look3.py` shows a sculpt from three sides.

`haunt.py` is for the castle. The first try lost what made the ghosts and knights good: their glow, torn edges and beaten steel, all smoothed away and washed out by the light. Now the ghosts are thin cloth that glows where you look along it, and the light is low.

`ghosts.py wraith`, `ghosts.py lady` and `knight10.py` sculpt the castle's people again (`bits.py` has what they share: thin plates, hands, a skull). Their cloth is not shaped by hand: Blender lets it fall over a simple solid body, as cloth slips between ribs and through thin plates. That body must be the right way out, or the cloth is sucked in.
