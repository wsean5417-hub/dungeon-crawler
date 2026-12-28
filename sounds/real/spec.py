"""Every realistic sound and its versions. Sound ids are those of ../catalog.ts. Times are seconds into the recording."""
from mix import settle, T, low, mix, moved, add, raw, passes, pitch, fade, wet, db, RATE
import numpy as np

# How loud each kind is next to the others, 8 dB above the game's own levels so a listening page is loud enough.
LEVEL = dict(step=-22, menu=-20, quiet=-20, effect=-14, hit=-16, warn=-14, shot=-15, big=-10, gun=-12, blast=-10, sting=-14, bed=-21, music=-17)
SOUNDS = []

def sound(section, id, kind, **versions):
    """Names use _ for a space."""
    SOUNDS.append(dict(section=section, id=id, kind=kind, versions={k.replace('_', ' '): v for k, v in versions.items()}))

def row(every, *steps):
    """Several different steps one after another, the way they come in the game."""
    return [l for i, s in enumerate(steps) for l in moved(s, i * every)]

M = 'm:'
SLIME = [M + f'GORESqsh_BloodSquishSlimy_OS_0{i}' for i in (1, 2, 3, 4)]
BONES = [M + f'GOREBone_BonesBreaking_OS_0{i}' for i in (1, 2, 3)]
CLANG = [M + f'METLImpt_MetalHitSurface_OS_0{i}' for i in (1, 2, 3, 4, 5)]
DROP = [M + f'METLImpt_MetalObjDrop_OS_0{i}' for i in (1, 2, 3, 4)]
SHOE = [M + f'FEETHmn_ShoeMetalWalk_OS_0{i}' for i in (1, 2, 3, 4, 5)]
GEAR = [M + f'CLOTHMvmt_MovementWithGear_OS_0{i}' for i in (1, 2, 3, 4)]
HURT = {(m, i): M + f'VOXMale_Male0{m}Hurt_OS_0{i}' for m in (1, 2) for i in (1, 2, 3)}
EXPLODE = 'f:close-fireball-explosion-with-rolling-echo-251759'
DEEP = 'f:deep-explosion-258195'
SHARP = 'f:sharp-explosion-weird-natural-reverb-336009'
CRACKLE = 'f:crackling-fire-419223'; DRY = 'f:fire-wood-crackle-dry-418274'; CAMP = 'f:campfire-400900'
PUDDLE = 'f:running-through-a-puddle-249930'; SPLASH = 'f:big-splash-316744'; BUCKET = 'f:water-splash-emptying-a-bucket-415668'

# You

bare = [(.515, .755), (.965, 1.225), (1.485, 1.765), (1.97, 2.28), (2.525, 2.79)]
heel = [(.265, .48), (.74, .975), (.265, .48), (.74, .975), (.265, .48)]
sound('you', 'step', 'step',
  Bare_feet_on_metal=lambda: mix(*row(.27, *[[T('s:00773', a, b, lp=4200), T(SHOE[i], 0, .25, g=-16, semi=5, hp=300)] for i, (a, b) in enumerate(bare)]), verb=.18),
  Soft_pitter_patter=lambda: mix(*row(.2, *[[T('s:00773', a, b, lp=2200, semi=1, g=-i % 2 * 3)] for i, (a, b) in enumerate(bare)]), verb=.08),
  Heavier_bare_steps=lambda: mix(*row(.3, *[[T('s:03986', a, b, lp=3500), low(120, 70, .12, g=-8), T(CLANG[0], 0, .2, g=-20, lp=1500)] for a, b in heel]), verb=.18))
sound('you', 'sword-hit', 'effect',
  Deep_slice=lambda: mix(T('f:knife-stab-411743', .13, .7), T(SLIME[0], 0, .8, at=.05, g=-2), T('s:00180', .08, .4, g=-10)),
  Wet_chop=lambda: mix(T(M + 'FGHTImpt_PunchHarder_OS_01', 0, .3, g=-3), T(SLIME[1], .06, .7, at=.02), T(BONES[0], .04, .4, at=.03, g=-6)),
  Quick_cut=lambda: mix(T('s:00162', .03, .5, g=-6), T(SLIME[1], 1.96, 2.19), T('f:knife-stab-411743', .13, .5, g=-2)))
sound('you', 'sword-hit-trooper', 'effect',
  Armour_crunch=lambda: mix(T(DROP[0], 0, .4), T('s:03462', .6, 1.0, at=.01, g=-8, lp=5000), T(BONES[1], 0, .5, at=.03, g=-5), T(M + 'FGHTImpt_PunchHarder_OS_02', g=-4)),
  Blade_through_metal=lambda: mix(T('g:fantasy-metal-01', .03, .4), T(CLANG[4], 0, .42, at=.01, g=-3), T(SLIME[0], 0, .5, at=.09, g=-8), T(M + 'FGHTImpt_Kick_OS_01', g=-5)),
  Dented_plate=lambda: mix(T('g:kenney-impact-impact-plate-heavy-000', 0, .4), T(BONES[2], 0, .5, at=.02, g=-3), T('g:fantasy-metal-01', .03, .4, g=-9)))
