/** Every attack with its versions. The first of each is how it is now. Only for the page in `animations/`: the game itself uses `chosen.ts`. */
import { hurt } from './hurt';
import { drafts, player } from './player';
import { trooper } from './trooper';
import type { Move, Moves } from './types';

export interface Version {
  name: string;
  /** What is different about it, in a few words. */
  about: string;
  /** Null is how it is now. */
  move: Move | null;
}
export interface Entry {
  id: string;
  name: string;
  /** When it happens, for a player. */
  when: string;
  /** Who and what it stands for, as `playback.ts` asks for it. */
  keys: string[];
  versions: Version[];
}
export interface Group { id: string; name: string; entries: Entry[] }

const NOW: Version = { name: 'As it is now', about: 'To compare with', move: null };
const entry = (id: string, name: string, when: string, keys: string | string[], ...versions: [name: string, about: string, move: Move][]): Entry => ({
  id, name, when, keys: [keys].flat(), versions: [NOW, ...versions.map(([name_, about, move]) => ({ name: name_, about, move }))],
});

const all = (what: string, ...kinds: string[]) => kinds.map((k) => `${k}/${what}`);
const PEOPLE = ['trooper', 'pirate', 'miner', 'stoker', 'thug'];
const BROAD = ['brute', 'yeti', 'hammerer', 'cannoneer', 'bouncer', 'warden', 'foreman'];
const CRAWLING = ['crawler', 'spitter', 'crab', 'burrower', 'beetle', 'cinder'];

