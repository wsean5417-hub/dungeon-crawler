"""Names for the sounds in missing.py and worlds.py: what each is called, when it plays, and what was said about it.

`CUE` is for whoever wires them into the testing area: the event in the game that the sound belongs to."""
import re
from pathlib import Path

WORLDS = dict(pirate=('Pirate ship', ('crab', 'pirate', 'cannoneer')), mine=('Frozen mine', ('burrower', 'miner', 'yeti')),
              castle=('Haunted castle', ('ghost', 'knight', 'armour')), jungle=('Jungle temple', ('beetle', 'wasp', 'snapper')),
              volcano=('Volcano forge', ('cinder', 'stoker', 'hammerer')), neon=('Neon rooftops', ('thug', 'drone', 'bouncer')))
WORLD_OF = {k: w for w, (_, kinds) in WORLDS.items() for k in kinds}
CALLED = dict(crab='Crab', pirate='Pirate', cannoneer='Cannoneer', burrower='Burrowing beast', miner='Miner', yeti='Yeti', ghost='Ghost', knight='Knight',
              armour='Suit of armour', beetle='Beetle', wasp='Wasp', snapper='Snapping plant', cinder='Cinder', stoker='Stoker', hammerer='Hammerer', thug='Gang member', drone='Drone', bouncer='Bouncer')
ATTACK = dict(crab='pincers (attack, bite)', pirate='cutlass (attack, sword)', cannoneer='fires the cannon (windup, cannonball)', burrower='bursts out (strike, burst) and bites',
              miner='pickaxe, swung or thrown (attack)', yeti='roars and readies a leap (windup, leap); also the swat (fling, knock)', ghost='wails as it touches (attack)',
              knight='sword (attack, sword)', armour='great swing (strike, cleave)', beetle='horns (attack, bite)', wasp='darts in and stings (attack)', snapper='lashes out (fling, pull) and bites (attack)',
              cinder='blows itself up (strike, selfdestruct)', stoker='gout of flame (strike, flames)', hammerer='the hammer waves (strike, inner and outer)', thug='hits with a bat (attack)',
              drone='marks you (mark) and zaps (attack)', bouncer='grabs and throws (fling, throw), or punches (attack)')
STEP = dict(ghost='drifts (move)', wasp='flies (move)', drone='flies (move)', snapper='shuffles or stretches (move)', burrower='digs closer (move while burrowed)', beetle='walks (move)', knight='walks (move): armour plates')

