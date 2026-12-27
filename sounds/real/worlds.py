"""The other worlds' enemies: how each walks, strikes, is hurt and dies. Several are newer than the notes in
../PICKS.md, so they go by what they are made of and how they move."""
from mix import T, low, mix
from spec import BONES, CAMP, CLANG, CRACKLE, DEEP, DROP, DRY, EXPLODE, GEAR, HURT, M, SHARP, SHOE, SLIME, SPLASH, sound
from missing import BUG, EFFORT, FLY, GIANT, H, OGRE, SMALL, STAB, STONE, TROLL, VOX, WHOOSH, chop, fizz, grunt, man, roar, row, slice_, swell, anvil, bell

W = 'enemies'
def four(kind, step, attack, hurt, death):
    """Each is `{name: layers}`. Steps are three or four in a row, to be cut apart like the others."""
    for what, how, versions in (('step', 'step', step), ('attack', 'effect', attack), ('hurt', 'effect', hurt), ('death', 'effect', death)):
        sound(W, f'{kind}-{what}', how, **versions)

def walk(every, count, one, verb=.15, **q):
    return lambda: mix(*row(every, count, one), verb=verb, **q)
def M_(*layers, **q):
    """A sound, made only when it is asked for."""
    return lambda: mix(*[l for part in layers for l in (part() if callable(part) else [part])], **q)
def L(fn, *a, **k):
    """One layer, loaded only when needed."""
    return lambda: [fn(*a, **k)]

click = lambda i, at=0, k=0, g=0: T('f:dog-walking-on-laminate-260808', *[(.245, .36), (1.02, 1.15), (1.53, 1.615), (4.04, 4.075), (4.46, 4.485)][i % 5], at=at, semi=k, g=g)
metal = lambda i, at=0, g=0, k=0: H(f'g:armor-step-metal{["", "-2", "-3", "-4"][i % 4]}', at=at, g=g, semi=k, long=.45)
snow = lambda i, at=0, g=0, k=0: T(f'g:winter-walking-on-snow-covered-gravel-{1 + i % 8:02}', 0, .5, at=at, g=g, semi=k)
ice = lambda i, at=0, g=0, k=0: H(f'g:winter-walking-on-snow-covered-gravel-and-ice-{1 + i % 8:02}', long=.45, at=at, g=g, semi=k)
gravel = lambda i, at=0, g=0, k=0: H('g:steps-footstep-gravel', i, long=.3, at=at, g=g, semi=k)
wood = lambda i, at=0, g=0, k=0: H(M + f'FEETHmn_ShoeWoodWalk_OS_0{1 + i % 5}', long=.35, at=at, g=g, semi=k)
boot = lambda i, at=0, g=0, k=0: H(M + f'FEETHmn_ShoeConcreteWalk_OS_0{1 + i % 5}', long=.3, at=at, g=g, semi=k)
dirt = lambda i, at=0, g=0, k=0: H(M + f'FEETHmn_ShoeDirtWalk_OS_0{1 + i % 5}', long=.35, at=at, g=g, semi=k)
gear = lambda i, at=0, g=-12, k=0: T(GEAR[i % 4], .03, .35, at=at, g=g, semi=k)
chain = lambda at=0, g=-14, k=0: H(M + 'CHAINMvmt_ChainsCreepy_OS_01', long=.3, at=at, g=g, semi=k)
snap = lambda i, at=0, g=0, k=0: H(BONES[i % 3], long=.2, at=at, g=g, semi=k)
punch = lambda i, at=0, g=0, k=0: H(M + f'FGHTImpt_PunchHarder_OS_0{1 + i % 4}', long=.3, at=at, g=g, semi=k)
squish = lambda i, at=0, g=0, k=0: T(SLIME[i % 3], 0, .5, at=at, g=g, semi=k)
whoosh = lambda i, at=0, g=0, k=0: T(WHOOSH[i % 6], 0, .5, at=at, g=g, semi=k)
ref = lambda r, a=0, b=None, **k: T(r, a, b, **k)
thud = lambda at=0, g=0, k=0: H('s:00319', at=at, g=g, semi=k)
man_ = lambda what, i, m, at=0, g=0, k=0, secs=1.2, **q: T(VOX.format(m, what, i), 0, secs, at=at, g=g, semi=k, **q)

# Pirate ship

crab_legs = lambda k, g: (lambda i: [click(i, 0, k + i % 3, g), click(i + 1, .035, k + 2, g - 4), click(i + 2, .075, k - 1, g - 3), H('g:kenney-impact-impact-wood-light-001', long=.06, at=.01, g=g - 12, semi=8)])
four('crab',
  step=dict(Sideways_scuttle=walk(.16, 7, crab_legs(4, 0), hp=200), Hard_shell_steps=walk(.3, 4, lambda i: [click(i, 0, -3), H('g:kenney-impact-impact-wood-medium-002', long=.1, at=.01, g=-9, semi=5), click(i + 3, .09, -1, -4)]), Claws_on_planks=walk(.24, 5, lambda i: [click(i, 0, 1), H('g:steps-footstep-wood-01', i, long=.12, g=-10, semi=5), click(i + 2, .07, 3, -5)])),
  attack=dict(Pincer_clack=M_(L(H, 'g:kenney-impact-impact-wood-heavy-001', long=.15, semi=6), L(snap, 1, .0, -4), L(H, 'g:kenney-impact-impact-wood-heavy-003', long=.15, at=.16, semi=8), L(snap, 2, .16, -5), verb=.1), Snip_and_crunch=M_(L(H, 'g:rpg-npc-beetle-bite-small'), L(snap, 0, .1, -3), L(squish, 1, .12, -9), verb=.1), Shears=M_(L(H, M + 'WEAPKnif_KnifeScrape_OS_01', long=.2, g=-7), L(click, 1, .18, -6), L(H, 'g:kenney-impact-impact-wood-heavy-000', long=.15, at=.19, semi=4, g=-3), verb=.1)),
  hurt=dict(Shell_tick_and_hiss=M_(L(snap, 0, 0, 0, 3), L(ref, 'f:hiss3-343928', .03, .35, g=-8, semi=4), verb=.1), Chitter=M_(L(H, BUG(1), semi=2), L(H, 'g:kenney-impact-impact-wood-light-000', long=.1, g=-6), verb=.1), Bubbling_squeak=M_(L(H, 'g:creature-cute-03', long=.3, semi=-4), L(H, 'g:slime-bubble-01', long=.25, at=.08, g=-7), verb=.1)),
  death=dict(Cracked_open=M_(L(snap, 1, 0, 0, -3), L(H, 's:00158', at=.04, g=-4), L(squish, 0, .07, -5), verb=.12), Legs_curl=M_(L(H, BUG(2), semi=-3, g=-4), *[L(click, i, .25 + .09 * i + .02 * i * i, -2 - i, -2 - 2 * i) for i in range(6)], L(H, 'g:kenney-impact-impact-wood-medium-001', long=.2, at=.95, semi=-3), verb=.12), Flips_on_its_back=M_(L(whoosh, 0, 0, -8, 4), L(H, 'g:kenney-impact-impact-wood-heavy-002', long=.3, at=.2), L(snap, 2, .22, -6), L(ref, 'f:hiss3-343928', .03, .8, at=.35, g=-9, semi=-3), verb=.12)))

