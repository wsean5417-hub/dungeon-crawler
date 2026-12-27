"""The bosses' tunes, on recorded instruments, after the ones picked from the ideas and the notes about them."""
from mix import T
from music import D, Song
from spec import sound

def horn(s, at, beats, note, g=0, pan=0):
    """The recorded trumpet note (an E above middle C), moved to any pitch."""
    semi = note - 64; n = beats * s.beat
    s.hit('f:trumpet-e4-369912', at, g, pan, a=.09, b=.09 + n * 2 ** (semi / 12), semi=semi, fi=.012, fo=.06)
anvil = lambda s, at, g=-12, pan=0, k=0: s.hit('v:Anvil_Hit1_v2_rr1_Mid.wav', at, g, pan, semi=k)
boots = lambda s, at, g=-12: s.hit('m:FEETHmn_ShoeConcreteWalk_OS_01', at, g, semi=-3)
clank = lambda s, at, g=-16, pan=0, k=0: s.hit(D['brake'], at, g, pan, semi=k)

def parade(tight):
    """"Like this, but a bit more regimented and repetitive": the same two bars, and the call every fourth."""
    s = Song(112, 32)
    for bar in range(8):
        at = bar * 4; root = (38, 38, 41, 38)[bar % 4]
        s.pattern('x.oox.xxx.ooxoxo' if not tight else 'xooox.ooxooox.xx', .25, lambda b, v, n: s.hit(D['snare'], b, -9 + v * .6, .15, semi=1), at, at + 4)
        for t in range(4): boots(s, at + t, -12 if t % 2 else -9)
        for t in (0, 2): s.hit(D['big'], at + t, -6); s.note('bass', at + t, .9, root, -5)
        if tight:
            for t in (1, 3): s.note('organ', at + t, .35, root + 12, -10)
        if bar % 2 == 0:
            for t, n, d in ((0, 62, .5), (.5, 62, .5), (1, 62, .5), (1.5, 69, 2.3)): horn(s, at + t, d * .9, n, -8 if bar % 4 == 0 else -13, -.2)
    return s.done(hall=.22, seconds=1.8)

def gate(chains):
    """"Locked gate": three heavy blows, iron, and a bell now and then."""
    s = Song(72, 32)
    for bar in range(8):
        at = bar * 4; root = 38 + (0, 0, 1, 0, 3, 3, 1, 0)[bar]
        for t in (0, 1, 3):
            s.hit(D['huge'] if t == 0 else D['big'], at + t, -4 if t == 0 else -7)
            if chains: s.note('hardpiano', at + t, .9, root - 12, -7); s.note('hardpiano', at + t, .9, root - 5, -10)
            else: s.note('organ', at + t, .8, root + 7, -9)
        s.pattern('..x...xx', .5, lambda b, v, n: clank(s, b, -17, .4 if n % 2 else -.4, -5), at, at + 4)
        s.note('bass', at, 3.8, root, -6, fo=.5)
        if bar % 2: s.note('bell', at + 2, 3, root + 12, -9); s.hit(D['gong'], at + 2, -22, semi=-5, fo=1.5, b=2.5)
        if chains: s.hit('m:CHAINMvmt_ChainsCreepy_OS_01', at + 2, -18, -.3, b=1.2)
    return s.done(hall=.35, seconds=3.0, bright=3000)

def answer(instruments):
    """One line, then the same line from the other side, a touch higher or lower and the other way round."""
    s = Song(140, 64)
    ask = ((0, 62), (.5, 64), (1, 65), (1.5, 69), (2.5, 67), (3, 65))
    for bar in range(16):
        at = bar * 4; left = bar % 2 == 0
        inst = instruments[0 if left else 1]
        up = (0, 0, -2, 1)[bar // 4]
        line = ask if left else [(t, n) for (t, _), (_, n) in zip(ask, reversed(ask))]
        for t, n in line:
            x = n + up + (0 if left else 1)
            s.note(inst, at + t, .9 if inst == 'harp' else .7, x, -6, -.7 if left else .7)
            if bar >= 8: s.note(inst, at + t + .25, .5, x + (7 if left else -5), -16, .7 if left else -.7)
        for t in (0, .75, 1.5): s.hit(D['tom'], at + t + (0 if left else 2), -9, -.6 if left else .6, semi=-3 if left else 2)
        for t in range(4): s.hit(D['big'], at + t, -13)
        s.pattern('x.xx.xx.', .5, lambda b, v, n: s.note('pick', b, .4, 38 + up, -8), at, at + 4)
        s.hit(D['snare'], at + 2, -13)
    return s.done(hall=.2, seconds=1.6)

def smithy(brass):
    """"Like the blacksmith kind of vibe, lean more into that": the anvil carries the tune's beat."""
    s = Song(96 if not brass else 104, 32)
    song = ((0, 50), (1, 50), (1.5, 53), (2, 55), (3, 50))
    for bar in range(8):
        at = bar * 4
        for t, n in song:
            s.hit(D['timp'], at + t, -12, semi=n - 50)
            if brass and bar % 4 > 1: horn(s, at + t, .5, n + 12 + (8 if bar % 4 == 3 else 7) - 7, -12, .2)
            elif not brass: s.note('bass', at + t, .6, n - 12, -7)
        s.hit(D['big'], at, -5); s.hit(D['big'], at + 2, -9)
        # The smith's rhythm: a full blow, then the little bounces of the hammer.
        for t, g, k in ((1, -7, 0), (1.5, -17, 2), (1.75, -19, 2), (3, -7, 0), (3.25, -18, 2), (3.5, -15, 2)): anvil(s, at + t, g, -.35, k)
        if bar % 2: anvil(s, at + 2, -13, .45, -5); s.hit('f:hammering-anvil-bounce-395863', at + 2, -17, .45, b=.8)
        if bar % 4 == 3: s.hit('f:coffee-machine-steam-153290', at + 2, -20, .2, a=1, b=2.2, hp=1500, fi=.05, fo=.5)
        if not brass:
            for t in (0, 2): s.hit('m:VOXEfrt_Male01Effort_OS_01', at + t, -15, .15, semi=-6 - t)
    return s.done(hall=.22, seconds=1.8, bright=4500)

sound('bosses', 'commander-theme', 'music', Parade_ground_on_real_drums=lambda: parade(False), Tighter_march=lambda: parade(True))
sound('bosses', 'warden-theme', 'music', Locked_gate_on_organ=lambda: gate(False), Locked_gate_in_chains=lambda: gate(True))
sound('bosses', 'twins-theme', 'music', Harp_and_marimba=lambda: answer(('harp', 'marimba')), Two_pianos=lambda: answer(('piano', 'hardpiano')))
sound('bosses', 'foreman-theme', 'music', Smithy_work_song=lambda: smithy(False), Anvils_and_brass=lambda: smithy(True))
