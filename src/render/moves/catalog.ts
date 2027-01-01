/** Every attack: how it is now, and what the user picked, changed to their notes (`animations/PICKS.md`). Only for the page in `animations/`: the game itself uses `chosen.ts`. */
import { bosses } from './bosses';
import { foes } from './foes';
import { hurt } from './hurt';
import { mother } from './mother';
import { player } from './player';
import { tomb } from './tomb';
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
export const PICK = 'Your pick';
const entry = (id: string, name: string, when: string, keys: string | string[], about: string, move: Choice, ...others: [name: string, about: string, move: Choice][]): Entry => ({
  id, name, when, keys: [keys].flat(), versions: [NOW, { name: PICK, about, move }, ...others.map(([name_, about_, move_]) => ({ name: name_, about: about_, move: move_ }))],
});

const all = (what: string, ...kinds: string[]) => kinds.map((k) => `${k}/${what}`);
const PEOPLE = ['trooper', 'pirate', 'miner', 'stoker', 'thug'];
const BROAD = ['brute', 'yeti', 'hammerer', 'cannoneer', 'bouncer', 'warden', 'foreman', 'captain', 'statue'];
const CRAWLING = ['crawler', 'spitter', 'crab', 'burrower', 'beetle', 'cinder'];

export const GROUPS: Group[] = [
  {
    id: 'trooper', name: 'Trooper', entries: [
      entry('trooper-aimed', 'Rifle shot', 'He stands still and shoots.', 'trooper 0/gun', 'Heavy rifle. Side on, and the shot shoves him back a step', trooper.heavy),
      entry('trooper-hip', 'Shot from the hip', 'You hit him in the open, so he comes round your cover and fires on the way.', 'trooper 0/hip', 'Three wild shots. The first two hit the floor by your feet', trooper.spray),
      entry('trooper-hunter', 'The trooper with the short gun shoots', 'He comes closer than the other one.', 'trooper 1/gun', 'Two quick shots. You jerk at both, the damage shows at the end', trooper.twice),
      entry('trooper-walk', 'Carrying the gun', 'He walks, then brings the gun up when he stops.', 'trooper 0/walk', 'Muzzle down, then up to the shoulder', trooper.lowReady),
    ],
  },
  {
    id: 'blades', name: 'You: blades and hands', entries: [
      entry('sword', 'Sword', 'You hit somebody next to you.', 'player/sword', 'Down from the shoulder, like everyone with a sword', player.shoulderCut),
      entry('dagger', 'Dagger', 'You hit somebody next to you.', 'player/dagger', 'Under the ribs, with the arm clear of your chest', player.gutStab),
      entry('axe', 'Battle axe', 'It hits everyone next to you.', 'player/axe', 'Wide hew, the big blade first', player.hew),
      entry('shove', 'Shove', 'You push somebody away.', 'player/shove', 'Boot', player.boot),
      entry('grenade', 'Grenade throw', 'The grenade leaves the hand instead of the belt.', 'player/grenade', 'Gun away, grenade from the belt, overarm, gun back', player.grenade),
    ],
  },
  {
    id: 'guns', name: 'You: guns', entries: [
      entry('handgun', 'Handgun', 'You shoot somebody.', 'player/handgun', 'Like now, with a straight wrist', player.handgun),
      entry('shotgun', 'Shotgun', 'You shoot somebody.', 'player/shotgun', 'Loaded with one hand. The blade crosses under the barrel to carry it', player.shotgun),
      entry('ready', 'Aimed shot', 'You aim, and somebody walks into the gold tiles.', ['player/aims', 'player/ready'], 'Aims down the middle of the cone, then turns to whoever walks in', { aims: player.aims, ready: player.ready }),
    ],
  },
  {
    id: 'station', name: 'Crawlers, brutes and spitters', entries: [
      entry('crawler', 'Crawler bites', 'It is next to you.', 'crawler/bite', 'Pounce', foes.pounce),
      entry('brute-smash', 'Brute smashes', 'It raises its arms on its own turn, and brings them down on the next.', ['brute/windup smash', 'brute/smash'], 'Both fists', foes.bothFists),
      entry('brute-charge', 'Brute charges', 'You are in a straight line.', 'brute/charge', 'Shoulder first', foes.shoulderDown),
      entry('spitter', 'Spitter spits', 'It can see you.', 'spitter/throw', 'Rears back', foes.heave),
    ],
  },
  {
    id: 'pirate', name: 'Pirate Bay', entries: [
      entry('crab', 'Crab pinches', 'It is next to you.', 'crab/bite', 'One big claw', foes.bigClaw),
      entry('boarder-gun', 'Boarder shoots', 'He has one shot.', 'pirate 0/gun', 'From the hip, with a straight wrist', foes.snap),
      entry('boarder-knife', 'Boarder stabs', 'He is next to you.', 'pirate 0/sword', 'Under the ribs, the same as your dagger', player.gutStab),
      entry('duellist-gun', 'Duellist shoots', 'He has one shot.', 'pirate 1/gun', 'By the book: side on, one straight arm', foes.duel),
      entry('duellist-sword', 'Duellist cuts', 'He is next to you.', 'pirate 1/sword', 'Down from the shoulder', player.shoulderCut),
      entry('cannoneer', 'Cannoneer fires', 'He marks where it will land, and fires on his next turn.', ['cannoneer/windup cannonball', 'cannoneer/cannonball'], 'The cannon points the way the ball goes', foes.braced),
      entry('knock', 'A big one knocks you back', 'Cannoneers, yetis and the Warden, when you stand too close.', all('knock', 'cannoneer', 'yeti', 'warden'), 'Shoulder', foes.barge),
    ],
  },
  {
    id: 'mine', name: 'The mine', entries: [
      entry('burrower-burst', 'Digger comes up', 'The ground trembles on one turn, and it comes up on the next.', ['burrower/windup burst', 'burrower/burst'], 'Breaks up through the tiles, one claw at a time', foes.clawsFirst),
      entry('burrower-bite', 'Digger claws at you', 'It is next to you.', 'burrower/bite', 'Three scratches with each claw', foes.diggingClaws),
      entry('pickaxe', 'Miner throws the pickaxe', 'He can see you.', 'miner/throw', 'Overarm, and it is his own pickaxe that flies', foes.pickaxeOver),
      entry('dynamite', 'Blaster throws dynamite', 'He lights it on one turn and throws it on the next.', ['miner/windup dynamite', 'miner/dynamite'], 'Underarm. The dynamite stays in the hand until it is let go', foes.dynamiteUnder),
      entry('yeti', 'Yeti leaps', 'It crouches on one turn and lands on the next.', ['yeti/windup leap', 'yeti/leap'], 'Fists first', foes.fistsDown),
    ],
  },
  {
    id: 'castle', name: 'The castle', entries: [
      entry('ghost', 'Ghost grabs you', 'It is next to you.', 'ghost/bite', 'Reaches in deep, and tears it out', foes.reachesIn),
      entry('sentinel', 'Knight with a sword', 'You are next to him.', 'knight 0/sword', 'Down from the shoulder, the same as yours', player.shoulderCut),
      entry('lancer', 'Knight with a lance', 'He reaches two tiles.', 'knight 1/sword', 'Drives it in', foes.lanceCharge),
      entry('armour', 'Walking armour swings', 'It raises the sword on one turn and swings on the next.', ['armour/windup cleave', 'armour/cleave'], 'Wide sweep, both hands on the sword', foes.greatSweep),
    ],
  },
  {
    id: 'jungle', name: 'The jungle', entries: [
      entry('beetle', 'Beetle rolls', 'It rolls itself up on one turn and rolls on the next.', ['beetle/windup roll', 'beetle/roll'], 'Rolls up like an armadillo', foes.bowl),
      entry('wasp', 'Wasp stings', 'It is next to you.', 'wasp/bite', 'Swoops', foes.swoop),
      entry('snapper-bite', 'Snapper bites', 'It is next to you.', 'snapper/bite', 'Snaps shut', foes.snapUp),
      entry('snapper-pull', 'Snapper pulls you in', 'You are two or three tiles away.', 'snapper/pull', 'A tongue round your neck, and you fight it', foes.tongue),
    ],
  },
  {
    id: 'volcano', name: 'The volcano', entries: [
      entry('cinder', 'Cinder blows itself up', 'It sits down and lights itself on one turn, and goes off on the next.', ['cinder/windup selfdestruct', 'cinder/selfdestruct'], 'Legs in, sits down, and the fuse burns down', foes.fuse),
      entry('stoker', 'Stoker sprays fire', 'He breathes in on one turn and sprays on the next.', ['stoker/windup flames', 'stoker/flames'], 'Side to side, with the hose on his arm', foes.sideToSide),
      entry('hammerer', 'Hammerer pounds the floor', 'The ring round it, or the one after that.', ['hammerer/windup inner', 'hammerer/inner', 'hammerer/windup outer', 'hammerer/outer'], 'Only the right hammer, square on to you', foes.rightHammer),
    ],
  },
  {
    id: 'neon', name: 'Neon Rooftops', entries: [
      entry('bat', 'Thug swings the bat', 'You are next to him.', 'thug/knock', 'Sets up like a batter, swings, and watches it go', foes.homeRun),
      entry('bottle', 'Thug throws a bottle', 'He can see you.', 'thug/throw', 'The same as the grenade', foes.bottleOver),
      entry('drone', 'Drone shoots', 'It can see you.', 'drone/gun', 'Three shots', foes.stream),
      entry('bouncer', 'Bouncer throws you', 'You are next to him.', 'bouncer/throw', 'Both open palms, with a ring on every finger', foes.showsYouOut),
    ],
  },
  {
    id: 'tomb', name: 'Desert Tomb', entries: [
      entry('mummy', 'Mummy claws at you', 'It is next to you.', 'mummy/bite', 'One hand after the other, from high up', tomb.clawsDown),
      entry('mummy-pull', 'Mummy pulls you in', 'You are up to four tiles away, and it has its bandages out.', 'mummy/pull', 'Bandages round your arms, hauled in hand over hand', tomb.bandages),
      entry('scarabs', 'Scarabs bite', 'They are next to you.', 'scarabs/bite', 'All of them run up you', tomb.allOver),
      entry('statue', 'Statue hits you', 'It is next to you.', ['statue/sword', 'statue/bite'], 'One slow fist, straight ahead', tomb.stoneFist),
      entry('statue-smash', 'Statue goes through a crate', 'The heavy kind, when a crate is in its way.', 'statue/smash', 'The same fist, and the crate is gone', tomb.breaksThrough),
    ],
  },
  {
    id: 'queen', name: 'The Hive Queen', entries: [
      entry('queen-spit', 'She spits', 'She can see you.', 'queen/throw', 'Rears up', bosses.royalSpit),
      entry('queen-dive', 'She dives', 'She marks the spot on one turn and lands on the next.', ['queen/windup dive', 'queen/dive'], 'Sting first', bosses.dive),
      entry('queen-eggs', 'She lays eggs', 'She brings more crawlers.', 'queen/eggs',
        'One at a time: strains and shakes for each', bosses.layOne,
        ['In a hurry', 'Three in a row', bosses.layQuick],
        ['All round her', 'Turns her back on each tile and lays there', bosses.layRing],
        ['Flicks them', 'Tail over her back, thrown like a catapult', bosses.layFlick]),
      entry('queen-die', 'She dies', 'Her health is gone.', 'queen/die', 'The legs give, and the wings stop and droop', bosses.legsGive),
    ],
  },
  {
    id: 'commander', name: 'The Commander', entries: [
      entry('commander-gun', 'He shoots', 'He can see you.', 'commander/gun', 'The little man gives the sign, and the machine fires', bosses.wholeSide),
      entry('commander-sword', 'He cuts at you', 'You are next to him.', 'commander/sword', 'The machine kneels', bosses.kneels),
      entry('commander-barrage', 'He calls the guns', 'He marks the floor on one turn, and it rains on the next.', ['commander/windup barrage', 'commander/barrage'], 'Each shell lands on a wave of his sabre', bosses.conducts),
      entry('commander-lunge', 'He charges', 'In his second half, in a straight line.', ['commander/windup lunge', 'commander/lunge'], 'Low', bosses.lunge),
      entry('commander-order', 'He gives an order', 'Fire, advance, or fall in.', 'commander/order', 'Tantrum', bosses.tantrum),
      entry('commander-die', 'He goes down', 'His health is gone.', 'commander/die', 'The machine topples, and he wobbles on top', bosses.machineTopples),
    ],
  },
  {
    id: 'warden', name: 'The Warden', entries: [
      entry('warden-thrust', 'It hits a line', 'You are in front of it.', ['warden/windup thrust', 'warden/thrust'], 'Straight punch, without the shift', bosses.punch),
      entry('warden-quake', 'It shakes the floor', 'You got behind it.', ['warden/windup quake', 'warden/quake'], 'The shield goes down upright, bottom edge first', bosses.quake),
      entry('warden-lunge', 'It charges', 'You are in a straight line.', ['warden/windup lunge', 'warden/lunge'], 'Behind the shield, both hands on it', bosses.ram),
      entry('warden-shield', 'It throws the shield', 'In its second half.', ['warden/windup shield', 'warden/shield'], 'Round the side, and caught in the right hand', bosses.discus),
    ],
  },
  {
    id: 'twins', name: 'The Twins', entries: [
      entry('twin-leap', 'One of them jumps on you', 'When only one is left.', ['twin/windup leap', 'twin/leap'], 'Belly first', bosses.bellyFlop),
      entry('twin-throw', 'One throws the other', 'They stand close together.', ['twin/windup fastball', 'twin/throw', 'twin/fastball'], 'Heaves, once', bosses.heaves),
    ],
  },
  {
    id: 'foreman', name: 'The Foreman', entries: [
      entry('foreman-smash', 'He brings the hammer down', 'He raises it on one turn and hits on the next.', ['foreman/windup smash', 'foreman/smash'], 'A massive hammer, from behind him right over the top', bosses.roundhouse),
      entry('foreman-keg', 'He throws a keg', 'It goes off later.', 'foreman/keg', 'The same as the grenade, with a keg', bosses.hurlsKeg),
      entry('foreman-knock', 'He shoulders you off', 'You are next to him.', 'foreman/knock', 'A push', bosses.push),
    ],
  },
  {
    id: 'headliner', name: 'The Headliner', entries: [
      entry('headliner-beat', 'The floor lights up', 'He counts you in on one turn, and the beat drops on the next.', ['headliner/windup beat', 'headliner/beat'], 'Up goes the finger, and he lands on both feet', bosses.hitsTheBeat),
      entry('headliner-slap', 'He slaps you away', 'You are next to him while he takes a break.', 'headliner/knock', 'With the foam finger', bosses.biggestFan),
      entry('headliner-record', 'He throws a record', 'You are far away while he takes a break.', 'headliner/throw', 'Off his own deck, and it comes back', bosses.spinsOne),
      entry('headliner-die', 'He goes down', 'His health is gone.', 'headliner/die', 'Drops the microphone', hurt.unplugged),
      entry('speaker-hurt', 'A speaker stack is damaged', 'You attack it.', 'speaker/hurt', 'The upper box jumps', hurt.rattles),
      entry('speaker-die', 'A speaker stack breaks', 'You smash it, or he goes down.', 'speaker/die', 'The upper box lands on its face', hurt.dropsBox),
    ],
  },
  {
    id: 'root', name: 'Old Mother Root', entries: [
      entry('root-sprout', 'Vines come up', 'The floor turns red on one turn, and they are there on the next.', ['root/windup sprout', 'root/sprout'], 'Leans on the floor, and it breaks open', mother.callsThemUp),
      entry('root-lash', 'She lashes round herself', 'You are next to her.', ['root/windup lash', 'root/lash'], 'Both tendrils, and roots all round', mother.sweepsRound),
      entry('root-seed', 'She spits a seed', 'She can see you, between two rounds of vines.', 'root/throw', 'Rears up first', mother.spitsSeed),
      entry('root-open', 'Her heart opens', 'You cut enough vines.', 'root/open', 'The bars spring apart', mother.flungOpen),
      entry('root-shut', 'Her heart closes', 'After a while.', 'root/shut', 'Pulled shut by hand', mother.pulledShut),
      entry('root-angry', 'She loses her temper', 'Half her health is gone.', 'root/angry', 'All of her shakes', mother.swells),
      entry('root-hurt', 'She or a vine is hurt', 'You attack it.', all('hurt', 'root', 'vine'), 'Bends, and the roots hold', mother.flinches),
      entry('root-stunned', 'She or a vine is stunned', 'You defended against it.', all('stunned', 'root', 'vine'), 'Sways until it is over', mother.reels),
      entry('root-die', 'She dies', 'Her health is gone.', 'root/die', 'The flower hangs, and the helmet rolls away', mother.wilts),
      entry('vine-grow', 'A vine comes up', 'Nobody stands on the spot.', 'vine/grow', 'Out in one jerk', mother.breaksOut),
      entry('vine-slam', 'A vine slams down', 'You are in reach of it.', ['vine/windup slam', 'vine/slam'], 'The floor breaks open all along the line', mother.slamsDown),
      entry('vine-lash', 'A vine lashes round itself', 'You are next to it.', ['vine/windup lash', 'vine/lash'], 'Once all the way round', mother.whirls),
      entry('vine-die', 'A vine is cut', 'Its health is gone.', 'vine/die', 'In two, and it lies down beside its hole', mother.cutThrough),
      entry('vine-sink', 'A vine goes back', 'Nobody has been near it for a while.', 'vine/sink', 'Slips into the ground', mother.slipsBack),
    ],
  },
  {
    id: 'captain', name: 'The Captain', entries: [
      entry('captain-anchor', 'He throws the anchor', 'He points it on one turn, and it flies on the next.', ['captain/windup anchor', 'captain/windup salvo', 'captain/anchor', 'captain/yank'], 'Off the end of the boom, and hauled back in', bosses.throwsAnchor),
      entry('captain-guns', 'His ship fires', 'He raises the axe on one turn, and lets it drop on the next.', ['captain/windup broadside', 'captain/broadside'], 'On a wave of his axe', bosses.signals),
      entry('captain-axe', 'He swings the axe', 'You are next to him.', 'captain/sword', 'Down from the shoulder', bosses.chops),
      entry('captain-round', 'The axe goes all the way round', 'You are between him and his ship. He draws back on one turn and swings on the next.', ['captain/windup cleave', 'captain/cleave'], 'All of him goes round with it', bosses.wholeTurn),
    ],
  },
  {
    id: 'hit', name: 'Being hit', entries: [
      entry('hurt-you', 'You are hurt', 'Somebody hits you.', 'player/hurt', 'Stagger', hurt.stagger),
      entry('blocked', 'You block it', 'You were defending, or it did nothing.', 'player/blocked', 'On the forearms', hurt.forearms),
      entry('hurt-people', 'A person is hurt', 'Troopers, pirates, miners, stokers, thugs, knights and mummies.', all('hurt', ...PEOPLE, 'mummy', 'knight', 'armour'), 'Stagger', hurt.stagger),
      entry('hurt-broad', 'A big one is hurt', 'Brutes, yetis, hammerers, cannoneers, bouncers, statues, the Warden, the Foreman and the Captain.', all('hurt', ...BROAD), 'Hardly notices', hurt.hardlyNoticed),
      entry('hurt-crawling', 'A crawling one is hurt', 'Crawlers, spitters, crabs, diggers, beetles, cinders, the plant and the Hive Queen.', all('hurt', 'headliner', ...CRAWLING, 'wasp', 'drone', 'ghost', 'snapper', 'twin', 'queen', 'commander'), 'Recoils', hurt.recoil),
      entry('stunned-people', 'A person is stunned', 'You shoved them into something.', all('stunned', 'player', ...PEOPLE, 'mummy', 'knight', 'armour', ...BROAD), 'Down on one knee until it is over', hurt.oneKnee),
      entry('stunned-crawling', 'A crawling one is stunned', 'You shoved it into something.', all('stunned', 'headliner', ...CRAWLING, 'wasp', 'drone', 'ghost', 'snapper', 'twin', 'queen', 'commander'), 'Wobbles and shakes its head until it is over', hurt.wobble),
    ],
  },
  {
    id: 'dying', name: 'Going down', entries: [
      entry('die-you', 'You go down', 'Your health is gone.', 'player/die', 'Knees first', hurt.kneesFirst),
      entry('die-people', 'A person dies', 'Troopers, pirates, miners, stokers and thugs.', all('die', ...PEOPLE), 'Off their feet, flat out like a starfish', hurt.offFeet),
      entry('die-broad', 'A big one dies', 'Brutes, yetis, hammerers, cannoneers, bouncers, statues, the Warden, the Foreman and the Captain.', all('die', ...BROAD), 'Like a tree', hurt.tree),
      entry('die-armour', 'A knight falls apart', 'Knights, walking armour and mummies.', all('die', 'knight', 'armour', 'mummy'), 'Falls apart standing', hurt.heap),
      entry('die-crawling', 'A crawling one dies', 'Crawlers, spitters, crabs, diggers, beetles and cinders.', all('die', ...CRAWLING), 'Splat, and it stays the same size', hurt.splat),
      entry('die-flying', 'A flying one dies', 'Wasps and drones.', all('die', 'wasp', 'drone'), 'Like a stone, and the blades fly off', hurt.likeAStone),
      entry('die-ghost', 'A ghost is gone', 'It has nothing to fall down.', 'ghost/die', 'Sinks slowly through the floor', hurt.sinks),
      entry('die-plant', 'The plant dies', 'The snapper in the jungle.', 'snapper/die', 'Withers, and it stays the same size', hurt.withers),
    ],
  },
  {
    id: 'later', name: 'Weapons not in the game yet', entries: [
      entry('energysword', 'Energy sword', 'Only an idea so far, with a rough model.', 'player/energysword', 'The same as the sword', player.energysword),
      entry('machinegun', 'Machine gun', 'Only an idea so far, with a rough model.', 'player/machinegun', 'Held like the shotgun', player.machinegun),
      entry('laserrifle', 'Laser rifle', 'Only an idea so far, with a rough model.', 'player/laserrifle', 'Held like the shotgun', player.laserrifle),
      entry('acidgun', 'Acid gun', 'Only an idea so far, with a rough model.', 'player/acidgun', 'One big glob', player.glob),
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
/** Everything the user picked, ready to be put into `CHOSEN`. */
export const picked = (): Moves => pick(Object.fromEntries(ENTRIES.map(({ id }) => [id, PICK])));
