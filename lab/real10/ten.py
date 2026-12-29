"""python ten.py <name> <out.png> [the options of draw.py] : what draw.py does, and far more of it. Sculpted beasts, a set with depth, puddles, haze."""
import sys, re
src = open('draw.py').read()
src = src.replace("a = a.parse_args()", "a.add_argument('--beasts', default=''); a.add_argument('--set', default='station'); a.add_argument('--wash', type=float, default=.35); a.add_argument('--shaft', type=float, default=0); a.add_argument('--wet10', type=float, default=1); a.add_argument('--turn', default=''); a.add_argument('--rim', default='1,.62,.35,60'); a.add_argument('--key', default=''); a.add_argument('--nowall', action='store_true'); a = a.parse_args()")
# Rougher treatment for everything painted: more chips, streaks that run down, dust on top, water on the floor.
src = src.replace(".66, .71)", ".585, .625)")
src = src.replace("    p = n('ShaderNodeBsdfPrincipled'); L.new(c, p.inputs['Base Color'])", """    sm = n('ShaderNodeMapping'); sm.inputs['Scale'].default_value = (34, 34, 1.1) if fine else (11, 11, .45); L.new(co, sm.inputs[0]); run = math_('MULTIPLY', ramp(noise(1, 4, .6, sm.outputs[0]), .50, .72), ramp(big, .38, .62)); up = n('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Normal'], up.inputs[0]); wall_ = math_('SUBTRACT', 1, ramp(math_('ABSOLUTE', up.outputs[2]), .25, .7))
    c = mix(math_('MULTIPLY', math_('MULTIPLY', run, wall_), .55), c, (.035, .020, .011)); dusty = math_('MULTIPLY', ramp(up.outputs[2], .55, .95), ramp(math_('ADD', math_('MULTIPLY', mid, .6), math_('MULTIPLY', big, .5)), .46, .66)); c = mix(math_('MULTIPLY', dusty, .30), c, (.17, .15, .125))
    p = n('ShaderNodeBsdfPrincipled'); pool = None
    if not fine:
        ps = n('ShaderNodeSeparateXYZ'); L.new(geo.outputs['Position'], ps.inputs[0]); low = math_('MULTIPLY', math_('SUBTRACT', 1, ramp(ps.outputs[2], .004, .02)), ramp(up.outputs[2], .8, .97)); pn = n('ShaderNodeNewGeometry').outputs['Position']
        pool = math_('MULTIPLY', math_('MULTIPLY', low, ramp(math_('ADD', noise(.62, 3, .55, pn), math_('MULTIPLY', noise(5, 4, .6, pn), .12)), .545, .60)), a.wet10); c = mix(math_('MULTIPLY', pool, .62), c, (.004, .005, .006))
    L.new(c, p.inputs['Base Color'])""")
src = src.replace("    L.new(r, p.inputs['Roughness'])", "    if pool: r = math_('ADD', math_('MULTIPLY', r, math_('SUBTRACT', 1, pool)), math_('MULTIPLY', pool, .035))\n    L.new(r, p.inputs['Roughness'])")
src = src.replace("L.new(b.outputs[0], p.inputs['Normal'])", """
    if pool:
        flat = n('ShaderNodeMix', data_type='VECTOR'); ripple = n('ShaderNodeBump'); ripple.inputs['Strength'].default_value = .05; ripple.inputs['Distance'].default_value = .02; L.new(noise(7, 2, .4, pn), ripple.inputs['Height']); L.new(pool, flat.inputs[0]); L.new(b.outputs[0], flat.inputs[4]); L.new(ripple.outputs[0], flat.inputs[5]); L.new(flat.outputs[1], p.inputs['Normal'])
    else: L.new(b.outputs[0], p.inputs['Normal'])""")
