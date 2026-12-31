"""What the user said on 29 December, after going through all 246 sounds in the testing area: twenty to make again and a handful to change.
The notes are in notes/sound-picks.md on the branch `next`. Names of versions that were turned down are never used again."""
import numpy as np
import spec, night, struck  # noqa: F401  struck adds its sounds to the same list
from dsp import RATE, load
from mix import T, add, db, fade, low, mix, passes, pitch, raw
from missing import EFFORT, FLY, H, OGRE, SMALL, STONE, TROLL, WHOOSH, anvil, apron, keg, slice_, swell
from night import BY, KEEP, NEW, OLD, dies, grind, piston, shorts, squash, thud
from places import leaves, drag, under, AMB
from spec import hiss, BONES, CLANG, CRACKLE, DROP, DRY, GEAR, M, SLIME
from worlds import buzzing, fallapart, metal, rotor, whine

ROUND = {}    # id: names of the versions of this round
def again(i, keep=(), kind=None, **versions):
    """New versions; of the older ones only those in `keep` stay on offer."""
    s = BY[i]; OLD[i] = set(s['versions']); named = {n.lstrip('_').replace('_', ' '): f for n, f in versions.items()}
    twice = OLD[i] & set(named); assert not twice, (i, twice)
    KEEP[i] = list(keep); NEW[i] = ROUND[i] = list(named)
    s['versions'] = {**s['versions'], **named}
    if kind: s['kind'] = kind
spec.LEVEL.update(hush=-28)   # a background that is hardly there
k = lambda what, n, **q: H(f'g:kenney-impact-impact-{what}-00{n}', **q)
g_ = lambda r, at=0, g=0, semi=0, long=.5, **q: H('g:' + r, long=long, at=at, g=g, semi=semi, **q)

# Wood. "More woody needed", "doesnt sound like wood at all", "needs to sound beefy like it is being destroyed". What makes a sound wooden is a
# short hollow knock between 150 and 900 Hz; the ones before had more iron and splinters in them than wood.
knock = lambda n, at=0, g=0, semi=0, long=.16, **q: H('f:knock-on-door-wood-395095', n, long=long, at=at, g=g, semi=semi, **{**dict(lp=2800, hp=90), **q})
again('gun-cover',
  Bullet_into_a_beam=lambda: mix(k('wood-heavy', 2, semi=-3), knock(1, 0, -2, 2), g_('hardware-wood-hit-04', .005, -5, -2, .2), low(190, 95, .09, g=-6), g_('break-wood-falling-01', .09, -17, 0, .3, lp=5000), verb=.05),
  Plank_bursts=lambda: mix(k('plank-medium', 2, semi=-1, hp=140), g_('break-wood-breaking-01', 0, 0, -2, .35, lp=6000), knock(3, .01, -5), low(190, 110, .08, g=-13), verb=.05),
  Deep_wooden_thock=lambda: mix(k('wood-heavy', 0, semi=-4, lp=3500), g_('hardware-wood-slam-01', 0, -3, 4, .2, hp=180), knock(2, 0, -2, 1), low(170, 95, .09, g=-13), g_('equipment-wood-twigs-break-01', .03, -14, -3, .15), verb=.05))
planks = lambda at, g=0, semi=0: [g_('break-wood-falling-01', at, g, semi, .9), g_('break-wood-falling-02', at + .12, g - 4, semi - 2, .8)]
again('on-wood', kind='big',
  Crate_smashed_to_pieces=lambda: mix(g_('break-wood-breaking-02', 0, 0, -5, .8), k('wood-heavy', 4, semi=-7), T('f:wood-breaking-109359', 1.04, 1.32, g=-3, semi=-5), low(95, 42, .3, g=-4), *planks(.16, -7, -3), verb=.1, fo=.2),
  Heavy_boards_give_way=lambda: mix(g_('hardware-wood-cracking-02', 0, 0, -6, .6), g_('break-wood-breaking-03', .03, -1, -6, .8), k('plank-medium', 4, semi=-8, at=.02), low(80, 36, .4, g=-3), *planks(.22, -6, -5), verb=.12, fo=.25),
  Burst_open_and_rains_down=lambda: mix(T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .35, semi=-7), g_('break-wood-breaking-04', 0, 0, -3, .9), g_('hardware-wood-breaking-01', .02, -3, -6, .7), low(110, 40, .35, g=-3), *planks(.12, -4, -1), H(M + 'WOODImpt_LargeWoodDrop_OS_01', long=.5, at=.32, g=-7, semi=-2), verb=.1, fo=.25))
