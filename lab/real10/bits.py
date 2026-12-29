"""What the undead share: thin plates, cloth that really falls, hands, and a skull. x ahead, y up, z to the side."""
import numpy as np, bpy, time
from scipy.interpolate import PchipInterpolator
from sdf import Clay, curve
T = lambda r0, r1, n, p=1: r0 + (r1 - r0) * np.linspace(0, 1, n) ** p
V = lambda *a: np.array(a, float)
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
def join(*ms):
    vs, fs, n = [], [], 0
    for v, f in ms: vs.append(np.asarray(v, float)); fs.append(np.asarray(f) + n); n += len(v)
    return np.concatenate(vs), np.concatenate(fs)
def grid_faces(n, m, wrap=False):
    i, j = np.meshgrid(np.arange(n - 1), np.arange(m if wrap else m - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); k = (j + 1) % m; a, b, c, d = i * m + j, i * m + k, (i + 1) * m + k, (i + 1) * m + j; return np.r_[np.c_[a, b, c], np.c_[a, c, d]]
def outward(v, f):
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]; return (v, f if np.einsum('ij,ij->', a, np.cross(b, c)) > 0 else f[:, ::-1])
def tube(pts, r, sides=10):
    pts = np.asarray(pts, float); r = np.broadcast_to(r, len(pts)); d = np.gradient(pts, axis=0); d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9; up = V(.13, .97, .21); u = np.cross(d, up); u /= np.linalg.norm(u, axis=1)[:, None] + 1e-9; w = np.cross(d, u); a = np.linspace(0, 2 * np.pi, sides, endpoint=False)
    v = (pts[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * w[:, None])).reshape(-1, 3); f = grid_faces(len(pts), sides, True); n = len(v); caps = [[n, (j + 1) % sides, j] for j in range(sides)] + [[n + 1, n - sides + j, n - sides + (j + 1) % sides] for j in range(sides)]; return outward(np.r_[v, pts[:1], pts[-1:]], np.r_[f, caps])
def solid(P, thick, wrap=False):
    """A sheet with a front and a back: P is n by m by 3."""
    n, m = P.shape[:2]; du = np.gradient(P, axis=0); dv = np.gradient(P, axis=1)
    if wrap: dv = (np.roll(P, -1, 1) - np.roll(P, 1, 1)) / 2
    N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2)[..., None] + 1e-12; A, B = P.reshape(-1, 3), (P - N * thick).reshape(-1, 3); f = grid_faces(n, m, wrap); k = n * m; F = [f, f[:, ::-1] + k]
    def rim(ids):
        ids = np.array(ids); a, b = ids[:-1], ids[1:]; F.append(np.c_[a, a + k, b + k]); F.append(np.c_[a, b + k, b])
    e = list(range(m)) + ([0] if wrap else []); rim(e); rim([(n - 1) * m + j for j in e][::-1])
    if not wrap: rim([i * m for i in range(n)][::-1]); rim([i * m + m - 1 for i in range(n)])
    return outward(np.r_[A, B], np.concatenate(F))
def loft(rings, a0=-180, a1=180, thick=.005, shape=None, nt=26, na=72, roll=(0, 0), way=None, top=None):
    """rings: (centre, how far ahead, how far to the side[, tilt]). way = (ahead, side) as directions. A rolled edge at either end."""
    t = np.linspace(0, 1, len(rings)); C = PchipInterpolator(t, np.array([r[0] for r in rings], float))(np.linspace(0, 1, nt)); R = PchipInterpolator(t, np.array([[r[1], r[2]] for r in rings], float))(np.linspace(0, 1, nt)); u, w = way or (V(1, 0, 0), V(0, 0, 1)); wrap = a1 - a0 >= 360; a = np.radians(np.linspace(a0, a1, na, endpoint=not wrap)); q = np.linspace(0, 1, nt)[:, None]
    s = np.ones((nt, na)) if shape is None else shape(a[None], q); P = C[:, None] + (R[:, 0:1] * np.cos(a) * s)[..., None] * u + (R[:, 1:2] * np.sin(a) * s)[..., None] * w
    if top is not None: P = P + top(a[None], q)
    out = [solid(P, thick, wrap)]
    for row, r in ((0, roll[0]), (-1, roll[1])):
        if r: L = P[row]; out.append(tube(np.r_[L, L[:1]] if wrap else L, r, 8))
    return join(*out)
def limb(A, B, ahead, rings, **k):
    """Round a line from A to B: rings are (how far along, front, side)."""
    A, B = V(*A), V(*B); d = unit(B - A); u = unit(np.array(ahead) - d * np.dot(ahead, d)); return loft([(A + (B - A) * r[0], r[1], r[2]) for r in rings], way=(u, np.cross(d, u)), **k)
def ball(c, r, n=10, m=18):
    r = np.broadcast_to(r, 3); a, b = np.meshgrid(np.linspace(1e-3, np.pi - 1e-3, n), np.linspace(0, 2 * np.pi, m, endpoint=False), indexing='ij'); return outward((np.stack([np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b)], -1).reshape(-1, 3) * r + c), grid_faces(n, m, True))
