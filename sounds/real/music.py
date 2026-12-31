"""Music and short tunes played on recorded instruments. Pitches are MIDI numbers: 62 is the D above middle C."""
import re
import numpy as np
from dsp import RATE, lines, load
from mix import T, db, fade, low, mix, passes, pitch, raw, room
from spec import DROP, GEAR, M, SHOE, hiss, sound

NAMES = dict(C=0, D=2, E=4, F=5, G=7, A=9, B=11)
def midi(name):
    m = re.match(r'([A-G])([#s]?)(-?\d)', name); return NAMES[m[1]] + bool(m[2]) + 12 * (int(m[3]) + 1)

def bank(kind, pattern, shift=0):
    """All recordings whose name matches, by the pitch in it. Many are named an octave lower than they sound."""
    out = {}
    for p in lines('vcsl.txt' if kind == 'v' else 'meta.txt'):
        m = re.search(pattern, p)
        if m: out.setdefault(midi(m[1]) + shift, f'{kind}:' + p.split('/')[-1].removesuffix('.ogg'))
    assert out, pattern
    return out

BANKS = {k: bank(*v) for k, v in dict(
    vibes=('v', r'Vibes_soft_([A-G]#?\d)_v2', 12), bowed=('v', r'Vibes_bowed_([A-G]#?\d)_', 12), pedal=('v', r'NT5_PedalQuiet_([A-G]#?\d)_', 12),
    organ=('v', r'Rode_Pedal_([A-G]#?\d)\.'), harp=('v', r'KSHarp_([A-G]#?\d)_mf'), marimba=('v', r'Marimba_hit_Outrigger_([A-G]#?\d)_med', 12),
    glass=('v', r'Wine Glasses/Sustains/Slow/glass\d_([A-G]#?\d)_', 12), bow=('v', r'BowedPsaltery_([A-G]#?\d)_Main_LongBow', 12), bell=('v', r'chimes_([A-G]#?\d)_f', 12),
    epiano=('v', r'FMPiano_([A-G]#?\d)_vl2'), sax=('v', r'Tenor Saxophone/Non-Vibrato/[^/]*?_([A-G]#?\d)_', 12),
    piano=('m', r'INSPiano_Vel02_([A-G]s?\d)_'), hardpiano=('m', r'INSPiano_Vel04_([A-G]s?\d)_'), bass=('m', r'INSBassElectric_String[EA]_Finger_([A-G]s?\d)_'), pick=('m', r'INSBassElectric_String[EA]_Pick_([A-G]s?\d)_')).items()}

def tone(inst, note, seconds, fo=0.12, fi=0.002, **k):
    """One note, taken from the nearest recorded one."""
    near = min(BANKS[inst], key=lambda m: abs(m - note))
    x = load(BANKS[inst][near]); e = np.abs(x); start = np.argmax(e > e.max() * 0.03)
    x = pitch(x[start:start + int(seconds * RATE * 2 ** ((note - near) / 12))], note - near)
    return fade(passes(x / np.abs(x).max(), k.get('lp'), k.get('hp', 25)), fi, min(fo, seconds / 2))

class Song:
    """A loop. What rings on past the end carries on at the start, echoes included."""
    def __init__(self, bpm, beats): self.beat = 60 / bpm; self.beats = beats; self.x = np.zeros((2, int(beats * self.beat * RATE)))
    def put(self, x, at, g, pan=0):
        i = (int(at * self.beat * RATE) + np.arange(len(x))) % self.x.shape[1]
        for side, v in ((0, 1 - pan), (1, 1 + pan)): np.add.at(self.x[side], i, x * db(g) * np.sqrt(v / 2))
    def note(self, inst, at, beats, note, g=0, pan=0, **k): self.put(tone(inst, note, beats * self.beat, **k), at, g, pan)
    def hit(self, ref, at, g=0, pan=0, **k): self.put(T(ref, **k)[1], at, g, pan)
    def swell(self, inst, at, beats, notes, g, **k):
        for i, n in enumerate(notes): self.note(inst, at, beats * 1.2, n, g, (i % 3 - 1) * .5, fi=beats * self.beat * .4, fo=beats * self.beat * .5, **k)
    def pattern(self, marks, step, play, start=0, end=None):
        for n in range(int(((end or self.beats) - start) / step)):
            m = marks[n % len(marks)]
            if m != '.': play(start + n * step, 0 if m == 'x' else -7, n)
    def done(self, hall=.25, seconds=2.2, bright=4000, sat=0):
        x = self.x / np.abs(self.x).max(); n = x.shape[1]
        if sat: x = np.tanh(x * (1 + sat))
        out = []
        for side in (0, 1):
            h = np.zeros(n); r = room(seconds + side * .07, bright); h[:len(r)] = r
            out.append(x[side] + hall * np.fft.irfft(np.fft.rfft(x[side]) * np.fft.rfft(h), n))
        return np.array(out)