sound('you', 'gun-shot', 'shot',
  _45_pistol=lambda: settle(mix(T('w:A_42', .935, 2.1, fo=.6, sat=.6), low(150, 60, .16, g=-15), hp=70, verb=.16, size=.9), .16),
  _9mm_pistol=lambda: settle(mix(T('w:F_46', .46, 1.6, fo=.6, sat=.6), low(170, 75, .12, g=-17), hp=80, verb=.14, size=.8), .13),
  _9mm_indoors=lambda: settle(mix(T('w:F_46', .46, 1.3, fo=.5, sat=.8), T('w:X_4', .87, .98, at=.1, g=-24), low(150, 65, .16, g=-15), hp=70, verb=.42, size=1.3), .28))
wood = 'f:wood-breaking-109359'
sound('you', 'gun-cover', 'effect',
  Thunk_and_splinters=lambda: mix(T('s:00196', .83, 1.35), T(M + 'FGHTImpt_PunchHarder_OS_02', 0, .18, g=-3), T(wood, .32, .36, at=.05, g=-10), T(wood, .78, .81, at=.12, g=-14)),
  Crate_cracks=lambda: mix(T('s:00158', .06, .46), T(wood, 1.04, 1.32, g=-3), low(160, 80, .12, g=-5)),
  Dull_and_dead=lambda: mix(T('s:00607', .49, .9, lp=2500), low(190, 90, .1, g=-2), T(wood, 0, .08, at=.02, g=-9), verb=.05))
sound('you', 'reload', 'effect',
  Full_reload=lambda: mix(T('w:A_5', .18, .5, g=-2), T('w:A_4', .89, 1.0, at=.42), T('w:A_17', .89, 1.05, at=.82, g=1), verb=.08),
  Quick_reload=lambda: mix(T('w:X_5', 1.34, 1.45, g=-4), T('w:X_4', .86, 1.0, at=.24), T('w:X_17', 1.14, 1.3, at=.5, g=1), verb=.08),
  Magazine_and_slide_pull=lambda: mix(T('w:A_4', 2.95, 3.06, g=-1), T('w:X_21', .67, .86, at=.35), verb=.08))
sound('you', 'defend', 'effect',
  Short_huh=lambda: mix(T(M + 'VOXEfrt_Male02Effort_OS_01', semi=-2), T(GEAR[1], .05, .3, g=-14), verb=.08),
  Braced_grunt=lambda: mix(T(M + 'VOXEfrt_Male01Effort_OS_01', semi=-3), T(GEAR[0], .03, .4, g=-13), verb=.08),
  Sharp_breath_in=lambda: mix(T('f:male-gasp-3-344416', .15, .48), T(GEAR[1], .05, .4, at=.12, g=-10), T(M + 'VOXEfrt_Male01Effort_OS_01', at=.3, g=-6, semi=-3), verb=.08))
sound('you', 'block', 'effect',
  Ooaah_and_thump=lambda: mix(T(HURT[1, 1], semi=-2, at=.05), T(M + 'FGHTImpt_PunchHarder_OS_02', g=-3), verb=.1),
  Through_the_teeth=lambda: mix(T(HURT[2, 3], semi=-2, at=.04), T(M + 'FGHTImpt_Kick_OS_03', g=-4), T(GEAR[0], 0, .4, g=-14), verb=.1),
  Shrugged_off=lambda: mix(T(HURT[2, 1], semi=-3, at=.05, lp=4000), T(M + 'FGHTImpt_PunchHarder_OS_01', 0, .3, g=-6, lp=2500), verb=.1))
sound('you', 'aim', 'quiet',
  Hammer_cocked=lambda: mix(T('w:A_29', .48, .74), verb=.05),
  Safety_off=lambda: mix(T('w:A_31', 1.16, 1.24), verb=.05),
  Tiny_tick=lambda: mix(T('w:A_19', .69, .75, lp=6000), verb=.05))
ring = lambda f, d, g, at=0: raw(np.sin(2 * np.pi * f * np.arange(int(d * RATE)) / RATE) * np.minimum(1, np.arange(int(d * RATE)) / RATE / .15) * np.exp(-np.arange(int(d * RATE)) / RATE / (d * .35)), at, g)
sound('you', 'shove-wall', 'effect',
  Slam_and_ears_ringing=lambda: mix(T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .4), T(CLANG[0], 0, .4, g=-4), ring(3150, .9, -21, .08), ring(3190, .9, -25, .08)),
  Skull_against_steel=lambda: mix(T(M + 'GOREBone_SkullCracking_OS_01', 0, .5, g=-3), T(DROP[3], 0, .9, g=-3, lp=2500), low(110, 55, .25), ring(2600, .8, -24, .1)),
  Thud_and_groan=lambda: mix(T('s:00319', .155, .74, lp=3000), T(CLANG[3], 0, .5, g=-10), T('g:zombies-zombie-13', .05, .52, at=.3, g=-9, lp=2500)))