def drape(P, f, on, pins, frames=45, pull=(0, -9.8, 0), gap=.010, stiff=8, bend=.4, own=False, mass=.25, air=2, shrink=0):
    """Lets cloth fall over things. pins: how firmly each corner is held, 0 to 1."""
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    sc = bpy.context.scene; sc.gravity = (pull[0], -pull[2], pull[1]); sc.frame_start, sc.frame_end = 1, frames
    def add(name, v, f): me = bpy.data.meshes.new(name); me.from_pydata(np.c_[v[:, 0], -v[:, 2], v[:, 1]].tolist(), [], np.asarray(f).tolist()); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
    for i, (v, q) in enumerate(on): o = add(f'on{i}', v, q); m = o.modifiers.new('c', 'COLLISION'); o.collision.thickness_outer = gap; o.collision.cloth_friction = 12; o.collision.damping = .5
    o = add('cloth', P, f); g = o.vertex_groups.new(name='pin'); [g.add([int(i)], float(pins[i]), 'REPLACE') for i in np.nonzero(pins)[0]]; m = o.modifiers.new('cloth', 'CLOTH'); s = m.settings; s.quality = 5; s.mass = mass; s.air_damping = air; s.tension_stiffness = s.compression_stiffness = stiff; s.shear_stiffness = stiff * .5; s.bending_stiffness = bend; s.vertex_group_mass = 'pin'; s.shrink_min = shrink; m.collision_settings.distance_min = gap * .7; m.collision_settings.collision_quality = 2; m.collision_settings.use_self_collision = own; m.collision_settings.self_distance_min = .004; m.point_cache.frame_start, m.point_cache.frame_end = 1, frames
    t0 = time.time()
    for i in range(1, frames + 1):
        sc.frame_set(i)
        if i % 10 == 0: print('fall', len(P), i, round(time.time() - t0), flush=True)
    me = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); w = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', w); w = w.reshape(-1, 3); return np.c_[w[:, 0], w[:, 2], -w[:, 1]]
def thin(m, much=.3, seed=1):
    """Coarser, for things to fall on."""
    import bmesh; me = bpy.data.meshes.new('t'); me.from_pydata(m[0].tolist(), [], m[1].tolist()); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'DECIMATE'); d.ratio = min(much, 7000 / len(m[1])); q = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); v = np.array([x.co[:] for x in q.vertices]); f = np.array([p.vertices[:] for p in q.polygons if len(p.vertices) == 3]); bpy.data.objects.remove(o); return v, f
def finer(v, f, n=1):
    import bmesh; me = bpy.data.meshes.new('t'); me.from_pydata(v.tolist(), [], f.tolist()); o = bpy.data.objects.new('t', me); bpy.context.scene.collection.objects.link(o); d = o.modifiers.new('d', 'SUBSURF'); d.levels = n; m2 = o.modifiers.new('t', 'TRIANGULATE'); q = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); a = np.empty(len(q.vertices) * 3); q.vertices.foreach_get('co', a); b = np.empty(len(q.polygons) * 3, int); q.polygons.foreach_get('vertices', b); bpy.data.objects.remove(o); return a.reshape(-1, 3), b.reshape(-1, 3)
