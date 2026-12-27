"""What was still silent in the game: more weapons, and the five bosses. The other worlds' enemies are in worlds.py.
Ids are those of ../catalog.ts where it has one. The notes beside the sounds are from ../PICKS.md."""
import numpy as np
from dsp import RATE, envelope, load
from mix import T, low, mix, raw
from spec import BONES, CAMP, CLANG, CRACKLE, DEEP, DROP, DRY, EXPLODE, GEAR, HURT, M, SHARP, SHOE, SLIME, SPLASH, hiss, ring, sound

def parts(x, gap=0.1, below=26):
    """Where each separate sound in a recording begins and ends, in seconds."""
    e = envelope(x); on = np.nonzero(e > e.max() * 10 ** (-below / 20))[0]
    ends = np.nonzero(np.diff(on) > gap / 0.005)[0]
    return [(on[i] * 0.005, (on[j] + 1) * 0.005) for i, j in zip(np.r_[0, ends + 1], np.r_[ends, len(on) - 1])]

def H(ref, n=0, long=None, **k):
    """The n-th separate sound in a recording, so that nothing has to be timed by hand."""
    h = parts(load(ref))
    a, b = h[n % len(h)]
    return T(ref, max(0, a - 0.008), a + long if long else b + 0.03, **k)

def row(every, count, one, wobble=0.0):
    """`one(i)` gives the layers of the i-th step."""
    return [(at + i * every + wobble * ((i % 2) - 0.5), x) for i in range(count) for at, x in one(i)]

def swell(x_at, rise):
    """A take that grows: something sucked in or building up."""
    at, x = x_at
    n = min(len(x), int(rise * RATE)); x = x.copy(); x[:n] *= np.linspace(0, 1, n) ** 2
    return at, x

VOX = M + 'VOXMale_Male0{}{}_OS_0{}'
EFFORT = [M + f'VOXEfrt_Male0{i}Effort_OS_01' for i in (1, 2)]
OGRE = lambda what, i=1: M + f'CREAHmn_Ogre{what}_OS_0{i}'
TROLL = lambda what, i=1: M + f'CREAHmn_Troll{what}_OS_0{i}'
GIANT = lambda what, i=1: M + f'CREAHmn_Giant{what}_OS_0{i}'
WHOOSH = [M + f'SWSH_Swoosh_OS_0{i}' for i in (1, 2, 3, 4, 5, 6)]
SMALL = [M + f'WHSH_WhooshSmall_OS_0{i}' for i in (1, 2, 3)]
STAB = 'f:knife-stab-411743'
chop = 'g:kenney-rpg-chop'; slice_ = 'g:kenney-rpg-knife-slice'
STONE = 'f:stone-dropping-onto-ground-369981'

# Weapons in the game

sound('you', 'dagger-swing', 'quiet',  # "more swooshy and quiet like sneaking"
  Two_soft_swishes=lambda: mix(T(WHOOSH[0], 0, .35, semi=3, lp=7000), T(WHOOSH[3], .03, .36, at=.19, g=-4, semi=5), H('s:00269', long=.3, at=0, g=-16), verb=.06),
  Sleeve_and_steel=lambda: mix(H('s:00558', long=.22, g=-9), T(WHOOSH[4], .02, .36, at=.07, semi=4), H('g:kenney-rpg-draw-knife-1', long=.25, at=.1, g=-13, hp=2500), verb=.05),
  Barely_a_whisper=lambda: mix(T(SMALL[1], semi=2, lp=4000), T(SMALL[2], at=.15, g=-3, semi=4, lp=5000), H('s:00152', long=.3, g=-15, lp=3000), verb=.04))
sound('you', 'dagger-hit', 'effect',  # "more like a slice from a stab"
  Stab_and_draw=lambda: mix(T(STAB, .13, .5), H(slice_, at=.13, g=-3), T(SLIME[1], 1.96, 2.19, at=.04, g=-6), verb=.07),
  Quick_slice=lambda: mix(H(slice_, semi=-2), T(STAB, .13, .35, g=-5, semi=3), T(SLIME[0], .0, .4, at=.04, g=-9), H(M + 'WEAPKnif_KnifeScrape_OS_01', long=.18, g=-16), verb=.06),
  Twice_in_and_out=lambda: mix(T(STAB, .13, .32), T(SLIME[1], 1.96, 2.1, at=.03, g=-7), T(STAB, .13, .5, at=.17, semi=-2), H(M + 'FGHTImpt_PunchRegular_OS_02', at=.17, g=-8, lp=1800), hp=110, verb=.07))
sound('you', 'dagger-finish', 'effect',
  Deep_in_and_across=lambda: mix(T(STAB, .13, .8, semi=-3), H(slice_, at=.22, semi=-4), T(SLIME[0], 0, .9, at=.2, g=-4), H('s:00156', at=.2, g=-12, lp=4000), verb=.08),
  Open_throat=lambda: mix(H(slice_, semi=-3), T(SLIME[3], 2.5, 3.2, at=.08, g=-3), H('g:exertion-slight-scream-01', long=.3, at=.1, g=-12, semi=-3, lp=1500), H('s:00319', at=.55, g=-9, lp=1500), verb=.08),
  Wrenched_out=lambda: mix(T(STAB, .13, .5, semi=-2), T(BONES[0], .04, .35, at=.18, g=-7), H(M + 'WEAPSwrd_SwordScrape_OS_01', long=.25, at=.24, g=-14), T(SLIME[1], .06, .8, at=.26), verb=.08))
heave = lambda i, g=-6, k=-3: T(EFFORT[i], g=g, semi=k)
sound('you', 'axe-swing', 'effect',  # "Heave and swing, remove that note from the beginning"
  Heave_and_swing=lambda: mix(heave(0), T(WHOOSH[1], 0, .5, at=.14, semi=-6), H('s:00269', long=.35, g=-14), low(90, 50, .3, at=.2, g=-12), verb=.08),
  Long_heavy_arc=lambda: mix(T(WHOOSH[2], 0, .55, semi=-8, fi=.08), T('f:metal-pipe-swing-1-421094', .05, .4, at=.12, g=-2, semi=-3), heave(1, -10), verb=.1),
  Two_hands_and_leather=lambda: mix(H('s:00273', long=.3, g=-7), heave(1, -9, -4), T(WHOOSH[5], 0, .55, at=.18, semi=-5), T(M + 'WHSH_WhooshMedium_OS_03', at=.25, g=-5, semi=-5), verb=.08))
sound('you', 'axe-hit', 'effect',  # "a hefty gorey slice"
  Cleaver_bite=lambda: mix(H(chop, semi=-4), H(slice_, at=.01, g=-4, semi=-6), T(SLIME[0], 0, .9, at=.03), T(BONES[1], 0, .4, at=.02, g=-6), low(120, 55, .2, g=-6), verb=.1),
  Split_and_wrench=lambda: mix(T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .35, g=-4), T(STAB, .13, .7, semi=-7), T(BONES[0], .04, .45, at=.03, g=-3), T(SLIME[1], .06, .7, at=.06), T(SLIME[3], 2.5, 2.9, at=.45, g=-9), verb=.1),
  Wet_and_heavy=lambda: mix(T(SLIME[3], 2.5, 3.3), H(chop, g=-2, semi=-7), H('s:00156', at=.02, g=-7), H('g:break-wood-hit-01', g=-10, lp=1500), low(100, 45, .25, g=-5), verb=.08))
