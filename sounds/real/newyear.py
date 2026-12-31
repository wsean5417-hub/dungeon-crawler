"""What the user said on 31 December, after going through the 107 new sounds: 98 of them picked, and these nine still "none of these".
Only two have a note. For the others: "i am not sure what i want when i leave no note so give me a new set of sounds", so each version here is
another idea, and not a variation on what was turned down."""
from dsp import RATE  # noqa: F401
from mix import T, low, mix
from missing import CLANG, EXPLODE, H, M, STONE, SPLASH, TROLL, WHOOSH, swell  # noqa: F401
from places import AMB, ev, under
from tomb import block, chit, sandy, scrape
from worlds import buzzing, metal
from crew import bark, capt, g3, gurgle, leaf_, links, timber, wave, bell_
import again as last
from again import again, beast, g_, his, k, planks, rock, soil

last.ROUND.clear()   # what was new before is settled now

# Two of them have a note. "I like the idea of the cartoon steam coming out the ears so steam train sound - new sounds were all too train like and
# high pitched": last time the steam was made of noise. Here it is recorded steam, two octaves down, and he is louder than it is.
steam = lambda at, secs, g=0, semi=-12, a=.6, lp=2600, **q: T('f:coffee-machine-steam-153290', a, a + secs * 2 ** (semi / 12), at=at, g=g, semi=semi, lp=lp, hp=120, **{**dict(fi=.02, fo=secs * .6), **q})
mud = lambda at, secs, g=0, semi=-3, a=2: T('f:bubbling-mud-with-steam-352904', a, a + secs, at=at, g=g, semi=semi, lp=2200, fi=.15, fo=.2)
again('foreman-half',
  Roars_until_he_steams=lambda: mix(his('DeathScream', 1, 0, 0, -6, 1.5), steam(.55, 1.4, -5), low(80, 42, .5, at=.05, g=-8), verb=.14),
  Bubbles_over=lambda: mix(swell(mud(0, 1.3, 1), 1.0), his('Hurt', 2, 1.0, 0, -6, .8), steam(1.05, 1.1, -4, -14), low(85, 40, .4, at=1.0, g=-6), verb=.14),
  Two_short_blasts_and_a_stamp=lambda: mix(steam(0, .3, 0, -10), steam(.38, .4, 1, -12, 1.4), his('Effort', 1, .1, -4, -6, .9), H('s:00319', at=.95, semi=-7, g=1), low(70, 32, .5, at=.95, g=-3), g3(1, .97, -10, -7, .3), verb=.14),
  Pipe_bursts_under_his_collar=lambda: mix(k('metal-heavy', 1, semi=-7, g=-2), steam(.04, 1.3, -1, -13), his('Laugh', 2, .35, -2, -7, 1.2), low(90, 45, .3, g=-7), verb=.14))

# "Should be the same sort of pieces falling off as you have in these but then with a big thud at the landing": pieces first, then all of it at once,
# and a gap just before it so that nothing covers it.
thud_ = lambda at, g=0: [low(80, 32, .8, at=at, g=g - 6), H('s:00319', at=at, semi=-7, g=g + 1, hp=60), T(EXPLODE, .02, .8, at=at, semi=-5, g=g - 2, lp=1300, hp=70, fo=.5), H(STONE, long=.4, at=at, semi=-6, g=g + 2)]
again('statue-death',
  Pieces_drop_then_all_of_it=lambda: mix(g_('break-rock-breaking-01', 0, -5, -3, .4), rock(4, .15, -7, -2, .6), rock(6, .5, -7, -3, .5), *thud_(1.15, 1), rock(1, 1.25, -9, -4, 1.0), verb=.25, size=1.5, hp=24),
  Arm_off_knees_go_and_down=lambda: mix(rock(2, 0, -6, -1, .5), *block(.4, -5, -6), scrape(.55, .6, -6, -10), *block(.8, -4, -8, 1), *thud_(1.4, 2), sandy(1, 1.5, -10, -4), rock(8, 1.55, -11, -3, .9), verb=.25, size=1.5, hp=24),
  Rains_stone_and_shakes_the_floor=lambda: mix(rock(3, 0, -6, 0, .8), rock(9, .3, -6, -3, .8), g_('break-rock-breaking-02', .7, -4, -5, .4), *thud_(1.25, 2), T('f:explosion-with-debris-367622', .05, 1.9, at=1.25, semi=-6, g=-8, lp=1600, fo=1.2), verb=.28, size=1.7, hp=24))

