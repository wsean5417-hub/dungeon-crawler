# The same with far more of everything

"A 10 for realism", built on `lab/real7` (put the files of both in one folder). `sdf.py` is clay to sculpt with, and `beasts.py` makes the brute and the crawler from it (needs scikit-image). `ten.py` draws a scene that `grab.cjs` saved with those, taller walls, water and haze, and `ten.sh` has every picture. `look3.py` shows a sculpt from three sides.

`haunt.py` is for the castle. The first try lost what made the ghosts and knights good: their glow, torn edges and beaten steel, all smoothed away and washed out by the light. Now the ghosts are thin cloth that glows where you look along it, and the light is low.

`ghosts.py wraith`, `ghosts.py lady` and `knight10.py` sculpt the castle's people again (`bits.py` has what they share: thin plates, hands, a skull). Their cloth is not shaped by hand: Blender lets it fall over a simple solid body, as cloth slips between ribs and through thin plates. That body must be the right way out, or the cloth is sucked in.

## When it goes in the game

The user's main rule for it: "we need to make a big effort to keep the game running smoothly even with the higher quality, without comprimising on that quality that is your main aim, save performance wherever you can in that overhaul".

So the look of the approved pictures is fixed, and the savings are made where nobody sees them:

- Measure first: frame time, draw calls, triangles, texture memory and loading time of the game as it is, in every world. After each step, measure again. No step may make it slower than before without paying for it somewhere else.
- Sculpted detail goes into normal, roughness and shadow maps on lighter models. Close by and far away use different ones, and a fight only loads what is in it.
- Compressed textures (KTX2), compressed models (meshopt), shared materials, and one draw call for everything alike.
- Light and shade that never change are baked. Only what moves casts a live shadow.
- Work is spread over frames, shaders are ready before a room is seen, and nothing is made while playing.
- The number of pixels gives way before the quality of the models does, and only on a device that cannot keep up.
- One world and its enemies first, tried on the user's own phone, before the rest is made.
