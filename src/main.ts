import { GOAL_HEALTH, GRID_H, GRID_W, LIVES, PASSAGE, PLAYER } from './engine/balance';
import { strikesNow } from './engine/ai';
import { slow } from './engine/foes';
import { caught } from './engine/hazards';
import { applyAction, cannotShove, cannotThrow, carefulField, doorsOpen, inBang, intoPassage, lunges, moveField, quickStab, pathToExit, previewAttack } from './engine/fight';
import { cone, cratesOnly, distance, distanceField, ground, heading, noticed, risky, sees, strikes, tileIndex, unaware, UNREACHED } from './engine/grid';
import { makeTest, ROOMS } from './engine/rooms';
import { cannotPush, cannotTurn, canReset, locked, resetCost, untilFree, ways, wired } from './engine/puzzle';
import { gunOf } from './engine/upgrades';
import { add, count as tallyOf, stat, type Tally } from './engine/stats';
import { bossHere, bossOf, enterRoom, EXTRA_SIGNS, isWon, lastRoom, loseLife, nextRoom, nextWorld, startCampaign, startRun, type Run, behind, xpFor } from './engine/run';
import { fromCode, kitOf, newProfile, type Profile, toCode, xpOf } from './engine/profile';
import { createFight } from './engine/scenarios';
import { ABOUT, bossInfo, isBoss, type WorldId, WORLDS, WORLD_IDS } from './engine/worlds';
import { barrelName, THEMES } from './render/theme';
import type { Action, Barrel, BossKind, Crate, Enemy, EnemyKind, FightState, GameEvent, Goal, Hit, RoomKind, ScenarioId, Vec } from './engine/types';
import { runReport, statsPage } from './ui/ledger';
import { goalHint, goalText, puzzleHint, roomName, SIGNS } from './ui/doors';
import { keeps, load, type Save, store, watchOthers } from './ui/save';
import type { PuzzleKind } from './engine/types';
import { Home, kitText } from './ui/aboard';
import { Shop } from './ui/shop';
import { nextTip } from './ui/tips';
import { newsOf } from './ui/news';
import { chooseScreen, newScreen, Visor } from './ui/visor';
import { fillPanel, GUN_NAMES, lineupOf, MELEE_NAMES, newSetup, settle, type Setup, showroom, starOf, Tour } from './ui/testing';
import { arrows } from './ui/picking';
import { hum, soundList, sounding } from './ui/sounds';
import { type Star, Theatre } from './ui/theatre';
import { lookFor } from './render/looks';
import type { Look } from './render/theme';
import { picked } from './render/moves/catalog';
import { CHOSEN, prepare, trying, tryOut } from './render/moves/chosen';
import { endStance, flow } from './render/moves/act';
import { playEvents } from './render/playback';
import { type Spot, View } from './render/view';
import * as acts from './ship/acts';
import { type PlaceId, placeOf, wayTo } from './ship/plan';
import { Ship } from './ship/ship';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const button = (id: string) => $<HTMLButtonElement>(id);
const ME = 'me';
const STEPS: Record<string, [number, number]> = {
  arrowleft: [-1, 0], a: [-1, 0],
  arrowright: [1, 0], d: [1, 0],
  arrowup: [0, -1], w: [0, -1],
  arrowdown: [0, 1], s: [0, 1],
};
const KEYS: Record<string, string> = { e: 'end', r: 'reload', f: 'defend', q: 'aim', g: 'throw', z: 'undo', t: 'restart', '1': 'use-sword', '2': 'use-gun', '3': 'use-shove', '4': 'use-walk' };

let view: View;
/** The new fight screen, or null while the old one is chosen for testing. */
let visor: Visor | null = null;
let state: FightState | null = null;
/** The run in progress, or null in a practice fight. */
let run: Run | null = null;
/** What this browser keeps: XP and what it bought, and the run in progress. */
let saved: Save = load();
/** When something was last done, and the longest pause that still counts as playing. */
let acted = 0;
const AWAY = 60_000;
/** For testing only: numbers for a win screen that nobody has earned yet. */
const SAMPLE: Tally = { taken: 412, biggest: 26, turns: 540, rooms: 49, seconds: 11_400, lives: 6, downs: 6, boxes: 41, walked: 2210, barrels: 63, shots: 310, cells: 44, hints: 3, 'kill.crawler': 21, 'kill.trooper': 14, 'kill.brute': 5, 'kill.crab': 17, 'kill.pirate': 13, 'kill.ghost': 18, 'kill.wasp': 12, 'kill.queen': 1, 'kill.twin': 2, 'dealt.sword': 1240, 'dealt.handgun': 990, 'by.friendly': 9 };
/** What becomes of the run once the room on screen has been left or lost. Decided and saved at once, and shown after the animations. */
let settled: Run | null = null;
let shop: Shop;
/** The menu aboard the ship, or null with the old start screen. */
let home: Home | null = null;
let ship: Ship;
const MENU = 'dungeon-crawler-menu';
const PLACE = 'dungeon-crawler-place';
/** Browsers that keep nothing answer null. */
const recall = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const remember = (key: string, value: string): boolean => {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};
/** The hint asked for in a puzzle room, until the next push or turn. */
let told: { stand: Vec; at: Vec } | null = null;
let practice: ScenarioId = 'hard';
/** What was chosen in the testing area, and whether the current fight came from there. */
const setup: Setup = newSetup();
let test = false;
let testLook: Look | null = null;
/** What the room on screen looks like. */
let look: Look;
let tour: Tour;
let theatre: Theatre;
let selected: string | null = null;
let hover = -1;
/** The enemy pointed at in the turn order. */
let listed = '';
/** Stands for the first door in `hover`: one past the last tile. The second door comes after it. */
const DOOR = GRID_W * GRID_H;
/** Tile chosen with the arrow keys, or -1 while the pointer is in use. */
let cursor = -1;
let busy = false;
/** True while choosing where to be ready to fire, and the tile pointed at so far. */
let aiming = false;
let aimTile: Vec | null = null;
/** The same, but for where to throw a grenade. */
let throwing = false;
/** True while the player still has the action a kill gave back. */
let bonus = false;
/** The same, before the first move that can still be undone. */
let bonusBefore = false;
/** Set while End turn waits for a second press, because there are actions left. */
let ending = 0;
/** One thing worth knowing about this room, shown until the first turn ends. */
let tip = '';
/** What the bonus goal asks for, shown until the first action. */
let goalNote = '';
/** Enemy whose name is showing above it. */
let named = '';
/** When the room was cleared. For a moment afterwards, pressing End turn out of habit must not leave the room. */
let clearedAt = 0;
/** When the room was entered. The press that left the last one must not end the first turn here. */
let enteredAt = -Infinity;
let reach: Uint8Array | null = null;
/** The same, without being noticed or burnt on the way. */
let careful: Uint8Array | null = null;