deck = lambda k, gg: (lambda i: [wood(i, 0, 0, k), gear(i, .03, gg)])
four('pirate',
  step=dict(Boots_on_deck=walk(.42, 4, deck(-2, -12)), Boots_and_buckles=walk(.4, 4, lambda i: [wood(i, 0, 0, -3), H(f'g:arsenal-belt-buckle-0{1 + i % 4}', long=.15, at=.04, g=-13)]), Peg_and_boot=walk(.45, 4, lambda i: [wood(i, 0, -1, -2) if i % 2 == 0 else H('g:kenney-impact-impact-wood-medium-000', long=.15, semi=-4), gear(i, .02, -16)])),
  attack=dict(Cutlass_swipe=M_(L(man_, 'Hurt', 1, 2, 0, -13, -2, .2), L(whoosh, 3, .03), L(ref, 's:00162', .03, .5, at=.1, g=-5), verb=.1), Blade_rings=M_(L(H, M + 'WEAPSwrd_Sword_OS_01', long=.45), L(whoosh, 1, 0, -4, -3), verb=.1), Yar_and_slash=M_(L(man_, 'Hurt', 2, 1, 0, -5, -4, .4), L(whoosh, 0, .2), L(H, slice_, at=.3, g=-5), L(H, 'g:equipment-sword-clash-01', long=.25, at=.3, g=-12), verb=.1)),
  hurt=dict(Sailors_oof=M_(L(man_, 'Hurt', 2, 2, 0, 0, -4), verb=.08), Gruff_bark=M_(L(man_, 'Hurt', 3, 2, 0, 0, -3), L(gear, 1, 0, -14), verb=.08), Winded_growl=M_(L(H, 'g:creature-grunt-04', long=.4, semi=-2), L(punch, 1, 0, -10), verb=.08)),
  death=dict(Falls_to_the_deck=M_(L(man_, 'Death', 1, 2, 0, 0, -3), L(thud, .9, 1), L(wood, 0, .92, -3, -6), L(H, DROP[0], long=.4, at=1.1, g=-12), verb=.15), Gurgle_and_cutlass=M_(L(man_, 'Death', 2, 1, 0, 0, -4), L(H, 's:02774', at=.8), L(H, 's:00162', long=.5, at=.95, g=-12), verb=.15), Overboard_cry=M_(L(man_, 'DeathScream', 1, 2, 0, 0, -3, 1.3), L(H, 's:01822', at=1.0), L(gear, 2, 1.05, -8), verb=.2)))
sound(W, 'pirate-shot', 'shot',  # one old pistol shot each
  Flintlock=M_(L(H, 'f:fire-match-378633', long=.08, g=-12), L(ref, 'w:K_20', .71, 1.5, at=.07, semi=2, sat=1), L(low, 140, 55, .2, .07, -11), L(fizz, .12, .5, -20, hp=1500), verb=.2, size=1),
  Powder_crack=M_(L(ref, 'w:N_28', 1.565, 2.4, semi=-1, sat=1.2), L(ref, DRY, .22, .35, g=-12), L(fizz, .05, .6, -19, hp=1200), verb=.22, size=1),
  Old_boom=M_(L(ref, 'w:H_21', .465, 1.4, semi=-4, sat=1.5), L(low, 120, 45, .3, 0, -10), L(ref, 'f:air-explosion-401609', .03, .4, semi=-2, g=-12), verb=.25, size=1.1))

heavy = lambda k, extra: (lambda i: [wood(i, 0, 0, k), low(90, 45, .16, g=-6), *extra(i)])
four('cannoneer',
  step=dict(Heavy_on_planks=walk(.55, 3, heavy(-6, lambda i: [gear(i, .04, -14, -4)])), Planks_groan=walk(.6, 3, heavy(-5, lambda i: [H(M + f'WOODFric_CreaksCreepy_OS_0{1 + i % 2}', long=.3, at=.06, g=-13)])), Rolls_his_gun=walk(.55, 3, heavy(-4, lambda i: [H(DROP[3], long=.3, at=.08, g=-17, semi=-8), chain(.1, -17, -5)]))),
  attack=dict(Cannon_fire=M_(L(ref, 'f:cannon-boom10-186930', 0, 1.8, fo=.8), L(low, 75, 28, .8, 0, -6), hp=30, verb=.25, size=1.3, sat=.6), Ships_gun=M_(L(H, 'f:cannonball-162455', long=1.4), L(ref, 'w:O_14', 1.225, 2.0, semi=-9, sat=1.5, g=-4), hp=30, verb=.3, size=1.3), Lit_and_loosed=M_(L(ref, 'f:fire-match-378633', .28, .7, g=-13), L(ref, EXPLODE, .02, 1.4, at=.3, semi=-4, fo=.7), L(ref, 'w:K_17', .9, 1.5, at=.3, semi=-10, g=-5), L(low, 70, 26, .8, .3, -6), hp=30, verb=.25, size=1.3, sat=.5)),
  hurt=dict(Deep_bellow=M_(L(grunt, OGRE('Hurt', 1), -2), verb=.1), Gut_grunt=M_(L(man, 'Hurt', 2, 1, semi=-7), L(punch, 2, 0, -9, -3), verb=.1), Big_oi=M_(L(grunt, TROLL('Hurt', 2), -3), L(gear, 0, 0, -13, -4), verb=.1)),
  death=dict(Down_like_a_mast=M_(L(roar, OGRE('Death', 2), 0, -3, 0, 1.3), L(thud, 1.0, 0, -6), L(low, 60, 28, .6, 1.0, -3), L(H, 'g:hardware-wood-breaking-01', long=.6, at=1.02, g=-8), verb=.2, hp=28), Topples_with_his_shot=M_(L(man, 'Death', 2, 2, semi=-7), L(thud, .9, 0, -5), L(H, DROP[3], long=.8, at=1.1, semi=-7, g=-6), L(H, DROP[1], long=.5, at=1.55, semi=-6, g=-12), verb=.2, hp=28), Sigh_and_slump=M_(L(roar, TROLL('Death', 2), 0, -4, -2, 1.3), L(H, 's:01789', at=.8, semi=-4), L(thud, 1.15, 1, -5), L(gear, 2, 1.2, -9), verb=.2, hp=28)))
sound(W, 'cannoneer-land', 'big',  # the ball arriving
  Ball_through_planks=M_(L(whoosh, 2, 0, -6, -7), L(H, 'g:hardware-wood-breaking-02', long=.8, at=.2), L(ref, EXPLODE, .02, .8, at=.2, g=-5, fo=.4), L(low, 80, 30, .6, .2, -4), hp=30, verb=.2, size=1),
  Iron_crash=M_(L(ref, DEEP, 0, 1.2, fo=.7), L(H, DROP[3], long=.9, semi=-5, g=-6), L(H, 'g:break-wood-breaking-02', long=.8, g=-3), hp=30, verb=.2, size=1),
  Splintering_blast=M_(L(ref, 'f:explosion-small-186955', 0, .4, semi=-5), L(H, 's:00158', g=-3), L(H, 'f:wood-breaking-109359', 0, long=.6, at=.05, g=-5), L(low, 90, 32, .7, 0, -4), hp=30, verb=.22, size=1.1))

# Frozen mine