# No note. A tomb: before there was sand trickling, a breeze, and torches.
again('tomb-air',
  Wind_far_above_the_tomb=under('f:wind-in-bushes-edited-380941', 1, 14, semi=-4, lp=700, hp=150),
  Something_small_in_the_walls=under(AMB('AMBHome_RoomTone_LOOP_01'), 1, 14, (3.1, lambda: chit(0, -15, -3, 1, .3)), (3.45, lambda: chit(0, -18, -2, 2, .3)), (9.6, lambda: chit(0, -17, -5, 3, .3)), lp=1500, hp=150),
  Deep_hum_of_old_stone=under('f:windy-canyon-135447', 0, 12, semi=-7, lp=420, hp=110),
  Hollow_halls=under('f:wind-gust-352421', 1, 14, ev(5, 'f:eerie-wind-410369', .2, 4.2, -14, semi=-7, hp=150, lp=800, fi=1.2, fo=1.8), semi=-2, lp=900, hp=160))

# The turn before.
again('captain-ready',
  Hull_groans_and_he_breathes_in=lambda: mix(timber(0, 0, -9, 1.3, 2), swell(T('g:creature-breath', 0, 1.0, at=.3, semi=-8, g=-1), .7), wave(.2, -13, -6, 1.3), verb=.25, size=1.5),
  Low_drowned_chuckle=lambda: mix(*capt('Laugh', 1, 0, 0, -6, 1.5), *gurgle(.6, -5, -7, .8), verb=.22, size=1.3),
  One_stroke_of_the_ships_bell=lambda: mix(bell_(0, -2, -10), *capt('Effort', 1, .35, -4, -6, 1.0), verb=.3, size=1.8),
  Water_drains_off_him=lambda: mix(wave(0, 0, -3, 1.4), T('f:bubbles-317654', .24, .6, at=.35, semi=-6, g=-4), T('f:bubbles-317654', .24, .6, at=.75, semi=-9, g=-5), H('s:00319', at=1.0, semi=-7, g=-4), links(1.0, -12, -5, .3), verb=.2))
again('root-ready',
  Leaves_draw_together=lambda: mix(swell(T('f:crunchy-footsteps-on-leaves-179339', .5, 2.0, semi=-4, g=0, fo=.1), 1.3), leaf_(1, .2, -8, -3), leaf_(3, .8, -5, -4), bark(.3, 1.0, -10, -7), verb=.15),
  She_draws_a_deep_breath=lambda: mix(swell(T('g:creature-breath', 0, 1.1, semi=-10, g=1), .8), beast(3, .2, -7, -9, 1.1, lp=900), leaf_(2, .5, -11, -4), verb=.2, size=1.3),
  Sap_rises_and_a_pod_swells=lambda: mix(*[H(f'g:slime-bubble-0{1 + i % 3}', at=.26 * i, semi=-9 + 1.5 * i, g=-5 + i, long=.4) for i in range(5)], bark(.1, 1.2, -9, -9, 2), verb=.15),
  Ground_lifts=lambda: mix(swell(T('f:rock-drop-381155', 0, 1.3, semi=-10, lp=600, g=0, fo=.15, hp=60), 1.0), soil(0, .2, -6, -6, .3), soil(1, .6, -4, -6, .3), soil(2, .95, -2, -7, .3), low(45, 65, 1.2, g=-14, fi=.6), verb=.18))
wing = lambda at, g=0, semi=-7: [T(M + 'CLOTHFlp_FlagFlapping_LOOP_01', .3, .46, at=at, semi=semi, g=g, lp=2200, fi=.02, fo=.1), T(WHOOSH[2], 0, .3, at=at, semi=semi - 3, g=g - 3), low(95, 55, .14, at=at + .02, g=g - 9)]
again('queen-ready',
  Great_slow_wingbeats=lambda: mix(*[l for i in range(5) for l in wing(.31 * i - .012 * i * i, -4 + i)], verb=.15, size=1.2),
  Screech_from_above=lambda: mix(*wing(0, -3), *wing(.28, -2), beast(6, .4, 0, -1, 1.0), buzzing(4.5, 1.1, -14, -12, .3), verb=.3, size=1.8),
  Shell_opens_and_she_climbs=lambda: mix(H('g:arsenal-quiver-leather-squeeze-10', semi=-6, g=0), k('wood-heavy', 2, at=.32, semi=-4, g=-4), *[l for i in range(4) for l in wing(.5 + .2 * i, -4 + i, -5)], verb=.15))