function init() {
  const canvas = $('view');
  const point = (e: PointerEvent) => {
    if (busy || !state || over(state) || tour.open) return;
    if (aiming) {
      const spot = aimSpot(e);
      canvas.style.cursor = spot ? 'pointer' : '';
      if (spot?.x === aimTile?.x && spot?.y === aimTile?.y) return;
      aimTile = spot;
      paint();
      return;
    }
    const { tile, enemy } = view.pick(e.clientX, e.clientY, [...solid(state), ...pieces(state)]);
    const at = enemy ?? tile;
    const door = atDoor(e, !at);
    const next = door ? spotIndex(door) : at && (enemy || canReach(at) || isHere(at)) ? tileIndex(at.x, at.y) : -1;
    canvas.style.cursor = next >= 0 && !(at && isHere(at)) ? 'pointer' : '';
    if (next === hover && cursor < 0) return;
    hover = next;
    cursor = -1;
    paint();
  };
  // A mouse previews by hovering. A finger previews by holding down or sliding, and acts on release.
  let pressed = -1;
  canvas.addEventListener('pointermove', (e) => {
    if (e.isPrimary) point(e);
  });
  canvas.addEventListener('pointerdown', (e) => {
    listed = '';
    // A second finger calls the press off, and one that starts during playback does not count.
    pressed = e.isPrimary && e.button === 0 && !busy ? e.pointerId : -1;
    if (pressed < 0) return;
    point(e);
  });
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pressed) return;
    pressed = -1;
    if (busy || !state || over(state) || tour.open) return;
    if (aiming) {
      // Pressing yourself, or outside the grid, calls it off.
      aimAt(aimSpot(e));
      return;
    }
    const { tile, enemy } = view.pick(e.clientX, e.clientY, [...solid(state), ...pieces(state)]);
    cursor = -1;
    if (e.pointerType === 'touch') hover = -1;
    const door = atDoor(e, !tile && !enemy);
    paint();
    // Last, so that the reason stays on screen if it cannot be done.
    if (door) leave(door.door, door.row);
    else choose(tile, enemy);
  });
  // Browsers follow a tap with a click, which could land on an attack button that has only just appeared.
  canvas.addEventListener('touchend', (e) => e.cancelable && e.preventDefault(), { passive: false });
  canvas.addEventListener('pointercancel', () => (pressed = -1));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('pointerleave', (e) => {
    // Letting go outside the grid sends a mouse's release elsewhere, so the press must not linger.
    if (e.pointerId === pressed) pressed = -1;
    if (aimTile) {
      aimTile = null;
      paint();
    }
    if (hover < 0) return;
    hover = -1;
    paint();
  });
  // Reaching the grid with Tab lights up the player's tile, so keyboard users can see where they are.
  canvas.addEventListener('focus', () => {
    if (busy || !state || aiming || tour.open || cursor >= 0 || !canvas.matches(':focus-visible')) return;
    cursor = tileIndex(me(state).x, me(state).y);
    paint();
  });

  button('undo').onclick = () => void act({ type: 'undo' });
  button('reload').onclick = () => (state && locked(state) ? startOver(state) : void act({ type: 'reload' }));
  button('defend').onclick = () => void act({ type: 'defend' });
  button('aim').onclick = () => {
    setAiming(!aiming || throwing);
    canvas.focus({ preventScroll: true });
  };
  button('hint-ask').onclick = () => void act({ type: 'hint' });
  button('throw').onclick = () => {
    setAiming(!throwing, true);
    canvas.focus({ preventScroll: true });
  };
  button('end').onclick = () => {
    if (state?.status !== 'exploring') {
      if (performance.now() - enteredAt > 1000) endTurn();
    }
    else if (performance.now() - clearedAt > 1000) leave(nearestDoor(state));
  };
  button('use-sword').onclick = () => attack('sword');
  button('use-gun').onclick = () => attack('gun');
  button('use-shove').onclick = () => selected && void act({ type: 'shove', target: selected });
  button('use-walk').onclick = () => {
    const on = state?.enemies.find((e) => e.id === selected);
    if (on && canReach(on)) void act({ type: 'move', x: on.x, y: on.y });
  };
  button('play-run').onclick = () => {
    if (busy) return;
    if (test) return startTest();
    play();
  };
  button('play-shop').onclick = openShop;
  button('play-quit').onclick = () => {
    // Nothing is lost by stopping after a win.
    if (!(saved.run && isWon(saved.run)) && sure('play-quit', 'Lose this run?')) return;
    keep({ run: null, fight: null });
    showMenu();
  };
  $('code').onclick = () => {
    getSelection()?.selectAllChildren($('code'));
  };
  button('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('code').textContent!);
      button('copy').textContent = 'Copied';
    } catch {
      getSelection()?.selectAllChildren($('code'));
      button('copy').textContent = 'Copy it by hand';
    }
  };
  $<HTMLFormElement>('restore').onsubmit = (e) => {
    e.preventDefault();
    const field = $<HTMLInputElement>('code-in');
    const profile = fromCode(field.value);
    if (!profile) {
      $('restore-says').textContent = 'That is not a whole code. Check it for slips.';
      return;
    }
    // Whatever is here now is lost, so that takes a second press.
    if (saved.profile.earned && sure('code-use', 'Replace?')) {
      $('restore-says').textContent = 'This replaces the progress in this browser.';
      return;
    }
    field.value = '';
    // A code has no room for the stats, so those of this browser stay.
    const { tally } = saved.profile;
    saved = { profile: { ...profile, ...(tally && { tally }) }, run: null, fight: null };
    store(saved);
    showMenu();
    $('restore-says').textContent = `Welcome back. You have ${xpOf(profile)} XP to spend.`;
  };
  button('test-xp').onclick = () => {
    keep({ profile: { ...saved.profile, earned: saved.profile.earned + 100 } });
    showMenu();
  };
  button('test-world').onclick = () => {
    if (busy) return;
    // As if the first world had just been beaten.
    const profile = { ...saved.profile, best: Math.max(1, saved.profile.best) };
    keep({ profile, run: { ...startCampaign(newSeed(), team(profile)), status: 'cleared' }, fight: null });
    ahead = null;
    play();
  };
  /** As if the last boss had just been beaten, with some numbers to look at if there are none. */
  const won = (): Run => ({ ...startCampaign(newSeed(), team(saved.profile)), room: ROOMS, path: [...Array<RoomKind>(ROOMS).fill('plain'), 'boss'], level: WORLD_IDS.length, world: WORLD_IDS.at(-1)!, past: WORLD_IDS.slice(0, -1), bosses: ['queen', 'captain', 'commander', 'twin', 'foreman', 'warden'], earned: 1450, tally: saved.profile.tally ?? SAMPLE, status: 'cleared' });
  button('test-win').onclick = () => {
    keep({ run: won(), fight: null });
    showCleared(saved.run!);
  };
  for (const mode of ['endless', 'rush'] as const)
    button(`test-${mode}`).onclick = () => {
      if (busy) return;
      const pick = nextWorld(won(), team(saved.profile));
      const room = enterRoom(pick);
      keep({ run: nextRoom(pick, { ...room, status: 'left', players: room.players.map((p) => ({ ...p, leaving: mode === 'rush' ? 'door:1' : 'door:0' })) }), fight: null });
      ahead = null;
      play();
    };
  button('test-moves').textContent = `New animations: ${trying() ? 'on' : 'off'}`;
  button('test-moves').onclick = () => {
    // Every model has to be made again, so the page starts again. The run is kept.
    if (tryOut(!trying())) location.reload();
    else button('test-moves').textContent = 'This browser keeps nothing';
  };
  button('test-screen').textContent = `Fight screen: ${newScreen() ? 'new' : 'old'}`;
  button('test-screen').onclick = () => {
    if (chooseScreen(!newScreen())) location.reload();
    else button('test-screen').textContent = 'This browser keeps nothing';
  };
  button('test-wipe').onclick = () => {
    if (sure('test-wipe', 'Lose it all?')) return;
    keep({ profile: newProfile(), run: null, fight: null });
    showMenu();
  };
  button('play-practice').onclick = () => startPractice('hard');
  button('play-testing').onclick = openTesting;
  button('testing-fight').onclick = startTest;
  for (const t of ['room', 'moves', 'sounds'] as const) button(`tab-${t}`).onclick = () => openTab(t);
  $('testing-panel').addEventListener('keydown', (e) => arrows(e, $('testing-panel')));
  button('testing-back').onclick = () => {
    closeTesting();
    test = false;
    showFirst();
    showMenu();
  };
  button('tour-back').onclick = seeEverything;
  button('restart').onclick = () => (test ? startTest() : run ? begin(enterRoom(run)) : startPractice(practice));
  button('quit').onclick = () => {
    if (busy) return;
    if (test) return openTesting();
    // The run is kept, to go on with later.
    run = null;
    showMenu();
  };
  $('banner').addEventListener('animationend', () => ($('banner').hidden = true));
  // Pointing at the turn order lights up that enemy in the room.
  const overFace = (e: PointerEvent) => {
    const enemy = state?.enemies.find((u) => e.target instanceof HTMLElement && u.id === e.target.dataset.id);
    if (busy || aiming || !enemy) return;
    hover = tileIndex(enemy.x, enemy.y);
    listed = enemy.id;
    cursor = -1;
    paint();
  };
  $('order').addEventListener('pointerover', overFace);
  $('order').addEventListener('pointerout', (e) => {
    // A finger has gone by now, and what it pointed at stays until the next press.
    if (e.pointerType === 'touch') return;
    listed = '';
    if (hover < 0) return;
    hover = -1;
    paint();
  });
  addEventListener('keydown', (e) => {
    // Holding the key that opened the attack box or ended the fight must not press the button focused next.
    if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
    if (e.ctrlKey || e.metaKey || e.altKey || busy || tour.open || !$('overlay').hidden) return;
    const step = STEPS[e.key.toLowerCase()];
    if (step) {
      e.preventDefault();
      if (aiming) {
        steerAim(...step);
      } else moveCursor(...step);
      return;
    }
    if (e.repeat) return;
    if (e.key === 'Escape') {
      setAiming(false);
      select(null);
      canvas.focus({ preventScroll: true });
      return;
    }
    // On a focused button, Enter and Space keep their usual meaning.
    if ((e.key === 'Enter' || e.key === ' ') && !(document.activeElement instanceof HTMLButtonElement)) {
      e.preventDefault();
      if (aiming) {
        if (aimTile) aimAt(aimTile);
        return;
      }
      if (cursor < 0 || !state) return;
      const spot = spotAt(cursor);
      if (spot) return leave(spot.door, spot.row);
      const tile = { x: cursor % GRID_W, y: Math.floor(cursor / GRID_W) };
      choose(tile, [...solid(state), ...pieces(state)].find((u) => u.x === tile.x && u.y === tile.y) ?? null);
      if (selected) document.querySelector<HTMLElement>('#target button:enabled')?.focus({ preventScroll: true });
      return;
    }
    const id = KEYS[e.key.toLowerCase()];
    if (id && !(id.startsWith('use') && $('target').hidden)) button(id).click();
  });
  new ResizeObserver(() => {
    if (selected) placeTarget();
    tour.resized();
  }).observe($('stage'));

  shop = new Shop($('shop'), saved.profile, (profile) => {
    keep({ profile });
    home?.changed(profile);
  }, () => {
    if (home?.open) return home.back();
    $('shop').hidden = true;
    $('panel').hidden = false;
    if (saved.run?.status === 'cleared') showCleared(saved.run);
    else showMenu();
  });
  const openStats = () => {
    $('panel').hidden = true;
    $('stats').hidden = false;
    $('stats-all').replaceChildren(...statsPage(saved.profile.tally, saved.profile.best));
    $('stats-all').scrollTop = 0;
    button('stats-done').focus({ preventScroll: true });
  };
  button('play-stats').onclick = openStats;
  button('stats-done').onclick = () => {
    if (home?.open) return home.back();
    $('stats').hidden = true;
    $('panel').hidden = false;
    button('play-stats').focus({ preventScroll: true });
  };
  // For testing only: the old start screen, until the new one has been chosen.
  const old = recall(MENU) === 'old' || (import.meta.env.MODE === 'e2e' && recall(MENU) !== 'new');
  if (!old) {
    ship = new Ship(view.reducedMotion, ...view.shade);
    home = new Home(ship, shop, { run: play, ready: getReady, stats: openStats });
    for (const kind of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(kind, () => ship?.awake(), { passive: true });
    button('ab-end').onclick = () => {
      if (sure('ab-end', 'Lose this run?')) return;
      keep({ run: null, fight: null });
      showMenu();
    };
  }
  button('test-menu').textContent = `Start screen: ${old ? 'old' : 'new'}`;
  button('test-menu').onclick = () => {
    if (remember(MENU, old ? 'new' : 'old')) location.reload();
    else button('test-menu').textContent = 'This browser keeps nothing';
  };
  watchOthers(() => {
    // Two at once would undo each other's progress, so the one in front starts again from what was saved last.
    saved = load();
    run = null;
    state = null;
    // Once, when somebody looks at it, and not after every move made in the other one.
    if (document.hidden) document.addEventListener('visibilitychange', () => location.reload(), { once: true });
    else location.reload();
  });
  showFirst();
  if (saved.run?.status === 'cleared') showCleared(saved.run);
  else showMenu();
}

/** Changes some of what is saved. */
function keep(change: Partial<Save>) {
  saved = { ...saved, ...change };
  store(saved);
}
const team = (profile: Profile) => [{ id: ME, name: 'You', ...kitOf(profile) }];

let asked = 0;
/** Turns a button into a question for a moment. False once it is pressed again. */
function sure(id: string, question: string): boolean {
  const b = button(id);
  if (b.classList.contains('sure')) {
    clearTimeout(asked);
    b.classList.remove('sure');
    b.textContent = b.dataset.text!;
    return false;
  }
  b.dataset.text = b.textContent!;
  b.textContent = question;
  b.classList.add('sure');
  asked = window.setTimeout(() => {
    b.classList.remove('sure');
    b.textContent = b.dataset.text!;
  }, 3000);
  return true;
}