def tune(*notes, hall=.3, end=None):
    """A few notes: (instrument, start, seconds, pitch, loudness)."""
    return mix(*[(at, tone(i, n, d, fo=d * .5) * db(g)) for i, at, d, n, g in notes], verb=hall, size=1.6, end=end)

D = dict(big='v:bdrum_ff_rr1.wav', huge='v:bdrum_fff_rr1.wav', soft='v:bassdrum_hit_pp1.wav', snare='v:Snare2_HitSN_v5_rr1_Mid.wav', snap='v:snare3_f_rr1.wav', tom='v:TomH_HitM_v4_rr1_Mid.wav', hat='v:HiHat_HitC_v2_rr1_Mid.wav',
         shake='v:Mid_ShakerDouble_Down_rr1.wav', wood='v:wood_click_pp_rr1.wav', brake='v:BrakeDrum1_Hammer_v2_rr1_Mid.wav', swell='v:susCymb1_cresc_2s.wav', crash='v:susCymb1_hit_f1.wav', gong='v:gong_f.wav', timp='v:Timpani2_Hit_v4_rr1_Sum.wav')

# Calm, sneaking, fighting and boss music are all 32 seconds and in D minor, and their beats line up, so one can fade into another.

def lift():
    s = Song(60, 32)
    for bar, chord in enumerate([(50, 57, 60, 65), (55, 58, 62, 65), (48, 55, 58, 64), (53, 57, 60, 64)] * 2):
        at = bar * 4
        for i, n in enumerate(chord[1:]): s.note('epiano', at + .03 * i, 3.4, n, -9, (i - 1) * .3, fo=.8); s.note('epiano', at + 2.5 + .03 * i, 1.2, n, -15, (i - 1) * .3, fo=.5)
        s.note('bass', at, 1.4, chord[0] - 12, -6); s.note('bass', at + 1.5, .5, chord[0] - 12, -11); s.note('bass', at + 2, 1.6, chord[0] - 5, -8)
        for b in (1, 3): s.hit(D['shake'], at + b, -26, .3)
    for at, n, d in ((1, 69, 1), (2, 72, 2), (5, 70, 1), (6, 69, 2.5), (9.5, 67, .5), (10, 64, 2.5), (13, 65, 1), (14, 60, 2), (17, 69, 1), (18, 74, 2), (21, 72, 1), (22, 70, 2.5), (25.5, 67, .5), (26, 70, 2), (29, 69, 3)): s.note('vibes', at, d + 1, n, -9, .15, fo=.8)
    return s.done(.22, 1.6)
def lounge():
    s = Song(60, 32)
    for i, chord in enumerate([(38, 57, 64, 65), (34, 57, 62, 65), (43, 58, 62, 69), (45, 57, 62, 67)]):
        s.note('piano', i * 8, 7.5, chord[0], -8, fo=2)
        for k, n in enumerate(chord[1:]): s.note('piano', i * 8 + .5 + k * .5, 6, n, -14, (k - 1) * .4, fo=2)
        s.swell('bowed', i * 8 + 1, 6, chord[2:], -21)
    for at, n in ((5, 77), (6, 76), (7, 72), (13, 74), (14.5, 69), (21, 77), (22, 79), (23, 74), (29.5, 73), (30.5, 69)): s.note('vibes', at, 3, n, -14, .3, fo=1.2)
    return s.done(.4, 2.6)