# Everyone from the game gets rounder.
src = src.replace("        o = bpy.data.objects.new(me.name, me); sc.collection.objects.link(o); me.materials.append(FINE", """        if m.get('unit') or det is not None: me.set_sharp_from_angle(angle=math.radians(48))
        o = bpy.data.objects.new(me.name, me); sc.collection.objects.link(o)
        if m.get('unit') or det is not None:
            import bmesh
            bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.join_triangles(bm, faces=bm.faces[:], angle_face_threshold=.5, angle_shape_threshold=.8, cmp_sharp=True); cr = bm.edges.layers.float.get('crease_edge') or bm.edges.layers.float.new('crease_edge')
            for e in bm.edges: e[cr] = 1. if (not e.smooth or e.is_boundary) else 0.
            bm.to_mesh(me); bm.free(); sd = o.modifiers.new('s', 'SUBSURF'); sd.levels = sd.render_levels = 2; sd.boundary_smooth = 'PRESERVE_CORNERS'
        me.materials.append(FINE""")
src = src.replace("    L_.color = l['color']", "    L_.color = [q * (1 - a.wash) + a.wash * sum(l['color']) / 1.6 for q in l['color']]; L_.color = [q / max(L_.color) for q in L_.color]")
src = src.replace("i in skip or", "i in skip or (m.get('unit') and m['unit'] in a.beasts) or")
head, tail = src.split("bpy.ops.render.render(write_still=True)")
exec(head)
import bmesh
from mathutils import Matrix, Vector
rng = np.random.default_rng(11)

