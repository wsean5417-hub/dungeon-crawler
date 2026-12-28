# Troopers

The model is in `src/render/body/trooper.ts` and the guns are in `rifles.ts`, made of the same kind of pieces as the player's suit.
The one with the rifle is olive with crimson, the one with the short gun is navy with mustard. Each has three outfits, chosen by the number beside his name.
The testing area has a switch back to the old ones ("Trooper model").

| | Old | New |
|---|---|---|
| Triangles, rifle | 11,676 | 16,552 to 17,584 |
| Triangles, short gun | 11,320 | 16,894 to 17,350 |
| Everything drawn, five in a room | 125,484 | 153,622 |
| Draw calls, five in a room | 32 | 32 |

They are built ahead of time in about 130 small steps. `tests/trooper.test.ts` checks the size, the hands, the wrists and where the shots go.
