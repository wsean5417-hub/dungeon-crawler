"""python ghosts.py wraith|lady : a body of bone and dry skin, and cloth that falls over it. -> ten/<name>.npz"""
import sys; from bits import *
def bones(c, lean=0., deep=1.):
    """Ribs and spine from the waist up, skin sunk between them."""
    sp = [V(-.075 + .02 * np.sin(i * .5), .60 + i * .043, 0) for i in range(15)]
    for i, p in enumerate(sp): c.egg(p, [.020, .015, .018], .008); c.cone(p, p + V(-.034, -.010, 0), .008, .004, .005)
    for i in range(10):
        y = 1.135 - i * .043; w = [.075, .108, .130, .142, .148, .148, .142, .132, .118, .10][i]; f = [.052, .075, .090, .098, .100, .094, .078, .05, .02, -.015][i]; z1 = [.014] * 5 + [.020, .034, .055, .08, .10][:5][0:5]; z1 = z1[i]; a = np.linspace(0, 1, 16)
        th = np.radians(170) * (1 - a) + np.arcsin(min(1, z1 / w)) * a; P = np.stack([-.012 + np.cos(th) * (f + .012 + (.075 - f - .0) * (1 - a) * 0 + (0)) * np.where(np.cos(th) > 0, 1, .068 / (f + .012 + 1e-3)), y - .055 * np.sin(a * 2.2) - .02 * a, np.sin(th) * w], -1); c.path(P, np.interp(a, [0, .5, 1], [.0085, .0078, .0095]), .005, both=True)
    c.path([[.052, 1.125, 0], [.082, 1.04, 0], [.092, .93, 0]], [.015, .013, .011], .010); c.path([[.05, 1.135, .012], [.058, 1.158, .07], [-.02, 1.165, .165]], [.012, .009, .012], .008, both=True); c.path([[-.09, 1.13, .06], [-.095, 1.02, .10], [-.06, 1.15, .16]], [.010, .010, .012], .02, both=True)
    c.egg([-.01, 1.02, 0], [.045, .13, .085], .02)
    c.path([[-.055, 1.14, 0], [-.045, 1.20, 0], [-.012, 1.27, 0]], [.024, .021, .024], .012); c.path(curve([.045, 1.145, .014], [-.02, 1.285, .048], [.02, 1.21, .026]), T(.0068, .0085, 8), .006, both=True); c.path([[.030, 1.15, 0], [.022, 1.24, 0]], [.012, .013], .008)
def arm(c, b, sh, el, wr, d, n, side, **k):
    sh, el, wr = V(*sh), V(*el), V(*wr); c.egg(sh, [.030, .030, .030], .02); m = (sh + el) / 2; c.path([sh, sh * .7 + el * .3, m, el], [.024, .021, .016, .017], .012); c.egg(el, [.022, .022, .022], .010); f = unit(wr - el); q = unit(np.cross(f, V(*n))); c.path([el + q * .008, el * .6 + wr * .4 + q * .013, wr + q * .009], [.017, .0125, .010], .006); c.path([el - q * .008, el * .6 + wr * .4 - q * .012, wr - q * .009], [.016, .0115, .010], .006); hand(c, b, wr, d, n, side, **k)
def form(arms, head=(.118, .135, .100), hood=.0):
    """What the cloth falls on: the same body with no gaps in it."""
    c = Clay([-.35, .45, -.55], [.75, 1.62, .55], .016); c.egg([.035, 1.385, 0], [head[0] + hood, head[1], head[2]], .03); c.egg([.055, 1.29, 0], [.080, .085, .062], .04); c.cone([-.02, 1.25, 0], [-.02, 1.13, 0], .055, .07, .05); c.egg([-.01, 1.03, 0], [.108, .155, .150], .05); c.egg([-.02, .82, 0], [.095, .17, .125], .06); c.cone([-.01, 1.125, .06], [-.01, 1.125, .165], .055, .045, .03, both=True)
    for sh, el, wr in arms: c.path([sh, el, wr], [.040, .032, .026], .02)
    v, f = c.skin(); o = outward(v, f); print('inside out' if o[1] is not f else 'right way out', flush=True); return o
def disc(o, r, rag, slit=0., step=.0145, hood=.05):
    """A round sheet lying flat over the head, woven evenly, ragged at the edge, open to the front if slit."""
    k = int(r / step) + 1; g = np.arange(-k, k + 1) * step; X, Z = np.meshgrid(g, g, indexing='ij'); P = np.stack([X, 0 * X, Z], -1).reshape(-1, 3); f = grid_faces(2 * k + 1, 2 * k + 1); q = P[f].mean(1); a = np.arctan2(q[:, 2], q[:, 0]); d = np.hypot(q[:, 0], q[:, 2]); f = f[(d < r * rag(a)) & ((np.abs(a) > slit) | (d < hood))]
    P[:, 1] -= 1.9 * np.minimum(np.hypot(P[:, 0], P[:, 2]), .085) ** 2; used, inv = np.unique(f, return_inverse=True); return P[used] + o, inv.reshape(-1, 3), np.hypot(P[used, 0], P[used, 2])