W3, V3 = (0, .27, .42, .51), (0, -6, -12, -17)
hop = lambda fn, ts=W3, vs=V3: [l for i, (t, v) in enumerate(zip(ts, vs)) for l in fn(i, t, v)]
again('frag-bounce-wood',
  Three_knocks_on_a_floorboard=lambda: mix(*hop(lambda i, t, v: [knock(i, t, v, 1 + i, hp=200), k('wood-medium', i, at=t, g=v - 4, semi=-3, lp=3000, long=.12), low(170 + 10 * i, 110, .05, at=t, g=v - 14)]), verb=.05),
  Rolls_over_the_boards=lambda: mix(*hop(lambda i, t, v: [H(f'g:kenney-impact-footstep-wood-00{i}', long=.16, at=t, g=v, semi=-2, lp=2600), k('wood-medium', i, at=t, g=v - 4, semi=-6, lp=2200, long=.12)], W3[:2]), *[knock(i, .44 + .085 * i + .004 * i * i, -13 - 1.6 * i, 4 + i % 3, .06) for i in range(6)], verb=.05),
  Drum_of_a_deck=lambda: mix(*hop(lambda i, t, v: [T('v:Cajon_hit1_f_rr1.wav', 0, .3, at=t, g=v, semi=-3 + i, lp=1800), knock(i + 2, t, v - 3, -5), k('wood-heavy', i, at=t, g=v - 6, semi=-5, lp=1500, long=.12)]), verb=.07))
again('frag-bounce-stone',
  Knock_on_flagstone=lambda: mix(*hop(lambda i, t, v: [k('mining', i, at=t, g=v, semi=-5, lp=2300, hp=220, long=.14), H('s:00369', long=.12, at=t, g=v - 1, semi=-1, lp=2200, hp=220), low(150 + 10 * i, 90, .06, at=t, g=v - 12)]), verb=.1),
  Pebble_dull=lambda: mix(*hop(lambda i, t, v: [H(STONE, long=.12, at=t, g=v, semi=-1 + i, lp=2400, hp=220), H('s:00997', long=.12, at=t, g=v - 2, lp=2200, hp=200), k('soft-medium', i, at=t, g=v - 9, semi=-2, lp=900, hp=120)]), g_('terrain-stone-left-1', .56, -17, -3, .25, lp=1800), verb=.08),
  Thuds_and_a_scrape=lambda: mix(*hop(lambda i, t, v: [H('g:steps-footstep-stone-01', i, long=.12, at=t, g=v, semi=-5, lp=1700), low(120, 60, .09, at=t, g=v - 2)], W3[:3]), g_('terrain-stone-right-2', .47, -11, -4, .3, lp=2000), verb=.08))
soil = lambda i, at=0, g=0, semi=0, long=.28, **q: H(M + f'FEETHmn_ShoeDirtLand_OS_0{1 + i % 2}', long=long, at=at, g=g, semi=semi, **{**dict(lp=2600), **q})
again('frag-bounce-earth',
  Drops_into_soil=lambda: mix(soil(0, 0, 0, -3), H('g:equipment-soil-steps-01', 0, long=.3, g=-4, semi=-2, lp=4000), low(100, 48, .13, g=-3), soil(1, .25, -10, 0, .2), H('g:equipment-soil-steps-01', 1, long=.2, at=.25, g=-13, lp=4000), verb=.03),
  Dirt_and_a_few_crumbs=lambda: mix(H('s:01306', long=.3, semi=-4, lp=3000), soil(1, 0, -2, -5), low(110, 50, .12, g=-3), H('f:footsteps-dirt-422854', 1, long=.25, at=.08, g=-13, hp=500, lp=5000), H('s:02022', long=.2, at=.27, g=-11, semi=-3, lp=2500), verb=.03),
  Soft_thump_in_loose_earth=lambda: mix(k('soft-heavy', 1, semi=-3, lp=1300, hp=110, g=-2), H('g:kenney-impact-footstep-grass-001', long=.25, g=1, semi=-4, lp=3500, hp=200), soil(0, .005, -4, -6), low(110, 60, .12, g=-12), soil(1, .28, -12, -1, .16), verb=.03))

