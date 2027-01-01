"""The ship you start from. The owner, on 1 January: "some sounds for the areas in the menu, like a robotic arm moving for the arms in the armoury, maybe a
slight humming tune for the barman and a radio/radar kind of beeping from the friends station". Nothing high or thin: he turns that down every time."""
import numpy as np
from dsp import RATE
from mix import T, add, db, fade, low, mix, passes, raw
from missing import CLANG, H, M, swell
from night import piston, servo
from tomb import new
import spec, again as last, newyear  # noqa: F401
from again import g_, k

last.ROUND.clear()   # all 326 from before are settled
spec.LEVEL.update(radar=-23)   # counted by its loudest ping, as most of it is silence

# The arms in the armoury run along a rail and have an elbow and a claw.
turn = lambda n, a, secs, at=0, g=0, semi=-7, lp=3200, **q: T(M + f'MOTRSrvo_Servo_OS_0{n}', a, a + secs * 2 ** (semi / 12), at=at, g=g, semi=semi, lp=lp, hp=110, **{**dict(fi=.06, fo=.12), **q})
stops = lambda at, g=-6, semi=-5: [k('metal-medium', 1, at=at, g=g, semi=semi, lp=2600, long=.14), low(120, 70, .09, at=at, g=g - 8)]
new('arm-move', 'ship', 'quiet', 'Armoury: a robot arm moves',
  Heavy_servo_and_a_soft_stop=lambda: mix(turn(1, .5, .9), turn(2, 2, .5, .35, -7, -10), *stops(.92), verb=.12, size=.9),
  Hydraulics_push_it_along=lambda: mix(*piston(0, -3, -4), turn(1, 1.5, .8, .1, -5, -12, 1800), *piston(.8, -5, -6), *stops(.95, -9), verb=.12, size=.9),
  Glides_in_little_steps=lambda: mix(T('f:3d-printer-258148', 2, 2.9, semi=-5, lp=2400, hp=120, fi=.08, fo=.12), turn(1, 2.2, .7, .15, -10, -9), *stops(1.15, -8), verb=.1, size=.9),
  Two_joints_one_after_the_other=lambda: mix(turn(1, .4, .45, 0, 0, -5), turn(1, 2.4, .5, .5, -2, -9), *stops(.47, -12), *stops(1.0, -6, -7), verb=.12, size=.9))
new('arm-grip', 'ship', 'quiet', 'Armoury: its claw takes or lets go of a weapon',
  Claw_clamps_shut=lambda: mix(servo(1, 0, -7, -6, .2), T(M + 'MECHLvr_LeverPull_OS_05', 0, .4, at=.16, semi=-2, lp=4000, hp=70), k('metal-heavy', 2, at=.18, g=-7, semi=-5, long=.2, lp=3000), verb=.1, size=.9),
  Padded_fingers_close=lambda: mix(servo(2, 0, -8, -8, .2), k('soft-medium', 2, at=.17, semi=0, hp=170), g_('arsenal-quiver-leather-squeeze-02', .12, -8, -4, .25), k('metal-light', 1, at=.19, g=-12, semi=-8, lp=2200, long=.12), verb=.08, size=.8),
  Three_fingers_click_round_it=lambda: mix(servo(1, 0, -9, -8, .25), *[k('metal-medium', i, at=.15 + .06 * i, g=-4 + i, semi=-5 - i, lp=2800, long=.12) for i in range(3)], verb=.1, size=.9))