sound('you', 'hurt', 'effect',
  Deep_oof=lambda: mix(T(HURT[1, 3], semi=-3), verb=.06),
  Gruff_uhh=lambda: mix(T(HURT[2, 2], semi=-3.5), verb=.06),
  Punched_out_breath=lambda: mix(T('g:exertion-slight-scream-01', .08, .34, semi=-2), T(M + 'FGHTImpt_PunchHarder_OS_02', g=-9, lp=900), verb=.06))
sound('you', 'down', 'big',
  Choked_scream_and_collapse=lambda: mix(T(M + 'VOXMale_Male01Death_OS_02', 0, 1.2, semi=-1.5), T(SLIME[2], .03, 1.1, at=.1, g=-9), T('s:01822', 2.41, 3.0, at=1.15, g=2, lp=2500), T(GEAR[0], 0, .5, at=1.2, g=-14)),
  Last_breath_and_thud=lambda: mix(T(M + 'VOXMale_Male02Death_OS_02', 0, 1.1, semi=-2), T(SLIME[0], 0, .9, g=-7), T('s:00319', .155, .74, at=1.05, lp=2500), low(90, 45, .3, at=1.08, g=-3)),
  Quick_and_brutal=lambda: mix(T('f:knife-stab-411743', .13, .7, g=-3), T(M + 'VOXMale_Male01Death_OS_01', 0, .87, at=.06, semi=-2), T(BONES[0], .04, .45, at=.7, g=-8), T('s:02774', 0, .38, at=.78, g=2), T(SLIME[3], 2.5, 3.6, at=.85, g=-12)))
sound('you', 'catch-fire', 'effect',
  Deep_whoomph=lambda: mix(T(EXPLODE, .025, .9, lp=900, fi=.06, fo=.5), T(CRACKLE, 1, 2.4, g=-9, hp=700, fi=.2, fo=.6)),
  Torch_lights_up=lambda: mix(T('f:torch-ignite-flame-on-soft-386385', 0, .7, semi=-3, fo=.4), low(110, 50, .4, g=-5, fi=.05), T(DRY, .22, .6, at=.15, g=-8), T(CRACKLE, 4, 5.3, at=.1, g=-12, hp=700, fi=.1, fo=.6)),
  Rush_of_flame=lambda: mix(T('f:air-explosion-401609', .03, .9, semi=-7, lp=1800, fi=.09, fo=.6), T(CAMP, 5, 6.3, at=.1, g=-9, fi=.15, fo=.6)))
sound('you', 'burn', 'effect',
  Fire_spits=lambda: mix(T(DRY, .22, .6), T(DRY, 2.03, 2.45, at=.2, g=-3), T(CRACKLE, 2, 2.8, g=-10, fi=.05, fo=.4), verb=.05),
  Searing_skin=lambda: mix(T('f:coffee-machine-steam-153290', 1, 1.7, g=-9, lp=7000, fi=.03, fo=.5), T(DRY, .22, .6, g=-1), T(CRACKLE, 7, 7.8, g=-8, fi=.04, fo=.4), verb=.05),
  Crackle_and_wince=lambda: mix(T(CAMP, 9, 9.8, fi=.03, fo=.4, hp=500), T(DRY, 2.03, 2.45, at=.05, g=-3), T(HURT[2, 3], at=.12, semi=-3, g=-6), verb=.05))
hiss = lambda a, b, at, g, **k: T('f:depressurization-of-the-brakes-of-a-train-140036', a, b, at=at, g=g, **k)
sound('you', 'heal', 'effect',
  Stab_and_release=lambda: mix(T('f:knife-stab-411743', .13, .3, semi=5, g=-3), T('w:A_19', .69, .75, g=-4, at=.02), hiss(.4, 1.0, .14, -7, hp=2500, fi=.02, fo=.4), T('w:A_31', 1.16, 1.24, at=.72, g=-8), verb=.05),
  Auto_injector=lambda: mix(T('w:X_17', 1.14, 1.25), hiss(.4, .75, .06, -5, hp=1500, fi=.01, fo=.25), T('f:male-gasp-3-344416', .15, .48, at=.35, g=-9), verb=.05),
  Needle_and_gasp=lambda: mix(T('w:A_31', 1.16, 1.24, g=-5), T(SLIME[1], 1.96, 2.1, at=.05, g=-7, semi=4), hiss(1, 1.5, .14, -9, hp=3000, fi=.05, fo=.3), T('f:man-gasp-of-breath-401333', .08, .6, at=.5, g=-7), verb=.05))

# Enemies

tick = lambda i, k, g=0: T('f:dog-walking-on-laminate-260808', *[(.245, .36), (1.02, 1.15), (1.53, 1.615), (4.04, 4.075), (4.46, 4.485)][i % 5], g=g, semi=k)
sound('enemies', 'crawler-step', 'step',
  Claws_on_metal=lambda: mix(*row(.13, *[[tick(i, 2 - i % 3), T(CLANG[1], 0, .12, g=-20, semi=9)] for i in range(9)]), verb=.2),
  Heavy_claws=lambda: mix(*row(.2, *[[tick(i, -4), T('f:dog-walking-on-laminate-260808', 1.02, 1.15, at=.06, g=-5, semi=-2), low(140, 80, .07, g=-9)] for i in range(6)]), verb=.2),
  Slow_scuttle=lambda: mix(*row(.32, *[[tick(i, 0), T('f:dog-walking-on-laminate-260808', 1.53, 1.615, at=.05, g=-4, semi=3), T('f:dog-walking-on-laminate-260808', .245, .36, at=.1, g=-2, semi=-1)] for i in range(4)]), verb=.2))