# "Too cartoony and comical": nothing with a tune to it that could be a joke. Slow, low and quiet.
from music import D, tone
beat = lambda at, g=0, semi=0: [low(70, 45, .16, at=at, g=g - 11, fi=.008), low(58, 40, .2, at=at + .24, g=g - 14, fi=.01), k('soft-heavy', 1, at=at, g=g + 1, semi=2 + semi, lp=1800, hp=230, long=.16), k('soft-heavy', 3, at=at + .24, g=g - 3, semi=0 + semi, lp=1500, hp=210, long=.16), k('punch-medium', 1, at=at, g=g - 3, semi=-3, lp=1200, hp=230, long=.14)]
n_ = lambda inst, at, secs, note, g=0, fi=.002, **q: (at, tone(inst, note, secs, fo=secs * .6, fi=fi, **q) * db(g))
again('life-lost',
  Heart_slows_and_stops=lambda: mix(*beat(0), *beat(.75, -2), *beat(1.75, -5), T(M + 'HMNBrth_MaleBreathing_OS_01', 0, 1.2, at=1.9, g=-17, semi=-3, lp=2500, fi=.2, fo=.8), n_('pedal', 1.7, 2.4, 26, -9, .5), verb=.2, size=1.6, hp=26),
  Dark_piano_and_a_drum=lambda: mix(T(D['huge'], 0, 1.6, g=0, fo=1.0), n_('piano', 0, 3.2, 26, 0), n_('piano', .02, 3.2, 38, -5), n_('piano', 1.0, 2.8, 37, -7), n_('bowed', .3, 3.0, 50, -20, .8), verb=.35, size=2.2, hp=28),
  Cold_strings_sink=lambda: mix(*[n_('bow', t, d, n, g, .25) for t, d, n, g in ((0, 1.5, 62, -4), (0, 1.5, 57, -6), (1.1, 2.4, 61, -6), (1.1, 2.4, 53, -7))], n_('organ', 0, 1.6, 38, -9, .3), n_('organ', 1.1, 2.6, 34, -7, .4), low(48, 30, 1.0, g=-6), verb=.4, size=2.4, bright=2500, hp=28),
  Breath_leaves_him=lambda: mix(T('f:man-gasp-of-breath-401333', .08, .6, semi=-3, g=-3, lp=3500), low(60, 28, 1.2, at=.55, g=0), T(D['huge'], 0, 1.4, at=.55, g=-3, lp=700, fo=1.0), T(M + 'DSGNImpt_ImpactCreepyReverb_OS_01', 0, 2.4, at=.55, g=-11, lp=1200, fo=1.5), verb=.25, size=2.0, hp=24))
again('run-over', kind='sting',
  Three_slow_notes_down=lambda: mix(*[l for t, n, g in ((0, 38, 0), (.95, 33, -1), (1.9, 26, 0)) for l in (n_('hardpiano', t, 3.0, n, g), n_('pedal', t, 2.6, n + 12, g - 13, .3), T(D['timp'], 0, 1.2, at=t, g=g - 8, semi=n - 40, lp=900))], T(D['gong'], 0, 3.0, at=1.9, g=-15, semi=-6, fo=2.2), verb=.4, size=2.6, bright=2600, hp=26),
  Organ_fades_into_the_dark=lambda: mix(*[n_('organ', t, d, n, g, .35, lp=1600) for t, d, n, g in ((0, 4.6, 26, -2), (0, 4.6, 38, -5), (.05, 4.4, 45, -8), (.1, 4.2, 53, -10))], T(D['huge'], 0, 1.5, g=-3, fo=1.0), low(44, 28, 1.6, g=-5), verb=.45, size=3.0, bright=1800, hp=24),
  Last_heartbeat_then_nothing=lambda: mix(*beat(0), *beat(.95, -1), low(46, 24, 2.0, at=2.0, g=-5, fi=.02), n_('pedal', 2.0, 3.2, 38, -3, .05), n_('piano', 2.0, 3.2, 26, 0), T(M + 'DSGNImpt_ImpactCreepyReverb_OS_02', 0, 3.0, at=2.0, g=-3, lp=1600, fo=2.0), verb=.3, size=2.6, bright=1500, hp=22),
  Far_bell_and_low_strings=lambda: mix(n_('bell', 0, 4.0, 50, -5), n_('bell', 1.7, 3.6, 49, -9), *[n_('bow', t, 2.8, n, g, .6, lp=1800) for t, n, g in ((.2, 50, -12), (.2, 45, -13), (1.8, 46, -12), (1.8, 41, -13))], n_('bass', 0, 2.6, 26, -4), n_('bass', 1.75, 3.0, 22 + 12, -4), verb=.5, size=3.0, bright=2400, hp=26))

# The Warden at half health: no note, so "a new set": he is a jackal with an iron shield, and before there was a bell, a shield, stone and a horn.
dog = lambda a, b, at=0, g=0, semi=-7, **q: T('f:dog-growls-434049', a, b, at=at, g=g, semi=semi, **{**dict(fi=.05, fo=.2), **q})
again('warden-half',
  Jackal_howls=lambda: mix(T('g:creature-howl', semi=-7, g=0, lp=5000), T('g:rpg-npc-misc-wolfman', at=.02, semi=-9, g=-6, lp=2500), low(70, 45, .7, at=.05, g=-12), verb=.4, size=2.0, bright=3500),
  Low_snarl_that_rises=lambda: mix(swell(T('f:growl-261149', 2.0, 3.6, semi=-6), .9), dog(1.0, 2.4, 0, -4, -8), T(M + 'CREAHmn_TrollEffort_OS_01', 0, .7, at=.95, semi=-6, g=-1), low(75, 40, .5, at=.95, g=-6), verb=.3, size=1.6),
  Gong_of_the_dead=lambda: mix(T(D['gong'], 0, 2.6, semi=-4, fo=1.8), T('v:Didgeridoo1_BarkDown2_Main.wav', 0, 1.2, at=.15, semi=-3, g=-3), T(D['huge'], 0, .9, g=-4), verb=.35, size=2.2),
  Shakes_it_off_and_barks=lambda: mix(metal(0, 0, -5, -6), metal(2, .12, -7, -7), H(M + 'CHAINMvmt_ChainsCreepy_OS_01', long=.4, at=.05, g=-10, semi=-4), T('g:creature-roar-01', at=.4, semi=-6, g=0, lp=4500), dog(3.0, 3.5, .4, -5, -5), low(85, 42, .4, at=.42, g=-6), verb=.3, size=1.6))