dig = lambda r, at=0, g=0, k=0, long=.5: H(r, long=long, at=at, g=g, semi=k)
four('burrower',
  step=dict(Rumble_under_the_floor=walk(.45, 3, lambda i: [low(90, 50, .4, g=-11), dig('g:break-rock-falling-02', .03, 0, -5), ice(i, .1, -5, -5)], lp=3500, hp=90), Grinding_through=walk(.5, 3, lambda i: [dig('g:workshop-workshop-dragging-metal', 0, -5, -12, .45), dig(STONE, .06, -2, -4, .25), low(100, 60, .35, g=-11)], lp=3000, hp=110), Scrabbling_claws=walk(.3, 5, lambda i: [dig('g:equipment-soil-steps-01', 0, 0, -4, .25), dig('g:break-rock-falling-0' + str(3 + i % 3), .05, -8, -2, .2), low(65, 40, .25, g=-7)])),
  attack=dict(Bursts_out=M_(L(low, 80, 30, .7), L(dig, 'g:break-rock-breaking-02', 0, 0, -3, .8), L(dig, 'g:creature-monster-02', .12, -4, -4, .6), L(snap, 0, .35, -6), verb=.15, hp=28), Ice_and_jaws=M_(L(dig, 's:00216', 0, -3, -4, .8), L(dig, 's:00082', .05, -4, -4, .5), L(dig, 'g:creature-scream-02', .1, -2, -7, .5), L(low, 75, 30, .5), verb=.15, hp=28), Rock_shatter_and_snap=M_(L(dig, 'g:break-rock-hit-01', 0, 0, -5), L(dig, 'f:rock-drop-381155', .1, -6, 0, .8), L(dig, 'g:rpg-npc-beetle-bite-small', .25, -1, -9, .4), L(squish, 1, .3, -9), verb=.18, hp=28)),
  hurt=dict(Raw_squeal=M_(L(dig, 'g:creature-scream-01', 0, 0, -7, .5), verb=.12), Grating_growl=M_(L(dig, 'g:creature-monster-05', 0, 0, -5, .5), L(dig, STONE, 0, -10, -5, .2), verb=.12), Thick_hide=M_(L(punch, 0, 0, -2, -4), L(dig, 'g:creature-hurt-03', .03, 0, -7, .5), verb=.12)),
  death=dict(Sinks_back=M_(L(dig, 'g:creature-monster-04', 0, 0, -7, .9), L(dig, 'g:break-rock-falling-06', .5, -8, -7, .9), L(low, 90, 45, .7, .6, -10), L(dig, 's:00319', .7, -2, -3), verb=.18, hp=110), Curls_and_stills=M_(L(dig, 'g:creature-two-die-01', 0, 0, -5, 1.2), L(thud, .75, -3, -5), L(squish, 2, .8, -10), verb=.18), Last_screech_in_rubble=M_(L(dig, 'g:creature-scream-02', 0, 0, -9, .7), L(dig, 's:00319', .6, 0, -4), L(dig, 'f:rock-drop-381155', .65, -5, -3, 1.0), verb=.2)))

pickaxe = lambda at, g=-13, k=2: H(M + 'METLImpt_HammerAnvil_OS_01', long=.3, at=at, g=g, semi=k)
four('miner',
  step=dict(Boots_on_gravel=walk(.45, 4, lambda i: [gravel(i, 0, 0, -2), gear(i, .03)]), Snow_and_tools=walk(.45, 4, lambda i: [snow(i), H(CLANG[i % 5], long=.08, at=.08, g=-20, semi=5)]), Hobnails_on_rock=walk(.42, 4, lambda i: [boot(i, 0, 0, -2), H('g:kenney-impact-impact-metal-light-001', long=.05, at=.01, g=-15, semi=4), chain(.06, -20, 4)])),
  attack=dict(Pickaxe_swing=M_(L(man_, 'Hurt', 1, 1, 0, -11, -5, .25), L(whoosh, 1, .03, 0, -3), L(pickaxe, .26, -5), L(dig, STONE, .26, -6, 0, .2), verb=.12), Pickaxe_thrown=M_(L(dig, EFFORT[1], 0, -6, -4, .4), *[L(T, SMALL[1], at=.12 + .12 * i, semi=-5, g=-2 - i) for i in range(4)], L(pickaxe, .6, -3, -2), verb=.15), Heavy_pick=M_(L(whoosh, 2, 0, 0, -6), L(dig, 'f:sledgehammer-hitting-spike-351312', .22, 0, 0, .5), L(low, 90, 40, .25, .22, -7), verb=.15)),
  hurt=dict(Cough_and_curse=M_(L(dig, 's:00038', 0, -2, -3, .45), L(man_, 'Hurt', 3, 1, .12, -3, -3, .5), verb=.18), Old_mans_oof=M_(L(man_, 'Hurt', 1, 2, 0, 0, -2), L(gear, 3, 0, -15), verb=.18), Ngh=M_(L(dig, EFFORT[0], 0, 0, -5, .4), L(punch, 3, 0, -10), verb=.18)),
  death=dict(Drops_his_pick=M_(L(man_, 'Death', 3, 1, 0, 0, -3), L(pickaxe, .85, -5, -3), L(thud, 1.0, -1), L(pickaxe, 1.12, -12, -2), verb=.25, size=1), Coughing_fall=M_(L(dig, 's:07577', 0, -3, -4, .7), L(man_, 'Death', 2, 2, .45, 0, -5), L(dig, 's:02774', 1.25, 0, -2), L(dig, 'g:break-rock-falling-07', 1.3, -11, 0, .6), verb=.25, size=1), Cry_in_the_shaft=M_(L(man_, 'DeathScream', 1, 1, 0, 0, -4, 1.1), L(dig, 's:01822', .9, 0, -2), L(dig, DROP[2], 1.05, -9, 0, .5), verb=.4, size=1.6)))
sound(W, 'miner-fuse', 'warn',  # dynamite, lit
  Match_and_fuse=M_(L(ref, 'f:fire-match-378633', .28, .75), L(ref, 'f:coffee-machine-steam-153290', 1, 2.3, at=.3, g=-6, hp=3000, fi=.05, fo=.3), L(ref, DRY, .22, .6, at=.6, g=-10), verb=.08),
  Spitting_fuse=M_(L(ref, 'f:woodland-bonfire-with-hissing-embers-86342', 6, 7.6, hp=2000, fi=.02, fo=.3), L(fizz, 0, 1.5, -9, hp=4000), verb=.08),
  Strike_and_sizzle=M_(L(dig, 'f:fire-match-multiple-378632', 0, 0, 0, .35), L(ref, 'f:hiss3-343928', .03, .85, at=.25, g=-7, hp=2000), L(ref, 'f:hiss3-343928', .03, .85, at=.85, g=-6, hp=2500), verb=.08))
sound(W, 'miner-blast', 'big',
  Dynamite_in_the_mine=M_(L(ref, 'f:explosion-with-debris-367622', .02, 2.2, fo=1.0), L(ref, SHARP, .02, .4, g=-3), L(low, 70, 25, 1.0, 0, -5), hp=28, verb=.4, size=1.8),
  Rock_blown_apart=M_(L(ref, 'f:explosion-353928', 0, 1.8, fo=.8), L(dig, 'g:break-rock-breaking-03', 0, -4, -3, 1.0), L(dig, 'g:break-rock-falling-08', .3, -8, 0, 1.0), L(low, 75, 26, .9, 0, -5), hp=28, verb=.35, size=1.6),
  Sharp_charge=M_(L(ref, 'w:O_16', 1.17, 1.7, semi=-8, sat=2), L(ref, EXPLODE, .02, 1.3, g=-2, semi=-1, fo=.7), L(dig, 'f:rock-drop-381155', .3, -10, 0, 1.2), L(low, 80, 28, .8, 0, -5), hp=28, verb=.35, size=1.6))

