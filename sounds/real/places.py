"""What each of the other six worlds sounds like underfoot, at its door and in the background."""
from dsp import RATE, load
from mix import T, low, mix
from spec import CRACKLE, DRY, M, hiss, looped, sound
from missing import H, row, swell

def walk(one, every=.45, count=5, verb=.15, **q):
    return lambda: mix(*row(every, count, one), verb=verb, **q)
def M_(*layers, **q):
    return lambda: mix(*[l() for l in layers], **q)
def L(fn, *a, **k):
    return lambda: fn(*a, **k)
def places(world, kind, **versions): sound(world, f'{world}-{kind}', dict(floor='step', door='big', air='bed')[kind], **versions)

# Underfoot
wood = lambda i, **k: H(M + f'FEETHmn_ShoeWoodWalk_OS_0{1 + i % 5}', long=.35, **k)
creak = lambda at=0, g=-13, long=.3, n=1, k=0: H(M + f'WOODFric_CreaksCreepy_OS_0{n}', long=long, at=at, g=g, semi=k)
places('pirate', 'floor',
  Planks=walk(lambda i: [wood(i)]), Creaking_deck=walk(lambda i: [wood(i, semi=-3), creak(.05, -10, .3, 1 + i % 2)], .55, 4), Wet_boards=walk(lambda i: [wood(i, semi=-1), T('f:running-through-a-puddle-249930', 1.04, 1.2, g=-13, hp=600)]))
snow = lambda i, g=0, at=0: T(f'g:winter-walking-on-snow-covered-gravel-{9 + i % 8:02}', 0, .5, at=at, g=g)
places('mine', 'floor',  # "walking through snow, with the odd tink of walking on ice"
  Snow_and_a_tink=walk(lambda i: [snow(i)] + ([H('g:kenney-impact-impact-metal-light-000', long=.08, at=.05, g=-17, semi=9)] if i == 2 else [])),
  Crunch_and_ice=walk(lambda i: [snow(i + 3), *([T('s:00082', 2.14, 2.38, at=.04, g=-12, semi=4)] if i % 3 == 1 else [])], .5),
  Deep_powder=walk(lambda i: [T(f'm:FEETHmn_ShoeSnowWalk_OS_0{1 + i % 5}', 0, .5, g=0), *([H('s:00216', long=.15, at=.1, g=-16, semi=8)] if i == 3 else [])], .55, 4))
stone = lambda i, side='left', **k: H(f'g:terrain-stone-{side}-{1 + i % 3}', long=.3, **k)
places('castle', 'floor',
  Flagstones_in_a_hall=walk(lambda i: [stone(i, 'left' if i % 2 else 'right')], verb=.45, size=1.6),
  Boots_that_echo=walk(lambda i: [H(M + f'FEETHmn_ShoeConcreteWalk_OS_0{1 + i % 5}', long=.3, semi=-2)], .5, verb=.55, size=2.0),
  Grit_on_stone=walk(lambda i: [H('g:steps-footstep-stone-01', i, long=.25), H('g:steps-footstep-gravel', i, long=.15, at=.02, g=-12)], verb=.4, size=1.4))
places('jungle', 'floor',
  Leaf_litter=walk(lambda i: [H(f'g:steps-footstep-leaves-0{1 + i % 2}', i, long=.3)], verb=.06),
  Grass_and_twigs=walk(lambda i: [H(M + f'FEETHmn_ShoeGrassWalk_OS_0{1 + i % 5}', long=.35), *([H('g:equipment-wood-twigs-break-01', long=.1, at=.04, g=-12)] if i % 3 == 2 else [])], verb=.06),
  Damp_earth=walk(lambda i: [H(f'g:equipment-mud-steps-0{1 + i % 5}', long=.3, g=-2), H(M + f'FEETHmn_ShoeDirtWalk_OS_0{1 + i % 5}', long=.3, g=-5)], .5, verb=.06))
