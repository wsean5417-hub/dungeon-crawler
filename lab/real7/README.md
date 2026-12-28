# Pictures of the game with real light

How the pictures of "Realism from 4 to 7" were made, to make more of them later. Nothing here is part of the game.

1. `grab.cjs` opens the e2e build, sets a scene up and saves every model in it, with its pose, colours, lights and camera, and a picture of the game as it is.
2. `draw.py` draws that with Blender (`pip install bpy`), with worn paint, cloth and hide. `all.sh` has the cameras and lights of every picture.
3. `glow.py` adds the glow of a lens and a little grain.

The scenes are saved in `grabs/`, which is not kept here.