stamp = lambda k, fn: (lambda i: [fn(i, 0, 0, k), low(75, 35, .28, g=-3)])
four('yeti',
  step=dict(Deep_snow=walk(.6, 3, stamp(-6, snow)), Ice_underfoot=walk(.62, 3, stamp(-7, ice)), Snorting_tread=walk(.65, 3, lambda i: [snow(i + 3, 0, 0, -8), low(65, 30, .35, g=-4), H(f'g:creature-two-breath-02', long=.3, at=.2, g=-12, semi=-5)])),
  attack=dict(Roar_and_leap=M_(L(roar, GIANT('Effort'), 0, -1, 0, 1.0), L(whoosh, 2, .5, -5, -8), verb=.25, size=1), Beast_howl=M_(L(dig, 'g:creature-howl', 0, -2, -7, 1.0), L(dig, 'f:growl-261149', .1, -5, -3, 1.2), L(whoosh, 1, .7, -5, -6), verb=.3, size=1.2), Swat=M_(L(grunt, OGRE('Effort'), -5), L(whoosh, 0, .15, 0, -7), L(punch, 1, .4, 0, -6), L(low, 90, 40, .25, .4, -6), verb=.15)),
  hurt=dict(Bellow=M_(L(grunt, GIANT('Hurt', 2), 1, 1.0), L(grunt, OGRE('Hurt', 2), -4, g=-5), verb=.2, hp=110), Snarling_yelp=M_(L(dig, 'g:creature-two-roar-05', 0, 0, -3, .7), L(dig, 'g:creature-hurt-04', 0, 0, -3, .5), verb=.2, hp=140), Low_grunt=M_(L(grunt, TROLL('Hurt', 1), -7), L(punch, 0, 0, -8, -4), verb=.2)),
  death=dict(Falls_into_snow=M_(L(roar, GIANT('Death', 2), 0, -1, 0, 1.8), L(snow, 1, 1.35, 0, -10), L(thud, 1.35, -2, -8), L(low, 55, 25, .9, 1.35, -3), verb=.25, size=1, hp=25), Long_moan=M_(L(roar, OGRE('Death', 1), 0, -7, 0, 1.8), L(ice, 2, 1.4, -3, -9), L(low, 55, 25, .8, 1.4, -3), verb=.3, size=1.2, hp=25), Last_snarl=M_(L(dig, 'g:creature-two-die-02', 0, 0, -8, 1.4), L(dig, 's:00319', 1.0, 0, -7), L(dig, 's:00216', 1.05, -10, -3, .8), verb=.25, size=1, hp=25)))
sound(W, 'yeti-land', 'big',  # it leaves ice behind
  Crash_and_freeze=M_(L(low, 70, 28, .8), L(thud, 0, 0, -7), L(ref, 's:00077', .04, 1.2, at=.05, g=-6, fo=.5), L(ref, 's:00082', 2.14, 2.9, at=.2, g=-6), hp=25, verb=.2, size=1),
  Ice_shatters=M_(L(ref, DEEP, 0, .8, lp=900, fo=.4), L(dig, 'f:glass-smash-244238', .02, -9, -5, .7), L(ref, 's:03107', 1.35, 2.4, at=.15, g=-5), L(dig, 's:00806', .4, -8, 0, .6), hp=25, verb=.2, size=1),
  Stamp_and_crackle=M_(L(punch, 2, 0, 0, -10), L(low, 80, 30, .7), L(snow, 0, 0, -2, -8), L(ref, 's:00216', 1, 2.3, at=.1, g=-7, semi=2), L(dig, 's:00164', .5, -10, -3, .5), hp=25, verb=.2, size=1))

# Haunted castle

moan = lambda r, at=0, g=0, k=-5, secs=1.4, **q: T(r, 0, secs, at=at, g=g, semi=k, fi=.15, fo=.6, **q)
FEM = M + 'VOXFem_GroanCreepy_OS_01'; MALE = M + 'VOXMale_GroanCreepy_OS_01'; WHISPER = M + 'VOXWhsp_WhispersCreepyReverb_OS_01'
four('ghost',  # picked "Sliding vowel", "but a bit deeper"; it has no steps, so the step is the drifting
  step=dict(Deep_sliding_vowel=M_(L(moan, FEM, 0, 0, -9, 1.6), verb=.45, size=2.0, lp=5000), Two_voices_sliding=M_(L(moan, MALE, 0, 0, -4, 1.6), L(moan, FEM, .25, -6, -12, 1.4), verb=.5, size=2.2), Breath_and_hum=M_(L(moan, 'g:creature-ooh', 0, 0, -5, 1.4), L(moan, WHISPER, .1, -5, -3, 1.4), verb=.5, size=2.2, hp=130)),
  attack=dict(Rising_wail=M_(L(moan, FEM, 0, 0, -3, 1.3), L(moan, M + 'VOXFem_Female01DeathScream_OS_01', .35, -9, -10, 1.2, lp=2500), verb=.45, size=2.0), Reaching_through=M_(lambda: [swell(T(MALE, 0, 1.2, semi=-6), .7)], L(whoosh, 4, .65, -6, -9), L(moan, 'g:creature-ooh', .6, -3, -3, .9), verb=.5, size=2.2), Howl_from_the_wall=M_(L(moan, 'g:creature-howl', 0, -3, -5, 1.3, lp=3000), L(moan, FEM, .1, -2, -7, 1.3), L(moan, WHISPER, .2, -9, -7, 1.4), verb=.55, size=2.4)),
  hurt=dict(Hollow_cry=M_(L(moan, M + 'VOXFem_Female02Hurt_OS_01', 0, 0, -9, .8, lp=3000), verb=.5, size=1.8), Sucked_breath=M_(L(moan, M + 'VOXFem_Female01Hurt_OS_02', 0, -2, -11, .8), L(moan, WHISPER, 0, -8, 0, .7), verb=.5, size=1.8), Sour_note=M_(L(moan, MALE, 0, 0, 2, .7), L(moan, MALE, 0, -3, 3, .7), verb=.5, size=1.8)),
  death=dict(Lets_go=M_(L(moan, M + 'VOXFem_Female01Death_OS_01', 0, 0, -8, 1.8, lp=3500), L(moan, WHISPER, .5, -9, -5, 1.8), verb=.6, size=2.6), Sinking_vowel=M_(*[L(moan, FEM, .45 * i, -4 * i, -7 - 3 * i, .9) for i in range(3)], verb=.6, size=2.6), Sigh_into_stone=M_(L(moan, M + 'VOXMale_Male02Death_OS_03', 0, 0, -9, 1.6, lp=2500), L(moan, 'g:creature-ooh', .6, -7, -11, 1.4), verb=.6, size=2.6)))

plates = lambda k, extra=0: (lambda i: [metal(i, 0, 0, k), metal(i + 2, .07, -8, k + 3), *([H(CLANG[i % 5], long=.09, at=.02, g=-17, semi=k + 2)] if extra else [])])
def fallapart(k, gaps=(0, .14, .3, .52, .8), ring=DROP):
    return [l for i, t in enumerate(gaps) for l in ((lambda i=i, t=t: [H(ring[i % len(ring)], long=.5, at=t, g=-i * 1.5, semi=k + (i * 3) % 5)]),)]
four('knight',  # "the sound of the metal armour plates hitting each other"
  step=dict(Plates_clink=walk(.45, 4, plates(0)), Heavy_harness=walk(.5, 4, plates(-4, 1)), Uneven_and_empty=walk(.42, 4, lambda i: [metal(i, .06 * (i % 2), 0, -2 + 2 * (i % 2)), H(f'g:kenney-impact-impact-metal-light-00{i % 5}', long=.2, at=.1, g=-10, semi=-3)], verb=.35, size=1)),
  attack=dict(Arm_then_blade=M_(L(metal, 0, 0, -3), L(whoosh, 3, .2), L(dig, M + 'WEAPSwrd_Sword_OS_02', .28, -4, -2, .5), verb=.25, size=1), Creak_and_cut=M_(L(metal, 2, 0, -4, -4), L(whoosh, 0, .18, 0, -3), L(dig, 's:00180', .3, -3, 0, .35), L(metal, 1, .35, -10), verb=.25, size=1), Lance_step=M_(L(metal, 1, 0, -3), L(metal, 3, .1, -5), L(whoosh, 4, .12, -2, -2), L(dig, 'g:equipment-sword-clash-03', .25, -5, -3, .4), verb=.25, size=1)),
  hurt=dict(Plate_struck=M_(L(dig, 'g:kenney-impact-impact-metal-heavy-001', 0, 0, 0, .4), L(metal, 0, .03, -6), verb=.25, size=1), Hollow_clank=M_(L(dig, CLANG[2], 0, 0, -6, .5), L(metal, 3, .04, -4, -3), verb=.35, size=1.2), Rattled=M_(L(dig, CLANG[0], 0, -2, -2, .2), L(metal, 1), L(metal, 2, .12, -5, 2), verb=.25, size=1)),
  death=dict(Falls_apart=M_(*fallapart(0), L(metal, 0, .05, -5), verb=.3, size=1.2), Plates_on_flagstones=M_(*fallapart(-4, (0, .2, .34, .65, 1.0), [DROP[0], DROP[3], 'g:kenney-impact-impact-metal-heavy-002', DROP[2]]), L(dig, STONE, .2, -12, 0, .3), verb=.35, size=1.4), Scatter_and_roll=M_(*fallapart(2, (0, .09, .17, .3, .42, .7), [DROP[1], CLANG[1], DROP[2]]), L(dig, 'g:workshop-workshop-metal-clatter', .1, -6, -3, 1.0), L(dig, 'g:kenney-rpg-metal-pot-1', .9, -9, -6, .5), verb=.3, size=1.2)))