def drift():
    s = Song(60, 32)
    for i, chord in enumerate([(38, 57, 62, 65), (36, 55, 60, 64), (34, 53, 58, 62), (36, 55, 60, 67)]):
        s.swell('pedal', i * 8, 8, (chord[0],), -10, lp=400); s.swell('glass', i * 8, 8, chord[1:], -19); s.swell('bowed', i * 8 + 3, 5, (chord[3],), -20)
        for k, n in enumerate((chord[1], chord[2], chord[3], chord[2] + 12, chord[3])): s.note('harp', i * 8 + k * 1.0 + (k == 4), 3, n, -12, k * .2 - .4, fo=1.5)
    return s.done(.45, 3)

def tiptoe():
    s = Song(120, 64)
    line = [(0, 38), (1.5, 38), (3, 41), (4, 45), (6.5, 44), (8, 38), (9.5, 38), (11, 36), (12, 33), (14.5, 37)]
    for r in range(4):
        up = (0, 0, -4, -2)[r]
        for at, n in line: s.note('bass', r * 16 + at, .7, n + up, -4, fo=.08, lp=1400)
        for at, n in ((2, 62), (2.5, 65), (5, 69), (5.5, 68), (10, 62), (10.5, 65), (13, 64), (13.5, 61)): s.note('marimba', r * 16 + at, 1.5, n + up, -11, .35 * (1 if at % 1 else -1))
        if r % 2: s.swell('bow', r * 16 + 6, 8, (74 + up,), -26)
    s.pattern('..x...x...x..ox.', .5, lambda at, g, n: s.hit(D['wood'], at, -20 + g, .4))
    s.pattern('x.o.', 1, lambda at, g, n: s.hit(D['shake'], at + .5, -27 + g, -.4))
    return s.done(.18, 1.2)
def breath():
    s = Song(120, 64)
    for r in range(4):
        s.swell('pedal', r * 16, 16, (38 if r != 2 else 34,), -8, lp=350)
        s.swell('bowed', r * 16 + 2, 8, ((62, 68), (65, 69), (62, 65), (61, 68))[r], -17); s.swell('glass', r * 16 + 8, 7, ((74, 75), (74, 77), (72, 74), (73, 74))[r], -21)
        s.hit('f:man-gasp-of-breath-401333', r * 16 + 7, -27, -.5, a=.08, b=.6, semi=-3, lp=2000)
    for bar in range(16):
        s.hit(D['soft'], bar * 4, -5, lp=400); s.hit(D['soft'], bar * 4 + .6, -9, lp=400)
    s.hit(M + 'METLImpt_MetalObjDrop_OS_04', 27, -26, .6, lp=1500, semi=-5, fo=.5); s.hit(DROP[2], 53, -28, -.6, lp=2000, semi=-3)
    return s.done(.5, 3.2, 2500)
def vents():
    s = Song(120, 64)
    s.pattern('x.o.', 1, lambda at, g, n: s.hit('f:2x-clock-tick-372883', at, -19 + g, .2, b=.12, semi=-3))
    for r in range(4):
        for at, n, d in ((0, 38, 7), (6, 53, 2), (7, 52, 1), (8, 50, 6), (13, 56, 3)): s.note('piano', r * 16 + at, d + 1, n + (0, 0, -4, 1)[r], -5 if n < 45 else -10, 0 if n < 45 else .3, fo=1)
        s.swell('bow', r * 16 + 3, 9, (81 + (0, 1, -1, 0)[r], 74), -27)
        for at in (4, 4.5, 12): s.hit(D['timp'], r * 16 + at, -18, -.3, lp=900)
    return s.done(.4, 2.6)

