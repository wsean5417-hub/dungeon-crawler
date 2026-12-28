"""python draw.py <name> <out.png> [--w 1280 --h 720 --spp 96 --cam game|x,y,z,tx,ty,tz,fov ...]"""
import bpy, json, sys, math, argparse, numpy as np
from mathutils import Matrix, Vector
a = argparse.ArgumentParser(); a.add_argument('name'); a.add_argument('out'); a.add_argument('--w', type=int, default=1280); a.add_argument('--h', type=int, default=720); a.add_argument('--spp', type=int, default=64)
a.add_argument('--cam', default='game'); a.add_argument('--fstop', type=float, default=0); a.add_argument('--haze', type=float, default=0.0); a.add_argument('--expo', type=float, default=0.0); a.add_argument('--lamp', type=float, default=1.0); a.add_argument('--skip', default=''); a.add_argument('--fill', type=float, default=1.0); a.add_argument('--floor', default='.10,.115,.125,.38,.75'); a.add_argument('--stone', action='store_true'); a.add_argument('--top', type=float, default=1.0); a.add_argument('--topcol', default='.75,.88,1'); a.add_argument('--strip', default=''); a.add_argument('--plain', default=''); a.add_argument('--threads', type=int, default=3); a.add_argument('--stars', action='store_true'); a.add_argument('--gone', default=''); a.add_argument('--wet', type=float, default=0)
a = a.parse_args()
d = json.load(open(f'grabs/{a.name}.json')); raw = open(f'grabs/{a.name}.bin', 'rb').read()
arr = lambda r, t, n: None if not r else np.frombuffer(raw, dtype=t, count=r[1] // 4, offset=r[0]).reshape(-1, n) if n > 1 else np.frombuffer(raw, dtype=t, count=r[1] // 4, offset=r[0])
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
sc = bpy.context.scene
UP = np.array([[1, 0, 0, 0], [0, 0, -1, 0], [0, 1, 0, 0], [0, 0, 0, 1]], float)  # y up to z up

def uber(fine):
    m = bpy.data.materials.new('worn'); m.use_nodes = True; t = m.node_tree; N = t.nodes; L = t.links; N.clear()
    def n(kind, **k):
        x = N.new(kind)
        for q, v in k.items(): setattr(x, q, v)
        return x
    def math_(op, a_, b_=None, clamp=False):
        x = n('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a_, b_)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: L.new(v, x.inputs[i])
        return x.outputs[0]
    def ramp(v, lo, hi): 
        x = n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L.new(v, x.inputs[0]); x.inputs[1].default_value = lo; x.inputs[2].default_value = hi; return x.outputs[0]
    def mix(f, A, B):
        x = n('ShaderNodeMix', data_type='RGBA')
        for s, v in ((x.inputs[0], f), (x.inputs[6], A), (x.inputs[7], B)):
            if isinstance(v, (int, float)): s.default_value = v
            elif isinstance(v, tuple): s.default_value = (*v, 1)
            else: L.new(v, s)
        return x.outputs[2]
    def noise(scale, detail=6, rough=.6, vec=None):
        x = n('ShaderNodeTexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = detail; x.inputs['Roughness'].default_value = rough; L.new(vec or co, x.inputs['Vector']); return x.outputs[0]
    at = lambda name: n('ShaderNodeAttribute', attribute_name=name)
    geo = n('ShaderNodeNewGeometry'); rest = at('rest'); co = rest.outputs['Vector']
    col = at('tone').outputs['Color']; s1 = n('ShaderNodeSeparateXYZ'); L.new(at('surf').outputs['Vector'], s1.inputs[0]); rough, metal, glow = s1.outputs; grain = at('grain').outputs['Fac']; kind = at('kind').outputs['Fac']
    # Edges: where a rounded normal differs from the flat one.
    bev = n('ShaderNodeBevel', samples=6); bev.inputs['Radius'].default_value = .012 if fine else .026
    dt = n('ShaderNodeVectorMath', operation='DOT_PRODUCT'); L.new(bev.outputs[0], dt.inputs[0]); L.new(geo.outputs['Normal'], dt.inputs[1])
    edge = ramp(math_('SUBTRACT', 1, dt.outputs['Value']), .015, .22)
    ao = n('ShaderNodeAmbientOcclusion', samples=6); ao.inputs['Distance'].default_value = .06 if fine else .22
    corner = ramp(math_('SUBTRACT', 1, ao.outputs['AO']), .25, .95)
    big, mid, small = (noise(5), noise(24, 8, .65), noise(130, 5, .6)) if fine else (noise(1.7), noise(9, 8, .65), noise(60, 5, .6))
    st = n('ShaderNodeMapping'); st.inputs['Scale'].default_value = ((7, 7, 420) if fine else (3, 3, 160)); L.new(co, st.inputs[0]); scratch = ramp(noise(2.2, 3, .5, st.outputs[0]), .66, .74)
    st2 = n('ShaderNodeMapping'); st2.inputs['Scale'].default_value = ((380, 9, 9) if fine else (140, 5, 5)); st2.inputs['Rotation'].default_value = (.5, .3, .7); L.new(co, st2.inputs[0]); scratch = math_('MAXIMUM', scratch, ramp(noise(2.2, 3, .5, st2.outputs[0]), .68, .75))
    is_ = lambda k: math_('COMPARE', kind, k)
    for x in list(N):
        if x.bl_idname == 'ShaderNodeMath' and x.operation == 'COMPARE': x.inputs[2].default_value = .3
    # Paint that has come off at the edges, with the coat below round it.
    paintish = math_('MULTIPLY', ramp(metal, .02, .2) if not fine else math_('MAXIMUM', is_(1), is_(7)), 1)
    chips = ramp(math_('ADD', math_('MULTIPLY', edge, .55), math_('ADD', math_('MULTIPLY', mid, .55), math_('MULTIPLY', small, .3))), .66, .71)
    chips = math_('MULTIPLY', math_('MAXIMUM', chips, math_('MULTIPLY', scratch, ramp(big, .5, .62))), paintish, True)
    if fine:
        # Printed cloth, as in the game: patches of a darker and a paler tone.
        blot = math_('ADD', math_('MULTIPLY', noise(11, 1), .7), math_('MULTIPLY', noise(27, 1), .3)); cam_ = is_(8); cam_.node.inputs[2].default_value = .3
        dark = n('ShaderNodeVectorMath', operation='SCALE'); L.new(col, dark.inputs[0]); L.new(math_('ADD', math_('ADD', 1, math_('MULTIPLY', ramp(blot, .53, .55), -.5)), math_('MULTIPLY', ramp(math_('SUBTRACT', 1, blot), .55, .57), .6)), dark.inputs['Scale']); col = mix(cam_, col, dark.outputs[0])
    # Shades: the same colour, never quite.
    c = mix(ramp(big, .3, .72), mix(1, col, col), col)
    hsv = n('ShaderNodeHueSaturation'); L.new(col, hsv.inputs['Color']); L.new(math_('ADD', .72, math_('MULTIPLY', big, .5)), hsv.inputs['Value']); hsv.inputs['Saturation'].default_value = .92; c = hsv.outputs[0]
    c = mix(math_('MULTIPLY', ramp(mid, .56, .72), .22), c, (.24, .21, .17))
    rusty = mix(ramp(small, .4, .6), (.09, .035, .014), (.17, .075, .03))
    c = mix(math_('MULTIPLY', chips, .92), c, mix(ramp(mid, .5, .6), (.42, .41, .4), rusty))
    c = mix(math_('MULTIPLY', corner, math_('ADD', .35, math_('MULTIPLY', small, .5))), c, (.012, .010, .008))
    p = n('ShaderNodeBsdfPrincipled'); L.new(c, p.inputs['Base Color'])
    r = math_('ADD', math_('MULTIPLY', rough, .85), math_('ADD', math_('MULTIPLY', math_('SUBTRACT', mid, .5), .55), math_('MULTIPLY', math_('SUBTRACT', big, .5), -.5)))
    r = math_('ADD', r, math_('MULTIPLY', corner, .3)); r = math_('MINIMUM', math_('MAXIMUM', r, .09), 1)
    L.new(r, p.inputs['Roughness']); L.new(math_('MAXIMUM', math_('MULTIPLY', metal, .9), math_('MULTIPLY', chips, .85)), p.inputs['Metallic'])
    # Bumps: dents, orange peel, and the depth of a chip. Cloth is woven.
    h = math_('ADD', math_('MULTIPLY', mid, .35), math_('ADD', math_('MULTIPLY', small, .12), math_('MULTIPLY', chips, -.10)))
    if fine:
        w1 = n('ShaderNodeTexWave', bands_direction='X'); w1.inputs['Scale'].default_value = 95; w2 = n('ShaderNodeTexWave', bands_direction='Z'); w2.inputs['Scale'].default_value = 95
        for w in (w1, w2): L.new(co, w.inputs['Vector']); w.inputs['Distortion'].default_value = 1.5
        weave = math_('MULTIPLY', math_('MULTIPLY', w1.outputs['Fac'], w2.outputs['Fac']), math_('MAXIMUM', is_(2), is_(8))); h = math_('ADD', h, math_('MULTIPLY', weave, .30))
    if fine and a.wet:
        # Hide: lumps, with small scales between them.
        def cells(scale):
            x = n('ShaderNodeTexVoronoi', feature='SMOOTH_F1'); x.inputs['Scale'].default_value = scale; L.new(co, x.inputs['Vector']); return math_('SUBTRACT', 1, x.outputs['Distance'])
        hide = math_('ADD', math_('MULTIPLY', cells(13), 2.6), math_('ADD', math_('MULTIPLY', cells(48), 1.0), math_('MULTIPLY', noise(8, 6), 1.6))); f0 = is_(0); f0.node.inputs[2].default_value = .3
        h = math_('ADD', h, math_('MULTIPLY', hide, f0))
    b = n('ShaderNodeBump'); b.inputs['Strength'].default_value = .8; b.inputs['Distance'].default_value = .012 if fine else .035; L.new(h, b.inputs['Height']); L.new(bev.outputs[0], b.inputs['Normal']); L.new(b.outputs[0], p.inputs['Normal'])
    L.new(col, p.inputs['Emission Color']); L.new(math_('MULTIPLY', glow, 2.2 * a.lamp), p.inputs['Emission Strength'])
    if fine: L.new(math_('MULTIPLY', math_('MAXIMUM', is_(2), is_(8)), .35), p.inputs['Sheen Weight'])
    for x in list(N):
        if x.bl_idname == 'ShaderNodeMath' and x.operation == 'COMPARE': x.inputs[2].default_value = .3
    if fine and a.wet:
        flesh = is_(0); flesh.node.inputs[2].default_value = .3; L.new(math_('MULTIPLY', flesh, .3), p.inputs['Subsurface Weight']); p.inputs['Subsurface Radius'].default_value = (.06, .02, .012); L.new(math_('MULTIPLY', flesh, a.wet), p.inputs['Coat Weight']); p.inputs['Coat Roughness'].default_value = .16
    o = n('ShaderNodeOutputMaterial'); L.new(p.outputs[0], o.inputs[0]); return m
WORN, FINE = uber(False), uber(True)

PLAIN = {int(x) for x in a.plain.split(',') if x}
skip = {int(x) for x in a.skip.split(',') if x}
def build(i, m):
    if m['type'] in ('MeshBasicMaterial', 'ShaderMaterial') or m['blending'] != 1 or m.get('opacity', 1) < .5 or not (m['surfaceAt'] or i in PLAIN) or i in skip or (m.get('unit') and m['unit'] in a.gone.split(',')): return
    pos = arr(m['posAt'], '<f4', 3); idx = arr(m['indexAt'], '<u4', 1); st, ct = m['draw']; idx = idx[st:st + ct] if ct >= 0 else idx[st:]
    tri = idx[:len(idx) // 3 * 3].reshape(-1, 3); 
    if not len(tri): return
    col = arr(m['colorAt'], '<f4', 3); surf = arr(m['surfaceAt'], '<f4', 4); det = arr(m['detailAt'], '<f4', 4)
    if col is None: col = np.tile(np.array([.13, .14, .145], 'f4'), (len(pos), 1))
    if surf is None: surf = np.tile(np.array([.42, .75, 0, 1], 'f4'), (len(pos), 1))
    if m.get('color'): col = col * np.array(m['color'], 'f4')
    W = np.array(m['world'], float).reshape(4, 4).T
    mats = arr(m['matsAt'], '<f4', 16); cols = arr(m['colsAt'], '<f4', 3)
    for k in range(max(1, m['count']) if mats is None else len(mats)):
        M = W @ mats[k].reshape(4, 4).T if mats is not None else W
        if abs(np.linalg.det(M[:3, :3])) < 1e-9: continue
        me = bpy.data.meshes.new(f'{i}-{k}'); v = np.c_[pos, np.ones(len(pos))] @ (UP @ M).T
        # Joined where they touch, or every edge would be a hard one.
        key = np.round(v[:, :3] * 5000).astype(np.int64); _, first, inv = np.unique(np.c_[key, np.round(surf[:, 2:3] * 10).astype(int), np.round(col * 60).astype(int)], axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1)
        t2 = inv[tri]; t2 = t2[(t2[:, 0] != t2[:, 1]) & (t2[:, 1] != t2[:, 2]) & (t2[:, 0] != t2[:, 2])]
        me.from_pydata(v[first, :3].tolist(), [], t2.tolist()); 
        c = col[first] * (cols[k] if cols is not None else 1)
        q = me.attributes.new('tone', 'FLOAT_COLOR', 'POINT'); q.data.foreach_set('color', np.c_[c, np.ones(len(c))].astype('f4').ravel())
        q = me.attributes.new('surf', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', surf[first, :3].astype('f4').ravel())
        q = me.attributes.new('grain', 'FLOAT', 'POINT'); q.data.foreach_set('value', surf[first, 3].astype('f4'))
        q = me.attributes.new('kind', 'FLOAT', 'POINT'); q.data.foreach_set('value', (np.floor(det[first, 0] * 15.9375 + .5) if det is not None else np.zeros(len(first))).astype('f4'))
        rp = pos[first] + (mats[k][12:15] * 1.37 if mats is not None else 0); q = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', rp[:, [0, 2, 1]].astype('f4').ravel())
        me.validate(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(38))
        o = bpy.data.objects.new(me.name, me); sc.collection.objects.link(o); me.materials.append(FINE if det is not None or m.get('unit') else WORN)
for i, m in enumerate(d['meshes']): build(i, m)

gone = a.gone.split(',')
# The floor of the game is one flat picture. Here every tile is a thing of its own, laid by hand and walked on.
rng = np.random.default_rng(4)
if a.floor != 'none':
    fr, fg, fb, fro, fme = map(float, a.floor.split(','))
    size = d.get('size') or [11, 8]; strips = {int(x) for x in a.strip.split(',') if x}
    def slab(x, y, w, h, th, tone, tilt, metal=None, rough=None):
        import bmesh
        bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, h, th), verts=bm.verts); bmesh.ops.bevel(bm, geom=bm.edges[:], offset=.022 if a.stone else .008, segments=3, affect='EDGES')
        me = bpy.data.meshes.new('tile'); bm.to_mesh(me); n = len(me.vertices); co_ = np.empty(n * 3, 'f4'); me.vertices.foreach_get('co', co_); co_ = co_.reshape(-1, 3)
        for nm, ty, key, v in (('tone', 'FLOAT_COLOR', 'color', [fr * tone, fg * tone, fb * tone, 1]), ('surf', 'FLOAT_VECTOR', 'vector', [rough or fro, fme if metal is None else metal, 0]), ('grain', 'FLOAT', 'value', [1]), ('kind', 'FLOAT', 'value', [0])):
            q = me.attributes.new(nm, ty, 'POINT'); q.data.foreach_set(key, np.tile(np.array(v, 'f4'), n))
        q = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT'); q.data.foreach_set('vector', (co_ + np.array([x, y, 0], 'f4')).ravel())
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(50))
        o = bpy.data.objects.new('tile', me); o.location = (x, y, -th / 2 - (rng.random() * .012 if a.stone else 0)); o.rotation_euler = (rng.normal() * tilt, rng.normal() * tilt, 0); sc.collection.objects.link(o); me.materials.append(WORN)
    for i in range(size[0]):
        for j in range(size[1]):
            if j in strips:
                for k in range(7): slab(i + .5, -(j + .07 + k * .143), .985, .07, .05, 1.1, 0)
                slab(i + .5, -(j + .5), 1, 1, .02, .15, 0); sc.collection.objects[-1].location.z = -.09
            elif a.stone and rng.random() < .45:
                q = .35 + rng.random() * .3; slab(i + q / 2, -(j + .5), q - .014, .986, .1, .7 + rng.random() * .6, .006); slab(i + (1 + q) / 2, -(j + .5), 1 - q - .014, .986, .1, .7 + rng.random() * .6, .006)
            else: slab(i + .5, -(j + .5), .986, .986, .1, .8 + rng.random() * .4, .007 if a.stone else .0015)
    # One big soft light from above, as from a skylight.
    T = bpy.data.lights.new('top', 'AREA'); T.size = 7; T.energy = 420 * a.top; T.color = tuple(map(float, a.topcol.split(','))); o = bpy.data.objects.new('top', T); o.location = (size[0] * .42, -size[1] * .55, 7.5); sc.collection.objects.link(o)
for l in d['lights']:
    if l['intensity'] <= 0: continue
    p = Vector((l['at'][0], -l['at'][2], l['at'][1])); 
    if l['type'] == 'PointLight':
        L_ = bpy.data.lights.new('p', 'AREA'); L_.energy = l['intensity'] * 5.5 * a.lamp; L_.shape = 'RECTANGLE'; L_.size = .9; L_.size_y = .08; o = bpy.data.objects.new('p', L_); o.location = p; o.rotation_euler = (math.radians(38), 0, 0)
    elif l['type'] == 'DirectionalLight':
        L_ = bpy.data.lights.new('s', 'AREA'); t = Vector((l['to'][0], -l['to'][2], l['to'][1])); L_.energy = l['intensity'] * 260 * a.fill; L_.size = 5; o = bpy.data.objects.new('s', L_); o.location = p; o.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
    else: continue
    L_.color = l['color']; sc.collection.objects.link(o)
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.02, .03, .05, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .35
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
if a.cam == 'game':
    co.matrix_world = Matrix((UP @ np.array(d['camera']['world']).reshape(4, 4).T).tolist()); fov = d['camera']['fov']
else:
    x, y, z, tx, ty, tz, fov = map(float, a.cam.split(',')); p, t = Vector((x, -z, y)), Vector((tx, -tz, ty)); co.location = p; co.rotation_euler = (t - p).to_track_quat('-Z', 'Y').to_euler()
    if a.fstop: cam.dof.use_dof = True; cam.dof.focus_distance = (t - p).length; cam.dof.aperture_fstop = a.fstop
cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(fov)
if a.haze:
    bpy.ops.mesh.primitive_cube_add(size=1, location=(5.5, -4, 1.2), scale=(16, 14, 3.4)); f = bpy.context.object; m = bpy.data.materials.new('haze'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); v = t.nodes.new('ShaderNodeVolumePrincipled'); v.inputs['Density'].default_value = a.haze; v.inputs['Anisotropy'].default_value = .35; o = t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(v.outputs[0], o.inputs[1]); f.data.materials.append(m)
r = sc.render; r.engine = 'CYCLES'; r.resolution_x, r.resolution_y = a.w, a.h; r.filepath = a.out; r.image_settings.file_format = 'PNG'
c = sc.cycles; c.samples = a.spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 6; c.volume_bounces = 0; c.device = 'CPU'; c.sample_clamp_indirect = 4; r.threads_mode = 'FIXED'; r.threads = a.threads; sc.cycles.use_light_tree = True
sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'; sc.view_settings.exposure = a.expo
bpy.ops.render.render(write_still=True)

# A little glow round what is bright, as in a lens.
im = bpy.data.images.load(a.out if a.out.startswith('/') else '//' + a.out) if False else None
