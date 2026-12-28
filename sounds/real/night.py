"""What the user said on 28 December (last section of ../PICKS.md): sounds to change a little, and sounds to make again.
The versions here take the place of those in spec.py and missing.py, or stand beside the one that was nearly right. Names of versions
that were turned down are never used again: `again` and `more` see to that. KEEP says which older versions stay."""
import numpy as np
import spec, missing
from mix import RATE, T, add, low, mix, passes, raw, room, wet, db
from missing import (EFFORT, FLY, GIANT, H, OGRE, SMALL, STAB, STONE, TROLL, VOX, WHOOSH, anvil, bell, brk, call, chop, crash, drums, egg, grunt, inhelm, keg,
                     man, medal, note, pin, punch, roar, school, screech, slam, slice_, swell, toll, wings)
from music import D, Song, slide, tone, tune
from mix import moved, pitch
from spec import BONES, CAMP, CLANG, CRACKLE, DEEP, DROP, DRY, EXPLODE, GEAR, HURT, M, PUDDLE, SHARP, SHOE, SLIME, SOUNDS, SPLASH, BUCKET, boom, helmet, hiss, joint, ring, robot, sound

BY = {s['id']: s for s in SOUNDS}
OLD = {i: set(s['versions']) for i, s in BY.items()}
KEEP = {}   # id: names of older versions that stay, the best first
NEW = {}    # id: names of the versions made here, the best first
def more(i, keep=(), kind=None, **versions):
    """New versions, and only those of the old ones that are named in `keep`."""
    s = BY[i]; named = {n.lstrip('_').replace('_', ' '): f for n, f in versions.items()}
    twice = OLD[i] & set(named); assert not twice, (i, twice)
    KEEP[i] = list(keep); NEW.setdefault(i, []).extend(named)
    s['versions'] = {**s['versions'], **named}
    if kind: s['kind'] = kind
again = more

# Sounds that were picked as they are, and only get other versions beside them.
BESIDE = set()
# Sounds that were not there before, by id: what they are called, and the pack they go into.
ADDED = {}
PACK = {}
def new(section, i, pack, kind, name, **versions):
    sound(section, i, kind); BY[i] = SOUNDS[-1]; OLD[i] = set(); ADDED[i] = name; PACK[i] = pack
    more(i, **versions)

# Guns. Out of doors, a recorded shot is one spike and then almost nothing: made as loud as a spike allows, it is a tick, and that is why
# the first ones sounded thin (they came out quieter than the sword). So here the spike is held back until what follows it can be heard:
# the push of the air, the low end and the ground and walls answering, all of it from the recording itself.

def squash(x, down=30, ratio=4, slow=.05, most=30):
    """Holds back whatever is louder than `down` dB below its peak, and lifts the rest by as much. `slow` is how fast it lets go."""
    n = max(1, int(.001 * RATE)); k = len(x) // n + 1
    e = np.abs(np.pad(x, (0, k * n - len(x)))).reshape(k, n).max(1) / np.abs(x).max()
    fall = np.exp(-.001 / slow)
    for i in range(1, k): e[i] = max(e[i], e[i - 1] * fall)
    over = np.maximum(0, 20 * np.log10(e + 1e-9) + down)
    gain = np.minimum(most, down * (1 - 1 / ratio)) - over * (1 - 1 / ratio)
    y = x * 10 ** (np.interp(np.arange(len(x)), np.arange(k) * n + n / 2, gain) / 20)
    return y / np.abs(y).max()
def dies(x, seconds, after=0.0):
    """Falls away evenly, from `after` on."""
    t = np.maximum(0, np.arange(len(x)) / RATE - after)
    return x * np.exp(-t / seconds)
def shelf(x, hz, up):
    """Everything below `hz` louder by `up` dB."""
    return x + passes(x, lp=hz, order=2) * (db(up) - 1)
def shot(ref, a, long=1.1, at=0, g=0, down=34, ratio=4, fall=.3, semi=0, deep=0, hz=180, **k):
    """A recorded shot from its very first moment, with its body brought up."""
    _, x = T(ref, a, a + long, semi=semi, fi=.0004, fo=.3, **{**dict(hp=28), **k})
    x = dies(squash(x, down, ratio), fall, .03)
    if deep: x = shelf(x, hz, deep)
    return raw(x, at, g, fi=.0004, fo=.25)
def hall(x, seconds=1.4, much=.25, bright=2600):
    """Rolling away through steel corridors: dark, and well under the shot."""
    return wet(x, much, seconds, bright)

near = lambda ref, a, **k: shot(ref, a, .5, **{**dict(fall=.07, down=22, ratio=3), **k})
def gun(*layers, then=(), drop=6, verb=.12, size=1.0, bright=3500, sat=1.2):
    """The shot, its first instant well above the rest so that it cracks and does not only roar, and `then` whatever the hands do next."""
    x = mix(*layers, verb=verb, size=size, bright=bright, sat=sat, hp=26, fo=.3)
    x = x / np.abs(x).max(); t = np.arange(len(x)) / RATE
    x = x * (db(-drop) + (1 - db(-drop)) * np.exp(-(np.maximum(0, t - .012) / .022) ** 1.2))
    return mix((0, x), *then, verb=0, fo=.2, hp=None)

more('gun-shot', kind='gun',
  Big_45_close_up=lambda: gun(near('w:A_42P', .938), shot('w:A_34P', 1.543, 1.1, g=-4, fall=.2, deep=5), shot('f:close-pistol-shot-147317', .966, .45, g=-3, lp=900, fall=.16)),
  Heavy_revolver=lambda: gun(near('w:V_27P', .803, deep=6), shot('w:V_22P', .668, 1.2, g=-3, fall=.24, deep=6), shot('f:beefy-gunshot-337166', .04, .9, g=-3, lp=2500, fall=.12), size=1.2, drop=8),
  Rifle_crack_and_boom=lambda: gun(near('w:C_28P', .608, deep=4), shot('w:C_31P', .334, 1.3, g=-2, fall=.26, deep=7), shot('f:rifle-fired-at-an-indoor-range-231245', .644, .8, g=-5, fall=.2)),
  Nine_millimetre_in_a_steel_hall=lambda: gun(near('w:X_39P', 1.408, deep=5), shot('f:indoor-handgun-blank-344142', .03, .5, g=-4, fall=.15, deep=6), shot('w:X_31P', 1.083, .9, g=-6, fall=.2, deep=4), verb=.3, size=1.5, bright=4500))

# "I like the pump, but the shot is nowhere near beefy enough or real enough." The pump is the one from `Charles Daly then pump`.
pumped = lambda at, g=-9: raw(squash(T('w:H_6', 1.25, 1.75)[1], 12, 2, .02), at, g)
more('shotgun-fire', keep=['Charles Daly then pump'], kind='blast',
  Twelve_gauge_boom_then_pump=lambda: gun(near('w:H_21P', .463, deep=4, fall=.14), shot('w:H_16P', .603, 1.4, g=-2, fall=.2, deep=8), shot('f:gun-big-reverb-1-164666', .03, 1.2, g=-4, fall=.15), then=[pumped(.75)], size=1.3),
  Deep_thunder_then_pump=lambda: gun(near('w:O_21P', .428, deep=6), shot('w:O_17P', .693, 1.6, g=0, fall=.27, deep=9, semi=-2), shot('f:beefy-gunshot-337166', .04, 1.3, g=-2, semi=-3, fall=.2), low(75, 34, .7, g=-6), then=[pumped(.95)], verb=.18, size=1.8),
  Indoor_blast_then_pump=lambda: gun(near('w:K_22P', .838, deep=4), shot('f:uts-15-shotgun-with-pump-action-4takes-233044', 2.073, .95, g=-1, fall=.25, deep=12), shot('f:shotgun-shot-163455', .015, .6, g=-3, fall=.25, deep=6), low(90, 42, .4, g=-7), then=[pumped(.7)], verb=.2, size=1.1, bright=5000),
  Dry_slam_then_pump=lambda: gun(near('w:N_30P', 1.698, deep=8, fall=.12), shot('w:N_26P', .783, .8, g=-3, fall=.13, deep=9), shot('f:shotgun-firing-at-an-apple-164667', .024, .5, g=-2, fall=.12, deep=6), low(110, 48, .3, g=-5), then=[pumped(.5)], verb=.05, size=.6))

# "Close, but the shells sound more like bug noises": the recordings are nearly all above 4 kHz. Lower, and with something behind them:
# the hull knocks against the steel, the spring gives, and the latch snaps over it.
def part(ref, a, b, at=0, g=0, semi=-5, lp=6500, body=-10, deep=(170, 105, .07), wood=None):
    """A small mechanical sound with some weight in it."""
    _, x = T(ref, a, b, semi=semi, lp=lp, hp=90, fi=.001, fo=.03)
    out = [raw(squash(x, 18, 3, .02), at, g, fi=.001, fo=.03), low(*deep, at=at, g=g + body, fi=.002)]
    if wood is not None: out.append(H(f'g:kenney-impact-impact-wood-light-00{wood}', at=at, g=g - 6, semi=-5, lp=2600, long=.12))
    return out
rack = lambda at, g=0, ref='w:H_6', a=1.235, b=1.75, semi=-3: [raw(squash(T(ref, a, b, semi=semi, lp=7500, hp=80)[1], 20, 2.5, .02), at, g, fi=.002), low(150, 80, .1, at=at + (1.36 - a) * 1.19, g=g - 7), low(130, 65, .13, at=at + (1.63 - a) * 1.19, g=g - 5)]
shells = lambda first, times, **k: [l for i, t in enumerate(times) for l in part(*first[i % len(first)], at=t, g=-(i % 2) * 1.5, semi=-5 + (i % 3) * .7, wood=i % 3, **k)]
more('shotgun-reload', keep=['Three shells and pump'],
  Four_shells_thumbed_in_and_pump=lambda: mix(*shells([('w:H_3', .905, 1.26), ('w:H_3', 3.52, 3.7), ('w:H_3', 7.5, 7.62)], (0, .4, .76, 1.14)), *rack(1.6), verb=.07),
  Three_heavy_shells_and_pump=lambda: mix(*[l for i, t in enumerate((0, .46, .92)) for l in part('w:O_3', *((1.74, 1.89), (6.915, 7.01), (11.72, 11.84))[i], at=t, semi=-8, lp=3800, body=-7, deep=(150, 85, .08), wood=i)], *rack(1.42, 0, 'w:O_6', 1.03, 1.44, -4), verb=.07),
  Push_and_snap_and_pump=lambda: mix(*[l for i, t in enumerate((0, .5, 1.0)) for l in (*part('w:K_3', *((1.33, 1.37), (4.11, 4.18), (7.02, 7.07))[i], at=t, g=-2, semi=-6, wood=i), T('s:00273', *((.1, .3),)[0], at=t + .04, g=-16, lp=2500), *part('w:N_0', .95, 1.05, at=t + .19, g=-1, semi=-7, lp=4200))], *rack(1.52), verb=.07))
