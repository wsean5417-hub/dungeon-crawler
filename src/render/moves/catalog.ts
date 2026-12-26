/** Every attack with its versions. The first of each is how it is now. Only for the page in `animations/`: the game itself uses `chosen.ts`. */
import { bosses } from './bosses';
import { foes } from './foes';
import { hurt } from './hurt';
import { drafts, player } from './player';
import { trooper } from './trooper';
import type { Move, Moves } from './types';

export interface Version {
  name: string;
  /** What is different about it, in a few words. */
  about: string;
  /** Null is how it is now. */
  move: Choice | null;
}
/** One, or several that belong together: a blow and what comes before it. Those go by what they are for. */
type Choice = Move | Record<string, Move>;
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
const entry = (id: string, name: string, when: string, keys: string | string[], ...versions: [name: string, about: string, move: Choice][]): Entry => ({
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
    id: 'station', name: 'Crawlers, brutes and spitters', entries: [
      entry('crawler', 'Crawler bites', 'It is next to you.', 'crawler/bite',
        ['Pounce', 'Jumps up at your chest and bites there', foes.pounce],
        ['At the legs', 'Shoots in low, clamps on and tears', foes.legBite]),
      entry('brute-smash', 'Brute smashes', 'It raises its arms on its own turn, and brings them down on the next.', ['brute/windup smash', 'brute/smash'],
        ['Both fists', 'Up over its head and held there, then both into the floor', foes.bothFists],
        ['One great fist', 'Drawn far back, then over the top', foes.oneFist]),
      entry('brute-charge', 'Brute charges', 'You are in a straight line.', 'brute/charge',
        ['Shoulder first', 'Bent low, one shoulder forward, heels dug in at the end', foes.shoulderDown],
        ['On all fours', 'Gallops on its fists like an ape', foes.onAllFours]),
      entry('spitter', 'Spitter spits', 'It can see you.', 'spitter/throw',
        ['Rears back', 'Fills up, then the whole neck comes forward', foes.heave],
        ['Brings it up', 'Retches twice, then a low hard spit', foes.retch]),
    ],
  },
  {
    id: 'pirate', name: 'Pirate Bay', entries: [
      entry('crab', 'Crab pinches', 'It is next to you.', 'crab/bite',
        ['One big claw', 'Raised high and brought down', foes.bigClaw],
        ['Both at once', 'Wide open, shut, and it pulls', foes.clap]),
      entry('boarder-gun', 'Boarder shoots', 'He has one shot.', 'pirate 0/gun',
        ['Like a duel', 'Side on, muzzle at the ceiling, then down onto you', foes.duel('L')],
        ['From the hip', 'Crouched, and it nearly takes his arm off', foes.snap('L')]),
      entry('boarder-knife', 'Boarder stabs', 'He is next to you.', 'pirate 0/sword',
        ['Under the ribs', 'Right up close, in low and driven upwards', player.gutStab],
        ['From above', 'Raised high and brought down point first', player.fromAbove]),
      entry('duellist-gun', 'Duellist shoots', 'He has one shot.', 'pirate 1/gun',
        ['Like a duel', 'Side on, muzzle at the ceiling, then down onto you', foes.duel('R')],
        ['From the hip', 'Crouched, and it nearly takes his arm off', foes.snap('R')]),
      entry('duellist-sword', 'Duellist cuts', 'He is next to you.', 'pirate 1/sword',
        ['Down from the shoulder', 'A step in and a full cut across the body', player.shoulderCut],
        ['Rising cut', 'Coiled low, then up from hip to shoulder', player.risingCut]),
      entry('cannoneer', 'Cannoneer fires', 'He marks where it will land, and fires on his next turn.', ['cannoneer/windup cannonball', 'cannoneer/cannonball'],
        ['Shoved back', 'Feet wide, and the shot pushes him along the floor', foes.braced],
        ['On one knee', 'Kneels and points it at the sky', foes.fromTheKnee]),
      entry('knock', 'A big one knocks you back', 'Cannoneers, yetis and the Warden, when you stand too close.', all('knock', 'cannoneer', 'yeti', 'warden'),
        ['Shoulder', 'Drops low and rams you', foes.barge],
        ['Boot', 'Knee up, then a straight kick', foes.kick]),
    ],
  },
  {
    id: 'mine', name: 'The mine', entries: [
      entry('burrower-burst', 'Digger comes up', 'It was under the floor.', 'burrower/burst',
        ['Breaches', 'Straight up out of the floor, teeth first', foes.breach],
        ['Claws first', 'Two hands on the edge, and it hauls itself out', foes.clawsFirst]),
      entry('burrower-bite', 'Digger claws at you', 'It is next to you.', 'burrower/bite',
        ['Digs at you', 'Three quick ones, left and right', foes.diggingClaws]),
      entry('pickaxe', 'Miner throws the pickaxe', 'He can see you.', 'miner/throw',
        ['Overarm', 'Leans back and throws with the whole body', foes.pickaxeOver],
        ['Round the side', 'Flat and hard', foes.pickaxeSide]),
      entry('dynamite', 'Blaster throws dynamite', 'He lights it on one turn and throws it on the next.', ['miner/windup dynamite', 'miner/dynamite'],
        ['Overarm', 'Held up behind him while it burns', foes.dynamiteOver],
        ['Underarm', 'A high slow toss', foes.dynamiteUnder]),
      entry('yeti', 'Yeti leaps', 'It crouches on one turn and lands on the next.', ['yeti/windup leap', 'yeti/leap'],
        ['Fists first', 'Comes down with both arms', foes.fistsDown],
        ['Feet first', 'Higher, arms out, and stamps', foes.feetFirst]),
    ],
  },
  {
    id: 'castle', name: 'The castle', entries: [
      entry('ghost', 'Ghost grabs you', 'It is next to you.', 'ghost/bite',
        ['Reaches in', 'Both hands into your chest, and pulls', foes.reachesIn],
        ['Rakes', 'One hand, then the other', foes.rakes]),
      entry('sentinel', 'Knight with a sword', 'You are next to him.', 'knight 0/sword',
        ['Down from the shoulder', 'A step in and a full cut across the body', player.shoulderCut],
        ['Run through', 'A low lunge. The blade stays in, turns, and comes out', player.runThrough]),
      entry('lancer', 'Knight with a lance', 'He reaches two tiles.', 'knight 1/sword',
        ['Drives it in', 'From far back, with all his weight', foes.lanceCharge],
        ['Over the top', 'High grip, point down', foes.lanceDown]),
      entry('armour', 'Walking armour swings', 'It raises the sword on one turn and swings on the next.', ['armour/windup cleave', 'armour/cleave'],
        ['Wide sweep', 'From over the shoulder, right round', foes.greatSweep],
        ['Straight down', 'Over its head and into the floor', foes.greatDrop]),
    ],
  },
  {
    id: 'jungle', name: 'The jungle', entries: [
      entry('beetle', 'Beetle rolls', 'You are in a straight line.', 'beetle/roll',
        ['Curls up', 'Legs in, and over and over', foes.bowl],
        ['Spins up first', 'On the spot like a wheel in mud, then it goes', foes.wheelspin]),
      entry('wasp', 'Wasp stings', 'It is next to you.', 'wasp/bite',
        ['Curls under', 'Rears up and jabs twice with the tail', foes.stingUnder],
        ['Swoops', 'Up, down onto you, and off to one side', foes.swoop]),
      entry('snapper-bite', 'Snapper bites', 'It is next to you.', 'snapper/bite',
        ['Snaps shut', 'Back, forward, clack', foes.snapUp],
        ['From above', 'Down over you, and it swallows', foes.bitesDown]),
      entry('snapper-pull', 'Snapper pulls you in', 'You are two or three tiles away.', 'snapper/pull',
        ['Like a whip', 'Fast out and fast back', foes.whip],
        ['Hauls', 'Leans back with all its weight', foes.haul]),
    ],
  },
  {
    id: 'volcano', name: 'The volcano', entries: [
      entry('cinder', 'Cinder blows itself up', 'It got to you.', 'cinder/selfdestruct',
        ['Swells', 'Bigger and brighter until it bursts', foes.swells],
        ['Goes quiet', 'Sinks down and goes dark. Then it is too late', foes.goesQuiet]),
      entry('stoker', 'Stoker sprays fire', 'You are in front of him.', 'stoker/flames',
        ['Side to side', 'Sweeps it across all of it', foes.sideToSide],
        ['Leans into it', 'Straight ahead, and it pushes back', foes.leansIn]),
      entry('hammerer', 'Hammerer pounds the floor', 'The ring round it, or the one after that.', ['hammerer/windup inner', 'hammerer/inner', 'hammerer/windup outer', 'hammerer/outer'],
        ['Both at once', 'Up, and down, and they bounce', foes.bothHammers],
        ['Left, right, both', 'Two to get going, then the big one', foes.drumming]),
    ],
  },
  {
    id: 'neon', name: 'Neon city', entries: [
      entry('bat', 'Thug swings the bat', 'You are next to him.', 'thug/knock',
        ['Home run', 'Steps in, and right round', foes.homeRun],
        ['At the knees', 'Low, from the other side', foes.kneecaps]),
      entry('bottle', 'Thug throws a bottle', 'He can see you.', 'thug/throw',
        ['Overarm', 'Leans back and throws with the whole body', foes.bottleOver],
        ['Underarm', 'A high lazy one', foes.bottleUnder]),
      entry('drone', 'Drone shoots', 'It can see you.', 'drone/gun',
        ['Three shots', 'Each one pushes it back', foes.stream],
        ['Banks', 'Slips sideways and shoots on the way back', foes.banks]),
      entry('bouncer', 'Bouncer throws you', 'You are next to him.', 'bouncer/throw',
        ['By the collar', 'Swings you back, then out', foes.overTheRope],
        ['Both palms', 'One hard shove', foes.showsYouOut]),
    ],
  },
  {
    id: 'queen', name: 'The Hive Queen', entries: [
      entry('queen-spit', 'She spits', 'She can see you.', 'queen/throw',
        ['Rears up', 'On her back legs, scythes wide', bosses.royalSpit],
        ['Pumps it up', 'You can see it come all the way from the back', bosses.pumpedSpit]),
      entry('queen-dive', 'She dives', 'She marks the spot on one turn and lands on the next.', ['queen/windup dive', 'queen/dive'],
        ['Scythes first', 'Both blades into the floor', bosses.diveScythes],
        ['Sting first', 'Curled under, and down onto it', bosses.diveSting]),
      entry('queen-eggs', 'She lays eggs', 'She brings more crawlers.', 'queen/eggs',
        ['One at a time', 'Strains for each of them', bosses.layOne],
        ['In a hurry', 'Three in a row', bosses.layQuick]),
      entry('queen-die', 'She dies', 'Her health is gone.', 'queen/die',
        ['The legs give', 'One side, then the other, then all of her', bosses.legsGive]),
    ],
  },
  {
    id: 'commander', name: 'The Commander', entries: [
      entry('commander-gun', 'He shoots', 'He can see you.', 'commander/gun',
        ['By your command', 'He points, and the machine does the rest', bosses.takeAim],
        ['With the whole side', 'The machine turns into it and he holds on to his hat', bosses.wholeSide]),
      entry('commander-sword', 'He cuts at you', 'You are next to him.', 'commander/sword',
        ['From up there', 'Leans right over the edge', bosses.fromTheSaddle],
        ['The machine kneels', 'It brings him down to you, and he stabs', bosses.kneels]),
      entry('commander-barrage', 'He calls the guns', 'He marks the floor on one turn, and it rains on the next.', ['commander/windup barrage', 'commander/barrage'],
        ['Conducts it', 'Waves the shells in like an orchestra', bosses.conducts],
        ['Stamps', 'The machine stamps and he points', bosses.stamps]),
      entry('commander-lunge', 'He charges', 'In his second half, in a straight line.', ['commander/windup lunge', 'commander/lunge'],
        ['Low', 'The machine crouches and runs like that', bosses.lungeLow],
        ['Tall', 'Upright, blade in the air', bosses.lungeHigh]),
      entry('commander-order', 'He gives an order', 'Fire, advance, or fall in.', 'commander/order',
        ['Points', 'Up, and out at you', bosses.points],
        ['Tantrum', 'Beats the air three times', bosses.tantrum]),
      entry('commander-die', 'He goes down', 'His health is gone.', 'commander/die',
        ['The machine topples', 'Sparks, a wobble, and over it goes with him on top', bosses.machineTopples]),
    ],
  },
  {
    id: 'warden', name: 'The Warden', entries: [
      entry('warden-thrust', 'It hits a line', 'You are in front of it.', ['warden/windup thrust', 'warden/thrust'],
        ['Straight punch', 'Wound up like a spring', bosses.punch],
        ['Both fists', 'Reared up, then down along the line', bosses.poundLine]),
      entry('warden-quake', 'It shakes the floor', 'You got behind it.', ['warden/windup quake', 'warden/quake'],
        ['Jumps', 'Comes down on both fists', bosses.quakeJump],
        ['Left, right, both', 'Two quick ones, then the big one', bosses.drumroll]),
      entry('warden-lunge', 'It charges', 'You are in a straight line.', ['warden/windup lunge', 'warden/lunge'],
        ['Rams', 'Gallops on its fists and turns the shoulder in', bosses.ram],
        ['Bites', 'Gallops, then shakes you like a dog', bosses.savage]),
      entry('warden-shield', 'It throws the shield', 'In its second half.', ['warden/windup shield', 'warden/shield'],
        ['Round the side', 'Like a discus', bosses.discusSide],
        ['Over the top', 'From above the head', bosses.discusOver]),
      entry('warden-return', 'The shield comes back', 'It calls it, and it flies through you.', 'warden/return',
        ['Catches it', 'An open hand, and it is pushed back a little', { return: bosses.discusSide.return }]),
    ],
  },
  {
    id: 'twins', name: 'The Twins', entries: [
      entry('twin-leap', 'One of them jumps on you', 'When only one is left.', ['twin/windup leap', 'twin/leap'],
        ['Belly first', 'Flat on the front, and it bounces', bosses.bellyFlop],
        ['Somersault', 'Over once, and lands on its feet', bosses.somersault]),
      entry('twin-throw', 'One throws the other', 'They stand close together.', ['twin/windup fastball', 'twin/throw', 'twin/fastball'],
        ['Heaves', 'Up over the head, and away', bosses.heaves]),
    ],
  },
  {
    id: 'foreman', name: 'The Foreman', entries: [
      entry('foreman-smash', 'He brings the hammer down', 'He raises it on one turn and hits on the next.', ['foreman/windup smash', 'foreman/smash'],
        ['Over the head', 'Held up high, then all of it into the floor', bosses.overhead],
        ['Round and over', 'From down behind him, like driving a stake', bosses.roundhouse]),
      entry('foreman-keg', 'He throws a keg', 'It goes off later.', 'foreman/keg',
        ['Off the shoulder', 'Leans back and rolls it off', bosses.kegOver],
        ['Punches it', 'Up off the shoulder, and the fist does the rest', bosses.kegPunched]),
      entry('foreman-knock', 'He shoulders you off', 'You are next to him.', 'foreman/knock',
        ['Shoulder', 'All of him, sideways', bosses.elbow],
        ['Boot', 'Knee up, then a straight kick', foes.kick]),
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
    if (move) for (const k of keys) moves[k] = typeof move === 'function' ? move : move[k.split('/')[1]!];
  }
  return moves;
}
