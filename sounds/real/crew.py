"""The three newest bosses (the Captain, the Headliner and Old Mother Root), the tune the Hive Queen never had, what the spitter, a leaping Twin and the
Commander's gun borrowed until now, and what is heard on the turn an attack is got ready: "the sound of the first turn is the reason for the wait"."""
import numpy as np
from dsp import RATE, load
from mix import T, add, db, fade, low, mix, passes, raw
from missing import BUG, EFFORT, GIANT, H, OGRE, SMALL, STONE, TROLL, WHOOSH, anvil, chop, fizz, slice_, swell
from music import BANKS, D, Song, bank
from night import dies, goblin, imp, piston, servo, shot, gun, near, shorts
from places import leaves
from spec import BONES, CLANG, CRACKLE, DEEP, DROP, DRY, EXPLODE, GEAR, HURT, M, SLIME, SPLASH, joint, robot
from tomb import block, many, new, scrape, LEGS, chit
from worlds import buzzing, click, metal, snap, wood
from again import planks, again, beast, belly, claw, dog, g_, heap, jet, k, mass, rock, soil, strain

def boss(i, kind, name, **versions): new(i, 'more-bosses', kind, name, **versions)

# The Captain. Drowned for a hundred years and wearing half of his ship: a deep voice with water in it, chain, wet timber, and a bell.
gurgle = lambda at, g=-6, semi=-5, secs=.8: [T('g:creature-burble-01', .06, .06 + secs, at=at, g=g, semi=semi, hp=110), T('f:bubbles-317654', .24, .6, at=at + .2, g=g - 1, semi=-1, hp=130)]
capt = lambda what, i=1, at=0, g=0, semi=-3, secs=1.1, **q: [T(GIANT(what, i), 0, secs, at=at, g=g, semi=semi, **{**dict(fo=.25, lp=4200, hp=95), **q}), *gurgle(at + .05, g - 9, -6, min(secs, .8))]
links = lambda at, g=-6, semi=-4, long=.6, n=1: H(M + f'CHAINMvmt_ChainsCreepy_OS_0{n}', long=long, at=at, g=g, semi=semi)
timber = lambda at, g=-8, semi=-6, long=.8, n=1: H(M + f'WOODFric_CreaksCreepy_OS_0{n}', long=long, at=at, g=g, semi=semi)
bell_ = lambda at, g=-4, semi=-7: T('f:ship-bell-single-ring-353233', .04, 3.4, at=at, g=g, semi=semi, fo=2.0)
wave = lambda at, g=-6, semi=-4, secs=1.5: T(SPLASH, .01, secs, at=at, g=g, semi=semi, fo=.7)
boss('captain-entrance', 'sting', 'The Captain arrives',
  Ships_bell_and_a_drowned_laugh=lambda: mix(bell_(0), bell_(.75, -7), *capt('Laugh', 1, .9, 0, -3, 1.8), wave(.7, -9), timber(.3, -14), low(55, 32, 1.2, at=.9, g=-9), verb=.35, size=2.0),
  Foghorn_from_below=lambda: mix(T('f:foghorn-371290', .1, 2.6, semi=-7, g=-1, fi=.15, fo=.9), wave(1.4, -5), links(1.5, -6), *capt('Effort', 1, 1.7, -2, -4, 1.2), verb=.4, size=2.4),
  Rises_out_of_the_water=lambda: mix(swell(T('f:bubbles-fast-217206', 2, 3.6, semi=-6, g=-6), 1.0), wave(.9, 0, -6, 1.5), timber(1.1, -8, -7, 1.0, 2), links(1.3, -9), *capt('Laugh', 2, 1.5, -1, -4, 1.5), bell_(1.0, -11), verb=.3, size=1.8))
boss('captain-axe', 'effect', 'The Captain swings his axe',
  Boarding_axe_bites=lambda: mix(*capt('Effort', 1, 0, -5, -3, .5), T(WHOOSH[1], 0, .5, at=.15, semi=-8), H(chop, at=.4, semi=-6), low(105, 45, .28, at=.4, g=-5), H(BONES[1], long=.25, at=.41, semi=-4, g=-6), verb=.14),
  Wet_heave_and_chop=lambda: mix(T(EFFORT[1], semi=-9, g=-5), wave(.05, -13, 2, .4), T(M + 'WHSH_WhooshMedium_OS_01', at=.12, semi=-8), H('g:break-wood-hit-03', long=.3, at=.38, semi=-6, g=-3), H(chop, at=.38, semi=-8, g=-1), low(95, 40, .3, at=.38, g=-5), verb=.14))
boss('captain-round', 'big', 'The Captain swings it all the way round',
  Axe_howls_in_a_circle=lambda: mix(*capt('Effort', 1, 0, -3, -4, .9), *[T(WHOOSH[2], 0, .5, at=.15 + .2 * i, semi=-9 + i, g=-4 + i) for i in range(4)], links(.2, -12), H(chop, at=.85, semi=-7, g=-1), low(90, 36, .4, at=.85, g=-4), verb=.18),
  Roar_and_a_full_turn=lambda: mix(*capt('Hurt', 2, 0, 0, -6, 1.0), T('f:metal-pipe-swing-1-421094', .05, .4, at=.2, semi=-9, g=-3), T('f:metal-pipe-swing-1-421094', .05, .4, at=.5, semi=-7, g=0), T(WHOOSH[5], 0, .5, at=.45, semi=-9), *belly(.8, -2), verb=.18))
boss('captain-anchor', 'big', 'The Captain fires his anchor',
  Chain_runs_out_and_iron_bites=lambda: mix(T('f:cannon-boom10-186930', .03, .7, g=-5, semi=2), *[links(.12 * i, -4 - i, -2 + i, .16, 1 + i % 2) for i in range(5)], T(WHOOSH[1], 0, .5, at=.05, semi=-7, g=-6), *mass(.6, -5, -2), verb=.2, size=1.1, hp=28),
  Heavy_iron_on_a_rattling_chain=lambda: mix(*capt('Effort', 1, 0, -6, -4, .5), T('f:chain-drop-147589', .2, .45, at=.15, semi=-9, g=-6, lp=5000), *[H('f:chain-drop-147589', i, long=.2, at=.2 + .09 * i, semi=-10, g=-6, lp=4500) for i in range(5)], anvil(.7, -2, -10), low(80, 32, .6, at=.7, g=-2), H(M + 'WOODImpt_LargeWoodDrop_OS_01', long=.6, at=.71, g=-6, semi=-4), verb=.2, size=1.1, hp=28),
  Hooks_you_and_hauls=lambda: mix(T(WHOOSH[2], 0, .5, semi=-7, g=-3), *mass(.35, -4, -3), *[links(.6 + .16 * i, -3, -6 + i, .2) for i in range(4)], timber(.6, -9, -4, .7), *capt('Laugh', 3, .75, -8, -4, .8), verb=.2, size=1.1, hp=28))
boss('captain-yank', 'effect', 'The Captain pulls a crate over',  # the crate itself is `break-...`, heard as it goes
  Chain_snaps_tight=lambda: mix(*[links(.13 * i, -4, -5 + i, .16) for i in range(3)], T(M + 'CHAINMvmt_ChainsCreepy_OS_02', 0, .3, at=.36, g=1, semi=-3), *capt('Effort', 1, .15, -7, -5, .6), verb=.15),
  Creaks_and_hauls=lambda: mix(timber(0, -2, -2, .5), *[links(.1 + .12 * i, -5, -6 + i, .16, 1 + i % 2) for i in range(4)], *capt('Effort', 1, .2, -5, -4, .7), verb=.15))
cannon = lambda at, g=0, semi=0: [T('f:cannon-boom10-186930', .03, 1.6, at=at, g=g, semi=semi, fo=.8), T('f:cannonball-162455', .075, 1.2, at=at, g=g - 4, semi=semi - 2, fo=.6), low(75, 30, .6, at=at, g=g - 6)]
crash_ = lambda at, g=0, semi=-3: [g_('break-wood-breaking-0' + str(1 + int(at * 10) % 4), at, g - 2, semi, .8), T('f:rock-drop-381155', 0, 1.0, at=at, g=g - 5, semi=semi), T(EXPLODE, .02, .7, at=at, g=g - 2, semi=semi, fo=.4), low(85, 32, .5, at=at, g=g - 4)]
boss('captain-guns', 'blast', 'The Captain’s ship fires',
  Three_guns_somewhere_out_there=lambda: mix(*[(a, passes(x, lp=1400)) for a, x in [*cannon(0, -6, -3), *cannon(.18, -7, -4), *cannon(.33, -8, -2)]], T(SMALL[2], at=.45, semi=-9, g=-10), *crash_(.75), *crash_(.95, -3, -5), *crash_(1.2, -4, -2), verb=.25, size=1.6, hp=26),
  Rolling_broadside=lambda: mix(*cannon(0, -2, -2), *cannon(.22, -3, -4), *cannon(.41, -2, -1), *crash_(.7, -1), *crash_(.9, -3, -4), wave(1.1, -9, -5), verb=.25, size=1.6, hp=26))
