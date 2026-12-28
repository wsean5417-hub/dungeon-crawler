"""Brings the sound list of the game up to date with night.py and with what was picked in ../PICKS.md, and puts the files together.

python3 -I sounds/real/settle.py <folder of build.py> <folder with all the older mp3 files> <src/ui/soundlist.ts of the game> <folder to serve>
Only the entries that changed are written again. Every version named in the list has to be there in the end, and nothing else is."""
import base64, json, re, sys
from pathlib import Path
here = Path(__file__).resolve().parent
sys.path.insert(0, str(here))
import missing, themes, places, worlds, music, night, struck  # noqa: F401  the first ones fill the list that night.py changes

made, older, listed, served = map(Path, sys.argv[1:5])
q = lambda t: json.dumps(t, ensure_ascii=False)
stem = lambda i, name: re.sub(r'[^a-z0-9]+', '-', f'{i} {name}'.lower()).strip('-')
text = listed.read_text()
LINE = re.compile(r"^  '([a-z-]+)': \{ (?:pack: '([a-z-]+)', )?name: (\"(?:[^\"\\]|\\.)*\")(, loop: true)?(, settled: true)?(?:, fresh: (\[[^\]]*\]))?, versions: (\[.*\]) \},$", re.M)
was = {m[1]: dict(pack=m[2], name=json.loads(m[3]), loop=bool(m[4]), settled=bool(m[5]), fresh=json.loads(m[6] or '[]'), versions=json.loads(m[7])) for m in LINE.finditer(text)}

picked = {}
for line in (here.parent / 'PICKS.md').read_text().split('## PICKS FROM THE TESTING AREA')[1].splitlines():
    m = re.match(r'- (?:\(\+\) )?(.+?): (.+?)(?: \(note: (.*)\))?$', line)
    if m: picked[m[1]] = m[2]
by_name = {s['name']: i for i, s in was.items()}
picked = {by_name.get(n, {'Footsteps': None, 'Trooper steps': 'trooper-step', 'Grenade bounces': 'frag-bounce'}.get(n, n)): v for n, v in picked.items()}
picked.pop(None, None)
assert not [i for i in picked if i not in was], [i for i in picked if i not in was]

for i, s in was.items():
    pick = picked.get(i); fresh = night.NEW.get(i, []); names = [v[0] for v in s['versions']]
    s['fresh'] = [n for n in names if n in s['fresh'] and n not in fresh]
    if fresh:
        keep = [n for n in night.KEEP[i] if n in names]
        assert keep == night.KEEP[i], (i, keep, night.KEEP[i])
        # Those that were picked as they are stay first, and only get company.
        s['settled'] = i in night.BESIDE
        order = keep + fresh if s['settled'] else fresh + keep
        s['fresh'] = fresh
    elif pick and pick != 'none of these' and pick != 'not picked':
        assert pick in names, (i, pick, names)
        s['settled'] = True; order = [pick] + [n for n in names if n != pick]
    else: order = names
    s['versions'] = [[n, stem(i, n)] for n in order]
for i, name in night.ADDED.items():
    if i not in was: was[i] = dict(pack=night.PACK[i], loop=False, settled=False)
    was[i].update(name=name, fresh=night.NEW[i], versions=[[n, stem(i, n)] for n in night.NEW[i]])

def entry(i, s):
    return (f"  '{i}': {{ " + (f"pack: '{s['pack']}', " if s['pack'] else '') + f"name: {q(s['name'])}" + (', loop: true' if s['loop'] else '') + (', settled: true' if s['settled'] else '')
            + (f", fresh: {q(s['fresh'])}" if s['fresh'] else '') + f", versions: [{', '.join(q(v) for v in s['versions'])}] }},")
done = set()
def write(m): done.add(m[1]); return entry(m[1], was[m[1]])
text = LINE.sub(write, text)
rest = [entry(i, s) for i, s in was.items() if i not in done]
if rest: text = text.replace('\n};', '\n' + '\n'.join(rest) + '\n};', 1)

used = json.loads((made / 'list.json').read_text())
mine = {n for s in was.values() for _, n in s['versions']}
refs = {r for s in used['sounds'] for v in s['versions'] if v['file'][:-4] in mine for r in v['used']}
credit = [f"{c['title']}, by {c['author']} ({c['page']})" for r, c in used['credits'].items() if r in refs and c['licence'] != 'CC0' and not r.startswith(('m:', 'i:'))]
missing_ = sorted({c for c in credit if q(c) not in text})
if missing_: text = re.sub(r'(export const CREDITS = \[\n)', lambda m: m[1] + ''.join(f'  {q(c)},\n' for c in missing_), text, count=1)
listed.write_text(text)

served.mkdir(parents=True, exist_ok=True)
for f in served.iterdir(): f.unlink()
packs = {}
for s in was.values():
    for _, n in s['versions']:
        f = next((d / f'{n}.mp3' for d in (made, older) if (d / f'{n}.mp3').exists()), None); assert f, n
        if s['pack']: packs.setdefault(s['pack'], {})[n] = base64.b64encode(f.read_bytes()).decode()
        else: (served / f'{n}.mp3').write_bytes(f.read_bytes())
for p, files in packs.items(): (served / f'{p}.json').write_text(json.dumps(files, separators=(',', ':')))
print(len(was), 'sounds,', sum(s['settled'] for s in was.values()), 'settled,', sum(bool(s['fresh']) for s in was.values()), 'with new versions;', len(list(served.iterdir())), 'files,', sum(f.stat().st_size for f in served.iterdir()) // 1024, 'kB; not in the credits before:', missing_)

# The same recordings with their licences in CREDITS.md, beside those of everything made before.
log = Path(__file__).resolve().parent / 'CREDITS.md'
lines = log.read_text().splitlines(); first = next(i for i, l in enumerate(lines) if l.startswith('|---')) + 1
table = {l.split('`')[1]: l for l in lines[first:]}
for r, c in used['credits'].items():
    assert c['page'] and c['licence'] in ('CC0', 'CC BY 4.0'), (r, c)
    where = {s['id'] for s in used['sounds'] for v in s['versions'] if r in v['used']} | (set(table[r].rstrip(' |').split(' | ')[-1].split(', ')) if r in table else set())
    table[r] = f"| `{r}` {c['title']} | {c['author']} | {c['licence']} | {c['page']} | {', '.join(sorted(where))} |"
log.write_text('\n'.join(lines[:first] + [table[r] for r in sorted(table)]) + '\n')