def wraith():
    c = Clay([-.25, .5, -.55], [.80, 1.33, .55], .0034); b = Clay([.2, .5, -.55], [.95, 1.4, .55], .003)
    bones(c); arm(c, b, [-.01, 1.13, .175], [.16, 1.00, .315], [.40, 1.07, .27], [1, .16, -.12], [-.1, 1, .15], 1, size=1.22, curl=(.10, .16, .26, .42), nail=.055, spread=.30); arm(c, b, [-.01, 1.13, -.175], [.13, .93, -.30], [.35, .90, -.24], [1, -.22, .12], [.1, 1, -.1], -1, size=1.22, curl=(.38, .30, .42, .55), nail=.055, spread=.22)
    body = c.skin(); head, teeth, eyes = skull([.045, 1.375, 0], 1.18, .52, .35, nod=.10); on = [form([([-.01, 1.13, .175], [.16, 1.00, .315], [.40, 1.07, .27]), ([-.01, 1.13, -.175], [.13, .93, -.30], [.35, .90, -.24])], hood=.02)]
    # One round sheet, cut open at the front, thrown over him. Nobody shaped these folds.
    rng = np.random.default_rng(3); cuts = [(rng.random() * 6.28 - 3.14, .45 + rng.random() * .3) for _ in range(24)]
    P, f, r = disc([.03, 1.566, 0], 1.06, lambda a: .84 + .11 * np.sin(a * 23) * np.sin(a * 7 + 1) + .06 * np.sin(a * 61 + 2), slit=.50, hood=.155); q = P[f].mean(1); a = np.arctan2(q[:, 2], q[:, 0] + .01); d = np.hypot(q[:, 0] + .01, q[:, 2])
    keep = np.ones(len(f), bool)
    for c0, top in cuts: keep &= ~((np.abs(a - c0) * d < .008) & (d > top * 1.02))
    f = f[keep]; pins = np.where(r < .03, 1., 0.); W = drape(P, f, on, pins, 56, (-2.2, -9.2, 0), gap=.012, stiff=10, bend=.25, air=1.5); used = np.unique(f); print('cloth', W[used].min(0), W[used].max(0))
    cloak = finer(W, f)
    # What is left of a robe, from the ribs down, blown back.
    n, m = 60, 180; a = np.linspace(0, 2 * np.pi, m, endpoint=False); t = np.linspace(0, 1, n)[:, None]; fold = 1 + np.interp(t, [0, .2, 1], [.02, .10, .18]) * np.sin(a * 15 + np.sin(a * 4) * 2)[None]; P = np.stack([-.02 + np.cos(a) * np.interp(t, [0, 1], [.112, .30]) * fold, .90 - t * .78 + .05 * np.sin(a * 3)[None] * (1 - t), np.sin(a) * np.interp(t, [0, 1], [.150, .33]) * fold], -1); f = grid_faces(n, m, True); pins = np.zeros((n, m)); pins[:2] = 1; rag = .78 + .16 * np.sin(a * 13) * np.sin(a * 5 + 1) + .07 * np.sin(a * 41); f = f[(t < rag[None]).reshape(-1)[f].all(1)]; q = P.reshape(-1, 3)[f].mean(1); aa = np.arctan2(q[:, 2], q[:, 0] + .02); keep = np.ones(len(f), bool)
    for _ in range(12): keep &= ~((np.abs(aa - (rng.random() * 6.28 - 3.14)) < .035) & (q[:, 1] < .78 - rng.random() * .3))
    robe = drape(P.reshape(-1, 3), f[keep], on, pins.reshape(-1), 40, (-3.6, -8.4, 0), gap=.01, stiff=9, bend=.2, air=1.5); under = finer(robe, f[keep])
    e = [ball(p, .0095) for p in eyes]; ch = []; line = curve([.075, 1.16, .10], [.13, .66, -.10], [.17, .98, .02], 15)
    for i in range(14):
        p, q = line[i], line[i + 1]; d = unit(q - p); s = unit(np.cross(d, V(1, 0, 0))) if i % 2 else unit(np.cross(d, V(0, 0, 1))); th = np.linspace(0, 2 * np.pi, 15); mid = (p + q) / 2; ch.append(tube(mid + np.cos(th)[:, None] * d * .029 + np.sin(th)[:, None] * s * .014, .0048, 7))
    return dict(flesh=join(body, head), bone=join(b.skin(), teeth), cloth=join(cloak, under), eye=join(*e), iron=join(*ch))
