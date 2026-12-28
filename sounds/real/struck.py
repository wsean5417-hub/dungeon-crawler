"""What is hit (see "WHAT IS HIT" in ../PICKS.md). Played on top of the weapon's own sound, so these have no blade, no bullet and no voice in them:
only the shell, the plate or the stone giving way. All short, all from the very first moment, and a little quieter than the weapons."""
from mix import T, low, mix
from missing import H, STONE
from spec import BONES, CLANG, CRACKLE, DROP, GEAR, SLIME
from night import new, zap, dies

wetly = lambda n, at=.01, g=-7, semi=-2, long=.3: H(SLIME[n], long=long, at=at, g=g, semi=semi)
k = lambda what, n, **more: H(f'g:kenney-impact-impact-{what}-00{n}', **more)
short = lambda t, d, after=.02: (t[0], dies(t[1], d, after))
def on(i, name, verb=.05, hp=45, **versions):
    new('hits', i, 'hits', 'hit', name, **{n: (lambda f=f: mix(*f(), verb=verb, size=.4, hp=hp, fo=.06)) for n, f in versions.items()})

on('on-shell', 'Hitting a shell',
  Crack_and_something_wet=lambda: (H('s:00156', 1, long=.3, semi=-2), wetly(0), low(150, 70, .09, g=-8)),
  Crab_leg_snapped=lambda: (H('s:00035', 1, long=.28), H('s:00126', long=.3, semi=-5, g=-6), wetly(1, .05, -8, 2)),
  Dry_husk_crushed=lambda: (H('s:03107', 1, long=.24, semi=-3), H('s:00082', 1, long=.12, semi=-4, g=-4), wetly(2, .04, -10, -4)),
  Thick_plate_splits=lambda: (H('s:00156', 2, long=.25, semi=-6), k('plank-medium', 2, semi=-3, g=-5, long=.2), H(BONES[1], long=.3, at=.02, g=-4, semi=-4), wetly(3, .06, -8, -5)))
on('on-armour', 'Hitting armour',
  Clang_on_a_breastplate=lambda: (k('plate-medium', 0, semi=-3), H(CLANG[1], long=.26, g=-5, semi=-4), low(130, 70, .1, g=-7)),
  Dented_plate=lambda: (k('tin-medium', 1, semi=-6), H('s:00203', 2, long=.2, semi=-8, g=-6), low(120, 60, .12, g=-5)),
  Heavy_clank_and_straps=lambda: (k('metal-heavy', 2, semi=-2, long=.35), H(GEAR[1], long=.4, at=.03, g=-9), low(110, 60, .1, g=-8)),
  Bright_ring=lambda: (k('plate-light', 3, semi=-2), short(H('g:equipment-sword-clash-02', long=.6, g=-4, semi=-3), .15)))
on('on-hollow', 'Hitting empty armour', verb=.14,
  Empty_suit_rings=lambda: (short(H('s:00184', long=1.0, semi=-3), .22), k('bell-heavy', 1, semi=-5, g=-6, long=.8)),
  Bucket_struck=lambda: (short(H('g:hardware-metal-hit-03', long=.7, semi=-2), .2), k('tin-medium', 3, semi=-8, g=-3, long=.4)),
  Loose_plates_rattle=lambda: (k('plate-heavy', 1, long=.6, semi=-2), H(DROP[0], long=.6, at=.05, g=-6), H('g:workshop-workshop-metal-clatter', long=.4, at=.09, g=-10)))
on('on-flesh', 'Hitting cloth and flesh',
  Dull_thud=lambda: (H('s:04593', long=.2, semi=2), k('punch-heavy', 1, g=-2), k('soft-medium', 2, g=-8)),
  Slap_through_a_coat=lambda: (k('punch-medium', 2, semi=-1), H('s:04382', 1, long=.3, g=-9, at=.01), low(140, 70, .08, g=-7)),
  Meaty_thump=lambda: (k('punch-heavy', 3, semi=-3), wetly(3, .01, -9, -5, .22), H('g:arcade-damage-hit-3', long=.2, g=-9, semi=-4)),
  Thud_and_a_rib=lambda: (k('punch-heavy', 0, semi=-2), H(BONES[0], long=.2, at=.02, g=-10, semi=-3)))