boss('captain-hurt', 'effect', 'The Captain hurt',
  Drowned_grunt=lambda: mix(*capt('Hurt', 1, 0, 0, -3, .7), wave(.02, -16, 3, .3), verb=.16),
  Growl_with_water_in_it=lambda: mix(*capt('Hurt', 3, 0, -1, -5, .8), *gurgle(.05, -3, -4), verb=.16),
  Wood_and_a_bellow=lambda: mix(*capt('Hurt', 2, 0, 0, -4, .7), H('g:break-wood-hit-01', long=.25, semi=-5, g=-5), links(.05, -13, -4, .25), verb=.16))
boss('captain-half', 'big', 'The Captain at half health',
  Mast_cracks_and_he_roars=lambda: mix(g_('hardware-wood-cracking-01', 0, -2, -7, .7), H(M + 'WOODImpt_LargeWoodDrop_OS_01', long=.6, at=.5, semi=-5, g=-5), *capt('DeathScream', 1, .55, 0, -3, 1.6), wave(.6, -10), verb=.3, size=1.7),
  All_hands_bell=lambda: mix(*[bell_(.17 * i, -4 - (i % 2) * 2, -5) for i in range(6)], *capt('Laugh', 1, .9, 0, -5, 1.6), low(60, 34, .8, at=.9, g=-9), verb=.3, size=1.7),
  The_sea_answers_him=lambda: mix(*capt('Effort', 1, 0, 0, -5, 1.3), T('f:foghorn-371290', 4.7, 6.6, at=.6, semi=-9, g=-3, fo=.8), wave(.8, -3, -7), verb=.35, size=2.0))
boss('captain-death', 'big', 'The Captain dies',
  Goes_down_with_his_ship=lambda: mix(*capt('Death', 1, 0, 0, -3, 1.5), timber(.4, -6, -8, 1.1, 2), *heap(1.05, 0), g_('break-wood-breaking-03', 1.05, -4, -7, .9), wave(1.15, -4, -6), bell_(1.6, -11, -9), *[T('f:bubbles-317654', .24, .6, at=1.8 + .3 * i, semi=-2 - 2 * i, g=-9 - 3 * i) for i in range(4)], verb=.3, size=1.7, hp=26),
  Last_breath_is_water=lambda: mix(*capt('Death', 2, 0, 0, -5, 1.4), *gurgle(.7, 0, -7, .9), *heap(1.2, 0), links(1.25, -5, -6, .8), wave(1.25, -7, -5), verb=.3, size=1.7, hp=26),
  Mast_then_man=lambda: mix(g_('hardware-wood-cracking-02', 0, -3, -8, .6), *capt('DeathScream', 1, .1, -1, -5, 1.4), H(M + 'WOODImpt_LargeWoodDrop_OS_01', long=.9, at=.8, semi=-7, g=-2), *heap(1.1, 1), bell_(1.12, -9, -8), verb=.3, size=1.7, hp=26))

# The Headliner. A walking stack of loudspeakers: whatever he does comes out of a cone, and the floor is his drum.
hi = lambda n: 440 * 2 ** ((n - 69) / 12)
def saw(note, secs, g=0, at=0, wob=0, lp=1800, drive=1.5, up=0):
    """A synthesizer, made in code: two saws a little apart, and a filter that may wobble."""
    t = np.arange(int(secs * RATE)) / RATE; f = hi(note) * 2 ** (up * np.clip(t / secs, 0, 1) / 12)
    p = np.cumsum(f) / RATE; x = 2 * (p % 1) - 1 + 2 * ((p * 1.007) % 1) - 1
    dark = passes(x, lp=220); bright = passes(x, lp=lp)
    m = .5 - .5 * np.cos(2 * np.pi * wob * t) if wob else np.ones(len(t))
    return raw(np.tanh(drive * (dark * (1 - m) + bright * m)), at, g, fi=.004, fo=min(.08, secs / 3))
def cone(layers, drive=1.2, lp=5200, hp=70):
    """Out of an old loudspeaker, turned up too far."""
    x = add(layers); return raw(np.tanh(passes(x, lp=lp, hp=hp, order=3) / np.abs(x).max() * (1 + drive)), fo=.05)
kick = lambda at, g=0, semi=0: [T('f:edm-kick-347536', 0, .4, at=at, g=g, semi=semi), low(120, 45, .22, at=at, g=g - 4), k('punch-medium', 2, at=at, g=g - 9, semi=3, long=.06)]
clap = lambda at, g=0: [H(f'v:Clap_rr{1 + int(at * 7) % 4}.wav', at=at, g=g), H('v:snare3_f_rr1.wav', long=.15, at=at, g=g - 7)]
def scratch(at, g=0, times=((.0, .09, 1), (.09, .08, -1), (.18, .12, 1), (.3, .07, -1))):
    """A record pulled back and forth under the needle: a stretch of a crowd and a guitar, forwards and backwards, faster and slower."""
    x = passes(load('f:overdriven-guitar-160826')[RATE:RATE * 3] * 1.0, hp=300); out = []
    for t, d, way in times:
        n = int(d * RATE); v = np.sin(np.linspace(.15, np.pi - .15, n)) * 3.4; i = np.cumsum(v)
        y = np.interp(i if way > 0 else i[-1] - i, np.arange(len(x)), x); out.append(raw(y * np.sqrt(v / v.max()), at + t, g, fi=.002, fo=.006))
        out.append(raw(passes(np.random.default_rng(int(t * 99)).standard_normal(n), hp=1500, lp=6000) * v, at + t, g - 13, fi=.002, fo=.006))
    return out
crowd = lambda at, secs, g=-8, **q: T('f:medium-crowd-cheering-400587', .4, .4 + secs, at=at, g=g, fi=.2, fo=secs * .5, **q)
howl = lambda at, secs=.7, g=-9, n=88: raw(np.sin(2 * np.pi * np.cumsum(hi(n) * (1 + .004 * np.sin(np.arange(int(secs * RATE)) / RATE * 40))) / RATE), at, g, fi=secs * .5, fo=.03)
voice = lambda ref, at=0, g=0, semi=-3, secs=.8, tone=1.2: (at, robot(passes(T(ref, 0, secs, semi=semi)[1], lp=3200, hp=160), tone) * db(g))
def show(x_layers, **q): return mix(*x_layers, **{**dict(verb=.14, size=.9), **q})
boss('headliner-entrance', 'sting', 'The Headliner arrives',
  Needle_drops_and_the_beat_starts=lambda: show([*scratch(0, -2), *kick(.55), *kick(1.0), *kick(1.45), saw(26, .4, -5, .55, 4), saw(29, .4, -5, 1.0, 4), saw(24, .8, -4, 1.45, 6), *clap(1.0, -6), crowd(.5, 2.0)]),
  Mic_check_and_a_howl=lambda: show([k('punch-medium', 0, at=0, g=-5), k('punch-medium', 0, at=.25, g=-4), howl(.35, .8, -8), (1.1, cone([voice(OGRE('Laugh', 1), 0, 0, 0, 1.4)])[1] * db(-1)), *kick(1.1), *kick(1.55), crowd(1.0, 1.8, -10)]),
  Build_up_and_drop=lambda: show([*[l for i in range(12) for l in clap(.12 * i - .002 * i * i, -13 + i * .7)], saw(38, 1.2, -10, 0, 0, 2600, 1, 12), *kick(1.35, 1), saw(26, 1.1, -2, 1.35, 5, 2400, 2), crowd(1.35, 1.6, -9)]))
boss('headliner-beat', 'big', 'The Headliner drops the beat',
  Drop_through_the_floor=lambda: show([*kick(0, 1), low(65, 26, 1.0, g=-7), saw(26, .9, 0, 0, 5, 2600, 2.5), *clap(0, -5), g_('voltage-ground-hit', 0, -7, -3, .3)], hp=26, sat=.6),
  Three_heavy_kicks=lambda: show([*kick(0), *kick(.2, -1), *kick(.4, 1, -2), saw(24, .5, -3, .4, 8, 2600, 2), *clap(.4, 0), clap(0, -4)[0], low(60, 28, .7, at=.4, g=-9)], hp=26, sat=.6),
  Wobble_shakes_the_tiles=lambda: show([*kick(0, 1, -2), saw(24, 1.2, 0, 0, 7, 3000, 2.5), T('g:kenney-impact-impact-glass-light-001', 0, .3, at=.1, g=-15), T('g:voltage-crackle-electricity-loop', 0, .45, at=.05, g=-13)], hp=26, sat=.6))
