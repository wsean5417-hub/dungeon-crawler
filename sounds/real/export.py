"""Puts the sounds of missing.py and worlds.py into the form the testing area reads.

python3 -I sounds/real/export.py <out folder of build.py>
Writes public/sounds/<pack>.json and the loops (not in the repository), and sounds/real/soundlist-new.ts."""
import base64, json, re, sys
from pathlib import Path
here = Path(__file__).resolve().parent; root = here.parent.parent; out = Path(sys.argv[1])
sys.path.insert(0, str(here))
from names import NEW, group

data = json.loads((out / 'list.json').read_text())
by = {s['id']: s for s in data['sounds']}
missing = [i for i in NEW if i not in by]; assert not missing, missing
public = root / 'public/sounds'; public.mkdir(parents=True, exist_ok=True)
pack_of = lambda i: 'station' if i in ('spit', 'acid-land') else 'more-weapons' if group(i) == 'weapons' else group(i)
packs = {}; lines = []; cues = []
q = lambda t: json.dumps(t, ensure_ascii=False)
for i, (name, when, cue) in NEW.items():
    s = by[i]; loop = s['kind'] in ('bed', 'music'); versions = []
    for v in s['versions']:
        stem = v['file'][:-4]; raw = (out / v['file']).read_bytes()
        if loop: (public / v['file']).write_bytes(raw)
        else: packs.setdefault(pack_of(i), {})[stem] = base64.b64encode(raw).decode()
        versions.append(f'[{q(v["name"])}, {q(stem)}]')
    head = f'name: {q(name)}, loop: true' if loop else f"pack: '{pack_of(i)}', name: {q(name)}"
    lines.append(f"  '{i}': {{ {head}, versions: [{', '.join(versions)}] }},")
    cues.append(f'//   {i}: {cue}')
for p, files in packs.items(): (public / f'{p}.json').write_text(json.dumps(files, separators=(',', ':')))

# Who has to be named for these and is not in the list the testing area already has.
used = {r for i in NEW for v in by[i]['versions'] for r in v['used']}
credits = sorted({f"{c['title']}, by {c['author']} ({c['page']})" for r, c in data['credits'].items() if r in used and r.startswith('s:')})
credits.append('FSD50K, the collection the other field recordings were chosen from, by Eduardo Fonseca, Xavier Favory, Jordi Pons, Frederic Font and Xavier Serra (https://zenodo.org/records/4060432)')
(here / 'soundlist-new.ts').write_text('\n'.join([
    '// New entries for src/ui/soundlist.ts on the `next` branch, made by sounds/real/export.py.',
    '// Put the lines of NEW inside SOUNDS, and add to CREDITS those of NEW_CREDITS that are not there yet.',
    '// When each one plays:', *cues, '',
    "import type { Sound } from './soundlist';", '',
    'export const NEW: Record<string, Sound> = {', *lines, '};', '',
    'export const NEW_CREDITS = [', *[f'  {q(c)},' for c in credits], '];', '']))
print(len(lines), 'sounds;', ', '.join(f'{p}.json {(public / f"{p}.json").stat().st_size // 1024} kB' for p in packs), ';', len(credits), 'credits')