on('on-hide', 'Hitting thick hide', hp=35,
  Heavy_side_of_beef=lambda: (H('s:04593', 1, long=.25, semi=-1), k('punch-heavy', 1, semi=-6, g=-2), k('soft-heavy', 1, semi=-3, g=-3), low(95, 42, .2, g=-3)),
  Thump_on_a_wall_of_fat=lambda: (k('punch-medium', 0, semi=-7), k('soft-heavy', 3, semi=-5, g=-4), wetly(2, .03, -11, -8, .3), low(85, 40, .22, g=-5)),
  Leather_and_a_deep_knock=lambda: (H('g:arsenal-boots-leather-jump-02', long=.15, semi=-4, g=-1), k('punch-medium', 3, semi=-6, g=-3), k('wood-heavy', 2, semi=-9, g=-2, lp=1500), low(100, 45, .18, g=-3)))
on('on-machine', 'Hitting a machine',
  Sheet_metal_and_sparks=lambda: (H('g:hardware-metal-sheet-02', long=.35, semi=-1), zap(.1, .45, .03, -7), k('metal-medium', 1, g=-6)),
  Tin_box_and_a_short=lambda: (k('tin-medium', 0, semi=-2), H('g:arcade-impact-4', long=.15, g=-9), zap(.6, .85, .05, -5), zap(1.2, 1.3, .3, -20)),
  Loose_screws=lambda: (H('g:hardware-metal-hit-01', long=.3), H('f:metal-sound-3-mutters-and-screws-360510', 1, long=.35, at=.05, g=-9), zap(.3, .5, .02, -10)))
on('on-stone', 'Hitting stone',
  Chip_and_grit=lambda: (k('mining', 0, semi=3, g=-2), H('g:effects-stones-02', long=.25, g=-1), H('g:break-rock-falling-02', long=.3, at=.05, g=-5)),
  Chunk_comes_off=lambda: (H('g:break-rock-hit-01', long=.35, semi=-3), H(STONE, long=.4, at=.09, g=-3, semi=4), k('mining', 3, g=0, semi=0)),
  Hard_knock_and_dust=lambda: (k('mining', 2, semi=-6), H('g:effects-stones-01', long=.3, at=.03, g=-3), H(STONE, long=.3, g=-3), low(110, 60, .1, g=-12)))
on('on-ember', 'Hitting hot rock',
  Crack_and_embers=lambda: (k('mining', 1, semi=-1, g=-3), H('s:00607', 1, long=.2, semi=-3, g=-3), H(CRACKLE, 1, long=.5, at=.02, g=-1), H('f:woodland-bonfire-with-hissing-embers-86342', 2, long=.45, at=.03, g=-3)),
  Coal_split_open=lambda: (H('s:00607', 1, long=.35, semi=-6), H('f:fire-wood-crackle-dry-418274', 1, long=.4, at=.04, g=-6), low(120, 60, .1, g=-7)),
  Clinker_and_a_hiss=lambda: (H('g:break-rock-breaking-02', long=.3, semi=-4), H('f:crackle-2-348941', 0, long=.4, at=.03, g=-7, semi=-2), short(H('g:equipment-compressed-air-spray-01', long=.4, at=.04, g=-10, semi=-3), .12)))
on('on-bandage', 'Hitting bandages', hp=70,
  Rug_beaten=lambda: (k('soft-heavy', 0, semi=1, g=-4), H('s:04382', 1, long=.35, g=0, semi=-2), short(H('g:terrain-sand-left-1', long=.45, at=.02, g=-9), .15)),
  Old_cloth_tears=lambda: (k('soft-medium', 1, semi=0, g=-3), H('s:00230', long=.35, g=-1, semi=-3)),
  Dry_thump_and_a_brittle_bone=lambda: (k('soft-heavy', 4, semi=1, g=-5), k('punch-medium', 2, g=-5), H(BONES[2], long=.25, at=.02, g=-7), H('s:00123', long=.35, at=.05, g=-10)))