boss('headliner-slap', 'effect', 'The Headliner slaps you away',
  Foam_finger_whump=lambda: show([T(WHOOSH[4], 0, .4, semi=-4, g=-5), k('soft-heavy', 0, at=.2, semi=1), k('punch-heavy', 1, at=.2, g=-2, semi=-2), *kick(.2, -5), servo(1, 0, -10, -3)]),
  Slap_and_a_scratch=lambda: show([T(WHOOSH[0], 0, .4, semi=-3, g=-5), *clap(.2, 0), k('punch-heavy', 3, at=.2, semi=-3), *scratch(.3, -9, ((0, .08, 1), (.08, .1, -1)))]),
  Speaker_cone_punch=lambda: show([servo(2, 0, -6, -4), low(90, 40, .35, at=.15, g=-9), k('punch-heavy', 2, at=.15, semi=1, hp=110), k('wood-medium', 3, at=.15, semi=-3, g=-3), T('g:kenney-scifi-explosion-crunch-002', 0, .4, at=.15, g=-9, semi=-3)]))
boss('headliner-record', 'effect', 'The Headliner throws a record',
  Record_spins_through_the_air=lambda: show([*scratch(0, -5, ((0, .1, -1),)), *[T('g:equipment-tube-plastic-whoosh-01', 0, .16, at=.1 + .07 * i, semi=5 + i, g=-3 - i) for i in range(5)], k('glass-light', 1, at=.5, g=-5, semi=-3), H('g:household-plastic-04', long=.2, at=.5, g=-5)]),
  Whips_out_of_the_sleeve=lambda: show([H('s:00558', long=.15, g=-6, semi=3), T(SMALL[1], at=.08, semi=5), T('g:bamboo-bamboo-swoosh-05', at=.12, semi=4, g=-2), k('plate-light', 2, at=.45, g=-4, semi=4), H('g:break-glass-hit-01', long=.2, at=.45, g=-12)]))
boss('headliner-hurt', 'effect', 'The Headliner hurt',
  Voice_cuts_out=lambda: show([cone([voice(OGRE('Hurt', 1), 0, 0, 0, .5)]), H(CLANG[2], long=.15, g=-9, semi=-2), T('g:voltage-crackle-electricity-loop', 0, .25, at=.12, g=-9)]),
  Record_skips=lambda: show([*scratch(0, -2, ((0, .06, 1), (.07, .06, 1), (.14, .06, 1), (.21, .16, -1))), k('metal-medium', 1, semi=-5, g=-3), low(110, 60, .12, g=-7)]),
  Blown_cone=lambda: show([low(95, 60, .22, g=-1), T('g:kenney-scifi-explosion-crunch-000', 0, .35, g=-4), cone([voice(TROLL('Hurt', 2), 0, 0, 1, .5)]), howl(.15, .25, -17, 91)]))
boss('headliner-half', 'big', 'The Headliner at half health',
  Turned_up_to_eleven=lambda: show([cone([voice(OGRE('Laugh', 2), 0, 0, -1, 1.2)]), saw(26, 1.2, -5, .3, 0, 3000, 2, 12), *kick(1.4, 1), *kick(1.65, 0), saw(26, .9, -1, 1.4, 8, 3200, 2.5), crowd(1.4, 1.5, -11)]),
  Feedback_and_a_growl=lambda: show([howl(0, 1.0, -7, 86), howl(.2, .8, -10, 93), cone([voice(TROLL('Effort'), 0, 0, -2, .9)]), (.95, cone([voice(OGRE('DeathScream'), 0, 0, 0, 1.2)])[1]), *kick(.95)]),
  Tempo_goes_up=lambda: show([*[l for i in range(9) for l in kick(.36 * i - .017 * i * i, -5 + i * .5)], *[l for i in range(1, 9, 2) for l in clap(.36 * i - .017 * i * i, -8)], saw(38, 2.0, -11, 0, 6, 2600, 1.5, 7)]))
def slows(layers, secs, down=2.2):
    """The power goes, and the record with it."""
    x = add(layers); x = np.pad(x, (0, max(0, int(secs * RATE * 1.2) - len(x)))); n = int(secs * RATE * 1.3); t = np.arange(n) / RATE
    i = np.cumsum(np.maximum(0, 1 - (t / secs / 1.15) ** down)); return raw(np.interp(i, np.arange(len(x)), x) * np.clip((secs * 1.2 - t) * 4, 0, 1), fo=.1)
boss('headliner-death', 'big', 'The Headliner dies',
  Music_winds_down_and_he_falls=lambda: show([slows([*kick(0), *kick(.45), *kick(.9), *clap(.45), *clap(1.35), saw(26, .4, -4, 0, 4), saw(29, .4, -4, .45, 4), saw(24, .9, -4, .9, 4)], 1.3), *heap(1.45), *mass(1.47, -4, -5), T('g:voltage-power-down', 0, 1.6, at=1.3, g=-10, semi=-4)], size=1.3, hp=26),
  Plug_is_pulled=lambda: show([cone([voice(OGRE('Death', 1), 0, 0, 0, 1.1)]), *shorts(.35, ((0, .12), (.2, .08), (.38, .2)), -5), g_('hardware-metal-slam-01', 1.0, -4, -5, .4), *heap(1.0), T('g:arcade-shutdown-1', 0, 1.6, at=.7, g=-10, semi=-8)], size=1.3, hp=26),
  Last_howl_then_the_stack_comes_down=lambda: show([howl(0, .9, -5, 84), cone([voice(TROLL('DeathScream'), 0, 0, 0, 1.2)]), *[l for i, t in enumerate((.9, 1.12, 1.4)) for l in (g_('hardware-metal-slam-01', t, -2 - 2 * i, -7 + i, .4), low(80, 36, .35, at=t, g=-3 - i), k('wood-heavy', i, at=t, g=-5, semi=-6))], *shorts(1.5, ((0, .1), (.3, .06)), -10)], size=1.3, hp=26))
boss('speaker-hurt', 'effect', 'Speaker stack hurt',
  Cone_tears=lambda: show([rip_(0), low(120, 70, .14, g=-4), k('wood-medium', 2, semi=-4, g=-2)]),
  Knock_on_the_box=lambda: show([k('wood-heavy', 3, semi=3, hp=150), k('wood-medium', 1, g=-3, semi=-2), low(105, 62, .16, g=-13), T('g:voltage-crackle-electricity-loop', 0, .15, at=.03, g=-12)]))
boss('speaker-death', 'big', 'Speaker stack falls over',
  Pops_and_topples=lambda: show([low(130, 50, .25, g=-1), rip_(0, -3), *shorts(.05, ((0, .08), (.15, .1)), -8), g_('break-wood-breaking-02', .5, -3, -4, .7), k('wood-heavy', 1, at=.5, semi=-7), low(80, 34, .4, at=.5, g=-4)]),
  Hum_then_a_bang=lambda: show([raw(np.tanh(3 * np.sin(2 * np.pi * 100 * np.arange(int(.45 * RATE)) / RATE)), 0, -11, fi=.2), T(EXPLODE, .02, .8, at=.45, semi=1, g=-1, fo=.4), g_('break-wood-breaking-04', .46, -3, -3, .8), *shorts(.6, ((0, .1), (.25, .06)), -11)]))
rip_ = lambda at=0, g=0: H('s:00230', long=.25, at=at, g=g, semi=-4)

# Old Mother Root. A flower the size of a house that has stood there for a hundred years: wood that is alive, wet leaves, and a very old voice.
bark = lambda at=0, secs=.8, g=0, semi=-6, n=1, a=0: T(M + f'WOODFric_CreaksCreepy_OS_0{n}', a, a + secs * 2 ** (semi / 12), at=at, g=g, semi=semi, fi=.03, fo=secs * .3)
leaf_ = lambda n, at=0, g=-6, k_=-2, long=.8: leaves(n, at, g, k_, long)
crack_ = lambda at, g=0, semi=-5, n=1, long=.6: g_(f'hardware-wood-cracking-0{n}', at, g, semi, long)
old = lambda n, at=0, g=0, semi=-6, secs=2.0, **q: T(M + f'CREAMnstr_CreatureCreepy_OS_0{n}', .03, .03 + secs * 2 ** (semi / 12), at=at, g=g, semi=semi, **{**dict(lp=4000, fi=.03, fo=secs * .3), **q})
earth = lambda at, g=0: [soil(1, at, g, -6, .4), T('f:rock-drop-381155', 0, .8, at=at, g=g - 6, semi=-6, lp=1800), low(70, 32, .5, at=at, g=g - 4)]
wet_ = lambda i, at, g=-6, semi=-5, long=.5: T(SLIME[i], 0, long, at=at, g=g, semi=semi)
boss('root-entrance', 'sting', 'Old Mother Root arrives',
  Wakes_after_a_hundred_years=lambda: mix(bark(0, 1.3, -2, -8), leaf_(1, .3, -8), old(2, .7, 0, -7, 2.0), crack_(.9, -8, -7), low(48, 34, 1.4, at=.7, g=-9, fi=.3), verb=.35, size=1.8),
  Whole_garden_stirs=lambda: mix(leaf_(1, 0, -4, -3, 1.0), leaf_(2, .5, -4, -5, 1.0), bark(.3, 1.2, -3, -7, 2), *earth(1.1, -4), old(3, 1.2, -1, -6, 2.0), T('f:birds-swarm-in-bush-427369', 2, 3.6, at=.1, g=-13, fo=1.0), verb=.3, size=1.7),
  Deep_wooden_groan=lambda: mix(T('v:Didgeridoo1_Sus3_Main.wav', 1, 3.0, semi=-2, g=-4, fi=.4, fo=.8, lp=900), bark(.2, 1.6, 0, -11), old(1, .8, -4, -9, 2.0), leaf_(3, 1.0, -9), verb=.35, size=1.8))