# The Foreman: "needs to match the tone of the hurt and throw". Both of those are the troll's voice, three and four semitones down. So is this.
his = lambda what, i=1, at=0, g=0, semi=-4, secs=.8, **q: T(TROLL(what, i), 0, secs, at=at, semi=semi, g=g, **{**dict(fo=.2), **q})
belly = lambda at, g=0: [k('punch-heavy', 1, at=at, semi=-6, g=g), k('soft-heavy', 2, at=at, semi=-5, g=g - 2), low(95, 42, .28, at=at, g=g - 3)]
again('foreman-shoulder',
  Same_grunt_and_all_his_weight=lambda: mix(his('Effort', secs=.6), *belly(.2), apron(.22, -15), verb=.12),
  Gruff_shove=lambda: mix(his('Hurt', 1, 0, -1, -4, .5), *belly(.12), H(M + 'FEETHmn_ShoeConcreteLand_OS_01', long=.3, at=.02, g=-8, semi=-6), apron(.16, -15), verb=.12),
  Winds_up_and_barges=lambda: mix(his('Effort', secs=.5, semi=-5, g=-3), *[H(M + f'FEETHmn_ShoeConcreteWalk_OS_0{1 + i}', long=.2, at=.12 * i, g=-9, semi=-7) for i in range(2)], *belly(.3, 1), his('Hurt', 2, .3, -7, -6, .4), verb=.12),
  Hah_and_a_thump=lambda: mix(his('Laugh', 1, 0, -2, -4, .45), *belly(.08), apron(.1, -14), verb=.12))
heap = lambda at, g=0: [H('s:00319', at=at, semi=-8, g=g), low(66, 28, .8, at=at, g=g - 1), H(M + 'FEETHmn_ShoeConcreteLand_OS_02', long=.4, at=at, semi=-8, g=g - 5), apron(at + .03, g - 13)]
again('foreman-death',
  Long_groan_and_down=lambda: mix(his('Death', 1, secs=1.5), *heap(1.0), anvil(1.3, -13, -8), verb=.2, size=1.1, hp=26),
  Bellows_once_and_drops=lambda: mix(his('DeathScream', 1, semi=-5, secs=1.4), *heap(1.1), H('f:hammering-anvil-bounce-395863', long=.6, at=1.45, g=-13, semi=-8), verb=.2, size=1.1, hp=26),
  Winded_for_good=lambda: mix(his('Hurt', 3, 0, 0, -4, .6), his('Death', 2, .5, -3, -5, 1.2), *heap(1.25), verb=.18, size=1.1, hp=26),
  Knees_then_belly=lambda: mix(his('Death', 2, secs=1.2), *belly(.55, -5), *heap(1.05, 1), H(keg, long=.2, at=1.1, g=-11, semi=-6), verb=.2, size=1.1, hp=26))
# "I like the idea of the cartoon steam coming out the ears ... too train like and high pitched": no whistle, no engine. Something in him starts to boil,
# and it goes out of both sides of his head at once, low and with force.
jet = lambda at, secs, g=0, semi=-7, lp=3200, **q: hiss(.4, .4 + secs * 2 ** (semi / 12), at, g, semi=semi, lp=lp, hp=140, **{**dict(fi=.02, fo=secs * .6), **q})
boil = lambda secs, at=0, g=0, semi=-5: swell(T('f:kettle-boiling-171248', 3, 3 + secs, at=at, g=g, semi=semi, lp=1400, fo=.15), secs * .8)
again('foreman-half',
  Boils_and_blows_from_both_ears=lambda: mix(boil(1.2), his('Effort', 1, .3, -6, -7, .8), jet(.85, .6), jet(1.0, 1.0, -1, -9), low(90, 45, .3, at=.85, g=-8), verb=.12),
  Two_angry_puffs=lambda: mix(his('Hurt', 1, 0, -4, -6, .5), jet(.3, .4, 0, -8, 2600), low(100, 55, .2, at=.3, g=-7), jet(.75, .9, 1, -9, 2600), low(90, 48, .25, at=.75, g=-6), his('Effort', 1, .8, -7, -6, .6), verb=.12),
  Lid_rattles_then_it_goes=lambda: mix(boil(1.0, 0, -2), *[g_('kenney-rpg-metal-pot-2', .1 + .11 * i - .003 * i * i, -14 + i, -6, .1, lp=2600) for i in range(8)], jet(.95, 1.2, 0, -8, 2800), his('Laugh', 1, 1.0, -6, -6, .8), low(80, 40, .4, at=.95, g=-6), verb=.14),
  Pressure_under_a_growl=lambda: mix(T('f:growl-261149', 2.2, 3.6, semi=-7, g=-3, fi=.3), swell(jet(0, 1.5, 0, -11, 1900, fo=.3), 1.1), jet(1.15, .8, 0, -7, 3000), low(75, 40, .4, at=1.15, g=-6), verb=.14))