more('shotgun-empty', keep=['Two clicks'], kind='effect',  # "needs to be beefier clicks"
  Heavy_clack_clack=lambda: mix(*part('w:H_8', 1.005, 1.1, semi=-7, lp=5000, body=-7, deep=(190, 95, .07), wood=0), *part('w:N_18', .59, .69, at=.24, g=-2, semi=-6, body=-7, deep=(170, 90, .07), wood=1), verb=.08),
  Hammer_drops_on_nothing=lambda: mix(*part('w:K_7', 1.09, 1.25, semi=-8, lp=4500, body=-7, deep=(170, 90, .08), wood=2), H(DROP[0], long=.12, g=-8, semi=-6, lp=2200), verb=.12),
  Clack_and_half_a_pump=lambda: mix(*part('w:O_8', .252, .36, semi=-6, body=-6, deep=(180, 90, .08), wood=1), *part('w:O_5', 1.08, 1.25, at=.26, g=-3, semi=-5, body=-4), verb=.08))

# Helpers

def stretch(x, by):
    """Longer or shorter without changing its pitch: short pieces of it, laid over each other where they fit best."""
    if abs(by - 1) < .02: return x
    n = int(.036 * RATE); step = n // 2; look = int(.009 * RATE); win = np.hanning(n)
    x = np.pad(x, (look, n + look)); long = int((len(x) - n - 2 * look) * by); out = np.zeros(long + 2 * n); all_ = np.zeros(long + 2 * n)
    last = None
    for at in range(0, long, step):
        c = look + int(at / by)
        if last is not None:
            want = x[last + step:last + step + n]; near = x[c - look:c + look + n]
            if len(want) == n and len(near) >= n: c = c - look + int(np.argmax(np.correlate(near, want, 'valid')))
        piece = x[c:c + n]
        if len(piece) < n: break
        out[at:at + n] += piece * win; all_[at:at + n] += win; last = c
    return (out / np.maximum(all_, .3))[:long]
def imp(ref, a=0, b=None, at=0, g=0, up=6, rough=.35, slow=.8, hp=220, **k):
    """A small throat: higher in every way, but not hurried along as speeding it up would. `rough` is the scratch in it."""
    _, x = T(ref, a, b, fi=.003, fo=.04)
    x = stretch(pitch(x, up), 1 + (2 ** (up / 12) - 1) * slow)
    if rough:
        t = np.arange(len(x)) / RATE; r = np.random.default_rng(7)
        shiver = passes(r.standard_normal(len(x)), lp=95, hp=45); shiver /= np.abs(shiver).max()
        x = x / np.abs(x).max(); x = np.tanh(x * (1 + 2.5 * rough)) * (1 + rough * .9 * shiver)
        air = passes(r.standard_normal(len(x)), lp=7500, hp=2200)
        x = x + air * passes(np.abs(x), lp=30) * rough * .22
    return raw(passes(x, hp=hp, **k), at, g, fi=.004, fo=.07)
goblin = lambda i, at=0, g=0, up=0, **k: imp(f'g:goblins-goblin-{i}', at=at, g=g, up=up, rough=.25, **k)
def fading(layers, seconds, after=0): return [(at, dies(x, seconds, after)) for at, x in layers]
zap = lambda a, b, at, g, **k: T('f:welding-electric-sparks-396240', a, b, at=at, g=g, **{**dict(hp=300, fi=.002, fo=.08), **k})
def shorts(at, times, g=0):
    """Electricity where it should not be: crackles, each with a hum of the mains in it."""
    out = []
    for i, (t, d) in enumerate(times):
        a = 1.5 + (i * .53) % 2.2; n = int(d * RATE); s_ = np.arange(n) / RATE
        out += [zap(a, a + d, at + t, g - (i % 3) * 2), raw(np.tanh(3 * np.sin(2 * np.pi * 100 * s_)) * np.random.default_rng(i).uniform(.6, 1, n), at + t, g - 13, fi=.002, fo=.05)]
    return out
servo = lambda i, at, g=0, semi=0, long=.3, **k: H(M + f'MOTRSrvo_Servo_OS_0{i}', long=long, at=at, g=g, semi=semi, **k)
piston = lambda at, g=0, semi=0: [T(M + 'MACHInd_Hydraulic_OS_01', 2.89, 3.2, at=at, g=g, semi=semi), hiss(.4, .6, at + .03, g - 9, hp=1200, fi=.01, fo=.12)]
thud = lambda at, g=0, k=0: [H('s:00319', at=at, semi=k - 5, g=g), low(105, 42, .32, at=at, g=g - 2), T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .35, at=at, semi=k - 4, g=g - 2)]

# You

more('sword-swing', keep=['Heavy whoosh'],  # "beefier": still lighter than the axe
  Broad_blade_cuts_the_air=lambda: mix(T(WHOOSH[1], 0, .42, semi=-3), T('f:sword-swing-390775', .05, .4, g=-7, semi=-4, hp=200), low(130, 60, .2, at=.06, g=-9), verb=.07),
  Deep_double_whoosh=lambda: mix(T(WHOOSH[2], 0, .4, semi=-5), T(M + 'WHSH_WhooshMedium_OS_01', at=.03, semi=-4, g=-3), H('s:00269', long=.25, g=-15), low(110, 52, .22, at=.07, g=-8), sat=.8, verb=.07),
  Swing_with_a_short_grunt=lambda: mix(T(EFFORT[0], semi=-2, g=-9), T(WHOOSH[4], 0, .42, at=.02, semi=-4), T('f:metal-pipe-swing-1-421094', .05, .35, at=.03, g=-5, semi=-1), low(120, 55, .2, at=.08, g=-9), verb=.07))
scuff = lambda i, at, g=0, k=0: [T('s:01138', *[(.925, 1.14), (1.92, 2.125), (2.95, 3.12)][i % 3], at=at, g=g, semi=k), T(SHOE[i % 5], 0, .2, at=at, g=g - 7, semi=k - 2), low(120, 65, .09, at=at, g=g - 8)]
body = lambda at, g=0, k=0: [T(M + 'FGHTImpt_Kick_OS_02', at=at, semi=k - 4, g=g), H('f:hockey-body-check-into-the-boards-161996', long=.25, at=at, g=g - 4, semi=k - 3, lp=2500), low(120, 50, .2, at=at, g=g - 3), H(GEAR[1], long=.25, at=at, g=g - 11)]
more('shove', keep=['Body check'],  # "include a small amount of steps sounds in there"
  Step_in_and_shoulder=lambda: mix(*scuff(0, 0, -5), *body(.13), *scuff(1, .36, -9), verb=.1),
  Two_quick_steps_and_a_push=lambda: mix(*scuff(0, 0, -7, 2), *scuff(2, .1, -5, 1), *body(.2, 0, 2), T(EFFORT[1], at=.14, g=-10, semi=-1), verb=.1),
  Heavy_push_and_boots_scraping=lambda: mix(*body(.04, 0, -2), *scuff(1, .2, -6), *scuff(2, .34, -7), T('f:footstep-drag-indoors-221650', .3, .75, at=.22, g=-13, lp=5000), verb=.1))
more('sword-hit-trooper',  # "metal crunch for troopers"
  Blade_bites_into_a_plate=lambda: mix(H('g:hardware-metal-slam-01', long=.3, semi=2, g=-3), H('s:00156', long=.22, at=.012, semi=-3, g=-2), H(slice_, at=.03, g=-9, semi=-4), T(SLIME[1], 1.96, 2.19, at=.07, g=-10), low(140, 65, .14, g=-6), verb=.08),
  Clang_and_a_wet_crunch=lambda: mix(T(CLANG[2], 0, .35, semi=-2), T(BONES[1], 0, .3, at=.03, g=-4), T(SLIME[0], 0, .4, at=.07, g=-7), T(M + 'FGHTImpt_PunchHarder_OS_01', 0, .25, g=-5, lp=1800), verb=.09),
  Tin_opened_with_an_axe=lambda: mix(H('g:break-metal-hit-01', long=.35, semi=-3), H(M + 'WEAPSwrd_SwordScrape_OS_01', long=.22, at=.06, g=-10, semi=-3), H(chop, g=-4, semi=-5), T(SLIME[3], 4.6, 4.8, at=.1, g=-11), verb=.08),
  Dull_crack_through_armour=lambda: mix(H('g:kenney-impact-impact-plate-heavy-002', long=.25, semi=-5, lp=4000), H('s:00180', long=.2, g=-5, lp=5000), T(BONES[2], 0, .25, at=.04, g=-6), low(120, 50, .2, g=-3), verb=.06))
more('block',  # "just a grunt, nothing too cartooney"
  Low_mm=lambda: mix(T(HURT[2, 1], 0, .26, semi=-3, lp=1500, fo=.12), T(M + 'FGHTImpt_PunchRegular_OS_03', g=-9, lp=1500), verb=.05),
  Short_hard_grunt=lambda: mix(T(HURT[1, 2], .1, 0.34, semi=-2, lp=3500, fo=.1), T(GEAR[1], .05, .25, g=-16), verb=.05),
  Breath_knocked_through_the_nose=lambda: mix(H('g:exertion-slight-scream-01', long=.2, semi=-5, lp=1800), T('f:male-gasp-3-344416', .15, .32, at=.03, g=-13, semi=-2), T(M + 'FGHTImpt_PunchRegular_OS_01', g=-8, lp=1200), verb=.05),
  Quiet_hngh=lambda: mix(T(EFFORT[1], 0, .24, semi=-4, lp=2200, fo=.12), T(M + 'FGHTImpt_Kick_OS_03', g=-10, lp=1100), verb=.05))
more('aim',  # "just a slight tick, almost like cocking a gun"
  Revolver_hammer_two_clicks=lambda: mix(H('w:S_6', 0, long=.26, lp=9000), verb=.03),
  One_soft_click=lambda: mix(H('w:F_19', 0, long=.09, semi=-2, lp=5500), low(300, 200, .03, g=-14), verb=.03),
  Lever_hammer_drawn_back=lambda: mix(H('w:I_7', 0, long=.22, semi=-1, lp=7000), verb=.04),
  Tick_and_a_grip_tightened=lambda: mix(H('w:V_6', 0, long=.09, lp=7000), H('s:00273', long=.22, at=.03, g=-13, lp=3000, hp=250), hp=150, verb=.03))
more('hurt',  # "a bit deeper, closer to a Minecraft oof from back in the day"
  Blunt_oof=lambda: mix(T(HURT[1, 1], 0, .24, semi=-5, lp=3000, fo=.09), T(M + 'FGHTImpt_PunchRegular_OS_02', g=-10, lp=1200), sat=1, verb=.03),
  Uh_cut_short=lambda: mix(T(HURT[2, 1], 0, .2, semi=-5, lp=2600, fo=.06), low(170, 90, .08, g=-9), sat=1.5, verb=0),
  Deep_ouh=lambda: mix(T(HURT[1, 2], .1, 0.40, semi=-6, fo=.12), T(OGRE('Hurt', 3), 0, .3, semi=2, g=-8, lp=1500), sat=.6, verb=.04),
  Old_game_oof=lambda: mix(raw(np.round(passes(T(HURT[1, 3], 0, .24, semi=-4, fo=.05)[1], lp=3000) * 24) / 24), hp=90, lp=4500, verb=0))
