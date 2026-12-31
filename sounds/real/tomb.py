"""The desert tomb, which had no sounds of its own: the scarab swarm, the mummy, the statue, and the place itself."""
import numpy as np
from dsp import RATE, load
from mix import T, db, fade, low, mix, passes, raw
from missing import BUG, H, OGRE, SMALL, STONE, TROLL, WHOOSH, row, slice_, swell
from night import ADDED, dies, thud
from places import AMB, creak, drag, ev, under
from spec import BONES, CLANG, CRACKLE, DRY, M, SLIME
from worlds import click, snap
import night
from again import ROUND, beast, g_, heap, k, rock, soil

NEWEST = {}   # id: pack, for settle_december.py
def new(i, pack, kind, name, **versions):
    night.new(pack, i, pack, kind, name, **versions); ROUND[i] = night.NEW[i]; NEWEST[i] = pack
def tomb(i, kind, name, **versions): new(i, 'tomb', kind, name, **versions)
def walk(every, count, one, verb=.12, **q): return lambda: mix(*row(every, count, one), verb=verb, **q)

# The swarm: "needs to be lots of littler noises" (its attack). So every sound of it is dozens of legs or jaws, none louder than the next.
def many(ref, spans, n, secs, seed, semi=(2, 9), loud=(-9, 0), rise=0.0, thin=0.0, at=0.0, g=0, hp=350, lp=11000):
    """`n` tiny pieces scattered over `secs`. `thin` makes them fewer towards the end, `rise` lets them come up from nothing."""
    r = np.random.default_rng(seed); x = load(ref); n_ = int((secs + .2) * RATE); y = np.zeros(n_)
    for _ in range(n):
        a, b = spans[r.integers(len(spans))]; t = r.random() ** (1 + thin * 1.6) * secs
        p = x[int(a * RATE):int(b * RATE)]; v = 2 ** (r.uniform(*semi) / 12); p = np.interp(np.arange(0, len(p) - 1, v), np.arange(len(p)), p)
        p = fade(p / (np.abs(p).max() + 1e-9), .0005, .012) * db(r.uniform(*loud)) * (min(1, t / rise) if rise else 1)
        i = int(t * RATE); y[i:i + len(p)] += p[:n_ - i]
    return raw(passes(y, hp=hp, lp=lp), at, g, fi=.003, fo=.08)
