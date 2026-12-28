# Realistic versions

Second listening page: 54 sounds of the current game, made from real recordings after the notes in `../PICKS.md`. Nothing here is in the game yet.

- `spec.py` effects, `music.py` music and tunes on recorded instruments, `edits.ts` code-made sounds that only needed a tweak.
- `mix.py` and `dsp.py` do the cutting and mixing, `page.*` the listening page, `CREDITS.md` every recording with its licence.
- Finished mp3 files are not in the repository. They sit on the listening page (artifact `84ff9322-5822-4ba2-a792-8a3080ddb970`) and can be made again:

```bash
mkdir -p /tmp/snd/cache && cd /tmp/snd   # or another folder, given as SND
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/facebookincubator/Meta-open-sound
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/buddingmonkey/FreeFirearmsSFXLibrary
git clone --depth 1 --filter=blob:none --no-checkout https://github.com/sgossner/VCSL vcsl
git -C Meta-open-sound ls-tree -r HEAD --name-only | grep ogg > meta.txt
git -C FreeFirearmsSFXLibrary ls-tree -r HEAD --name-only | grep -E '(Master.Tracks|Prepared.SFX)/' > guns.txt
git -C vcsl ls-tree -r HEAD --name-only > vcsl.txt
for p in field foleyset game; do mkdir -p rezsfx/packs/$p; curl -sSL -o rezsfx/packs/$p/index.json https://raw.githubusercontent.com/RezAIT00/rezsfx/HEAD/packs/$p/index.json; done
# then, from the repository:
node sounds/real/render.mjs /tmp/snd/edits
python3 -I sounds/real/build.py /tmp/snd/out     # add sound ids to make only those (into another folder)
python3 -I sounds/real/page.py /tmp/snd/out
```

Recordings are fetched one at a time when first needed. Levels are 8 dB above the game's own, so lower them when a pick goes in. Steps are several in a row here; the game needs them cut apart. Your own pick for the handgun also serves the ready shot and the trooper's shot.

## The sounds that were still missing

`missing.py` (other weapons, the spitter, the five bosses) and `worlds.py` (the other six worlds' enemies), `themes.py` (four boss tunes), `places.py` (footsteps, door and background of the six worlds), with names, notes and the game event of each in `names.py`. `build.py` makes them along with the rest (name ids to make only those) and `page.py` puts them first on the listening page. Nobody has listened to them yet: they were checked by measuring.

```bash
python3 -I sounds/real/export.py /tmp/snd/out   # public/sounds/<pack>.json and sounds/real/soundlist-new.ts
```

## What was said on 28 December

`night.py` has the sounds that were nearly right and those that were turned down, made again. It is built with the rest. `settle.py` then writes the sound list of the game (what was picked comes first, `fresh` names what is new) and puts together every file the page needs:

```bash
NEW=1 python3 -I sounds/real/build.py /tmp/snd/new gun-shot shotgun-fire     # only the new versions of these
python3 -I sounds/real/settle.py /tmp/snd/new <folder with all older mp3 files> <game>/src/ui/soundlist.ts <folder to serve>
```

Two things to know about recordings of guns: near the muzzle out of doors a shot is one spike of a few milliseconds, so making it "as loud as it goes" leaves it quieter than a sword. `squash` brings up what follows the spike. And small steel parts are nearly all above 4 kHz, which is why they sounded like insects: `part` plays them lower and puts something with weight behind them.

`struck.py` has what a weapon lands on (`on-shell`, `on-armour` and so on), one sound for each material and none for each pair of weapon and enemy. They are played together with the weapon's own sound, are 2 dB quieter than it, and hold no blade, bullet or voice. `src/ui/cues.ts` in the game says who is made of what.
