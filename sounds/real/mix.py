"""A small mixing desk: takes from recordings, laid over each other and set to a chosen loudness."""
import os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from dsp import RATE, load, used

db = lambda v: 10 ** (v / 20)

def passes(x, lp=None, hp=None, order=2):
    """Smooth filters, done all at once. The padding keeps the end from leaking into the start."""
    if not (lp or hp): return x
    n = len(x) + RATE // 4
    F = np.fft.rfft(x, n); f = np.fft.rfftfreq(n, 1 / RATE) + 1e-9
    if lp: F *= 1 / np.sqrt(1 + (f / lp) ** (2 * order))
    if hp: F *= 1 / np.sqrt(1 + (hp / f) ** (2 * order))
    return np.fft.irfft(F, n)[:len(x)]

def pitch(x, semi):
    if not semi: return x
    r = 2 ** (semi / 12)
    if r > 1: x = passes(x, lp=RATE / 2 / r * 0.95, order=8)
    return np.interp(np.arange(0, len(x) - 1, r), np.arange(len(x)), x)

def fade(x, fi=0.002, fo=0.03):
    x = x.copy(); a = min(len(x), int(fi * RATE)); b = min(len(x), int(fo * RATE))
    if a: x[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) ** 2
    if b: x[-b:] *= np.cos(np.linspace(0, np.pi / 2, b)) ** 2
    return x

def T(ref, a=0, b=None, at=0, g=0, semi=0, lp=None, hp=None, fi=0.002, fo=None, back=False, sat=0, gate=0):
    """A take: `a` to `b` seconds of a recording, its loudest moment set to `g` dB, starting at `at`."""
    x = load(ref); x = x[int(a * RATE):None if b is None else int(b * RATE)]
    if back: x = x[::-1]
    x = pitch(x, semi); x = passes(x, lp, hp)
    x = x / (np.abs(x).max() + 1e-9)
    if gate: x = np.sign(x) * np.maximum(np.abs(x) - gate, 0)
    if sat: x = np.tanh(x * (1 + sat)) / np.tanh(1 + sat)
    if fo is None: fo = min(0.25, max(0.02, len(x) / RATE * 0.2))
    return at, fade(x, fi, fo) * db(g)

def raw(x, at=0, g=0, fi=0.002, fo=0.03):
    return at, fade(x / (np.abs(x).max() + 1e-9), fi, fo) * db(g)

def low(f0, f1, d, at=0, g=0, fi=0.004):
    """A falling low tone, for weight under a recording."""
    t = np.arange(int(d * RATE)) / RATE
    f = f1 + (f0 - f1) * np.exp(-t / (d * 0.2))
    return at, fade(np.sin(2 * np.pi * np.cumsum(f) / RATE) * np.exp(-t / (d * 0.35)), fi, 0.03) * db(g)

def settle(x, seconds):
    """Makes a sound die away sooner, so its first crack stays the loudest part."""
    return x * np.exp(-np.arange(len(x)) / RATE / seconds)

def add(layers):
    out = np.zeros(max(int(at * RATE) + len(x) for at, x in layers) + 1)
    for at, x in layers: i = int(at * RATE); out[i:i + len(x)] += x
    return out

def moved(layers, by): return [(at + by, x) for at, x in layers]

_rooms = {}
def room(seconds, bright):
    if (seconds, bright) not in _rooms:
        r = np.random.default_rng(5); n = int(seconds * RATE); t = np.arange(n) / RATE
        x = r.standard_normal(n) * 10 ** (-3 * t / seconds)
        dark = passes(x, lp=bright * 0.35); k = np.clip(t / seconds * 2, 0, 1)
        x = passes(x, lp=bright, hp=150) * (1 - k) + passes(dark, hp=150) * k
        x[:int(0.004 * RATE)] = 0
        _rooms[seconds, bright] = x / np.sqrt((x ** 2).sum())
    return _rooms[seconds, bright]

def wet(x, amount, seconds=0.7, bright=5000):
    """The echo of a room with hard walls."""
    h = room(seconds, bright); n = len(x) + len(h)
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)
    y[:len(x)] += x / max(amount, 1e-6) if amount else x
    return y * amount

def mix(*layers, verb=0.12, size=0.6, bright=5000, lp=None, hp=30, sat=0, end=None, fo=0.15):
    x = add([l for l in layers])
    x = passes(x, lp, hp)
    if sat: x = np.tanh(x / np.abs(x).max() * (1 + sat))
    if verb: x = wet(x, verb, size, bright)
    if end: x = x[:int(end * RATE)]
    e = np.abs(x); keep = np.nonzero(e > e.max() * 0.002)[0]
    return fade(x[:keep[-1] + 1], 0.001, min(fo, len(x) / RATE / 4))

def weighted(x):
    """Roughly how loud each part sounds: little weight below 100 Hz, a bit more above 2 kHz."""
    n = len(x); f = np.fft.rfftfreq(n, 1 / RATE)
    w = 1 / np.sqrt(1 + (60 / (f + 1e-9)) ** 4) * (1 + 0.58 / (1 + (1700 / (f + 1e-9)) ** 4))
    return np.fft.irfft(np.fft.rfft(x) * w, n)

def loudness(x, whole=False):
    """In dB. Stereo as rows. Effects count by their loudest fifth of a second, loops as a whole."""
    p = sum(weighted(side) ** 2 for side in np.atleast_2d(x))
    n = int(0.2 * RATE)
    if whole: v = p.mean()
    else:
        c = np.concatenate([[0], np.cumsum(np.pad(p, (0, max(0, n - len(p)))))]); v = (c[n:] - c[:-n]).max() / n
    return 10 * np.log10(v + 1e-12) - 0.7

def limit(x, top=0.89):
    """Turns down only the moments that are too loud, instead of cutting them off."""
    x = np.atleast_2d(x); e = np.abs(x).max(0); n = int(0.003 * RATE)
    if e.max() <= top: return x
    need = np.minimum(1, top / np.maximum(e, 1e-9))
    k = len(need) // n + 1; blocks = np.pad(need, (0, k * n - len(need)), constant_values=1).reshape(k, n).min(1)
    for i in range(1, k): blocks[i] = min(blocks[i], blocks[i - 1] + 0.012)
    blocks = np.minimum(blocks, np.minimum(np.append(blocks[1:], 1), np.append(1, blocks[:-1])))
    gain = np.interp(np.arange(x.shape[1]), np.arange(k) * n + n / 2, blocks)
    return np.clip(x * gain, -top, top)

def finish(x, target, whole=False):
    for _ in range(4):
        x = limit(x * db(target - loudness(x, whole)))
    return x

def save(x, path):
    x = np.atleast_2d(x)
    rate = '128k' if len(x) == 2 else '80k'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', str(len(x)), '-i', '-', '-map_metadata', '-1', '-b:a', rate, path], input=x.T.astype(np.float32).tobytes(), check=True)