/** The seed of the next new run, known in advance so that its first room can be built while they are aboard. */
let upcoming: number | null = null;
/** What comes when they go: the run where it was, the next world, or a new run. `room` is where they will be. */
function coming() {
  const now = saved.run;
  const old = now?.status === 'playing' ? saved.fight : null;
  const next = now?.status === 'playing' ? now : now?.status === 'cleared' ? nextWorld(now, team(saved.profile)) : startCampaign((upcoming ??= newSeed()), team(saved.profile));
  return { next, old, room: old ?? enterRoom(next) };
}
/** The same, with the room standing ready behind the ship. */
let ahead: ReturnType<typeof coming> | null = null;
async function getReady() {
  ahead = null;
  const all = coming();
  try {
    view.load(all.room, roomLook(all.next));
  } catch (e) {
    // What was saved cannot be shown. `play` knows what to do about that.
    return console.warn(e);
  }
  ahead = all;
  await view.prepare();
}
/** The room behind each door, built while this one is still being played. */
function foresee() {
  const [now, here] = [run, state];
  if (!now || !here) return;
  view.foresee(here.exits.map((e) => () => {
    const next = nextRoom(now, { ...here, status: 'left', players: here.players.map((p) => ({ ...p, leaving: e.id })) });
    return next.status === 'playing' ? { state: enterRoom(next), look: roomLook(next) } : null;
  }));
}
const roomLook = (now: Run): Look => ({
  ...lookFor(now.world ?? 'station', now.seed, now.room, now.path[now.room]!),
  // The ship is moored to the first room and to the last. The extras begin in the room with the two doors.
  ship: { from: !now.room && (!now.extra || now.extra.mode === 'pick' || now.extra.round > 1), to: now.extra?.mode !== 'pick' && now.room === lastRoom(now) },
});

/** Goes on with the run where it was, on to the next world, or starts afresh. */
function play() {
  const loaded = ahead !== null;
  const { next, old: fight, room } = ahead ?? coming();
  ahead = upcoming = null;
  if (saved.run?.status !== 'playing') {
    if (next.level === 1) keep({ profile: { ...saved.profile, tally: add(saved.profile.tally, { runs: 1 }) }, run: next, fight: null });
  }
  acted = performance.now();
  run = next;
  test = false;
  const now = next;
  begin(room, undefined, loaded).catch((e) => {
    // Better to lose what was done in the room than to be shut out of the run for good.
    if (!fight) throw e;
    console.warn(e);
    void begin(enterRoom(now));
    showTitle(now);
  });
  if (!fight) showTitle(now);
}

/** Lets go of the ship, because a room is about to be shown. */
function ashore() {
  if (!home?.open) return;
  home.hide();
  $('app').classList.remove('aboard');
  view.board(null);
}
let warmed = false;
/** Straight from a room, so you come in through the airlock. */
let returning = false;
/** The ship, with these words on the visor. */
function aboard(kicker: string, says: string) {
  const now = saved.run;
  const { profile } = saved;
  if (now?.world) remember(PLACE, now.world);
  const last = recall(PLACE);
  const world = now?.world ?? (WORLD_IDS.includes(last as WorldId) ? (last as WorldId) : 'station');
  const me = now?.status === 'playing' ? (saved.fight ?? now).players[0] : undefined;
  const hp = me && 'hp' in me && typeof me.hp === 'number' ? me.hp : null;
  const most = me && 'maxHp' in me && typeof me.maxHp === 'number' ? me.maxHp : PLAYER.hp + 6 * (profile.upgrades.health ?? 0);
  const [melee, gun] = [now?.players[0]?.melee ?? profile.melee, now?.players[0]?.gun ?? profile.gun];
  select(null);
  $('code').textContent = toCode(profile);
  $('keeps').hidden = keeps;
  button('copy').textContent = 'Copy';
  $('howto').hidden = $('progress').hidden = $('for-testing').hidden = false;
  $('overlay').hidden = false;
  $('app').inert = true;
  $('app').classList.add('aboard');
  view.covered = true;
  ship.show(world, view.glow);
  view.board(ship);
  // Every room needs most of the same.
  if (!warmed) void view.prepare();
  warmed = true;
  // Built bit by bit, or the ship would stand still when they go.
  view.foresee([() => {
    const { next, room } = coming();
    return { state: room, look: roomLook(next) };
  }]);
  home!.show({
    kicker, says, world, profile, returning,
    run: !now ? 'New run' : now.status === 'playing' ? 'Continue' : now.extra ? 'Next round' : 'Next world',
    going: !!now,
    health: hp === null ? 1 : Math.max(0, Math.min(1, hp / most)),
    shut: now?.status === 'playing' ? 'You have a run going, so nothing can be equipped or bought. Finish this world first, or go back and press End this run.' : '',
    reads: [
      ...(hp === null ? [] : [['Health', String(hp)] as [string, string]]), ...(now ? [['Lives', String(now.lives)] as [string, string]] : []),
      ['Carrying', kitText({ ...profile, melee, gun })], ...(profile.best ? [['Worlds beaten', `${profile.best} of ${WORLD_IDS.length}`] as [string, string]] : []),
    ],
  });
  if (self === top || navigator.userActivation?.hasBeenActive) button('ab-run').focus({ preventScroll: true });
}

function showMenu() {
  const now = saved.run;
  const xp = xpOf(saved.profile);
  if (now?.extra) showPanel('Welcome back', `${now.extra.mode === 'pick' ? 'You won. Two doors are waiting, just for fun' : `${now.extra.mode === 'rush' ? `Boss rush, ${count(now.extra.done, 'boss', 'bosses')} beaten` : `Endless, ${count(now.extra.done, 'room', 'rooms')} cleared`}, with ${count(now.lives, 'life', 'lives')} left`}.`, 'menu');
  else if (now) showPanel('Welcome back', `${WORLDS[now.world ?? 'station'].name}, ${now.room < ROOMS ? `room ${now.room + 1} of ${ROOMS}` : 'the boss'}, with ${count(now.lives, 'life', 'lives')} left.`, 'menu');
  else if (!saved.profile.earned) showPanel('Clear the ship', home ? 'Somebody has to go down there. Six rooms and a boss, three lives.' : 'Six rooms and a boss, three lives, and no two runs the same. You get two actions a turn. Tap a lit tile to move, or an enemy to attack it. The rest you learn on the way.', 'menu');
  else showPanel('Clear the ship', home ? '' : `Every run starts on the space station. You have ${xp} XP to spend.`, 'menu');
}

/** After a boss, with the shop open before the next world. */
function showCleared(now: Run) {
  if (isWon(now)) return showWon(now);
  if (now.extra) {
    const { mode, round, done } = now.extra;
    return showPanel(`Round ${round} done`, `${mode === 'rush' ? `${count(done, 'boss', 'bosses')} beaten` : `${count(done, 'room', 'rooms')} cleared`}, with ${count(now.lives, 'life', 'lives')} left. Spend your XP, then go on: full health, tougher enemies, and no new lives.`, 'cleared');
  }
  showPanel(`${WORLDS[now.world ?? 'station'].name} cleared`, `${bossName(now)} beaten, with ${count(now.lives, 'life', 'lives')} to spare. Spend your XP, then on to the next world: a new place, tougher enemies, three new lives.`, 'cleared');
}

function openShop() {
  if (home) {
    aboard('', '');
    return void home.visit('armoury');
  }
  $('panel').hidden = true;
  $('shop').hidden = false;
  shop.open(saved.profile);
}

/** The end of the game: every world beaten. */
function showWon(now: Run) {
  const worlds = [...(now.past ?? []), now.world ?? 'station'];
  const bosses = [...(now.bosses ?? []), bossOf(now)];
  const lost = stat(now.tally, 'lives');
  showPanel('You won', `You beat all ${worlds.length} worlds and ${count(bosses.length, 'boss', 'bosses')}${now.tally ? `, and ${lost ? `lost ${count(lost, 'life', 'lives')}` : 'never lost a life'} on the way` : ''}. You earned ${now.earned ?? 0} XP. That is the whole game: finished, saved, and yours for good. There are two extras behind the next door, but they are only for fun.`, 'won', now.tally);
}

/** Where the run is, in a few words, for the top of the screen. */
function placeText(now: Run) {
  const { level = 1, room, extra } = now;
  if (extra) return extra.mode === 'pick' ? 'Two doors' : extra.mode === 'rush' ? `Boss rush, ${extra.done + 1}` : `Endless, room ${extra.done + 1}`;
  const here = room < ROOMS ? `Room ${room + 1}${level > 1 ? '' : ` of ${ROOMS}`}` : level > 1 ? 'Boss' : 'Boss room';
  return level > 1 ? `World ${level}, ${here.toLowerCase()}` : here;
}

/** Shown behind the start panel. */
function showFirst() {
  state = createFight('standard', [{ id: ME, name: 'You' }], newSeed());
  named = '';
  look = lookFor('station', 1, 0, 'plain');
  view.load(state, look);
  refresh();
}

/** Random, except in the automated playtest, which has to repeat exactly. */
const newSeed = () => (import.meta.env.MODE === 'e2e' ? 1 : Math.floor(Math.random() * 2 ** 32));

/** The showroom, with everything there is and the choices for a fight. */
function openTesting() {
  if (busy) return;
  ashore();
  test = true;
  run = null;
  select(null);
  $('app').classList.add('testing');
  $('testing').hidden = false;
  $('banner').hidden = true;
  $('overlay').hidden = true;
  view.covered = false;
  $('app').inert = false;
  showChoices();
  furnish();
  tour.see('all');
  button('testing-fight').focus({ preventScroll: true });
}
const showChoices = () => {
  setTab('room');
  fillPanel($('testing-panel'), setup, (what) => {
    if (typeof what !== 'object') {
      if (what !== 'fight') furnish();
      return;
    }
    tour.see(what.area);
    showChoices();
    $(`area-${what.area}`).focus({ preventScroll: true });
  }, tour.area);
};
type TestTab = 'room' | 'moves' | 'sounds';
/** The sounds take the whole screen, as nothing plays in the room behind them. */
function setTab(tab: TestTab) {
  for (const t of ['room', 'moves', 'sounds'] as const) button(`tab-${t}`).setAttribute('aria-pressed', String(t === tab));
  $('testing').dataset.tab = tab;
  $('app').classList.toggle('sounds', tab === 'sounds');
  view.covered = tab === 'sounds';
}
const myself = (): Star => ({ what: 'player', melee: setup.melee, gun: setup.gun });
/** Everybody is shown where they live, and in the chosen room if that is there. */
const lookOf = (world: WorldId | null): Look => settle(!world || world === setup.look.world ? setup.look : { world, floor: 'all', wall: 'all', light: 'all' });
/** What the picture shows, above it. */
function watching(name: string) {
  $('tour-text').textContent = name;
  button('tour-back').hidden = false;
}
function openTab(tab: TestTab) {
  if (tab === 'room') return seeEverything();
  theatre.stop();
  setTab(tab);
  if (tab === 'sounds') {
    soundList($('testing-panel'), {
      shows: (id) => theatre.shows(id, myself()),
      see: (id) => {
        setTab('moves');
        watching(theatre.see(id, $('testing-panel'), myself(), lookOf, () => openTab('sounds')));
      },
    });
    return;
  }
  furnish();
  tour.see('all');
  theatre.list($('testing-panel'), myself(), lookOf, watching);
}
/** From a close look, or something being played, back to the whole showroom. */
function seeEverything() {
  theatre.stop();
  furnish();
  tour.see(tour.area);
  showChoices();
}
function furnish() {
  const { state: shown, exhibits, pins, look: hall, high } = showroom(setup);
  state = shown;
  reach = null;
  named = '';
  view.load(shown, hall, exhibits);
  view.paint(() => false, () => null, [], -1);
  tour.start(pins, high);
}
function closeTesting() {
  theatre.stop();
  tour.stop();
  setTab('room');
  $('app').classList.remove('testing');
  $('testing').hidden = $('tour').hidden = true;
}
function startTest() {
  if (busy) return;
  // Trying again keeps the same surroundings.
  if (tour.open || !testLook) testLook = settle(setup.look);
  closeTesting();
  run = null;
  test = true;
  look = testLook;
  const me = { id: ME, name: 'You', melee: setup.melee, gun: setup.gun, grenades: setup.grenades, upgrades: { ...setup.upgrades } };
  begin(makeTest(setup.room, lineupOf(setup), newSeed(), me, { world: look.world, level: setup.level, ...(setup.boss && { boss: setup.boss }) }));
}

