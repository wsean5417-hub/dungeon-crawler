// Plays the built game in a real browser with real clicks and taps, on several screen shapes.
// Puzzle rooms are in puzzles.mjs. Needs Playwright with Chromium. Run with: npm run playtest [-- screenshot-folder]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { preview } from 'vite';

/** Can be changed, so that two copies can run at once. */
const PORT = +(process.env.PORT ?? 4199);
const { chromium } = createRequire(import.meta.url)('playwright');
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });

const server = await preview({ build: { outDir: 'dist-e2e' }, preview: { port: PORT, strictPort: true, host: '127.0.0.1' } });
const browser = await chromium.launch();
const ONLY = process.env.ONLY?.split(',');
const ALL = {
  desktop: { viewport: { width: 1280, height: 800 } },
  'phone-sideways': { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true },
  'phone-small-sideways': { viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true },
  'phone-upright': { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
};
/** ONLY=desktop,phone-upright picks screens. */
const DEVICES = Object.fromEntries(Object.entries(ALL).filter(([name]) => !ONLY || ONLY.includes(name)));
let failed = false;

// Smoothness is measured one device at a time, so the parallel games do not skew each other.
let measuring = Promise.resolve();
const playing = [];

async function playOn([name, options]) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(30000);
  // Without a graphics card, every frame at full resolution takes a tenth of a second or more.
  await page.addInitScript(() => (window.rough = true));
  // MOVES=off plays the game without the picked animations.
  if (process.env.MOVES) await page.addInitScript((v) => localStorage.setItem('dungeon-crawler-new-animations', v), process.env.MOVES);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  let bytes = 0;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable');
  cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength));

  const touch = options.hasTouch;
  const press = (sel) => (touch ? page.tap(sel) : page.click(sel));
  const shot = (label) => shots && page.screenshot({ path: `${shots}/${name}-${label}.png` });
  const game = () => page.evaluate(() => ({ s: window.__game.state, stats: window.__game.stats }));
  const settle = () => page.waitForFunction(() => !window.__game.busy);
  // Taps can arrive a moment after Playwright returns, so wait for the fight itself to change.
  const mark = () => page.evaluate(() => void (window.__before = window.__game.state));
  const landed = () => page.waitForFunction(() => window.__game.state !== window.__before && !window.__game.busy);
  const point = async (x, y, up) => {
    // Read in one go, so a layout change cannot come between the two positions.
    const spot = await page.evaluate(([x, y, up]) => {
      const p = window.__game.at(x, y, up);
      const box = document.getElementById('stage').getBoundingClientRect();
      return [box.x + p.x, box.y + p.y];
    }, [x, y, up]);
    await (touch ? page.touchscreen.tap(...spot) : page.mouse.click(...spot));
    return spot;
  };

  // On a tall screen the room runs up the screen, so the keys that mean right and down in the room differ.
  const keyFor = async (way) => {
    const turned = await page.evaluate(() => window.__game.turned);
    return (turned ? { right: 'ArrowUp', left: 'ArrowDown', up: 'ArrowLeft', down: 'ArrowRight' } : { right: 'ArrowRight', left: 'ArrowLeft', up: 'ArrowUp', down: 'ArrowDown' })[way];
  };
  // With actions left, End turn asks for a second press.
  const endTurn = async () => {
    const left = (await game()).s.players[0].ap;
    await press('#end');
    if (left) await press('#end');
  };

  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForFunction(() => window.__game, null, { timeout: 40000 });
  await shot('start');

  // The fight behind the panel must be out of reach of the keyboard.
  await page.focus('#end').catch(() => {});
  if (await page.evaluate(() => document.activeElement?.id === 'end')) errors.push('The fight behind the panel can be focused');

  const practise = (id) => page.evaluate((id) => window.__game.practise(id), id);
  await practise('standard');
  // A resize wipes the canvas, so it has to be redrawn before that same frame is shown.
  const redrawn = await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => {
          const before = window.__game.stats.frame;
          document.getElementById('app').style.height = '80%';
          setTimeout(() => {
            done(window.__game.stats.frame > before);
            document.getElementById('app').style.height = '';
          });
        }),
      ),
  );
  if (!redrawn) errors.push('The room goes blank for a frame when resized');
  // The text around the room changes while a room loads. A picture still sized for the old text is stretched, and presses miss.
  const stretched = await page.evaluate(async () => {
    const [view, stage, hint] = ['view', 'stage', 'hint'].map((id) => document.getElementById(id));
    const shown = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    await shown();
    hint.style.height = '120px';
    window.__game.practise('standard');
    hint.style.height = '';
    await shown();
    // Whole pixels, so on a small canvas it can be off by one either way.
    const shape = stage.clientHeight / stage.clientWidth;
    return Math.abs(view.height - view.width * shape) > 1 + shape;
  });
  if (stretched) errors.push('The picture is stretched after entering a room');
  // Only turning the device turns the room. A long hint can also change its shape, which must not.
  const swung = await page.evaluate(async () => {
    const stage = document.getElementById('stage');
    const { turned } = window.__game;
    stage.style.cssText = turned ? 'flex: none; width: 300px; height: 200px' : 'flex: none; width: 200px; height: 300px';
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    const now = window.__game.turned;
    stage.style.cssText = '';
    return now !== turned;
  });
  if (swung) errors.push('The room turned round without the screen changing');
  // Let that resize finish, and be drawn, before aiming at anything.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(done, 50)))));

  // Undo puts everything back.
  await page.evaluate(() => {
    window.__presses = [];
    for (const type of ['pointerdown', 'pointerup', 'pointercancel', 'pointerleave'])
      document.addEventListener(type, (e) => window.__presses.push(`${type} ${e.target.id} ${Math.round(e.clientX)},${Math.round(e.clientY)}`), true);
  });
  await mark();
  const aimed = await point(1, 2, 0);
  await landed().catch(async () => {
    throw new Error(`${name}: pressing a tile did nothing. Aimed at ${aimed.map(Math.round)}, got ${await page.evaluate(() => window.__presses.join('; '))}`);
  });
  if ((await game()).s.players[0].x !== 1) errors.push('Pressing a tile moved somewhere else');
  await press('#undo');
  await settle();
  if ((await game()).s.players[0].x !== 0) errors.push('Undo did not restore the position');

  // Pointing at a tile previews both weapons' reach from there, without moving.
  if (touch) {
    const cdpTouch = async (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const box = await page.locator('#stage').boundingBox();
    const spot = async (x, y) => {
      const p = await page.evaluate(([x, y]) => window.__game.at(x, y), [x, y]);
      return [box.x + p.x, box.y + p.y];
    };
    await cdpTouch('touchStart', ...(await spot(1, 2)));
    await cdpTouch('touchMove', ...(await spot(2, 2)));
    await page.waitForTimeout(700);
    await shot('preview');
    if ((await game()).s.players[0].x !== 0) errors.push('Holding a finger down moved the player');
    await cdpTouch('touchEnd');
    await settle();
    if ((await game()).s.players[0].x !== 2) errors.push('Letting go did not move the player');
    await press('#undo');
    await settle();
  } else {
    const p = await page.evaluate(() => window.__game.at(2, 2));
    const box = await page.locator('#stage').boundingBox();
    await page.mouse.move(box.x + p.x, box.y + p.y);
    await page.waitForTimeout(100);
    await shot('preview');
  }

  // Pointing at an enemy shows its reach and leaves the fight alone.
  if (!touch) {
    const e = (await game()).s.enemies[0];
    const p = await page.evaluate(([x, y]) => window.__game.at(x, y, 0.3), [e.x, e.y]);
    const box = await page.locator('#stage').boundingBox();
    await page.mouse.move(box.x + p.x, box.y + p.y);
    await page.waitForTimeout(100);
    if (!(await page.textContent('#hint')).includes(`${e.name} can`)) errors.push('Hovering an enemy did not describe its reach');
    await shot('reach');
  }
  if ((await page.locator('#order li').count()) !== (await game()).s.enemies.length + 1) errors.push('Turn order is incomplete');

  // The same by keyboard: WASD chooses a tile, Enter moves, Z undoes.
  for (const key of [await keyFor('right'), await keyFor('up'), 'Enter']) await page.keyboard.press(key);
  await settle();
  const walked = (await game()).s.players[0];
  if (walked.x !== 1 || walked.y !== 2) errors.push('Keyboard could not move the player');
  await page.keyboard.press('z');
  await settle();
  if ((await game()).s.players[0].x !== 0) errors.push('Keyboard undo failed');
  // Walk the cursor onto the trooper, which is out of range: its box opens and arrows close it again.
  const foe = (await game()).s.enemies[2];
  for (let x = 1; x < foe.x; x++) await page.keyboard.press(await keyFor('right'));
  for (let y = 2; y < foe.y; y++) await page.keyboard.press(await keyFor('down'));
  await page.keyboard.press('Enter');
  if (!(await page.isVisible('#target'))) errors.push('Keyboard could not choose an enemy');
  await shot('range');
  // Holding Enter must not press the button that takes focus.
  const held = await page.evaluate(() => {
    const press = new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true });
    return !document.getElementById('view').dispatchEvent(press);
  });
  if (!held) errors.push('Holding Enter would attack straight away');
  await page.keyboard.press('ArrowLeft');
  if (await page.isVisible('#target')) errors.push('Arrow keys left the attack box open');

  // Being ready to fire: choose Aim, press a tile that way, and the gold tiles stay lit.
  await press('#aim');
  await shot('aim');
  await mark();
  await point(3, 3, 0);
  await landed();
  const ready = (await game()).s.players[0];
  if (ready.aiming?.x !== 1 || ready.aiming.y !== 0 || ready.x !== 0) errors.push('Aiming did not work');
  await shot('ready');
  await press('#restart');
  await page.keyboard.press('q');
  for (const way of ['up', 'right', 'right']) await page.keyboard.press(await keyFor(way));
  await mark();
  await page.keyboard.press('Enter');
  await landed();
  // Once up, then twice right, is a slanted aim.
  const slant = (await game()).s.players[0].aiming;
  if (slant?.x !== 2 || slant.y !== -1) errors.push(`Aiming by keyboard did not work: ${JSON.stringify(slant)}`);
  await shot('slant');
  if (!(await page.textContent('#moves-text')).startsWith('1 action left')) errors.push('The action count is wrong');
  await press('#restart');

  // One press of End turn with actions left only asks.
  await press('#end');
  await settle();
  if ((await game()).s.round !== 1 || !(await page.textContent('#end-label')).includes('2 left')) errors.push('End turn did not ask first');
  await shot('sure');
  await press('#restart');

  // Restart puts the fight back to the beginning.
  await page.keyboard.press('f');
  await settle();
  await press('#restart');
  const fresh = (await game()).s;
  if (fresh.players[0].ap !== 2 || fresh.players[0].defending) errors.push('Restart did not reset the fight');

  // Win by carrying out the test bot's plan with real presses. Lose by doing nothing.
  const outcome = async (fight, times = fight ? 1 : 6) => {
    // Nothing is checked along the way when losing, so there is no need to watch it at full length.
    await page.evaluate((times) => window.__game.hurry(times), times);
    let shown = false;
    let cheered = false;
    for (let round = 0; round < 30; round++) {
      await settle();
      if ((await game()).s.status !== 'fighting') break;
      // Once an enemy turn and a kill have been watched at full length, the rest is more of the same.
      if (cheered && round > 0) await page.evaluate((times) => window.__game.hurry(times), Math.max(times, 3));
      for (const a of fight ? await page.evaluate(() => window.__game.plan()) : []) {
        await mark();
        if (a.type === 'move') await point(a.x, a.y, 0);
        else if (a.type === 'attack' || a.type === 'shove') {
          const { enemies, barrels } = (await game()).s;
          const e = [...enemies, ...barrels].find((e) => e.id === a.target);
          await point(e.x, e.y, 0.4);
          if (!shown) await shot('attack');
          if (!shown && (await page.evaluate(() => getComputedStyle(document.getElementById('labels')).isolation)) !== 'isolate') errors.push('Names can show through the attack box');
          shown = true;
          await press(a.type === 'shove' ? '#use-shove' : a.weapon === 'sword' ? '#use-sword' : '#use-gun');
          if (!cheered && a.weapon && e.hp <= (a.weapon === 'sword' ? 6 : 4)) {
            const seen = await page.waitForSelector('#banner:not([hidden])', { timeout: 2000 }).catch(() => null);
            cheered = seen !== null;
            await page.waitForTimeout(250);
            if (seen) await shot('kill');
          }
        } else await press(`#${a.type}`);
        await landed();
      }
      if ((await game()).s.status !== 'fighting') break;
      await mark();
      await endTurn();
      await landed();
    }
    if (fight && !cheered) errors.push('A kill did not announce the bonus action');
    return (await game()).s.status;
  };
  const leave = async () => {
    // No turns now: walk to the door and press it.
    await shot('explore');
    for (let i = 0; i < 12 && !(await page.isEnabled('#end')); i++) {
      const next = await page.evaluate(() => window.__game.towardsDoor());
      await mark();
      await point(next.x, next.y, 0);
      await landed();
    }
    await shot('door');
    await mark();
    const { w, exits } = (await game()).s;
    if ((await page.evaluate(() => window.__game.signs)) !== exits.filter((e) => e.sign !== undefined).length) errors.push('The doors do not show their signs');
    await point(w - 0.25, exits[0].tiles[0].y + 0.5, 0.3);
    await landed();
  };
  let won = await outcome(true);
  if (won === 'exploring') await leave();
  if ((await game()).s.status === 'left') won = 'won';
  await shot('won');
  await practise('standard');
  const lost = await outcome(false);
  await shot('lost');
  // A run: clear the first room, walk into the second, lose a life there and try again.
  await page.evaluate(() => window.__game.practise('standard'));
  await press('#quit');
  await press('#play-run');
  const run = () => page.evaluate(() => window.__game.run);
  await shot('run');
  // The first fight has been watched at full length already.
  if ((await outcome(true, 3)) !== 'exploring') errors.push('Could not clear room 1');
  await page.evaluate(() => window.__game.hurry(1));
  const offered = await page.evaluate(() => window.__game.behind()[0]);
  await leave();
  const second = await run();
  if (second?.room !== 1 || (await page.isVisible('#overlay'))) errors.push('Leaving did not lead to room 2');
  if (second?.path[1] !== offered) errors.push(`The first door led to ${second?.path[1]}, not ${offered}`);
  // Pressing End turn once too often on the way out must not cost the first turn here.
  await page.evaluate(() => {
    window.__game.arrive();
    document.getElementById('end').click();
    document.getElementById('end').click();
  });
  await settle();
  if ((await game()).s.round !== 1) errors.push('A late press ended the first turn of the next room');
  await shot('room2');
  await page.waitForTimeout(1000);
  await outcome(false);
  if ((await run()).lives !== 2 || !(await page.isVisible('#overlay'))) errors.push('Going down did not cost a life');
  await shot('retry');
  await press('#play-run');
  if ((await run()).room !== 1 || (await game()).s.status !== 'fighting') errors.push('Could not try the room again');
  // Quitting keeps the run, and so does closing the page, down to the action.
  await mark();
  await press('#defend');
  await landed();
  const kept = await page.evaluate(() => JSON.stringify([window.__game.state, window.__game.run]));
  await press('#quit');
  await shot('quit');
  if ((await run()) || !(await page.isVisible('#overlay'))) errors.push('Quit did not lead to the menu');
  const reload = async () => {
    await page.reload();
    await page.waitForFunction(() => window.__game, null, { timeout: 40000 });
  };
  await reload();
  if ((await page.textContent('#play-run')) !== 'Carry on') errors.push('The run is gone after closing the page');
  await press('#play-run');
  if ((await page.evaluate(() => JSON.stringify([window.__game.state, window.__game.run]))) !== kept) errors.push('The room is not as it was left');
  // Only the second press ends it, and what was earned stays.
  await press('#quit');
  await press('#play-quit');
  if ((await page.textContent('#play-run')) !== 'Carry on') errors.push('Ending the run did not ask first');
  await press('#play-quit');
  if ((await page.textContent('#play-run')) !== 'Start a run') errors.push('The run did not end');
  if (!/Shop: [1-9]/.test(await page.textContent('#play-shop'))) errors.push('The room that was cleared earned nothing');
  // The shop: buy, take it back, and find the rest on you in the next run.
  await press('#for-testing summary');
  for (let i = 0; i < 2; i++) await press('#test-xp');
  await press('#play-shop');
  const xp = async () => parseInt(await page.textContent('#shop .xp'));
  const purse = await xp();
  await press('#buy-axe');
  await press('#buy-health');
  await shot('shop');
  if ((await xp()) >= purse - 60) errors.push('Buying cost nothing');
  await press('#shop-undo');
  if ((await xp()) !== purse - 60) errors.push('Undo in the shop did not give the XP back');
  const wide = await page.evaluate(() => [...document.querySelectorAll('#shop, .goods, .good, #shop header')].some((e) => e.scrollWidth > e.clientWidth + 1));
  if (wide) errors.push('The shop does not fit');
  await press('#shop-done');
  // The code brings it all back.
  await press('#progress summary');
  const code = await page.textContent('#code');
  await shot('menu');
  await press('#test-wipe');
  await press('#test-wipe');
  if (await page.isVisible('#play-shop')) errors.push('Wiping left something behind');
  await page.fill('#code-in', 'nonsense');
  await press('#code-use');
  if (!(await page.textContent('#restore-says')).startsWith('That is not')) errors.push('A wrong code is not explained');
  await page.fill('#code-in', code.toLowerCase());
  await press('#code-use');
  if ((await page.textContent('#play-shop')) !== `Shop: ${purse - 60} XP`) errors.push('The code did not bring the progress back');
  // On to another world, with what was bought.
  await press('#test-world');
  const next = await page.evaluate(() => ({ run: window.__game.run, player: window.__game.state.players[0] }));
  if (next.run?.level !== 2 || next.run.world === 'station' || next.player.melee !== 'axe') errors.push(`The second world is wrong: ${JSON.stringify([next.run?.level, next.run?.world, next.player.melee])}`);
  await page.waitForTimeout(shots ? 1500 : 0);
  await shot('world2');
  await press('#quit');
  await press('#play-quit');
  await press('#play-quit');
  await press('#play-run');
  for (const [name, room, seed, kind] of [['tall', 5, 3, 'plain'], ['big', 4, 2, 'quiet'], ['lair', 3, 2, 'lair'], ['medbay', 2, 2, 'medbay'], ['boss', 6, 2, 'boss']]) {
    await page.evaluate(([room, seed, kind]) => window.__game.visit(room, seed, kind), [room, seed, kind]);
    await page.waitForTimeout(shots ? 1500 : 0);
    await shot(name);
  }
  // Every goal has to fit on the screen, also with a crowd in the turn order.
  const cramped = await page.evaluate(() => {
    const { height } = document.getElementById('stage').getBoundingClientRect();
    const out = new Set();
    const seen = new Set();
    for (let seed = 1; seed < 40; seed++) {
      window.__game.visit(5, seed, ['nest', 'guards', 'lair'][seed % 3]);
      const { goal } = window.__game.state;
      if (seen.has(goal.kind)) continue;
      seen.add(goal.kind);
      if (document.getElementById('stage').getBoundingClientRect().height < height) out.add(`stage with ${goal.kind}`);
      for (const id of ['hint', 'status']) {
        const el = document.getElementById(id);
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) out.add(`${id} with ${goal.kind}`);
      }
    }
    return [...out, ...(seen.size < 6 ? [`only ${seen.size} goals seen`] : [])];
  });
  // Nor may the hints about doors be cut off, and the sign has to work, also from too far away.
  const cut = await page.evaluate(async () => {
    for (let seed = 5; seed === 5 || window.__game.state.exits.length < 2; seed++) window.__game.visit(3, seed);
    const s = window.__game.state;
    Object.assign(s, { enemies: [], barrels: [], pickups: [], status: 'exploring' });
    Object.assign(s.players[0], { x: 0, y: 3 });
    window.__game.redraw();
    await new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
    const hint = document.getElementById('hint');
    return hint.getBoundingClientRect().top < 0 || hint.scrollHeight > hint.clientHeight + 1;
  });
  if (cut) errors.push('The hint about the doors is cut off');
  const pressSign = async () => {
    const { s } = await game();
    await point(s.w - 0.375, s.exits.find((e) => e.sign !== undefined).tiles[0].y + 0.5, 0.56);
  };
  await pressSign();
  if (!(await page.textContent('#hint')).startsWith('Move closer')) errors.push('Pressing the sign of a far door explains nothing');
  // Up close, the special door leads to the special room.
  const behind = await page.evaluate(() => {
    const s = window.__game.state;
    const i = s.exits.findIndex((e) => e.sign !== undefined);
    Object.assign(s.players[0], s.exits[i].tiles[0]);
    window.__game.redraw();
    return window.__game.behind()[i];
  });
  await shot('choice');
  await mark();
  await pressSign();
  await landed();
  if ((await run()).path.at(-1) !== behind) errors.push(`The special door led to ${(await run()).path.at(-1)}, not ${behind}`);
  if (cramped.length) errors.push(`Does not fit: ${cramped.join(', ')}`);
  await shot('crowd');
  await page.evaluate(() => window.__game.hurry(1));
  // Nobody has noticed the player, until a barrel goes up.
  await page.evaluate(() => {
    for (let seed = 1; ; seed++) {
      window.__game.visit(4, seed, 'quiet');
      const { alertedAt, barrels, players } = window.__game.state;
      if (alertedAt === null && barrels.some((b) => Math.abs(b.x - players[0].x) + Math.abs(b.y - players[0].y) <= 6)) return;
    }
  });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  if ((await page.locator('.status.unaware:visible').count()) !== (await game()).s.enemies.length) errors.push('Unaware enemies are not marked');
  await shot('unaware');
  const near = (await game()).s;
  const barrel = near.barrels.find((b) => Math.abs(b.x - near.players[0].x) + Math.abs(b.y - near.players[0].y) <= 6);
  await point(barrel.x, barrel.y, 0.2);
  if (await page.isEnabled('#use-gun')) {
    await mark();
    await press('#use-gun');
    await landed();
    const after = (await game()).s;
    // Whatever stands behind a brute can still be chosen, by pressing the part of it that shows.
    const hidden = await page.evaluate(() => {
      const g = window.__game, s = g.state, first = s.enemies[0], old = { ...first, behind: { ...s.enemies[1] } };
      Object.assign(first, { kind: 'brute', x: 6, y: 5 });
      const [dx, dy] = g.turned ? [1, 0] : [0, -1];
      Object.assign(s.enemies[1], { x: 6 + dx, y: 5 + dy });
      const box = document.getElementById('view').getBoundingClientRect();
      const got = [[6 + dx, 5 + dy, 0.45], [6, 5, 0.5]].map(([x, y, up]) => { const p = g.at(x, y, up); return g.pick(box.x + p.x, box.y + p.y); });
      const right = got[0] === s.enemies[1].id && got[1] === first.id;
      Object.assign(s.enemies[1], old.behind);
      delete old.behind;
      Object.assign(first, old);
      return right;
    });
    if (!hidden) errors.push('Pressing something behind a brute chose the wrong one');
    if (after.alertedAt === null || after.barrels.some((b) => b.id === barrel.id) || !after.floor.length) errors.push('The barrel did not go off');
    if ((await page.locator('.status.unaware:visible').count()) !== (after.alertedAt === null ? after.enemies.length : after.enemies.filter((e) => e.unaware).length)) errors.push('The wrong enemies look unaware after a blast');
    await shot('blast');
  } else errors.push('Could not shoot a barrel in range');
  // Barrels still go off in a cleared room.
  await page.evaluate(() => {
    for (let seed = 1; ; seed++) {
      window.__game.visit(1, seed, 'store');
      const s = window.__game.state;
      const b = s.barrels[0];
      if (!b || Math.abs(b.x - s.players[0].x) + Math.abs(b.y - s.players[0].y) > 6) continue;
      s.enemies = [];
      s.status = 'exploring';
      window.__game.redraw();
      return;
    }
  });
  const last = (await game()).s.barrels[0];
  await point(last.x, last.y, 0.2);
  // The hint must not stay on the barrel once the box is closed.
  await page.keyboard.press('Escape');
  if (!(await page.textContent('#hint')).match(/lit passage/)) errors.push('The hint is stuck on a barrel');
  await point(last.x, last.y, 0.2);
  if (await page.isEnabled('#use-gun')) {
    await mark();
    await press('#use-gun');
    await landed();
    if ((await game()).s.barrels.some((b) => b.id === last.id) || (await game()).s.status !== 'exploring') errors.push('A barrel in a cleared room did not go off');
  } else errors.push('Could not shoot a barrel in a cleared room');
  await page.evaluate(() => window.__game.hurry(1));
  await practise('hard');
  await shot('hard');

  finished();
  await allPlayed;
  const myTurn = measuring;
  let release;
  measuring = new Promise((r) => (release = r));
  await myTurn;

  // Smoothness, with the processor slowed down 4 times to stand in for a cheaper device.
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.evaluate(() => {
    window.__gaps = [];
    let last = performance.now();
    const tick = (now) => {
      window.__gaps.push(now - last);
      last = now;
      if (window.__game.busy || window.__gaps.length < 5) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  await endTurn();
  await settle();
  const gaps = (await page.evaluate(() => window.__gaps)).slice(1).sort((a, b) => a - b);
  const { stats } = await game();
  release();
  const small = await page.evaluate(() =>
    [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.getBoundingClientRect().height < 44).map((b) => b.id),
  );
  const overflow = await page.evaluate(() =>
    [...document.querySelectorAll('#app button, .stat')].filter((b) => {
      const r = b.getBoundingClientRect();
      return r.width && (r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.left < 0 || r.top < 0);
    }).map((b) => b.id || b.className),
  );
  if (small.length) errors.push(`Buttons under 44px: ${small}`);
  if (overflow.length) errors.push(`Off screen: ${overflow}`);
  if (won !== 'won') errors.push(`Expected to win, got ${won}`);
  if (lost !== 'lost') errors.push(`Expected to lose, got ${lost}`);
  if (stats.calls > 100) errors.push(`${stats.calls} draw calls`);
  if (bytes > 3_000_000) errors.push(`${bytes} byte download`);
  console.log(
    `${name}: ${won}/${lost}, ${stats.calls} draw calls, ${stats.triangles} triangles, ${Math.round(bytes / 1024)} KB loaded, ` +
      `median frame ${gaps[gaps.length >> 1].toFixed(1)} ms at 4x slowdown, ${errors.length ? 'FAILED' : 'ok'}`,
  );
  for (const e of errors) console.log('  -', e);
  failed ||= errors.length > 0;
  await page.close();
}

let waiting = Object.keys(DEVICES).length;
let everyone;
const allPlayed = new Promise((r) => (everyone = r));
const finished = () => --waiting === 0 && everyone();
for (const device of Object.entries(DEVICES)) playing.push(playOn(device));
try {
  await Promise.all(playing);
} catch (e) {
  console.error(e);
  failed = true;
}
await browser.close();
await server.close();
process.exit(failed ? 1 : 0);