sound('you', 'axe-finish', 'effect',
  Through_and_down=lambda: mix(H(chop, semi=-6), T(BONES[1], 0, .5, at=.01, g=-2), T(SLIME[0], 0, 1.1, at=.03), H(slice_, at=.02, g=-5, semi=-8), H('s:00319', at=.6, g=-4, lp=2000), low(80, 35, .4, at=.6, g=-6), verb=.12),
  Butchers_block=lambda: mix(T(STAB, .13, .9, semi=-8), H(M + 'GOREBone_SkullCracking_OS_01', g=-4), T(SLIME[3], 2.5, 3.5, at=.08), H('s:02774', at=.75, g=-3), verb=.12),
  Cry_cut_short=lambda: mix(T(VOX.format(1, 'Death', 1), 0, .3, g=-7, semi=-2), H(chop, at=.16, semi=-5), T(BONES[0], .04, .45, at=.17, g=-3), T(SLIME[1], .06, 1.1, at=.2), H('s:01789', at=.75, g=-5), verb=.12))

# The shotgun: a Winchester Model 12, a Benelli Nova and a Charles Daly, from the firearms library.

def blast_of(ref, a, semi=-2, deep=(95, 45, .45), thump=-11, verb=.2, size=1.0, tail=1.1, more=()):
    return mix(T(ref, a, a + tail, semi=semi, sat=2.5, fo=.5, hp=60), low(*deep, g=thump), T(ref, a, a + .2, semi=semi - 7, lp=600, hp=45, g=-9), T(ref, a, a + .4, hp=500, g=-3, sat=3), *more, hp=40, sat=.8, verb=verb, size=size)
sound('you', 'shotgun-fire', 'shot',  # "real bassy boom of a realistic shotgun"
  Model_12_boom=lambda: blast_of('w:K_17', .9, -3),
  Nova_thunder=lambda: blast_of('w:O_14', 1.225, -2, deep=(80, 38, .65), thump=-9, verb=.28, size=1.3, tail=1.4),
  Charles_Daly_then_pump=lambda: blast_of('w:H_19', .4, -2, more=(T('w:H_6', 1.25, 1.75, at=.55, g=-13),)))
pellet = lambda i, at, g=-6: H(M + f'FGHTImpt_PunchRegular_OS_0{1 + i % 6}', at=at, g=g, semi=4 + i % 3, lp=6000, hp=180)
sound('you', 'shotgun-impact', 'effect',  # "smaller but multiple, of the hitting sound"
  Spray_into_flesh=lambda: mix(*[pellet(i, t) for i, t in enumerate((0, .018, .035, .061, .09, .13))], T(SLIME[1], 1.96, 2.19, at=.02, g=-4), T(SLIME[0], 0, .6, at=.05, g=-9), hp=110, verb=.06),
  Rattle_on_armour=lambda: mix(*[T(CLANG[i % 5], 0, .13, at=t, g=-4 - i, semi=5 + (i * 3) % 7) for i, t in enumerate((0, .02, .047, .068, .11, .15))], *[pellet(i, t, -9) for i, t in enumerate((.005, .05, .1))], verb=.12),
  Thuds_and_splinters=lambda: mix(*[pellet(i, t, -5) for i, t in enumerate((0, .025, .05, .085, .12))], H('f:wood-breaking-109359', 0, long=.25, g=-7), H('g:kenney-impact-impact-wood-light-000', at=.04, g=-6), H('g:kenney-impact-impact-wood-light-002', at=.1, g=-8), hp=110, verb=.08))
shell = lambda at, ref='w:K_13', a=3.07, b=3.3, g=0: T(ref, a, b, at=at, g=g)
pump = lambda at, ref='w:O_6', a=1.03, b=1.44, g=0: T(ref, a, b, at=at, g=g)
sound('you', 'shotgun-reload', 'effect',  # "shell by shell load with a cocking sound too"
  Three_shells_and_pump=lambda: mix(shell(0, a=5.42, b=5.73), shell(.34, a=3.06, b=3.29, g=-2), shell(.68, a=5.42, b=5.73, g=-1), pump(1.12), verb=.07),
  Two_shells_and_rack=lambda: mix(T('w:O_7', .18, .53), T('w:O_7', 1.58, 1.84, at=.42), pump(.85, 'w:H_6', 1.24, 1.7), verb=.07),
  Thumbed_in_then_slammed=lambda: mix(T('w:H_7', .96, 1.36), H('s:00473', g=-20), T('w:K_13', 5.42, 5.73, at=.45), T('w:K_13', 3.06, 3.29, at=.8), pump(1.18, 'w:H_6', 1.24, 1.7), verb=.07))
sound('you', 'shotgun-empty', 'quiet',  # "similar clicking sound as the machine gun: realistic clicks when out of ammo"
  Dry_snap=lambda: mix(T('w:O_8', .25, .36), verb=.06),
  Two_clicks=lambda: mix(T('w:H_8', 1.0, 1.1), T('w:N_18', .58, .68, at=.2, g=-2), verb=.06),
  Click_and_rattle=lambda: mix(T('w:K_7', 1.08, 1.2), T('w:N_18', 3.05, 3.12, at=.16, g=-8), verb=.08))

# The grenade

pin = lambda at, k=0: [H('g:kenney-rpg-metal-click', 0, at=at, semi=k), H(M + 'BLLTShel_ShellCasingMetal_OS_01', 0, long=.12, at=at + .04, g=-9, semi=k - 5)]
throw = lambda at, k=0, g=0: T(WHOOSH[2], 0, .55, at=at, semi=k, g=g)
sound('you', 'frag-throw', 'effect',  # "definitely a pin pulling sound and then the whoosh of it being thrown"
  Pin_and_whoosh=lambda: mix(*pin(0), heave(0, -12), throw(.38, -2), H('s:00269', long=.3, at=.3, g=-14), verb=.08),
  Ring_scrape_spoon_throw=lambda: mix(H('g:arsenal-belt-buckle-01', long=.18, g=-5, semi=4), T('w:N_10', .83, .93, at=.14), H('s:00103', at=.3, g=-12), throw(.5, -4), heave(1, -13), verb=.08),
  Sharp_pull_long_throw=lambda: mix(T('w:A_31', 1.16, 1.24), ring(5200, .25, -22, .03), H(M + 'BLLTShel_ShellCasingConcrete_OS_02', long=.1, at=.07, g=-12), T(WHOOSH[0], 0, .6, at=.3, semi=-5), T(M + 'WHSH_WhooshMedium_OS_01', at=.34, g=-6, semi=-3), verb=.08))
clink = lambda ref, t, gs, k=0, **q: [H(ref, long=.2, at=a, g=g, semi=k + i % 2, **q) for i, (a, g) in enumerate(zip(t, gs))]
sound('floor', 'frag-bounce', 'effect',  # "Iron clinks, but more real depending on the flooring type"
  On_metal=lambda: mix(*clink(DROP[1], (0, .24, .38, .47), (0, -7, -13, -18), -4), low(130, 70, .1, g=-9), verb=.15),
  On_stone=lambda: mix(*clink('g:kenney-impact-impact-metal-medium-000', (0, .22, .36, .44), (0, -6, -11, -16), -3, lp=4500), *clink(STONE, (.002, .222), (-9, -15), 2), H('s:01328', long=.5, at=.5, g=-20, lp=2500), verb=.1),
  On_earth_or_wood=lambda: mix(*clink('g:kenney-impact-impact-wood-heavy-000', (0, .25, .4), (0, -8, -15), -2), *clink('g:kenney-impact-impact-metal-light-001', (.004, .254), (-11, -18), -6, lp=3000), H('s:00103', at=.48, g=-19, lp=2500), verb=.06))