def drums():
    s = Song(120, 64)
    s.pattern('x..x..x.x..x.xx.', .25, lambda at, g, n: s.hit(D['big'], at, -3 + g, semi=1 if n % 16 > 8 else 0, fo=.2, b=1))
    s.pattern('..o.x.o...oox.oo', .25, lambda at, g, n: s.hit(D['tom'], at, -8 + g, .4 if n % 4 else -.4, semi=-n % 3 * 2, b=.7))
    s.pattern('....x.......x..o', .25, lambda at, g, n: s.hit(D['snare'], at, -9 + g, b=.6))
    for bar, n in enumerate([38, 38, 34, 39] * 4):
        for at, d in ((0, 1.4), (1.5, .4), (2, 1.6)): s.note('sax', bar * 4 + at, d, n, -7, -.2, fo=.15, lp=1800); s.note('sax', bar * 4 + at, d, n + 7, -11, .2, fo=.15, lp=1800); s.note('organ', bar * 4 + at, d, n, -9, lp=900)
        if bar % 4 == 0: s.note('bell', bar * 4, 7, 62, -12, fo=2); s.hit(D['gong'], bar * 4, -16, fo=2, b=5)
        if bar % 4 == 3: s.hit(D['swell'], bar * 4, -14, b=2.05, fo=.05)
    return s.done(.22, 1.8, sat=1)
def organ():
    s = Song(120, 64)
    for bar, n in enumerate([38, 38, 34, 36, 38, 38, 43, 45] * 2):
        at = bar * 4
        s.note('organ', at, 4.1, n, -6, fo=.2)
        for k, step in enumerate((0, 7, 12, 15, 14, 12, 7, 3)): s.note('organ', at + k * .5, .55, n + 12 + step - (1 if n in (34, 36, 43) and step in (3, 15) else 0) + (1 if n in (34, 36) and step in (3, 15) else 0) * 2, -9, (k % 2 - .5) * .6, fo=.06)
        s.pattern('x.xxx.xx', .25, lambda t, g, i: s.note('pick', t, .28, n - 12 if n > 40 else n, -6 + g, fo=.03), at, at + 4)
        s.pattern('x.....x.x.x.....', .25, lambda t, g, i: s.hit(D['big'], t, -4, b=.5, semi=3), at, at + 4)
        s.pattern('....x.......x..o', .25, lambda t, g, i: s.hit(D['snare'], t, -5 + g, b=.5), at, at + 4)
        s.pattern('x.o.', .25, lambda t, g, i: s.hit(D['hat'], t, -21 + g, .3), at, at + 4)
        if bar % 4 == 0: s.hit(D['crash'], at, -14, b=2.5, fo=1.5)
    return s.done(.2, 1.8, sat=1)
def machine():
    s = Song(120, 64)
    riff = [0, 0, 12, 0, 0, 10, 0, 7, 0, 0, 12, 0, 13, 12, 10, 7]
    for bar in range(16):
        at = bar * 4; n = (38, 38, 38, 39)[bar % 4] - (4 if bar in (8, 9, 10) else 0)
        for k, r in enumerate(riff): s.put(np.tanh(tone('pick', n + r, .125, fo=.03) * 6) * .6, at + k * .25, -10 - (k % 2) * 3)
        s.pattern('x...x...x...x.x.', .25, lambda t, g, i: s.hit(D['big'], t, -2, b=.4, semi=4), at, at + 4)
        s.pattern('....x.......x...', .25, lambda t, g, i: (s.hit(D['snap'], t, -8, b=.5), s.hit(D['brake'], t, -13, .2, b=.8, semi=-5)), at, at + 4)
        s.pattern('..o...x...o..x..', .25, lambda t, g, i: s.hit(D['brake'], t, -17 + g, (-.6, .6)[i % 2], b=.4, semi=2), at, at + 4)
        if bar >= 4 and bar % 4 < 3: s.swell('bow', at, 4, (74 + (0, 1, 3)[bar % 4], 62), -20)
        if bar % 4 == 3: s.hit(D['swell'], at, -15, b=2.05, fo=.05); [s.hit(D['tom'], at + 2 + i * .25, -9 + i * .5, i / 4 - 1, semi=i - 8, b=.6) for i in range(8)]
    return s.done(.15, 1.2, sat=1)

sound('music', 'music-calm', 'music', Lift_music=lift, Late_night_lounge=lounge, Harp_and_glass=drift)
sound('music', 'music-sneak', 'music', Tiptoe=tiptoe, Holding_your_breath=breath, Something_in_the_vents=vents)
sound('music', 'music-boss', 'music', War_drums=drums, Cathedral_organ=organ, Machine_heart=machine)

# Short tunes