LEGS = ('f:dog-walking-on-laminate-260808', [(.245, .3), (1.02, 1.07), (1.53, 1.58), (4.04, 4.075), (4.46, 4.485)])
JAWS = [(BONES[0], [(.04, .09), (.12, .16)]), (BONES[1], [(.0, .05), (.08, .12)]), (BONES[2], [(.0, .05), (.1, .14)])]
chit = lambda at, g=0, semi=3, n=1, long=.25: H(BUG(n), long=long, at=at, g=g, semi=semi)
jaws = lambda n, secs, seed, **q: [many(ref, spans, n // 3, secs, seed + i, **q) for i, (ref, spans) in enumerate(JAWS)]
sandy = lambda i, at=0, g=0, semi=0, **q: H(f'g:terrain-sand-{"left" if i % 2 else "right"}-{1 + i % 3}', at=at, g=g, semi=semi, **{**dict(long=.32), **q})
tomb('scarabs-step', 'step', 'Scarabs move',
  Hundreds_of_little_legs=lambda: mix(many(*LEGS, 110, 1.1, 1, rise=.1), sandy(0, 0, -14, 3), sandy(1, .5, -15, 4), verb=.06),
  Rustle_over_the_sand=lambda: mix(many(*LEGS, 60, 1.0, 2, semi=(5, 12)), T('f:pebbles-on-the-beach-02-245681', .1, 1.2, g=-7, semi=5, hp=900, fi=.1, fo=.3), verb=.06),
  Clicking_wave=lambda: mix(many(*LEGS, 80, 1.2, 3, semi=(-2, 5), rise=.5), *[chit(.1 + .3 * i, -12, 5 + i, 1 + i % 3, .15) for i in range(3)], verb=.08))
tomb('scarabs-attack', 'effect', 'Scarabs attack',
  Dozens_of_tiny_bites=lambda: mix(*jaws(66, .75, 4, semi=(6, 14), loud=(-7, 0)), many(*LEGS, 50, .8, 5, g=-8), verb=.05),
  They_pour_over_you=lambda: mix(many(*LEGS, 120, .9, 6, rise=.3), *jaws(42, .55, 7, semi=(7, 14), at=.35, g=-1), *[H(slice_, long=.07, at=.4 + .07 * i, g=-13, semi=7 + i % 4) for i in range(6)], verb=.05),
  Nips_and_chitters=lambda: mix(*jaws(48, .7, 9, semi=(8, 15)), *[chit(.05 + .13 * i, -9, 6 + i % 3, 1 + i % 3, .12) for i in range(5)], many(SLIME[1], [(1.96, 2.02), (2.05, 2.1)], 14, .7, 11, semi=(5, 11), g=-11), verb=.05))
tomb('scarabs-hurt', 'effect', 'Scarabs hurt',
  Some_of_them_crack=lambda: mix(*jaws(21, .16, 12, semi=(1, 7)), chit(.03, -7, 4, 2), many(*LEGS, 25, .4, 13, at=.08, g=-9), verb=.06),
  Scatter=lambda: mix(snap(1, 0, 0, 5), many(*LEGS, 70, .6, 14, thin=1, at=.03, g=-3), verb=.06),
  Shrill_and_crunch=lambda: mix(snap(0, 0, -1, 6), snap(2, .05, -5, 8), chit(.02, -3, 7, 1), chit(.1, -7, 9, 3), verb=.06))
tomb('scarabs-death', 'effect', 'Scarabs die',
  Last_of_them_drop=lambda: mix(*jaws(27, .3, 15, semi=(0, 6)), many('g:kenney-casino-die-throw-1', [(.155, .2), (.21, .27)], 22, 1.0, 16, semi=(2, 9), thin=.8, at=.12, g=-3), verb=.08),
  Shells_rain_on_stone=lambda: mix(snap(1, 0, 0, 2), many('g:kenney-impact-impact-wood-light-001', [(.0, .05)], 34, .9, 17, semi=(6, 14), thin=.6, at=.06), chit(.02, -10, 1, 2, .4), verb=.12),
  Chitter_dies_away=lambda: mix(many(*LEGS, 90, 1.1, 18, thin=1.4), *[chit(.18 * i + .02 * i * i, -4 - 3 * i, 5 - 2 * i, 1 + i % 3, .16) for i in range(5)], verb=.08))

# The mummy: old, dry, wrapped in cloth. Its voice is one of the zombies, lower and with the brightness taken off.
moan = lambda i, at=0, g=0, semi=-3, secs=1.6, **q: T(f'g:zombies-zombie-{i}', 0, secs, at=at, g=g, semi=semi, **{**dict(lp=3200, fo=.2), **q})
cloth = lambda i, at=0, g=0, semi=0, long=.4: H(M + f'CLOTHMvmt_ClothingMovement_OS_0{1 + i % 4}', long=long, at=at, g=g, semi=semi)
rip = lambda r, at=0, g=0, semi=-3, long=.35, **q: H(f's:{r}', long=long, at=at, g=g, semi=semi, **{**dict(lp=6500), **q})
shuffle = lambda i, at=0, g=0: [T('f:footstep-drag-indoors-221650', 2.75, 3.2, at=at, g=g - 4, semi=-1 - i % 2, lp=4500), sandy(i, at, g, -2), cloth(i, at + .05, g - 8)]
bones = lambda at, g=0, n=7, seed=3, secs=.7, semi=(-6, 2): many('g:kenney-impact-impact-wood-medium-001', [(.0, .09)], n, secs, seed, semi=semi, loud=(-8, 0), at=at, g=g, hp=150, lp=5000)
tomb('mummy-step', 'step', 'Mummy moves',
  Drags_one_foot=walk(.62, 3, lambda i: [*shuffle(i), soil(i, .28, -6, 0, .2)]),
  Wrappings_on_stone=walk(.6, 3, lambda i: [cloth(i, 0, 0, -2, .35), H('g:steps-footstep-stone-01', i, long=.2, at=.03, g=-7, lp=2500), sandy(i, .1, -8, -3)]),
  Dry_creaking_steps=walk(.65, 3, lambda i: [soil(i, 0, 0, -2, .25), snap(i, .06, -15, -4), cloth(i, .1, -9), T(M + 'WOODFric_CreaksCreepy_OS_01', .1 * i, .1 * i + .25, at=.08, g=-15, semi=-3)]))
tomb('mummy-attack', 'effect', 'Mummy attacks',
  Groans_and_claws=lambda: mix(moan(17, 0, 0, -3, 1.0), T(WHOOSH[0], 0, .4, at=.2, g=-7, semi=-3), rip('00230', .33, -2, -2), k('punch-medium', 1, at=.33, g=-5, semi=-3), verb=.16),
  Lunges_with_both_hands=lambda: mix(moan(3, 0, -1, -4), cloth(0, .1, -7), k('punch-heavy', 0, at=.28, semi=-2), k('punch-heavy', 2, at=.38, g=-3, semi=-4), H('g:break-falling-01', long=.4, at=.4, g=-16), verb=.16),
  Dry_rasp_and_a_swipe=lambda: mix(moan(9, 0, 0, -7, 1.4), T(SMALL[1], at=.2, semi=-4, g=-5), H(slice_, at=.3, g=-3, semi=-4), sandy(2, .3, -9), verb=.16))
tomb('mummy-pull', 'effect', 'Mummy pulls you in',
  Bandage_flies_and_tightens=lambda: mix(T('f:throwing-whip-effect-346373', 0, .5, semi=-2, g=-1), cloth(2, .12, -6, 2), rip('00849', .3, -4, -5, .5), T(M + 'WOODFric_CreaksCreepy_OS_01', 0, .5, at=.42, g=-9, semi=2), moan(15, .35, -5, -4), verb=.14),
  Cloth_snaps_taut=lambda: mix(T(WHOOSH[3], 0, .45, semi=-1, g=-2), H(M + 'CLOTHFlp_FlagFlapping_LOOP_01', 2, long=.3, at=.2, g=-3, semi=2), k('punch-medium', 2, at=.32, g=-3, semi=2), cloth(1, .4, -5, -3, .6), verb=.14),
  Reels_you_over_the_sand=lambda: mix(T('f:throwing-whip-effect-346373', 0, .45, semi=-4, g=-2), T('f:footstep-drag-indoors-221650', 2.6, 3.25, at=.38, g=-2, semi=-2, lp=4000), sandy(0, .45, -4), sandy(1, .7, -7), moan(18, .3, -6, -3, 1.0), verb=.14))
tomb('mummy-hurt', 'effect', 'Mummy hurt',
  Dusty_groan=lambda: mix(moan(12, 0, 0, -4, .6), sandy(1, 0, -8, -2), cloth(3, .03, -10), verb=.14),
  Cough_of_sand=lambda: mix(moan(24, 0, 0, -5, .4), H('g:creature-cough-02', long=.3, semi=-6, g=-5, lp=2500), sandy(0, .08, -5), verb=.14),
  Creaks_and_moans=lambda: mix(moan(21, 0, 0, -5, .7), snap(2, 0, -9, -5), T(M + 'WOODFric_CreaksCreepy_OS_02', 0, .3, at=.05, g=-13), verb=.14))
tomb('mummy-death', 'effect', 'Mummy falls to pieces',
  Collapses_into_dust=lambda: mix(moan(16, 0, -2, -5, 1.2), bones(.45, 0, 9), H('s:00319', at=.62, g=-3, semi=-3), T('g:break-falling-03', 0, .9, at=.6, g=-7, semi=-2), sandy(2, .75, -5, -3), verb=.18),
  Bones_and_bandages=lambda: mix(moan(19, 0, -3, -5, .8), cloth(1, .3, -4, -3, .6), bones(.4, 0, 14, 5, .8), *[snap(i, .45 + .17 * i, -6 - i, -3) for i in range(3)], verb=.18),
  Long_sigh_and_a_heap=lambda: mix(moan(1, 0, 0, -8, 1.0, fo=.4), soil(1, .65, -1, -5, .4), bones(.62, -5, 8, 7), T('f:pebbles-on-the-beach-02-245681', .1, 1.4, at=.7, g=-11, semi=-3, fo=.8), verb=.18))
tomb('mummy-rise', 'warn', 'Mummy gets up again',
  Bones_find_each_other=lambda: mix(many('g:kenney-impact-impact-wood-medium-001', [(.0, .09)], 16, .9, 21, semi=(-5, 4), rise=.7, hp=150, lp=5000), cloth(0, .4, -7, 0, .7), moan(17, .75, 0, -5, 1.4), verb=.18),
  Sand_runs_backwards=lambda: mix(T('f:pebbles-on-the-beach-02-245681', .1, 1.4, g=-3, semi=-3, back=True, fi=.5, fo=.03), low(60, 90, .5, at=.6, g=-13, fi=.3), snap(1, 1.1, -4, -4), moan(16, 1.0, 0, -6, 1.4), verb=.18),
  Wakes_with_a_groan=lambda: mix(moan(18, 0, -2, -6, 1.1, fi=.3), *[snap(i, .3 + .22 * i, -7, -2) for i in range(3)], cloth(2, .5, -6, -2, .7), soil(0, 1.05, -5, -3), verb=.18))

# The statue: a man of stone twice your size. Everything it does is stone on stone; it has no voice.
scrape = lambda at, secs=.6, g=0, semi=-9, **q: T(M + 'WOODFric_LargeWoodMetalDrag_OS_01', .3, .3 + secs * 2 ** (semi / 12), at=at, g=g, semi=semi, **{**dict(lp=1700, hp=60, fi=.04, fo=secs * .3), **q})
block = lambda at, g=0, semi=-6, n=0: [H(STONE, at=at, g=g, semi=semi, long=.4), H('g:break-rock-hit-01', at=at, g=g - 4, semi=semi, long=.3), k('mining', n, at=at, g=g - 3, semi=semi + 1, lp=4000, hp=170), low(82, 38, .35, at=at, g=g - 9)]
tomb('statue-step', 'step', 'Statue moves',
  Stone_foot_grinds=walk(.8, 2, lambda i: [scrape(0, .4, -7), *block(.32, 0, -7, i)], .25, size=1.0),
  One_heavy_tread_at_a_time=walk(.75, 3, lambda i: [*block(0, 0, -8 + i % 2, i), sandy(i, .06, -13, -4)], .28, size=1.1),
  Slab_after_slab=walk(.8, 2, lambda i: [scrape(0, .55, -3, -11), H('s:00319', at=.5, semi=-8), low(70, 32, .35, at=.5, g=-5), rock(1 + i, .52, -14, -2, .3)], .25, size=1.0))
tomb('statue-attack', 'big', 'Statue attacks',
  Stone_fist_comes_down=lambda: mix(scrape(0, .4, -8), T(WHOOSH[2], 0, .45, at=.2, semi=-10, g=-6), *block(.5, 0, -7), rock(3, .55, -9, -3, .6), verb=.25, size=1.1, hp=26),
  Arm_swings_like_a_gate=lambda: mix(scrape(0, .55, -4, -7), T(WHOOSH[1], 0, .5, at=.25, semi=-9, g=-4), k('punch-heavy', 1, at=.55, semi=-7), *block(.55, -2, -5, 2), verb=.25, size=1.1, hp=26),
  Boulder_of_a_blow=lambda: mix(T(WHOOSH[5], 0, .5, semi=-11, g=-5), T('f:rock-drop-381155', 0, 1.2, at=.4, semi=-5), *block(.4, 1, -9, 1), verb=.25, size=1.1, hp=26))
tomb('statue-wake', 'warn', 'Statue wakes up',
  Dust_falls_and_it_turns=lambda: mix(T('g:break-rock-falling-04', 0, .8, g=-9, semi=2), scrape(.35, 1.0, 0, -10), low(48, 62, .9, at=.3, g=-9, fi=.3), *block(1.4, -5, -8), verb=.3, size=1.4),
  Cracks_loose=lambda: mix(g_('break-rock-breaking-02', 0, -2, -3, .5), g_('break-rock-breaking-01', .35, -5, -6, .5), scrape(.55, .7, -3, -9), sandy(1, .7, -8, -2), verb=.3, size=1.4),
  Deep_stone_hum=lambda: mix(swell(T('v:Didgeridoo1_Sus2_Main.wav', 1, 2.5, semi=-5, lp=700, g=-3, fo=.4), .8), scrape(.5, .8, -2, -12), rock(5, 1.0, -9, -2, .6), verb=.35, size=1.6))
tomb('statue-doze', 'effect', 'Statue goes still',
  Settles_back_into_stone=lambda: mix(scrape(0, .8, -2, -11, fo=.3), *block(.75, -3, -9), sandy(0, .85, -10, -4), verb=.3, size=1.4),
  Grinds_to_a_halt=lambda: mix((0, dies(scrape(0, 1.2, 0, -10)[1], .5, .2)), H('s:00319', at=.95, semi=-9, g=-2), T('f:pebbles-on-the-beach-02-245681', .1, 1.2, at=.95, g=-15, semi=-1, fo=.6), verb=.3, size=1.4))
tomb('statue-smash', 'big', 'Statue smashes a crate',
  Tomb_box_in_pieces=lambda: mix(*block(0, 0, -6), g_('break-rock-breaking-03', .01, 0, -4, .8), rock(2, .12, -4, -2, 1.0), rock(7, .3, -8, 0, .8), verb=.22, size=1.0, hp=26),
  Straight_through_the_stone=lambda: mix(T('f:rock-drop-381155', 0, 1.4, semi=-4), *block(0, -1, -8, 3), H('s:00395', long=.5, at=.02, semi=-6, g=-5), rock(6, .15, -5, -1, 1.2), verb=.22, size=1.0, hp=26))
tomb('statue-hurt', 'effect', 'Statue hurt',
  Chips_off_it=lambda: mix(k('mining', 1, semi=-1, lp=6000, hp=190), g_('break-rock-hit-01', 0, -3, -2, .3), rock(5, .05, -9, 3, .5), verb=.18, size=.9),
  Dull_boulder=lambda: mix(*block(0, 0, -4, 2), rock(8, .08, -13, 2, .4), verb=.18, size=.9),
  Shifts_with_a_grind=lambda: mix(H(STONE, long=.3, semi=-3), scrape(.05, .35, -6, -6), verb=.18, size=.9))
tomb('statue-death', 'big', 'Statue comes down',
  Breaks_at_the_knees=lambda: mix(g_('break-rock-breaking-01', 0, -2, -4, .5), scrape(.1, .6, -7, -8), *block(.72, 1, -9), T('f:rock-drop-381155', 0, 1.8, at=.74, semi=-5, g=-2), rock(1, .85, -5, -4, 1.2), rock(6, 1.2, -9, -2, 1.0), low(52, 24, 1.2, at=.72, g=-3), verb=.3, size=1.5, hp=24),
  Falls_all_in_one_piece=lambda: mix(scrape(0, .8, -4, -12), low(48, 26, 1.4, at=.75, g=0), H('s:00319', at=.75, semi=-10, g=-1), H(STONE, at=.76, semi=-9), T('f:metal-boom-209772', .04, .9, at=.75, semi=-12, g=-8, lp=700), rock(3, .85, -8, -4, 1.2), verb=.32, size=1.6, hp=24),
  Crumbles_from_the_top=lambda: mix(rock(2, 0, -5, 0, .7), rock(4, .3, -3, -2, .8), g_('break-rock-breaking-03', .55, -1, -5, .7), *block(.7, 0, -8), rock(9, .8, -2, -5, 1.4), T('f:pebbles-on-the-beach-02-245681', .1, 1.6, at=1.3, g=-12, semi=-2, fo=1.0), verb=.3, size=1.5, hp=24))

# The place. Sand on stone, a slab for a door, and air that has not moved for three thousand years.
tomb('tomb-floor', 'step', 'Desert tomb: footsteps',
  Sand_over_flagstones=walk(.45, 5, lambda i: [H(f'g:terrain-stone-{"left" if i % 2 else "right"}-{1 + i % 3}', long=.3, g=-2, semi=-1), sandy(i, .01, -3)], .3, size=1.3),
  Soft_sand=walk(.47, 5, lambda i: [sandy(i, 0, 0, -1), H('s:03981', i, long=.3, g=-5)], .15, size=1.0),
  Gritty_boots_in_a_vault=walk(.47, 5, lambda i: [H(M + f'FEETHmn_ShoeConcreteWalk_OS_0{1 + i % 5}', long=.3, semi=-2, g=-2), H('s:00676', i, long=.25, g=-7, hp=500)], .45, size=1.9))
tomb('tomb-door', 'big', 'Desert tomb: door',
  Great_slab_slides_away=lambda: mix(H(STONE, long=.3, g=-7, semi=-5), scrape(.1, 1.9, 0, -11), low(52, 36, 1.8, at=.1, g=-7, fi=.15), T('f:pebbles-on-the-beach-02-245681', .1, 1.7, at=.4, g=-13, semi=-2, fo=.9), *block(2.0, -5, -9), verb=.35, size=1.8),
  Slab_rises_and_sand_pours=lambda: mix(*[H('m:CHAINMvmt_ChainsCreepy_OS_02', i, long=.25, at=.3 * i, g=-17, semi=-8) for i in range(5)], scrape(.05, 1.7, -2, -9), sandy(0, .5, -9, -3), T('f:steps-sand-beach-74924', .5, 2.2, at=.5, g=-11, semi=-3, fi=.3, fo=1.0), H('s:00319', at=1.8, semi=-8, g=-4), verb=.35, size=1.8),
  Seal_cracks_then_stone_rolls=lambda: mix(g_('break-rock-breaking-02', 0, -3, -4, .5), rock(5, .12, -10, 0, .5), *[H(STONE, long=.2, at=.5 + .22 * i, g=-6 - .6 * i, semi=-9 + i % 2) for i in range(6)], scrape(.45, 1.5, -3, -12), low(50, 32, 1.6, at=.45, g=-8, fi=.2), verb=.35, size=1.8))
tomb('tomb-air', 'hush', 'Desert tomb: background',
  Still_vault_and_falling_sand=under(AMB('AMBHome_RoomTone_LOOP_01'), 1, 14, ev(2.5, 'f:pebbles-on-the-beach-02-245681', .1, 1.6, -9, semi=3, hp=700, fi=.3, fo=.9), ev(8.8, 'f:pebbles-on-the-beach-02-245681', .1, 1.5, -13, semi=6, hp=900, fi=.3, fo=.9), lp=2600, hp=170),
  Breath_of_the_desert=under('f:soft-wind-blowing-337692', 1, 10, ev(3, 'g:terrain-sand-left-2', 0, .3, -16, semi=-4), semi=-3, lp=1000, hp=230),
  Torches_and_a_far_draught=under(CRACKLE, 1, 13, hp=300, lp=3500, g=-6))