boss('root-seed', 'effect', 'Old Mother Root spits a seed',
  Ptoo_and_a_hard_knock=lambda: mix(T('g:creature-spit-02', .05, .5, semi=-7), wet_(1, .02, -7, -3, .2), T(SMALL[0], at=.12, semi=-3, g=-7), k('wood-medium', 1, at=.42, semi=1, g=-1), snap(1, .42, -7, 2), verb=.14),
  Pod_bursts_and_shoots=lambda: mix(k('plank-medium', 1, semi=2, g=-1), snap(2, .01, -4, -1), T(WHOOSH[3], 0, .4, at=.04, semi=-1, g=-4), leaf_(2, .02, -11, 2, .3), k('wood-heavy', 2, at=.4, g=-1, semi=1), verb=.14))
boss('root-lash', 'effect', 'Old Mother Root lashes out',
  Branch_whips_round=lambda: mix(bark(0, .3, -9, 0), T('f:throwing-whip-effect-346373', 0, .5, semi=-7), T(WHOOSH[1], 0, .5, at=.05, semi=-6, g=-3), leaf_(1, .1, -8, 0, .4), k('punch-heavy', 0, at=.33, semi=-3), snap(0, .34, -7, -4), verb=.14),
  Thick_vine_slaps_down=lambda: mix(T('f:swish-bamboo-pole-w-insect-net-11-75543', 0, .4, hp=140, semi=-7, g=-2), leaf_(2, 0, -6, -3, .5), k('soft-heavy', 1, at=.3, semi=2, hp=120), k('punch-heavy', 3, at=.3, semi=-1, g=0, hp=90), wet_(1, .3, -8), low(95, 42, .28, at=.3, g=-6), verb=.14))
boss('root-sprout', 'big', 'Vines come up out of the floor',
  Roots_burst_through_stone=lambda: mix(*earth(0, 0), g_('break-rock-breaking-02', .02, -3, -4, .5), crack_(.05, -3, -4, 2), leaf_(3, .1, -6, -2), bark(.1, .5, -8, -2), rock(5, .2, -9, -1, .7), verb=.2, size=1.0, hp=26),
  Three_of_them_one_by_one=lambda: mix(*[l for i, t in enumerate((0, .14, .3)) for l in (*earth(t, -2 + i), crack_(t + .01, -5, -5 + i, 1 + i % 2, .4), leaf_(1 + i, t + .03, -9, -i, .5))], verb=.2, size=1.0, hp=26),
  Ground_heaves_and_splits=lambda: mix(swell(T('f:rock-drop-381155', 0, .7, semi=-9, lp=600), .3), g_('break-wood-breaking-01', .3, -3, -7, .8), *earth(.3, 1), T(WHOOSH[2], 0, .5, at=.3, semi=-6, g=-9), leaf_(2, .4, -7), verb=.2, size=1.0, hp=26))
boss('root-open', 'effect', 'Old Mother Root opens',
  Petals_peel_back=lambda: mix(leaf_(2, 0, -2, -4, .9), wet_(0, .15, -4, -7, .7), bark(.1, .7, -8, -3), verb=.16),
  Slow_wet_yawn=lambda: mix(old(2, 0, -3, -4, 1.4), wet_(2, .1, -3, -8, .8), leaf_(1, .2, -8, -3), verb=.16))
boss('root-shut', 'effect', 'Old Mother Root closes',
  Bark_claps_shut=lambda: mix(leaf_(3, 0, -5, 0, .4), k('wood-heavy', 0, at=.28, semi=-6), k('plank-medium', 3, at=.29, semi=-6, g=-3), low(110, 50, .2, at=.28, g=-7), verb=.16),
  Folds_up_tight=lambda: mix(bark(0, .7, -2, -2), leaf_(1, .05, -5, -3, .7), k('wood-heavy', 4, at=.6, semi=-8, g=-3), verb=.16))
boss('root-hurt', 'effect', 'Old Mother Root hurt',
  Wood_splits_and_she_groans=lambda: mix(crack_(0, -1, -3, 1, .35), old(2, .03, -1, -5, .8), wet_(1, .02, -9), verb=.16),
  Old_woman_of_the_woods=lambda: mix(T('g:creature-hurt-03', semi=-9, g=0, lp=3500), bark(0, .5, -6, -3, 2), leaf_(2, 0, -10, 0, .4), verb=.16),
  Sap_and_a_snarl=lambda: mix(T(SLIME[3], 2.5, 3.0, semi=-4, g=-2), beast(3, 0, -2, -5, .6), snap(0, 0, -7, -3), verb=.16))
boss('root-half', 'big', 'Old Mother Root at half health',
  Every_branch_shakes=lambda: mix(old(3, 0, 0, -5, 1.8), leaf_(1, 0, -3, 0, 1.0), leaf_(2, .4, -4, 2, 1.0), crack_(.1, -7, -8, 2), *earth(.6, -5), verb=.3, size=1.6),
  Bark_tears_open_and_she_roars=lambda: mix(crack_(0, -1, -8, 1, .7), g_('break-wood-breaking-03', .25, -4, -8, .8), T('g:creature-roar-02', at=.45, semi=-8, lp=3500), old(1, .5, -6, -7, 1.6), low(60, 34, .9, at=.45, g=-8), verb=.3, size=1.6),
  Low_hum_of_the_forest=lambda: mix(T('v:Didgeridoo1_Phrase3_Main.wav', 0, 1.8, semi=-3, g=-2, lp=1600, fo=.5), swell(leaf_(3, 0, -2, -4, 1.0), .8), bark(.6, 1.0, -4, -9), T(D['huge'], 0, 1.0, at=1.0, g=-4), verb=.3, size=1.6))
boss('root-death', 'big', 'Old Mother Root dies',
  Great_tree_comes_down=lambda: mix(crack_(0, -4, -5), crack_(.35, -2, -7, 2), old(2, .2, -3, -8, 1.8), bark(.5, .9, -5, -9), *heap(1.3, 1), H(M + 'WOODImpt_LargeWoodDrop_OS_01', long=1.0, at=1.3, semi=-8), leaf_(1, 1.3, -3, -5, 1.0), leaf_(2, 1.7, -8, -4, 1.0), verb=.3, size=1.7, hp=26),
  Withers_with_a_long_sigh=lambda: mix(old(3, 0, 0, -8, 2.4), T('f:hiss3-343928', .03, .8, at=.6, semi=-12, g=-9), *[snap(i, .6 + .25 * i, -7 - i, -5) for i in range(5)], leaf_(3, 1.2, -5, -6, 1.0), *earth(1.9, -4), verb=.3, size=1.7, hp=26),
  Roots_let_go_of_the_ground=lambda: mix(T('g:creature-roar-01', 0, 1.0, semi=-9, g=-2, lp=3000), *[l for i, t in enumerate((.4, .7, .95)) for l in (*earth(t, -7 + i), crack_(t, -8, -6 - i, 1 + i % 2, .4))], *heap(1.35, 1), g_('break-wood-breaking-02', 1.35, -2, -9, .9), leaf_(2, 1.4, -5, -5, 1.0), verb=.3, size=1.7, hp=26))
boss('vine-slam', 'big', 'A vine slams down',
  Green_tree_trunk=lambda: mix(bark(0, .3, -11, 1), T(WHOOSH[2], 0, .5, semi=-7, g=-4), k('soft-heavy', 2, at=.38, semi=-3), H('s:00319', at=.38, semi=-3, g=-2), low(90, 38, .4, at=.38, g=-4), leaf_(1, .38, -6, -1, .5), wet_(1, .39, -10), verb=.16),
  Cracks_like_a_whip=lambda: mix(T('f:throwing-whip-effect-346373', 0, .6, semi=-4), k('plank-medium', 0, at=.36, semi=-4, g=-1), k('punch-heavy', 2, at=.36, semi=-5), leaf_(2, .36, -8, 1, .4), low(100, 45, .3, at=.36, g=-6), verb=.16))
boss('vine-lash', 'effect', 'A vine lashes round itself',
  Round_and_round=lambda: mix(*[T('f:swish-bamboo-pole-w-insect-net-11-75543', .05, .38, hp=140, at=.17 * i, semi=-3 + 2 * i, g=-4 + 2 * i) for i in range(3)], leaf_(3, .1, -9, 1, .5), k('punch-medium', 1, at=.5, semi=-2), wet_(1, .5, -11, 0, .2), verb=.14),
  One_long_sweep=lambda: mix(T(WHOOSH[5], 0, .55, semi=-4), leaf_(2, .05, -4, 0, .5), T('f:throwing-whip-effect-346373', .05, .5, at=.15, semi=0, g=-5), k('punch-medium', 3, at=.42, semi=-3, g=-1), verb=.14))