def bang(main, a, b, k=0, deep=(75, 26, 1.0), extra=(), **q):
    return mix(T(main, a, b, semi=k, sat=1.6, fo=.9), T(SHARP, .02, .35, g=-3), low(*deep, g=-3), *extra, **{**dict(hp=25, verb=.22, size=1.3, sat=.8), **q})
rush = lambda at, g=-8: swell(T(CRACKLE, 2, 3.4, at=at, g=g, hp=250, lp=5000, fo=.8), .2)
sound('floor', 'frag-blast', 'big',  # "big bang and maybe a slight whoosh of fire"
  Bang_and_flame=lambda: bang(EXPLODE, .02, 1.7, extra=(T('f:air-explosion-401609', .03, .9, at=.08, g=-9, semi=-4), rush(.3))),
  Dry_crack_and_metal=lambda: bang('w:K_17', .9, 2.4, -7, extra=(T('w:K_17', .9, 1.3, hp=800, g=-4, sat=2), T(DEEP, 0, .9, g=-5), *[T(CLANG[i], 0, .2, at=.12 + .07 * i, g=-17 - i, semi=6 + i) for i in range(4)], H('f:rock-drop-381155', long=.9, at=.3, g=-13))),
  Deep_concussion=lambda: bang('f:explosion-001-268557', .0, 2.2, -2, deep=(60, 22, 1.3), extra=(T('f:explosion-with-debris-367622', .02, 1.8, g=-7, fo=.8), rush(.45, -12))))

# The spitter

sound('enemies', 'spit', 'effect',  # "more realistic of a spit"
  Hawk_and_spit=lambda: mix(T('g:creature-spit-01', .03, .36, semi=-2), T(SMALL[0], at=.17, g=-9, semi=4), verb=.08),
  Wet_launch=lambda: mix(T('g:creature-spit-02', .05, .5, semi=-4), H('g:slime-slime-01', at=.1, g=-7), T(SLIME[1], 1.96, 2.12, at=.12, g=-8), verb=.08),
  Short_ptoo=lambda: mix(T('g:creature-spit-03', 0, .2, semi=1), H('g:creature-hurt-02', long=.12, g=-12, semi=4), H(M + 'WHSH_WhooshSmall_OS_03', at=.12, g=-7, semi=6), verb=.06))
fizz = lambda at, secs, g, **k: T('f:coffee-machine-steam-153290', 1, 1 + secs, at=at, g=g, fi=.04, fo=secs * .7, **{**dict(hp=2500), **k})
sound('floor', 'acid-land', 'effect',  # "a heavy liquid hitting the ground and a slight sizzle"
  Heavy_splat=lambda: mix(H('g:slime-splash-05', semi=-4), low(110, 55, .16, g=-8), fizz(.18, 1.0, -13), verb=.08),
  Slop_and_hiss=lambda: mix(H('g:slime-splash-02', semi=-5), T(SPLASH, .01, .45, g=-8, semi=-5, lp=3000), T('f:hiss3-343928', .03, .85, at=.2, g=-14, hp=1500), verb=.08),
  Thick_glob=lambda: mix(T(SLIME[0], 0, .8, semi=-3), H('g:slime-splash-08', g=-3, semi=-3), H(M + 'FGHTImpt_PunchHarder_OS_01', long=.2, g=-9, lp=900), fizz(.25, .9, -15, hp=3500), verb=.08))
def bed(ref, a, seconds, layers=(), **k):
    from spec import looped
    return looped(ref, a, seconds, layers, **k)
sound('floor', 'acid', 'bed',  # "just a slight sizzle like it's burning the ground"
  Slight_sizzle=lambda: bed('f:coffee-machine-steam-153290', .5, 3, hp=3000, g=-6),
  Sizzle_and_bubbles=lambda: bed('f:light-boil-and-steam-180935', 4, 9, hp=900, lp=8000),
  Spitting_embers=lambda: bed('f:woodland-bonfire-with-hissing-embers-86342', 3, 10, hp=2500))

# The five bosses

# pitched far down, a mosquito makes a big insect's wings
FLY = 'f:flying-mosquito-188708'; BUG = lambda i: f'g:creature-bug-0{i}'
def wings(at, secs, k=-12, g=-6, a=1.0):
    """`secs` of it as heard."""
    a += 2.5
    return T(FLY, a, a + secs * 2 ** (k / 12), at=at, g=g, semi=k, fi=.06, fo=secs * .5, hp=90)
screech = lambda at, k=-7, g=0, n=1: T(f'g:creature-scream-0{n}', .02, .55, at=at, semi=k, g=g, fo=.2)

sound('bosses', 'queen-roar', 'big',  # picked "Shrieking bellow": "along the right lines"
  Shrieking_bellow=lambda: mix(screech(0, -8), T(OGRE('DeathScream'), 0, 1.5, g=-4, semi=-2, fo=.5), screech(.35, -12, -3, 2), wings(0, 1.6, -14, -10), verb=.3, size=1.3, hp=35),
  Insect_queen=lambda: mix(wings(0, 2.0, -12, -5), H(BUG(4), at=.1, semi=-12), screech(.45, -5, -2, 2), T('f:dino-hiss-dragon-roar-320345', 2.92, 4.4, at=.3, g=-6, semi=3, fo=.6), verb=.3, size=1.3, hp=35),
  Hiss_then_shriek=lambda: mix(T('f:hiss3-343928', .03, .85, semi=-6, fi=.2), H(M + 'ANMLFarm_PigSqueal_OS_02', long=1.0, at=.55, semi=-9), screech(.6, -9, -2), low(70, 35, .8, at=.6, g=-9), verb=.35, size=1.4, hp=35))
sound('bosses', 'queen-attack', 'effect',  # "similar to the spitter but more oomf"
  Great_gob=lambda: mix(T('g:creature-spit-02', .05, .55, semi=-9), H('g:slime-splash-02', at=.08, g=-6, semi=-6), screech(0, -10, -10), low(120, 50, .3, at=.05, g=-8), verb=.12),
  Retch_and_launch=lambda: mix(H(BUG(2), semi=-10, g=-4), T('g:creature-spit-01', .03, .36, at=.25, semi=-8), T(WHOOSH[1], 0, .5, at=.3, semi=-5, g=-4), T(SLIME[3], 4.6, 4.8, at=.3, g=-6), verb=.12),
  Pumping_sac=lambda: mix(H('g:slime-bubble-01', long=.3, semi=-7, g=-5), T(SLIME[2], .03, .5, at=.12, g=-6, semi=-5), T('g:creature-spit-03', 0, .2, at=.45, semi=-10), H('g:slime-splash-08', at=.48, semi=-7, g=-3), low(100, 45, .25, at=.45, g=-6), verb=.12))
sound('bosses', 'queen-sting', 'effect',
  Lance_through=lambda: mix(wings(0, .5, -10, -10), T(WHOOSH[4], 0, .4, semi=-4), T(STAB, .13, .7, at=.2, semi=-6), screech(.18, -6, -11), verb=.1),
  Chitin_jab=lambda: mix(H(BUG(4), semi=-9, g=-4), H(BONES[1], long=.25, at=.16, g=-4), H(slice_, at=.18, semi=-5), T(SLIME[1], 1.96, 2.19, at=.2, g=-7), verb=.1),
  Snap_and_skewer=lambda: mix(H('g:rpg-npc-beetle-bite-small', semi=-7), T(STAB, .13, .5, at=.14, semi=-9), H(M + 'FGHTImpt_Kick_OS_02', at=.14, g=-6), verb=.1))