# "Right idea with the bubbling lava but there's also what seems to be constant wind": it is in the recording. So no recording runs on here:
# single bubbles, each by itself, and under them a rumble that is all below 90 Hz.
def lava(secs, blobs, rumble=-20, seed=1, every=.5):
    r = np.random.default_rng(seed); n = int(secs * RATE); y = np.zeros(n)
    x = passes(np.random.default_rng(seed + 9).standard_normal(n + RATE), lp=62, hp=26, order=3); w = np.sin(np.linspace(0, np.pi / 2, RATE)) ** 2
    x[:RATE] = x[:RATE] * w + x[n:] * (1 - w); x = x[:n]; y += x / np.abs(x).max() * db(rumble)
    t = .1
    while t < secs:
        ref, a, b, semi, g = blobs[r.integers(len(blobs))]
        _, one = T(ref, a, b, semi=semi + r.uniform(-3, 2), lp=2000, hp=110, fi=.006, fo=.05); one = one * db(g - r.uniform(0, 9))
        i = (int(t * RATE) + np.arange(len(one))) % n; np.add.at(y, i, one)
        t += every * r.exponential(.8) + .07
    return y
BLOB = [('f:bubbles-317654', .24, .6, 2, -5), ('f:bubbles-317654', .24, .6, -4, -7), ('s:00717', 0, .5, -7, 0), ('g:slime-bubble-01', 0, .5, -7, 0), ('g:slime-bubble-02', 0, .5, -5, -1), ('g:slime-bubble-03', 0, .5, -8, 0)]
PLOP = [('g:props-plop-01', 0, .3, -10, 0), ('g:props-plop-02', 0, .3, -12, 0), ('f:bubbles-317654', .24, .6, -3, -6), ('g:mud-mud-02', 0, .5, -8, -4)]
again('volcano-air',
  Only_bubbles=lambda: lava(12, BLOB, -34, 3, .3),
  Heavy_slow_plops=lambda: lava(13, PLOP + BLOB[1:4], -24, 5, .62),
  Bubbles_over_a_deep_rumble=lambda: lava(12, BLOB + PLOP[:2], -14, 8, .4))

# The burrowing beast: no note. Something the size of a bear with a mole's claws, out of ice and rock.
beast = lambda i, at=0, g=0, semi=-3, secs=1.2, **q: T(f'g:rpg-npc-gutteral-beast-monster-{i}', 0, secs, at=at, g=g, semi=semi, **{**dict(fo=.2), **q})
rock = lambda i, at=0, g=0, semi=-3, long=.6: g_(f'break-rock-falling-0{i}', at, g, semi, long)
claw = lambda at, g=0, semi=-5: [T(M + 'WEAPKnif_KnifeScrape_OS_01', 0, .2, at=at, g=g - 6, semi=semi), H(slice_, at=at + .02, g=g - 2, semi=semi - 1)]
again('burrower-attack',
  Rumble_then_he_is_there=lambda: mix(swell(T('f:rock-drop-381155', 0, .7, semi=-8, lp=500), .4), low(45, 60, .5, g=-8, fi=.3), g_('break-rock-breaking-01', .42, 0, -5, .7), rock(2, .46, -5), beast(4, .44, 0, -3), low(85, 34, .5, at=.42, g=-3), verb=.18, size=1.0, hp=26),
  Snarl_and_two_claws=lambda: mix(dog(5.0, 5.9, 0, -1, -6), *claw(.28), *claw(.46, 1, -7), *belly(.47, -4), verb=.12),
  Roar_out_of_the_snow=lambda: mix(T('g:winter-walking-on-snow-covered-gravel-and-ice-03', 0, .5, semi=-7, g=-2), T('s:00082', 2.14, 2.5, at=.05, semi=-4, g=-7), T('g:creature-roar-02', at=.12, semi=-4, g=0), low(80, 38, .4, at=.1, g=-5), H(M + 'GOREBone_BonesBreaking_OS_02', long=.2, at=.75, g=-6, semi=-3), verb=.18, size=1.0),
  Big_jaws_clap_shut=lambda: mix(beast(9, 0, -4, -5, .6), k('wood-heavy', 2, at=.34, semi=-8, lp=2200), H(BONES[1], long=.25, at=.34, semi=-6, g=-1), T(SLIME[1], .06, .5, at=.36, g=-8, semi=-4), low(110, 48, .22, at=.34, g=-4), verb=.12))