function startPractice(scenario: ScenarioId) {
  if (busy) return;
  run = null;
  test = false;
  practice = scenario;
  look = lookFor('station', newSeed(), scenario === 'hard' ? 3 : 0, 'plain');
  begin(createFight(scenario, [{ id: ME, name: 'You' }], newSeed()));
}

/** Puts a fight on screen and hands over the controls. */
async function begin(fight: FightState, through?: number, loaded = false) {
  if (busy) return;
  visor?.enter(fight);
  ashore();
  if (run) look = roomLook(run);
  state = fight;
  told = null;
  if (run) keep({ run, fight });
  keepTurn();
  tip = locked(fight) || test ? '' : nextTip(fight);
  goalNote = fight.puzzle ? puzzleHint(fight.puzzle.kind, fight.goal) : fight.goal ? goalHint(fight.goal, me(fight).melee) : '';
  selected = null;
  listed = '';
  hover = cursor = -1;
  aiming = throwing = bonus = false;
  aimTile = null;
  showAiming();
  $('banner').hidden = true;
  named = '';
  const walking = loaded ? undefined : through === undefined ? view.load(state, look) : view.travel(state, look, through);
  $('overlay').hidden = true;
  view.covered = false;
  $('app').inert = false;
  if (run && through !== undefined) showTitle(run);
  if (walking) {
    busy = true;
    refresh();
    lock();
    view.paint(() => false, () => null, [], -1);
    try {
      await walking;
    } finally {
      busy = false;
      enteredAt = performance.now();
    }
  }
  refresh();
  foresee();
}

type Target = Enemy | Barrel;
const isBarrel = (t: Target): t is Barrel => 'leaves' in t;
/** Everything that can be attacked. */
const targets = (s: FightState): Target[] => [...s.enemies, ...s.barrels];
/** The same, without anything under the ground that the player is standing on. */
const solid = (s: FightState): Target[] => targets(s).filter((t) => !('burrowed' in t && t.burrowed && t.x === me(s).x && t.y === me(s).y));
/** Crates to push and mirrors to turn, while the door is locked. */
const pieces = (s: FightState): Crate[] => (locked(s) ? s.crates.filter((c) => c.loose || c.mirror || c.lamp !== undefined) : []);
/** Where the player can slide or step to next, in rooms where they cannot simply walk. */
const landings = (s: FightState): Vec[] => ways(s, me(s)).map((path) => path.at(-1)!);
/** What each kind of puzzle asks for, once a hint shows where. */
const TOLD: Record<PuzzleKind, string> = { crates: 'then push the crate', mirrors: 'then turn the mirror', ice: 'then slide to the tile', circuit: 'then step on the plate', lamps: 'then press the lamp' };
const cannotUse = (s: FightState, c: Crate) => (c.loose ? cannotPush(s, me(s), c) : cannotTurn(me(s), c));

/** Nothing can be pressed until this is over. */
const lock = () => {
  for (const id of ['undo', 'reload', 'defend', 'aim', 'throw', 'end', 'restart', 'quit']) button(id).disabled = true;
};

/** Asks once more if there are actions left. */
function endTurn() {
  const left = state ? me(state).ap : 0;
  if (busy || !left || ending) return void act({ type: 'end' });
  ending = window.setTimeout(keepTurn, 3000);
  $('end-label').textContent = `End with ${left} left?`;
  button('end').classList.add('sure');
}

/** Asks once more if it costs health. */
function startOver(s: FightState) {
  const cost = resetCost(s, me(s));
  if (busy || !cost || ending) return void act({ type: 'reset' });
  ending = window.setTimeout(keepTurn, 3000);
  button('reload').firstChild!.textContent = `Lose ${cost} health?`;
  button('reload').classList.add('sure');
}

/** Takes back a question that was not answered. */
function keepTurn() {
  clearTimeout(ending);
  ending = 0;
  button('reload').classList.remove('sure');
  if (state && locked(state)) button('reload').firstChild!.textContent = 'Reset room';
  button('end').classList.remove('sure');
  if (state?.status === 'fighting') $('end-label').textContent = 'End turn';
}

const over = (s: FightState) => s.status === 'left' || s.status === 'lost';
/** Numbers for the tiles in the passages, after those of the room. */
const spotIndex = ({ door, deep, row }: Spot) => DOOR + (door * PASSAGE + deep) * 2 + row;
const spotAt = (i: number): Spot | null => (i < DOOR ? null : { door: Math.floor((i - DOOR) / 2 / PASSAGE), deep: Math.floor((i - DOOR) / 2) % PASSAGE, row: (i - DOOR) % 2 });
/** The tile pointed at in a passage. Only where there is no tile of the room. */
const atDoor = (e: PointerEvent, offGrid: boolean): Spot | null => (offGrid && state && doorsOpen(state) ? view.onDoor(e.clientX, e.clientY) : null);
const leave = (door: number, row?: number) => {
  const exit = state?.exits[door];
  if (exit) void act({ type: 'exit', exit: exit.id, ...(row !== undefined && { row }) });
};
const me = (s: FightState) => s.players.find((p) => p.id === ME)!;
const canReach = (t: Vec) => {
  const steps = reach?.[tileIndex(t.x, t.y)] ?? UNREACHED;
  return steps > 0 && steps !== UNREACHED;
};

/** The tile the player stands on. It cannot be walked to, but it shows what is in range from there like any other. */
const isHere = (t: Vec) => !!state && t.x === me(state).x && t.y === me(state).y;

/** The tile or target under the pointer to aim at, or null for the player's own tile or outside the room. */
function aimSpot(e: PointerEvent): Vec | null {
  if (!state) return null;
  const { tile, enemy } = view.pick(e.clientX, e.clientY, targets(state));
  const at = enemy ?? tile;
  return at && !(at.x === me(state).x && at.y === me(state).y) ? { x: at.x, y: at.y } : null;
}

/** Moves the tile aimed at with the keyboard, starting from the player, so any angle can be reached. */
function steerAim(dx: number, dy: number) {
  if (!state) return;
  [dx, dy] = onScreen(dx, dy);
  const { x, y } = me(state);
  const from = aimTile ?? { x, y };
  const to = { x: Math.max(0, Math.min(state.w - 1, from.x + dx)), y: Math.max(0, Math.min(state.h - 1, from.y + dy)) };
  aimTile = to.x === x && to.y === y ? null : to;
  paint();
}

function showAiming() {
  button('aim').setAttribute('aria-pressed', String(aiming && !throwing));
  button('throw').setAttribute('aria-pressed', String(throwing));
}

/** Starts or stops choosing a tile, to be ready to fire at or, with `grenade`, to throw one onto. */
function setAiming(on: boolean, grenade = false) {
  aiming = on;
  throwing = on && grenade;
  aimTile = null;
  hover = cursor = -1;
  showAiming();
  select(null);
}

/** Settles on a direction. None, or the one already chosen, just closes the choice. */
function aimAt(tile: Vec | null) {
  if (throwing) {
    if (tile) void act({ type: 'throw', x: tile.x, y: tile.y });
    else setAiming(false);
    return;
  }
  const now = state && me(state).aiming;
  const dir = tile && state && heading(me(state), tile);
  if (dir && tile && !(dir.x === now?.x && dir.y === now.y)) void act({ type: 'aim', x: tile.x, y: tile.y });
  else setAiming(false);
}

/** Acts on a tile or enemy, whether it was tapped, clicked or picked with the keyboard. */
function choose(tile: Vec | null, enemy: Target | Crate | null) {
  if (enemy && !('id' in enemy)) void act({ type: enemy.loose ? 'push' : 'turn', x: enemy.x, y: enemy.y });
  else if (enemy) select(enemy.id === selected ? null : enemy.id);
  else if (selected) select(null);
  else if (tile && state && !canReach(tile) && landings(state).some((t) => t.x === tile.x && t.y === tile.y)) void act({ type: 'step', x: tile.x, y: tile.y });
  else if (tile && canReach(tile)) void act({ type: 'move', x: tile.x, y: tile.y });
}

/** Turns a direction on the screen into one in the room. */
const onScreen = (dx: number, dy: number): [number, number] => (view.turned ? [-dy, dx] : [dx, dy]);

function moveCursor(dx: number, dy: number) {
  if (!state) return;
  [dx, dy] = onScreen(dx, dy);
  const { w, h, exits } = state;
  const spot = spotAt(cursor);
  const from = spot ? { x: w + spot.deep, y: exits[spot.door]!.tiles[spot.row]!.y } : cursor < 0 ? me(state) : { x: cursor % GRID_W, y: Math.floor(cursor / GRID_W) };
  const [x, y] = [Math.max(0, from.x + dx), Math.max(0, Math.min(h - 1, from.y + dy))];
  if (x < w) cursor = tileIndex(x, y);
  else {
    // On into a passage, if there is one here and it is open. Its walls are in the way on the other sides.
    const door = doorsOpen(state) ? exits.findIndex((e) => e.tiles.some((t) => t.y === y)) : -1;
    if (door >= 0 && x < w + PASSAGE) cursor = spotIndex({ door, deep: x - w, row: exits[door]!.tiles.findIndex((t) => t.y === y) });
    else if (!spot) cursor = tileIndex(w - 1, y);
  }
  hover = -1;
  $('view').focus({ preventScroll: true });
  select(null);
}

function attack(weapon: 'sword' | 'gun') {
  if (selected) void act({ type: 'attack', weapon, target: selected });
}