# --- Beasts -------------------------------------------------------------
def tree(name):
    m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L = t.nodes, t.links
    class K: pass
    k = K(); k.m = m
    def new(kind, **q):
        x = N.new(kind); [setattr(x, a_, v) for a_, v in q.items()]; return x
    def put(s, v):
        if isinstance(v, (int, float)): s.default_value = v
        elif isinstance(v, tuple): s.default_value = (*v, 1) if len(s.default_value) == 4 and len(v) == 3 else v
        else: L.new(v, s)
    def ma(op, x, y=None, z=None, clamp=False):
        q = new('ShaderNodeMath', operation=op, use_clamp=clamp); [put(q.inputs[i], v) for i, v in enumerate((x, y, z)) if v is not None]; return q.outputs[0]
    def ramp(v, lo, hi): q = new('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); put(q.inputs[0], v); q.inputs[1].default_value = lo; q.inputs[2].default_value = hi; return q.outputs[0]
    def mix(f, A, B): q = new('ShaderNodeMix', data_type='RGBA'); put(q.inputs[0], f); put(q.inputs[6], A); put(q.inputs[7], B); return q.outputs[2]
    k.co = new('ShaderNodeAttribute', attribute_name='rest').outputs['Vector']
    def noise(s, d=6, r=.6, v=None): q = new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = s; q.inputs['Detail'].default_value = d; q.inputs['Roughness'].default_value = r; L.new(v or k.co, q.inputs['Vector']); return q.outputs[0]
    def cells(s, feature='DISTANCE_TO_EDGE', v=None): q = new('ShaderNodeTexVoronoi', feature=feature); q.inputs['Scale'].default_value = s; L.new(v or k.co, q.inputs['Vector']); return q.outputs['Distance']
    k.new, k.put, k.ma, k.ramp, k.mix, k.noise, k.cells, k.L = new, put, ma, ramp, mix, noise, cells, L
    k.point = new('ShaderNodeNewGeometry').outputs['Pointiness']; k.p = new('ShaderNodeBsdfPrincipled'); o = new('ShaderNodeOutputMaterial'); L.new(k.p.outputs[0], o.inputs[0]); k.out = o
    return k
def hide_mat(name, back, belly, vein, size, wet, shell=False):
    k = tree(name); ma, ramp, mix, noise, cells = k.ma, k.ramp, k.mix, k.noise, k.cells
    # Warped a little, or the scales would look like tiles.
    w = k.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = 7 * size; w.inputs['Detail'].default_value = 3; k.L.new(k.co, w.inputs['Vector']); add = k.new('ShaderNodeVectorMath', operation='MULTIPLY_ADD'); k.L.new(w.outputs[1], add.inputs[0]); add.inputs[1].default_value = (.05 / size,) * 3; k.L.new(k.co, add.inputs[2]); v = add.outputs[0]
    big, mid, fine_ = noise(3.2 * size), noise(15 * size, 8, .65), noise(110 * size, 4, .6)
    scale = ramp(cells(30 * size, v=v), 0, .16); small = ramp(cells(88 * size, v=v), 0, .2); lines = ramp(cells(11 * size, v=v), 0, .05)
    nx = k.new('ShaderNodeSeparateXYZ'); k.L.new(k.new('ShaderNodeNewGeometry').outputs['Normal'], nx.inputs[0]); up = ramp(ma('ADD', nx.outputs[2], ma('MULTIPLY', ma('SUBTRACT', mid, .5), 1.2)), -.5, .55)
    c = mix(up, belly, back); c = mix(ramp(big, .42, .66), c, vein); c = mix(ma('MULTIPLY', ma('SUBTRACT', 1, scale), .32), c, tuple(q * .3 for q in back)); c = mix(ma('MULTIPLY', ramp(mid, .58, .75), .4), c, tuple(min(1, q * 2.1) for q in belly))
    c = mix(ma('MULTIPLY', ramp(k.point, .505, .465), .9), c, tuple(q * .12 for q in back)); c = mix(ma('MULTIPLY', ramp(k.point, .52, .60), .45), c, tuple(min(1, q * 1.9) for q in belly))
    k.put(k.p.inputs['Base Color'], c); r = ma('ADD', ma('MULTIPLY', mid, .5), .16 if shell else .24); k.put(k.p.inputs['Roughness'], r)
    h = ma('ADD', ma('MULTIPLY', scale, .26), ma('ADD', ma('MULTIPLY', small, .20), ma('ADD', ma('MULTIPLY', mid, .9), ma('ADD', ma('MULTIPLY', fine_, .10), ma('MULTIPLY', lines, .16)))))
    b = k.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .85; b.inputs['Distance'].default_value = .013 / size; k.L.new(h, b.inputs['Height']); k.L.new(b.outputs[0], k.p.inputs['Normal'])
    k.p.inputs['Subsurface Weight'].default_value = .08 if shell else .16; k.p.inputs['Subsurface Radius'].default_value = (.035, .012, .008); k.p.inputs['Subsurface Scale'].default_value = 1
    k.put(k.p.inputs['Coat Weight'], ma('MULTIPLY', ramp(big, .35, .6), wet)); k.p.inputs['Coat Roughness'].default_value = .13; return k.m
def bone_mat(name, tone, dark):
    k = tree(name); s = k.new('ShaderNodeMapping'); s.inputs['Scale'].default_value = (26, 26, 26); k.L.new(k.co, s.inputs[0]); n1, n2 = k.noise(14, 8, .7), k.noise(120, 4, .6); rings = k.noise(1, 6, .7, s.outputs[0])
    c = k.mix(k.ramp(n1, .38, .66), tone, dark); c = k.mix(k.ma('MULTIPLY', k.ramp(rings, .55, .68), .7), c, tuple(q * .35 for q in dark)); c = k.mix(k.ma('MULTIPLY', k.ramp(k.point, .5, .42), .9), c, (.03, .015, .008))
    k.put(k.p.inputs['Base Color'], c); k.put(k.p.inputs['Roughness'], k.ma('ADD', .22, k.ma('MULTIPLY', n1, .35))); b = k.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .7; b.inputs['Distance'].default_value = .006; k.L.new(k.ma('ADD', rings, k.ma('MULTIPLY', n2, .25)), b.inputs['Height']); k.L.new(b.outputs[0], k.p.inputs['Normal']); k.p.inputs['Subsurface Weight'].default_value = .12; k.p.inputs['Subsurface Radius'].default_value = (.02, .012, .006); return k.m
def eye_mat(name, iris, glow, pupil=True):
    k = tree(name); at = k.new('ShaderNodeAttribute', attribute_name='iris').outputs['Fac']; f = k.noise(150, 3, .6); r = k.ma('ADD', at, k.ma('MULTIPLY', k.ma('SUBTRACT', f, .5), .22))
    c = k.mix(k.ramp(r, .13, .19), (.0, .0, .0), iris) if pupil else iris; c = k.mix(k.ramp(r, .48, .66), c, tuple(q * .12 for q in iris)); k.put(k.p.inputs['Base Color'], c); k.put(k.p.inputs['Emission Color'], c); k.p.inputs['Emission Strength'].default_value = glow; k.p.inputs['Roughness'].default_value = .3; k.p.inputs['Coat Weight'].default_value = 1; k.p.inputs['Coat Roughness'].default_value = .02; return k.m
LOOKS = dict(
    brute=dict(hide=hide_mat('hide', (.105, .032, .028), (.30, .125, .085), (.17, .036, .038), 1, .5), bone=bone_mat('bone', (.52, .40, .24), (.26, .16, .08)), shell=hide_mat('shell', (.014, .012, .014), (.035, .028, .028), (.02, .012, .012), 1.3, .5, True), eye=eye_mat('eye', (1, .42, .04), .6)),
    crawler=dict(hide=hide_mat('chitin', (.012, .052, .044), (.10, .15, .095), (.02, .085, .07), 1.6, .8, True), bone=bone_mat('sting', (.40, .27, .13), (.12, .06, .03)), eye=eye_mat('eyes', (.30, .85, .62), .9, False)))
def beast(kind, x, z, turn, big=1):
    f_ = np.load(f'ten/{kind}.npz'); c, s = math.cos(turn), math.sin(turn); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    for part, mat in LOOKS[kind].items():
        v, f = f_[part + '_v'], f_[part + '_f']; me = bpy.data.meshes.new(part); w = (v * big) @ R.T + [x, 0, z]; me.from_pydata(np.c_[w[:, 0], -w[:, 2], w[:, 1]].tolist(), [], f.tolist()); me.polygons.foreach_set('use_smooth', [True] * len(f))
        q = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', v[:, [0, 2, 1]].astype('f4').ravel())
        if part == 'eye':
            iris = np.ones(len(v), 'f4'); left = np.ones(len(v), bool)
            while left.any():  # each ball by itself, looking ahead and a little outwards
                i0 = np.where(left)[0][0]; near = left & (np.linalg.norm(v - v[i0], axis=1) < .046); mid_ = (v[near].max(0) + v[near].min(0)) / 2; rad = np.linalg.norm(v[near] - mid_, axis=1).mean(); near = left & (np.linalg.norm(v - mid_, axis=1) < rad * 1.3); n_ = (v[near] - mid_) / rad; g = np.array([.86, .0 if kind == 'brute' else .3, np.sign(mid_[2]) * .5]); g /= np.linalg.norm(g); iris[near] = np.arccos(np.clip(n_ @ g, -1, 1)) / 1.2; left &= ~near; left[i0] = False
            q = me.attributes.new('iris', 'FLOAT', 'POINT'); q.data.foreach_set('value', iris)
        me.validate(); o = bpy.data.objects.new(kind + part, me); sc.collection.objects.link(o); me.materials.append(mat)
for b_ in filter(None, a.turn.split(';')): kd, x, z, t_, *g = b_.split(','); beast(kd, float(x), float(z), float(t_), float(g[0]) if g else 1)

W_, D_ = (d.get('size') or [11, 8])[:2]; SIDE = False
# --- The set ------------------------------------------------------------
def give(me, tone, rough, metal, glow=0, at=(0, 0, 0)):
    n = len(me.vertices); co_ = np.empty(n * 3, 'f4'); me.vertices.foreach_get('co', co_)
    for nm, ty, key, v in (('tone', 'FLOAT_COLOR', 'color', [*tone, 1]), ('surf', 'FLOAT_VECTOR', 'vector', [rough, metal, glow]), ('grain', 'FLOAT', 'value', [1]), ('kind', 'FLOAT', 'value', [0])): q = me.attributes.new(nm, ty, 'POINT'); q.data.foreach_set(key, np.tile(np.array(v, 'f4'), n))
    q = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', (co_.reshape(-1, 3) + np.array(at, 'f4')).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(40)); me.materials.append(WORN)
def box(x, y, z, w, h, d_, tone=(.09, .10, .105), rough=.45, metal=.7, bev=.012, rot=0, glow=0):
    """In the measures of the game: x along, y up, z towards us, all from the middle."""
    if SIDE: x, z, rot = W_ - z, x, rot + math.pi / 2
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d_, h), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bev, min(w, h, d_) * .3), segments=2, affect='EDGES'); me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); give(me, tone, rough, metal, glow, (x, -z, y)); o = bpy.data.objects.new('b', me); o.location = (x, -z, y); o.rotation_euler = (0, 0, rot); sc.collection.objects.link(o); return o
def pipe(pts, r, tone=(.08, .085, .09), rough=.4, metal=.8):
    if SIDE: pts = [(W_ - z, y, x) for x, y, z in pts]
    cu = bpy.data.curves.new('p', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 5; cu.resolution_u = 10; sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1); sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    for q, (x, y, z) in zip(sp.points, pts): q.co = (x, -z, y, 1)
    o = bpy.data.objects.new('p', cu); sc.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o); me.materials.clear(); give(me, tone, rough, metal); o = bpy.data.objects.new('p', me); sc.collection.objects.link(o)