more('catch-fire',  # "a bit deeper and bassier, along with a crackle of fire"
  Bass_whoomph_and_crackle=lambda: mix(T(EXPLODE, .025, .9, semi=-5, lp=700, fi=.03, fo=.5), low(75, 32, .7, g=-8, fi=.03), T(CRACKLE, 3, 5, at=.12, g=1, hp=500, fi=.08, fo=.8), T(DRY, .22, .6, at=.3, g=0), T(DRY, 2.03, 2.45, at=.75, g=-2), hp=26),
  Gas_catches=lambda: mix(T('f:torch-ignite-flame-on-soft-386385', 0, .8, semi=-7, fo=.4), low(65, 34, .6, g=-8, fi=.05), T(CAMP, 5, 6.9, at=.1, g=1, hp=300, fi=.08, fo=.7), T(DRY, 2.95, 3.06, at=.42, g=-4), T(DRY, 2.7, 2.76, at=.8, g=-6), hp=26),
  Rolling_roar_and_sparks=lambda: mix(T('f:explosion-ambient-3-382943', 0, 1.2, semi=-3, lp=900, g=-6, fi=.05, fo=.6), low(58, 36, .9, g=-12, fi=.08), T(CRACKLE, 8, 10, at=.15, g=3, hp=900, fi=.1, fo=.9), T(DRY, .22, .6, at=.55, g=0), hp=26))

# Water, fire, barrels

pour = lambda a, b, at, g, semi=-3: T(M + 'WATRPlmb_FaucetWaterRun_LOOP_01', a, b, at=at, g=g, semi=semi, fi=.35, fo=(b - a) * .6)
more('blast-water', keep=['Mostly water'],  # "close but not quite"; and before: "explosion followed by a woosh of running water"
  Blast_and_water_rushing_out=lambda: mix(*boom(-1), T(SPLASH, .01, 1.5, at=.1, g=0, semi=-3), pour(2, 5.2, .35, 1, -4), T('f:splashing-bath-256316', 3, 5.2, at=.55, g=-6, semi=-4, fi=.4, fo=1.2), hp=25, size=1),
  Muffled_burst_and_a_wave=lambda: mix(T(DEEP, 0, 1.2, g=0, lp=1400), low(80, 30, .8, g=-2), T(SPLASH, .01, 1.5, at=.06, semi=-7, g=2), T(BUCKET, .15, 2.4, at=.3, semi=-4, g=0, fi=.2, fo=1.3), hp=25, size=1.1),
  Slap_of_water_then_it_drains=lambda: mix(T(SHARP, .02, .5, g=-3, lp=2200), low(90, 34, .5, g=-2), T(SPLASH, .01, 1.2, semi=-2, g=2), T(BUCKET, .15, 1.6, at=.12, semi=-1, g=-1, fi=.05, fo=.8), pour(1, 3.6, .7, -5, 1), hp=25, size=.8))
more('barrel-hit',  # "a ting like metal on metal"
  Clear_ting=lambda: mix(H('f:sledgehammer-hitting-spike-351312', 3, long=.5, semi=-1), low(220, 150, .06, g=-10), hp=140, verb=.1),
  Hammer_on_a_steel_drum=lambda: mix(H('g:kenney-impact-impact-metal-heavy-002', long=.6, semi=3), H('f:sledgehammer-hitting-spike-351312', 2, long=.3, g=-7), low(170, 110, .12, g=-7), verb=.12),
  Ting_that_rings_on=lambda: mix(T('v:Anvil_Hit1_v3_rr1_Mid.wav', 0, 1.4, semi=-7, fo=1.0), T(CLANG[1], 0, .2, g=-6, semi=1), hp=160, lp=9000, verb=.12),
  Hollow_barrel_ding=lambda: mix(T(brk, 0, .8, semi=5, g=-2, fo=.5), H('g:kenney-impact-impact-metal-medium-001', long=.3, g=-2), low(130, 95, .2, g=-6), verb=.14))
sizzle = lambda at, secs, g=0, semi=0, a=2.0, **k: raw(dies(T('f:frying-fat-351277', a, a + secs * 2 ** (semi / 12), semi=semi, fi=.01, fo=secs * .4)[1], secs * .33), at, g, fi=.01, fo=secs * .3)
more('fire-out',  # "close but not quite - needs to be a sizzle like fire going out"
  Sizzles_out=lambda: mix(sizzle(0, 1.5, 0), T('f:coffee-machine-steam-153290', 1, 1.5, g=-10, lp=6000, fi=.01, fo=.4), T(DRY, .22, .6, at=.1, g=-9), T(DRY, 2.7, 2.76, at=.6, g=-12), verb=.05),
  Doused_with_a_sizzle=lambda: mix(T(PUDDLE, 1.04, 1.35, g=-5, semi=-2), sizzle(.05, 1.7, 0, -3, 6), T('f:burning-fire-steam-213802', 2, 3.2, at=.05, g=-12, hp=900, fi=.02, fo=.9), verb=.05),
  Spits_and_dies=lambda: mix(*[sizzle(t, d, g, 2 - i * 2, 3 + i * 2) for i, (t, d, g) in enumerate(((0, .5, 0), (.32, .5, -4), (.7, .9, -7)))], *[T(DRY, a, b, at=t, g=g) for a, b, t, g in ((2.95, 3.06, .28, -9), (2.7, 2.76, .66, -11))], verb=.05),
  Pan_under_the_tap=lambda: mix(T('f:food-in-a-frying-pan-417995', 1.0, 2.8, fi=.005, fo=1.4), T('f:coffee-machine-steam-153290', 1, 2.0, at=.02, g=-7, hp=1500, fi=.02, fo=.9), low(160, 80, .2, g=-14), verb=.05))

# Troopers and brutes. Whoever dies is on the floor two thirds of a second later (`goes down` in moves/hurt.ts), so that is when it thuds.

more('trooper-hurt',  # "similar to the oof for the player but a bit robotic as it's coming through a helmet"
  Oof_over_the_radio=lambda: helmet([T(HURT[1, 1], 0, .3, semi=-4)], .9),
  Grunt_and_a_click=lambda: mix((0, helmet([T(HURT[1, 2], .1, 0.38, semi=-3)], .5)), H('g:kenney-scifi-computer-noise-000', long=.05, at=.34, g=-16), T(GEAR[0], 0, .3, g=-14), verb=.05),
  Uh_in_a_tin_can=lambda: mix(raw(robot(passes(T(HURT[2, 1], 0, .28, semi=-4)[1], lp=2600, hp=300), .7)), T(CLANG[4], 0, .2, g=-17, semi=-3), lp=4200, verb=.25, size=.12, bright=2600),
  Buzzing_oof=lambda: mix(raw(robot(passes(T(HURT[2, 2], 0, .32, semi=-2)[1], lp=3200, hp=420), 1.9)), verb=.06, size=.2))
falls = lambda at, g=0, k=0: [H('s:00319', at=at, semi=k - 2, g=g), T(GEAR[2], 0, .6, at=at + .02, g=g - 5), T(DROP[0], 0, .35, at=at + .08, g=g - 10, semi=-3), low(100, 45, .25, at=at, g=g - 5)]
more('trooper-death',  # "more human"
  Shout_and_he_drops=lambda: mix(T(M + 'VOXMale_Male02Death_OS_01', 0, .85, semi=-1, lp=6000), *falls(.667), verb=.12),
  Choking_breath_and_fall=lambda: mix(T(HURT[1, 2], .1, 0.45, semi=-1), T('f:man-gasp-of-breath-401333', .08, .5, at=.27, g=-5, semi=-1), T('g:creature-cough-02', 0, .4, at=.95, g=-11, semi=-4), *falls(.667, 0, -1), verb=.12),
  No_and_a_fall=lambda: mix(T(M + 'VOXMale_Male01Death_OS_01', 0, .8, semi=1, lp=5000), T('f:male-gasp-2-344417', 0, .3, at=.68, g=-10, semi=-3), *falls(.667, 1), verb=.12),
  Long_sigh_and_a_soft_fall=lambda: mix(T(M + 'VOXMale_Male02Death_OS_02', 0, 1.2, semi=-1, lp=3500), H(M + 'CLOTHMvmt_MovementWithGear_OS_04', long=.6, at=.15, g=-11), *falls(.667, -1, -2), verb=.12))
tread = lambda i, at, k=0, g=0: [low(88, 36, .42, at=at, g=g - 5), H('s:07208', at=at, semi=k - 4, lp=1800, g=g - 1), T(M + 'FEETHmn_ShoeMetalLand_OS_01', 0, .4, at=at, semi=k - 7, g=g - 1, lp=4000), T(M + 'DOORMetl_HatchClose_OS_01', .09, .5, at=at, semi=k - 3 + i % 3, g=g - 6, lp=3500), T(DROP[3], 0, .7, at=at, semi=k - 6 + i, g=g - 11, lp=2500)]
more('brute-step',  # "needs to be hefty and hear the weight"
  Sack_of_iron=lambda: mix(*[l for i in range(3) for l in (*tread(i, .75 * i), joint(i, .75 * i - .0 + .2, -12), H(M + 'CHAINMvmt_ChainsCreepy_OS_01', long=.3, at=.75 * i + .05, g=-17, semi=-5))], hp=25, sat=1, verb=.15, size=.7, bright=2500),
  Stomp_and_the_floor_bends=lambda: mix(*[l for i in range(3) for l in (*tread(i, .78 * i, -1), H('s:02388', long=.45, at=.78 * i + .1, semi=-8 + i, g=-15, lp=1200), T(CLANG[0], 0, .3, at=.78 * i, semi=-9, g=-8, lp=2500))], hp=25, sat=1, verb=.2, size=.9, bright=2000),
  Stamp_dust_and_breath=lambda: mix(*[l for i in range(3) for l in (*tread(i, .8 * i, 1), H(STONE, at=.8 * i, g=-9, semi=-5), T('f:cow-breath-multiple-233137', .28, .7, at=.8 * i + .3, semi=-7, g=-13))], hp=25, sat=.8, verb=.18, size=.8, bright=2200),
  Heel_then_toe=lambda: mix(*[l for i in range(3) for l in (*tread(i, .8 * i, -2), *tread(i, .8 * i + .14, 2, -7))], hp=25, sat=1, verb=.16, size=.8, bright=2200))

# The Hive Queen