async function act(action: Action) {
  if (busy || !state) return;
  const before = state;
  const result = applyAction(before, ME, action);
  if (!result.ok) {
    hint(result.reason);
    return;
  }
  busy = true;
  keepTurn();
  if (action.type === 'end' || (before.alertedAt === null && result.state.alertedAt !== null)) tip = '';
  // In puzzle rooms it says what to do, so it stays.
  if (!locked(before)) goalNote = '';
  aiming = throwing = false;
  aimTile = null;
  showAiming();
  hover = -1;
  listed = '';
  selected = null;
  state = result.state;
  const after = state;
  record(before, after, result.events, action);
  if (action.type === 'hint') {
    const e = result.events.find((e) => e.type === 'hint');
    if (e?.type === 'hint') told = { stand: e.stand, at: e.at };
  } else if (action.type !== 'move') told = null;
  // Some browsers send no key presses while a disabled or hidden button has focus.
  if (document.activeElement instanceof HTMLButtonElement) $('view').focus({ preventScroll: true });
  $('target').hidden = true;
  reach = null;
  lock();
  if (action.type === 'end') {
    bonus = false;
    $('turn').textContent = 'Enemy turn';
    visor?.theirs();
    hint('');
  }
  if (action.type === 'move' && !before.undo.length) bonusBefore = bonus;
  if (action.type === 'undo' && !state.undo.length) bonus = bonusBefore;
  // Show the action being spent now, so that a kill visibly gives it back a moment later.
  const earned = result.events.some((e) => e.type === 'momentum');
  if (action.type !== 'end' && action.type !== 'undo') {
    const left = me(state).ap - (earned ? 1 : 0);
    if (left < me(before).ap) bonus = false;
    if (state.status === 'fighting') showMoves(left);
  }
  paint(before);
  const maxHp = new Map([...before.players, ...before.enemies].map((u) => [u.id, u.maxHp]));
  /** Tiles each enemy is about to hit, as far as has been shown. */
  const marked = new Map(before.enemies.map((e) => [e.id, e.windup ?? []]));
  const mark = (id: string, tiles: Vec[]) => {
    marked.set(id, tiles);
    view.mark([...[...marked.values()].flat(), ...bangs(before)]);
  };
  try {
    await playEvents(view, result.events, before.pickups, maxHp, {
      hit: (h: Hit) => {
        if (h.target === ME) {
          showHealth(h.hp);
          if (h.saved) showBanner('Second wind!', 'Safe until your next turn');
        }
        else if (h.hp <= 0) {
          // A mummy in pieces is not dead yet.
          if (!after.enemies.some((e) => e.id === h.target)) {
            visor?.tellNews(newsOf(before, result.events, h.target));
            orderChip(h.target)?.classList.add('gone');
          }
          if (marked.get(h.target)?.length) mark(h.target, []);
        }
      },
      mark,
      turn: showActing,
      bonus: () => {
        bonus = true;
        showMoves(me(after).ap);
        showBanner('Kill!', '+1 action');
      },
      snap: () => {
        pips('ammo', me(after).ammo, gunOf(me(after)).clip);
        paint({ ...before, players: before.players.map((p) => ({ ...p, aiming: null })) });
      },
      goal: (goal) => {
        showGoal(goal);
        if (after.puzzle && goal.status !== 'won') showBanner('Door open', '');
        if (goal.status === 'won') showBanner('Bonus goal!', `+${GOAL_HEALTH} health next room${run ? `, +${xpFor(run, after) - xpFor(run, { ...after, goal: null })} XP` : ''}`);
      },
      phase: showPhase,
    });
    // Nobody who noticed the player is left.
    if (doorsOpen(after) && !view.doorsUp) await view.openDoors();
    for (const e of after.enemies) view.update(e);
    view.setDropped(after.enemies);
  } finally {
    // The rules have already moved on, so never leave the controls locked.
    busy = false;
    if (before.status !== state.status || locked(before) !== locked(state)) clearedAt = performance.now();
    refresh();
  }
  if (state.status === 'left') moveOn(state);
  if (state.status === 'lost') goDown(state);
}

/** Saves what an action led to. Leaving a room or losing it counts from this moment, so that closing the page takes nothing back. */
function record(before: FightState, after: FightState, events: GameEvent[], action: Action) {
  const now = performance.now();
  const seconds = Math.round(Math.min(AWAY, now - acted) / 1000);
  acted = now;
  if (!run) return;
  const tally = add(tallyOf(before, after, events, ME, action), { seconds, ...(after.status === 'left' && before.status !== 'left' && { xp: xpFor(run, after) }), ...(after.status === 'lost' && { lives: 1 }) });
  run = { ...run, tally: add(run.tally, tally) };
  const profile = { ...saved.profile, tally: add(saved.profile.tally, tally) };
  if (after.status === 'left' && before.status !== 'left') {
    settled = nextRoom(run, after);
    const best = settled.status === 'cleared' ? Math.max(saved.profile.best, run.level ?? 1) : saved.profile.best;
    const { mode, done } = settled.extra ?? { mode: 'pick', done: 0 };
    if (mode !== 'pick') profile.tally = add(profile.tally, { [mode]: done });
    else if (settled.status === 'cleared') profile.tally = add(profile.tally, { worlds: run.level ?? 1, ...(isWon(settled) && { wins: 1, ...(stat(run.tally, 'seconds') && { fastest: stat(run.tally, 'seconds') }) }) });
    keep({ profile: { ...profile, best, earned: saved.profile.earned + xpFor(run, after) }, run: settled, fight: null });
  } else if (after.status === 'lost') {
    settled = loseLife(run, after);
    keep({ profile, run: settled.status === 'over' ? null : settled, fight: null });
  } else keep({ profile, run, fight: after });
}

/** Through the door: on to the next room, or the end of the run. */
async function moveOn(fight: FightState) {
  if (!run) {
    showPanel('Room cleared', `You left with ${me(fight).hp} of ${me(fight).maxHp} health.`, test ? 'test' : 'practice');
    return;
  }
  const gained = xpFor(run, fight);
  run = settled!;
  if (run.status === 'cleared') {
    // Back to the ship, through its airlock.
    const [now, aboard] = [run, !!home && !isWon(run)];
    busy = true;
    $('app').classList.toggle('dark', aboard);
    try {
      await view.walkOut();
    } finally {
      busy = false;
      $('app').classList.remove('dark');
    }
    returning = aboard;
    if (run === now) showCleared(now);
    returning = false;
    return;
  }
  const healed = run.players[0]!.hp - me(fight).hp;
  const next = enterRoom(run);
  const tile = me(fight);
  const door = fight.exits.findIndex((e) => e.tiles.some((t) => t.x === tile.x && t.y === tile.y));
  await begin(next, Math.max(0, door));
  if (gained) view.floatText(ME, `${fight.enemies.length ? 'Slipped past, ' : ''}+${gained} XP`, '#ffd166');
  if (healed > 0) setTimeout(() => state === next && view.floatText(ME, `+${healed}`, '#8fe07a'), 900);
}

function goDown(fight: FightState) {
  const lasted = `You lasted ${count(fight.round, 'round', 'rounds')}.`;
  if (!run) {
    showPanel('You went down', lasted, test ? 'test' : 'practice');
    return;
  }
  const spared = run.lives === settled!.lives;
  run = settled!;
  if (run.status === 'over' && run.extra) {
    const { mode, done } = run.extra;
    const best = stat(saved.profile.tally, mode as 'endless' | 'rush');
    const got = mode === 'rush' ? count(done, 'boss', 'bosses') : count(done, 'room', 'rooms');
    showPanel(mode === 'rush' ? `Boss rush: ${got} beaten` : `Endless: ${got} cleared`, `${done && done >= best ? 'Your best yet.' : `Your best is ${best}.`} You beat every world, and nothing takes that away. This was only for fun.`, 'over', run.tally);
  } else if (run.status === 'over') showPanel('Run over', `You reached ${run.room < ROOMS ? `room ${run.room + 1} of ${ROOMS}` : `the ${bossName(run)}`} in world ${run.level ?? 1}, the ${WORLDS[run.world ?? 'station'].name}. This run earned you ${run.earned ?? 0} XP, and you have ${xpOf(saved.profile)} to spend.`, 'over', run.tally);
  else if (run.beaten) showPanel('Won, but only just', `The last enemy is down, and so were you. ${spared ? 'That was your last life, but a win is a win, so you keep it.' : `You have ${count(run.lives, 'life', 'lives')} left.`} The room stays clear, so walk to the exit. Anything dropped on the floor is gone.`, 'retry');
  else showPanel('You went down', `${lasted} You have ${count(run.lives, 'life', 'lives')} left. The room starts again, and you go in with ${run.players[0]!.hp} health.`, 'retry');
}

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Its name without `The`, as some have it already. */
const bossName = (now: Run) => bossInfo(bossOf(now)).name.replace(/^The /, '');

/** The room's name, which stays long enough to read and remember. */
function showTitle(now: Run) {
  const { room, path, world = 'station', level = 1, extra } = now;
  if (extra?.mode === 'pick') return showBanner('For fun', 'Two doors, two ways to go on');
  if (extra && bossHere(now) && bossOf(now) === 'claude') return showBanner(`${extra.mode === 'rush' ? 'Boss' : 'Room'} ${extra.done + 1}`, 'Claude says hello');
  if (extra) return showBanner(extra.mode === 'rush' ? `Boss ${extra.done + 1}` : `Room ${extra.done + 1}`, extra.mode === 'rush' ? bossInfo(bossOf(now)).name : bossHere(now) ? 'Boss room' : roomName(world, path[room]!), true);
  if (!room && level > 1) showBanner(`World ${level}`, WORLDS[world].name, true);
  else if (room < ROOMS) showBanner(`Room ${room + 1}`, roomName(world, path[room]!), true);
  else showBanner('Boss', bossName(now), true);
}

/** What each boss does differently once it is badly hurt. */
const PHASES: Record<BossKind, string> = {
  queen: 'The Hive Queen is furious',
  commander: 'The Commander draws his sabre',
  warden: 'The Warden has had enough',
  twin: 'The last twin wants revenge',
  foreman: 'The Foreman has lost his temper',
  captain: 'The Captain wants all guns firing',
  headliner: 'The Headliner turns it up',
  root: 'Old Mother Root is not amused',
  claude: 'Claude has no second phase',
};

function showPhase(id: string) {
  const kind = state?.enemies.find((e) => e.id === id)?.kind;
  if (!kind || !isBoss(kind)) return;
  showBanner('Phase 2', PHASES[kind]);
  $('banner').classList.add('phase');
  const red = $('fury');
  red.hidden = false;
  red.getAnimations().forEach((a) => (a.currentTime = 0));
}

function showBanner(strong: string, rest: string, title = false) {
  const banner = $('banner');
  banner.classList.remove('phase');
  banner.classList.toggle('title', title);
  const b = document.createElement('b');
  b.textContent = strong;
  banner.replaceChildren(b, ` ${rest}`);
  banner.hidden = false;
  banner.getAnimations({ subtree: true }).forEach((a) => (a.currentTime = 0));
}