def lady():
    c = Clay([-.25, .5, -.55], [.80, 1.33, .55], .0034); b = Clay([.0, .4, -.55], [.95, 1.45, .55], .003); bones(c)
    c.egg([-.005, 1.02, 0], [.088, .15, .125], .02); lamp = V(.44, .60, -.21)
    arm(c, b, [-.01, 1.125, .165], [.14, .93, .29], [.36, 1.05, .235], [.55, .85, -.10], [-.85, .52, .1], 1, size=1.12, curl=(.10, .12, .20, .30), nail=.05, spread=.34, thumb=.2); arm(c, b, [-.01, 1.125, -.165], [.12, .90, -.265], [.36, .885, -.215], [1, -.30, .02], [.25, 1, 0], -1, size=1.12, curl=(.62, .66, .70, .74), nail=.045, spread=.10)
    body = c.skin(); head, teeth, eyes = skull([.045, 1.375, 0], 1.12, .40, 1., nod=.06); on = [form([([-.01, 1.125, .165], [.14, .93, .29], [.36, 1.05, .235]), ([-.01, 1.125, -.165], [.12, .90, -.265], [.36, .885, -.215])])]
    # The gown: held along the shoulders, far more cloth than she needs, let go below.
    n, m = 76, 200; a = np.linspace(0, 2 * np.pi, m, endpoint=False); t = np.linspace(0, 1, n)[:, None]; y = 1.155 - t * .98; w = np.interp(t, [0, .10, .30, .45, 1], [.150, .188, .176, .160, .40]); dp = np.interp(t, [0, .10, .30, .45, 1], [.092, .134, .134, .124, .36]); fold = 1 + np.interp(t, [0, .3, .5, 1], [0, .03, .10, .16]) * np.sin(a * 19 + np.sin(a * 3) * 2)[None]; low = np.where(np.cos(a) > 0, .085 * np.cos(a) ** 3, .02)[None] * np.interp(t, [0, .3], [1, 0])
    P = np.stack([-.01 + np.cos(a) * dp * fold, y - low, np.sin(a) * w * fold], -1); f = grid_faces(n, m, True); pins = np.zeros((n, m)); pins[0] = 1; pins[1] = .8; row = int(.42 * n); pins[row - 1:row + 1] = .55; rag = .90 + .08 * np.sin(a * 17) * np.sin(a * 5 + 1) + .05 * np.sin(a * 47); q = (np.linspace(0, 1, n)[:, None] < rag[None]).reshape(-1)[f].all(1); f = f[q]
    G = drape(P.reshape(-1, 3), f, on, pins.reshape(-1), 46, (-2.4, -8.6, 0), gap=.010, stiff=9, bend=.2, air=1.5); out = [finer(G, f)]
    # Bell sleeves, hung from the arm.
    for sh, el, wr, s in (([-.01, 1.125, .165], [.14, .93, .29], [.36, 1.05, .235], 1), ([-.01, 1.125, -.165], [.12, .90, -.265], [.36, .885, -.215], -1)):
        line = np.concatenate([np.linspace(V(*sh) + [0, .0, -.01 * s], el, 22)[:-1], np.linspace(el, V(*wr) - (V(*wr) - V(*el)) * .10, 24)]); line = np.array([np.mean(line[max(0, i - 4):i + 5], 0) for i in range(len(line))]); nn, mm = len(line), 72; tt = np.linspace(0, 1, nn); d = np.gradient(line, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; up = V(0, 1, 0) - d * d[:, 1:2]; up /= np.linalg.norm(up, axis=1)[:, None]; sd = np.cross(d, up); aa = np.linspace(0, 2 * np.pi, mm, endpoint=False); r = np.interp(tt, [0, .35, .6, 1], [.045, .046, .062, .115])[:, None]
        cx, cy = np.sin(aa)[None], np.cos(aa)[None]; P = line[:, None] + (cx * r * .8)[..., None] * sd[:, None] + ((cy - 1) * r + .026)[..., None] * up[:, None]; pins = np.zeros((nn, mm)); pins[0] = 1; pins[:, [0]] = .9; pins[:, [1, -1]] = .5; f = grid_faces(nn, mm, True); rg = 1 - .10 * (np.sin(aa * 9 + s) > .55) - .05 * np.sin(aa * 5) ** 2; q = (tt[:, None] <= rg[None]).reshape(-1)[f].all(1); f = f[q]; W = drape(P.reshape(-1, 3), f, on, pins.reshape(-1), 32, (-1.6, -9.2, 0), gap=.009, stiff=9, bend=.2); out.append(finer(W, f))
    # Her veil: a round sheet from the crown, put back from her face.
    P, f, r = disc([.012, 1.532, 0], .84, lambda a: .88 + .1 * np.sin(a * 19) * np.sin(a * 6), slit=1.02); W = drape(P, f, on + [thin(join(*out), .12)], np.where(r < .05, 1., 0.), 46, (-2.4, -8.8, 0), gap=.012, stiff=9, bend=.15, air=1.5); veil = finer(W, f)
    # Hair: some hundreds of wet strands that fall from a parting.
    rng = np.random.default_rng(5); hair = []
    for i in range(360):
        s = 1 if i % 2 else -1; u = rng.random(); th = .55 + u * 1.75; R = V(.098, .104, .083); o = V(.022, 1.415, 0); top = o + R * V(.75 - u * 1.3, 1.0, .06 * s) / np.linalg.norm(V(.75 - u * 1.3, 1.0, .06)) ; e1 = o + V(np.cos(th) * .098, -.02 + .01 * rng.normal(), np.sin(th) * .094 * s); L = .28 + rng.random() * .32 + u * .12; e2 = e1 + V(-.01 - u * .05 + rng.normal() * .012 + .02 * (1 - u), -L * .5, s * (.012 + .012 * rng.random())); e3 = e2 + V(.03 * (1 - u) - .07 * u + rng.normal() * .025, -L * .5, s * rng.normal() * .022); mid = (top + e1) / 2; mid = o + unit(mid - o) * np.linalg.norm((mid - o)) * 1.17
        k = PchipInterpolator([0, .16, .36, .68, 1], np.array([top, mid, e1, e2, e3]))(np.linspace(0, 1, 22)); k[:, 0] += .004 * np.sin(np.linspace(0, 9, 22) + i); hair.append(tube(k, np.r_[T(.0032, .0036, 11), T(.0036, .0006, 11)] * (.7 + rng.random() * .8), 5))
    # A crown of thin gold thorns.
    th = np.linspace(0, 2 * np.pi, 60); C = lambda th, y, r=1.: np.stack([.022 + np.cos(th) * .130 * r, np.full_like(th, 1.470 + y) + .010 * np.cos(th), np.sin(th) * .114 * r], -1); crown = [tube(C(th, .004 * np.sin(th * 9)), .0042, 8), tube(C(th, -.004 * np.sin(th * 9 + 1), 1.02), .0036, 8)]
    for i in range(13): q = i / 13 * 2 * np.pi; h = .045 + .040 * max(0, np.cos(q)) ** 2 + .012 * (i % 2); p = C(np.array([q]), 0)[0]; o = V(np.cos(q), 0, np.sin(q)); crown.append(tube(curve(p, p + V(0, h, 0) + o * .020, p + V(0, h * .5, 0) + o * .024, 8), T(.0048, .0006, 8), 7))
    # The lantern on its ring, under her fingers.
    x, y, z = lamp; g = [tube([[x + .052 * np.cos(q), y - .065, z + .052 * np.sin(q)], [x + .056 * np.cos(q), y + .065, z + .056 * np.sin(q)]], .0042, 7) for q in np.arange(6) / 6 * 2 * np.pi]; hexa = lambda yy, r, k=.005: tube([[x + r * np.cos(q), yy, z + r * np.sin(q)] for q in np.arange(7) / 6 * 2 * np.pi], k, 7); g += [hexa(y - .065, .054), hexa(y + .065, .058), hexa(y, .055, .0025), loft([(V(x, y + .066, z), .064, .064), (V(x, y + .085, z), .046, .046), (V(x, y + .118, z), .012, .012)], thick=.003, na=6), loft([(V(x, y - .082, z), .062, .062), (V(x, y - .066, z), .055, .055)], thick=.004, na=6), ball(V(x, y + .122, z), .009)]; q = np.linspace(0, 2 * np.pi, 25); g.append(tube(np.stack([np.full_like(q, x), y + .165 + .040 * np.cos(q), z + .034 * np.sin(q)], -1), .0036, 7)); flame = ball(V(x, y - .012, z), V(.017, .036, .017))
    return dict(flesh=join(body, head), bone=join(b.skin(), teeth), cloth=join(*out), veil=veil, hair=join(*hair), gold=join(*crown), iron=join(*g), eye=join(*[ball(p, .0085) for p in eyes]), flame=flame)
if __name__ == '__main__':
    name = sys.argv[1]; m = globals()[name](); np.savez(f'ten/{name}.npz', **{f'{k}_{t}': v[i] for k, v in m.items() for i, t in enumerate('vf')}); print(name, {k: len(v[1]) for k, v in m.items()})
