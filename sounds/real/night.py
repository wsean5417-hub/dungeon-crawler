"""What the user said on 28 December (last section of ../PICKS.md): sounds to change a little, and sounds to make again.
The versions here take the place of those in spec.py and missing.py, or stand beside the one that was nearly right. Names of versions
that were turned down are never used again: `again` and `more` see to that. KEEP says which older versions stay."""
import numpy as np
import spec, missing
from mix import RATE, T, add, low, mix, passes, raw, room, wet, db
from missing import H, WHOOSH, swell
from spec import CLANG, DROP, M, SOUNDS, sound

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

# Sounds that were picked as they are, and only get other versions beside them.
BESIDE = set()
# Sounds that were not there before, by id: what they are called, and the pack they go into.
ADDED = {}
PACK = {}
