"""Says which recordings named in these files do not exist, and what comes near. python3 -I refs.py again.py ..."""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import dsp
every = {p: [i.split('-', 1)[1] for i in dsp.index(n)] for p, n in dict(f='field', g='game').items()}
for file in sys.argv[1:]:
    text = open(file).read()
    refs = set(re.findall(r"'([mfgsvwi]:[^'{}]+)'", text)) | {'g:' + n for n in re.findall(r"(?<!\w)g_\('([^'{}]+)'", text)} | {'m:' + n for n in re.findall(r"M \+ '([^'{}]+)'", text)}
    for r in sorted(refs):
        try: dsp.locate(r)
        except Exception:
            p, n = r.split(':', 1); stem = re.sub(r'[-_]?\d+$', '', n)
            print(file, r, '->', [x for x in every.get(p, []) if x.startswith(stem)][:8])