big_plates = lambda k: (lambda i: [metal(i, 0, 0, k), metal(i + 1, .09, -6, k - 2), low(80, 40, .2, g=-7)])
creak = lambda at=0, g=-6, k=-3, long=.8: H(M + 'WOODFric_LargeWoodMetalDrag_OS_01', long=long, at=at, g=g, semi=k)
four('armour',
  step=dict(Iron_tread=walk(.65, 3, big_plates(-7), verb=.3, size=1.1), Grinding_joints=walk(.7, 3, lambda i: [metal(i, 0, 0, -6), creak(.04, -12, 2, .25), low(75, 38, .2, g=-7)], verb=.3, size=1.1), Stone_floor_clank=walk(.65, 3, lambda i: [H(DROP[3], long=.3, semi=-6, g=-4), metal(i, .02, -2, -5), H(STONE, long=.15, at=.01, g=-9)], verb=.35, size=1.2)),
  attack=dict(Great_swing=M_(L(creak, 0, -10), L(whoosh, 2, .2, 0, -9), L(dig, CLANG[0], .55, -4, -7, .5), L(low, 85, 35, .4, .55, -5), verb=.25, size=1.1), Cleaving_blow=M_(L(metal, 0, 0, -5, -7), L(dig, 'f:metal-pipe-swing-1-421094', .15, 0, -5, .4), L(dig, 'f:metal-boom-209772', .4, -3, -3, .9), verb=.25, size=1.1), Halberd_scrape=M_(L(dig, 'g:arsenal-sword-table-leg-scrape-01', 0, -5, -7, .5), L(whoosh, 1, .3, 0, -8), L(dig, STONE, .62, 0, -5, .35), L(dig, CLANG[3], .62, -6, -6, .4), verb=.28, size=1.1)),
  hurt=dict(Bell_dull=M_(L(dig, 'g:kenney-impact-impact-metal-heavy-003', 0, 0, -8, .6), L(metal, 1, .04, -7, -5), verb=.3, size=1.1), Dented=M_(L(dig, DROP[0], 0, 0, -8, .35), L(punch, 1, 0, -7, -6), verb=.3, size=1.1), Rings_hollow=M_(L(dig, CLANG[1], 0, -2, -9, .8), L(metal, 2, .03, -7, -6), verb=.4, size=1.4)),
  death=dict(Comes_to_pieces=M_(*fallapart(-7, (0, .25, .5, .72, 1.15)), L(low, 70, 30, .6, .25, -6), verb=.35, size=1.3, hp=28), Topples_whole=M_(L(creak, 0, -8, -5, 1.0), L(dig, 'f:metal-boom-209772', .8, 0, -6, .9), *fallapart(-6, (.8, .98, 1.3)), L(low, 65, 28, .8, .8, -4), verb=.35, size=1.3, hp=28), Helmet_rolls_away=M_(*fallapart(-5, (0, .12, .3)), L(dig, 'g:kenney-rpg-metal-pot-2', .75, -5, -7, .5), L(dig, 'g:kenney-rpg-metal-pot-3', 1.05, -9, -6, .5), L(dig, 'g:kenney-rpg-metal-pot-1', 1.27, -13, -5, .5), verb=.35, size=1.3, hp=28)))

# Jungle temple

leaf = lambda i, at=0, g=0, k=0, long=.5: H(M + f'VEGELeaf_MovementThroughBushes_OS_0{1 + i % 3}', i, long=long, at=at, g=g, semi=k)
shell_ = lambda at=0, g=0, k=0: H('g:kenney-impact-impact-wood-heavy-000', long=.2, at=at, g=g, semi=k)
four('beetle',
  step=dict(Many_hard_legs=walk(.2, 6, lambda i: [click(i, 0, -4), click(i + 2, .05, -6, -3), click(i + 4, .1, -3, -5), low(110, 70, .06, g=-10)]), Heavy_carapace=walk(.35, 4, lambda i: [click(i, 0, -7), shell_(.02, -9, -2), leaf(i, .03, -14, 0, .2)]), Through_the_undergrowth=walk(.3, 5, lambda i: [H('g:steps-footstep-leaves-01', i, long=.18, semi=2), click(i, .05, -5, -5)])),
  attack=dict(Horn_butt=M_(L(dig, BUG(1), 0, -6, -6, .3), L(whoosh, 0, .1, -6), L(shell_, .22, 0, -3), L(punch, 0, .22, -3, -3), verb=.12), Mandibles=M_(L(dig, 'g:rpg-npc-beetle-bite-small', 0, 0, -5, .4), L(snap, 1, .12, -6), verb=.12), Ramming=M_(L(dig, BUG(2), 0, -5, -8, .4), L(dig, 'g:break-wood-hit-01', .2, 0, -4, .5), L(low, 100, 45, .25, .2, -5), verb=.12)),
  hurt=dict(Shell_knock=M_(L(shell_, 0, 0, 2), L(dig, BUG(3), .02, -5, -2, .4), verb=.12), Angry_chitter=M_(L(dig, BUG(4), 0, 0, -3, .5), verb=.12), Crack=M_(L(dig, 's:00035', 0, 0, -2, .3), L(dig, 'g:creature-two-bug-07', .02, -5, -3, .5), verb=.12)),
  death=dict(Shell_splits=M_(L(snap, 2, 0, 0, -5), L(dig, 's:00158', .03, -3, -3), L(squish, 0, .06, -3), L(dig, 'g:creature-two-bug-09', .2, -8, -5, .7), verb=.15), Legs_in_the_air=M_(L(shell_, 0, 0, -3), L(dig, BUG(1), .1, -5, -7, .5), *[L(click, i, .45 + .11 * i + .025 * i * i, -5 - i, -3 - 2 * i) for i in range(5)], verb=.15), Burst=M_(L(dig, 'g:slime-splash-01', 0, 0, -5, .5), L(shell_, 0, -2, -5), L(snap, 0, .03, -4), L(squish, 2, .08, -7), verb=.15)))
sound(W, 'beetle-roll', 'effect',
  Rumbling_ball=M_(*[L(shell_, .09 * i, -5 - (i % 2) * 4, -5 + i % 3) for i in range(9)], L(low, 110, 80, .8, 0, -14), L(leaf, 0, 0, -7, 0, .8), *[L(click, i, .09 * i, -3, -4) for i in range(9)], verb=.15, hp=130),
  Stone_wheel=M_(L(dig, 'g:break-rock-falling-04', 0, 0, -8, .9), *[L(click, i, .12 * i, -12, -6) for i in range(7)], L(low, 65, 40, .9, 0, -5), verb=.15),
  Crashing_through=M_(L(leaf, 1, 0, -3, -4, .9), L(dig, 'g:workshop-workshop-wood-on-wood-thuds', 0, -3, -3, .9), L(dig, 'g:hardware-wood-hit-04', .55, -4, -3, .4), verb=.15))