sound('enemies', 'bite', 'effect',
  Jaws_snap_shut=lambda: mix(T('f:dog-snarl-341090', 4.1, 4.45, fi=.05, g=-3), T(BONES[0], .04, .3, at=.28), T('g:props-slam-05', .01, .23, at=.28, g=-3), T(SLIME[1], .06, .5, at=.31, g=-6)),
  Wet_chomp=lambda: mix(T('g:creature-eat-01', 0, .44, semi=-4), T(SLIME[3], 4.6, 4.8, at=.04), T('g:creature-eat-03', .02, .14, at=.02, g=-5), T(M + 'FGHTImpt_PunchHarder_OS_02', g=-7)),
  Insect_lunge=lambda: mix(T('g:creature-bug-04', .04, .31, semi=-5), T('f:knife-stab-411743', .13, .5, at=.17, g=-1), T('g:creature-bug-02', .03, .3, at=.22, g=-7, semi=-3)),
  Tearing_bite=lambda: mix(T('g:zombies-zombie-9', .06, .5, semi=3, g=-3), T(SLIME[0], 0, .9, at=.16), T(BONES[2], 0, .5, at=.2, g=-5)))
sound('enemies', 'crawler-hurt', 'effect',
  Shrill_screech=lambda: mix(T('g:creature-scream-01', .02, .5, semi=-3, fo=.2), T(SLIME[3], 4.6, 4.8, g=-7)),
  Angry_hiss=lambda: mix(T('f:hiss3-343928', .03, .6, semi=-2, fo=.3), T('g:creature-monster-03', .07, .37, g=-8), T(M + 'FGHTImpt_PunchHarder_OS_02', g=-6)),
  Piggy_squeal=lambda: mix(T(M + 'ANMLFarm_PigSqueal_OS_01', 0, .5, semi=3, fo=.2), T(SLIME[1], 1.96, 2.19, g=-6)),
  Shell_cracks=lambda: mix(T(BONES[1], 0, .5), T('g:creature-bug-04', .04, .31, at=.06, semi=-7, g=-3), T('g:creature-spit-02', .05, .5, at=.1, g=-8, semi=-4)))
sound('enemies', 'crawler-death', 'effect',
  Big_splat=lambda: mix(T(SLIME[0], 0, 1.1), T(M + 'FGHTImpt_PunchHarder_OS_01', 0, .3, g=-3, lp=1800), low(130, 60, .15, g=-6)),
  Burst_and_drip=lambda: mix(T(SLIME[3], 2.5, 3.5), T(BONES[0], .04, .45, g=-7), T('s:08102', .08, .8, at=.05, g=-8), T(SLIME[3], 4.6, 4.8, at=.8, g=-13)),
  Squeal_then_splat=lambda: mix(T('g:creature-scream-02', .02, .4, semi=-2, g=-4, fo=.08), T(SLIME[1], .06, 1.2, at=.3), T(M + 'FGHTImpt_Kick_OS_01', at=.3, g=-3)))
boot = lambda i, k=0, g=0: [T(SHOE[i % 5], 0, .3, semi=k), T(GEAR[(1, 0, 3, 2, 1)[i % 5]], .05, .35, at=.03, g=-13 + g, hp=800), T('s:01138', *[(.925, 1.14), (1.92, 2.125), (2.95, 3.12)][i % 3], g=-3)]
sound('enemies', 'trooper-step', 'step',
  Storm_trooper=lambda: mix(*row(.42, *[boot(i) + [T('g:props-slam-05', .01, .15, at=.02, g=-15)] for i in range(4)]), verb=.2),
  Heavy_march=lambda: mix(*row(.48, *[boot(i, -4) + [low(100, 55, .14, g=-4), T(CLANG[0], 0, .3, g=-12)] for i in range(4)]), verb=.25, size=.8),
  Plates_rattling=lambda: mix(*row(.42, *[boot(i, 0, 7) + [T('g:fantasy-chain-02', 0, .25, at=.05, g=-16, lp=6000)] for i in range(4)]), verb=.18))
helmet = lambda layers, tone=1, **k: mix(raw(robot(passes(add(layers), lp=3400, hp=380, order=3), tone)), **{**dict(verb=.1, size=.25, bright=3000), **k})
def robot(x, amount):
    """A cheap radio in a helmet: a touch of buzz, small metal echoes, then a click as the channel closes."""
    t = np.arange(len(x)) / RATE; y = np.tanh(x / np.abs(x).max() * 2.5)
    y = y * (1 - .35 * amount + .35 * amount * np.sign(np.sin(2 * np.pi * 70 * t)))
    for ms, g in ((4.1, .5), (7.3, .35), (11.9, .2)):
        d = int(ms * RATE / 1000); y[d:] += g * amount * y[:-d]
    n = int(.07 * RATE); noise = np.random.default_rng(3).standard_normal(n) * .12
    return np.concatenate([y, passes(noise, lp=4000, hp=900)])