places('volcano', 'floor',
  Cinders=walk(lambda i: [H(M + f'FEETHmn_ShoeDirtWalk_OS_0{1 + i % 5}', long=.35, semi=-2), H(DRY, i, long=.12, at=.04, g=-14)], verb=.1),
  Black_gravel=walk(lambda i: [H('g:steps-footstep-gravel', i, long=.3, semi=-3)], verb=.15),
  Iron_walkway=walk(lambda i: [H(M + f'FEETHmn_ShoeMetalWalk_OS_0{1 + i % 5}', long=.3, semi=-3), H('g:kenney-impact-impact-metal-light-001', long=.12, at=.01, g=-18)], verb=.25, size=1))
places('neon', 'floor',
  Wet_roof=walk(lambda i: [H(M + f'FEETHmn_ShoeConcreteWalk_OS_0{1 + i % 5}', long=.3), T('f:running-through-a-puddle-249930', 2.4, 2.55, g=-12, hp=900)], verb=.05),
  Dry_concrete=walk(lambda i: [H(M + f'FEETHmn_ShoeConcreteWalk_OS_0{1 + i % 5}', long=.3, semi=1), H('g:steps-footstep-gravel', i, long=.1, g=-18)], verb=.05),
  Roof_grating=walk(lambda i: [H(M + f'FEETHmn_ShoeMetalWalk_OS_0{1 + i % 5}', long=.3), H('g:kenney-impact-impact-metal-medium-000', long=.1, at=.01, g=-19, semi=3)], verb=.05))

# Doors
leaves = lambda n=1, at=0, g=0, k=0, long=1.0: H(M + f'VEGELeaf_MovementThroughBushes_OS_0{n}', long=long, at=at, g=g, semi=k)
drag = lambda at=0, g=0, k=0, long=1.4: H(M + 'WOODFric_LargeWoodMetalDrag_OS_01', long=long, at=at, g=g, semi=k)
places('pirate', 'door',
  Creaking_hatch=M_(L(creak, 0, -2, 1.2, 1, -3), L(H, M + 'DOORWood_FrontDoorOpen_OS_01', long=.6, at=.2, semi=-4), L(H, M + 'WOODImpt_LargeWoodDrop_OS_01', long=.6, at=1.3, g=-6), verb=.2),
  Bolt_and_timbers=M_(L(T, 'w:X_21', .67, .86, semi=-10), L(drag, .25, -5, -2), L(creak, .7, -6, .8, 2), verb=.2),
  Rope_and_chain=M_(L(H, M + 'CHAINMvmt_ChainsCreepy_OS_02', long=1.0, g=-3), L(creak, .4, -5, 1.0, 1, -6), L(H, 's:00319', at=1.5, semi=-5, g=-4), verb=.2))
crackle = lambda at, g=0, k=0: [T('s:03107', 1.35, 1.57, at=at, semi=k + 5, g=g - 4), T('s:00082', 2.14, 2.38, at=at + .08, semi=k + 4, g=g), T('s:00216', .07, .85, at=at + .15, semi=k + 8, g=g - 6, fo=.4)]
def frozen(*times, heave=True, k=0, verb=.25):
    return lambda: mix(*[l for t, g in times for l in crackle(t, g, k)], *([H(M + 'DOORMetl_HatchOpen_OS_01', long=.8, at=.45, semi=-5, g=-3), low(70, 32, .7, at=.45, g=-6)] if heave else [H('s:00806', long=.5, at=.3, g=-3), H('g:break-rock-falling-01', long=.8, at=.8, g=-9)]), verb=verb, size=1.1)
places('mine', 'door',  # "breaking free of the ice, using the crackle from the ice sounds"
  Breaking_free=frozen((0, -6), (.25, -2), (.5, 0)), Long_crack_then_give=frozen((0, -12), (.35, -8), (.65, -4), (.85, 0), k=-4), Ice_falls_away=frozen((0, 0), (.2, -4), heave=False))
