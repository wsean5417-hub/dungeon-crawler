"""Writes src/engine/layouts.ts from what lab/boards.ts found: python3 lab/pick.py <folder> <how many of each>
Takes the best of each kind, but not two that look alike, and none that is the mirror image of another."""
import glob, os, sys
folder, want = sys.argv[1], int(sys.argv[2])
out = ['/** Written by lab/pick.py from what lab/boards.ts found. See readLayout for how to read them. */',
       "import type { PuzzleKind } from './types';", '',
       'export const LAYOUTS: Record<PuzzleKind, { early: string[]; late: string[] }> = {']
SWAP = str.maketrans('/\\', '\\/')
def images(words):
    rows = words[:8]
    across = [r[::-1].translate(SWAP) for r in rows]
    return [''.join(x) for x in (rows, across, [r.translate(SWAP) for r in rows[::-1]], [r.translate(SWAP) for r in across[::-1]])]
for kind in ['crates', 'mirrors', 'ice', 'circuit', 'lamps']:
    out.append(f'  {kind}: {{')
    for when in ['early', 'late']:
        found = set()
        for f in glob.glob(os.path.join(folder, f'{kind}.{when}.*')):
            for line in open(f):
                score, layout = line.rstrip('\n').split('\t')
                found.add((float(score), layout))
        picked = []
        # At least this many tiles have to differ from all those taken so far, whichever way round.
        apart = 5 if kind == 'lamps' else 12
        for score, layout in sorted(found, reverse=True):
            mine = ''.join(layout.split(' ')[:8])
            if all(sum(a != b for a, b in zip(mine, i)) >= apart for _, l in picked for i in images(l.split(' '))):
                picked.append((score, layout))
            if len(picked) == want: break
        print(kind, when, len(picked), 'of', len(found), picked and (picked[0][0], picked[-1][0]))
        out.append(f'    {when}: [')
        out += ["      '" + l.replace('\\', '\\\\') + "'," for _, l in picked]
        out.append('    ],')
    out.append('  },')
out.append('};')
open('src/engine/layouts.ts', 'w').write('\n'.join(out) + '\n')
