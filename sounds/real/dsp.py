"""Loading recordings, and the few things done to them. Everything is mono at 44.1 kHz unless it has two rows."""
import json, os, re, subprocess, urllib.parse, urllib.request
import numpy as np

RATE = 44100
WORK = os.environ.get('SND', '/tmp/snd')
RAW = 'https://raw.githubusercontent.com/'
_index = {}

def index(pack):
    if pack not in _index:
        with open(f'{WORK}/rezsfx/packs/{pack}/index.json') as f:
            _index[pack] = {x['id']: x for x in json.load(f)['sounds']}
    return _index[pack]

def lines(name):
    with open(f'{WORK}/{name}') as f:
        return f.read().split('\n')

def locate(ref):
    """`m:` Oculus Audio Pack, `f:` field, `s:` FoleySet, `g:` game packs, `w:` firearms, `i:` Meta instruments, `v:` Versilian Community Sample Library. Gives the address and who made it."""
    kind, _, name = ref.partition(':')
    if kind in 'mi':
        path = next(p for p in lines('meta.txt') if p.endswith(f'/{name}.ogg') )
        who = dict(author='Oculus VR, LLC', title=name, licence='CC BY 4.0', page='https://github.com/facebookincubator/Meta-open-sound') if kind == 'm' else dict(author='Meta', title=name, licence='CC BY 4.0', page='https://github.com/facebookincubator/Meta-open-sound')
        return RAW + 'facebookincubator/Meta-open-sound/HEAD/' + path, who
    if kind == 'v':
        path = next(p for p in lines('vcsl.txt') if p.endswith('/' + name))
        return RAW + 'sgossner/VCSL/HEAD/' + urllib.parse.quote(path), dict(author='Versilian Studios (Sam Gossner) and contributors', title=path, licence='CC0', page='https://github.com/sgossner/VCSL')
    if kind == 'w':
        path = next(p for p in lines('guns.txt') if p.endswith(f'/{name}.wav'))
        return RAW + 'buddingmonkey/FreeFirearmsSFXLibrary/HEAD/' + urllib.parse.quote(path), dict(author='Still North Media and Ben Jaszczak', title=path.split('/', 1)[1], licence='CC0', page='https://github.com/buddingmonkey/FreeFirearmsSFXLibrary')
    pack = dict(f='field', s='foleyset', g='game')[kind]
    x = index(pack)[dict(f='field-', s='fs-', g='game-')[kind] + name]
    who = dict(title=x['title'], licence='CC BY 4.0' if kind == 's' else 'CC0')
    if kind == 'g':
        with open(f'{WORK}/rezsfx/packs/game/index.json') as f:
            p = next(p for p in json.load(f)['packs'] if p['id'] == x['pack'])
        who.update(author=p['creator'], page=p.get('sourceUrl') or p.get('url') or p.get('homepage') or '')
    else:
        who.update(author=x['creator'], page=x.get('sourceUrl') or x.get('url'))
    return f'{RAW}RezAIT00/rezsfx/HEAD/packs/{pack}/' + x['file'], who

used = {}
_loaded = {}
def load(ref):
    """Mono, as loud as it is in the file."""
    if ref in _loaded: return _loaded[ref].copy()
    url, who = locate(ref)
    path = f'{WORK}/cache/' + re.sub(r'[^\w.-]+', '_', ref) + os.path.splitext(url)[1]
    if not os.path.exists(path):
        with urllib.request.urlopen(url, timeout=60) as r: data = r.read()
        with open(path + '.part', 'wb') as f: f.write(data)
        os.replace(path + '.part', path)
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    used[ref] = who
    _loaded[ref] = np.frombuffer(raw, np.float32).astype(np.float64)
    return _loaded[ref].copy()

def envelope(x, ms=5):
    n = int(RATE * ms / 1000)
    k = len(x) // n
    return np.sqrt((x[:k * n].reshape(k, n) ** 2).mean(1) + 1e-12)

def hits(x, gap=0.12, below=26, ms=5):
    """Separate sounds in a recording: (start, end, peak in dB, brightness in Hz)."""
    e = envelope(x, ms); top = 20 * np.log10(e.max())
    on = 20 * np.log10(e) > top - below
    out = []; start = None; last = 0; need = int(gap * 1000 / ms)
    for i, v in enumerate(on):
        if v:
            if start is None: start = i
            last = i
        elif start is not None and i - last > need:
            out.append((start, last + 1)); start = None
    if start is not None: out.append((start, last + 1))
    res = []
    for a, b in out:
        s = x[int(a * ms / 1000 * RATE):int(b * ms / 1000 * RATE)]
        f = np.abs(np.fft.rfft(s)) ** 2; hz = np.fft.rfftfreq(len(s), 1 / RATE)
        res.append((round(a * ms / 1000, 3), round(b * ms / 1000, 3), round(20 * np.log10(np.abs(s).max() + 1e-9), 1), int((f * hz).sum() / f.sum())))
    return res