sound('enemies', 'trooper-hurt', 'effect',
  Oof_in_a_helmet=lambda: helmet([T(HURT[1, 3], semi=-2)], .6),
  More_robotic=lambda: helmet([T(HURT[2, 3], semi=-1)], 1.5),
  Muffled_grunt=lambda: mix(T(HURT[1, 1], semi=-3, lp=1100), T(CLANG[4], 0, .3, g=-15), verb=.2, size=.2, bright=1500))
sound('enemies', 'trooper-death', 'effect',
  Cry_and_collapse=lambda: mix((0, helmet([T(M + 'VOXMale_Male02Death_OS_01', 0, .8)], .4)), T('s:00319', .155, .74, at=.72, g=1, lp=3000), T(GEAR[2], 0, .6, at=.75, g=-6), T(DROP[0], 0, .4, at=.76, g=-9)),
  Long_groan=lambda: mix((0, helmet([T(M + 'VOXMale_Male02Death_OS_02', 0, 1.05, semi=-1)], .3)), T('s:01822', 2.41, 3.0, at=.95, g=1), T(DROP[2], 0, .5, at=1.0, g=-9)),
  Scream_no_helmet=lambda: mix(T(M + 'VOXMale_Male01Death_OS_01', 0, .87), T('s:02774', 0, .38, at=.8, g=1), T(GEAR[0], 0, .6, at=.8, g=-8)))
grumble = lambda ref, at, k, g=0, **q: T(ref, at=at, semi=k, g=g, lp=1800, **q)
joint = lambda i, at, g=-9: T(GEAR[i], 0, .5, at=at, g=g, semi=-7, lp=2500)
sound('enemies', 'idle-brute', 'quiet',
  Slow_heavy_mutter=lambda: mix(grumble('g:zombies-zombie-2', 0, -4), joint(0, .15), grumble('g:zombies-zombie-5', 1.3, -4, -2), joint(2, 1.45), grumble('g:zombies-zombie-13', 2.5, -6, -1), joint(3, 2.7)),
  Grunt_with_every_move=lambda: mix(joint(0, 0, -4), grumble('g:creature-grunt-02', .12, -2), joint(1, 1.2, -4), grumble('g:creature-grunt-01', 1.3, -2), joint(2, 2.5, -4), grumble('g:creature-troll-01', 2.6, -2)),
  Big_animal_breathing=lambda: mix(T('f:cow-breath-multiple-233137', .28, .9, semi=-6), joint(3, .5, -10), T('f:growl-261149', 2.3, 3.6, at=1.3, semi=-5, g=-3), joint(1, 1.9, -10)))
sound('enemies', 'brute-step', 'big',
  Shakes_the_room=lambda: mix(*row(.75, *[[low(75, 32, .6), T('s:07208', 0, .38, semi=-5, lp=500), T('f:stone-dropping-onto-ground-369981', .4, .6, g=-6), T(DROP[3], 0, .6, g=-15, lp=1200)] for _ in range(3)]), hp=25, verb=.25, size=.9, bright=1500),
  Deep_boom=lambda: mix(*row(.8, *[[low(60, 28, .75), T('g:kenney-impact-impact-soft-heavy-000', 0, .3, semi=-7), T(DEEP, 0, .7, g=-6, lp=300, fo=.5), T('s:07208', 0, .38, semi=-3, g=2), T('f:stone-dropping-onto-ground-369981', .4, .6, g=-3, semi=-3)] for _ in range(3)]), hp=22, verb=.2, size=1, bright=1000),
  Metal_floor_groans=lambda: mix(*row(.75, *[[low(80, 35, .5), T(SHOE[i], 0, .5, semi=-12, lp=1500), T(DROP[3], 0, 1.0, g=-9, semi=-7, lp=900)] for i in range(3)]), hp=25, verb=.3, size=.9, bright=1800))
sound('enemies', 'brute-windup', 'warn',
  Straining_lift=lambda: mix(T(M + 'CREAHmn_OgreEffort_OS_01', 0, .6, semi=-5), joint(0, .1), joint(2, .5)),
  Deep_heave=lambda: mix(T(M + 'CREAHmn_GiantEffort_OS_01', 0, 1.3), T(M + 'CREAHmn_OgreEffort_OS_01', 0, .6, semi=-8, g=-6, at=.1), fo=.4),
  Growl_that_builds=lambda: mix(T('f:growl-261149', 2.35, 3.5, semi=-4, fi=.4), T(M + 'CREAHmn_OgreEffort_OS_01', 0, .6, semi=-4, at=.75, g=-1), joint(3, .3)))
