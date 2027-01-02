# What the game costs

`node scripts/measure.mjs <name>` after a build for the playtest (about 20 minutes, with nothing else running), and `node scripts/measure.mjs --compare before <name>` puts two next to each other. Give worlds as a third word to do only those: two minutes each.

Processor slowed down 4 times to stand in for a phone. Times of frames are the game's own work. There is no graphics card here: for that, draw calls, triangles and memory are what to go by, and "picture" only says how heavy one picture is next to another one on the same computer, give or take a quarter. "First" and "stall" are for a room nobody has prepared, which is the worst case: in a run the next rooms are made while you play.

## Before the overhaul, 2 January 2027 (`before.json`)

```
                  first ms  stall ms  idle ms  busy ms  slowest 5% ms  picture ms  calls  triangles  most triangles  textures MB  shapes MB  targets MB  shaders  memory MB
ship                  9872         0     25.2     25.2           65.7         974     47     132234          132234         63.5       15.4         0.6       55         50
station               5995      5992     10.4     11.0           23.8        1584     45     272512          272588         67.9       23.5         0.6       63         60
station, queen        2101      2101     12.7     12.3           35.5        1763     44     231324          231340         67.9       24.2         0.6       64         62
pirate                8865      8865     13.3     11.9           27.0        1525     42     253098          253174         68.9       25.0         0.6       65         61
pirate, captain       3631      3631     10.8     12.1           32.3        1783     44     291956          296100         68.9       27.6         0.6       66         67
mine                  7872      7872     10.1      8.9           21.2        1892     42     347512          347588         68.9       25.6         0.6       65         62
mine, commander       2962      2961     10.1     11.4           24.7        1750     44     370888          370904         68.9       28.5         0.6       66         67
castle                9076      9076     13.1     11.0           22.2        1633     42     364170          364246         68.4       31.5         0.6       65         68
castle, twin          3953      3951      9.6     10.6           29.0        1891     42     378266          414372         68.4       35.1         0.6       66         73
jungle                8034      8028      8.7      8.7           22.1        1483     42     375230          375306         67.9       28.5         0.6       65         64
jungle, root          1411      1411     11.3     10.4           24.5        1156     42     405240          410640         67.9       30.4         0.6       66         67
volcano               7370      7369      7.8      8.3           21.9        1475     42     454566          454642         68.4       28.0         0.6       65         64
volcano, foreman      2612      2612      9.8     10.7           28.0        1800     44     469352          469366         68.4       30.2         0.6       66         68
neon                  7181      7181      8.7      8.5           20.7        1430     42     313234          313310         67.4       27.5         0.6       65         63
neon, headliner       2733      2733     11.2     11.1           27.2        1737     50     367920          368768         67.4       30.3         0.6       67         67
tomb                  7526      7526      8.8      9.4           16.3        1198     45     455562          455638         67.9       26.7         0.6       65         63
tomb, warden          2183      2181     11.3      9.0           23.1        1764     46     483328          488586         67.9       29.2         0.6       66         67

{ ready: 9872, megabytes: 0.63 }
station   textures 68 MB, shapes 23 MB, shaders 62, memory 56 MB
pirate    textures 69 MB, shapes 29 MB, shaders 66, memory 65 MB
mine      textures 69 MB, shapes 34 MB, shaders 67, memory 71 MB
castle    textures 68 MB, shapes 43 MB, shaders 70, memory 81 MB
jungle    textures 68 MB, shapes 45 MB, shaders 73, memory 82 MB
volcano   textures 68 MB, shapes 49 MB, shaders 74, memory 86 MB
neon      textures 67 MB, shapes 54 MB, shaders 76, memory 91 MB
tomb      textures 68 MB, shapes 57 MB, shaders 79, memory 96 MB
station   textures 68 MB, shapes 54 MB, shaders 79, memory 93 MB
pirate    textures 69 MB, shapes 55 MB, shaders 79, memory 95 MB
```

## What stands out

- **Frames have room.** The game's own work is 8 to 13 ms of the 16.7 there are at 60 pictures a second, also in boss fights. The slowest 5% take 16 to 36 ms: those are the hitches to get rid of first.
- **Few draw calls** (42 to 50), so more can be added there than anywhere else.
- **Triangles are already many**: 230 to 490 thousand, most in the tomb and the volcano. New models have to get their detail from maps, not from more of these.
- **Textures take 64 to 69 MB**, nearly the same in every world, and none of it is compressed. Compressed ones take a quarter or less, which is the room for the new look.
- **Going into a room nobody prepared** takes 6 to 9 s here. Hardly any of it is building models. Most is waiting for the graphics card: the little portraits are read back one by one (about 60%), and shaders are checked one at a time (about 20%). Both can be had without waiting.
- **The ship is the heaviest screen for the processor** in its first seconds (25 ms), as movements are worked out ahead there.
- **Shapes are not all thrown away**: after all eight worlds 57 MB are kept instead of 23, and 79 shaders instead of 62. It stops growing once every world has been seen, so nothing runs away, but heavier models would make this 2 to 3 times as much.

## Limits for the new look

Measured after each step. Over one of these means paying for it somewhere else before going on.

| | now, at most | limit |
|---|---|---|
| idle and busy frame | 13 ms | 13 ms |
| slowest 5% | 36 ms | 25 ms |
| draw calls | 50 | 80 |
| triangles | 490,000 | 500,000 |
| textures | 69 MB | 110 MB, compressed |
| shapes, after all worlds | 57 MB | 60 MB |
| memory | 96 MB | 110 MB |
| a room nobody prepared | 9 s | 5 s |
| start of the game | 10 s | 10 s |

What a real phone makes of it is the last word: stage 2 comes with a small display of its speed in the testing area.