buzzing = lambda a, secs, k=0, g=0, at=0, **q: T(FLY, a, a + secs, at=at, g=g, semi=k, **{**dict(fi=.05, fo=.12, hp=180), **q})
four('wasp',
  step=dict(Angry_hum=M_(L(buzzing, 4.0, .9, -5), verb=.08), Deep_drone=M_(L(buzzing, 5.5, .7, -9, 0, 0, hp=100), L(buzzing, 7.0, .7, -8, -6), verb=.08), Passing_buzz=M_(L(buzzing, 3.6, 1.0, -3, 0, 0, fi=.35, fo=.45), verb=.12)),
  attack=dict(Dart_and_sting=M_(lambda: [swell(buzzing(6.0, .45, -2), .3)], L(T, SMALL[2], at=.2, semi=2, g=-6), L(T, STAB, .13, .35, at=.3, semi=5, g=-2), verb=.08), Needle=M_(L(buzzing, 8.0, .5, 0), L(dig, slice_, .28, -3, 6, .2), L(snap, 2, .28, -12, 6), verb=.08), Whine_and_jab=M_(L(buzzing, 4.5, .55, 1), L(punch, 2, .33, -7, 4), L(dig, 'f:small-knife-whoosh-389690', .2, -6, -3, .2), verb=.08)),
  hurt=dict(Buzz_stutters=M_(L(buzzing, 5.0, .14, 2), L(buzzing, 6.3, .1, 5, -2, .19), L(buzzing, 7.1, .2, -1, -3, .34), verb=.1), Squeak=M_(L(dig, BUG(3), 0, -2, 3, .3), L(buzzing, 4.2, .4, 3, -5), verb=.1), Swatted=M_(L(punch, 1, 0, -5, 5), L(buzzing, 9.0, .35, -2, -2, .05), verb=.1)),
  death=dict(Spins_down=M_(*[L(buzzing, 4.0 + i, .2, -2 - 3 * i, -2 * i, .17 * i) for i in range(5)], L(dig, 'g:kenney-impact-impact-wood-light-003', .9, -5, 0, .2), verb=.12), Splat_and_twitch=M_(L(squish, 1, 0, 0, 3), L(snap, 0, 0, -6, 4), L(buzzing, 6.6, .12, 0, -8, .4), L(buzzing, 7.7, .1, -2, -12, .68), verb=.1), Buzz_dies_away=M_(L(dig, BUG(2), 0, -5, 4, .2), L(buzzing, 5.0, 1.3, -6, 0, 0, fo=1.0), verb=.15)))

rope = lambda at=0, g=-6, k=0: H(M + 'WOODFric_CreaksCreepy_OS_01', long=.6, at=at, g=g, semi=k)
four('snapper',  # rooted: the step is it shuffling and stretching
  step=dict(Vines_stretch=M_(L(rope, 0, -3, 2), L(leaf, 0, .1, -7, 0, .7), verb=.15), Roots_drag=M_(L(dig, 'g:equipment-soil-steps-01', 0, -2, -5, .7), L(dig, 'g:equipment-wood-twigs-break-01', .2, -10, -3, .5), L(leaf, 1, .15, -8, -3, .7), verb=.15), Leans_in=M_(L(leaf, 2, 0, 0, -3, .9), L(dig, 'g:hardware-wood-squeak-01', .15, -12, -5, .6), verb=.15)),
  attack=dict(Whip_and_reel=M_(L(dig, 'f:throwing-whip-effect-346373', 0, 0, 0, .5), L(leaf, 0, .2, -5, 0, .5), L(rope, .42, -5, 4), verb=.12), Jaws_close=M_(L(leaf, 1, 0, -8, 2, .3), L(dig, 'g:hardware-wood-slam-01', .1, -3, -3, .4), L(squish, 0, .11, -6, -2), L(dig, 'g:creature-eat-01', .12, -5, -7, .5), verb=.12), Lashing_vine=M_(L(dig, 'f:swish-bamboo-pole-w-insect-net-11-75543', 0, 0, -3, .5), L(dig, 'g:equipment-wood-twigs-break-02', .22, -4, -4, .4), L(punch, 3, .24, -5, -3), verb=.12)),
  hurt=dict(Stem_snaps=M_(L(dig, 'g:equipment-wood-twigs-break-01', 0, 0, -4, .5), L(leaf, 2, .02, -9, 0, .3), verb=.12), Wet_hiss=M_(L(ref, 'f:hiss3-343928', .03, .45, semi=-7), L(squish, 2, 0, -5), verb=.12), Shrinks_back=M_(L(dig, 'g:creature-scream-01', 0, -5, -10, .4), L(leaf, 0, 0, -3, 3, .4), verb=.12)),
  death=dict(Dries_and_drops=M_(L(rope, 0, -3, -4), L(dig, 'g:hardware-wood-cracking-02', .35, -5, -4, .7), L(leaf, 1, .7, -2, -5, .7), L(thud, .9, -4, 2), verb=.18), Withering_sigh=M_(L(moan, 'f:hiss3-343928', 0, -3, -12, 1.0), L(leaf, 2, .5, -3, -7, .9), L(dig, 's:00319', 1.0, -5, 0), verb=.2), Bursts_and_sags=M_(L(dig, 'g:slime-splash-08', 0, 0, -7, .6), L(dig, 'g:hardware-wood-breaking-01', .03, -4, -4, .6), L(leaf, 0, .25, -5, -3, .9), L(dig, 's:01789', .65, -3, -2), verb=.18)))

# Volcano forge

ember = lambda i, at=0, g=0, long=.3: H(DRY, i, long=long, at=at, g=g)
flare = lambda a, secs, at=0, g=0, **q: T(CRACKLE, a, a + secs, at=at, g=g, **{**dict(hp=200, fo=secs * .5), **q})
whoomp = lambda at=0, g=0, k=0, secs=.8: T('f:fireblast-med-381855', 0, secs, at=at, g=g, semi=k, fo=secs * .5)
four('cinder',
  step=dict(Crackling_feet=walk(.22, 6, lambda i: [ember(i, 0, 0, .12), flare(2 + i, .12, .02, -12)], verb=.08), Hot_skitter=walk(.18, 7, lambda i: [click(i, 0, 5, -5), ember(i + 2, .02, -2, .1), fizz(.02, .1, -16, hp=3500)], verb=.08), Little_puffs=walk(.28, 5, lambda i: [whoomp(0, -5, 5, .16), ember(i, .04, -7, .1), low(120, 80, .08, g=-10)], verb=.08)),
  attack=dict(Blows_itself_up=M_(lambda: [swell(flare(5, .5), .45)], L(ref, EXPLODE, .02, 1.3, at=.45, semi=2, fo=.6), L(low, 90, 32, .6, .45, -5), L(flare, 8, 1.2, .6, -10), verb=.2, size=1, hp=30), Flash_of_flame=M_(L(whoomp, 0, 0, -2, 1.2), L(flare, 3, 1.0, .1, -5), L(low, 100, 45, .4, 0, -7), verb=.15), Spits_sparks=M_(L(dig, 'f:fireblast-lightly-381862', 0, 0, 2, .7), *[L(ember, i, .1 + .08 * i, -4 - i, .08) for i in range(5)], verb=.15)),
  hurt=dict(Hiss_and_pop=M_(L(fizz, 0, .5, 0, hp=2000), L(ember, 1, 0, -2), verb=.1), Coal_splits=M_(L(dig, STONE, 0, -5, 5, .2), L(ember, 0, .02, 0, .4), L(flare, 6, .4, .03, -6), verb=.1), Yelping_spit=M_(L(dig, 'g:creature-cute-07', 0, -5, -5, .3), L(ember, 2, 0, -2), verb=.1)),
  death=dict(Quenched=M_(L(ref, 'f:burning-fire-steam-213802', 2, 3.4, fi=.01, fo=1.0, hp=500), L(dig, STONE, 0, -10, 3, .2), verb=.15), Crumbles_to_embers=M_(*[L(dig, 'g:break-rock-falling-09', .0, -5, 3, .5)], L(flare, 9, 1.4, .1, -4), L(ember, 3, .7, -8), L(ember, 0, 1.0, -12), verb=.15), Fizzles_out=M_(L(whoomp, 0, -3, -7, .7), L(fizz, .25, 1.2, -5, hp=1800), L(ember, 2, .9, -10), verb=.15)))