on('on-leaf', 'Hitting stalks and leaves', hp=80,
  Stalk_snaps=lambda: (H('g:equipment-wood-twigs-break-01', long=.3, semi=-3), H('g:equipment-apple-cut-01', long=.2, g=-4), H('s:00006', long=.35, at=.04, g=-7)),
  Cabbage_cut=lambda: (H('g:equipment-apple-cut-02', long=.3, semi=-5), H('s:00107', long=.25, at=.01, g=-5, semi=-6), H('s:00006', long=.3, at=.05, g=-10)),
  Thrashed_bush=lambda: (H('g:equipment-wood-twigs-break-02', long=.3, semi=-1), H('f:crunchy-footsteps-on-leaves-179339', 2, long=.4, g=-3), k('soft-medium', 3, g=-6)))
on('on-eggshell', 'Hitting eggshell',
  Egg_tapped_hard=lambda: (H('s:00126', long=.3, semi=2), H('s:03771', 1, long=.12, g=-3, semi=3), wetly(1, .06, -12, 4, .2)),
  Thin_plate_cracks=lambda: (H('s:03771', 4, long=.2), H('s:00082', 3, long=.2, at=.03, g=-5, semi=3)),
  Shell_caves_in=lambda: (H('s:00395', long=.35, semi=-5), k('soft-medium', 0, g=-3), H('s:00216', 1, long=.3, at=.03, g=-8), wetly(0, .08, -13, 3, .2)))
on('on-ghost', 'Hitting a ghost', verb=.4, hp=120,
  Cold_draught=lambda: (T('f:wind-whistle1-422866', .5, 1.3, g=-3, fi=.005, fo=.5), T('g:equipment-tube-plastic-whoosh-02', 0, .4, semi=-3, g=0, fo=.3)),
  Breath_on_glass=lambda: (T('f:wind-low-short-104078', .4, 1.1, fi=.015, fo=.5, semi=3), H('g:kenney-interface-glass-001', long=.4, g=-15, semi=5)),
  Through_nothing=lambda: (T('g:equipment-tube-plastic-whoosh-01', 0, .5, semi=-4, fo=.3), T('f:eerie-wind-410369', 3.0, 3.8, g=-6, fi=.02, fo=.5)))
on('on-suit', 'Your suit is hit',
  Thud_on_padding=lambda: (k('punch-medium', 1, semi=-1), k('soft-heavy', 2, g=-6), H('s:00558', long=.25, g=-6, at=.01)),
  Smack_on_rubber=lambda: (k('punch-medium', 0, semi=-2), H('g:equipment-quiver-leather-squeeze-01', long=.2, g=-10), low(130, 65, .08, g=-6)),
  Clips_rattle=lambda: (k('punch-medium', 3, semi=-3), H(GEAR[3], long=.35, g=-7, at=.01), low(120, 60, .09, g=-7)))
on('on-plates', 'Your armour plates are hit',
  Plate_takes_it=lambda: (k('plate-heavy', 3, semi=-1, long=.4), k('punch-medium', 1, g=-5), low(120, 60, .1, g=-6)),
  Knock_on_ceramic=lambda: (H('s:03771', 2, long=.2, semi=-5), k('plate-medium', 4, semi=-6, g=-2), k('soft-heavy', 1, g=-5)),
  Clank_and_a_cracked_plate=lambda: (k('metal-medium', 3, semi=-4), H('s:00082', 1, long=.2, at=.03, g=-5, semi=-4), low(130, 60, .1, g=-6)))
on('on-wood', 'Hitting wood',
  Plank_splits=lambda: (k('plank-medium', 0, semi=-2), H('s:00607', long=.25, g=-4, semi=-2), low(140, 80, .08, g=-8)),
  Knock_and_splinters=lambda: (k('wood-heavy', 1), H('s:04768', long=.35, at=.02, g=-7)),
  Hollow_crate=lambda: (k('wood-heavy', 3, semi=-4), H('g:hardware-wood-hit-04', long=.3, g=-4, semi=-3), H('g:break-wood-hit-01', long=.25, g=-7)))