sound('bosses', 'queen-dive', 'big',
  Wings_then_crash=lambda: mix(swell(wings(0, .7, -11, -2, 2), .6), T(WHOOSH[1], 0, .5, at=.45, semi=-7, g=-4), T(M + 'DOORMetl_HatchClose_OS_01', .09, .9, at=.72, semi=-5, g=-3), low(80, 30, .8, at=.72), H(BONES[1], long=.3, at=.74, g=-8), H(STONE, at=.8, g=-9), verb=.25, hp=25),
  Screaming_stoop=lambda: mix(screech(0, -4, -5), swell(wings(0, .8, -9, -5), .7), T(DEEP, 0, 1.0, at=.7, lp=1500, g=-1), low(70, 26, .9, at=.7, g=-2), H('f:rock-drop-381155', long=1.0, at=.75, g=-11), verb=.25, hp=25),
  Body_slam=lambda: mix(T(M + 'WHSH_WhooshMedium_OS_02', semi=-9, g=-4), wings(0, .5, -14, -8), T('f:metal-boom-209772', .04, .9, at=.35, semi=-4), T(SLIME[0], 0, .7, at=.36, g=-6), H('s:00319', at=.36, semi=-6), low(75, 28, .8, at=.35), verb=.2, hp=25))
egg = lambda at, k=0, g=0: [T(SLIME[2], .03, .3, at=at, semi=k - 3, g=g), H('g:props-plop-01', at=at + .04, g=g - 7, semi=k - 5)]
sound('bosses', 'queen-call', 'sting',
  Laying_and_clicking=lambda: mix(screech(0, -9, -5), *egg(.4), *egg(.75, -2, -2), H(BUG(3), at=.9, g=-6, semi=-6), H(BUG(1), at=1.2, g=-8, semi=-3), verb=.25, size=1),
  Call_to_the_brood=lambda: mix(H(M + 'ANMLFarm_PigSqueal_OS_01', long=.6, semi=-10), H(BUG(2), at=.55, semi=-4, g=-4), H(BUG(4), at=.8, semi=1, g=-6), H(BUG(2), at=1.05, semi=4, g=-9), wings(0, 1.4, -13, -12), verb=.3, size=1.2),
  Wet_clutch=lambda: mix(*egg(0), *egg(.28, -3), *egg(.56, 2, -2), *egg(.9, -5), T('f:hiss3-343928', .03, .7, at=.8, g=-10, semi=-4), verb=.2))
sound('bosses', 'queen-hurt', 'effect',
  Shriek=lambda: mix(screech(0, -6), H(BONES[1], long=.2, g=-10), verb=.15),
  Cracked_shell=lambda: mix(H('s:00156', g=-3), H(BUG(4), semi=-9, at=.05), T(SLIME[3], 4.6, 4.8, at=.04, g=-6), verb=.12),
  Angry_squeal=lambda: mix(H(M + 'ANMLFarm_PigSqueal_OS_01', long=.45, semi=-8), wings(0, .4, -10, -10), verb=.15))
sound('bosses', 'queen-half', 'sting',  # "like the enemies notice sound but beefier"
  Drums_and_shriek=lambda: mix(T('v:bdrum_fff_rr1.wav'), T('v:Timpani2_Hit_v4_rr1_Sum.wav', g=-5, semi=-2), screech(.05, -8, -3), T(OGRE('DeathScream'), 0, 1.3, at=.05, semi=-4, g=-5, fo=.6), T('v:bdrum_fff_rr1.wav', at=.5, g=-3), verb=.35, size=1.6, hp=30, end=3.6, fo=.9),
  Low_horns_of_the_hive=lambda: mix(T('v:gong_f.wav', 0, 2.5, g=-6, semi=-3, fo=1.2), wings(0, 2.0, -15, -3), screech(.3, -10), T('v:bdrum_ff_rr1.wav', g=-2), verb=.3, size=1.6, hp=30, end=3.6, fo=.9),
  Furious=lambda: mix(screech(0, -5), screech(.25, -8, -1, 2), screech(.5, -11, -1), swell(wings(0, 1.5, -12, -4), .5), T('v:bdrum_fff_rr1.wav', at=.5), verb=.3, size=1.4, hp=30, end=3.6, fo=.9))
sound('bosses', 'queen-death', 'sting',  # picked "Long collapse": "no beats at the end, more of a buzz that slowly fades out"
  Long_collapse=lambda: mix(screech(0, -8), T(SLIME[0], 0, 1.1, at=.6, g=-5), H('s:00319', at=.75, semi=-7), low(60, 25, 1.0, at=.75), wings(.7, 2.6, -13, -7), verb=.25, size=1.2, hp=25, fo=1.0),
  Fading_buzz=lambda: mix(H(M + 'ANMLFarm_PigSqueal_OS_02', long=1.0, semi=-11), T(SLIME[3], 2.5, 3.5, at=.7, g=-6), wings(.5, 3.2, -11, -4, 3), H(BUG(3), at=1.6, semi=-9, g=-14), verb=.2, hp=30, fo=1.5),
  Last_rattle=lambda: mix(screech(0, -12, 0, 2), T('f:growl-261149', 0, 1.6, at=.4, semi=2, g=-9, fo=.7), H('s:01822', at=1.2, semi=-6, g=-2), T(SLIME[1], .06, 1.0, at=1.2, g=-9), wings(1.0, 2.2, -16, -9), verb=.25, hp=25, fo=1.0))

# The Commander. "Bugle call, a bit more realistic": the calls are one recorded trumpet note moved up and down.

TRUMPET = 'f:trumpet-e4-369912'
def note(midi_, at, secs, g=0, k=0):
    """One note of the recorded trumpet (an E above middle C), moved to the pitch wanted."""
    return T(TRUMPET, .09, .09 + secs * 2 ** ((midi_ + k - 64) / 12), at=at, g=g, semi=midi_ + k - 64, fi=.012, fo=.05)
def call(notes, k=0, g=0, beat=.16, **q):
    out = []; t = 0
    for m, n in notes:
        out.append(note(m, t, n * beat * .92, g, k)); t += n * beat
    return out
ROLL = 'v:Snare2_HitSN_v5_rr1_Mid.wav'
drums = lambda ts, g=-8: [T(ROLL, at=t, g=g) for t in ts]
man = lambda what, i=1, m=1, **k: T(VOX.format(m, what, i), **k)
roar = lambda ref, at=0, k=-4, g=0, secs=1.2: T(ref, 0, secs, at=at, semi=k, g=g, fo=.35)

sound('bosses', 'commander-entrance', 'sting',
  Bugle_call=lambda: mix(*call(((67, 1), (72, 1), (76, 2), (72, 1), (76, 1), (79, 4))), *drums((0, .16, .64, 1.12, 1.2, 1.28, 1.6), -13), verb=.35, size=1.6),
  Parade_ground=lambda: mix(*drums((0, .12, .24, .36, .6, .84, 1.08, 1.2, 1.32), -7), T('v:bdrum_ff_rr1.wav', at=1.44, g=-4), *[(a + 1.44, x) for a, x in call(((67, 1), (67, 1), (72, 5)))], verb=.3, size=1.4, end=3.8, fo=.7),
  Sharp_fanfare=lambda: mix(*call(((72, 1), (72, 1), (72, 1), (79, 3), (76, 1), (79, 5)), beat=.13), *call(((60, 1), (60, 1), (60, 1), (67, 3), (64, 1), (67, 5)), g=-6, beat=.13), *drums((0, .13, .26, .39), -12), verb=.4, size=1.8))