def bolts(pts, r=.014, tone=(.16, .16, .16)):
    bm = bmesh.new(); pts = [(W_ - z, y, x, 'x') for x, y, z, _ in pts] if SIDE else pts
    for x, y, z, face in pts: g = bmesh.ops.create_icosphere(bm, subdivisions=2, radius=r); bmesh.ops.scale(bm, vec=(1, .5, 1) if face == 'z' else (1, 1, .5), verts=g['verts']); bmesh.ops.translate(bm, vec=(x, -z, y), verts=g['verts'])
    me = bpy.data.meshes.new('n'); bm.to_mesh(me); bm.free(); give(me, tone, .35, .9); sc.collection.objects.link(bpy.data.objects.new('n', me))
def station_wall():
    G, DK, RU = (.10, .115, .12), (.035, .04, .045), (.20, .065, .025)
    # The wall goes on upwards: ribs, plates in two depths, ducts, and cables that sag.
    top = 1.42
    for lane, (zz, x0, x1) in enumerate(((-.02, -1, W_ + 1),)):
        x = x0
        while x < x1:
            box(x, 2.9, zz - .02, .20, 3.0, .34, G, bev=.03); box(x, 2.0, zz + .17, .11, .5, .06, DK); w = 1.72; 
            for y, hh in ((1.85, .78), (2.72, .86), (3.65, .9)):
                dp = rng.choice([-.10, -.06, -.13]); box(x + 1, y, zz + dp, w, hh - .05, .1, tuple(q * (.75 + rng.random() * .5) for q in G), bev=.02)
                if rng.random() < .45: [box(x + 1, y - hh * .28 + j * .085, zz + dp + .07, w * .72, .035, .05, DK, bev=.01) for j in range(6)]
                else: box(x + .65 + rng.random() * .6, y, zz + dp + .06, .42, hh * .55, .05, tuple(q * .7 for q in (G if rng.random() < .6 else RU)), bev=.015)
                bolts([(x + 1 + sx * (w / 2 - .06), y + sy * (hh / 2 - .08), zz + dp + .052, 'z') for sx in (-1, -.33, .33, 1) for sy in (-1, 1)])
            x += 2
    for y, r, t_ in ((1.62, .055, RU), (1.76, .038, G), (2.32, .085, DK)): pipe([(-1, y, .22), (3, y, .22), (7, y, .22), (W_ + 1, y, .22)], r, t_); [box(x, y, .20, .05, r * 2.6, r * 2.6, DK, bev=.006) for x in np.arange(-.5, W_ + 1, 1.0)]
    for j in range(9): x = rng.random() * W_; l = 1.2 + rng.random() * 2.4; y = 2.2 + rng.random() * 1.2; s_ = .25 + rng.random() * .5; pipe([(x, y, .16), (x + l * .25, y - s_ * .8, .24 + rng.random() * .1), (x + l * .7, y - s_, .26), (x + l, y + rng.random() * .3, .16)], .011 + rng.random() * .012, (.015, .015, .017), .55, 0)