shovel = lambda at=0, g=0, k=0, long=.4: H(M + 'METLImpt_MetalHitSurface_OS_04', long=long, at=at, g=g, semi=k)
four('stoker',
  step=dict(Boots_and_shovel=walk(.45, 4, lambda i: [boot(i, 0, 0, -4), shovel(.09, -18, -3, .12), gear(i, .02, -14, -3)]), Ash_underfoot=walk(.45, 4, lambda i: [dirt(i, 0, 0, -4), ember(i, .05, -11, .15)]), Iron_shod=walk(.45, 4, lambda i: [boot(i, 0, -2, -5), H('g:kenney-impact-impact-metal-medium-00' + str(i % 5), long=.12, at=.01, g=-12, semi=-4)])),
  attack=dict(Gout_of_flame=M_(L(whoomp, 0, 0, -3, 1.3), L(ref, 'f:torch-ignite-flame-on-soft-386385', 0, .7, g=-5, semi=-4), L(flare, 4, 1.1, .2, -5), L(low, 130, 70, .4, 0, -14), L(dig, 'f:fire-whoosh-244926', 0, -4, 0, 1.0), verb=.15, hp=100), Flamethrower=M_(L(dig, 'f:fire-whoosh-244926', 0, 0, -2, 1.2), L(dig, 'f:fireblast-381856', .05, -3, -3, 1.0), L(flare, 10, 1.2, .1, -3), verb=.15, hp=110), Flung_shovelful=M_(L(dig, EFFORT[1], 0, -9, -5, .4), L(dig, 'g:arsenal-sword-table-leg-scrape-02', 0, -10, -5, .35), L(whoosh, 2, .15, 0, -5), L(flare, 6, .9, .35, -1, fi=.03), L(whoomp, .35, -6, 0, .7), verb=.15)),
  hurt=dict(Smoky_grunt=M_(L(man, 'Hurt', 1, 2, semi=-6), L(ember, 1, .05, -12), verb=.15), Cough_of_ash=M_(L(dig, 's:00019', 0, -2, -5, .5), L(man_, 'Hurt', 2, 1, .08, -5, -6, .5), verb=.15), Growled_ugh=M_(L(grunt, TROLL('Hurt', 3), 1), L(shovel, 0, -15, -5), verb=.15)),
  death=dict(Falls_into_the_embers=M_(L(man_, 'Death', 1, 2, 0, 0, -6), L(thud, .9, 0, -3), L(flare, 7, 1.0, .9, -6), L(shovel, 1.15, -6, -5), verb=.2), Shovel_clatters=M_(L(man_, 'Death', 2, 1, 0, 0, -7), L(shovel, .8, -3, -6, .6), L(shovel, 1.05, -10, -3), L(dig, 's:02774', 1.0, 0, -4), verb=.2), Scorched_cry=M_(L(man_, 'DeathScream', 1, 1, 0, -3, -7, 1.2), L(whoomp, .6, -6, -5, 1.0), L(dig, 's:00319', 1.15, 0, -4), verb=.2)))

four('hammerer',
  step=dict(Forge_floor_boom=walk(.65, 3, lambda i: [boot(i, 0, 0, -10), low(100, 55, .25, g=-10), H(DROP[3], long=.25, at=.03, g=-10, semi=-7)], hp=80), Apron_and_iron=walk(.65, 3, lambda i: [metal(i, 0, -5, -9), boot(i, 0, 0, -8), low(75, 36, .25, g=-5), chain(.08, -17, -5)]), Grunting_tread=walk(.7, 3, lambda i: [boot(i, 0, 0, -9), low(65, 30, .35, g=-4), H(EFFORT[i % 2], long=.25, at=.05, g=-13, semi=-9)])),
  attack=dict(Hammer_waves=M_(L(whoosh, 2, 0, -8, -7), L(anvil, .2, -2, -6, 3), L(low, 65, 25, .9, .2), L(low, 55, 25, .7, .65, -5), L(dig, STONE, .66, -9, -6, .3), verb=.25, size=1.2, hp=25), Molten_blow=M_(L(grunt, OGRE('Effort'), -4), L(dig, 'f:hammering-anvil-bounce-395863', .3, 0, -5, .7), L(whoomp, .3, -5, -4, .9), L(low, 70, 28, .8, .3, -2), verb=.2, size=1.1, hp=25), Sledge=M_(L(dig, 'f:sledgehammer-hitting-spike-351312', .1, 0, -5, .7), L(dig, 'g:break-rock-hit-01', .1, -4, -5, .5), L(low, 80, 30, .8, .1, -3), L(dig, EFFORT[1], 0, -12, -8, .3), verb=.22, size=1.1, hp=25)),
  hurt=dict(Bull_grunt=M_(L(grunt, OGRE('Hurt', 2), -4), L(ember, 0, .03, -16), verb=.18), Hnnh=M_(L(dig, EFFORT[1], 0, 0, -9, .5), L(punch, 3, 0, -7, -5), verb=.18), Struck_apron=M_(L(grunt, TROLL('Hurt', 1), -6), L(metal, 2, .02, -9, -8), verb=.18)),
  death=dict(Hammer_then_body=M_(L(roar, OGRE('Death', 3), 0, -7, -2, 1.4), L(anvil, .75, -5, -9), L(thud, 1.35, 0, -8), L(low, 60, 25, .9, 1.35, -3), verb=.3, size=1.3, hp=25), Down_on_the_anvil=M_(L(roar, TROLL('Death', 1), 0, -7, 0, 1.3), L(dig, 'f:metal-boom-209772', 1.0, -2, -7, .9), L(thud, 1.0, 0, -7), L(shovel, 1.3, -10, -8), verb=.3, size=1.3, hp=25), Bellows_stop=M_(L(roar, GIANT('Death', 3), 0, -3, 0, 1.6), L(fizz, .6, 1.3, -14, hp=900), L(thud, 1.4, 0, -6), L(anvil, 1.5, -12, -7), verb=.3, size=1.3, hp=25)))

# Neon rooftops

shoe = lambda i, at=0, g=0, k=0: H(M + f'FEETHmn_ShoeConcreteRun_OS_0{1 + i % 5}', long=.25, at=at, g=g, semi=k)
yell = lambda m, i, k, secs=.6, **q: M_(L(man_, 'Hurt', i, m, 0, 0, k, secs), **{**dict(verb=.12), **q})
four('thug',  # "Gang member runs"
  step=dict(Light_trainers=walk(.26, 6, lambda i: [shoe(i, 0, 0, 3)], verb=.1), Scuffing_run=walk(.28, 6, lambda i: [shoe(i, 0, 0, 1), H('s:00053', long=.15, at=.05, g=-11), gear(i, .02, -17, 3)], verb=.1), Jacket_and_chain=walk(.3, 5, lambda i: [boot(i, 0, 0, 1), chain(.03, -16, 7), H('s:00558', long=.2, at=.02, g=-13)], verb=.1)),
  attack=dict(Bat_crack=M_(L(man_, 'Hurt', 3, 1, 0, -11, 0, .25), L(whoosh, 1, .03), L(dig, 'g:break-wood-hit-01', .24, 0, 2, .3), L(punch, 0, .24, -2), verb=.12), Snap_then_hit=M_(L(dig, 'f:fingersnapping-425670', 0, -3, 0, .15), L(whoosh, 3, .2), L(punch, 1, .38, 1), L(dig, 'g:kenney-impact-impact-wood-heavy-004', .38, -6, 0, .2), verb=.12), Aluminium_ping=M_(L(whoosh, 5, 0), L(dig, 'f:metal-pipe-swing-1-421094', .05, -6, 5, .3), L(dig, 'g:kenney-impact-impact-metal-light-002', .26, 0, -3, .4), L(punch, 2, .26, -3), verb=.12)),
  hurt=dict(Yelp=yell(2, 1, 1), Argh=yell(1, 2, 0), Spat_grunt=M_(L(man_, 'Hurt', 3, 2, 0, 0, 0, .5), L(punch, 0, 0, -10), verb=.12)),
  death=dict(Out_cold=M_(L(man_, 'Death', 1, 1, 0, 0, 0), L(dig, 's:02774', .8, 0, 1), L(dig, 'g:kenney-impact-impact-wood-light-001', .9, -10, 0, .2), verb=.15), Whistle_dies=M_(L(man_, 'Death', 2, 2, 0, 0, 1), L(dig, 's:03079', .75), L(dig, 's:01789', .95, -3), L(chain, 1.0, -9, 4), verb=.15), Cry_and_clatter=M_(L(man_, 'DeathScream', 1, 2, 0, -2, 0, 1.0), L(dig, 's:00319', .7), L(dig, 'g:workshop-workshop-wood-on-concrete', .85, -7, 2, .7), verb=.15)))