sound('rooms', 'your-turn', 'quiet', Two_soft_bars=lambda: tune(('marimba', 0, .8, 57, 0), ('marimba', .13, 1, 64, 0), hall=.2), Warm_chime=lambda: tune(('vibes', 0, 1, 62, -3), ('vibes', .12, 1.6, 69, 0), hall=.25))
sound('rooms', 'enemy-turn', 'quiet', Real_drum=lambda: mix(T(D['huge'], 0, 2, fo=1), verb=.25, size=1.4), Drum_and_low_strings=lambda: mix(T(D['big'], 0, 1.6, fo=.8), (0.02, tone('organ', 31, 1.5, fo=1, lp=600) * .5), verb=.25, size=1.4))
sound('rooms', 'press', 'menu', Real_soft_click=lambda: mix(T('f:mouse-click-333575', 0, .2, lp=2500), verb=.03))
sound('rooms', 'invalid', 'menu', Dull_wooden_no=lambda: mix(*[(t, tone('marimba', 38, .2) * g) for t, g in ((0, 1), (.13, .8))], verb=.05, lp=900))
sound('you', 'bonus', 'effect', Rush_and_ring=lambda: mix(T(M + 'SWSH_Swoosh_OS_01', 0, .4, g=-2, semi=-3, fi=.1), (.28, tone('vibes', 74, 1.1, fo=.8) * .5), verb=.2))
sound('rooms', 'cleared', 'sting', Warm_breath_out=lambda: tune(*[(i, .06 * k, 2.8, n, g) for i, g in (('bowed', -6), ('vibes', -5)) for k, n in enumerate((50, 57, 62, 66))], ('organ', 0, 2.6, 38, -10), hall=.5), Harp_settles=lambda: tune(*[('harp', .09 * k, 2.5, n, -k * .7) for k, n in enumerate((50, 57, 62, 66, 69, 74))], ('pedal', 0, 2.6, 38, -9), hall=.4))
sound('rooms', 'run-start', 'sting',
  Drums_gather=lambda: mix(T('v:bassdrum_cresc_short.wav', 0, 2.2, fo=.1), T(D['huge'], 0, 2, at=2.1, g=3, fo=1), T(D['gong'], 0, 3, at=2.1, g=-7, fo=2), verb=.3, size=1.6),
  Hatch_opens_first_breath=lambda: mix(T(M + 'DOORMetl_HatchOpen_OS_01', 0, .5, semi=-3), hiss(.3, 1.3, .3, -8, fi=.05, fo=.8), T('f:man-gasp-of-breath-401333', .08, .6, at=1.2, g=-4, lp=2500), T(SHOE[0], 0, .3, at=2.0, g=-3), T(GEAR[1], 0, .4, at=2.0, g=-13), T(SHOE[2], 0, .3, at=2.45), verb=.3, size=1.2),
  Lone_bell=lambda: mix((0, tone('bell', 50, 3.4, fo=2)), (0, tone('hardpiano', 26, 3.2, fo=2) * .7), T(D['swell'], 0, 2.2, at=.4, g=-20, fo=.4), verb=.4, size=2),
  Short_and_heroic=lambda: mix(T(M + 'MUSCStngr_LevelUpOrchestral_OS_01', fo=.4), verb=0))
def slide(note, seconds, start, end, wobble, g=0, at=0):
    """A held note that sags, like a sad trombone."""
    x = tone('sax', note, seconds * 1.1, fo=.1, lp=1700); t = np.arange(int(seconds * RATE)) / RATE
    semi = start + (end - start) * (t / seconds) ** 2 + wobble * np.sin(2 * np.pi * 5.5 * t) * np.minimum(1, t / .3)
    return at, fade(np.interp(np.cumsum(2 ** (semi / 12)), np.arange(len(x)), x, right=0), .02, .15) * db(g)
sound('rooms', 'life-lost', 'sting',
  Womp_womp=lambda: mix(slide(53, .38, 0, -.6, 0), slide(52, 1.3, 0, -2.5, .5, at=.45), verb=.25, size=1.2),
  Womp_womp_womp_wommmp=lambda: mix(slide(56, .32, 0, -.5, 0), slide(55, .32, 0, -.5, 0, at=.38), slide(54, .32, 0, -.5, 0, at=.76), slide(53, 1.5, 0, -2, .6, at=1.14), verb=.25, size=1.2),
  Sadder_and_softer=lambda: tune(('piano', 0, .9, 65, 0), ('piano', .3, .9, 62, -1), ('piano', .6, .9, 58, -1), ('piano', .95, 2.2, 50, 0), ('piano', .95, 2.2, 38, -3), hall=.35))