def castle_wall():
    ST = (.20, .175, .145)
    for row in range(9):
        y = 1.62 + row * .36; x = -1 + (row % 2) * .35
        while x < W_ + 1: w = .55 + rng.random() * .45; t_ = .6 + rng.random() * .7; box(x + w / 2, y, -.10 + rng.random() * .05, w - .018, .342, .3, tuple(q * t_ for q in ST), .9, 0, .03); x += w
    for x in np.arange(0, W_ + 1, 2.0):
        for i in range(9): box(x, 1.62 + i * .36, .10, .40 + rng.random() * .03, .342, .34, tuple(q * (.7 + rng.random() * .4) for q in ST), .9, 0, .035)
        box(x, 1.50, .16, .52, .12, .44, ST, .85, 0, .03)
    for x in (2.6, 6.9): pipe([(x, 4.8, 1.3), (x, 2.75, 1.3)], .012, (.03, .03, .03), .5, .9)
for SIDE in ([] if a.nowall else [True, False]):
    if a.set == 'station': station_wall()
    if a.set == 'castle': castle_wall()
if a.set == 'station' and not a.nowall:
    DK = (.035, .04, .045)
    # Along the bottom: a gutter, a kick plate with bolts, and what nobody has cleared away.
    for x in range(W_): box(x + .5, .07, .10, .985, .14, .12, DK, bev=.012); bolts([(x + q, .09, .163, 'z') for q in (.08, .5, .92)], .010)