# id: (name, when, cue)
NEW = {
    'dagger-swing': ('Dagger swing', 'Quiet, like sneaking.', 'attack, sword, with the dagger: as it begins'),
    'dagger-hit': ('Dagger hit', 'A slice from a stab.', 'the hit of a dagger attack'),
    'dagger-finish': ('Dagger finishing blow', 'The stab that ends it.', 'a dagger hit that leaves 0 health'),
    'axe-swing': ('Battle axe swing', 'A long, heavy arc.', 'attack or sweep with the axe: as it begins'),
    'axe-hit': ('Battle axe hit', 'A hefty slice.', 'the hit of an axe attack or sweep'),
    'axe-finish': ('Battle axe finishing blow', 'The chop that ends it.', 'an axe hit that leaves 0 health'),
    'shotgun-fire': ('Shotgun shot', 'Instead of the handgun shot.', 'spray'),
    'shotgun-impact': ('Shotgun hits', 'Many pellets at once.', 'each hit of a spray'),
    'shotgun-reload': ('Shotgun reload', 'Shell by shell, then the pump.', 'reload, with the shotgun'),
    'shotgun-empty': ('Shotgun empty', 'No shells left.', 'shooting with no shells: the “invalid” moment'),
    'frag-throw': ('Grenade thrown', 'The pin, then the throw.', 'throw'),
    'frag-bounce': ('Grenade bounces', 'It lands on the floor.', 'throw: when the grenade lands'),
    'frag-blast': ('Grenade goes off', 'A big bang.', 'bang'),
    'spit': ('Spitter spits', 'It lobs acid at you.', 'spitter attack, throw: as it begins'),
    'acid-land': ('Acid lands', 'It splashes onto a tile.', 'the hit of a spitter or queen throw'),
    'acid': ('Acid sizzling', 'While acid lies on a tile. Repeats.', 'while any floor tile is acid'),
    'queen-roar': ('Hive Queen arrives', 'The boss appears.', 'the boss room opens'),
    'queen-attack': ('Hive Queen spits acid', 'Her spit.', 'queen attack, throw'),
    'queen-sting': ('Hive Queen stings', 'Up close.', 'queen attack, bite'),
    'queen-dive': ('Hive Queen dives', 'She comes down where she pointed.', 'queen strike, dive'),
    'queen-call': ('Hive Queen lays eggs', 'More crawlers are coming.', 'queen windup, eggs'),
    'queen-hurt': ('Hive Queen hurt', 'You hit her.', 'a hit on the queen'),
    'queen-half': ('Hive Queen at half health', 'She gets angry.', 'queen stance, angry'),
    'queen-death': ('Hive Queen dies', 'The boss falls.', 'a hit that leaves her at 0'),
    'commander-entrance': ('Commander arrives', 'The boss appears.', 'the boss room opens'),
    'commander-attack': ('Commander gives an order', 'Fire, advance or help.', 'order'),
    'commander-barrage': ('Commander’s shells land', 'A turn after the order to fire.', 'strike, barrage'),
    'commander-sabre': ('Commander’s sabre', 'Up close, in the second half.', 'commander attack, sword'),
    'commander-lunge': ('Commander lunges', 'Down the line he pointed along.', 'commander charge or strike, lunge'),
    'commander-hurt': ('Commander hurt', 'You hit him.', 'a hit on the Commander'),
    'commander-half': ('Commander at half health', 'A weakened roar.', 'commander stance, angry or draw'),
    'commander-death': ('Commander dies', 'The boss falls.', 'a hit that leaves him at 0'),
    'warden-entrance': ('Warden arrives', 'The boss appears.', 'the boss room opens'),
    'warden-attack': ('Warden bashes with the shield', 'You are in front of him.', 'fling, knock, by the Warden'),
    'warden-thrust': ('Warden thrusts or charges', 'The spear.', 'strike, thrust or lunge'),
    'warden-quake': ('Warden stamps', 'The floor shakes.', 'strike, quake'),
    'warden-throw': ('Warden throws the shield', 'It bounces and comes back.', 'strike, shield'),
    'warden-shield': ('Hitting the Warden', 'From the front it is dull. From behind the bell rings.', 'a hit on the Warden: the first two from the front, the third from behind'),
    'warden-hurt': ('Warden hurt', 'You hit him.', 'a hit on the Warden that does damage'),
    'warden-half': ('Warden at half health', 'The bell cracks.', 'warden stance, angry'),
    'warden-death': ('Warden dies', 'The boss falls.', 'a hit that leaves him at 0'),
    'twins-entrance': ('The Twins arrive', 'The bosses appear.', 'the boss room opens'),
    'twins-attack': ('A Twin punches', 'One, then the other.', 'twin attack'),
    'twins-throw': ('One Twin throws the other', 'Or leaps alone.', 'fling, throw, by a twin; strike, leap'),
    'twins-hurt': ('Twin hurt', 'You hit one.', 'a hit on a twin'),
    'twins-half': ('One Twin is left', 'Nobody answers, and the other gets angry.', 'twin stance, angry'),
    'twins-death': ('The last Twin dies', 'The boss falls.', 'a hit that leaves a twin at 0'),
    'foreman-entrance': ('Foreman arrives', 'The start of the shift.', 'the boss room opens'),
    'foreman-attack': ('Foreman throws a barrel', 'It lands beside you.', 'lob'),
    'foreman-hammer': ('Foreman’s hammer', 'It comes down.', 'strike, smash, by the Foreman'),
    'foreman-shoulder': ('Foreman shoulders you off', 'Up close.', 'fling, knock, by the Foreman'),
    'foreman-hurt': ('Foreman hurt', 'You hit him.', 'a hit on the Foreman'),
    'foreman-half': ('Foreman at half health', 'He speeds up the shift.', 'foreman stance, angry'),
    'foreman-death': ('Foreman dies', 'The start of shift bell fades out.', 'a hit that leaves him at 0'),
    'pirate-shot': ('Pirate’s pistol', 'His one shot, instead of the handgun sound.', 'pirate attack, gun'),
    'cannoneer-land': ('Cannonball lands', 'A turn after the shot.', 'strike, cannonball'),
    'miner-fuse': ('Miner lights dynamite', 'The fuse burns.', 'miner windup, dynamite'),
    'miner-blast': ('Dynamite goes off', 'Where it lay, or in his hands.', 'strike, dynamite'),
    'yeti-land': ('Yeti lands', 'It leaves ice.', 'strike, leap, by a yeti'),
    'beetle-roll': ('Beetle rolls', 'Along the red tiles.', 'strike, roll'),
    'thug-bottle': ('Bottle thrown', 'The other kind of gang member.', 'thug attack, throw'),
}
for boss, called in dict(commander='Commander', warden='Warden', twins='The Twins', foreman='The Foreman').items():
    NEW[f'{boss}-theme'] = (f'{called}: theme', f'The room of {called}. Repeats.' if boss == 'twins' else f'The {called.removeprefix("The ")}’s room. Repeats.', 'music in that boss room, instead of music-boss')