boss('vine-hurt', 'effect', 'Vine hurt',
  Juicy_stalk=lambda: mix(H('g:equipment-apple-cut-01', long=.3, semi=-5), wet_(1, .01, -7, 0, .25), leaf_(1, 0, -11, 2, .25), verb=.1),
  Green_twig_bends=lambda: mix(H('g:equipment-wood-twigs-break-02', long=.25, semi=-4), bark(0, .25, -6, 4), leaf_(2, 0, -8, 2, .3), verb=.1))
boss('vine-death', 'effect', 'Vine dies',
  Flops_and_shrivels=lambda: mix(H('g:equipment-wood-twigs-break-01', long=.35, semi=-5, g=-2), leaf_(3, .1, -6, -3, .6), H('s:00319', at=.45, semi=0, g=-1), wet_(2, .45, -8, -4), verb=.14),
  Slips_back_into_the_ground=lambda: mix(leaf_(1, 0, -4, -2, .7), bark(.05, .6, -7, 0), *[soil(i, .3 + .17 * i, -4 - 3 * i, -3 - i, .25) for i in range(3)], verb=.14))

# Borrowed until now
def enemy(i, pack, kind, name, **versions): new(i, pack, kind, name, **versions)
spat = lambda at, g=0, semi=-3, n=3: H('g:creature-spit-0' + str(n), long=.3, at=at, g=g, semi=semi)
enemy('spitter-step', 'enemies', 'step', 'Spitter moves',
  Legs_and_a_sloshing_sac=lambda: mix(*[l for i in range(5) for l in (click(i, .2 * i, -2), click(i + 2, .2 * i + .06, 0, -4), T(SLIME[i % 3], .05, .25, at=.2 * i + .03, semi=-6 + i % 3, g=-9))], verb=.12),
  Wet_scuttle=lambda: mix(*[l for i in range(6) for l in (click(i, .17 * i, 1, -2), T('g:slime-slime-03', 0, .16, at=.17 * i, semi=-2 + i % 3, g=-5))], verb=.12))
enemy('spitter-bite', 'enemies', 'effect', 'Spitter slaps you',
  Sticky_slap=lambda: mix(T(SMALL[1], semi=-2, g=-8), k('punch-medium', 0, at=.12), T(SLIME[1], .06, .4, at=.12, g=-2), fizz(.18, .4, -13), verb=.09),
  Sizzling_claw=lambda: mix(chit(0, -8, -2), H(slice_, at=.1, semi=-2), T(SLIME[1], 1.96, 2.19, at=.11, g=-3), fizz(.13, .6, -9, hp=1800), verb=.09))
enemy('spitter-hurt', 'enemies', 'effect', 'Spitter hurt',
  Bubbling_squeal=lambda: mix(chit(0, 0, -3, 1, .35), T('g:creature-burble-02', 0, .4, at=.04, semi=2, g=-4), T(SLIME[1], 1.96, 2.19, g=-7), verb=.1),
  Gag_and_a_hiss=lambda: mix(spat(0, -1, -6), chit(.05, -4, -5, 2), fizz(.08, .4, -13), verb=.1),
  Sac_gurgles=lambda: mix(T('g:slime-bubble-02', 0, .4, semi=-2), snap(1, 0, -5, 3), chit(.03, -5, -1, 3), verb=.1))
enemy('spitter-death', 'enemies', 'effect', 'Spitter dies',
  Sac_bursts_and_sizzles=lambda: mix(chit(0, -4, -4, 2, .4), T('g:slime-splash-08', 0, .7, at=.2, semi=-4), T(SLIME[0], 0, .8, at=.22, g=-3, semi=-3), fizz(.35, 1.2, -9, hp=1500), verb=.12),
  Leaks_away=lambda: mix(snap(0, 0, -3, 0), chit(0, -5, -6, 1, .5), *[T('f:bubbles-317654', .24, .5, at=.25 + .16 * i, semi=4 - 3 * i, g=-5 - 2 * i) for i in range(4)], fizz(.2, 1.0, -11, hp=1800), T(SLIME[3], 2.5, 3.0, at=.15, g=-5), verb=.12),
  Folds_up_with_a_wet_crunch=lambda: mix(snap(1, .1, 0, -2), T(SLIME[1], .06, .8, at=.12, semi=-2), chit(0, -3, -3, 3, .3), *[click(i, .4 + .09 * i, -2 - i, -5 - 2 * i) for i in range(4)], fizz(.3, .7, -14), verb=.12))
new('twins-leap', 'bosses', 'effect', 'A Twin jumps by himself',
  Hup_and_a_whistle_of_air=lambda: mix(k('soft-heavy', 1, semi=2, g=-5), goblin(3, 0, 0, 3), T(WHOOSH[0], 0, .5, at=.12, semi=1, g=-3), T(SMALL[2], at=.35, semi=-2, g=-7), verb=.1),
  Boing_without_the_spring=lambda: mix(k('soft-heavy', 3, semi=-2, g=-1), low(110, 170, .14, g=-8), goblin(5, .05, -2, 4), T(WHOOSH[3], 0, .5, at=.1, semi=-2), verb=.1),
  Little_war_cry=lambda: mix(goblin(8, 0, 0, 5), k('punch-medium', 1, g=-7, semi=-2), T(WHOOSH[4], 0, .5, at=.15, semi=0, g=-3), verb=.1))
new('commander-gun', 'bosses', 'gun', 'Commander fires his pistol',
  Officers_heavy_pistol=lambda: gun(near('w:V_27P', .803, deep=5), shot('w:A_34P', 1.543, 1.0, g=-3, fall=.2, deep=6), verb=.18, size=1.2),
  Old_flintlock=lambda: gun(near('w:C_28P', .608, deep=6), shot('f:gun-big-reverb-1-164666', .03, 1.0, g=-2, fall=.18, deep=6, lp=3500), fizz(.02, .5, -18, hp=1500), verb=.2, size=1.3, drop=8))

# The turn before. Only what gets it ready, and nothing that sounds like the blow itself.
def ready(i, pack, name, **versions): new(i, pack, 'warn', name, **versions)
match = lambda at=0, g=0: T('f:fire-match-378633', .28, .75, at=at, g=g)
fuse = lambda at, secs, g=-4, semi=0: [T('f:woodland-bonfire-with-hissing-embers-86342', 6, 6 + secs, at=at, g=g, semi=semi, hp=1500, fi=.03, fo=.15), fizz(at, secs, g - 8, hp=3000)]
ready('cannoneer-fuse', 'pirate', 'Cannoneer lights his fuse',
  Match_and_a_burning_fuse=lambda: mix(match(), *fuse(.35, 1.6), verb=.1),
  Sparks_eat_their_way_down=lambda: mix(match(0, -3), *fuse(.3, 1.5, -2, -3), *[T(DRY, 2.95, 3.06, at=.5 + .27 * i, g=-10) for i in range(4)], verb=.1))
again('cannoneer-attack', keep=('Lit and loosed',), kind='big',  # "need to make this time with the shot": the pick was `Lit and loosed`; its match is now on the turn before, so this starts with the shot
  Loosed=lambda: mix(T(EXPLODE, .02, 1.4, semi=-4, fo=.7), T('w:K_17', .9, 1.5, semi=-10, g=-5), low(70, 26, .8, g=-6), hp=30, verb=.25, size=1.3, sat=.5),
  Loosed_with_a_crack=lambda: mix(T(EXPLODE, .02, 1.4, semi=-4, fo=.7), *cannon(0, -2, 1), low(70, 26, .8, g=-6), hp=30, verb=.25, size=1.3, sat=.5))
ready('captain-ready', 'more-bosses', 'The Captain gets ready',
  Fuses_lit_far_away=lambda: mix(match(0, -2), match(.3, -4), match(.55, -6), *fuse(.4, 1.5, -7), timber(.2, -11), verb=.25, size=1.5),
  Anchor_chain_winds_up=lambda: mix(*[links(.2 * i, -3, -6 + i, .22, 1 + i % 2) for i in range(6)], *capt('Effort', 1, .5, -6, -6, .9), timber(.4, -9), verb=.18),
  Drags_his_axe_back=lambda: mix(T(M + 'WEAPSwrd_SwordScrape_OS_01', 0, .7, semi=-9, g=-2), timber(.1, -7, -5), *capt('Effort', 1, .4, -4, -6, 1.0), verb=.18))
ready('headliner-ready', 'more-bosses', 'The Headliner builds up the beat',
  Snare_roll_climbs=lambda: show([*[l for i in range(14) for l in clap(.13 * i - .0035 * i * i, -12 + i * .8)], saw(33, 1.35, -10, 0, 0, 2200, 1, 12)]),
  Siren_and_kicks=lambda: show([*[l for i in range(6) for l in kick(.24 * i, -6 + i)], saw(50, 1.5, -11, 0, 3, 2600, 1.2, 7), *scratch(1.35, -8, ((0, .1, 1),))]))