places('castle', 'door',
  Great_oak=M_(L(T, 'w:X_21', .67, .86, semi=-12), L(creak, .3, 0, 1.6, 2, -5), L(drag, .5, -6, -5), L(H, M + 'DOORWood_FrontDoorClose_OS_01', long=.8, at=2.0, semi=-9, g=-4), verb=.45, size=2.0),
  Stone_grinding=M_(L(T, 'f:stone-dropping-onto-ground-369981', .4, .6, g=-8), L(drag, .05, -4, -9, 2.0), L(low, 60, 35, 1.8, 0, -8), L(H, 'g:break-rock-falling-02', long=1.0, at=1.2, g=-8, semi=-4), verb=.4, size=1.8),
  Portcullis=M_(*[L(H, 'm:METLImpt_MetalHitSurface_OS_02', long=.1, at=.13 * i, g=-8, semi=-4 + i % 2) for i in range(9)], L(H, M + 'CHAINMvmt_ChainsCreepy_OS_01', long=1.2, g=-4, semi=-3), L(H, 's:00319', at=1.3, semi=-6), verb=.4, size=1.6))
places('jungle', 'door',  # "brushing leaves or vines out of the way to get to the door"
  Brush_through_leaves=M_(L(leaves, 1), L(leaves, 2, .5, -3), L(drag, 1.0, -9, -5, .9), verb=.12),
  Vines_torn_back=M_(L(leaves, 3, 0, 0, -2), L(H, 'g:equipment-wood-twigs-break-01', long=.3, at=.35, g=-5), L(H, 'g:equipment-wood-twigs-break-02', long=.3, at=.65, g=-7), L(leaves, 1, .6, -5, 2, .6), verb=.12),
  Leaves_then_stone=M_(L(leaves, 2, 0, -2), L(T, 'f:stone-dropping-onto-ground-369981', .4, .6, at=.8, g=-4, semi=-4), L(drag, .85, -5, -8, 1.2), L(low, 65, 35, 1.0, .85, -10), verb=.2))
places('volcano', 'door',
  Forge_gate=M_(L(H, M + 'DOORMetl_HatchOpen_OS_01', long=.8, semi=-7), L(drag, .4, -5, -6), L(H, 'f:hammering-anvil-bounce-395863', long=.6, at=1.6, semi=-9, g=-7), L(low, 60, 28, .9, 1.6, -4), verb=.3, size=1.3, hp=28),
  Steam_and_iron=M_(L(hiss, .05, 1.1, 0, -4, fi=.01, fo=.6), L(H, M + 'DOORMetl_GarageDoorOpen_OS_01', long=1.6, at=.4, semi=-8, g=-3), L(H, 'g:hardware-metal-slam-01', at=1.9, semi=-7), verb=.3, size=1.3, hp=28),
  Chains_haul_it=M_(L(H, M + 'CHAINMvmt_ChainsCreepy_OS_02', long=1.5, semi=-5), L(drag, .2, -7, -10, 1.6), L(T, 'f:metal-boom-209772', .04, .9, at=1.6, semi=-6), verb=.35, size=1.4, hp=28))
places('neon', 'door',
  Sliding_door=M_(L(H, M + 'DOORSlid_SlidingDoorOpen_OS_01', long=1.0), L(H, 'm:UIClick_ScifiHightechOpen_OS_01', long=.4, g=-13), verb=.08),
  Fire_exit=M_(L(T, 'w:X_21', .67, .86, semi=-6), L(H, M + 'DOORGlas_GlassDoorOpen_OS_01', long=.8, at=.18, semi=-5), L(creak, .35, -12, .6, 1, 3), L(H, 'g:hardware-metal-slam-01', at=1.1, g=-6), verb=.1),
  Roller_shutter=M_(L(H, M + 'DOORMetl_GarageDoorOpen_OS_01', long=1.8, semi=2), L(H, 'g:hardware-metal-sheet-02', long=.6, at=1.5, g=-7), verb=.1))

# Backgrounds: quiet loops
AMB = lambda n: M + n
def under(ref, a, secs, *events, **k):
    def make():
        # As long as asked for, or as the recording allows: 1.2 s more is needed to join its end to its start.
        have = len(load(ref)) / RATE / 2 ** (k.get('semi', 0) / 12)
        start = min(a, max(0, have - secs - 1.3)); long = min(secs, have - start - 1.3)
        layers = [(at, x()) for at, x in events if at < long - 1]
        return looped(ref, start, long, [(at, x[1][:int((long - at) * RATE)]) for at, x in layers], **k)
    return make