sound('enemies', 'brute-smash', 'big',
  Massive_metal_slam=lambda: mix(T(M + 'DOORMetl_HatchClose_OS_01', .09, 1.2, semi=-6), low(85, 30, .8), T(CLANG[0], 0, .4, semi=-5, g=-2), T('g:kenney-scifi-explosion-crunch-000', 0, .8, g=-8), sat=1, hp=25, verb=.3, size=1.1),
  Floor_caves_in=lambda: mix(T('f:metal-boom-209772', .04, .9, semi=-5), low(70, 28, .9), T('f:rock-drop-381155', 0, 1.5, g=-9), T(DROP[3], 0, 1.2, g=-5, semi=-5), sat=1, hp=25, verb=.25, size=1),
  Short_brutal_hit=lambda: mix(T(M + 'FGHTImpt_PunchHardest_OS_01', .05, .4, semi=-5), T('s:09226', .27, .9, semi=-5), low(95, 32, .5), sat=2, hp=25, verb=.15))
sound('enemies', 'brute-charge', 'big',
  Aaarrrhhh=lambda: mix(T(M + 'CREAHmn_OgreDeathScream_OS_01', 0, 1.6, semi=-1, fo=.3), *row(.3, *[[low(70, 32, .28, at=.1, g=-7)] for _ in range(5)]), verb=.2, size=.9),
  Huge_roar=lambda: mix(T('f:dino-hiss-dragon-roar-320345', 2.92, 4.7, fi=.05, fo=.4, semi=-2), T(M + 'CREAHmn_OgreDeathScream_OS_01', 0, 1.6, semi=-5, g=-3, fo=.4), verb=.2, size=.9),
  More_human_battle_cry=lambda: mix(T(M + 'VOXMale_Male01DeathScream_OS_01', 0, 1.6, semi=-7, fo=.4), T(M + 'CREAHmn_OgreHurt_OS_01', 0, .7, semi=-6, g=-6), *row(.3, *[[low(70, 32, .28, at=.1, g=-8)] for _ in range(5)]), verb=.2, size=.9))
sound('enemies', 'brute-hurt', 'effect',
  Real_deep_grunt=lambda: mix(T(M + 'CREAHmn_OgreHurt_OS_02', 0, .65, semi=-5)),
  Annoyed_ugh=lambda: mix(T(M + 'CREAHmn_OgreHurt_OS_03', 0, .6, semi=-4), T(M + 'FGHTImpt_PunchHarder_OS_02', semi=-3, g=-6)),
  Giant=lambda: mix(T(M + 'CREAHmn_GiantHurt_OS_01', 0, 1.1, fo=.3), T(M + 'CREAHmn_OgreHurt_OS_01', 0, .65, semi=-7, g=-5)))
fall = lambda at, g=0: [low(65, 26, 1, at=at, g=g), T('s:00319', .155, .74, semi=-7, at=at, g=g - 1), T(DROP[3], 0, 1.2, semi=-7, at=at, g=g - 7), T('f:rock-drop-381155', 0, 1, at=at + .05, g=g - 14)]
sound('enemies', 'brute-death', 'big',
  Timber=lambda: mix(T(M + 'CREAHmn_OgreDeath_OS_01', 0, 1.6, semi=-5, g=-5), T('s:02388', .4, 1.9, semi=-7, g=-13, at=.2, lp=1500), *fall(1.55), hp=22, verb=.25, size=1),
  Knees_then_body=lambda: mix(T(M + 'CREAHmn_GiantDeath_OS_01', 0, 2, g=-5, fo=.5), low(70, 40, .3, at=.75, g=-6), T('s:08063', 0, .36, at=.75, g=-5, semi=-4), *fall(1.7), hp=22, verb=.25, size=1),
  Slow_sigh_and_crash=lambda: mix(T('f:growl-261149', 0, 1.8, semi=-5, g=-6, fo=.6), joint(0, .7), joint(2, 1.1), *fall(1.6), T(CLANG[1], 0, .8, at=1.62, g=-13, semi=-7), hp=22, verb=.25, size=1))
sound('enemies', 'stunned', 'quiet',
  Ears_ringing=lambda: mix(ring(3150, 1.3, -6), ring(3190, 1.3, -9), T('g:zombies-zombie-13', .05, .52, at=.1, g=0, lp=2000), T(GEAR[0], 0, .6, at=.3, g=-8)),
  Groggy_groan=lambda: mix(T('g:zombies-zombie-17', .07, 1.3, semi=1, lp=2200, fo=.3), ring(2600, 1.1, -16)),
  Staggering=lambda: mix(T('s:03079', .03, .29, g=-3), T('s:01789', .19, .5, at=.38, g=-6), T('g:creature-grunt-01', .07, .66, at=.15, g=-1), T(GEAR[2], 0, .7, at=.2, g=-6), ring(3150, 1, -19)))

# Barrels and floor

sound('floor', 'barrel-hit', 'effect',
  Bright_ting=lambda: mix(T(CLANG[1], 0, .9), verb=.15),
  Hollow_drum=lambda: mix(T('g:kenney-impact-impact-bell-heavy-000', 0, .9, semi=-2), T(CLANG[4], 0, .4, g=-4), verb=.15),
  Bullet_ping=lambda: mix(T(CLANG[3], 0, .9, semi=4), T(DROP[1], 0, .4, g=-7), verb=.15))
def boom(k=0):
    return [T(EXPLODE, .02, 1.6, fo=.8, semi=k, sat=1.5), low(80, 28, 1, g=-3), T('w:A_42', .935, 1.2, g=-7, sat=2)]