sound('bosses', 'commander-attack', 'sting',  # "maybe more of a roar"
  Bellowed_order=lambda: mix(roar(VOX.format(1, 'DeathScream', 1), 0, -5, 0, .75), *drums((.55, .63, .71), -12), verb=.25),
  Roar_and_snare=lambda: mix(*drums((0, .09), -9), roar(OGRE('Effort'), .15, 1, 0, .7), roar(VOX.format(2, 'DeathScream', 1), .15, -6, -5, .7), verb=.25),
  Hoarse_hup=lambda: mix(T(EFFORT[1], semi=-5), T(EFFORT[0], at=.04, semi=-7, g=-4), roar(VOX.format(1, 'Hurt', 2), .3, -5, -2, .5), verb=.3, size=1))
sound('bosses', 'commander-barrage', 'big',
  Walking_shells=lambda: mix(*[l for i, t in enumerate((.0, .28, .5)) for l in (T(EXPLODE, .02, .7, at=t, semi=i - 2, g=-i, fo=.4), low(90, 32, .4, at=t, g=-6))], T(CRACKLE, 3, 4.6, at=.6, g=-10, hp=400, fo=.8), hp=28, verb=.25, size=1.2, sat=.5),
  Whistle_and_impact=lambda: mix(T('f:whistle-and-explosion-single-firework-336008', .7, 1.85, semi=-4), T(DEEP, 0, 1.0, at=.55, g=-6), T(SHARP, .02, .6, at=.55, g=-5), low(70, 26, .8, at=.55, g=-9), hp=28, verb=.25, size=1.3),
  All_at_once=lambda: mix(T('f:explosion-principal-392997', 0, 1.8, fo=.8, semi=-2), T(SHARP, .02, .6, at=.07, g=-3), T('w:O_14', 1.225, 1.8, at=.13, semi=-8, g=-6), H('f:rock-drop-381155', long=1.0, at=.3, g=-12), hp=28, verb=.3, size=1.3, sat=.6))
sound('bosses', 'commander-sabre', 'effect',
  Sabre_cut=lambda: mix(T(VOX.format(2, 'Hurt', 1), 0, .2, g=-14), T(WHOOSH[3], 0, .4, at=.05, semi=1), T('s:00162', .03, .5, at=.12, g=-5), verb=.1),
  Steel_slash=lambda: mix(H(M + 'WEAPSwrd_Sword_OS_01', long=.5), T('f:sword-swing-390775', .05, .48, g=-5, hp=250), hp=120, verb=.1),
  Heavy_backhand=lambda: mix(H('s:00180', long=.35, g=-4), T(WHOOSH[0], 0, .45, semi=-2), T(EFFORT[1], at=0, semi=-5, g=-9), verb=.1))
sound('bosses', 'commander-lunge', 'effect',
  Stamp_and_thrust=lambda: mix(T(SHOE[0], 0, .25, semi=-5), T(EFFORT[0], semi=-5, g=-5), T(WHOOSH[2], 0, .45, at=.1), H(M + 'WEAPSwrd_Sword_OS_02', long=.4, at=.18, g=-7), verb=.12),
  Running_steel=lambda: mix(*[T(SHOE[i], 0, .2, at=i * .12, g=-4 + i) for i in range(3)], T('f:drawing-a-sword-394338', .05, .5, g=-8), T(WHOOSH[5], 0, .45, at=.33, semi=-2), verb=.12),
  Battle_cry_lunge=lambda: mix(roar(VOX.format(1, 'DeathScream', 1), 0, -5, -6, .5), H(M + 'FEETHmn_ShoeMetalLand_OS_01', at=.15), T(WHOOSH[1], 0, .45, at=.2), H('s:00162', long=.3, at=.3, g=-8), verb=.15))
medal = lambda at, g=-14: H('g:rpg-inventory-metal-small-1', long=.3, at=at, g=g)
sound('bosses', 'commander-hurt', 'effect',
  Stiff_grunt=lambda: mix(man('Hurt', 2, 1, semi=-4), medal(.03), verb=.1),
  Curse_under_breath=lambda: mix(man('Hurt', 3, 2, semi=-5), H(GEAR[1], long=.3, g=-13), verb=.1),
  Winded=lambda: mix(H('g:exertion-slight-scream-01', long=.35, semi=-3), H(M + 'FGHTImpt_PunchHarder_OS_02', g=-12, lp=2500), medal(.08, -16), verb=.1))
sound('bosses', 'commander-half', 'sting',  # "maybe more of a weakened roar"
  Wounded_roar=lambda: mix(roar(VOX.format(1, 'DeathScream', 1), 0, -7, 0, 1.4), H('s:00169', long=.9, at=1.0, g=-12, semi=-3), verb=.2),
  Cracked_voice=lambda: mix(man('Death', 2, 2, semi=-3, a=0, b=.6, fo=.2), roar(VOX.format(2, 'DeathScream', 1), .5, -6, -2, 1.1), H('g:creature-cough-02', long=.5, at=1.45, g=-8, semi=-6), verb=.2),
  Draws_himself_up=lambda: mix(H('s:00169', long=.6, g=-9, semi=-3), roar(OGRE('Hurt', 1), .55, 3, -3, .7), roar(VOX.format(1, 'Hurt', 1), .55, -6, 0, .6), T('f:drawing-a-sword-394338', .05, .9, at=1.0, g=-7), verb=.2))
bugle_fall = lambda at, g=-6: [(a + at, x) for a, x in call(((72, 2), (67, 2), (63, 5)), g=g, beat=.22)]
sound('bosses', 'commander-death', 'big',
  Last_bellow=lambda: mix(roar(VOX.format(1, 'DeathScream', 1), 0, -6, 0, 1.2), H('s:00319', at=1.05, semi=-3), H(GEAR[2], long=.5, at=1.1, g=-7), medal(1.2, -9), H(M + 'METLImpt_MetalObjDrop_OS_03', long=.6, at=1.35, g=-9), verb=.2),
  Falls_at_attention=lambda: mix(man('Death', 1, 2, semi=-4), *[T(ROLL, at=.1 + .11 * i, g=-14 - i) for i in range(8)], H('s:01822', at=1.1, semi=-4, g=1), H(DROP[0], long=.3, at=1.2, g=-10), verb=.25),
  The_bugle_fails=lambda: mix(man('Death', 2, 1, semi=-4, a=0, b=1.0), H('s:02774', at=.9, semi=-4), *bugle_fall(1.2, -9), verb=.35, size=1.6))

# The Warden: a wall of a man with a tower shield, a bell and a spear.

def bell(midi_, at, secs, g=0, semi=0):
    from music import tone
    return (at, tone('bell', midi_, secs, fo=secs * .6) * 10 ** (g / 20))
def toll(at, g=0, k=0, secs=1.6):
    return [bell(48 + k, at, secs, g), T('v:gong_f.wav', 0, secs, at=at, g=g - 9, semi=-5 + k, fo=secs * .6), low(70, 55, secs * .8, at=at, g=g - 8)]