sound(W, 'thug-bottle', 'effect',
  Bottle_smash=M_(L(T, SMALL[0]), L(dig, M + 'GLASBrk_GlassBottleBreak_OS_01', .14, 0, 0, .8), verb=.12),
  Green_glass=M_(L(whoosh, 4, 0, -10, 2), L(dig, 'f:breaking-a-glass-bottle-212698', .2, 0, 0, .9), L(punch, 2, .2, -8), verb=.12),
  Clink_and_shatter=M_(L(dig, M + 'GLASImpt_GlassBottleDrop_OS_01', 0, -4, 0, .2), L(dig, 's:00113', .12, 0, 0, .8), verb=.12))

rotor = lambda secs, at=0, g=0, k=0, a=2.0, **q: T(M + 'MACHFan_Fan_LOOP_01', a, a + secs, at=at, g=g, semi=k, **{**dict(fi=.08, fo=.2, hp=120), **q})
whine = lambda secs, at=0, g=-9, k=0, a=1.5: T('f:electric-toydrill-417983', a, a + secs, at=at, g=g, semi=k, fi=.08, fo=.2, hp=300)
zap = lambda r, at=0, g=0, k=0, long=.5: H(r, long=long, at=at, g=g, semi=k)
four('drone',  # "slight hum of the rotors and whoosh as it moves"
  step=dict(Rotor_hum_and_whoosh=M_(L(rotor, 1.1, 0, 0, 7), L(whine, 1.1, 0, -14), L(whoosh, 0, .25, -6, -3), verb=.08), Buzzing_quad=M_(lambda: [swell(whine(1.1, 0, -2, 3), .3)], L(rotor, 1.1, 0, -5, 12), L(whoosh, 4, .4, -9), verb=.08), Low_hover=M_(L(rotor, 1.2, 0, 0, 2), L(rotor, 1.2, 0, -5, 9, 5.0), L(whoosh, 2, .2, -8, -6), verb=.08)),
  attack=dict(Zap=M_(L(whine, .3, 0, -10, 6), L(zap, 'g:voltage-hit', .2), L(zap, 'g:voltage-snap-loop', .2, -8, 0, .35), verb=.12), Charge_and_fire=M_(L(zap, 'g:voltage-charge', 0, -7, 2, .45), L(zap, 'g:voltage-ground-hit', .45), L(low, 110, 50, .25, .45, -9), verb=.12), Marks_you=M_(L(zap, 'g:kenney-digital-zap-two-tone', 0, -5, -3, .3), L(zap, 'g:voltage-shield-hit', .24, 0, 3, .4), L(rotor, .5, 0, -12, 10), verb=.12)),
  hurt=dict(Sparks_and_wobble=M_(L(zap, 'g:voltage-hit', 0, -3, 5, .3), L(dig, CLANG[2], 0, -9, 7, .2), L(rotor, .3, .08, -5, 4), verb=.1), Casing_cracks=M_(L(dig, 'g:kenney-impact-impact-metal-light-003', 0, 0, 2, .2), L(snap, 2, 0, -10, 7), L(whine, .35, .06, -7, -4), verb=.1), Glitch=M_(L(dig, 'f:glitchy-robot-401756', 0, -2, 0, .35), L(dig, CLANG[4], 0, -8, 5, .2), verb=.1)),
  death=dict(Stalls_and_crashes=M_(*[L(rotor, .18, .16 * i, -i, 7 - 4 * i) for i in range(5)], L(dig, DROP[1], .85, 0, 3, .5), L(dig, 'g:break-glass-hit-01', .86, -9, 0, .4), L(zap, 'g:voltage-power-down', .7, -9, 0, .8), verb=.12), Burns_out=M_(L(zap, 'g:voltage-death-boom', 0, 0, 0, .9), L(dig, DROP[2], .45, -4, 2, .5), L(fizz, .5, .8, -14, hp=2500), verb=.12), Power_down_clatter=M_(L(zap, 'g:voltage-power-down', 0, -2, -2, .9), L(whine, .7, 0, -11, -9), L(dig, 'g:workshop-workshop-metal-clatter', .75, 0, 3, .7), verb=.12)))

tread = lambda k: (lambda i: [boot(i, 0, 0, k), low(80, 40, .18, g=-8), H(M + f'CLOTHMvmt_ClothingMovement_OS_0{1 + i % 4}', long=.3, at=.04, g=-13)])
four('bouncer',
  step=dict(Slow_heavy_shoes=walk(.6, 3, tread(-6)), Leather_and_creak=walk(.6, 3, lambda i: [boot(i, 0, 0, -7), H('s:00273', long=.25, at=.05, g=-9), low(75, 38, .18, g=-8)]), Rooftop_stomp=walk(.55, 3, lambda i: [H(M + f'FEETHmn_ShoeMetalWalk_OS_0{1 + i % 5}', long=.3, semi=-8), low(70, 34, .25, g=-5)])),
  attack=dict(Grab_and_heave=M_(L(dig, 's:00558', 0, -5, -3, .3), L(punch, 0, 0, -8, -4), L(dig, EFFORT[1], .2, -2, -7, .5), L(whoosh, 1, .42, 0, -7), verb=.12), Heave_you_over=M_(L(grunt, OGRE('Effort'), -1), L(gear, 2, .1, -7, -3), L(whoosh, 2, .35, -2, -9), verb=.12), Straight_right=M_(L(dig, EFFORT[0], 0, -8, -8, .3), L(whoosh, 4, .06, -7, -4), L(dig, M + 'FGHTImpt_PunchHardest_OS_01', .22, 0, -4, .5), L(low, 90, 40, .25, .22, -7), verb=.12)),
  hurt=dict(Barely_bothered=M_(L(man, 'Hurt', 3, 1, semi=-7, lp=3500), verb=.1), Big_oof=M_(L(man, 'Hurt', 1, 2, semi=-6), L(punch, 2, 0, -9, -4), verb=.1), Annoyed=M_(L(grunt, TROLL('Hurt', 2), 0), L(gear, 0, 0, -14, -3), verb=.1)),
  death=dict(Big_man_down=M_(L(man_, 'Death', 1, 2, 0, 0, -6), L(thud, 1.0, 1, -5), L(low, 65, 28, .7, 1.0, -4), L(gear, 2, 1.05, -9), verb=.15, hp=28), Knees_then_face=M_(L(man_, 'Death', 2, 1, 0, 0, -7), L(dig, 's:03079', .75, -4, -5), L(dig, 's:01822', 1.3, 0, -5), L(low, 60, 28, .7, 1.3, -4), verb=.15, hp=28), Grunt_and_timber=M_(L(roar, TROLL('Death', 2), 0, -1, -2, 1.2), L(dig, 's:00319', .95, 0, -7), L(dig, DROP[3], .97, -14, -8, .5), verb=.15, hp=28)))