ev = lambda at, ref, a, b, g, **k: (at, lambda: T(ref, a, b, g=g, **k))
places('pirate', 'air',
  Waves_on_the_hull=under(AMB('WATRLap_WaterLapping_LOOP_01'), 1, 12, lp=3000),
  Creaking_at_sea=under(AMB('WATRWave_OceanWaves_LOOP_01'), 2, 14, ev(3, M + 'WOODFric_CreaksCreepy_OS_01', 0, 1.5, -12, semi=-4), ev(9.5, M + 'WOODFric_CreaksCreepy_OS_02', 0, 1.5, -14, semi=-6), lp=2500),
  Below_deck=under(AMB('WATRLap_WaterLapping_LOOP_01'), 1, 12, ev(2, M + 'CHAINMvmt_ChainsCreepy_OS_01', 0, 1.2, -8), ev(7, M + 'WOODFric_CreaksCreepy_OS_02', 0, 1.5, -4, semi=-3), semi=-7, lp=900, hp=60))
places('mine', 'air',
  Cold_wind=under('f:soft-wind-blowing-337692', 2, 14, hp=80, lp=3000),
  Dripping_cold=under('f:soft-wind-blowing-337692', 0, 12, ev(1.5, 's:00028', 0, .5, 4), ev(3.4, 's:00028', 0, .5, -1, semi=4), ev(5.6, 's:00028', 0, .5, 1, semi=-3), semi=-5, hp=150, g=-18),
  Ice_groans=under('f:soft-wind-blowing-337692', 6, 14, ev(1.5, 's:00077', .04, 1.8, 2, semi=-9), ev(4.5, 's:00082', 2.14, 2.9, 0, semi=-7), semi=-3, hp=80, lp=2500, g=-8))
places('castle', 'air',
  Draughty_hall=under('f:soft-wind-blowing-337692', 0, 12, semi=-2, hp=200, lp=2000),
  Crypt=under('f:soft-wind-blowing-337692', 0, 12, ev(2, M + 'VOXWhsp_WhispersCreepyReverb_OS_01', 0, 2.5, -3, semi=-5), ev(6.5, M + 'CHAINMvmt_ChainsCreepy_OS_02', 0, 1.5, -8), semi=-10, lp=600, hp=90, g=-8),
  Clock_somewhere=under(AMB('AMBForst_Night_LOOP_01'), 1, 12, ev(1, M + 'CLOCKTick_ClockCreepyReverb_OS_01', 0, 4, -16), lp=1500))
places('jungle', 'air',
  Forest_birds=under(AMB('AMBForst_Forest_LOOP_01'), 2, 14),
  Night_insects=under(AMB('AMBForst_Night_LOOP_01'), 3, 14),
  Falls_nearby=under(AMB('WATRFall_Waterfall_LOOP_01'), 1, 12, ev(3, M + 'AMBForst_ForestBirds_OS_01', 0, 2, -9), ev(8.5, M + 'AMBForst_ForestBirds_OS_02', 0, 2, -12), lp=2500))
places('volcano', 'air',  # "a gentle bubble of the volcano's lava"
  Slow_lava=under('f:bubbling-mud-with-steam-352904', 1, 11, semi=-6, lp=1800),
  Thick_bubbles=under('f:bubbling-mud-with-steam-352904', 4, 8, ev(1.5, 's:00717', 0, 1.0, -8, semi=-10), ev(5, 's:00717', 0, 1.0, -11, semi=-13), semi=-10, lp=1400),
  Lava_and_embers=under('f:bubbling-mud-with-steam-352904', 2, 9, ev(2, CRACKLE, 2, 3, -14), ev(6, DRY, .22, .6, -15), semi=-4, lp=2500))
places('neon', 'air',
  City_below=under(AMB('AMBUrbn_CityAmerican_LOOP_01'), 2, 14, hp=150, lp=3500),
  Vents_and_hum=under(AMB('MACHFan_Fan_LOOP_01'), 1, 12, ev(4, 'f:coffee-machine-steam-153290', 1, 3, -6, hp=1500, fi=.3, fo=1.0), hp=140, lp=2500),
  Busy_streets=under(AMB('AMBUrbn_CityEuroDaytime_LOOP_01'), 2, 14, hp=150, lp=3000))