again('burrower-death',
  Whimper_and_a_heavy_flop=lambda: mix(T('f:basset-hound-howl-115423', 1.0, 1.9, semi=-9, g=-2, lp=3000, fo=.4), H('s:00319', at=.7, semi=-6), low(75, 34, .6, at=.7, g=-2), T('g:winter-walking-on-snow-covered-gravel-05', 0, .5, at=.7, semi=-5, g=-5), verb=.15),
  Roar_breaks_into_a_gurgle=lambda: mix(T('g:creature-roar-03', 0, .8, semi=-5), T('g:creature-burble-01', 0, .9, at=.5, semi=-7, g=-5), *belly(.72), T('g:winter-walking-on-snow-covered-gravel-07', 0, .5, at=.74, semi=-5, g=-6), verb=.15),
  Breathes_out_for_the_last_time=lambda: mix(beast(12, 0, 0, -4, .7), *belly(.65, 0), T('g:creature-snore', 0, 1.3, at=.9, semi=-6, g=-6, lp=1600, fo=.9), verb=.14),
  Falls_and_the_tunnel_caves_in=lambda: mix(beast(7, 0, 0, -5, .9), *belly(.65, 0), rock(1, .75, -2, -4, 1.0), rock(6, 1.0, -5, -6, 1.2), low(55, 28, .9, at=.75, g=-5), verb=.18, size=1.1, hp=26))

# "Needs to be a beefier version of the knight dies sound", of which `Scatter and roll` was picked: the same thing, far heavier.
pieces = lambda k_, gaps: [l for part in fallapart(k_, gaps) for l in part()]
pot = lambda i, at, g, semi=-10: g_(f'kenney-rpg-metal-pot-{i}', at, g, semi, .5)
ground = lambda at, g=0, k_=0: [low(70, 28, .7, at=at, g=g), T('f:metal-boom-209772', .04, .8, at=at, semi=-9 + k_, g=g - 3), H('s:00319', at=at, semi=-8, g=g - 1)]
again('armour-death',
  Giant_scatter_and_roll=lambda: mix(*pieces(-10, (.0, .16, .34, .58, .9)), *ground(.0, -2), *ground(.36, -5, 2), pot(2, 1.05, -8), pot(3, 1.4, -12), verb=.35, size=1.5, hp=26),
  All_that_iron_at_once=lambda: mix(H(M + 'DOORMetl_HatchClose_OS_01', long=.6, semi=-9), *ground(.02, 1), *pieces(-9, (.05, .2, .32, .5, .75, 1.1)), pot(1, 1.3, -9, -11), verb=.35, size=1.5, hp=26),
  Kneels_then_comes_apart=lambda: mix(*ground(0, -6, 3), metal(1, .02, -6, -8), T(M + 'WOODFric_CreaksCreepy_OS_02', 0, .5, at=.2, semi=-9, g=-13), *ground(.66, 1), *pieces(-10, (.68, .84, 1.02, 1.3, 1.65)), pot(2, 1.95, -10), verb=.35, size=1.5, hp=26))
# "Fade out the wings buzzing sound and then a small splat as it lands"
splat = lambda at, g=0, semi=4: [T(SLIME[1], 1.96, 2.19, at=at, semi=semi, g=g), k('soft-medium', 1, at=at, semi=4, g=g - 7)]
def falling(a, secs, k0, k1, g=0):
    """The buzz, lower and quieter all the way down."""
    x = load(FLY)[int(a * RATE):int((a + secs * 1.6) * RATE)]; n = int(secs * RATE); t = np.arange(n) / n
    at = np.cumsum(2 ** ((k0 + (k1 - k0) * t) / 12)); y = np.interp(at, np.arange(len(x)), x)
    y = passes(y, hp=170) * (1 - t) ** 1.3
    return raw(y, 0, g, fi=.02, fo=.05)
again('wasp-death',
  Buzz_fades_and_a_small_splat=lambda: mix(falling(4.0, .95, -2, -9), *splat(.95, -4), verb=.08),
  Spirals_down_and_lands_wet=lambda: mix((0, add([falling(5.5, 1.1, 0, -14)]) * (1 - .45 * np.sin(2 * np.pi * 6 * np.arange(len(add([falling(5.5, 1.1, 0, -14)]))) / RATE) ** 2)), *splat(1.1, -3, 2), H(BONES[2], long=.08, at=1.11, g=-14, semi=6), verb=.08),
  Short_fade_and_a_tiny_plop=lambda: mix(falling(7.0, .7, -3, -8), g_('mud-mud-12', .72, -5, 3, .2), k('soft-medium', 3, at=.72, g=-9, semi=6), verb=.08))