function select(id: string | null) {
  selected = id;
  const box = $('target');
  const enemy = state && targets(state).find((e) => e.id === id);
  if (!state || !enemy) {
    selected = null;
    box.hidden = true;
    paint();
    return;
  }
  const mine = isBarrel(enemy) && caught(state, enemy, me(state));
  const under = !isBarrel(enemy) && enemy.burrowed === true;
  $('target-name').textContent = isBarrel(enemy) ? `${barrelName(look.world, enemy.leaves)}${spills(enemy) ? `, leaves ${enemy.leaves}` : ''}.${mine ? ' You are too close!' : ' Damages everyone on the red tiles.'}` : `${visor ? `${enemy.number}. ` : ''}${enemy.name}, ${under ? 'under the ground. Only grenades reach it, and fire barrels force it up.' : `${enemy.hp} health`}`;
  const you = me(state);
  const free = quickStab(you) && state.status === 'fighting' ? ', free' : '';
  const names = [['sword', MELEE_NAMES[you.melee], isBarrel(enemy) ? '' : you.melee === 'axe' ? ' to all around' : free], ['gun', GUN_NAMES[you.gun], you.gun === 'shotgun' && !isBarrel(enemy) ? ' in a cone' : '']] as const;
  for (const [weapon, name, extra] of names) {
    const b = button(`use-${weapon}`);
    const p = previewAttack(state, me(state), enemy, weapon);
    b.disabled = !p.ok;
    b.hidden = under;
    const key = document.createElement('kbd');
    key.textContent = weapon === 'sword' ? '1' : '2';
    b.replaceChildren(p.ok ? `${name}: ${p.damage}${p.cover ? ' (in cover)' : extra || ' damage'}` : `${name}: ${p.reason.toLowerCase()}`, key);
  }
  const shove = button('use-shove');
  shove.hidden = isBarrel(enemy) || under;
  const why = isBarrel(enemy) ? null : cannotShove(state, me(state), enemy);
  shove.disabled = why !== null;
  const key = document.createElement('kbd');
  key.textContent = '3';
  shove.replaceChildren(why ? `Shove: ${why.toLowerCase()}` : 'Shove back', key);
  // Walking onto one takes a second press, so that nobody does by accident what was meant as an attack.
  const onto = button('use-walk');
  onto.hidden = !under;
  onto.disabled = !under || !canReach(enemy);
  const four = document.createElement('kbd');
  four.textContent = '4';
  onto.replaceChildren(onto.disabled ? 'Too far to walk onto' : 'Walk onto it', four);
  box.hidden = false;
  placeTarget(enemy);
  paint();
}

/** Puts the attack box beside the enemy, kept inside the stage. */
function placeTarget(enemy: Target | undefined = state ? targets(state).find((e) => e.id === selected) : undefined) {
  if (!enemy) return;
  const box = $('target');
  const stage = $('stage');
  const p = view.toScreen(enemy.x, enemy.y, 0.5);
  // Beside a barrel, clear of the tiles it would hit.
  const gap = isBarrel(enemy) ? Math.abs(view.toScreen(enemy.x + (view.turned ? 0 : 1.6), enemy.y + (view.turned ? 1.6 : 0), 0).x - p.x) : 64;
  const [top, , bottom] = view.insets;
  const y = Math.max(top + 4, Math.min(p.y - box.offsetHeight / 2, stage.clientHeight - bottom - box.offsetHeight - 4));
  // Whichever side hides fewer of the others, and the right if it makes no difference.
  const others = targets(state!).filter((t) => t !== enemy).map((t) => view.toScreen(t.x, t.y, 0.5));
  const hides = (x: number) => others.filter((o) => o.x > x - 20 && o.x < x + box.offsetWidth + 20 && o.y > y - 20 && o.y < y + box.offsetHeight + 20).length;
  const fits = [p.x + gap, p.x - gap - box.offsetWidth].filter((x) => x >= 4 && x + box.offsetWidth <= stage.clientWidth - 4);
  const x = fits.sort((a, b) => hides(a) - hides(b))[0] ?? Math.max(4, Math.min(p.x + gap, stage.clientWidth - box.offsetWidth - 4));
  box.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
}

const BARRELS = {
  fire: 'fire, which sets people alight',
  ice: 'ice, which is slow to cross',
  water: 'water, which puts out fire',
  acid: 'acid, which damages anyone who steps in it',
  sand: 'quicksand, which is slow to cross and pulls everyone in it towards its middle',
};
/** Nothing burns once the room is clear. */
const spills = (b: Barrel) => b.leaves !== 'fire' || state?.status !== 'exploring';
const describeBarrel = (b: Barrel) =>
  `${barrelName(look.world, b.leaves)}: explodes when hit, and damages everyone on the red tiles.${spills(b) ? ` Leaves ${BARRELS[b.leaves]}.` : ''}${b.leaves === 'fire' ? ' Breaks crates beside it.' : ''}`;
const describeReach = (e: Enemy) =>
  `${e.kind === 'brute' ? `${e.name} can smash the tiles beside him, or charge in a line.` : e.kind === 'crawler' || e.kind === 'trooper' ? `${e.name} can hit purple tiles` : `${e.name}: ${ABOUT[e.kind]}`}${slow(e) && !e.windup && !strikesNow(state!, e).includes(1) ? ' It has to get ready first, and red tiles then show where.' : ''}`;

/** Steps to each door, or Infinity for those more than one move away. */
const doorSteps = (s: FightState) => s.exits.map((e) => (doorsOpen(s) ? (pathToExit(s, me(s), e)?.length ?? Infinity) : Infinity));
/** The door in reach that is closest, or -1 if there is none, or two just as close. */
function nearestDoor(s: FightState): number {
  const steps = doorSteps(s);
  const least = Math.min(...steps);
  return least === Infinity || steps.filter((n) => n === least).length > 1 ? -1 : steps.indexOf(least);
}
const bestIn = (mode: 'endless' | 'rush') => {
  const best = stat(saved.profile.tally, mode);
  return best ? `Your best: ${best}` : 'Not tried yet';
};
/** Never says what a sign led to before: remembering that is up to the player. */
const describeDoor = (i: number) => {
  if (state && locked(state)) return 'The door is locked';
  if (state?.status === 'fighting') return 'Slip out unseen. No XP for anyone still alive';
  const sign = state?.exits[i]?.sign;
  if (sign === undefined) return state && state.exits.length > 1 ? 'Ordinary door: more of the usual' : run && run.room === lastRoom(run) - 1 && !run.extra ? 'Something big is behind this door' : 'The way out';
  if (sign === EXTRA_SIGNS.endless) return `Endless: room after room, any enemy from any world. ${bestIn('endless')}`;
  if (sign === EXTRA_SIGNS.rush) return `Boss rush: one boss after another. ${bestIn('rush')}`;
  return `${SIGNS[sign]!.name} door: something special, good or bad`;
};

const PRESS = matchMedia('(hover: none)').matches ? 'Tap' : 'Click';
const restingHint = () => {
  if (state && locked(state)) return told ? `Stand on the gold tile, ${TOLD[state.puzzle!.kind]} that is lit up` : goalNote;
  if (state?.status === 'exploring') {
    if (run?.extra?.mode === 'pick') return 'Infinity sign: endless rooms. Crowned skull: every boss, again and again';
    const two = state.exits.length > 1;
    const { x, y } = me(state);
    if (state.puzzle?.kind === 'ice' && state.floor.some((f) => f.x === x && f.y === y)) return 'Door open, but the ice is still slippery. Slide back off it to leave';
    if (doorSteps(state).every((n) => n === Infinity)) return two ? 'Walk to a lit passage. The ordinary one, or the one with a sign?' : 'Room clear. Walk to the lit passage to leave';
    return `${PRESS} ${two ? 'a' : 'the'} lit passage to go to the next room`;
  }
  if (throwing) return 'Pick where it lands. It explodes after the enemies have moved.';
  if (aiming) return 'Pick a tile. The first enemy to step into the gold gets shot.';
  if (goalNote) return goalNote;
  if (tip) return tip;
  if (state?.alertedAt === null) return 'Bright eyes give you away. Dim ones might, once they have moved.';
  return state && !me(state).ap ? 'End your turn when you are ready' : '';
};

/** How many actions are left, in words as well as dots. */
function showMoves(left: number) {
  pips('ap', left, PLAYER.ap);
  $('moves').classList.toggle('bonus', bonus);
  $('moves').classList.toggle('none', left === 0);
  const count = left === 0 ? 'No actions left' : left === 1 ? '1 action left' : `${left} actions left`;
  const text = !bonus ? count : left === 1 ? '1 bonus action left' : `${left} actions left (1 bonus)`;
  if ($('moves-text').textContent !== text) $('moves-text').textContent = text;
}

/** What shows above an enemy when it is not being pointed at. */
function showCondition(s: FightState, id: string) {
  const e = s.enemies.find((u) => u.id === id);
  if (!e) return;
  const calm = unaware(s, e);
  if (!e.stunned) view.resume.delete(id);
  view.setStatus(id, calm ? 'Unaware' : [e.stunned && 'Stunned', e.asleep && 'Asleep', e.exposed && 'Guard down', e.guarded && 'Protected', e.open !== undefined && 'Heart open', e.burrowed && 'Underground', e.inside && 'Hiding', e.down && (e.down === 1 ? 'Gets up next turn' : 'In pieces'), e.angry && (isBoss(e.kind) ? 'Phase 2' : e.kind === 'statue' ? 'Awake' : 'Angry'), e.holding && 'Holding on', e.burning && 'On fire'].filter(Boolean).join(', '), calm);
}

const orderChip = (id: string) => [...$('order').children].find((c): c is HTMLElement => c instanceof HTMLElement && c.dataset.id === id);

/** The turn order: you, then every enemy still standing, in the order they act. */
function showOrder(s: FightState) {
  if (visor) {
    visor.order(s, $('order'));
    showActing(s.status === 'fighting' ? ME : '');
    $('order').classList.toggle('idle', s.status !== 'fighting');
    return;
  }
  const chip = (id: string, kind: string, text: string, name: string) => {
    const el = document.createElement('li');
    el.dataset.id = id;
    el.className = `tag ${kind}`;
    el.textContent = text;
    el.title = name;
    // A screen reader hears the name as well as the number.
    const spoken = document.createElement('span');
    spoken.className = 'spoken';
    spoken.textContent = ` ${name}`;
    if (name !== text) el.append(spoken);
    return el;
  };
  $('order').replaceChildren(
    ...s.players.map((p) => chip(p.id, 'player', p.name, p.name)),
    ...s.enemies.map((e) => chip(e.id, e.kind, String(e.number), e.name)),
  );
  if (s.status === 'fighting') showActing(ME);
  $('order').classList.toggle('idle', s.status !== 'fighting');
}