more('queen-roar',  # never quite right: these are further apart from each other
  Swarm_wakes_then_a_scream=lambda: mix(swell(wings(0, 1.1, -9, -3), 1.0), swell(wings(0, 1.1, -16, -6, 2), 1.0), screech(.9, -7), T('f:chicken-scream-roar-413826', 0, 1.2, at=.92, semi=-9, g=-3, fo=.5), low(70, 32, .9, at=.9, g=-6), verb=.3, size=1.3, hp=30),
  Deep_insect_growl=lambda: mix(T('f:growl-261149', 2.3, 4.2, semi=-6, fo=.8), H('g:creature-bug-04', at=.0, semi=-14, g=-4), *[H('g:creature-bug-02', long=.1, at=.25 + .11 * i, semi=-9 + i % 3, g=-9 - i * .5) for i in range(9)], low(55, 33, 1.4, g=-5), verb=.25, size=1.2, hp=30),
  Three_clicks_and_a_shriek=lambda: mix(*[H(BONES[1], long=.12, at=.22 * i, semi=-3 + i, g=-5) for i in range(3)], *[H('g:rpg-npc-beetle-bite-small', long=.12, at=.22 * i, semi=-8, g=-7) for i in range(3)], T('f:chicken-scream-harsh-413824', 0, 1.2, at=.68, semi=-8, fo=.5), screech(.7, -10, -2, 2), T(OGRE('DeathScream'), 0, 1.3, at=.7, semi=-6, g=-6), verb=.35, size=1.5, hp=30),
  Wet_bellow=lambda: mix(T(TROLL('DeathScream'), 0, 1.6, semi=-6, fo=.5), T(SLIME[0], 0, 1.1, semi=-5, g=-7), T('f:cow-scream-365134', .5, 2.2, semi=-3, g=-6, fo=.6), wings(.2, 1.4, -14, -12), low(65, 34, 1.2, g=-7), verb=.3, size=1.3, hp=30))
new('bosses', 'queen-egg', 'bosses', 'effect', 'Hive Queen: one egg comes out',  # "different from the spitting one, and one sound per egg": in the line of `Wet clutch`, without its hiss
  Wet_plop=lambda: mix(*egg(0, -4), low(120, 60, .14, at=.05, g=-7), H('g:slime-splash-08', at=.05, semi=-8, g=-7, lp=3500), verb=.12),
  Squeezed_out_and_drops=lambda: mix(T(SLIME[2], .1, .45, semi=-7), H('g:slime-bubble-01', long=.25, at=.0, semi=-8, g=-5), H(M + 'FGHTImpt_PunchHarder_OS_01', long=.2, at=.13, g=-5, lp=700, semi=-3), T(SLIME[1], 1.96, 2.15, at=.13, g=-3, semi=-5), low(105, 52, .16, at=.13, g=-6), verb=.12),
  Heavy_slap=lambda: mix(T(SLIME[0], 0, .4, semi=-6), H('g:props-plop-01', semi=-9, g=-3), low(95, 45, .22, g=-3), H('s:00319', g=-9, lp=900, semi=-3), verb=.12))

# The Commander

def bugles(notes, players, beat=.16, spread=.02):
    """Each of them a little off in pitch and in time, as people are."""
    r = np.random.default_rng(4); out = []
    for i, (up, g) in enumerate(players):
        late = r.uniform(0, spread); off = r.uniform(-.13, .13)
        out += [(a + late + r.uniform(0, spread / 2), x) for a, x in call([(m + up, n) for m, n in notes], k=off, g=g, beat=beat)]
    return out
CALL = ((67, 1), (72, 1), (76, 2), (72, 1), (76, 1), (79, 4))
more('commander-entrance', keep=['Bugle call'],  # "make it sound like multiple bugles"
  Bugle_call_by_five_bugles=lambda: mix(*bugles(CALL, ((0, 0), (0, -1), (0, -2), (0, -2), (-12, -5)), spread=.035), *drums((0, .16, .64, 1.12, 1.2, 1.28, 1.6), -11), verb=.4, size=1.8),
  Bugles_in_harmony=lambda: mix(*bugles(CALL, ((0, 0), (0, -2))), *bugles(((64, 1), (67, 1), (72, 2), (67, 1), (72, 1), (76, 4)), ((0, -2), (0, -4))), *bugles(((60, 1), (64, 1), (67, 2), (64, 1), (67, 1), (72, 4)), ((0, -3), (-12, -5))), *drums((0, .16, .64, 1.12, 1.6), -10), T(D['big'], at=1.12, g=-8), verb=.4, size=1.8),
  Bugles_answering_each_other=lambda: mix(*bugles(CALL[:3], ((0, 0), (0, -2))), *[(a + .62, x) for a, x in bugles(CALL[:3], ((0, -3), (-5, -4)))], *[(a + 1.25, x) for a, x in bugles(((76, 1), (72, 1), (79, 5)), ((0, 0), (0, -1), (-3, -3), (-12, -5)))], *drums((1.25, 1.41, 1.57), -9), verb=.4, size=1.8, end=4.2, fo=.8))
more('commander-barrage', keep=['Whistle and impact'], kind='big',  # "time it with each cannonball as they land": now one for each, and it starts with the blow
  Ball_slams_in_and_earth_flies=lambda: mix(T(SHARP, .02, .5, g=-3), T(DEEP, 0, .9, g=-3, semi=3), low(80, 30, .5, g=-8), T('f:rock-drop-381155', .02, .8, at=.06, g=-5, fo=.4), H('g:break-rock-hit-01', g=-3, semi=-3), sat=.6, hp=27, verb=.15, size=.9),
  Short_dry_blast=lambda: mix(T(EXPLODE, .02, .55, semi=1, fo=.3), T('w:H_16P', .603, .9, g=-4), low(95, 34, .4, g=-3), sat=1, hp=27, verb=.1, size=.7),
  Iron_ball_through_the_floor=lambda: mix(T('f:metal-boom-209772', .04, .7, semi=-2), T(SHARP, .02, .35, g=-4, semi=2), H(STONE, at=.03, semi=-4, g=-5), low(75, 28, .6, g=-3), H(DROP[2], long=.4, at=.25, g=-15, semi=-4), sat=.5, hp=27, verb=.15, size=.9))
def falling(ref, a, b, secs, semi0, semi1, g=0, **k):
    """Something on its way down: its pitch slides, and it is loudest just before it arrives."""
    _, x = T(ref, a, b, fi=.001, fo=.005, **k); n = int(secs * RATE); t = np.linspace(0, 1, n)
    y = np.interp(np.cumsum(2 ** ((semi0 + (semi1 - semi0) * t) / 12)) % (len(x) - 2), np.arange(len(x)), x)
    return raw(y * (.12 + .88 * t ** 1.5), 0, g, fi=.02, fo=.025)
new('bosses', 'commander-whistle', 'bosses', 'quiet', 'Commander’s shells come down',  # cut from `Whistle and impact`: a third of a second, and then it lands
  Falling_whistle=lambda: mix(falling('f:whistle-and-explosion-single-firework-336008', .7, 1.2, .34, 2, -7), verb=0),
  Low_howl=lambda: mix(falling('f:rocket-whistle-186933', .2, .9, .34, -8, -17), falling('f:metal-pipe-swing-1-421094', .05, .4, .34, 0, -6, -6), verb=0),
  Rush_of_air=lambda: mix(falling(WHOOSH[2], .05, .4, .34, 5, -5), falling('f:whistlingrocket-2-140723', .3, 1.0, .34, -5, -12, -9), verb=0))
clank = lambda i, at, g=0, k=0: [T(SHOE[i % 5], 0, .25, at=at, semi=-6 + k, g=g), H('g:hardware-metal-slam-01', long=.2, at=at, semi=-3 + k, g=g - 7), low(110, 50, .15, at=at, g=g - 5)]
more('commander-lunge',  # "make it very mechanical for his legs moving"
  Pistons_and_iron_feet=lambda: mix(*[l for i in range(4) for l in (*piston(.17 * i, -5 + i, 5 - i), *clank(i, .17 * i + .09, -3 + i))], servo(1, 0, -9, -3, .6), T(WHOOSH[2], 0, .45, at=.62, semi=-3, g=-3), H('s:00180', long=.25, at=.78, g=-4), verb=.12),
  Servos_whine_and_he_stamps=lambda: mix(servo(1, 0, -2, -6, .35), servo(2, .22, -2, -2, .4), *clank(0, .2, -4), *clank(1, .42, -3), *clank(2, .62, 0, -2), *piston(.6, -3), T(WHOOSH[0], 0, .4, at=.6, semi=-2, g=-5), verb=.12),
  Walking_machine_at_a_run=lambda: mix(*[l for i in range(6) for l in (*clank(i, .115 * i, -6 + i, i % 2 * 2), servo(1 + i % 2, .115 * i, -11, 2 + i, .11))], T('f:electric-toydrill-417983', 1, 1.75, semi=-9, g=-13, fi=.1), hiss(.4, .8, .7, -8, hp=900, fi=.01, fo=.3), *clank(1, .72, 1, -4), verb=.12),
  Spring_winds_up_and_lets_go=lambda: mix(H('f:toy-ratchet-376195', long=.4, semi=-7, g=-6), servo(2, .1, -6, -8, .35), *piston(.42, 0, -2), *clank(3, .46, 0, -3), T(WHOOSH[1], 0, .45, at=.46, semi=-2), H('s:00180', long=.25, at=.7, g=-5), verb=.12))
tumbles = lambda: [man('Death', 1, 2, semi=-4), *[T(D['snare'], at=.1 + .11 * i, g=-14 - i) for i in range(8)], H('s:01822', at=1.15, semi=-4, g=1), H(DROP[0], long=.3, at=1.2, g=-10)]
more('commander-death', keep=['Falls at attention'],  # "add in an electrical sizzle from his legs"
  Falls_and_his_legs_short_out=lambda: mix(*tumbles(), *shorts(.1, ((0, .12), (.27, .1), (.55, .16)), -10), *shorts(1.2, ((0, .35), (.45, .12), (.7, .5), (1.4, .1)), -6), verb=.2),
  Falls_and_sizzles_out=lambda: mix(*tumbles(), sizzle(1.15, 1.9, -5, -4), *shorts(1.15, ((0, .2), (.35, .08), (.6, .08), (1.1, .06)), -7), servo(1, 1.2, -12, -9, .9), verb=.2),
  Legs_wind_down_and_spark=lambda: mix(*tumbles(), raw(np.interp(np.cumsum(np.linspace(1, .15, int(1.5 * RATE))), np.arange(3 * RATE), T('f:electric-toydrill-417983', 1, 4)[1][:3 * RATE]) * np.linspace(1, .1, int(1.5 * RATE)), 1.0, -10, fo=.4), *shorts(1.1, ((0, .3), (.4, .25), (.95, .2), (1.5, .3)), -7), *piston(1.12, -8, -3), verb=.2))

# The Warden

more('warden-thrust',  # "more thud like, as it's a solid punch with a short groan, similar to the brute's slam". The fist lands five drawings in, at 0.42 s, and so does the thud
  Fist_like_a_wall=lambda: mix(grunt(OGRE('Hurt', 1), -6, .35, at=.12, g=-7, lp=2600), *thud(.417), T(M + 'DOORMetl_HatchClose_OS_01', .09, .6, at=.417, semi=-8, g=-6), sat=.8, hp=26, verb=.15, size=.8),
  Groan_and_a_heavy_thud=lambda: mix(grunt(TROLL('Effort'), -6, .4, at=.08, g=-4, lp=2400), *thud(.417, 0, -3), low(65, 27, .6, at=.417, g=-3), H(CLANG[0], long=.3, at=.417, semi=-10, g=-11, lp=2000), sat=.8, hp=26, verb=.18, size=.9),
  Punch_that_shakes_the_floor=lambda: mix(*thud(.417, 0, -1), low(80, 29, .7, at=.417, g=-1), T('g:kenney-scifi-explosion-crunch-000', 0, .5, at=.417, g=-10, semi=-3), grunt(OGRE('Hurt', 3), -7, .4, at=.2, g=-8, lp=2200), sat=1, hp=26, verb=.18, size=.9),
  Stone_fist=lambda: mix(H(STONE, at=.417, semi=-5), H('g:break-rock-hit-01', at=.417, semi=-6, g=-4), *thud(.417, -2, -4), grunt(OGRE('Hurt', 2), -8, .35, at=.1, g=-8, lp=2000), sat=.6, hp=26, verb=.15, size=.8))