# "A mix of the two brute sounds, the wind up and the slam, but a little different": `Straining lift`, then `Massive metal slam`.
strain = lambda semi=-7, g=0, secs=.7: T(OGRE('Effort'), 0, secs, semi=semi, g=g, fo=.15)
joints = lambda i, at, g=-10: T(GEAR[i], 0, .5, at=at, g=g, semi=-8, lp=2500)
mass = lambda at, semi=-7, g=0: [T(M + 'DOORMetl_HatchClose_OS_01', .09, 1.1, at=at, semi=semi, g=g), low(80, 28, .8, at=at, g=g), T(CLANG[0], 0, .4, at=at, semi=semi + 1, g=g - 3)]
again('hammerer-attack', kind='big',
  Strains_and_slams=lambda: mix(strain(-8), joints(0, .1), joints(2, .4), *mass(.75, -8), anvil(.75, -9, -9), sat=.8, verb=.28, size=1.1, hp=25),
  Heave_and_the_forge_shakes=lambda: mix(strain(-6, -2, .8), joints(3, .15), T(WHOOSH[2], 0, .4, at=.5, semi=-9, g=-7), *mass(.8, -6), T('f:rock-drop-381155', 0, 1.2, at=.82, g=-10, semi=-4), low(55, 24, .9, at=.8, g=-1), sat=.8, verb=.28, size=1.2, hp=25),
  Growls_it_up_and_drops_it=lambda: mix(T('f:growl-261149', 2.5, 3.3, semi=-7, g=-4, fi=.15), strain(-9, -2), *mass(.7, -9, 0), H('f:sledgehammer-hitting-spike-351312', 2, long=.5, at=.7, semi=-8, g=-6), sat=.8, verb=.28, size=1.1, hp=25))
# "Needs a bit more of a buzz and wind to it"
heli = lambda a, secs, at=0, g=0, semi=9, **q: T('f:model-helicopter-in-a-city-plaza-416418', a, a + secs * 2 ** (semi / 12), at=at, g=g, semi=semi, **{**dict(fi=.12, fo=.3, hp=140), **q})
gust = lambda secs, at=0, g=0, semi=0: T('f:swosh-windy-36-60023', 0, min(.4, secs), at=at, g=g, semi=semi, fi=.08, fo=.15, lp=5000)
again('drone-step',
  Buzzing_rotors_and_a_gust=lambda: mix(heli(2, 1.1), buzzing(5.0, 1.0, -3, -7), T(WHOOSH[2], 0, .55, at=.2, g=-5, semi=-3), gust(.4, .3, -6), verb=.06),
  Angry_little_propellers=lambda: mix(whine(1.0, 0, -3, 4), buzzing(6.0, 1.0, 0, -4), heli(5, 1.0, 0, -3, 14), T(WHOOSH[4], 0, .5, at=.25, g=-7), verb=.06),
  Flies_past_your_ear=lambda: mix(swell(heli(3, 1.2, 0, 0, 7, fo=.55), .55), swell(buzzing(4.0, 1.1, -5, -3, fo=.5), .5), T(WHOOSH[1], 0, .6, at=.3, g=-3, semi=-4), T(M + 'WHSH_WhooshMedium_OS_02', at=.35, g=-7, semi=-3), verb=.08))
# "Should be gunfire, a weaker version of the machine gun"
burst = lambda ref, a, long, n, every, g=0, semi=0, **q: [night.shot(ref, a, long, at=i * every, g=g - (i % 2) * 1.5, semi=semi + (i % 3) * .4, down=24, ratio=3, fall=.06, **q) for i in range(n)]
again('drone-attack', kind='shot',
  Short_light_burst=lambda: mix(*burst('w:X_39P', 1.408, .3, 5, .085, semi=2, hp=130), verb=.12, size=.7, sat=.6),
  Little_rattling_gun=lambda: mix(*burst('w:A_42P', .938, .3, 6, .07, semi=4, hp=150), *[T(CLANG[4], 0, .05, at=.07 * i, g=-17, semi=6) for i in range(6)], verb=.1, size=.6, sat=.6),
  Three_and_three=lambda: mix(*burst('w:X_39P', 1.408, .3, 3, .075, semi=3, hp=130), *[(at + .34, x) for at, x in burst('w:X_39P', 1.408, .3, 3, .075, -1, 3, hp=130)], H('m:BLLTShel_ShellCasingMetal_OS_01', long=.3, at=.55, g=-18), verb=.12, size=.7, sat=.6))