sound('rooms', 'run-over', 'sting', Power_cut=lambda: mix(T(M + 'MECHLvr_LeverPull_OS_01', 0, .5, g=-3), T(M + 'MACHFan_FanOff_OS_01', 0, 2.6, at=.15, semi=5, fo=1), T('m:MACHMisc_MachineHum_LOOP_01', 1, 1.25, g=-6, fo=.05), verb=.25, size=1.2))
sound('rooms', 'run-won', 'sting',
  Big_orchestra=lambda: mix(T(M + 'MUSCStngr_VictoryOrchestral_OS_03', fo=1), verb=0),
  Short_orchestra=lambda: mix(T(M + 'MUSCStngr_VictoryOrchestral_OS_02', fo=.6), verb=0),
  Quiet_relief=lambda: tune(*[('piano', t, d, n, g) for t, d, n, g in ((0, 1.5, 50, -2), (0, 1.5, 62, 0), (.35, 1.4, 66, -1), (.7, 1.4, 69, 0), (1.15, 3, 74, 0), (1.15, 3, 66, -4), (1.15, 3, 38, -1))], ('bowed', 1.15, 3, 62, -11), ('vibes', 1.2, 3, 78, -9), hall=.45),
  Drums_and_cheering=lambda: mix(T('m:MUSCStngr_VictoryOrchestral_OS_01', fo=.4), T('f:crowd-cheer-430046', 2, 5.5, at=.2, g=-9, fi=.6, fo=1.5), T(D['huge'], 0, 1.5, g=-4), verb=0))

def whistled(notes, breath, shake=.12):
    """Lips are close to a pure tone: what makes it human is the sliding between notes, the shake and the breath."""
    n = int((sum(d for _, d in notes) + .1) * RATE); semi = np.zeros(n); loud = np.zeros(n); i = 0; rng = np.random.default_rng(11)
    for note, d in notes:
        k = int(d * RATE)
        semi[i:i + k] = note or semi[i - 1]; e = np.minimum(1, np.arange(k) / RATE / .05) * np.minimum(1, (k - np.arange(k)) / RATE / .07)
        loud[i:i + k] = e if note else 0; i += k
    w = int(.045 * RATE); ker = np.hanning(w); ker /= ker.sum()
    semi[i:] = semi[i - 1]; semi = np.convolve(np.pad(semi, (w, w), mode='edge'), ker, 'same')[w:-w]
    t = np.arange(n) / RATE; drift = np.interp(t, np.arange(0, t[-1] + .2, .1), rng.standard_normal(len(np.arange(0, t[-1] + .2, .1))) * .12)
    semi = semi + drift + shake * np.sin(2 * np.pi * 5.3 * t + np.sin(3 * t)) * loud
    loud = loud * (.85 + .15 * np.interp(t, np.arange(0, t[-1] + .3, .15), rng.random(len(np.arange(0, t[-1] + .3, .15)))))
    p = 2 * np.pi * np.cumsum(440 * 2 ** ((semi - 69) / 12)) / RATE
    air = passes(rng.standard_normal(n), lp=4500, hp=1200) * breath
    return raw((np.sin(p) + .035 * np.sin(2 * p)) * loud + air * (loud * .8 + .1 * (loud > 0)))
sound('enemies', 'idle-trooper', 'quiet',
  Bored_whistle=lambda: mix(whistled([(86, .3), (83, .22), (81, .5), (0, .18), (81, .2), (83, .2), (86, .22), (83, .7)], .07), verb=.3, size=.9),
  Lazy_and_breathy=lambda: mix(whistled([(84, .55), (88, .3), (86, .35), (0, .25), (81, .3), (79, .9)], .16, .2), verb=.3, size=.9),
  Just_two_notes=lambda: mix(whistled([(83, .28), (88, .75)], .1), T(GEAR[1], .05, .45, at=1.15, g=-14), verb=.3, size=.9))