sound('floor', 'blast-fire', 'big',
  Fireball=lambda: mix(*boom(), T(CRACKLE, 3, 6, at=.35, g=-1, hp=400, fi=.4, fo=1.2), T(DRY, .22, .6, at=.9, g=-4), T(DRY, 2.03, 2.45, at=1.6, g=-5), sat=1, hp=25, size=1.2),
  Deep_and_heavy=lambda: mix(T(DEEP, 0, 1.3, fo=.9), T(SHARP, .02, .6, g=-2, semi=-3), low(65, 27, .8, g=-3), T(CAMP, 6, 9, at=.4, g=-1, fi=.4, fo=1.2), sat=2, hp=22, size=1.3),
  Barrel_tears_open=lambda: mix(*boom(-3), T(CLANG[3], 0, 1, at=.03, g=-8, semi=-5), T(DROP[2], 0, .6, at=.75, g=-8), T(DROP[1], 0, .4, at=1.15, g=-11), T(CRACKLE, 8, 11, at=.4, g=-1, hp=400, fi=.4, fo=1.2), sat=1, hp=25, size=1.2))
ice = lambda at, g=0: [T('s:00077', .04, 1.8, at=at, g=g - 6, fo=.6), T('s:00082', 2.14, 2.9, at=at + .25, g=g - 4), T('s:03107', 1.35, 2.4, at=at + .6, g=g - 5, semi=3), T('s:00216', 1, 2.3, at=at + .9, g=g - 9, semi=5, fo=.8)]
sound('floor', 'blast-ice', 'big',
  Blast_then_freeze=lambda: mix(*boom(2), *ice(.4, 5), hp=25, size=1),
  Cold_burst=lambda: mix(T(SHARP, .02, .6), hiss(.1, 1.6, .02, -4, fi=.005, fo=1.1), low(90, 35, .6, g=-2), *ice(.45, 5), hp=25, size=1),
  Shattering_ice=lambda: mix(*boom(0), T('f:glass-smash-244238', 0, 1.6, at=.15, g=-4, fo=.6), *ice(.6, 4), hp=25, size=1))
sound('floor', 'blast-water', 'big',
  Burst_and_rush=lambda: mix(*boom(0), T(SPLASH, .01, 1.5, at=.12, g=1), T(BUCKET, .15, 2.6, at=.4, g=2, fi=.3, fo=1.4), hp=25, size=1),
  Mostly_water=lambda: mix(T(SHARP, .02, .5, g=-2, lp=1500), low(85, 32, .6, g=-1), T(SPLASH, .01, 1.5, at=.03, semi=-4, g=2), T(M + 'WATRPlmb_FaucetWaterRun_LOOP_01', 2, 4.4, at=.5, g=-2, fi=.5, fo=1.4, semi=-3), hp=25, size=1),
  Wave_across_the_floor=lambda: mix(*boom(-2), T(SPLASH, .01, 1.5, at=.15, g=1, semi=-3), T('f:splashing-bath-256316', 3, 6, at=.4, g=1, fi=.4, fo=1.5, semi=-3), hp=25, size=1))
def looped(ref, a, seconds, layers=(), **k):
    """Joins a stretch of recording to its own start so it can repeat without a gap."""
    n = int(seconds * RATE); over = int(1.2 * RATE)
    _, x = T(ref, a, a + seconds + 1.2, fi=0, fo=0, **k); x = x[:n + over]
    w = np.sin(np.linspace(0, np.pi / 2, over)); y = x[:n].copy(); y[:over] = y[:over] * w + x[n:n + over] * w[::-1]
    for at, l in layers: y[int(at * RATE):int(at * RATE) + len(l)] += l
    return y
sound('floor', 'fire', 'bed',
  Gentle_crackle=lambda: looped(CRACKLE, 1, 12, hp=350),
  Small_campfire=lambda: looped(CAMP, 3, 14, hp=250, lp=7000),
  Quiet_embers=lambda: looped(CRACKLE, 1, 12, [T(DRY, .22, .6, at=1.5, g=-6), T(DRY, 2.03, 2.45, at=5, g=-7), T(DRY, 2.95, 3.06, at=8.2, g=-6), T(DRY, 2.7, 2.76, at=10.1, g=-5)], hp=900, g=-9))
steam = 'f:coffee-machine-steam-153290'
sound('floor', 'fire-out', 'effect',
  Bucket_of_water=lambda: mix(T(BUCKET, .15, .9, g=-4, fo=.4), T(steam, .3, 2, at=.12, g=-2, lp=6500, fi=.03, fo=1.4)),
  Big_steamy_hiss=lambda: mix(T('f:burning-fire-steam-213802', 2, 3.8, fi=.02, fo=1.2, hp=500), T(steam, .4, 2.2, g=-3, lp=5000, fi=.03, fo=1.5), T(SPLASH, .01, .6, g=-7)),
  Quick_sizzle=lambda: mix(T(steam, .4, 1.2, lp=6000, fi=.01, fo=.7), T(PUDDLE, 1.04, 1.4, g=-7), T(DRY, .22, .6, g=-10)))