ready('root-ready', 'more-bosses', 'Old Mother Root and her vines get ready',
  Roots_creep_under_the_floor=lambda: mix(bark(0, 1.4, -1, -9), *[soil(i, .3 + .25 * i, -7, -5 + i, .3) for i in range(4)], rock(5, .6, -14, -2, .6), low(46, 60, 1.2, g=-12, fi=.4), verb=.2, size=1.1),
  Wood_bends_like_a_bow=lambda: mix(bark(0, .9, -2, -3, 2), bark(.45, 1.0, 0, 0), leaf_(3, .3, -9, 0), snap(1, 1.2, -13, -3), verb=.18))
ready('queen-ready', 'bosses', 'Hive Queen rises to dive',
  Wings_speed_up=lambda: mix(*[buzzing(4.0 + i, .5, -12 + 2.2 * i, -8 + 2 * i, .3 * i, fi=.12, fo=.18) for i in range(5)], chit(.9, -8, -9, 2, .5), verb=.14),
  Lifts_off_with_a_hiss=lambda: mix(swell(T('f:hiss3-343928', .03, .9, semi=-9, g=-5), .4), swell(buzzing(6.0, 1.6, -9, 0, .1), .9), T(WHOOSH[1], 0, .5, at=.2, semi=-6, g=-8), verb=.14))
ready('twins-ready', 'bosses', 'The Twins get ready',
  Picked_up_protesting=lambda: mix(goblin(2, 0, -2, 0), goblin(6, .3, 0, 5), goblin(9, .6, -3, 4), H(GEAR[1], long=.3, at=.2, g=-12), verb=.1),
  Wriggles_and_giggles=lambda: mix(goblin(7, 0, -1, 4), goblin(4, .35, -3, 6), k('soft-medium', 1, at=.15, g=-8), k('soft-medium', 3, at=.5, g=-9), verb=.1))
ready('foreman-ready', 'bosses', 'Foreman lifts his hammer',
  Hoists_it_with_a_groan=lambda: mix(T(TROLL('Effort'), 0, .9, semi=-5), joint(1, .1, -8), H('g:kenney-impact-impact-metal-medium-002', long=.3, g=-13, semi=-7), verb=.12),
  Chains_and_a_long_heave=lambda: mix(T(OGRE('Effort'), 0, .8, semi=-7, g=-2), T(TROLL('Effort'), 0, .8, at=.35, semi=-6, g=-3), links(.1, -13), T('f:growl-261149', 2.6, 3.4, at=.3, semi=-8, g=-9), verb=.12))
ready('hammerer-ready', 'volcano', 'Hammerer lifts his hammer',
  Straining_back=lambda: mix(strain(-8, 0, .9), joint(2, .3, -8), T(CRACKLE, 3, 3.9, at=.1, g=-16, hp=400), verb=.14),
  Iron_leaves_the_floor=lambda: mix(scrape(0, .4, -7, -5), strain(-7, -1, .8), joint(0, .4, -7), verb=.14))
ready('armour-ready', 'castle', 'Suit of armour draws back',
  Empty_joints_grind=lambda: mix(metal(0, 0, -5, -7), T(M + 'WOODFric_CreaksCreepy_OS_02', 0, .9, at=.1, semi=-8, g=-5), metal(2, .7, -4, -9), T(M + 'WEAPSwrd_SwordScrape_OS_01', 0, .6, at=.3, semi=-9, g=-6), verb=.3, size=1.2),
  Great_blade_lifted=lambda: mix(T('g:arsenal-sword-table-leg-scrape-01', 0, .8, semi=-7, g=-2), metal(1, .1, -5, -8), metal(3, .6, -6, -9), verb=.3, size=1.2))
ready('warden-ready', 'bosses', 'Warden sets his feet',
  Shield_dragged_over_the_stone=lambda: mix(T(M + 'WEAPSwrd_SwordScrape_OS_01', 0, .8, semi=-12, g=-1), scrape(.05, .8, -4, -8), metal(1, .7, -5, -7), dog(1.0, 1.9, .3, -9, -8), verb=.28, size=1.3),
  Plants_himself=lambda: mix(H('s:00319', semi=-6), metal(0, .02, -4, -8), H('s:00319', at=.4, semi=-7, g=1), metal(2, .42, -4, -9), T('f:growl-261149', 2.3, 3.3, at=.4, semi=-7, g=-5), verb=.28, size=1.3))
ready('commander-ready', 'bosses', 'Commander draws his sabre',
  Sabre_out_and_boots_set=lambda: mix(H('g:rpg-battle-sword-unsheathe', long=.8, semi=-2), *[H(M + f'FEETHmn_ShoeMetalLand_OS_0{1 + i}', long=.25, at=.55 + .2 * i, g=-6, semi=-4) for i in range(2)], *piston(.6, -10, -3), verb=.14),
  Legs_wind_up=lambda: mix(H('g:equipment-seax-unsheathe-01', long=.6, semi=-3, g=-2), servo(1, .3, -5, -5, .4), servo(2, .6, -4, -2, .4), *piston(.95, -7, -3), H('f:toy-ratchet-376195', long=.5, at=.4, semi=-8, g=-11), verb=.14))
ready('yeti-ready', 'mine', 'Yeti crouches',
  Snow_packs_under_him=lambda: mix(T('g:winter-walking-on-snow-covered-gravel-03', 0, .5, semi=-7), T('g:winter-walking-on-snow-covered-gravel-06', 0, .5, at=.35, semi=-8, g=-2), T('f:growl-261149', 2.2, 3.4, at=.1, semi=-5, g=-4, fi=.3), verb=.14),
  Deep_breath_in=lambda: mix(swell(T('g:creature-breath', 0, 1.0, semi=-6, g=0), .6), T('g:winter-walking-on-snow-covered-gravel-08', 0, .5, at=.5, semi=-6, g=-3), beast(5, .7, -7, -5, .6), verb=.14))
ready('stoker-ready', 'volcano', 'Stoker draws breath for his flames',
  Bellows_fill=lambda: mix(swell(T('g:creature-breath', 0, 1.0, semi=-8), .7), T(CRACKLE, 4, 5.4, g=-9, hp=300, fi=.6, fo=.2), low(60, 80, .9, g=-12, fi=.5), verb=.12),
  Shovel_into_the_coals=lambda: mix(H(M + 'METLImpt_MetalHitSurface_OS_04', long=.3, semi=-4, g=-7), H('g:steps-footstep-gravel', 1, long=.3, at=.08, semi=-5), T('f:fireblast-lightly-381862', 0, .7, at=.35, g=-6, semi=-3), T(CRACKLE, 6, 7.2, at=.4, g=-7, hp=300, fi=.1, fo=.4), verb=.12))
ready('cinder-ready', 'volcano', 'Cinder is about to blow up',
  Hisses_brighter_and_brighter=lambda: mix(swell(T('f:woodland-bonfire-with-hissing-embers-86342', 6, 7.7, hp=1200, fo=.1), 1.4), *[T(DRY, 2.95, 3.06, at=.2 + .28 * i - .018 * i * i, g=-14 + 1.5 * i, semi=i) for i in range(7)], verb=.1),
  Fuse_in_his_chest=lambda: mix(match(0, -4), *fuse(.2, 1.5, -1, 2), g_('creature-cute-07', .5, -13, -3, .3), verb=.1))
ready('burrower-ready', 'mine', 'Burrowing beast is under you',
  Floor_trembles=lambda: mix(swell(T('f:rock-drop-381155', 0, 1.4, semi=-9, lp=700, fo=.2), .9), low(38, 55, 1.3, g=-8, fi=.7), T('g:break-rock-falling-05', 0, .8, at=.6, g=-13, semi=2), verb=.18),
  Claws_scratch_below=lambda: mix(*[T(M + 'FEETHmn_ShoeDirtWalk_OS_0' + str(1 + i % 5), 0, .3, at=.19 * i, semi=-8 + i % 2, g=-6 + i, lp=1500) for i in range(7)], beast(8, .8, -10, -7, .7, lp=900), verb=.18))
ready('beetle-ready', 'jungle', 'Beetle rolls itself up',
  Shell_plates_click_shut=lambda: mix(*[k('wood-light', i % 5, at=.11 * i, semi=2 - i, g=-6 + i, long=.1) for i in range(6)], chit(.1, -10, -4, 1, .4), k('wood-heavy', 2, at=.72, semi=1, g=-1), verb=.1),
  Scrapes_the_ground=lambda: mix(*[soil(i, .22 * i, -2, -1, .22) for i in range(4)], chit(.3, -8, -6, 2, .5), k('wood-medium', 1, at=.85, g=-3), verb=.1))

# Tunes. Each boss has an instrument of its own, and all of them are songs with a tune that can be hummed.
BANKS.update({n: bank(*v) for n, v in dict(
    harmonica=('v', r'Hohner-Super64_Normal _([A-G]#?\d)\.', 12), tranh=('v', r'Dan Tranh/Normal/([A-G]#?\d)_ff_1', 12), trem=('v', r'([A-G]#?\d)_Trem_1', 12),
    clavi=('v', r'Clavisynth_([A-G]#?\d)_vl3', 24), recorder=('v', r'TenRecorder_SusVib_([A-G]#?\d)_', 12), mbira=('v', r'Mbira\d_Normal_MainSpirit_([A-G]#?\d)_', 12)).items()})