# Nearly right.
locks = lambda: [l for i in range(2) for l in (*piston(.18 * i, -1, -7), H('g:kenney-impact-impact-plate-heavy-000', long=.3, at=.18 * i, semi=-11, g=-3))]
again('door',  # "remove the last bang note and it's good"
  Locks_blow_and_steel_rolls_away=lambda: mix(*locks(), T('f:depressurization-of-the-brakes-of-a-train-140036', .4, 1.5, at=.36, semi=-5, g=-6, fi=.02, fo=.8), grind(.5, 1.5, -3, -13), low(50, 40, 1.4, at=.5, g=-9, fi=.2), sat=.7, hp=22, verb=.3, size=1.8, bright=2400, fo=.5),
  Locks_blow_and_it_glides_open=lambda: mix(*locks(), T('f:depressurization-of-the-brakes-of-a-train-140036', .4, 1.9, at=.36, semi=-6, g=-5, fi=.02, fo=1.1), grind(.5, 1.2, -5, -14), hiss(.4, .8, 1.55, -14, semi=-5, lp=2500, fo=.3), sat=.7, hp=22, verb=.3, size=1.8, bright=2200, fo=.5))
again('axe-swing', keep=['Heave and swing'],  # "needs to be beefier than the sword one"
  Bigger_heave_and_swing=lambda: mix(T(EFFORT[0], g=-6, semi=-5), T(WHOOSH[1], 0, .55, at=.12, semi=-9), T(WHOOSH[2], 0, .55, at=.14, semi=-11, g=-2), low(85, 38, .35, at=.18, g=-3), H('s:00269', long=.35, g=-14), sat=1, verb=.09),
  Tears_the_air_in_half=lambda: mix(T(EFFORT[1], g=-8, semi=-4), T(M + 'WHSH_WhooshMedium_OS_01', at=.1, semi=-9), T('f:metal-pipe-swing-1-421094', .05, .4, at=.12, g=-3, semi=-7), T(WHOOSH[5], 0, .55, at=.14, semi=-10, g=-1), low(95, 36, .4, at=.17, g=-2), sat=1.2, verb=.1))
again('pirate-air', kind='hush',  # "without the creaking, just the waves quiet in the background"
  Quiet_waves=under(AMB('WATRWave_OceanWaves_LOOP_01'), 2, 14, lp=2500),
  Slow_swell_far_below=under(AMB('WATRWave_OceanWaves_LOOP_01'), 4, 15, semi=-4, lp=1300),
  Small_waves_on_a_shore=under('f:waves-on-the-shore-317658', 3, 15, lp=2200))
again('jungle-door',  # "lower the volume of the leaves and overlap them with the door, like the door is pushing the leaves"
  Stone_door_pushes_through=lambda: mix(T('f:stone-dropping-onto-ground-369981', .4, .6, g=-4, semi=-4), drag(.05, -2, -8, 1.6), low(65, 35, 1.4, at=.05, g=-8), leaves(2, .25, -13, 0, 1.0), leaves(1, .8, -15, -2, .8), verb=.2),
  Slab_slides_and_leaves_brush_it=lambda: mix(drag(0, 0, -10, 1.9), low(58, 36, 1.7, g=-7, fi=.1), leaves(3, .15, -15, 1, .8), g_('equipment-wood-twigs-break-01', .6, -18, -2, .2), leaves(2, .75, -13, 0, 1.0), T('f:stone-dropping-onto-ground-369981', .4, .6, at=1.75, g=-7, semi=-7), verb=.22))
again('jungle-air', kind='hush',  # "should be quieter"
  Night_insects_far_off=under(AMB('AMBForst_Night_LOOP_01'), 3, 14, lp=5000),
  Night_insects_hardly_there=under(AMB('AMBForst_Night_LOOP_01'), 5, 14, lp=2600, semi=-1))
again('cinder-death',  # "fade out at the end like his fuse has gone out"
  Quenched_and_fades_away=lambda: mix(T('f:burning-fire-steam-213802', 2, 4.4, fi=.01, fo=2.1, hp=500), H(STONE, long=.2, g=-10, semi=3), (0, dies(T('f:fire-wood-crackle-dry-418274', .22, .6, g=-9)[1], .2)), verb=.15, fo=.6),
  Fuse_burns_out=lambda: mix((0, dies(T('f:burning-fire-steam-213802', 2, 4.6, fi=.01, fo=1.6, hp=700)[1], .75, .15)), *[T(DRY, a, b, at=t, g=g) for a, b, t, g in ((2.95, 3.06, .35, -10), (2.7, 2.76, .8, -15), (2.95, 3.06, 1.35, -21))], H(STONE, long=.2, g=-9, semi=3), verb=.15, fo=.6))