slam = lambda at=0, g=0, k=0: [T(M + 'DOORMetl_HatchClose_OS_01', .09, .8, at=at, semi=-6 + k, g=g), T(CLANG[0], 0, .45, at=at, semi=-7 + k, g=g - 3), low(90, 35, .5, at=at, g=g - 2)]
brk = 'v:BrakeDrum1_Hammer_v2_rr1_Mid.wav'

sound('bosses', 'warden-entrance', 'sting',  # "Three tolls, deeper and beefier"
  Three_deep_tolls=lambda: mix(*toll(0, -2), *toll(.85, -1), *toll(1.7, 0, -2, 2.6), verb=.3, size=1.8, hp=25),
  Iron_bell_and_drum=lambda: mix(*[l for i, t in enumerate((0, .9, 1.8)) for l in (T(brk, at=t, semi=-12), T('v:gong_f.wav', 0, 2.0, at=t, semi=-7, g=-8, fo=1.0), T('v:bdrum_ff_rr1.wav', at=t, g=-3))], verb=.35, size=1.8, hp=25, end=5.0, fo=1.5),
  Locked_gate_tolls=lambda: mix(T('w:X_21', .67, .86, semi=-16, g=-5), *slam(.05, -3), *toll(.5, -1, -3), *toll(1.4, -1, -3), *toll(2.3, 0, -5, 2.6), verb=.3, size=1.8, hp=25, end=5.5, fo=1.5))
sound('bosses', 'warden-attack', 'big',
  Shield_bash=lambda: mix(T(WHOOSH[1], 0, .35, semi=-8, g=-6), *slam(.16), T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .4, at=.16, g=-2, semi=-4), T(EFFORT[1], semi=-8, g=-8), verb=.2, hp=28),
  Wall_of_iron=lambda: mix(T(TROLL('Effort'), 0, .5, g=-8, semi=-3), T('f:metal-boom-209772', .04, .9, at=.14, semi=-3), H('g:hardware-metal-slam-01', at=.14, semi=-5, g=-3), low(85, 30, .6, at=.14), verb=.25, hp=28),
  Gong_hit=lambda: mix(T('v:gong_f.wav', 0, 1.3, semi=-2, fo=.9, g=-7), T(brk, semi=-9), H('g:kenney-impact-impact-metal-heavy-000', semi=-7), low(100, 40, .35, g=-4), verb=.2, hp=28))
sound('bosses', 'warden-thrust', 'effect',
  Spear_lunge=lambda: mix(T(EFFORT[1], semi=-8, g=-7), T(WHOOSH[4], 0, .4, at=.08, semi=-4), H('s:00180', long=.3, at=.2, g=-8), H(CLANG[2], long=.2, at=.2, semi=-4, g=-12), verb=.12),
  Long_iron_point=lambda: mix(H(M + 'WEAPSwrd_SwordScrape_OS_02', long=.3, g=-12, semi=-5), T('f:metal-pipe-swing-1-421094', .05, .45, at=.04, semi=-2, hp=200, g=-6), T(WHOOSH[3], .03, .4, at=.06, semi=-3), T(STAB, .13, .45, at=.24, semi=-4), H('s:00162', long=.25, at=.24, g=-9), hp=90, verb=.12),
  Grunt_and_stab=lambda: mix(T(OGRE('Effort'), 0, .5, g=-7, semi=-2), T(WHOOSH[0], 0, .4, at=.1, semi=-3), H('g:equipment-sword-clash-02', long=.3, at=.25, g=-10, semi=-5), verb=.12))
sound('bosses', 'warden-quake', 'big',
  Shield_into_floor=lambda: mix(*slam(0, 0, -3), low(60, 24, 1.3), T(DEEP, 0, 1.2, g=-7, lp=500, fo=.7), H('f:rock-drop-381155', long=1.0, at=.15, g=-11), verb=.25, size=1.3, hp=22),
  Floor_cracks=lambda: mix(H('g:break-rock-breaking-01', semi=-7), T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .4, semi=-7), low(55, 22, 1.4), H(STONE, at=.12, semi=-6, g=-4), H(DROP[3], long=.9, at=.1, semi=-9, g=-10), verb=.25, size=1.3, hp=22),
  Ringing_shockwave=lambda: mix(*toll(0, -5, -7, 1.6), T(M + 'DOORMetl_HatchClose_OS_01', .09, 1.0, semi=-9), low(65, 22, 1.4), H('g:break-rock-falling-03', long=1.0, at=.2, g=-12, semi=-4), verb=.3, size=1.5, hp=22))
sound('bosses', 'warden-throw', 'effect',
  Spinning_iron=lambda: mix(T(EFFORT[1], semi=-8, g=-7), *[T(SMALL[1], at=.15 + .14 * i, semi=-9, g=-2 - i) for i in range(5)], *[H(CLANG[2], long=.15, at=.2 + .14 * i, semi=-9, g=-19 - i) for i in range(5)], verb=.15),
  Heavy_discus=lambda: mix(T(TROLL('Effort'), 0, .5, g=-8), T(WHOOSH[2], 0, .7, at=.12, semi=-10), T('v:BrakeDrum1_Hammer_v2_rr1_Mid.wav', 0, .8, at=.12, semi=-7, g=-14, fo=.5), verb=.15),
  Ricochet=lambda: mix(T(WHOOSH[1], 0, .45, semi=-7), *slam(.38, -5, 2), T(WHOOSH[3], 0, .45, at=.5, semi=-7, g=-3), *slam(.86, -9, 4), verb=.2))
sound('bosses', 'warden-shield', 'effect',  # "From the front it is dull. From behind the bell rings open."
  Dull_thud=lambda: mix(H('g:kenney-impact-impact-metal-heavy-000', semi=-3, lp=2200), H(M + 'FGHTImpt_PunchRegular_OS_01', long=.2, g=-7, lp=1500), low(150, 90, .1, g=-13), hp=110, verb=.08),
  Flat_clank=lambda: mix(T(CLANG[4], 0, .25, semi=-6, lp=2500), H(M + 'FGHTImpt_Kick_OS_01', g=-7, lp=800), verb=.1),
  Bell_rings_open=lambda: mix(bell(55, 0, 1.6), T(CLANG[1], 0, .4, g=-7, semi=-4), H(M + 'FGHTImpt_PunchHarder_OS_02', g=-9), verb=.2, size=1.2))
grunt = lambda ref, k, secs=.7, **q: T(ref, 0, secs, semi=k, **{**dict(fo=.2), **q})
inhelm = dict(lp=2200)
sound('bosses', 'warden-hurt', 'effect',
  Grunt_in_the_iron=lambda: mix(grunt(TROLL('Hurt', 1), -2, **inhelm), H(CLANG[4], long=.3, g=-13, semi=-6), verb=.25, size=.3, bright=2000),
  Deep_huh=lambda: mix(grunt(OGRE('Hurt', 3), -3, lp=2600), H('s:00319', g=-12, lp=1200), verb=.2, size=.3, bright=2000),
  Plates_jolt=lambda: mix(man('Hurt', 1, 2, semi=-8, lp=2000), H('g:armor-step-metal-2', long=.4, g=-6, semi=-5), verb=.25, size=.3))
