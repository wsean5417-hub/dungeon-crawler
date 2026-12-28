"""Writes the listening page beside the finished mp3 files. python3 -I sounds/real/page.py <out folder>"""
import base64, html, json, re, sys
from pathlib import Path
here = Path(__file__).resolve().parent; sounds = here.parent; out = Path(sys.argv[1])
data = json.loads((out / 'list.json').read_text())
sys.path.insert(0, str(here))
from names import NEW, PICKED_AS, WORLDS as NEW_WORLDS, group, said as new_said

names = {}
for f in ('player', 'enemies', 'floor', 'rooms', 'music'):
    for i, n, w in re.findall(r"(?:sound|music)\('([a-z-]+)', '([^']*)', (?:'([^']*)')", (sounds / f'recipes/{f}.ts').read_text()): names[i] = (n, w)
said = {}
for line in (sounds / 'PICKS.md').read_text().split('--- Ideas')[0].splitlines():
    m = re.match(r'- (.+?): (.+?)(?: \(note: (.*)\))?$', line)
    if m: said[m[1]] = (m[2], m[3])
names['sword-hit-trooper'] = ('Sword hits a trooper', names['sword-hit'][1]); hit = names['sword-hit']
MORE = {'gun-shot': 'Your pick is also used when a ready shot goes off and when a trooper fires.', 'music-boss': 'For any big boss.',
        'step': 'No armour yet, so bare feet. Armoured steps come later.', 'enemy-turn': 'Will play once, at the start of the enemies’ turns.'}
SECTIONS = dict(weapons='New: weapons and the spitter', bosses='New: bosses', **{w: f'New: {title.lower()}' for w, (title, _) in NEW_WORLDS.items()},
                you='You', enemies='Enemies', floor='Barrels and floor', rooms='Rooms and menus', music='Music')
order = {i: n for n, i in enumerate(names)}
order['sword-hit-trooper'] = order['sword-hit'] + .5
order.update({i: n for n, i in enumerate(NEW)})
ideas = new_said()
listed = []
for key, title in SECTIONS.items():
    mine = sorted((s for s in data['sounds'] if (group(s['id']) if s['id'] in NEW else s['section']) == key), key=lambda s: order[s['id']])
    if not mine: continue
    rows = []
    for s in mine:
        if s['id'] in NEW:
            name, when, _ = NEW[s['id']]
            pick, note = ideas.get(PICKED_AS.get(s['id'], name), ('', ''))
            rows.append(dict(id=s['id'], name=name, when=when, more='', said=note, liked='' if pick == 'none of these' else pick,
                             loop=s['kind'] in ('music', 'bed'), versions=[dict(name=v['name'], file=v['file'], seconds=v['seconds']) for v in s['versions']]))
            continue
        name, when = names[s['id']]
        pick, note = said.get('Sword hit' if s['id'] == 'sword-hit-trooper' else name, ('', ''))
        if s['id'] == 'sword-hit': name = 'Sword hits a crawler'
        rows.append(dict(id=s['id'], name=name, when=when, more=MORE.get(s['id'], ''), said=note or '', liked='' if pick == 'none of these' else pick,
                         loop=s['kind'] in ('music', 'bed'), versions=[dict(name=v['name'], file=v['file'], seconds=v['seconds']) for v in s['versions']]))
        assert note or pick, name
    listed.append(dict(id=key, name=title, sounds=rows))

# Loops go alone, as they are big. The rest of a part travels in packs of at most about 1 MB.
packed = out / 'page'; packed.mkdir(exist_ok=True)
def pack(name, files): (packed / name).write_text(json.dumps({f: base64.b64encode((out / f).read_bytes()).decode() for f in files}))
for part in listed:
    n, now, size = 0, [], 0
    for s in part['sounds']:
        for v in s['versions']:
            if s['loop']:
                v['pack'] = v['file'].replace('.mp3', '.json'); pack(v['pack'], [v['file']]); continue
            if size > 800_000: pack(f"{part['id']}-{n}.json", now); n, now, size = n + 1, [], 0
            v['pack'] = f"{part['id']}-{n}.json"; now.append(v['file']); size += (out / v['file']).stat().st_size
    if now: pack(f"{part['id']}-{n}.json", now)

fonts = sounds.parent / 'node_modules/@fontsource/chakra-petch/files'
face = ''.join(f"@font-face{{font-family:'Chakra Petch';font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode((fonts / f'chakra-petch-latin-{w}-normal.woff2').read_bytes()).decode()}) format('woff2')}}" for w in (600, 700))
css = re.sub(r"@import[^\n]*\n", '', (sounds / 'page.css').read_text())
credits = ''.join(f"<li>{html.escape(c['title'])}, by {html.escape(c['author'])} ({c['licence']}), <a href=\"{html.escape(c['page'] or '')}\">source</a></li>" for c in sorted(data['credits'].values(), key=lambda c: (c['licence'], c['author'], c['title'])))
page = (here / 'page.html').read_text()
for k, v in dict(FONTS=face, CSS=css, DATA=json.dumps(listed, ensure_ascii=False).replace('</', '<\\/'), CREDITS=credits, SCRIPT=(here / 'page.js').read_text()).items(): page = page.replace('/*' + k + '*/', v)
(packed / 'index.html').write_text(page)
rows = ['# Recordings used', '', 'Every recording behind the versions in this folder. All were trimmed, mixed, repitched or filtered. CC BY 4.0 ones must be credited in the game; CC0 ones need no credit.',
        '', '"Oculus Audio Pack 01" by Oculus VR, LLC (https://developers.meta.com/vr/downloads/package/oculus-audio-pack-1/) and FoleySet by Sunshiyu Wang and Alexander Lerch are licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).', '',
        'The CC0 field recordings (`f:`) were chosen from FSD50K by Eduardo Fonseca, Xavier Favory, Jordi Pons, Frederic Font and Xavier Serra (https://zenodo.org/records/4060432), which as a collection is CC BY 4.0: keep this line.', '',
        '| Recording | By | Licence | Page | Used in |', '|---|---|---|---|---|']
where = {}
for s in data['sounds']:
    for v in s['versions']:
        for r in v['used']: where.setdefault(r, []).append(s['id'])
for r, c in sorted(data['credits'].items()): rows.append(f"| `{r}` {c['title']} | {c['author']} | {c['licence']} | {c['page']} | {', '.join(sorted(set(where[r])))} |")
(here / 'CREDITS.md').write_text('\n'.join(rows) + '\n')
n = [s for g in listed for s in g['sounds']]
print(len(n), 'sounds', sum(len(s['versions']) for s in n), 'versions; no licence or page:', [r for r, c in data['credits'].items() if not c['page'] or c['licence'] not in ('CC0', 'CC BY 4.0')])