more('warden-quake', keep=['Ringing shockwave'],  # "bit more of a thud added". It goes into the floor six drawings in, at half a second
  Heavy_thud_then_it_rings=lambda: mix(H(GEAR[2], long=.4, g=-16, semi=-5), T(WHOOSH[2], 0, .3, at=.27, semi=-9, g=-10), *moved([*thud(0, 1, -3), low(62, 22, 1.4), T(DEEP, 0, 1.2, g=-4, lp=700, fo=.7), *toll(.02, -8, -7, 1.6), H('g:break-rock-falling-03', long=1.0, at=.2, g=-13, semi=-4)], .5), sat=.6, verb=.25, size=1.4, hp=22),
  Stamp_that_hums=lambda: mix(H(GEAR[2], long=.4, g=-16, semi=-5), T(WHOOSH[2], 0, .3, at=.27, semi=-9, g=-10), *moved([H('s:07208', semi=-7, g=1), low(75, 25, 1.0), T('f:metal-boom-209772', .04, 1.0, semi=-7, g=-2), *toll(.05, -10, -9, 2.0), bell(43, .05, 1.8, -13)], .5), sat=.8, verb=.25, size=1.4, hp=22),
  Two_thuds_and_the_ring=lambda: mix(H(GEAR[2], long=.4, g=-16, semi=-5), T(WHOOSH[2], 0, .3, at=.27, semi=-9, g=-10), *moved([*thud(0, 0, -2), low(70, 25, .9), *thud(.19, -5, -5), *toll(.19, -7, -7, 1.7), H('g:break-rock-falling-05', long=.9, at=.3, g=-13, semi=-5)], .5), sat=.6, verb=.25, size=1.4, hp=22))
new('bosses', 'warden-bounce', 'bosses', 'effect', 'Warden’s shield bounces off a wall',
  Hard_clang=lambda: mix(T(CLANG[0], 0, .5, semi=-5), H('g:kenney-impact-impact-metal-heavy-001', long=.4, semi=-3, g=-3), low(130, 60, .16, g=-5), verb=.15),
  Iron_plate_and_stone=lambda: mix(H('g:hardware-metal-slam-01', long=.4, semi=-6), H(STONE, g=-4, semi=-1), T(brk, 0, .5, semi=-5, g=-9, fo=.3), low(115, 55, .15, g=-6), verb=.15),
  Ringing_ricochet=lambda: mix(T(brk, 0, .9, semi=-3, fo=.6), T(CLANG[3], 0, .3, semi=-3, g=-4), ring(1870, .5, -20), low(140, 70, .12, g=-6), verb=.15))
more('warden-half',
  Cracked_bell_and_a_growl=lambda: mix(T(brk, semi=-14), T(brk, at=.015, semi=-12.6, g=-3), H('s:00156', at=.01, g=-4, semi=-8), T('f:growl-261149', 2.3, 4.0, at=.35, semi=-8, g=-2, fo=.6), low(60, 34, 1.2, g=-6), verb=.3, size=1.5, hp=25),
  He_beats_his_shield=lambda: mix(*[l for i, t in enumerate((0, .42, .72, .92)) for l in slam(t, -4 + i, -1)], roar(OGRE('DeathScream'), .98, -8, 0, 1.5), verb=.3, size=1.4, hp=25),
  Stone_splits=lambda: mix(H('g:break-rock-breaking-01', semi=-9), H(STONE, at=.09, semi=-8), H('g:break-rock-falling-03', long=1.2, at=.25, semi=-6, g=-7), low(70, 26, 1.1, g=-2), roar(OGRE('Hurt', 1), .35, -10, -3, .9), *toll(.3, -14, -10, 2.0), verb=.3, size=1.5, hp=25),
  Low_horn_and_a_roar=lambda: mix((0, tone('sax', 38, 1.7, fo=.5, lp=900)), (0, tone('sax', 45, 1.7, fo=.5, lp=900) * .5), T(D['huge'], 0, 1.6, g=0, fo=.6), roar(TROLL('DeathScream'), .5, -7, -2, 1.5), verb=.35, size=1.7, hp=25, end=3.6, fo=.8))
more('warden-death',  # "similar to brute": timber, and then the floor. The shield has sounds of its own.
  Falls_like_a_tree=lambda: mix(T(OGRE('Death'), 0, 1.3, semi=-7, g=-5, lp=3000), T('s:02388', .4, 1.5, at=0, semi=-9, g=-14, lp=1300), *crash(.667, 0), T('f:metal-boom-209772', .04, .9, at=.667, semi=-6, g=-5), hp=22, verb=.25, size=1),
  Last_breath_and_the_whole_weight=lambda: mix(T(GIANT('Death'), 0, 1.6, semi=-2, g=-5, fo=.6), *crash(.667, 0), H('g:break-rock-breaking-01', at=.67, semi=-8, g=-6), low(55, 23, 1.3, at=.667, g=-3), hp=22, verb=.25, size=1),
  Knees_then_all_of_him=lambda: mix(grunt(TROLL('Death', 1), -7, 1.2, g=-4, lp=2800), *thud(.34, -5, -4), *crash(.667, 0), H('f:rock-drop-381155', long=1.0, at=.72, g=-10, semi=-4), hp=22, verb=.25, size=1),
  Groan_and_a_wall_comes_down=lambda: mix(T('f:growl-261149', 0, 1.1, semi=-8, g=-4, fo=.5), H('g:break-rock-breaking-01', at=.66, semi=-6), H(STONE, at=.667, semi=-9), *crash(.667, -1), H('g:break-rock-falling-05', long=1.2, at=.85, semi=-5, g=-7), hp=22, verb=.25, size=1.1))
new('bosses', 'warden-edge', 'bosses', 'effect', 'Warden’s shield lands on its edge',
  Iron_edge_on_the_floor=lambda: mix(T(CLANG[4], 0, .35, semi=-6), H('g:kenney-impact-impact-metal-heavy-003', long=.3, semi=-5, g=-4), low(140, 70, .12, g=-7), verb=.15),
  Clink_and_a_hum=lambda: mix(T(brk, 0, .7, semi=-8, fo=.4), H(DROP[1], long=.2, semi=-5, g=-6), verb=.15),
  Short_heavy_clunk=lambda: mix(H('g:kenney-impact-impact-plate-heavy-001', long=.25, semi=-6), H('w:N_18', long=.1, semi=-8, g=-7), low(110, 55, .16, g=-4), verb=.12))
new('bosses', 'warden-flat', 'bosses', 'big', 'Warden’s shield falls flat',
  Slab_of_iron_lands=lambda: mix(*slam(0, 0, 0), T(DROP[3], 0, 1.0, semi=-6, g=-6), hp=26, verb=.2, size=1),
  Big_clang_and_it_settles=lambda: mix(T('f:metal-boom-209772', .04, .9, semi=-2), T(CLANG[0], 0, .5, semi=-7, g=-2), *[H('f:metal-bowl-spinning-upside-down-04-405761', long=.1, at=.3 + t, semi=-10, g=-13 - i * 2) for i, t in enumerate((0, .12, .2, .26, .3))], low(80, 32, .5, g=-3), hp=26, verb=.2, size=1),
  Gate_dropped_on_stone=lambda: mix(H('g:hardware-metal-slam-01', semi=-9), H(STONE, semi=-3, g=0), T(CLANG[2], 0, .6, semi=-8, g=-1), T('v:gong_f.wav', 0, 1.4, semi=-6, g=-10, fo=.9), low(75, 32, .5, g=-8), hp=26, verb=.2, size=1.1))

# The Twins: "I would like to add some more gremlin sounding versions of ones I've picked, like higher pitched". What was picked stays picked.

BESIDE |= {'twins-entrance', 'twins-throw', 'twins-death'}
ha = lambda up, at, g=0, i=1, secs=1.0, **k: imp(OGRE('Laugh', i), 0, secs, at=at, g=g, up=up, **k)
beat2 = lambda: [T('v:bdrum_ff_rr1.wav', at=.05), T('v:bdrum_ff_rr1.wav', at=1.05, semi=3)]
more('twins-entrance', keep=['Question and answer', 'Stamp stamp hah', 'Cracking knuckles'],
  Question_and_answer_a_little_higher=lambda: mix(ha(4, 0, rough=.3), ha(8, 1.0, rough=.3), *beat2(), verb=.18, size=1.0, end=3.2, fo=.7),
  Question_and_answer_much_higher=lambda: mix(ha(11, 0, rough=.45, slow=.7), ha(15, 1.0, rough=.45, slow=.7), *beat2(), verb=.18, size=1.0, end=3.2, fo=.7),
  Two_gremlins_cackling=lambda: mix(imp('f:crazy-laugh-thing-344031', .02, 1.25, up=3, rough=.5), imp('f:witch-s-laugh-348142', .95, 2.6, at=.9, up=4, rough=.4, slow=.4), goblin(7, .6, -5, 2), goblin(14, 1.9, -5, 4), *beat2(), verb=.18, size=1.0, end=3.4, fo=.7))
toss2 = lambda: [T(WHOOSH[5], 0, .6, at=.2, semi=-5), T(M + 'WHSH_WhooshMedium_OS_01', at=.3, semi=-7, g=-4)]
more('twins-throw', keep=['Cannon throw', 'Hup and away', 'Heave ho'],
  Cannon_throw_a_little_higher=lambda: mix(imp(EFFORT[1], up=1, rough=.3), imp(EFFORT[0], at=.05, up=5, g=-2, rough=.3), *toss2(), verb=.12),
  Cannon_throw_much_higher=lambda: mix(imp(EFFORT[1], up=8, rough=.45), imp(EFFORT[0], at=.05, up=12, g=-2, rough=.45), *toss2(), verb=.12),
  Heave_and_a_wheee=lambda: mix(goblin(2, 0, -2, 1), *toss2(), imp('f:crazy-laugh-thing-344031', .3, 1.1, at=.22, up=7, g=-4, rough=.35, slow=.6), verb=.12))
