# Six styles for the menus

Pictures only: nothing here is in the game. `m.js` and `m.css` draw each one (`index.html?s=film&p=shop`).
`s` is film, manual, foam, chalk, card or deck. `p` is start, shop or bench.
It needs `fonts/` (from @fontsource, all under the Open Font License) and `a/`: views of the ship, and the weapons cut out by `lab/cutouts.html`.

`hud.css` and `hud.cjs` are the side menus as the user wants them: just the words, in the lettering, colours and underline of the main menu's choices. To see them, put `hud.css` in the place of `src/ui/menus.css`, build for e2e and run `hud.cjs`. "Buy" before a price is put there by `hud.cjs` and still has to go into `shop.ts`.
The main menu stays as it is: the user likes it. Nothing of this is in the game until they have seen the pictures and say so.
