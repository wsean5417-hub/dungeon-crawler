"""Renders every version to mp3, with a report to check and the list the page reads.

python3 -I sounds/real/build.py <out folder> [ids...]     SND is the folder with the downloads (see README.md)
"""
import base64, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import dsp, mix, spec, music, missing, worlds, themes, places, night, struck, again, tomb, crew, newyear, ship  # noqa: F401  music, missing and worlds add their sounds to spec's list, and night the newest versions

OUT = sys.argv[1]; only = sys.argv[2:]
ORDER = ['Slower corridors', 'Dark drum, as before', 'Deep relief, no beat', 'Double knock, brighter']

def edits():
    base = f'{dsp.WORK}/edits'
    for e in json.load(open(f'{base}/list.json')):
        x = np.array([np.fromfile(f"{base}/{e['file']}.{i}.f32", np.float32) for i in (0, 1)], dtype=float)
        if e['rate'] != mix.RATE:
            n = int(x.shape[1] * mix.RATE / e['rate']); x = np.array([np.interp(np.linspace(0, x.shape[1], n, endpoint=False), np.arange(x.shape[1]), s) for s in x])
        if not e['id'].startswith('music'):
            loud = np.nonzero(np.abs(x).max(0) > np.abs(x).max() * .003)[0]; x = x[:, :loud[-1] + 1].mean(0)
        yield e['id'], e['name'], x

def one(job):
    i, name, extra = job; s = spec.SOUNDS[i]; dsp.used.clear()
    loop = s['kind'] in ('music', 'bed')
    dsp._loaded.clear()
    try: x = extra if extra is not None else s['versions'][name]()
    except Exception as e: return i, name, f"{s['id']}: {name}: {e!r}", {}
    x = mix.finish(x, spec.LEVEL[s['kind']], loop)
    file = re.sub(r'[^a-z0-9]+', '-', f"{s['id']} {name}".lower()).strip('-') + '.mp3'
    mix.save(x, f'{OUT}/{file}')
    f = np.fft.rfftfreq(x.shape[1], 1 / mix.RATE); p = np.abs(np.fft.rfft(x.mean(0))) ** 2; c = np.cumsum(p) / p.sum()
    thin = mix.loudness(mix.passes(x[0], hp=300, order=4), loop) - mix.loudness(x[0], loop)
    r = dict(small=round(float(thin), 1), file=file, seconds=round(x.shape[1] / mix.RATE, 2), loud=round(mix.loudness(x, loop), 1), peak=round(float(np.abs(x).max()), 2), low=int(f[np.searchsorted(c, .1)]), mid=int(f[np.searchsorted(c, .5)]), high=int(f[np.searchsorted(c, .9)]))
    return i, name, r, {k: v for k, v in dsp.used.items()}

if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    # What was turned down stays written here, but is not made any more.
    gone = {(i, n) for i in night.NEW for n in night.OLD[i] if n not in night.KEEP[i]}
    jobs = [(i, n, None) for i, s in enumerate(spec.SOUNDS) for n in s['versions'] if (s['id'], n) not in gone]
    at = {s['id']: i for i, s in enumerate(spec.SOUNDS)}
    made = [e for e in edits() if not only or e[0] in only]
    if only and os.environ.get('NEW'): jobs = [j for j in jobs if j[1] in night.NEW.get(spec.SOUNDS[j[0]]['id'], [])]; made = []
    jobs += [(at[i], n, x) for i, n, x in made]
    if only: jobs = [j for j in jobs if spec.SOUNDS[j[0]]['id'] in only]
    jobs.sort(key=lambda j: spec.SOUNDS[j[0]]['kind'] != 'music')
    with ProcessPoolExecutor(4) as pool: done = list(pool.map(one, jobs))
    wrong = [d[2] for d in done if isinstance(d[2], str)]
    if wrong: sys.exit('\n'.join(wrong))
    made_names = {n for _, n, _ in made}
    out = []
    for i, s in enumerate(spec.SOUNDS):
        mine = [d for d in done if d[0] == i]
        if not mine: continue
        rank = night.NEW.get(s['id'], []) + night.KEEP.get(s['id'], [])
        mine.sort(key=lambda d: (d[1] not in made_names, rank.index(d[1]) if d[1] in rank else 99))
        out.append(dict(section=s['section'], id=s['id'], kind=s['kind'], versions=[dict(name=n, used=sorted(u), **r) for _, n, r, u in mine]))
        for _, n, r, u in mine: print(f"{s['id']:18}{n:28}{r['seconds']:6}s {r['loud']:6} pk{r['peak']:5}  {r['low']:5}{r['mid']:6}{r['high']:6} small{r['small']:6}")
    credits = {}
    for *_, u in done: credits.update(u)
    # A run of only some sounds keeps what an earlier run into the same folder made of the others.
    if only and os.path.exists(f'{OUT}/list.json'):
        old = json.load(open(f'{OUT}/list.json')); now = {s['id'] for s in out}
        credits = {**old['credits'], **credits}
        order = {s['id']: n for n, s in enumerate(spec.SOUNDS)}
        out = sorted(out + [s for s in old['sounds'] if s['id'] not in now], key=lambda s: order[s['id']])
    json.dump(dict(sounds=out, credits=credits), open(f'{OUT}/list.json', 'w'), indent=1)
    print(sum(len(s['versions']) for s in out), 'clips,', len(out), 'sounds,', len(credits), 'recordings')