again('beetle-ready',
  Heavy_shell_slams_shut=lambda: mix(H('g:arsenal-quiver-leather-squeeze-10', semi=-8, g=-3), k('wood-heavy', 3, at=.5, semi=-3, g=2, hp=130), k('soft-heavy', 1, at=.5, semi=0, g=-5, hp=140), low(120, 65, .14, at=.5, g=-14), verb=.1),
  Rocks_like_a_boulder=lambda: mix(H(STONE, long=.25, semi=-5, g=-4), *[T('f:rock-drop-381155', .3, .62, at=.35 + .4 * i, semi=-4 + i, g=-1 - 2 * i, lp=2000, hp=110, fi=.06, fo=.15) for i in range(3)], soil(1, .4, -9, -4, .3), verb=.1),
  Angry_hiss_then_a_clunk=lambda: mix(T('f:hiss3-343928', .03, .7, semi=-7, g=-6, lp=4500, fo=.25), beast(8, .1, -9, -2, .5), k('wood-heavy', 0, at=.7, semi=-6, g=1), low(110, 50, .18, at=.7, g=-6), verb=.1))

# A crate comes to bits. Before: layers of cracks. Here one of each: a recorded crash, a short one with hardly any tail, and one that is mostly splinters.
again('break-wood',
  One_blow_and_it_is_kindling=lambda: mix(g_('hardware-wood-breaking-02', 0, 0, -5, .7), k('wood-heavy', 1, semi=-6), low(100, 45, .22, g=-4), g_('hardware-wood-falling-05', .12, -9, -4, .6), verb=.06, fo=.15),
  Lid_pops_and_the_sides_fall=lambda: mix(g_('break-wood-hit-01', 0, 0, -4, .3), k('plank-medium', 1, semi=-6), g_('hardware-wood-falling-03', .2, -5, -5, .5), g_('hardware-wood-falling-05', .42, -6, -6, .7), low(95, 45, .2, g=-6), low(80, 42, .2, at=.42, g=-9), verb=.08, fo=.2),
  Splinters_everywhere=lambda: mix(T('f:wood-breaking-109359', 1.04, 1.5, g=0, semi=-3), g_('equipment-wood-twigs-break-01', .03, -4, -3, .4), g_('break-wood-breaking-01', 0, -1, -5, .7), g_('equipment-wood-twigs-break-02', .14, -8, -2, .4), low(110, 48, .2, g=-6), verb=.06, fo=.2),
  Fist_goes_through_a_barn_door=lambda: mix(H('s:00319', semi=-4, g=-1), g_('break-wood-hit-03', 0, 0, -6, .35), g_('hardware-wood-slam-01', .01, -1, -5, .4), g_('break-wood-breaking-04', .03, -4, -7, .9), low(82, 34, .4, g=-2), verb=.12, fo=.25))
again('break-steel',
  Locker_caves_in=lambda: mix(T(M + 'DOORMetl_HatchClose_OS_01', .09, .8, semi=-4, g=0, lp=3500), g_('break-metal-hit-04', 0, 0, -6, .3), k('soft-heavy', 2, semi=-4, g=-2, hp=70), low(90, 38, .3, g=-4), verb=.1, fo=.2),
  Skip_full_of_scrap=lambda: mix(T('f:concrete-and-glass-breaking-in-dumpster-321143', .01, 1.0, semi=-5, g=0, lp=3500, fo=.4), k('metal-heavy', 2, semi=-7, g=-2), low(85, 38, .3, g=-6), verb=.1, fo=.2),
  Torn_open=lambda: mix(H(M + 'METLImpt_MetalObjDrop_OS_02', long=.6, semi=-6, g=-2), g_('break-metal-hit-02', 0, 0, -7, .35), T('g:arsenal-sword-table-leg-scrape-01', 0, .4, at=.06, semi=-9, g=-3, lp=2600), low(95, 42, .25, g=-6), verb=.12, fo=.2),
  Heavy_box_hits_the_floor_in_two=lambda: mix(k('metal-heavy', 4, semi=-6), H('s:00319', semi=-6, g=-2), g3(1, .28, -3, -7, .35), low(78, 36, .3, g=-3), low(90, 45, .2, at=.28, g=-8), verb=.14, fo=.25))