if a.set and not a.nowall:
    def rubble(num, tone, metal, lo=.008, hi=.035):
        bm = bmesh.new()
        for _ in range(num):
            r = lo + (hi - lo) * rng.random() ** 3; g = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=r); [setattr(v, 'co', Vector(v.co * (.6 + rng.random() * .7))) for v in g['verts']]; side = rng.random(); x = rng.random() * W_; z = (rng.random() ** 2.2) * D_ if side < .6 else rng.random() * D_; bmesh.ops.scale(bm, vec=(1, .6 + rng.random() * .6, .5), verts=g['verts']); bmesh.ops.translate(bm, vec=(x, -z, r * .25), verts=g['verts'])
        me = bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); give(me, tone, .8, metal); sc.collection.objects.link(bpy.data.objects.new('r', me))
    rubble(700, (.05, .05, .05), .1); rubble(160, (.16, .15, .14), .8, .006, .02)
if a.set == 'castle': exec(open('haunt.py').read())
# A warm light from behind, and shafts from holes in a roof nobody sees.
from mathutils import Vector as V3, Matrix
def spot(at, to, col, power, size=.5, blur=.25, r=.12):
    L_ = bpy.data.lights.new('sp', 'SPOT'); L_.energy = power; L_.color = col; L_.spot_size = size; L_.spot_blend = blur; L_.shadow_soft_size = r; o = bpy.data.objects.new('sp', L_); o.location = (at[0], -at[2], at[1]); o.rotation_euler = (V3((to[0], -to[2], to[1])) - o.location).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
for k_ in filter(None, a.key.split(';')): q = list(map(float, k_.split(','))); spot(q[4:7], q[7:10], q[:3], q[3], q[10], .8, .5)
rc = list(map(float, a.rim.split(',')))
if len(rc) > 4: spot(rc[4:7], rc[7:10], rc[:3], rc[3], rc[10] if len(rc) > 10 else .9, .5, .25)
if a.shaft:
    for x, z in ((2.2, 1.5), (5.4, 2.2), (8.4, 1.4)): spot((x - 1.1, 6.2, z - 1.6), (x + .3, 0, z + .8), (.72, .86, 1), a.shaft, .30, .15, .05)
c = sc.cycles; c.volume_bounces = 0; c.volume_step_rate = 4 if hasattr(c, 'volume_step_rate') else 4
print('ready'); bpy.ops.render.render(write_still=True)