new('bosses', 'twins-land', 'bosses', 'big', 'A thrown Twin lands',  # "needs a bigger thud on landing"
  Great_soft_thud=lambda: mix(*thud(0, 0, -3), low(72, 30, .6, g=-6), T('g:kenney-impact-impact-soft-heavy-000', 0, .3, semi=-6), H(GEAR[2], long=.4, at=.04, g=-13), sat=.6, hp=25, verb=.15, size=.9),
  Belly_first=lambda: mix(H('f:hockey-body-check-into-the-boards-161996', semi=-7), H('s:07208', semi=-5, g=-6), H('s:00319', semi=-2, g=-1), T(SLIME[1], 1.96, 2.19, g=-3, semi=-3), low(80, 34, .4, g=-7), hp=25, verb=.15, size=.9),
  Thud_and_a_bounce=lambda: mix(*thud(0, 0, -2), low(75, 29, .6), *thud(.27, -8, 2), H(M + 'METLImpt_MetalObjDrop_OS_04', long=.4, at=.02, semi=-7, g=-12), sat=.5, hp=25, verb=.15, size=.9))
more('twins-half', keep=['Calls then screams'],  # "not sure why it echoes"
  Calls_then_screams_without_the_echo=lambda: mix(man('Hurt', 2, 2, semi=-3), H('g:creature-ooh', long=.6, at=.55, semi=-7, g=-5), roar(VOX.format(1, 'DeathScream', 1), 1.3, -6, 0, 1.3), verb=0),
  Calls_then_screams_a_little_higher=lambda: mix(imp(VOX.format(2, 'Hurt', 2), up=2, rough=.25), imp('g:creature-ooh', 0, .6, at=.55, up=0, g=-5, rough=.2), imp(VOX.format(1, 'DeathScream', 1), 0, 1.3, at=1.3, up=1, rough=.4), verb=0),
  Calls_then_screams_much_higher=lambda: mix(imp(VOX.format(2, 'Hurt', 2), up=9, rough=.35), imp('g:creature-ooh', 0, .6, at=.5, up=7, g=-4, rough=.3), imp(VOX.format(1, 'DeathScream', 1), 0, 1.2, at=1.15, up=8, rough=.55), verb=0),
  Gremlin_loses_its_temper=lambda: mix(goblin(4, 0, -6, 3), goblin(8, .62, -9, 5), goblin(3, 1.15, 0, 4), imp('f:chicken-scream-harsh-413824', 0, 1.1, at=1.9, up=-2, rough=.3, slow=.5, g=-1), *[l for i in range(3) for l in (low(110, 60, .1, at=1.2 + .2 * i, g=-9),)], verb=.05))
down2 = lambda: [H('s:03079', at=.6, semi=-4), H('s:01789', at=.95, semi=-5), H('s:00319', at=1.25, semi=-6), low(65, 28, .7, at=1.25), H(GEAR[2], long=.6, at=1.3, g=-9)]
more('twins-death', keep=['Tumbles and lands', 'Big top falls', 'Last bow'],
  Tumbles_and_lands_a_little_higher=lambda: mix(imp(VOX.format(2, 'Death', 1), up=2, rough=.3), *down2(), verb=.15),
  Tumbles_and_lands_much_higher=lambda: mix(imp(VOX.format(2, 'Death', 1), up=9, rough=.45), *down2(), verb=.15),
  Squeals_all_the_way_down=lambda: mix(goblin(12, 0, 0, 5, slow=1.3), goblin(5, .62, -5, 3), goblin(10, .97, -6, 0), *down2(), goblin(9, 1.55, -11, -3, slow=1.5), verb=.15))
blow = lambda at=0, g=0, k=0: [*punch(at, k, g), H('f:hockey-body-check-into-the-boards-161996', long=.25, at=at, g=g - 6, semi=k - 4, lp=2200)]
more('twins-attack',
  Cackle_and_a_fist=lambda: mix(imp('f:crazy-laugh-thing-344031', .02, .4, up=2, g=-5, rough=.4, slow=.4), *blow(.2), verb=.1),
  Hiyah_and_two_punches=lambda: mix(goblin(11, 0, -3, 2), *blow(.12, -2, 1), goblin(1, .24, -5, 6), *blow(.32, 0, -1), verb=.1),
  Growl_from_a_small_throat=lambda: mix(goblin(7, 0, -3, -2, slow=1.4), T(WHOOSH[3], 0, .35, at=.03, g=-9, semi=-3), *blow(.16, 0, -2), verb=.1),
  Heavy_slap_and_a_giggle=lambda: mix(*blow(.03, 0, 1), H(M + 'FGHTImpt_Kick_OS_02', long=.2, at=.03, g=-3), imp('f:quick-giggle-351170', .05, .5, at=.2, up=4, g=-6, rough=.45, slow=.3), verb=.1))
more('twins-hurt',
  High_ow=lambda: mix(imp(HURT[1, 1], up=6, rough=.35), T(M + 'FGHTImpt_PunchRegular_OS_02', g=-10, lp=1500), verb=.06),
  Scratchy_yelp=lambda: mix(goblin(6, 0, 0, 3), goblin(13, .13, -6, 1), T(M + 'FGHTImpt_PunchRegular_OS_01', g=-10, lp=1500), verb=.06),
  Cross_little_growl=lambda: mix(goblin(14, 0, 0, -3, slow=1.3), T(M + 'FGHTImpt_PunchHarder_OS_02', g=-11, lp=1200), verb=.06),
  Tiny_shriek=lambda: mix(imp('g:creature-scream-02', .02, .35, up=1, rough=.4), low(180, 110, .06, g=-12), verb=.06))

# The Foreman

SIREN = 'f:warning-siren-war-siren-trondheim-norway-262278'
more('foreman-entrance',  # "none fit my thoughts"; and long before: "more like a start of shift or school bell sound". So these have little in common.
  School_bell=lambda: mix(T('f:alarm-bell-418705', .07, 2.1, semi=-2, fo=.5), T(brk, 0, .5, semi=8, g=-16), verb=.2, size=1.2),
  Factory_siren_and_boots=lambda: mix(T(SIREN, 1.0, 3.6, semi=-3, fi=.35, fo=.9, g=-2), *[l for i, t in enumerate((1.5, 2.05, 2.6)) for l in tread(i, t, 1, -3 + i)], verb=.25, size=1.5, hp=28),
  Hammer_drops_and_he_laughs=lambda: mix(anvil(0, 0, -7), *slam(0, -4, -1), roar(OGRE('Laugh', 1), .75, -5, -1, 1.5), H(M + 'CHAINMvmt_ChainsCreepy_OS_01', long=.8, at=.45, g=-14), verb=.25, size=1.3, hp=28),
  Steam_whistle_at_the_gate=lambda: mix(T('f:steam-whistle-407394', 4.795, 5.18, semi=-7, sat=.5), T('f:steam-whistle-407394', 4.795, 5.18, at=.55, semi=-7, sat=.5), hiss(.4, 1.8, .35, -9, hp=700, fi=.05, fo=.9), *slam(1.25, -2, -2), verb=.25, size=1.4, hp=28),
  Lift_gate_slams_and_a_grunt=lambda: mix(H('f:elevator-door-closing-205658', semi=-4, long=1.3, g=-3), *slam(1.2, -2), man('Hurt', 1, 1, semi=-9, at=1.6, g=-1), verb=.2, size=1.2, hp=28))
STEAM = 'f:jacobite-steam-train-203175'
def chuff(at, g=0, k=0, d=.2):
    return [T('f:depressurization-of-the-brakes-of-a-train-140036', .4, .4 + d * 2 ** ((k - 5) / 12), at=at, g=g, semi=k - 5, hp=180, lp=5500, fi=.012, fo=d * .7), low(95, 48, .14, at=at, g=g - 5)]
def toot(at, secs, g=0, semi=-3, bend=.6):
    """A steam whistle, from the first recorded blast of one, held for as long as is wanted, and its pitch sags at the end."""
    x = load('f:steam-whistle-407394')[int(4.83 * RATE):int(4.96 * RATE)]; w = np.sin(np.linspace(0, np.pi / 2, 1200))
    k = np.hanning(int(.03 * RATE)); k /= k.sum(); e = np.convolve(np.pad(np.abs(x), len(k), mode='reflect'), k, 'same')[len(k):-len(k)]
    x = x / (e + e.max() * .05); out = x.copy()
    while len(out) < (secs + .6) * RATE * 2 ** (max(0, semi + 1) / 12): out[-1200:] = out[-1200:] * w[::-1] + x[:1200] * w; out = np.concatenate([out, x[1200:]])
    n = int(secs * RATE); t = np.linspace(0, 1, n); up = semi + np.minimum(0, (t / .06 - 1)) * 2 - bend * np.maximum(0, (t - .7) / .3) ** 2 * 3
    return raw(np.interp(np.cumsum(2 ** (up / 12)), np.arange(len(out)), out), at, g, fi=.02, fo=.12)
from dsp import load
more('foreman-half',  # "I like the idea of the cartoon steam coming out the ears, so steam train sound"
  Train_whistle_and_steam=lambda: mix(toot(0, .35, 0), toot(.45, 1.1, 1), hiss(.4, 1.9, .1, -8, hp=900, fi=.05, fo=.9), *[l for i, t in enumerate((1.45, 1.72, 1.95, 2.15, 2.32, 2.47)) for l in chuff(t, -2 - i * .5)], verb=.15, size=1.2),
  Chuffs_faster_and_blows=lambda: mix(*[l for i, t in enumerate(np.cumsum([0, .34, .3, .26, .22, .19, .16, .14, .12])) for l in chuff(float(t), -7 + i * .8, i * .5)], toot(1.75, 1.2, 1, -1), hiss(.4, 1.6, 1.75, -6, hp=1200, fi=.02, fo=.8), verb=.15, size=1.2),
  Boiling_over=lambda: mix(swell(T('f:light-boil-and-steam-180935', 4, 5.1, g=-4, semi=-3), .9), roar(OGRE('Effort'), .35, -5, -4, .7), toot(.95, .9, 0, 2, 0), toot(.97, .9, -3, 5, 0), hiss(.4, 1.7, .95, -4, hp=700, fi=.02, fo=.9), verb=.12, size=1),
  Deep_engine_whistle=lambda: mix(toot(0, 1.3, 0, -10), toot(.02, 1.3, -3, -7), toot(.03, 1.3, -5, -3), *[l for i in range(5) for l in chuff(1.35 + .27 * i, -1 - i, -3)], roar(TROLL('DeathScream'), .3, -5, -8, 1.0), verb=.18, size=1.4))