sound('bosses', 'warden-half', 'sting',  # "The bell cracks."
  The_bell_cracks=lambda: mix(*toll(0, 0, -2, 2.0), H('s:00156', at=.02, g=-6, semi=-9), H(M + 'METLImpt_MetalHitSurface_OS_05', long=.6, at=.02, semi=-10, g=-5), bell(49, .03, 1.6, -7), verb=.3, size=1.6, hp=25),
  Sour_bell_and_roar=lambda: mix(T(brk, semi=-11), bell(48, 0, 1.8, -3), bell(49, .02, 1.8, -5), roar(OGRE('DeathScream'), .25, -7, -3, 1.5), verb=.3, size=1.6, hp=25),
  Iron_splits=lambda: mix(H('g:break-metal-hit-01', semi=-7), H('g:break-metal-falling-02', at=.2, semi=-6, g=-9), *toll(.05, -4, -4, 1.8), roar(TROLL('DeathScream'), .4, -5, -6, 1.2), verb=.3, size=1.4, hp=25))
crash = lambda at, g=0: [low(65, 26, 1, at=at, g=g), H('s:00319', at=at, semi=-8, g=g - 1), T(DROP[3], 0, 1.2, semi=-8, at=at, g=g - 6), *slam(at + .04, g - 8, -3)]
sound('bosses', 'warden-death', 'big',
  The_wall_falls=lambda: mix(roar(OGRE('Death'), 0, -6, -4, 1.5), *crash(1.3), *toll(1.35, -9, -7, 2.0), hp=22, verb=.3, size=1.4),
  Knees_shield_bell=lambda: mix(grunt(TROLL('Death', 1), -5, 1.3), *slam(.9, -8), H(GEAR[2], long=.5, at=.9, g=-9), *crash(1.7), bell(43, 2.1, 1.8, -10), hp=22, verb=.3, size=1.4),
  Last_toll=lambda: mix(T('f:growl-261149', 0, 1.2, semi=-6, g=-7, fo=.5), *crash(.9), H('g:break-metal-falling-01', long=1.0, at=1.0, g=-10, semi=-5), *toll(1.8, -3, -5, 2.6), hp=22, verb=.3, size=1.6))

# The Twins: two big performers who throw each other. Everything comes in twos, a little apart in pitch ("Question and answer").

two = lambda fn, gap=.22, k=3: [*fn(0, 0), *fn(gap, k)]
hup = lambda at, k: [T(EFFORT[0], at=at, semi=-4 + k), H(GEAR[1], long=.3, at=at, g=-14)]
sound('bosses', 'twins-entrance', 'sting',
  Question_and_answer=lambda: mix(roar(OGRE('Laugh', 1), 0, -2, 0, 1.0), roar(OGRE('Laugh', 1), 1.0, 2, 0, 1.0), *two(lambda a, k: [T('v:bdrum_ff_rr1.wav', at=a + .05, semi=k)], 1.0), verb=.25, size=1.2, end=3.2, fo=.7),
  Stamp_stamp_hah=lambda: mix(*[l for i, t in enumerate((0, .25, .7, .95)) for l in (H(SHOE[i], long=.3, at=t, semi=-9 + (i > 1) * 4), low(80, 40, .2, at=t, g=-6))], *[(a + 1.35, x) for a, x in two(hup, .18, 4)], verb=.25, size=1),
  Cracking_knuckles=lambda: mix(H(BONES[0], long=.3, semi=2, g=-6), H(BONES[2], long=.3, at=.35, semi=5, g=-6), roar(TROLL('Laugh', 1), .6, -1, 0, 1.0), roar(TROLL('Laugh', 2), 1.35, 3, -2, 1.0), verb=.25, size=1))
punch = lambda at, k, g=0: [T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .4, at=at, semi=k - 3, g=g), low(100, 45, .25, at=at, g=g - 6)]
sound('bosses', 'twins-attack', 'effect',
  One_then_the_other=lambda: mix(*two(lambda a, k: [T(EFFORT[0], at=a, semi=-4 + k, g=-8), *punch(a + .12, k)], .3, 3), verb=.12),
  Double_slam=lambda: mix(*two(lambda a, k: [H(M + 'FGHTImpt_Kick_OS_02', at=a, semi=-5 + k), H(M + 'METLImpt_MetalHitSurface_OS_02', long=.25, at=a, g=-14, semi=-5 + k), low(90, 40, .2, at=a, g=-5)], .2, 4), verb=.15),
  Swing_swing_hit=lambda: mix(T(SMALL[0], semi=-7), T(SMALL[2], at=.16, semi=-4), *punch(.2, -1, -3), *punch(.36, 3), verb=.12))
sound('bosses', 'twins-throw', 'effect',
  Hup_and_away=lambda: mix(*hup(0, -2), T(WHOOSH[1], 0, .6, at=.15, semi=-6), roar(VOX.format(2, 'DeathScream', 1), .2, -2, -7, .6), verb=.12),
  Heave_ho=lambda: mix(T(TROLL('Effort'), 0, .5, semi=1), *hup(.3, 3), T(WHOOSH[2], 0, .7, at=.4, semi=-8), H('s:00558', long=.35, at=.45, g=-9), verb=.12),
  Cannon_throw=lambda: mix(T(EFFORT[1], semi=-7), T(EFFORT[0], at=.05, semi=-3), T(WHOOSH[5], 0, .6, at=.2, semi=-5), T(M + 'WHSH_WhooshMedium_OS_01', at=.3, semi=-7, g=-4), verb=.15))
sound('bosses', 'twins-hurt', 'effect',
  Oof_and_ow=lambda: mix(man('Hurt', 1, 1, semi=-5), verb=.08),
  Other_twin=lambda: mix(man('Hurt', 1, 1, semi=-1), H(GEAR[1], long=.25, g=-14), verb=.08),
  Big_wince=lambda: mix(grunt(TROLL('Hurt', 2), 1), H(M + 'FGHTImpt_PunchHarder_OS_02', g=-9), verb=.08))
sound('bosses', 'twins-half', 'sting',  # "Nobody answers, and the other gets angry."
  Nobody_answers=lambda: mix(T(EFFORT[0], semi=-3, g=-9), T(EFFORT[0], at=.55, semi=-3, g=-16), roar(OGRE('DeathScream'), 1.3, -2, 0, 1.4), T('v:bdrum_fff_rr1.wav', at=1.3, g=-5), verb=.3, size=1.4, end=3.8, fo=.9),
  Rage=lambda: mix(H('s:00169', long=.7, g=-10, semi=-4), roar(TROLL('DeathScream'), .6, -3, 0, 1.5), *[low(75, 35, .25, at=.7 + .28 * i, g=-7) for i in range(4)], verb=.25, size=1),
  Calls_then_screams=lambda: mix(man('Hurt', 2, 2, semi=-3), H('g:creature-ooh', long=.6, at=.55, semi=-7, g=-5), roar(VOX.format(1, 'DeathScream', 1), 1.3, -6, 0, 1.3), T(brk, at=1.3, semi=-7, g=-9), verb=.3, size=1.2))
sound('bosses', 'twins-death', 'big',
  Big_top_falls=lambda: mix(roar(TROLL('Death', 2), 0, -3, 0, 1.4), *crash(1.15, -1), verb=.3, size=1.3, hp=22),
  Tumbles_and_lands=lambda: mix(man('Death', 2, 1, semi=-4), H('s:03079', at=.6, semi=-4), H('s:01789', at=.95, semi=-5), H('s:00319', at=1.25, semi=-6), low(65, 28, .7, at=1.25), H(GEAR[2], long=.6, at=1.3, g=-9), verb=.2),
  Last_bow=lambda: mix(roar(OGRE('Death', 2), 0, -2, 0, 1.5), H('s:01822', at=1.3, semi=-5), low(60, 25, .9, at=1.3), *[bell(m, 1.5 + .25 * i, 1.2, -16) for i, m in enumerate((67, 63, 55))], verb=.35, size=1.4))

