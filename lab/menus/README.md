# Six styles for the menus

Pictures only: nothing here is in the game. `m.js` and `m.css` draw each one (`index.html?s=film&p=shop`).
`s` is film, manual, foam, chalk, card or deck. `p` is start, shop or bench.
It needs `fonts/` (from @fontsource, all under the Open Font License) and `a/`: views of the ship, and the weapons cut out by `lab/cutouts.html`.

`hud.css` and `hud.cjs` are the side menus in the light of the helmet, in three ways (`data-hud` 1 to 3 on `<html>`). To see them, put `hud.css` in the place of `src/ui/menus.css`, build for e2e and run `hud.cjs`.
The main menu stays as it is: the user likes it.