more('foreman-death',  # "needs to include a fade out of the Foreman arrives sound": the same bell, siren, whistle and laugh
  Falls_and_the_bell_runs_down=lambda: mix(roar(OGRE('Death', 1), 0, -5, -2, 1.3), *crash(.667, -1), *fading([T('f:alarm-bell-418705', .07, 2.4, at=.95, semi=-4, g=-5)], .7, .2), hp=22, verb=.25, size=1.3, fo=1.0),
  Falls_and_the_siren_winds_down=lambda: mix(roar(GIANT('Death'), 0, -2, -2, 1.4), *crash(.667, -1), raw(np.interp(np.cumsum(np.linspace(1, .35, int(2.4 * RATE)) * .84), np.arange(4 * RATE), load(SIREN)[int(2 * RATE):int(6 * RATE)]) * np.linspace(1, 0, int(2.4 * RATE)) ** 1.3, .8, -5, fi=.3, fo=.5), hp=22, verb=.25, size=1.4, fo=1.0),
  Steam_goes_out_of_him=lambda: mix(*crash(.667, -1), roar(TROLL('Death', 1), 0, -5, -3, .9), toot(.75, 1.5, -5, -4, 2.2), T('f:depressurization-of-the-brakes-of-a-train-140036', .4, 2.8, at=.75, g=-3, hp=400, fi=.05, fo=2.0), *[l for i, t in enumerate((1.2, 1.65, 2.25, 3.0)) for l in chuff(t, -8 - i * 2.5, -2 - i)], hp=22, verb=.2, size=1.2, fo=.8),
  Hammer_falls_and_then_he_does=lambda: mix(roar(OGRE('Hurt', 1), 0, -7, -3, .7), anvil(.3, -4, -8), H(DROP[3], long=.7, at=.3, semi=-8, g=-8), *crash(.667, 0), T('f:growl-261149', 0, 1.4, at=1.1, semi=-7, g=-12, fo=.9), hp=22, verb=.25, size=1.2, fo=.8))
more('foreman-hammer', keep=['Anvil slam'],  # "with a bigger thud at the end". The hammer comes down seven drawings in, at 0.58 s: before, the blow was heard 0.4 s too early
  Anvil_slam_and_a_deep_thud=lambda: mix(*moved([T(WHOOSH[2], 0, .3, semi=-6, g=-9), anvil(.18, -2, -8), *slam(.18, -2), low(66, 25, 1.2, at=.2, g=1), T(DEEP, 0, 1.0, at=.2, g=-2, lp=900), H('f:rock-drop-381155', long=.8, at=.35, g=-13)], .403), T(OGRE('Effort'), 0, .5, semi=-4, g=-15), sat=.6, verb=.22, size=1.2, hp=23),
  Clang_then_the_floor_gives=lambda: mix(*moved([T(WHOOSH[2], 0, .3, semi=-6, g=-9), anvil(.18, 0, -6), *slam(.18, -5), *thud(.31, 2, -4), low(60, 24, 1.1, at=.31, g=1), H('g:break-rock-breaking-01', at=.31, semi=-8, g=-7)], .403), T(OGRE('Effort'), 0, .5, semi=-4, g=-15), sat=.6, verb=.22, size=1.2, hp=23),
  One_huge_blow=lambda: mix(*moved([T(WHOOSH[1], 0, .3, semi=-8, g=-7), T('f:metal-boom-209772', .04, .9, at=.18, semi=-7), *thud(.18, 0, -5), low(72, 24, 1.3, at=.18, g=1), anvil(.18, -8, -10)], .403), sat=1, verb=.22, size=1.3, hp=23))

# Rooms

grind = lambda at, secs, g, semi=-9: T('f:factory-crane-roll-long-340633', .3, .3 + secs * 2 ** (semi / 12), at=at, g=g, semi=semi, fi=.2, fo=.3)
more('door',  # "beefier, like it's a massive steel vault door size"
  Wheel_turns_bolts_draw_door_swings=lambda: mix(H('f:toy-ratchet-376195', long=.55, semi=-12, g=-9, lp=3500), *[l for i in range(3) for l in (H('g:hardware-metal-slam-01', long=.25, at=.6 + .13 * i, semi=-9 - i, g=-4 + i), low(85, 45, .16, at=.6 + .13 * i, g=-6 + i))], grind(1.05, 1.2, -4), T('s:02388', .4, 1.4, at=1.1, semi=-12, g=-12, lp=1200), *slam(2.2, 0, -5), low(52, 23, 1.3, at=2.2, g=1), sat=.6, hp=22, verb=.3, size=1.7, bright=2500),
  One_enormous_clunk=lambda: mix(T(M + 'DOORMetl_HatchOpen_OS_01', .05, .5, semi=-10), low(62, 27, 1.1, g=1), H('g:hardware-metal-slam-01', semi=-13, g=-2), T('f:metal-boom-209772', .04, .9, semi=-10, g=-1), hiss(.4, 1.6, .28, -9, lp=3500, hp=250, semi=-7, fi=.05, fo=.8), grind(.35, 1.0, -9, -12), sat=.8, hp=22, verb=.3, size=1.8, bright=2200),
  Ten_tons_on_rails=lambda: mix(*slam(0, -4, -6), T('f:tilt-train-door-close-2a-349138', 3, 4.6, at=.12, semi=-12, g=-3, fi=.1, fo=.3), grind(.12, 1.7, -2, -11), low(48, 40, 1.7, at=.12, g=-7, fi=.2), *slam(1.8, 1, -7), low(56, 24, 1.2, at=1.8, g=1), sat=.7, hp=22, verb=.3, size=1.7, bright=2300),
  Locks_blow_and_steel_rolls_back=lambda: mix(*[l for i in range(2) for l in (*piston(.18 * i, -1, -7), H('g:kenney-impact-impact-plate-heavy-000', long=.3, at=.18 * i, semi=-11, g=-3))], T('f:depressurization-of-the-brakes-of-a-train-140036', .4, 1.5, at=.36, semi=-5, g=-6, fi=.02, fo=.8), grind(.5, 1.4, -3, -13), *slam(1.85, 0, -8), low(50, 22, 1.4, at=1.85, g=1), sat=.7, hp=22, verb=.3, size=1.8, bright=2400))
more('your-turn',  # "something simple to perk the player up"
  Two_quick_notes_up=lambda: tune(('marimba', 0, .35, 69, -2), ('marimba', .09, .6, 76, 0), hall=.08),
  One_bright_tap=lambda: tune(('vibes', 0, .7, 81, 0), ('marimba', 0, .25, 81, -4), hall=.1),
  Plucked_and_ready=lambda: tune(('harp', 0, .6, 62, -1), ('harp', .07, .6, 69, 0), ('harp', .14, .9, 74, 0), hall=.12),
  Low_then_high_knock=lambda: mix(T(D['wood'], 0, .2, semi=-7), T(D['wood'], 0, .3, at=.11, semi=0, g=1), (.11, tone('marimba', 74, .4, fo=.3) * .5), verb=.08))
more('run-start',
  Lights_come_on_one_by_one=lambda: mix(*[l for i, t in enumerate((0, .42, .78)) for l in (T(M + f'MECHLvr_LeverPull_OS_0{i + 1}', 0, .5, at=t, semi=-3 + i, g=-3 + i), low(62 + 6 * i, 55 + 6 * i, .5, at=t, g=-7))], (.78, tone('organ', 38, 2.0, fo=1.2) * .5), (.78, tone('bowed', 62, 2.0, fo=1.2, fi=.3) * .35), verb=.3, size=1.6),
  Three_strikes_and_go=lambda: mix(*[T(D['huge'], 0, 1.4, at=t, g=g, semi=s_, fo=.6) for t, g, s_ in ((0, -5, 0), (.4, -3, 0), (.8, 0, -2))], T(brk, 0, 1.6, at=.8, semi=-7, g=-6, fo=1.0), (.8, tone('organ', 38, 2.0, fo=1.0) * .35), (.8, tone('organ', 45, 2.0, fo=1.0) * .25), verb=.3, size=1.6, end=3.2, fo=.8),
  Boots_on_and_a_cocked_gun=lambda: mix(H(GEAR[2], long=.4, g=-9), T(SHOE[0], 0, .3, at=.15, g=-5), T(SHOE[2], 0, .3, at=.55, g=-4), *rack(.95, -1), T(D['big'], 0, 1.4, at=1.42, g=-1, fo=.8), verb=.2, size=1.2),
  Rising_strings_and_a_hit=lambda: mix(swell((0, tone('bowed', 50, 1.5, fo=.05, fi=.3)), 1.4), swell((0, tone('bowed', 57, 1.5, fo=.05, fi=.3) * .8), 1.4), swell((0, tone('organ', 38, 1.5, fo=.05) * .5), 1.4), T(D['swell'], .5, 2.0, g=-10, fo=.03), T(D['huge'], 0, 1.8, at=1.5, g=2, fo=.9), (1.5, tone('hardpiano', 26, 2.2, fo=1.4) * .7), (1.5, tone('hardpiano', 50, 2.2, fo=1.4) * .4), verb=.3, size=1.6, end=3.9, fo=.9))
more('life-lost',  # "something like this womp womp style note"
  Wah_wah=lambda: mix(slide(58, .45, .4, -.9, .3), slide(53, 1.0, .3, -2.2, .7, at=.52), lp=2400, verb=.12, size=.8),
  Three_steps_down=lambda: mix(slide(57, .3, 0, -.4, 0), slide(55, .3, 0, -.4, 0, at=.34), slide(50, 1.2, .2, -3.5, .8, at=.68), verb=.15, size=.9),
  Low_brass_womp=lambda: mix(slide(46, .4, .3, -1.2, 0), slide(41, 1.1, .3, -3, .4, at=.48), (0, tone('organ', 34, .4, fo=.15, lp=500) * .4), (.48, tone('organ', 29, 1.0, fo=.6, lp=500) * .4), verb=.15, size=1),
  Womp_and_a_flop=lambda: mix(slide(55, .32, .2, -.8, 0), slide(51, .85, .2, -4.5, .3, at=.38), *thud(1.2, -9, 0), verb=.12, size=.8))
def dying(ref, a, secs, at=0, g=0, semi=0, lp=None):
    """A machine whose power has gone: slower and slower until it stands still."""
    n = int(secs * RATE); t = np.linspace(0, 1, n); x = load(ref)[int(a * RATE):]
    return raw(passes(np.interp(np.cumsum(2 ** (semi / 12) * (1 - t) ** 1.4 + .02), np.arange(len(x)), x), lp=lp) * (1 - t) ** .7, at, g, fi=.004, fo=.15)
more('run-over',  # "just the switch off sound"
  Switch_thrown=lambda: mix(T(M + 'MECHLvr_LeverPull_OS_03', 0, .5, semi=-4), H('w:K_7', long=.12, at=.02, semi=-9, g=-7), low(90, 45, .25, g=-6), verb=.15, size=1),
  Old_screen_goes_dark=lambda: mix(H('f:mouse-click-333575', long=.06, semi=-6, g=-5), raw(np.sin(2 * np.pi * np.cumsum(60 + 1900 * np.exp(-np.arange(int(.45 * RATE)) / RATE / .07)) / RATE) * np.exp(-np.arange(int(.45 * RATE)) / RATE / .12), .02, -6), zap(1.5, 1.62, .02, -13), low(110, 50, .2, at=.02, g=-7), verb=.08),
  Machine_runs_down=lambda: mix(T(M + 'MECHLvr_LeverPull_OS_02', 0, .4, semi=-2, g=-2), dying('m:MACHMisc_MachineHum_LOOP_01', 1, 1.8, .06, 0, 9), dying('f:electric-toydrill-417983', 1, 1.5, .06, -14, -5), verb=.15, size=1.2),
  Breaker_and_silence=lambda: mix(H('m:METLHndl_ElectricBoxOpen_OS_01', long=.3, semi=-5), H('g:kenney-impact-impact-plate-heavy-000', long=.2, semi=-6, g=-5), zap(2.0, 2.1, .01, -8), low(75, 34, .5, g=-3), verb=.25, size=1.6, bright=2500))