frost = lambda at, k=0, g=0: [T('s:03107', 1.35, 1.57, at=at, semi=k + 5, g=g - 4), T('s:00082', 2.14, 2.38, at=at + .08, semi=k + 4, g=g), T('s:00216', .07, .85, at=at + .15, semi=k + 8, g=g - 6, fo=.4)]
sound('floor', 'step-ice', 'step',
  Freezing_over=lambda: mix(*row(.75, *[frost(0, i * 2) for i in range(3)]), verb=.15),
  Crisp_crunch=lambda: mix(*row(.5, [T('f:footsteps-ice-405633', .02, .37)], [T('f:footsteps-ice-405632', .62, .89)], [T('f:footsteps-ice-405633', .55, .92)]), T('s:00216', 1, 2, semi=8, g=-14), verb=.1),
  Ice_cracks_under_you=lambda: mix(*row(.6, *[[T('s:03079', .03, .29, g=-5), T('s:00082', *t, at=.04, semi=2), T('s:00806', .95, 1.3, at=.1, g=-8, semi=6)] for t in ((2.14, 2.38), (2.52, 2.9), (3.31, 3.5))]), verb=.15))
sound('floor', 'step-water', 'step',
  Dragging_through=lambda: mix(T(PUDDLE, 1.04, 2.28, hp=150), T(PUDDLE, 2.4, 3.23, at=.95, hp=150), verb=.08),
  Slow_slosh=lambda: mix(T('f:footsteps-sloshing-119086', 2, 4.4, fi=.05, fo=.3, lp=6000, hp=220), verb=.08),
  Heavy_swoosh=lambda: mix(*row(.6, *[[T(SPLASH, .01, .6, g=-3, lp=2500, fi=.08, fo=.3), T(PUDDLE, *t, at=.04, semi=-3)] for t in ((1.04, 1.6), (1.6, 2.2), (2.4, 3))]), verb=.08))

# Rooms and menus

dro = M + 'DOORMetl_GarageDoorOpen_OS_01'
sound('rooms', 'door', 'big',
  Bank_vault=lambda: mix(T('w:X_21', .67, .86, semi=-14, g=-3), T(M + 'DOORMetl_HatchOpen_OS_01', .05, .5, at=.3, semi=-5), T(dro, 1, 3.2, at=.55, semi=-7, g=-7, fi=.3, fo=.4), low(60, 40, .5, at=.35, g=-3), T(M + 'DOORMetl_HatchClose_OS_01', .09, 1.2, at=2.1, semi=-7), low(70, 28, .9, at=2.1, g=-1), hp=25, verb=.35, size=1.4),
  Blast_door=lambda: mix(hiss(.05, .9, 0, -7, fi=.01, fo=.5), T(M + 'MACHInd_Hydraulic_OS_01', 2.85, 3.75, at=.2, g=-3), T('s:02388', .4, 2.4, at=.4, semi=-9, g=-12, lp=1800), T('f:metal-boom-209772', .04, .9, at=1.6, semi=-6), low(65, 27, 1, at=1.6), hp=25, verb=.35, size=1.4),
  Bolts_then_slab=lambda: mix(*[l for i in range(3) for l in (T('g:kenney-impact-impact-plate-heavy-000', 0, .3, at=i * .22, semi=-7, g=-5), low(90, 50, .15, at=i * .22, g=-9))], T('f:stone-dropping-onto-ground-369981', .4, .6, at=.75, g=-3), T(dro, 4, 5.8, at=.8, semi=-9, g=-5, fi=.2, fo=.5), T(DROP[3], 0, 1.2, at=2, semi=-9), low(60, 26, 1, at=2, g=-1), hp=25, verb=.35, size=1.4))
sound('rooms', 'drop', 'effect',
  Solid_little_bounce=lambda: mix(*[T(DROP[0], 0, .33, at=t, g=g, semi=2 + i, lp=4000) for i, (t, g) in enumerate(((0, 0), (.2, -7), (.32, -12), (.39, -17)))], verb=.1),
  Heavy_canister=lambda: mix(T(DROP[0], 0, .35, semi=-4), T(DROP[2], 0, .3, at=.24, g=-9, semi=-4, lp=3000), T('s:01328', .15, 1, at=.36, g=-15, lp=2500), verb=.1),
  Dull_clunk_and_roll=lambda: mix(T('g:kenney-impact-impact-tin-medium-000', 0, .2, semi=-3, lp=2500), T('g:kenney-impact-impact-tin-medium-000', 0, .2, at=.17, g=-8, semi=-2, lp=2500), T('s:01328', .2, 1.25, at=.28, g=-12, lp=2500), verb=.1))

# Kept as they were made in code: render-entry.ts adds the version that was picked.
for _s, _i, _k in (('you', 'sword-swing', 'effect'), ('you', 'shove', 'effect'), ('enemies', 'notice', 'sting'), ('enemies', 'idle-crawler', 'quiet'),
                   ('rooms', 'undo', 'menu'), ('rooms', 'end-ask', 'menu'), ('music', 'music-menu', 'music'), ('music', 'music-fight', 'music')):
    sound(_s, _i, _k)