for w, (title, _) in WORLDS.items():
    NEW[f'{w}-floor'] = (f'{title}: footsteps', 'You, walking there.', f'your steps (move) in the {w} world, instead of step')
    NEW[f'{w}-door'] = (f'{title}: door', 'The way on opens.', f'the door in the {w} world')
    NEW[f'{w}-air'] = (f'{title}: background', 'All the while. Repeats, very quiet.', f'a loop while in the {w} world')
for kind, called in CALLED.items():
    NEW[f'{kind}-step'] = (f'{called} {"drifts" if kind == "ghost" else "flies" if kind in ("wasp", "drone") else "moves"}', f'When it {STEP.get(kind, "walks (move)").split(" (")[0]}.', STEP.get(kind, 'walks (move)'))
    NEW[f'{kind}-attack'] = (f'{called} attacks', ATTACK[kind][0].upper() + ATTACK[kind][1:].split(' (')[0] + '.', ATTACK[kind])
    NEW[f'{kind}-hurt'] = (f'{called} hurt', 'You hit it.', 'a hit on it')
    NEW[f'{kind}-death'] = (f'{called} {"fades" if kind == "ghost" else "dies"}', 'It is finished.', 'a hit that leaves it at 0')

def group(i):
    """The heading on the listening page."""
    kind = i.split('-')[0]
    if kind in WORLDS: return kind
    if kind in WORLD_OF: return WORLD_OF[kind]
    if kind in ('queen', 'commander', 'warden', 'twins', 'foreman'): return 'bosses'
    return 'weapons'

def said():
    """What was said about these in PICKS.md, by the name used there."""
    text = (Path(__file__).resolve().parent.parent / 'PICKS.md').read_text().split('--- Ideas')[1]
    out = {}
    for line in text.splitlines():
        m = re.match(r'- (.+?): (.+?)(?: \(note: (.*)\))?$', line)
        if m: out[m[1]] = (m[2], m[3] or '')
    return out

# Where the name in PICKS.md is not the one above.
PICKED_AS = {**{f'{w}-{k}': f'{t}: {n}' for w, (t, _) in WORLDS.items() for k, n in (('floor', 'footsteps'), ('door', 'door'), ('air', 'background'))}, 'commander-theme': 'Commander: theme', 'warden-theme': 'Warden: theme', 'twins-theme': 'The Twins: theme', 'foreman-theme': 'The Foreman: theme', 'frag-throw': 'Frag grenade thrown', 'frag-bounce': 'Frag grenade bounces', 'frag-blast': 'Frag grenade goes off', 'queen-roar': 'Hive Queen roars',
             'queen-call': 'Hive Queen calls her brood', 'commander-attack': 'Commander orders a volley', 'warden-attack': 'Warden slams the shield',
             'foreman-entrance': 'The Foreman arrives', 'foreman-death': 'The Foreman dies', 'twins-entrance': 'The Twins arrive',
             'knight-step': 'Knight walks', 'knight-attack': 'Knight strikes', 'knight-death': 'Knight falls apart', 'ghost-step': 'Ghost drifts', 'ghost-attack': 'Ghost wails', 'ghost-death': 'Ghost fades',
             'burrower-step': 'Beast digs closer', 'burrower-attack': 'Beast bursts out', 'burrower-death': 'Beast dies', 'snapper-step': 'Plant stretches', 'snapper-attack': 'Plant grabs', 'snapper-death': 'Plant withers',
             'thug-step': 'Gang member runs', 'thug-attack': 'Gang attacks', 'thug-death': 'Gang member is out', 'drone-step': 'Drone flies', 'drone-attack': 'Drone zaps', 'drone-death': 'Drone crashes'}