def tuned(name):
    """These instruments were not recorded quite in tune with each other, so each recording is filed under the pitch it has, not the one in its name."""
    out = {}
    for m, ref in BANKS[name].items():
        x = load(ref); x = x[np.argmax(np.abs(x) > .03 * np.abs(x).max()):][:RATE]; f = np.abs(np.fft.rfft((x - x.mean()) * np.hanning(len(x)), 1 << 18))
        hz = lambda n: int(440 * 2 ** ((n - 69) / 12) * (1 << 18) / RATE)
        i = hz(m - .8) + int(f[hz(m - .8):hz(m + .8)].argmax()); out[69 + 12 * np.log2(i * RATE / (1 << 18) / 440)] = ref
    BANKS[name] = out
def line(s, inst, notes, g=0, pan=0, at=0, up=0, legato=1.0, **q):
    """(length in beats, pitch or None) one after another."""
    t = at
    for d, n in notes:
        if n is not None: s.note(inst, t, d * legato, n + up, g, pan, **q)
        t += d
    return t
darb = lambda s, at, hard, g, pan=0, semi=0: s.hit(f'v:Darbuka_{hard}_hit_vl2_rr{1 + int(at * 2) % 2}.wav', at, g, pan, semi=semi)

def pharaoh(slow):
    """D, E flat, F sharp, G, A, B flat, C: the scale that says desert. Two phrases that answer each other, twice, the second time with everything."""
    s = Song(84 if slow else 104, 48); tuned('tranh')
    a = [(1, 62), (.5, 63), (.5, 66), (1.5, 67), (.5, 66), (1, 63), (.5, 66), (.5, 63), (2, 62)]; a2 = [(1, 69), (.5, 70), (.5, 69), (1, 67), (.5, 66), (.5, 67), (1, 66), (1, 63), (2, 62)]
    b = [(1.5, 74), (.5, 72), (1, 70), (1, 69), (.5, 70), (.5, 69), (.5, 67), (.5, 66), (2, 67)]; b2 = [(1, 66), (.5, 67), (.5, 69), (1, 70), (.5, 69), (.5, 66), (1, 63), (.5, 66), (.5, 63), (2, 62)]
    parts = [a, a2, a, a2, b, b2]
    for i, p in enumerate(parts):
        at = i * 8
        if slow: line(s, 'bow', p, -7, -.25, at, legato=1.15, fi=.05); line(s, 'organ', p, -15, .3, at, -12, 1.0, lp=1500) if i > 1 else None
        else: line(s, 'tranh', p, -5, -.3, at, legato=1.4, fo=.3); line(s, 'bow', p, -14, .35, at, 12 if i < 4 else 0, 1.0, fi=.03) if i > 1 else None
        root = (38, 38, 38, 38, 43, 38)[i]
        for t in (0, 4): s.note('organ', at + t, 3.9, root, -13, fo=.4, lp=700); s.note('bass', at + t, 2.5, root, -7, fo=.3)
        for t in range(0, 8, 2 if slow else 4): s.hit(D['huge'], at + t, -6 if t % 4 == 0 else -11); s.hit(D['timp'], at + t, -12, semi=root - 38)
        # The hand drum: dum, tek-tek, dum, tek.
        for bar in range(2):
            for t, h, g in ((0, 1, -8), (.5, 2, -17), (1.5, 2, -15), (2, 1, -11), (2.5, 2, -18), (3, 3, -13), (3.5, 2, -17)): darb(s, at + bar * 4 + t, h, g, .3)
        s.hit('v:Tamb1_Hit_v2_rr1_Mid.wav', at + 3, -20, -.4); s.hit('v:Tamb1_Hit_v2_rr1_Mid.wav', at + 7, -18, -.4)
        if i % 2: s.hit(D['gong'], at, -21, semi=-4, b=3, fo=2)
    return s.done(hall=.3, seconds=2.4, bright=3200)
again('warden-theme',  # "these are less music and more just sounds"
  Pharaohs_guard=lambda: pharaoh(False), Slow_procession_to_the_tomb=lambda: pharaoh(True))

def shanty(drowned):
    """In six, like rowing. The tune is new; the way of it is that of men hauling on a rope."""
    s = Song(168 if not drowned else 138, 96)
    a = [(2, 62), (1, 62), (2, 65), (1, 67), (2, 69), (1, 67), (3, 65), (2, 64), (1, 60), (2, 64), (1, 65), (2, 64), (1, 62), (3, 57)]
    b = [(2, 69), (1, 69), (2, 72), (1, 70), (2, 69), (1, 67), (3, 65), (2, 67), (1, 65), (2, 64), (1, 60), (6, 62)]
    for i, (p, roots) in enumerate([(a, (38, 38, 36, 33)), (b, (41, 41, 36, 38)), (a, (38, 38, 36, 33)), (b, (34, 41, 33, 38))]):
        at = i * 24; line(s, 'harmonica', p, -5, -.15, at, 0 if not drowned else -12, .95, fi=.02, fo=.06)
        if i > 1: line(s, 'harmonica', p, -13, .35, at, 12 if not drowned else 0, .9, fi=.02, fo=.06)
        for bar, r in enumerate(roots):
            t = at + bar * 6
            s.note('bass', t, 2.6, r, -6); s.note('bass', t + 3, 2.4, r + 7 if r < 40 else r - 5, -8)
            for q in (0, 3): s.hit(M + 'FEETHmn_ShoeWoodLand_OS_01', t + q, -8 if q == 0 else -11, .1, semi=-4); s.hit(D['big'], t + q, -8 if q == 0 else -13)
            for q in (2, 5): s.note('harmonica', t + q, .8, r + 24, -17, .4, fo=.05); s.note('harmonica', t + q, .8, r + 31, -18, .4, fo=.05)
            if i % 2: s.hit(M + 'VOXEfrt_Male01Effort_OS_01', t, -15, -.3, semi=-5); s.hit(M + 'VOXEfrt_Male02Effort_OS_01', t, -17, .4, semi=-7)
            if drowned: s.hit('f:bubbles-317654', t + 4, -22, .3 if bar % 2 else -.3, a=.24, b=.6, semi=-3)
        s.hit('f:ship-bell-single-ring-353233', at, -19, .3, a=.04, b=3, semi=-4, fo=2)
        s.hit(M + 'WOODFric_CreaksCreepy_OS_01', at + 11, -21, -.4, semi=-5, b=1.2)
    return s.done(hall=.22 if not drowned else .42, seconds=1.8 if not drowned else 3.0, bright=4500 if not drowned else 1900)
boss('captain-theme', 'music', 'The Captain: theme', Shanty_of_a_sunken_crew=lambda: shanty(False), Shanty_from_the_sea_bed=lambda: shanty(True))