# The Foreman: a stoker-sized gaffer with a great hammer and kegs.

school = lambda at, secs, g=0, k=0: [(at, mix(*[l for i in range(int(secs / .065)) for l in (bell(72 + k, i * .065, .5, -(i % 2) * 2), H('g:kenney-impact-impact-metal-light-000', at=i * .065, g=-13, semi=7 + k))], verb=0) * 10 ** (g / 20))]
anvil = lambda at, g=0, k=0, v=3: T(f'v:Anvil_Hit1_v{v}_rr1_Mid.wav', at=at, g=g, semi=k)
keg = 'g:kenney-impact-impact-wood-heavy-000'
sound('bosses', 'foreman-entrance', 'sting',  # "more like a start of shift or school bell sound"
  Start_of_shift_bell=lambda: mix(*school(0, 1.6), verb=.3, size=1.4),
  Works_bell_and_anvil=lambda: mix(*school(0, 1.1, -2, -5), anvil(1.25, 0, -3), anvil(1.6, -3, -3, 2), low(70, 40, .5, at=1.25, g=-8), verb=.3, size=1.4),
  Clang_clang_shift=lambda: mix(*[l for i, t in enumerate((0, .42, .84, 1.26)) for l in (T(brk, at=t, semi=3), H(CLANG[1], long=.4, at=t, g=-9, semi=2))], T(VOX.format(2, 'Hurt', 1), at=1.6, semi=-7, g=-5), verb=.3, size=1.4))
sound('bosses', 'foreman-attack', 'effect',
  Keg_heave=lambda: mix(T(OGRE('Effort'), 0, .6, semi=-1, g=-4), T(WHOOSH[1], 0, .5, at=.25, semi=-8), H(keg, long=.2, at=.02, g=-9, semi=-5), verb=.12),
  Barrel_lobbed=lambda: mix(H('s:00861', g=-6, semi=-6), T(EFFORT[1], semi=-8), T(WHOOSH[2], 0, .7, at=.18, semi=-7), T('f:fire-match-378633', 0, .5, at=.3, g=-12), verb=.12),
  Grunt_and_hurl=lambda: mix(T(TROLL('Effort'), 0, .6, semi=-3), H('g:hardware-wood-hit-01', g=-12, semi=-5), T(M + 'WHSH_WhooshMedium_OS_03', at=.3, semi=-8), T(SMALL[1], at=.45, semi=-10, g=-4), verb=.12))
sound('bosses', 'foreman-hammer', 'big',
  Anvil_slam=lambda: mix(T(WHOOSH[2], 0, .3, semi=-6, g=-9), anvil(.18, 0, -8), *slam(.18, -2), low(70, 28, .9, at=.18), H('f:rock-drop-381155', long=.8, at=.3, g=-14), verb=.25, size=1.2, hp=25),
  Sledge_into_plate=lambda: mix(T(OGRE('Effort'), 0, .5, semi=-4, g=-9), T('f:metal-boom-209772', .04, .9, at=.2, semi=-5), H('f:hammering-anvil-bounce-395863', long=.6, at=.2, semi=-7), low(75, 28, .8, at=.2), verb=.25, size=1.2, hp=25),
  Stone_breaker=lambda: mix(H('g:break-rock-hit-01', semi=-3), H(STONE, semi=-2), anvil(0, -5, -5, 2), low(80, 30, .8, g=-8), H('g:break-rock-falling-05', long=.8, at=.2, g=-8), H(chop, g=-6, semi=-5), verb=.2, size=1.1, hp=25))
sound('bosses', 'foreman-shoulder', 'effect',
  Shoulder_barge=lambda: mix(T(EFFORT[1], semi=-8, g=-5), H(M + 'FGHTImpt_Kick_OS_03', at=.1, semi=-5), H(GEAR[0], long=.3, at=.08, g=-9), low(90, 45, .25, at=.1, g=-5), verb=.1),
  Belly_bump=lambda: mix(T(TROLL('Hurt', 1), 0, .3, semi=-4, g=-7), H('f:hockey-body-check-into-the-boards-161996', at=.08, semi=-3), verb=.08),
  Out_of_my_way=lambda: mix(man('Hurt', 3, 1, semi=-8), H(M + 'FGHTImpt_PunchHardest_OS_01', long=.3, at=.12, semi=-4), H(CLANG[3], long=.3, at=.14, g=-15, semi=-6), verb=.12))
apron = lambda at, g=-13: H(M + 'CHAINMvmt_ChainsCreepy_OS_01', long=.3, at=at, g=g)
sound('bosses', 'foreman-hurt', 'effect',
  Oi=lambda: mix(grunt(OGRE('Hurt', 2), 0), apron(.02), verb=.1),
  Gravel_grunt=lambda: mix(man('Hurt', 2, 2, semi=-7), H('g:creature-grunt-03', long=.4, g=-9, semi=-6), verb=.1),
  Winded_bulk=lambda: mix(grunt(TROLL('Hurt', 3), -4), H('s:00319', g=-11, lp=900), apron(.05, -17), verb=.1))
whistle = lambda at, secs=1.0, g=0, k=-4: H('f:steam-whistle-407394', long=secs, at=at, g=g, semi=k, fo=.3)
sound('bosses', 'foreman-half', 'sting',  # "He speeds up the shift."
  Bell_quickens=lambda: mix(*[l for t in (0, .34, .6, .82, 1.0, 1.15, 1.28) for l in (bell(72, t, .5), H('g:kenney-impact-impact-metal-light-000', at=t, g=-12, semi=7))], roar(OGRE('DeathScream'), 1.2, -3, -3, 1.2), verb=.3, size=1.3),
  Steam_whistle=lambda: mix(whistle(0, 1.3), roar(TROLL('DeathScream'), .5, -4, -3, 1.2), anvil(.0, -9, -5), verb=.3, size=1.4),
  Faster_you_lot=lambda: mix(roar(OGRE('Effort'), 0, -3, 0, .7), *[anvil(t, -5 - (i % 2) * 4, -2, 2) for i, t in enumerate((.55, .82, 1.04, 1.22, 1.38, 1.52))], verb=.25, size=1.2))
sound('bosses', 'foreman-death', 'big',  # "needs to include a fade out of the Foreman arrives sound"
  Fall_as_the_bell_dies=lambda: mix(roar(OGRE('Death', 3), 0, -3, 0, 1.4), *crash(1.1, -2), *[(a + 1.6, x * np.linspace(1, 0, len(x)) ** 1.5) for a, x in school(0, 2.0, -9)], verb=.3, size=1.5, hp=22, fo=1.2),
  Hammer_drops_first=lambda: mix(anvil(0, -5, -7), H(DROP[3], long=.9, semi=-6, g=-6), roar(TROLL('Death', 1), .25, -5, 0, 1.3), *crash(1.35, -2), *[(a + 1.8, x * np.linspace(1, 0, len(x)) ** 1.5) for a, x in school(0, 2.0, -10, -5)], verb=.3, size=1.5, hp=22, fo=1.2),
  Last_shift=lambda: mix(roar(GIANT('Death'), 0, 0, -2, 1.8), *crash(1.5, -1), *[l for i, t in enumerate((1.9, 2.4, 3.0, 3.7)) for l in (T(brk, at=t, semi=3 - i, g=-9 - 5 * i),)], verb=.4, size=1.8, hp=22, fo=1.0))