more('run-won',
  Last_door_opens_to_daylight=lambda: mix(*slam(0, -7, -3), grind(.1, .8, -12), *[(.7, tone(i, n, 3.0, fo=1.6, fi=f) * db(g)) for i, n, g, f in (('bowed', 62, -6, .3), ('bowed', 69, -7, .4), ('vibes', 74, -4, 0), ('vibes', 78, -6, 0), ('organ', 38, -7, .2))], T('f:birds-clean-389742', .3, 2.8, at=1.2, g=-19, fi=.5, fo=1.2), verb=.35, size=1.8, end=4.2, fo=1.0),
  Five_notes_home=lambda: tune(*[('vibes', t, d, n, g) for t, d, n, g in ((0, .5, 62, -3), (.16, .5, 66, -2), (.32, .5, 69, -1), (.48, .6, 74, 0), (.8, 2.4, 78, 0), (.8, 2.4, 69, -5))], ('organ', .8, 2.4, 38, -6), ('piano', .8, 2.4, 50, -3), hall=.3),
  Bugles_and_a_cheer=lambda: mix(*bugles(((67, 1), (72, 1), (76, 1), (79, 2), (76, 1), (79, 5)), ((0, 0), (0, -2), (-3, -4), (-12, -5)), beat=.15), T(D['big'], at=.75, g=-5), T(D['big'], at=1.05, g=-4), T('f:crowd-cheer-430046', 2, 5.0, at=.9, g=-9, fi=.5, fo=1.5), verb=.3, size=1.6, end=4.4, fo=1.0),
  Slow_drum_and_warm_chords=lambda: mix(*[T(D['big'], 0, 1.4, at=t, g=g, fo=.6) for t, g in ((0, -4), (1.0, -2), (2.0, 0))], *[(t, tone('epiano', n, d, fo=.6) * db(-5)) for t, d, ns in ((0, 1.1, (50, 62, 66)), (1.0, 1.1, (55, 62, 67)), (2.0, 2.4, (50, 66, 69, 74))) for n in ns], verb=.3, size=1.6, end=4.6, fo=1.0))

# "Should depend on what it's hitting": a grenade is a grenade, but the floor answers. The testing area says which floor.

tap = lambda ref, ts, gs, k=0, long=.16, n=0, **q: [H(ref, n, long=long, at=t, g=g, semi=k + i % 2, **q) for i, (t, g) in enumerate(zip(ts, gs))]
B3, G3 = (0, .23, .36, .44), (0, -6, -11, -16)
rolls = lambda at, g=-18, lp=2500: H('s:01328', long=.5, at=at, g=g, lp=lp)
iron = lambda ts=B3, gs=G3, k=-5, lp=5000: tap(DROP[0], ts, gs, k, lp=lp, hp=350)
weight = lambda f=130, g=-15: [low(f + i * 15, f * .55, .08, at=t, g=g + v) for i, (t, v) in enumerate(zip(B3, G3))]
ADDED['frag-bounce'] = 'Grenade bounces on metal'
more('frag-bounce',
  Clank_clank_and_rolls=lambda: mix(*iron(), *tap(CLANG[1], B3, G3, -3), *weight(), rolls(.5, -17), hp=130, verb=.12),
  Heavy_lump_on_steel_plate=lambda: mix(*iron(k=-8, lp=3000), *tap('g:kenney-impact-impact-plate-medium-000', B3, G3, -4), *weight(110, -13), hp=130, verb=.15),
  Bright_steel_ping=lambda: mix(*iron(k=-2), *tap(brk, B3, [v - 9 for v in G3], 5, .3), *weight(150, -17), rolls(.5, -20), hp=130, verb=.12))
def bounce(i, name, **versions): new('floor', i, 'floor', 'effect', name, **versions)
bounce('frag-bounce-stone', 'Grenade bounces on stone',
  Iron_knocks_on_rock=lambda: mix(*iron(lp=3500), *tap(STONE, B3, [v - 2 for v in G3], 1, .12), *weight(140, -16), rolls(.5, -19, 1800), hp=130, verb=.1),
  Chips_fly=lambda: mix(*iron(k=-3, lp=4500), *tap('g:break-rock-hit-01', B3, [v - 3 for v in G3], 2, .14), *weight(150, -16), H('g:break-rock-falling-05', long=.3, at=.05, g=-17, semi=4), hp=130, verb=.1),
  Dull_on_flagstones=lambda: mix(*iron(k=-9, lp=1800), *tap('s:00319', B3[:3], [v - 2 for v in G3], 3, .1, lp=1500), *weight(115, -13), hp=130, verb=.12))
W3, V3 = (0, .27, .42), (0, -7, -13)
bounce('frag-bounce-wood', 'Grenade bounces on planks',
  Knocks_on_deck_boards=lambda: mix(*tap(keg, W3, V3, -3), *tap('g:kenney-impact-impact-wood-medium-001', W3, [v + 1 for v in V3], -2, hp=300), *iron(W3, [v - 5 for v in V3], -6, 3500), *weight(150, -15)[:3], rolls(.5, -17, 1500), hp=130, verb=.07),
  Hollow_floorboards=lambda: mix(*tap('g:kenney-impact-impact-wood-heavy-002', W3, V3, -7), *tap('v:bdrum_ff_rr1.wav', W3, [v - 7 for v in V3], 7, .14), *tap('g:kenney-impact-impact-wood-medium-000', W3, [v + 1 for v in V3], -4, hp=250), *iron(W3, [v - 7 for v in V3], -4, 3500), hp=130, verb=.08),
  Thump_and_a_rolling_rattle=lambda: mix(*tap('g:hardware-wood-hit-01', W3[:2], V3, -3), *iron(W3[:2], [v - 7 for v in V3], -6, 3000), *weight(130, -14)[:2], *[H(keg, long=.05, at=.42 + .07 * i, semi=2 + i % 3, g=-15 - i) for i in range(6)], hp=130, verb=.07))
bounce('frag-bounce-earth', 'Grenade bounces on earth',
  Thud_in_the_dirt=lambda: mix(H('s:00319', long=.2, semi=1, lp=1400), H('s:00319', long=.15, at=.24, semi=4, g=-8, lp=1400), *iron((0,), (-13,), -7, 2000), low(115, 55, .14, g=-3), H('f:dirt-gravel-footstep-166510', long=.25, at=.01, g=-9), hp=130, verb=.04),
  Rustles_into_leaves=lambda: mix(H('s:00319', long=.15, semi=2, lp=1200, g=-2), T('f:crunchy-footsteps-on-leaves-179339', .3, .75, at=.0, g=-5), low(125, 65, .11, g=-4), *iron((0,), (-15,), -6, 2000), hp=130, verb=.04),
  Stuck_in_mud=lambda: mix(T(SLIME[1], 1.96, 2.19, semi=-5, g=-3), H('s:00319', long=.18, lp=1000), low(105, 50, .15, g=-2), hp=130, verb=.04))

# Sneaking. Nothing was right so far, so these four are far apart: all in D minor, 32 seconds, and the beats of the others.

def walls():
    s = Song(120, 64)
    for r in range(4):
        low_ = (26, 26, 22, 24)[r]
        s.pattern('x...x...x...x.x.', .5, lambda at, g, n: s.note('organ', at, .45, low_ + 12, -5 + g, fo=.12, lp=420), r * 16, r * 16 + 16)
        s.swell('organ', r * 16, 16, (low_ + 24,), -15, lp=700)
        for at, n in ((6, 69), (7, 68), (14, 65)): s.note('vibes', r * 16 + at, 4, n, -21, .4 if at != 7 else -.4, fo=1.6)
    s.pattern('..o.....x.....o.', .5, lambda at, g, n: s.hit(D['tom'], at, -20 + g, -.3, semi=-7, lp=900))
    s.pattern('....x...', .5, lambda at, g, n: s.hit(D['hat'], at, -30, .3))
    return s.done(.3, 2.2, 3000)
def plucks():
    s = Song(120, 64)
    for r in range(4):
        up = (0, -2, -4, -5)[r]
        for i, n in enumerate((38, 45, 50, 53, 50, 45, 50, 57) * 4):
            if i % 16 in (5, 13, 15): continue
            s.note('harp', r * 16 + i * .5, .5, n + up, -5 - (i % 2) * 5, (i % 4 - 1.5) * .25, fo=.12, lp=2600)
        s.note('bass', r * 16, 3, 26 + 12 + up, -6, fo=.8); s.note('bass', r * 16 + 8, 3, 38 + up, -8, fo=.8)
        if r % 2: s.swell('bowed', r * 16 + 4, 8, (69, 74), -22)
        s.hit(D['soft'], r * 16, -7); s.hit(D['soft'], r * 16 + 8, -10)
    return s.done(.22, 1.5, 3500)
def corridor():
    s = Song(60, 32)
    for bar, ch in enumerate([(38, 53, 57, 64), (36, 52, 55, 62), (34, 50, 53, 62), (33, 49, 55, 61)] * 2):
        s.note('bass', bar * 4, 1.6, ch[0], -5, fo=.5); s.note('bass', bar * 4 + 2.5, 1.0, ch[0] + 7, -10, fo=.4)
        for k, n in enumerate(ch[1:]): s.note('epiano', bar * 4 + 1 + .03 * k, 2.6, n, -15, (k - 1) * .4, fo=1.2)
    for at, n, d in ((5, 69, 1.5), (6.5, 68, .5), (7, 65, 2.5), (14, 62, 1), (15, 64, 2.2), (21, 72, 1.5), (22.5, 69, 2.5), (29, 65, .8), (29.8, 64, 2)): s.note('sax', at, d, n, -13, .25, fi=.08, fo=.35, lp=1900)
    s.pattern('x.o.', .5, lambda at, g, n: s.hit(D['hat'], at, -27 + g, -.3))
    return s.done(.32, 2.4, 3000)
def beacon():
    s = Song(120, 64)
    for r in range(4):
        root = (38, 38, 34, 36)[r]
        s.swell('pedal', r * 16, 16, (root,), -7, lp=300); s.swell('glass', r * 16 + 4, 10, (root + 24 + 3,), -23)
        for e, (g, pan) in enumerate(((-11, 0), (-18, .5), (-24, -.5))): s.note('vibes', r * 16 + e * 1.5, 2.5, 86, g, pan, fo=1.5); s.note('vibes', r * 16 + 8 + e * 1.5, 2.5, 81, g - 1, -pan, fo=1.5)
        for at in range(16): s.hit(D['soft'], r * 16 + at, -11 if at % 4 else -6, lp=260)
        for at, n in ((5, 62), (5.5, 65), (13, 62), (13.5, 61)): s.note('pick', r * 16 + at, .8, n - 12 + (root - 38), -13, .2, fo=.3, lp=1300)
    return s.done(.42, 3, 3200)
more('music-sneak', Low_pulse_in_the_walls=walls, Plucked_strings_on_tiptoe=plucks, Slow_saxophone_down_the_corridor=corridor, Lonely_beacon=beacon)