def club(broken):
    """The Headliner's set. 126 to the minute, or half as fast and twice as heavy."""
    s = Song(126 if not broken else 140, 64); r_ = (26, 26, 29, 24)
    hook = [(.5, 74), (.25, None), (.5, 72), (.25, 69), (.5, 72), (.5, None), (.5, 67), (1, 69)]
    def bass(at, beats, n, g, wob, lp=1700): s.put(saw(n, beats * s.beat, 0, 0, wob, lp, 1.8)[1], at, g)
    for bar in range(16):
        at = bar * 4; r = r_[bar // 2 % 4]
        if not broken:
            for t in range(4): s.hit('f:edm-kick-347536', at + t, -3); s.hit(D['hat'], at + t + .5, -19, .25)
            for t in (1, 3): s.hit('v:Clap_rr1.wav', at + t, -9); s.hit(D['snap'], at + t, -16)
            for t, n in ((.5, 0), (1.5, 0), (2.5, 12), (3.25, 0), (3.5, 7)): bass(at + t, .42, r + 12 + n, -10, 0)
            s.pattern('..x...x.', .5, lambda q, v, n: [s.note('clavi', q, .3, r + o, -17, (i - 1) * .4, fo=.05) for i, o in enumerate((36, 39, 43))], at, at + 4)
        else:
            for t in (0, 2.5): s.hit('f:edm-kick-347536', at + t, -2, semi=-1); s.hit(D['big'], at + t, -9)
            s.hit('v:Clap_rr2.wav', at + 2, -6); s.hit(D['snare'], at + 2, -9)
            s.pattern('x.xxx.xx', .5, lambda q, v, n: s.hit(D['hat'], q, -21 - n % 2 * 3, .3), at, at + 4)
            for t, d, w in ((0, 1.5, 4.67), (1.5, .5, 9.33), (2, 1, 7), (3, 1, 3.5 if bar % 2 else 14)): bass(at + t, d * .96, r + (0 if t < 3 else 3), -6, w, 2600)
        if bar % 4 > 1: line(s, 'clavi', hook, -11, -.2, at, 0, .9, fo=.06)
        if bar >= 8 and bar % 2: line(s, 'clavi', hook, -16, .4, at, 12, .8, fo=.05)
    for i in (31.5, 63.5): s.put(scratch(0, 0)[0][1], i, -14, .3); s.put(scratch(0, 0)[2][1], i + .2, -14, -.3)
    return s.done(hall=.1, seconds=.9, bright=6000, sat=.6)
boss('headliner-theme', 'music', 'The Headliner: theme', Four_on_the_floor=lambda: club(False), Half_time_and_twice_as_heavy=lambda: club(True))

def garden(dark):
    """Five beats to the bar, so that it never quite settles: thumb piano and wooden drums, an old wooden flute over them."""
    s = Song(116 if not dark else 96, 60); tuned('mbira')
    ost = (50, 57, 62, 60, 57, 53, 57, 60, 57, 53)
    tune_ = [(3, 69), (1, 67), (1, 65), (2, 67), (3, 62), (2, 65), (1, 64), (2, 60), (5, 62), (3, 72), (1, 70), (1, 69), (2, 67), (3, 65), (1, 64), (1, 65), (1, 67), (2, 64), (5, 62)]
    for bar in range(12):
        at = bar * 5; up = (0, 0, -2, 0, -4, -5)[bar // 2]
        for i, n in enumerate(ost): s.note('mbira' if not dark else 'harp', at + i * .5, 1.4, n + (up if n < 60 else 0), -8 - (i % 3) * 2, (i % 4 - 1.5) * .25, fo=.3)
        for t, g in ((0, -6), (3, -9)): s.hit(D['tom'], at + t, g, -.2, semi=-6); s.note('bass', at + t, 1.8, 38 + up, -7, fo=.3)
        for t in (1.5, 2.5, 4, 4.5): s.hit('g:kenney-impact-impact-wood-medium-00' + str(int(t * 2) % 5), at + t, -17, .35, semi=-2)
        s.hit(M + 'VEGELeaf_MovementThroughBushes_OS_01', at + 2, -23, -.4 if bar % 2 else .4, b=.9)
        if bar % 4 == 3: s.hit(M + 'WOODFric_CreaksCreepy_OS_02', at, -17, .3, semi=-7, b=1.4)
    line(s, 'recorder', tune_, -7, .1, 10, -12 if dark else 0, 1.05, fi=.04, fo=.1)
    if dark: line(s, 'bow', tune_, -17, -.3, 10, -12, 1.1, fi=.2)
    s.swell('organ', 0, 10, (38, 45), -19, lp=700)
    return s.done(hall=.3, seconds=2.2, bright=3200)
boss('root-theme', 'music', 'Old Mother Root: theme', Flute_in_the_overgrown_garden=lambda: garden(False), Roots_older_than_the_temple=lambda: garden(True))

def hive(march):
    """The Hive Queen. A pulse that never stops, in a narrow scale (D, E flat, F, A flat), with the swarm itself as the shaker."""
    s = Song(132 if march else 100, 64); tuned('trem')
    tune_ = [(2, 62), (1, 63), (1, 65), (3, 68), (1, 65), (2, 63), (2, 65), (4, 62)]; high = [(2, 74), (1, 75), (1, 74), (3, 72), (1, 68), (2, 69), (2, 65), (4, 62)]
    r = np.random.default_rng(4)
    for i in range(4):
        at = i * 16; root = (38, 38, 34, 36)[i]
        for q in range(32 if march else 16):
            t = at + q * (.5 if march else 1); s.note('pick' if march else 'organ', t, .4 if march else .8, root + (12 if march and q % 8 in (3, 6) else 0), (-6 if q % 4 == 0 else -11), fo=.08, lp=1500)
        line(s, 'trem' if march else 'bow', tune_ if i % 2 == 0 else high, -6 if march else -9, -.2, at, 0 if i % 2 == 0 else -12, 1.0, fi=.05, fo=.12)
        if i > 1: line(s, 'organ', tune_ if i % 2 == 0 else high, -17, .3, at, -12, 1.0, fi=.05, lp=1400)
        for b in range(4):
            t = at + b * 4; s.hit(D['huge'], t, -5); s.hit(D['tom'], t + 2.5, -10, .3, semi=-4); s.hit(D['tom'], t + 3, -8, -.3, semi=-6)
            if march: s.hit(D['snare'], t + 2, -13)
        for q in range(32):
            s.hit('f:dog-walking-on-laminate-260808', at + q * .5 + (0 if q % 2 else .04), -21 - (q % 4 != 0) * 4, r.uniform(-.7, .7), a=1.02, b=1.07, semi=6 + int(r.integers(5)))
        s.hit(BUG(1 + i % 3), at + 7.5, -20, .5, semi=-3, b=.5); s.hit('f:buzzing-bee-firecracker-111325', at + 12, -23, -.5, a=1, b=2.2, semi=-8, fi=.3, fo=.4)
    return s.done(hall=.28, seconds=2.2, bright=3500)
new('queen-theme', 'more-bosses', 'music', 'Hive Queen: theme', Royal_march_of_the_swarm=lambda: hive(True), Something_breathes_in_the_hive=lambda: hive(False))

# Whatever breaks a crate or a wooden barrel, this is what it sounds like: one for each thing they are made of.
def breaks(what, name, **versions): new('break-' + what, 'hits', 'big', name, **versions)
g3 = lambda n, at, g=0, semi=-5, long=.5: g_('hardware-metal-slam-01', at, g, semi, long) if n == 0 else H(CLANG[n], long=long, at=at, g=g, semi=semi)
breaks('wood', 'Crate breaks: wood',
  Crate_smashed_to_pieces=lambda: mix(g_('break-wood-breaking-02', 0, 0, -5, .8), k('wood-heavy', 4, semi=-7), T('f:wood-breaking-109359', 1.04, 1.32, g=-3, semi=-5), low(95, 42, .3, g=-4), *planks(.16, -7, -3), verb=.1, fo=.2),
  Heavy_boards_give_way=lambda: mix(g_('hardware-wood-cracking-02', 0, 0, -6, .6), g_('break-wood-breaking-03', .03, -1, -6, .8), k('plank-medium', 4, semi=-8, at=.02), low(80, 36, .4, g=-3), *planks(.22, -6, -5), verb=.12, fo=.25),
  Burst_open_and_rains_down=lambda: mix(T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .35, semi=-7), g_('break-wood-breaking-04', 0, 0, -3, .9), g_('hardware-wood-breaking-01', .02, -3, -6, .7), low(110, 40, .35, g=-3), *planks(.12, -4, -1), H(M + 'WOODImpt_LargeWoodDrop_OS_01', long=.5, at=.32, g=-7, semi=-2), verb=.1, fo=.25))
breaks('steel', 'Crate breaks: steel',
  Container_bursts_at_the_seams=lambda: mix(g3(0, 0, 0, -5), k('metal-heavy', 1, semi=-6), low(95, 42, .3, g=-6), T('g:kenney-scifi-explosion-crunch-000', 0, .4, g=-7, semi=-3), g3(1, .2, -8, -4, .3), k('metal-medium', 2, at=.34, g=-10, semi=-4), k('metal-light', 3, at=.46, g=-14, semi=-4), verb=.14, fo=.25),
  Sheet_metal_crumples=lambda: mix(k('plate-heavy', 1, semi=-6), k('plate-heavy', 3, at=.07, semi=-8, g=-2), k('metal-heavy', 3, at=.02, semi=-7, g=-2), low(85, 40, .3, g=-7), scrape(.1, .35, -8, -3), g3(2, .3, -9, -6, .3), verb=.14, fo=.25),
  Bolts_fly_and_plates_drop=lambda: mix(k('metal-heavy', 0, semi=-4), T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .35, semi=-7, g=-3), *[k('metal-light', i, at=.12 + .09 * i, g=-9 - 2 * i, semi=-3 + i) for i in range(4)], k('plate-heavy', 2, at=.3, g=-6, semi=-6), verb=.14, fo=.25))
breaks('stone', 'Crate breaks: stone',
  Slab_splits_and_crumbles=lambda: mix(g_('break-rock-breaking-03', 0, 0, -4, .8), *block(0, -3, -5), rock(2, .12, -5, -2, 1.0), rock(7, .3, -9, 0, .8), verb=.16, fo=.25),
  Comes_apart_in_lumps=lambda: mix(H('s:00395', long=.5, semi=-5, g=-2), T('f:rock-drop-381155', 0, 1.2, semi=-3, g=-2), k('mining', 2, semi=-3, g=-3), rock(6, .15, -6, -1, 1.0), verb=.16, fo=.25),
  Bursts_into_rubble=lambda: mix(g_('break-rock-breaking-01', 0, 0, -3, .5), g_('break-rock-breaking-02', .05, -3, -5, .5), low(90, 40, .3, g=-6), rock(4, .1, -3, -1, .9), rock(9, .35, -8, -3, .8), verb=.16, fo=.25))