export const GROUPS: Group[] = [
  {
    id: 'trooper', name: 'Trooper', entries: [
      entry('trooper-aimed', 'Aimed shot', 'He stands still and shoots.', 'trooper 0/gun',
        ['Into the shoulder', 'Braces, cheek on the stock, holds his breath, fires', trooper.shouldered],
        ['Down on one knee', 'Kneels to steady the rifle, then gets up again', trooper.kneeling],
        ['Heavy rifle', 'Side on and feet wide. The shot shoves him back a step', trooper.heavy]),
      entry('trooper-hip', 'Shot from the hip', 'You hit him in the open, so he comes round your cover and fires on the way.', 'trooper 0/hip',
        ['On the run', 'Crouched, gun at the waist, one shot in full stride', trooper.onTheRun],
        ['Three wild shots', 'Slower, gun low and shaking. The first two miss', trooper.spray],
        ['Sidestep', 'Faces you all the way and steps sideways', trooper.sidestep]),
      entry('trooper-hunter', 'The orange trooper shoots', 'He has a short gun and comes closer than the other one.', 'trooper 1/gun',
        ['Arms out', 'Shoves the gun out at you and fires', trooper.punched],
        ['Two quick shots', 'Leans in and fires twice. The second one hits', trooper.twice]),
      entry('trooper-walk', 'Carrying the gun', 'He walks, then brings the gun up when he stops.', 'trooper 0/walk',
        ['Muzzle down', 'Gun low across the body, then up to the shoulder', trooper.lowReady],
        ['Across the chest', 'Muzzle up while he jogs, then swings it down onto you', trooper.acrossChest]),
    ],
  },
  {
    id: 'blades', name: 'You: blades and hands', entries: [
      entry('sword', 'Sword', 'You hit somebody next to you.', 'player/sword',
        ['Down from the shoulder', 'A step in and a full cut across the body', player.shoulderCut],
        ['Run through', 'A low lunge. The blade stays in, turns, and comes out', player.runThrough],
        ['Rising cut', 'Coiled low, then up from hip to shoulder', player.risingCut]),
      entry('dagger', 'Dagger', 'You hit somebody next to you.', 'player/dagger',
        ['Under the ribs', 'Right up close, in low and driven upwards', player.gutStab],
        ['From above', 'Raised high and brought down point first', player.fromAbove],
        ['Two slashes', 'One each way, quick', player.twoSlashes]),
      entry('axe', 'Battle axe', 'It hits everyone next to you.', 'player/axe',
        ['Wide hew', 'Wound up from the hips, and it drags the arm on after', player.hew],
        ['Overhead', 'Down through them and into the floor', player.splitting],
        ['There and back', 'Across with the edge, back with the spike', player.thereAndBack]),
      entry('shove', 'Shove', 'You push somebody away.', 'player/shove',
        ['Shoulder charge', 'Drops low and rams them', player.shoulder],
        ['Boot', 'Knee up, then a straight kick', player.boot]),
      entry('grenade', 'Grenade throw', 'The grenade leaves the hand instead of the belt.', 'player/grenade',
        ['Overarm', 'Leans back and throws with the whole body', player.overarm],
        ['Underarm', 'A low swing up', player.underarm]),
    ],
  },
  {
    id: 'guns', name: 'You: guns', entries: [
      entry('handgun', 'Handgun', 'You shoot somebody.', 'player/handgun',
        ['Arm straight out', 'Side on, like a duel', player.duel],
        ['Resting on the blade arm', 'Wrists crossed, square on, steady', player.crossed],
        ['From the hip', 'Low, wide and quick', player.quickDraw]),
      entry('shotgun', 'Shotgun', 'You shoot somebody.', 'player/shotgun',
        ['It kicks back', 'Braced at the hip, and still it shoves you back', player.kicksBack],
        ['Loaded with one hand', 'Up to the eye, fires, then jerks it to load the next', player.oneHandPump]),
      entry('ready', 'Ready shot', 'You were ready, and somebody walked into it.', 'player/ready',
        ['Already aiming', 'Fires at once and stays on them', player.waited],
        ['Drops and fires', 'Down low in one jump', player.spin]),
    ],
  },
  {
    id: 'hit', name: 'Being hit', entries: [
      entry('hurt-you', 'You are hurt', 'Somebody hits you.', 'player/hurt',
        ['Flinch', 'A jerk away from it, and back', hurt.flinch],
        ['Stagger', 'Knocked back a step', hurt.stagger]),
      entry('blocked', 'You block it', 'You were defending, or it did nothing.', 'player/blocked',
        ['On the forearms', 'Ducks in behind both arms', hurt.forearms],
        ['Off the shoulder', 'Turns side on and it glances off', hurt.shrugged]),
      entry('hurt-people', 'A person is hurt', 'Troopers, pirates, miners, stokers, thugs and knights.', all('hurt', ...PEOPLE, 'knight', 'armour'),
        ['Flinch', 'A jerk away from it, and back', hurt.flinch],
        ['Stagger', 'Knocked back a step', hurt.stagger]),
      entry('hurt-broad', 'A big one is hurt', 'Brutes, yetis, hammerers, cannoneers, bouncers, the Warden and the Foreman.', all('hurt', ...BROAD),
        ['Hardly notices', 'A twitch, then looks round at you', hurt.hardlyNoticed],
        ['Rocked back', 'One heavy step to stay up', hurt.rocked]),
      entry('hurt-crawling', 'A crawling one is hurt', 'Crawlers, spitters, crabs, diggers, beetles, cinders, the plant and the Hive Queen.', all('hurt', ...CRAWLING, 'wasp', 'drone', 'ghost', 'snapper', 'twin', 'queen', 'commander'),
        ['Recoils', 'Springs back with all legs at once', hurt.recoil],
        ['Legs buckle', 'Goes down on one side, then shakes itself', hurt.buckle]),
      entry('stunned-people', 'A person is stunned', 'You shoved them into something.', all('stunned', 'player', ...PEOPLE, 'knight', 'armour', ...BROAD),
        ['Sways', 'Head loose, does not know which way is up', hurt.sway],
        ['Down on one knee', 'Drops, shakes the head, gets up', hurt.oneKnee]),
      entry('stunned-crawling', 'A crawling one is stunned', 'You shoved it into something.', all('stunned', ...CRAWLING, 'wasp', 'drone', 'ghost', 'snapper', 'twin', 'queen', 'commander'),
        ['Wobbles', 'Every leg wants to go somewhere else', hurt.wobble]),
    ],
  },
  {
    id: 'dying', name: 'Going down', entries: [
      entry('die-you', 'You go down', 'Your health is gone.', 'player/die',
        ['Knees first', 'The legs give, then over sideways', hurt.kneesFirst],
        ['Off your feet', 'Thrown onto your back', hurt.offFeet]),
      entry('die-people', 'A person dies', 'Troopers, pirates, miners, stokers and thugs.', all('die', ...PEOPLE),
        ['Knees first', 'The legs give, then over sideways', hurt.kneesFirst],
        ['Off their feet', 'Thrown onto their back', hurt.offFeet]),
      entry('die-broad', 'A big one dies', 'Brutes, yetis, hammerers, cannoneers, bouncers, the Warden and the Foreman.', all('die', ...BROAD),
        ['Like a tree', 'Stands there, sways, and comes down whole', hurt.tree],
        ['Knees, then face', 'Drops hard, looks up, falls flat', hurt.heavyKnees]),
      entry('die-armour', 'A knight falls apart', 'Knights and walking armour.', all('die', 'knight', 'armour'),
        ['Plates fly', 'Every piece drops on its own', hurt.toPieces],
        ['Into a heap', 'Sinks to the knees, then comes apart', hurt.heap]),
      entry('die-crawling', 'A crawling one dies', 'Crawlers, spitters, crabs, diggers, beetles and cinders.', all('die', ...CRAWLING),
        ['On its back', 'Flips over and the legs fold up', hurt.onItsBack],
        ['Splat', 'Squashed flat, and it bursts', hurt.splat]),
      entry('die-flying', 'A flying one dies', 'Wasps and drones.', all('die', 'wasp', 'drone'),
        ['Spins down', 'Round and round, trailing smoke', hurt.spinDown],
        ['Like a stone', 'Drops, bounces once', hurt.likeAStone]),
      entry('die-ghost', 'A ghost is gone', 'It has nothing to fall down.', 'ghost/die',
        ['Blown thin', 'Stretched out and carried off', hurt.blownThin],
        ['Pulled under', 'Reaching up as it is dragged into the floor', hurt.pulledUnder]),
      entry('die-plant', 'The plant dies', 'The snapper in the jungle.', 'snapper/die',
        ['Withers', 'Wilts until its chin is on the floor', hurt.withers],
        ['Cut down', 'Over sideways, still snapping', hurt.cutDown]),
    ],
  },
  {
    id: 'later', name: 'Weapons not in the game yet', entries: [
      entry('energysword', 'Energy sword', 'Only an idea so far, with a rough model.', 'player/energysword',
        ['Just the wrist', 'It weighs nothing: two quick cuts', drafts.flick],
        ['Burns through', 'One long slice, taking its time', drafts.burnThrough]),
      entry('machinegun', 'Machine gun', 'Only an idea so far, with a rough model.', 'player/machinegun',
        ['Short burst at the hip', 'Five quick ones, and it shakes', drafts.hipBurst],
        ['It climbs', 'At the shoulder. The muzzle goes up with every shot', drafts.climbing]),
      entry('laserrifle', 'Laser rifle', 'Only an idea so far, with a rough model.', 'player/laserrifle',
        ['Line up, then burn', 'A thin line to aim, then the real one', drafts.heldBeam],
        ['Drawn upwards', 'From the feet to the head', drafts.sweepBeam]),
      entry('acidgun', 'Acid gun', 'Only an idea so far, with a rough model.', 'player/acidgun',
        ['One big glob', 'Lobbed in an arc', drafts.glob],
        ['Three squirts', 'Low and flat', drafts.pumped]),
    ],
  },
];
export const ENTRIES = GROUPS.flatMap((g) => g.entries);
/** Turns names into something the game can play: which version of which entry. */
export function pick(choices: Record<string, string>): Moves {
  const moves: Moves = {};
  for (const { id, keys, versions } of ENTRIES) {
    const move = versions.find((v) => v.name === choices[id])?.move;
    if (move) for (const k of keys) moves[k] = move;
  }
  return moves;
}