# The barman: a robot with one eye. A hum is a voice with the mouth shut: hardly anything above 700 Hz, every note slides into the next, and none is quite still.
def hum(notes, beat=.42, base=50, robot=0., g=0, at=0, seed=3):
    """`notes`: (steps above `base`, beats), or None for a breath."""
    r = np.random.default_rng(seed); f, a = [], []
    for step, beats in notes:
        n = int(beats * beat * RATE); t = np.arange(n) / RATE
        if step is None: f.append(np.full(n, np.nan)); a.append(np.zeros(n)); continue
        f.append(np.full(n, float(step))); a.append(np.minimum(1, .55 + t / .09) * np.minimum(1, .5 + (n / RATE - t) / .12) * (1 - .25 * t * RATE / n))
    f, a = np.concatenate(f), np.concatenate(a); ok = ~np.isnan(f); idx = np.arange(len(f)); f = np.interp(idx, idx[ok], f[ok])
    smooth = lambda x, secs: (lambda w: np.convolve(np.pad(x, (w, w), 'edge'), np.hanning(2 * w + 1) / np.hanning(2 * w + 1).sum(), 'valid'))(int(secs * RATE / 2))
    f = smooth(f, .07 if robot else .11); a = smooth(a, .09); t = idx / RATE
    drift = np.interp(t, np.arange(0, t[-1] + 1, .23), r.normal(0, 1, int((t[-1] + 1) / .23) + 1)[:len(np.arange(0, t[-1] + 1, .23))])
    f = f + (.05 if robot else .11) * drift + (.1 if robot else .16) * np.sin(2 * np.pi * (4.6 * t + .2 * np.sin(1.3 * t)))
    hz = 440 * 2 ** ((f + base - 69) / 12); ph = 2 * np.pi * np.cumsum(hz) / RATE; y = np.zeros(len(t))
    for h in range(1, 13):
        w = hz * h
        shut = 1 / (1 + ((w - 260) / 190) ** 2) + .1 / (1 + ((w - 1050) / 160) ** 2) + .03 / (1 + ((w - 2100) / 250) ** 2)
        box = (1 / h if h % 2 else .15 / h) / (1 + (w / 1500) ** 4) * (w / (w + 260))   # a small loudspeaker
        y += ((1 - robot) * shut / h ** .6 + robot * box) * np.sin(ph * h + .4 * h)
    y = y * a
    if not robot: y += passes(r.standard_normal(len(y)), lp=900, hp=200) * a * np.abs(y).max() * .03
    return raw(y, at, g, .02, .15)
_ = None
STROLL = [(0, 1), (4, .5), (7, 1.5), (9, .5), (7, 1.5), (4, 1), (_, .5), (2, 1), (5, .5), (4, 1.5), (0, 1), (-3, 1), (_, .5), (-1, 1), (2, .5), (5, 1), (4, .5), (2, 1), (0, 2.5)]
WALTZ = [(7, 2), (4, 1), (5, 2), (2, 1), (4, 1), (5, 1), (4, 1), (0, 2.6), (_, .4), (9, 2), (5, 1), (7, 2), (4, 1), (2, 1), (-1, 1), (2, 1), (0, 3)]
BLUES = [(0, 1.5), (3, .5), (5, 1), (6, .4), (5, .6), (3, 1), (0, 1.5), (_, 1), (-2, .5), (0, .5), (3, 1), (0, .7), (-2, .6), (-5, 2.2), (_, .6), (-2, .7), (0, 2.4)]
cloth = lambda at, g=-17, semi=-4: g_('household-cloth-0' + str(1 + int(at * 3) % 7), at, g, semi, .35, lp=2500)
new('barman-hum', 'ship', 'quiet', 'Bar: the barman hums to himself',
  Strolling_tune=lambda: mix(hum(STROLL, .4, 53), verb=.14, size=1.0),
  Old_waltz_over_a_glass=lambda: mix(hum(WALTZ, .34, 51), *[cloth(.5 + 1.02 * i) for i in range(8)], verb=.16, size=1.1),
  Robot_hums_through_his_speaker=lambda: mix(hum(STROLL, .42, 53, 1.), servo(1, 7.6, -20, -9, .3), verb=.12, size=.9),
  Slow_blues_in_his_circuits=lambda: mix(hum(BLUES, .5, 51, .55), *[cloth(.9 + 1.3 * i, -19) for i in range(6)], verb=.16, size=1.1))