function showActing(id: string) {
  visor?.acting(id);
  for (const c of $('order').children) {
    const acting = c instanceof HTMLElement && c.dataset.id === id;
    c.classList.toggle('acting', acting);
    if (acting) c.setAttribute('aria-current', 'true');
    else c.removeAttribute('aria-current');
  }
}

function paint(s = state) {
  if (!s) return;
  const target = targets(s).find((e) => e.id === selected);
  const at = (i: number) => ({ x: i % GRID_W, y: Math.floor(i / GRID_W) });
  const lit = target ? tileIndex(target.x, target.y) : busy ? -1 : aiming ? (aimTile ? tileIndex(aimTile.x, aimTile.y) : -1) : cursor >= 0 ? cursor : hover;
  // Pointing at a tile shows what you could hit from there, choosing an enemy shows what you can hit from
  // here, and pointing at an enemy shows what it could hit.
  const under = target || aiming ? undefined : listed ? s.enemies.find((e) => e.id === listed) : solid(s).find((e) => tileIndex(e.x, e.y) === lit);
  const pointed = under && !isBarrel(under) ? under : undefined;
  // What it is ready for is red already, and what it still has to get ready for will be.
  const now = pointed && strikesNow(s, pointed);
  for (const t of pointed?.windup ?? []) now![tileIndex(t.x, t.y)] = 0;
  const barrel = [target, under].find((t) => t && isBarrel(t)) as Barrel | undefined;
  // Where the player is ready to fire. While choosing, everything in range shows until a tile is pointed at.
  const facing = aiming ? aimTile && heading(me(s), aimTile) : me(s).aiming;
  const { range } = gunOf(me(s));
  const watched = new Set((facing && !throwing ? cone(s, me(s), facing, range) : []).map((t) => tileIndex(t.x, t.y)));
  const shown = (target && !isBarrel(target) ? target.id : undefined) ?? (pointed && !busy ? pointed.id : '');
  if (shown !== named) {
    showCondition(s, named);
    const name = s.enemies.find((e) => e.id === shown)?.name ?? '';
    // The new screen says who it is in a box of its own, and the mark over its head stays.
    if (!visor) view.setStatus(shown, name && s.enemies.some((e) => e.id === shown && unaware(s, e)) ? `${name}, unaware` : name);
    named = shown;
  }
  visor?.point(target ? '' : shown);
  // Where the player would be noticed, straight away or once the enemies have moved.
  const eyes = new Map<number, 'now' | 'soon'>();
  if (s.status === 'fighting' && s.enemies.some((e) => unaware(s, e))) {
    const [now, soon] = [noticed(s, me(s)), risky(s, me(s))];
    const walls = cratesOnly(s);
    for (let i = 0; i < now.length; i++) {
      if (walls[i] || targets(s).some((t) => tileIndex(t.x, t.y) === i)) continue;
      // Some tiles look safe, but can only be reached by being noticed on the way.
      if (now[i] || (canReach(at(i)) && careful?.[i] === UNREACHED)) eyes.set(i, 'now');
      else if (soon[i]) eyes.set(i, 'soon');
    }
  }
  view.setEyes(eyes);
  const spot = spotAt(lit);
  const open = ground(s);
  const from = target ? me(s) : aiming ? null : lit >= 0 && s.enemies.length && (canReach(at(lit)) || isHere(at(lit))) ? at(lit) : null;
  const piece = busy ? undefined : pieces(s).find((c) => tileIndex(c.x, c.y) === lit);
  const stuck = piece && cannotUse(s, piece);
  // Where a crate would go.
  const to = piece?.loose && !stuck ? tileIndex(2 * piece.x - me(s).x, 2 * piece.y - me(s).y) : -1;
  /** Lamps that would change, and tiles that can be slid or stepped to. */
  const steps = new Set(busy || over(s) ? [] : (piece?.lamp !== undefined ? s.crates.filter((c) => c.lamp !== undefined && wired(piece, c)) : landings(s).filter((t) => !canReach(t))).map((t) => tileIndex(t.x, t.y)));
  if (!busy && !over(s)) hint(piece ? (stuck ?? (piece.loose ? 'Push it away from you' : piece.mirror ? 'Turn this mirror' : 'Press it to switch every lamp marked')) : steps.has(lit) ? (s.puzzle!.kind === 'ice' ? 'Slide to here' : 'Step on it') : spot ? describeDoor(spot.door) : barrel ? describeBarrel(barrel) : pointed ? describeReach(pointed) : restingHint());
  const usable = doorSteps(s).map((n) => n < Infinity);
  const walking = !!reach && !target && !under && !aiming;
  const into = s.exits.map((e) => (walking ? intoPassage(s, me(s), e) : []));
  // Like the floor of the room, a passage lights up under the pointer only where it can be walked to. The keyboard's place always shows.
  const shows = spot && (cursor >= 0 || spot.deep < (into[spot.door]![spot.row] ?? 0));
  view.paintDoors(doorsOpen(s), usable, into, shows ? spot : null);
  view.paint(
    (i) => walking && canReach(at(i)),
    (i) =>
      now ? (now[i] ? 'threat' : null)
      : barrel ? (caught(s, barrel, at(i)) ? 'blast' : null)
      : told && i === tileIndex(told.stand.x, told.stand.y) ? 'gun'
      : told && i === tileIndex(told.at.x, told.at.y) ? 'aim'
      : (watched.has(i) && !from) || i === to || steps.has(i) ? 'aim'
      : throwing ? (aimTile && cannotThrow(s, me(s), aimTile) === null ? (inBang(aimTile, at(i)) ? 'blast' : null) : cannotThrow(s, me(s), at(i)) === null && i % GRID_W < s.w && i < s.h * GRID_W ? 'gun' : null)
      : aiming ? (!aimTile && distance(me(s), at(i)) > 0 && distance(me(s), at(i)) <= range && sees(s, me(s), at(i)) ? 'gun' : null)
      : !from ? null
      : strikes(open, from, at(i)) || lunges(s, me(s), at(i), from) ? 'sword'
      : distance(from, at(i)) <= range && sees(s, from, at(i)) ? 'gun'
      : null,
    // About to be hit: by a brute, or by a grenade that is lying there.
    [...s.enemies.flatMap((e) => e.windup ?? []), ...bangs(s)],
    lit,
  );
}

/** Tiles that a grenade or a lit barrel is about to blow up. */
const bangs = (s: FightState) => [...s.grenades, ...s.barrels.filter((b) => b.fuse === 1)].flatMap((g) => Array.from({ length: DOOR }, (_, i): Vec => ({ x: i % GRID_W, y: Math.floor(i / GRID_W) })).filter((t) => t.x < s.w && t.y < s.h && inBang(g, t)));

/** Brings every part of the screen in line with the current state. */
function refresh() {
  if (!state) return;
  const p = me(state);
  const live = state.status === 'fighting';
  const exploring = state.status === 'exploring';
  const shut = locked(state);
  reach = exploring || (live && p.ap > 0) ? moveField(state, p) : null;

  careful = reach && carefulField(state, p);
  $('turn').classList.toggle('unnoticed', live && state.alertedAt === null);

  visor?.refresh(state);
  showHealth(p.hp);
  view.setMedCells(state.pickups);
  view.setHealth(ME, p.hp / p.maxHp);
  showMoves(p.ap);
  const { clip } = gunOf(p);
  pips('ammo', p.ammo, clip);
  $('turn').textContent = live ? (state.alertedAt === null ? 'Unnoticed, your turn' : `Round ${state.round}, your turn`) : !exploring ? '' : !state.puzzle ? 'Room clear' : shut ? 'Door locked' : 'Door open';
  $('actions').classList.toggle('puzzle', shut);
  button('undo').firstChild!.textContent = shut ? 'Undo' : 'Undo move';
  button('reload').firstChild!.textContent = shut ? 'Reset room' : 'Reload';
  button('undo').disabled = shut ? !state.puzzle!.log.length : !live || !state.undo.length;
  button('reload').disabled = shut ? !canReset(state) : !live || p.ap < 1 || p.ammo >= clip;
  button('defend').disabled = !live || p.ap < 1 || p.defending;
  button('aim').disabled = !live || p.ammo < 1 || (p.ap < 1 && !p.aiming);
  // Whoever has bought no hints, or used them up, gets free ones after enough tries.
  const wait = state.puzzle ? untilFree(state.puzzle) : 0;
  button('hint-ask').hidden = !shut;
  button('hint-ask').textContent = !wait ? 'Free hint' : p.hints ? `Hint (${p.hints})` : `Hint in ${wait}`;
  button('hint-ask').title = !wait || p.hints ? '' : `Free hints after ${wait} more ${wait === 1 ? 'step' : 'steps'}`;
  button('hint-ask').disabled = !p.hints && wait > 0;
  // Bought ones, and those from the pouch. The button stays when they are used up.
  const carries = p.grenades > 0 || p.stats.grenades > 0 || (test ? setup.grenades : (run?.players[0]?.grenades ?? 0)) > 0;
  button('throw').hidden = !carries;
  $('actions').classList.toggle('carries', carries);
  button('throw').firstChild!.textContent = `Grenade (${p.grenades})`;
  button('throw').disabled = !live || p.ap < 1 || !p.grenades;
  const door = nearestDoor(state);
  const sign = state.exits[door]?.sign;
  button('end').disabled = !live && door < 0;
  $('end-label').textContent = !exploring ? 'End turn' : shut ? 'Locked' : sign === undefined ? 'Leave room' : `Leave: ${SIGNS[sign]!.name}`;
  state.exits.forEach((e, i) => view.setSign(i, e.sign === undefined ? null : SIGNS[e.sign]!));
  showGoal(state.goal);
  // Actions mean nothing once the room is clear.
  $('moves').classList.toggle('idle', !live);
  // End turn stands out only when it is the thing to do.
  button('end').classList.toggle('primary', exploring || p.ap < 1);
  button('quit').disabled = false;
  // It costs nothing, so it is no way round the price of starting a puzzle over.
  button('restart').disabled = button('restart').hidden = !!run && !test && shut;

  showOrder(state);
  for (const e of state.enemies) {
    if (visor || e.id !== named) showCondition(state, e.id);
    view.setMood(e.id, unaware(state, e) ? 'unaware' : e.burning ? 'burning' : 'normal');
  }
  view.setMood(ME, p.burning ? 'burning' : 'normal');
  if (!p.aiming) endStance(view, ME);
  view.settle();
  $('room').textContent = run ? placeText(run) : test ? 'Testing' : 'Practice';
  $('lives').hidden = !run;
  if (run) pips('lives', run.lives, LIVES);
  if (over(state)) hint('');
  view.setStatus(ME, [p.dazed && 'Stunned', p.held && 'Held', p.marked && 'Marked', p.burning && 'On fire', p.aiming && 'Aiming', p.defending && 'Defending'].filter(Boolean).join(', '));
  paint();
}