on('on-steel', 'Hitting steel',
  Ping_off_a_steel_wall=lambda: (k('metal-light', 1, semi=-3), short(H('g:hardware-metal-hit-05', long=.5, semi=-2, g=-3), .12), k('metal-heavy', 0, g=-5)),
  Container_boom=lambda: (k('metal-heavy', 4, semi=-6), T('f:metal-boom-209772', .04, .7, g=-6, fo=.4, hp=70)),
  Dull_steel_door=lambda: (k('metal-medium', 0, semi=-7), k('plate-heavy', 2, semi=-7, g=-3), low(110, 60, .1, g=-7)))
on('on-clay', 'Hitting a clay jar',
  Pot_cracks=lambda: (H('s:03771', 4, long=.2, semi=-6), H('s:04364', long=.35, at=.02, g=-6, semi=-5), k('soft-medium', 2, g=-7)),
  Shards_fall=lambda: (H('s:00395', long=.5, semi=-9), H('s:03771', 1, long=.12, g=-2, semi=-7)),
  Hollow_jar_knock=lambda: (H('f:ceramic-cups-214187', 1, long=.25, semi=-9), k('wood-medium', 2, semi=-5, g=-4), H('s:03771', 2, long=.15, g=-6, semi=-6)))
on('on-parry', 'A parry', verb=.12,
  Blades_meet=lambda: (H('g:equipment-sword-clash-01', long=.7), k('metal-light', 3, g=-5)),
  Knocked_aside=lambda: (H('g:equipment-sword-clash-04', long=.35, semi=-3), T('m:WEAPSwrd_SwordScrape_OS_01', 0, .35, at=.05, g=-7, fo=.2), low(130, 70, .08, g=-10)),
  Clean_ring=lambda: (H('g:equipment-sword-clash-05', long=.6, semi=2), k('bell-heavy', 3, semi=7, g=-12, long=.6)))
on('on-finish', 'Finishing blow', hp=30,
  More_weight_behind_it=lambda: (low(105, 40, .3, g=-9), k('punch-heavy', 2, semi=-2), k('wood-heavy', 0, semi=-2, g=0), k('punch-medium', 1, semi=-3, g=-3), k('soft-heavy', 1, semi=-5, g=-5)),
  Deep_crunch=lambda: (low(95, 42, .22, g=-7), H(BONES[1], long=.35, semi=-7, g=0), k('punch-heavy', 0, semi=-8, g=-4)),
  Goes_right_through=lambda: (low(120, 40, .32, g=-5), H(STONE, long=.45, semi=-3, g=-1), H(BONES[0], long=.25, semi=-9, g=-4), k('soft-heavy', 4, semi=-6, g=-3)))
# The weapon by itself, for what does not bleed.
on('bullet-hit', 'Bullet hits',
  Short_thwack=lambda: (k('punch-medium', 1, semi=3, long=.12), H('g:break-hit-04', long=.12, g=-6), low(170, 80, .05, g=-5)),
  Thump_and_a_zip=lambda: (k('generic-light', 2, semi=-2, long=.15), H('g:arcade-damage-hit-1', long=.12, g=-6), low(150, 60, .07, g=-4)),
  Hard_smack=lambda: (H('s:00286', long=.1, semi=-9), k('punch-heavy', 1, g=-3, long=.12), low(160, 70, .06, g=-5)))
on('blade-dry', 'Blade where nothing bleeds',
  Bites_and_stops=lambda: (H('g:kenney-rpg-chop', long=.2), k('metal-light', 0, g=-6, semi=-2), low(150, 80, .06, g=-9)),
  Skids_off=lambda: (T('m:WEAPSwrd_SwordScrape_OS_01', 0, .3, semi=-2, fo=.2, g=-7), k('metal-medium', 2, semi=2, long=.2)),
  Edge_rings=lambda: (H('g:equipment-sword-clash-03', long=.35, semi=-1, g=-6), k('plate-light', 1)))