# The friends station: it listens for somebody out there. It goes on for as long as the page is open, so it has to be quiet and never the same twice in a row.
def station(secs, layers, hiss_=-30, hum_=-26, seed=1, lp=1800):
    """A loop: what rings on past the end comes in again at the start."""
    n = int(secs * RATE); r = np.random.default_rng(seed); x = np.fft.rfft(r.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / RATE)
    band = np.fft.irfft(x * (f > 250) * (f < lp) / (1 + f / 900), n); band *= 1 + .5 * np.sin(2 * np.pi * np.arange(n) * 2 / n)
    y = band / np.abs(band).max() * db(hiss_) + db(hum_) * np.sin(2 * np.pi * np.round(110 * secs) / secs * np.arange(n) / RATE)
    for at, one in layers: np.add.at(y, (int(at * RATE) + np.arange(len(one))) % n, one)
    return y
def ping(at, hz, g=0, d=.9, echo=.34, dim=-9, fi=.006):
    t = np.arange(int(d * 2.5 * RATE)) / RATE; one = np.sin(2 * np.pi * hz * t) * np.exp(-t / d * 3.2) + .25 * np.sin(4.01 * np.pi * hz * t) * np.exp(-t / d * 6)
    return [(at + echo * i, fade(passes(one, lp=2400 / (1 + i)), fi, .1) * db(g + dim * i)) for i in range(4)]
pip = lambda at, hz, secs=.09, g=-6: [(at, fade(passes(np.tanh(1.5 * np.sin(2 * np.pi * hz * np.arange(int(secs * RATE)) / RATE)), lp=2200), .006, .02) * db(g))]
far = lambda who, at, g=-9, semi=-2: [(lambda x: (x[0], x[1]))(T(f'g:kenney-voice-voice-{who}', 0, None, at=at, g=g, semi=semi, hp=420, lp=1700, sat=3))]
static = lambda at, secs, g=-12, seed=5: [(at, fade(passes(np.random.default_rng(seed).standard_normal(int(secs * RATE)), lp=2000, hp=400), .01, .05) * db(g - 10))]
new('ship-radar', 'ship', 'radar', 'Friends station: radio and radar',
  Slow_sonar=lambda: station(14, [*ping(.2, 587), *ping(4.9, 587, -1), *ping(6.1, 440, -11, .6), *ping(9.5, 587), *ping(10.9, 494, -13, .6)], -34),
  Sweep_finds_somebody=lambda: station(12, [l for i in range(4) for l in [*[x for j in range(6) for x in pip(3 * i + .5 * j, 392, .035, -22)], *ping(3 * i + 1.27, 698, -4 if i < 3 else -7, .35, .3, -14), *(pip(3 * i + 1.62, 880, .06, -14) if i % 2 else [])]], -33),
  Voices_in_the_static=lambda: station(15, [*static(.4, 1.5), *far('male-war-call-for-backup', .65), *pip(2.0, 784, .12, -12), *ping(5, 523, -6, .5), *static(7.8, 1.5, -12, 8), *far('female-war-target-engaged', 8.05, -10, -3), *pip(9.4, 659, .12, -12), *ping(12.3, 523, -8, .5)], -26, -30),
  Two_ships_calling_each_other=lambda: station(13, [*[x for t, s in zip((.3, .5, .7, 1.1), (.09, .09, .28, .09)) for x in pip(t, 622, s, -6)], *[x for t, s in zip((3.4, 3.8, 4.0, 4.2), (.28, .09, .09, .28)) for x in pip(t, 466, s, -12)], *[x for t, s in zip((6.8, 7.0, 7.4), (.09, .28, .28)) for x in pip(t, 622, s, -6)], *[x for t, s in zip((9.7, 9.9, 10.1, 10.3, 10.5), (.09,) * 5) for x in pip(t, 466, s, -13)]], -31))

last.ROUND.clear()   # all four were picked on 1 January