def skull(o, s=1.12, gape=.3, flesh=0., step=.0026, nod=0):
    """flesh: 0 is bare bone, 1 is skin dried on to it. nod turns the face down."""
    c = Clay([-.17, -.28, -.13], [.17, .15, .13], step); t = Clay([-.0, -.24, -.06], [.14, -.04, .06], step * .7); f = flesh
    c.egg([-.022, .034, 0], [.095, .078, .073], .02); c.egg([.036, .034, 0], [.055, .058, .061], .035); c.egg([-.075, .005, 0], [.045, .05, .055], .03); c.egg([.020, -.022, 0], [.062, .045, .054], .03)
    c.path(curve([.090, .010, .0], [.050, .006, .064], [.094, .026, .046], 16), T(.0105, .010, 16), .016, both=True); c.egg([.012, .002, .080], [.034, .036, .012 - .004 * f], .018, cut=True, both=True)
    c.egg([.060, -.052, 0], [.036, .040, .033], .02); c.egg([.062, -.038, .042], [.026, .017, .020], .016, both=True); c.path(curve([.060, -.034, .054], [-.020, -.024, .070], [.018, -.034, .078], 14), T(.0125, .0075, 14), .012, both=True); c.path(curve([.050, .004, .062], [.060, -.032, .054], [.046, -.014, .064], 8), T(.008, .010, 8), .010, both=True)
    c.egg([.086, -.010, .031], [.030, .0205 - .003 * f, .0225], .008, cut=True, both=True)
    c.path([[.084, .006, 0], [.097, -.018, 0]], [.009, .0065], .006); c.egg([.096, -.036, .0065], [.019, .0155 - .004 * f, .0065], .004, cut=True, both=True)
    if f: c.path([[.094, -.016, 0], [.102, -.030, 0]], [.007, .006], .006); c.path([[.092, -.036, .013], [.08, -.046, .017]], [.004, .004], .006, both=True)
    h = V(-.012, -.042, 0); co, si = np.cos(gape), np.sin(gape)
    def jaw(p): p = V(*p) - h; return V(p[0] * co + p[1] * si, -p[0] * si + p[1] * co, p[2]) + h
    c.path([jaw(q) for q in PchipInterpolator([0, 1, 2, 3, 4], np.array([[-.012, -.042, .064], [-.002, -.085, .058], [.034, -.106, .043], [.074, -.114, .018], [.080, -.114, 0]]))(np.linspace(0, 4, 18))], np.interp(np.linspace(0, 4, 18), range(5), [.0095, .0135, .0135, .0145, .0155]), .010, both=True); [c.cone(jaw([-.008, -.05, z]), jaw([.012, -.088, z - .003]), .010, .012, .012, both=True) for z in (.061,)]; c.egg(jaw([.086, -.124, 0]), [.014, .012, .022], .012)
    c.path([jaw([.080, -.100, 0]), jaw([.072, -.098, .018]), jaw([.045, -.095, .036])], [.009, .009, .008], .008, both=True)
    for i in range(7):
        a = (i + .5) / 7 * 1.25; w = .0062 - .0004 * i; p = V(.052 + .036 * np.cos(a), -.074, .033 * np.sin(a)); q = V(.048 + .034 * np.cos(a), -.093, .032 * np.sin(a)); sway = V(0, 0, .0011 * np.sin(i * 7.3)); L = .013 + .002 * np.sin(i * 5)
        t.cone(p, p + V(.001, -L, 0) + sway, w * .75, w * .62, .0012, both=True); t.cone(jaw(q), jaw(q + V(.002, L, 0) + sway), w * .72, w * .55, .0012, both=True)
    if f:  # skin drawn tight, and torn where the mouth has opened too far
        for x, z in ((.030, .056), (.044, .049), (.057, .041)): a, b = V(x, -.052, z), jaw([x - .006, -.100, z - .006]); c.path(curve(a, b, (a + b) / 2 - V(.004, 0, .007)), np.r_[T(.0085, .0032, 4), T(.0032, .0075, 4)], .009, both=True)
        c.path([[.088, .004, .010], [.092, .004, .032], [.078, -.002, .052]], [.005, .006, .005], .006, both=True); c.path([[.085, -.028, .014], [.086, -.031, .034], [.072, -.028, .052]], [.004, .005, .005], .006, both=True)
    cn, sn = np.cos(nod), np.sin(nod); put = lambda m: ((np.c_[m[0][:, 0] * cn + m[0][:, 1] * sn, -m[0][:, 0] * sn + m[0][:, 1] * cn, m[0][:, 2]]) * s + o, m[1]); return put(c.skin()), put(t.skin()), [put((np.array([[.066, -.010, z]]), None))[0][0] for z in (.030, -.030)]
def hand(c, b, wr, d, n, side, size=1., curl=(.35, .3, .4, .5), nail=.05, spread=.16, thumb=.5):
    """Bones with skin on: d is where it points, n is out of the back of the hand, side is +1 for a left hand."""
    d, n = unit(d), V(*n); n = unit(n - d * np.dot(n, d)); w = np.cross(d, n) * side; wr = V(*wr); k = .007; R = lambda v, a: v * np.cos(a) - n * np.sin(a)
    for q in (-1, 0, 1): c.egg(wr + w * q * .012 * size + d * .008, [.013 * size] * 3, .010)
    for i in range(4):
        q = (1.5 - i) / 1.5; k0 = wr + w * q * .012 * size + d * .015 * size; k1 = wr + (d * (.092 - .006 * abs(i - 1)) + w * q * .036 + n * .004) * size; c.path([k0, (k0 + k1) / 2 + n * .003, k1], [.0095 * size, .0075 * size, .0115 * size], k); u = unit(d + w * q * spread); a = curl[i]; p = k1; Ls = np.array([.050, .036, .027]) * size * [.93, 1.06, 1, .84][i]
        for j, L in enumerate(Ls): e = p + R(u, a * (j + .4)) * L; c.path([p, (p + e) / 2, e], [.0100 * size - j * .0015, .0068 * size - j * .0008, .0092 * size - j * .0016], .004); p = e
        g = R(u, a * 2.6); b.path(curve(p - g * .012, p + g * nail, p + g * nail * .6 + n * nail * .22), T(.0062 * size, .0009, 8, .8), .001)
    p = wr + w * .016 * size + d * .02; q = p + (w * .045 + d * .028 - n * .012) * size; e = q + (w * .012 + d * .045 - n * .02 * thumb) * size; g = e + (d * .032 - n * .016 * thumb) * size; c.path([p, q, e, g], [.013 * size, .0115 * size, .0098 * size, .0075 * size], .006); b.path(curve(g, g + unit(g - e) * nail * .9, g + unit(g - e) * nail * .5 + n * .006), T(.0065 * size, .001, 8, .8), .001)
    for q in (-.6, .1, .7): c.path([wr - d * .02 + n * .009 + w * q * .012, wr + (d * .05 + n * .0125 + w * q * .028) * size], [.0035, .003], .004)