function showHealth(hp: number) {
  const max = state ? me(state).maxHp : PLAYER.hp;
  // Armour comes on top, and is back in every room.
  const plates = state ? me(state).plates : 0;
  $('hp-text').textContent = `${hp}/${max}${plates ? ` +${plates}` : ''}`;
  $('hp-fill').style.transform = `scaleX(${hp / max})`;
  visor?.gauge(hp, max, plates);
}

function showGoal(goal: Goal | null) {
  const el = $('goal');
  el.hidden = !goal;
  el.className = goal?.status ?? 'none';
  const text = goal ? `${goal.status === 'won' ? '★' : '☆'} ${goalText(goal)}` : '';
  if (el.textContent === text) return;
  el.textContent = text;
  if (goal) el.setAttribute('aria-label', `Bonus goal ${{ open: '', won: 'reached', failed: 'missed' }[goal.status]}: ${goalText(goal)}`);
}

function pips(id: string, on: number, total: number) {
  const el = $(id);
  while (el.childElementCount < total) el.append(document.createElement('i'));
  while (el.childElementCount > total) el.lastElementChild!.remove();
  [...el.children].forEach((c, i) => c.classList.toggle('on', i < on));
  el.setAttribute('role', 'img');
  el.setAttribute('aria-label', `${on} of ${total}`);
  if (id === 'ammo') visor?.shots(on, total);
}

function hint(text: string) {
  // Setting the same text again would make a screen reader repeat it.
  if ($('hint').textContent !== text) $('hint').textContent = text;
}

/** `kind` decides what the buttons offer. */
function showPanel(title: string, text: string, kind: 'menu' | 'practice' | 'retry' | 'over' | 'test' | 'cleared' | 'won', tally?: Tally) {
  // Between fights you are aboard. Every other panel belongs to the room behind it.
  if (home && (kind === 'menu' || kind === 'cleared')) return aboard(kind === 'cleared' ? title : '', text);
  ashore();
  select(null);
  $('panel-title').textContent = title;
  $('panel-text').textContent = text;
  $('howto').hidden = kind !== 'menu';
  $('report').replaceChildren(...(tally ? runReport(tally, kind === 'over') : []));
  $('report').hidden = !tally;
  $('panel').classList.toggle('won', kind === 'won');
  $('stats').hidden = true;
  button('play-stats').hidden = !(kind === 'menu' || kind === 'over' || kind === 'won') || !saved.profile.tally;
  button('play-run').textContent = kind === 'retry' ? (run?.beaten ? 'Carry on' : 'Try again') : kind === 'won' ? 'On to the extras' : kind === 'cleared' ? (saved.run?.extra ? 'Next round' : 'Next world') : kind === 'menu' && saved.run ? 'Carry on' : kind === 'test' ? 'Fight again' : kind === 'over' ? 'New run' : 'Start a run';
  $('panel').hidden = false;
  $('shop').hidden = true;
  // What a player carries is settled when they enter a world.
  const free = kind === 'over' || kind === 'cleared' || kind === 'won' || (kind === 'menu' && !saved.run);
  button('play-shop').hidden = !free || !saved.profile.earned;
  button('play-shop').textContent = `Shop: ${xpOf(saved.profile)} XP`;
  button('play-quit').hidden = !((kind === 'menu' || kind === 'cleared' || kind === 'won') && saved.run);
  button('play-quit').textContent = kind === 'won' ? 'Finish here' : 'End this run';
  button('play-quit').classList.remove('sure');
  $('progress').hidden = kind !== 'menu';
  $('code').textContent = toCode(saved.profile);
  $('keeps').hidden = keeps;
  button('copy').textContent = 'Copy';
  $('for-testing').hidden = kind !== 'menu';
  button('play-practice').hidden = kind !== 'menu' && kind !== 'practice';
  button('play-testing').hidden = kind !== 'menu' && kind !== 'practice' && kind !== 'test';
  button('play-testing').textContent = kind === 'test' ? 'Change the setup' : 'Testing area';
  $('overlay').hidden = false;
  view.covered = true;
  $('app').inert = true;
  // Inside another page, that is not allowed before the first press.
  if (self === top || navigator.userActivation?.hasBeenActive) button('play-run').focus({ preventScroll: true });
}

// Lets the automated playtest find tiles on screen. Not included in normal builds.
if (import.meta.env.MODE === 'e2e') {
  const { botPlan } = await import('../tests/bot');
  const { nextStep } = await import('../tests/solver');
  const { SCENES } = await import('../animations/scenes');
  Object.assign(window, {
    ACTS: acts.MOVES,
    WAY: (a: PlaceId, b: PlaceId) => wayTo(placeOf(a), b),
    __game: {
      get state() {
        return state;
      },
      get busy() {
        return busy;
      },
      /** Who is not standing where the rules say, or is still in the middle of something. */
      get astray() {
        return [...state!.players, ...state!.enemies].filter((o) => {
          const u = view.units.get(o.id);
          return !u || Math.hypot(u.body.position.x - o.x - 0.5, u.body.position.z - o.y - 0.5) > 0.02;
        }).map((o) => o.id);
      },
      get stats() {
        return view.stats;
      },
      get run() {
        return run;
      },
      redraw: () => {
        view.load(state!, look);
        refresh();
      },
      practise: startPractice,
      hurry: (times: number) => (view.speed = times),
      rough: () => view.rough(),
      rest: (ms: number) => (view.rest = ms),
      get view() {
        return view;
      },
      get ship() {
        return ship;
      },
      acts,
      get home() {
        return home;
      },
      visit: (room: number, seed: number, kind: RoomKind = 'plain', world?: WorldId) => {
        closeTesting();
        run = { ...startRun(seed, [{ id: ME, name: 'You' }], undefined, world), room, path: [...Array<RoomKind>(room).fill('plain'), kind] };
        begin(enterRoom(run));
      },
      /** Shows a world's testing area. */
      world: (world: WorldId) => {
        openTesting();
        $(`world-${Object.keys(THEMES).indexOf(world)}`).click();
      },
      /** A fight against these, in their own world. */
      foes: (world: WorldId, kinds: EnemyKind[], boss?: BossKind) => {
        closeTesting();
        run = null;
        look = lookFor(world, 1, 1, 'plain');
        begin(makeTest('plain', kinds, 3, { id: ME, name: 'You' }, { world, ...(boss && { boss }) }));
      },
      /** Sets up one of the scenes that the testing area plays. What this returns plays it, for pictures of every pose. */
      act: (id: string) => {
        closeTesting();
        run = null;
        const s = SCENES[id]!();
        look = s.look;
        void begin(s.state);
        return () => playEvents(view, s.events, s.state.pickups, new Map([...s.state.players, ...s.state.enemies].map((u) => [u.id, u.maxHp])), { hit() {}, turn() {}, mark() {}, bonus() {}, snap() {}, goal() {}, phase() {} });
      },
      tour: () => tour,
      sounding,
      /** As if the room had been entered just now. */
      arrive: () => (enteredAt = performance.now()),
      /** Out through this door, whatever is still going on in here. */
      leave: (door = 0) => {
        run = nextRoom(run!, { ...state!, status: 'left', players: state!.players.map((p) => ({ ...p, leaving: state!.exits[door]!.id })) });
        return begin(enterRoom(run), door);
      },
      /** Everyone beaten, and out through this door as in a real game. */
      win: (door = 0) => {
        const { x, y } = state!.exits[door]!.tiles[0]!;
        state = { ...state!, status: 'left', enemies: [], players: state!.players.map((p) => ({ ...p, x, y, leaving: state!.exits[door]!.id })) };
        settled = nextRoom(run!, state);
        return moveOn(state);
      },
      /** From this room into another just like it. */
      travel: () => begin(structuredClone(state!), 0),
      /** Shows made-up events. */
      play: (events: GameEvent[]) => void playEvents(view, events, [], new Map(), { hit() {}, mark() {}, turn() {}, bonus() {}, snap() {}, goal() {}, phase: showPhase }),
      /** The room on screen again, in another look. */
      scene: (world: WorldId, floor: number, wall: number, light: number) => {
        closeTesting();
        run = null;
        look = { world, floor, wall, light };
        begin(makeTest('store', ['crawler', 'trooper', 'brute', 'crawler'], 5, { id: ME, name: 'You' }));
      },
      plan: () => botPlan(state!, ME).actions,
      /** The next thing to do in a puzzle room. */
      nextStep: () => nextStep(state!),
      /** Somewhere to slide to. */
      slide: () => landings(state!)[0],
      /** What is behind each door. */
      behind: () => behind(run!.seed, run!.room),
      /** Next tile on the way to the first door. */
      towardsDoor: () => {
        const [door] = state!.exits[0]!.tiles;
        const walks = distanceField(door!, cratesOnly(state!));
        let best = -1;
        reach!.forEach((steps, i) => {
          if (steps > 0 && steps !== UNREACHED && walks[i]! < (walks[best] ?? UNREACHED)) best = i;
        });
        return { x: best % GRID_W, y: Math.floor(best / GRID_W) };
      },
      get turned() {
        return view.turned;
      },
      get signs() {
        return view.signs;
      },
      /** Which target a press would choose. */
      pick: (x: number, y: number) => view.pick(x, y, targets(state!)).enemy?.id,
      at: (x: number, y: number, up = 0) => view.toScreen(x, y, up),
    },
  });
}

// Last, so that everything above is ready to use.
try {
  const moves = trying() ? picked() : CHOSEN;
  // With joints whether they are used or not, because the testing area can play everything.
  prepare(picked());
  flow.overlap = true;
  view = new View($<HTMLCanvasElement>('view'), $('labels'));
  view.voice = hum;
  view.moves = moves;
  if (newScreen()) view.over = visor = new Visor($('app'), view, ME);
  theatre = new Theatre(view, $('stage'), () => tour.clear());
  tour = new Tour(view, $('view'), (name, star) => {
    $('tour').hidden = false;
    $('tour-text').textContent = name || 'Drag to turn, scroll or pinch to zoom, press anything for a close look';
    button('tour-back').hidden = !name;
    if (!name || !state) return;
    if (star && theatre.open($('testing-panel'), name, starOf(star, setup, state, view), settle(setup.look), () => openTab('moves'))) setTab('moves');
    else showChoices();
  });
  // The playtest runs on machines without a graphics card.
  if (import.meta.env.MODE === 'e2e' && 'rough' in window) {
    view.rough();
    view.rest = 4000;
  }
  init();
} catch (error) {
  console.error(error);
  $('panel-title').textContent = 'This browser cannot run the game';
  $('panel-text').textContent = 'The game needs WebGL 2. Try updating your browser, or turning on graphics acceleration in its settings.';
  $('howto').hidden = true;
  document.querySelector<HTMLElement>('.choices')!.hidden = true;
}
