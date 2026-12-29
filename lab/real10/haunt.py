"""Run by ten.py for the castle: what makes a knight look beaten and a ghost look dead."""
def knight_mat():
    k = tree('mail'); ma, ramp, mix, noise = k.ma, k.ramp, k.mix, k.noise
    col = k.new('ShaderNodeAttribute', attribute_name='tone').outputs['Color']; sp = k.new('ShaderNodeSeparateXYZ'); k.L.new(k.new('ShaderNodeAttribute', attribute_name='surf').outputs['Vector'], sp.inputs[0]); rough, metal, glow = sp.outputs; steel = ramp(metal, .4, .6)
    bev = k.new('ShaderNodeBevel', samples=6); bev.inputs['Radius'].default_value = .010; dt = k.new('ShaderNodeVectorMath', operation='DOT_PRODUCT'); k.L.new(bev.outputs[0], dt.inputs[0]); k.L.new(k.new('ShaderNodeNewGeometry').outputs['Normal'], dt.inputs[1]); edge = ramp(ma('SUBTRACT', 1, dt.outputs['Value']), .01, .16)
    ao = k.new('ShaderNodeAmbientOcclusion', samples=6); ao.inputs['Distance'].default_value = .07; deep = ramp(ma('SUBTRACT', 1, ao.outputs['AO']), .2, .85)
    def ham(s): q = k.new('ShaderNodeTexVoronoi', feature='SMOOTH_F1'); q.inputs['Scale'].default_value = s; q.inputs['Smoothness'].default_value = .35; k.L.new(k.co, q.inputs['Vector']); return q.outputs['Distance']
    big, mid, small = noise(5), noise(22, 8, .65), noise(120, 4, .6); beat = ham(32); dent = ramp(noise(9, 2, .4), .60, .74)
    st = k.new('ShaderNodeMapping'); st.inputs['Scale'].default_value = (320, 7, 12); st.inputs['Rotation'].default_value = (.5, .4, .8); k.L.new(k.co, st.inputs[0]); cut = ramp(noise(2, 3, .5, st.outputs[0]), .66, .72)
    rust = ma('MULTIPLY', ramp(ma('ADD', ma('MULTIPLY', deep, .32), ma('ADD', ma('MULTIPLY', mid, .55), ma('MULTIPLY', big, .35))), .54, .70), steel)
    c = mix(ma('MULTIPLY', ramp(mid, .46, .68), .4), mix(ma('MULTIPLY', steel, .5), col, (.62, .62, .64)), mix(.55, col, (.03, .03, .033))); c = mix(ma('MULTIPLY', rust, .6), c, mix(ramp(small, .4, .6), (.10, .034, .012), (.035, .016, .010)))
    c = mix(ma('MULTIPLY', ma('MAXIMUM', edge, ma('MULTIPLY', cut, .7)), ma('MULTIPLY', steel, .85)), c, (.62, .61, .58))
    # The tabard: old, stained with mud from the hem up, with blood that dried long ago.
    cloth = ma('SUBTRACT', 1, steel); z = k.new('ShaderNodeSeparateXYZ'); k.L.new(k.co, z.inputs[0]); mud = ramp(ma('SUBTRACT', ma('ADD', .72, ma('MULTIPLY', ma('SUBTRACT', mid, .5), .9)), z.outputs[2]), -.06, .30); c = mix(ma('MULTIPLY', ma('MULTIPLY', mud, cloth), .85), c, (.045, .032, .020)); c = mix(ma('MULTIPLY', ma('MULTIPLY', ramp(big, .56, .62), cloth), .8), c, (.055, .008, .006))
    c = mix(ma('MULTIPLY', deep, .85), c, (.006, .005, .005)); k.put(k.p.inputs['Base Color'], c); k.put(k.p.inputs['Metallic'], ma('MULTIPLY', steel, ma('SUBTRACT', 1, ma('MULTIPLY', rust, .7))))
    k.put(k.p.inputs['Roughness'], ma('MAXIMUM', ma('ADD', ma('MULTIPLY', rough, .9), ma('ADD', ma('MULTIPLY', rust, .4), ma('MULTIPLY', ma('SUBTRACT', mid, .5), .5))), .24))
    w = [k.new('ShaderNodeTexWave', bands_direction=q) for q in 'XZ']; [(k.L.new(k.co, q.inputs['Vector']), setattr(q.inputs['Scale'], 'default_value', 80), setattr(q.inputs['Distortion'], 'default_value', 1.5)) for q in w]
    h = ma('ADD', ma('MULTIPLY', steel, ma('ADD', ma('MULTIPLY', beat, .13), ma('ADD', ma('MULTIPLY', dent, -.55), ma('MULTIPLY', cut, -.03)))), ma('ADD', ma('MULTIPLY', mid, .14), ma('MULTIPLY', cloth, ma('MULTIPLY', ma('MULTIPLY', w[0].outputs['Fac'], w[1].outputs['Fac']), .4)))); b = k.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .9; b.inputs['Distance'].default_value = .011; k.L.new(h, b.inputs['Height']); k.L.new(bev.outputs[0], b.inputs['Normal']); k.L.new(b.outputs[0], k.p.inputs['Normal'])
    k.put(k.p.inputs['Emission Color'], col); k.put(k.p.inputs['Emission Strength'], ma('MULTIPLY', glow, 3)); return k.m
def ghost_mat(name, aura):
    """Cloth that thins out to nothing, brightest where you look along it. What is under it is solid, only just."""
    k = tree(name); ma, ramp, mix, noise = k.ma, k.ramp, k.mix, k.noise
    col = k.new('ShaderNodeAttribute', attribute_name='tone').outputs['Color']; sp = k.new('ShaderNodeSeparateXYZ'); k.L.new(k.new('ShaderNodeAttribute', attribute_name='surf').outputs['Vector'], sp.inputs[0]); rough, metal, glow = sp.outputs
    veil = ma('MULTIPLY', ramp(rough, .66, .69), ma('SUBTRACT', 1, ramp(glow, .5, 1))); z = k.new('ShaderNodeSeparateXYZ'); k.L.new(k.co, z.inputs[0]); y = z.outputs[2]
    m1 = k.new('ShaderNodeMapping'); m1.inputs['Scale'].default_value = (13, 13, 2.2); k.L.new(k.co, m1.inputs[0]); strand = noise(1, 6, .65, m1.outputs[0]); m2 = k.new('ShaderNodeMapping'); m2.inputs['Scale'].default_value = (70, 70, 5); k.L.new(k.co, m2.inputs[0]); thread = noise(1, 3, .6, m2.outputs[0]); mid = noise(17, 7, .65)
    gone = ramp(ma('ADD', ma('MULTIPLY', ma('SUBTRACT', strand, .5), 1.5), ma('ADD', ma('MULTIPLY', ma('SUBTRACT', mid, .5), .5), ma('MULTIPLY', ma('SUBTRACT', .52, y), 1.0))), .20, .46)  # holes, more and more of them further down
    face = k.new('ShaderNodeLayerWeight'); face.inputs['Blend'].default_value = .45; rim = ma('POWER', face.outputs['Facing'], 2.2)
    thick = ma('ADD', .74, ma('ADD', ma('MULTIPLY', rim, .5), ma('MULTIPLY', ma('SUBTRACT', thread, .5), .7)), clamp=True); alpha = ma('ADD', ma('MULTIPLY', veil, ma('MULTIPLY', thick, ma('SUBTRACT', 1, gone))), ma('MULTIPLY', ma('SUBTRACT', 1, veil), ramp(y, .52, .70)))
    ao = k.new('ShaderNodeAmbientOcclusion', samples=8); ao.inputs['Distance'].default_value = .09; deep = ma('MAXIMUM', ramp(k.point, .5, .45), ma('MULTIPLY', ramp(ma('SUBTRACT', 1, ao.outputs['AO']), .30, .85), .85)); c = mix(ma('MULTIPLY', ramp(mid, .45, .7), .5), col, tuple(q * .10 for q in aura)); c = mix(ma('MULTIPLY', deep, .9), c, (.002, .004, .004)); k.put(k.p.inputs['Base Color'], c); k.put(k.p.inputs['Roughness'], ma('ADD', .25, ma('MULTIPLY', mid, .5))); k.put(k.p.inputs['Metallic'], metal); k.put(k.p.inputs['Alpha'], alpha)
    # The torn edge burns, as it does in the game.
    burn = ma('MULTIPLY', ma('MULTIPLY', ramp(gone, .02, .5), ma('SUBTRACT', 1, ramp(gone, .6, .98))), veil); lit = ma('ADD', ma('MULTIPLY', veil, ma('ADD', ma('MULTIPLY', rim, .30), .008)), ma('ADD', ma('MULTIPLY', burn, .8), ma('MULTIPLY', ma('MULTIPLY', ma('SUBTRACT', 1, veil), rim), .10))); eyes = ramp(glow, .5, 1)
    k.put(k.p.inputs['Emission Color'], mix(eyes, aura, col)); k.put(k.p.inputs['Emission Strength'], ma('ADD', lit, ma('MULTIPLY', eyes, 6)))
    b = k.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .8; b.inputs['Distance'].default_value = .012; k.L.new(ma('ADD', ma('MULTIPLY', thread, .5), ma('ADD', strand, mid)), b.inputs['Height']); k.L.new(b.outputs[0], k.p.inputs['Normal']); return k.m
def wisp(x, z, aura, back):
    """Mist that pours off the hem and lies on the floor behind."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x + back[0] * .5, -z - back[1] * .5, .22), scale=(.75, .75, .42)); o = bpy.context.object; m = bpy.data.materials.new('wisp'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L = t.nodes, t.links
    v = N.new('ShaderNodeVolumePrincipled'); co_ = N.new('ShaderNodeTexCoord'); n_ = N.new('ShaderNodeTexNoise'); n_.inputs['Scale'].default_value = 2.1; n_.inputs['Detail'].default_value = 5; n_.inputs['Distortion'].default_value = 1.3; L.new(co_.outputs['Object'], n_.inputs['Vector']); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(co_.outputs['Object'], ln.inputs[0])
    e = N.new('ShaderNodeMapRange'); e.inputs[1].default_value = 1; e.inputs[2].default_value = -.1; L.new(ln.outputs['Value'], e.inputs[0]); r_ = N.new('ShaderNodeMapRange'); r_.inputs[1].default_value = .47; r_.inputs[2].default_value = .72; L.new(n_.outputs[0], r_.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; pw = N.new('ShaderNodeMath'); pw.operation = 'POWER'; pw.inputs[1].default_value = 2.2; L.new(e.outputs[0], pw.inputs[0]); L.new(pw.outputs[0], q.inputs[0]); L.new(r_.outputs[0], q.inputs[1]); g = N.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = 3.2; L.new(q.outputs[0], g.inputs[0]); L.new(g.outputs[0], v.inputs['Density']); s = N.new('ShaderNodeMath'); s.operation = 'MULTIPLY'; s.inputs[1].default_value = .55; L.new(q.outputs[0], s.inputs[0]); L.new(s.outputs[0], v.inputs['Emission Strength'])
    v.inputs['Color'].default_value = (.7, .8, .8, 1); v.inputs['Emission Color'].default_value = (*aura, 1); out = N.new('ShaderNodeOutputMaterial'); L.new(v.outputs[0], out.inputs[1]); o.data.materials.append(m)
MAIL = knight_mat(); AURA = [(.16, 1, .72), (.52, .26, 1)]; seen = 0
def rings():
    """Mail: rows of small rings, dark between them."""
    k = tree('rings'); ma, ramp, mix = k.ma, k.ramp, k.mix; q = k.new('ShaderNodeTexVoronoi', feature='F1'); q.inputs['Scale'].default_value = 120; q.inputs['Randomness'].default_value = .25; k.L.new(k.co, q.inputs['Vector']); d_ = q.outputs['Distance']; ring = ma('SUBTRACT', 1, ramp(ma('ABSOLUTE', ma('SUBTRACT', d_, .36)), .05, .2)); mid = k.noise(12)
    k.put(k.p.inputs['Base Color'], mix(ring, (.008, .007, .007), mix(ramp(mid, .5, .7), (.30, .30, .31), (.13, .055, .025)))); k.put(k.p.inputs['Metallic'], ma('MULTIPLY', ring, .9)); k.p.inputs['Roughness'].default_value = .38; b = k.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = .003; k.L.new(ring, b.inputs['Height']); k.L.new(b.outputs[0], k.p.inputs['Normal']); return k.m
def simple(name, col, rough, glow=0): k = tree(name); k.p.inputs['Base Color'].default_value = (*col, 1); k.p.inputs['Roughness'].default_value = rough; k.p.inputs['Emission Color'].default_value = (*col, 1); k.p.inputs['Emission Strength'].default_value = glow; return k.m
RINGS, HAIR, BLACK, FLAME = rings(), simple('hair', (.012, .008, .016), .30), simple('black', (0, 0, 0), 1), simple('flame', (1, .62, .95), .5, 22)
def quarter(y, z, one, two): return np.where(((y > 0) == (z > 0))[:, None], one, two)
def sculpt(name, x, z, turn, mats, coat=None):
    f_ = np.load(f'ten/{name}.npz'); c, s = math.cos(turn), math.sin(turn); R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]); Q = {k[:-2] for k in f_.files if k.endswith('_v')}
    for part in sorted(Q):
        if part not in mats: continue
        mat, tone, surf = mats[part]; v, f = f_[part + '_v'], f_[part + '_f']; w = v @ R.T + [x, 0, z]; me = bpy.data.meshes.new(part); me.from_pydata(np.c_[w[:, 0], -w[:, 2], w[:, 1]].tolist(), [], f.tolist()); r = f_[part + '_r'] if part + '_r' in f_.files else v; n = len(v); col = np.tile(np.array(tone, 'f4'), (n, 1))
        if coat:
            if part == 'tabard': col = quarter(r[:, 1] - .86, r[:, 2] * np.where(r[:, 0] > 0, 1, -1), coat[0], coat[1])
            if part == 'wood': col = quarter(r[:, 1] + .01, r[:, 2], coat[1], coat[0])
            if part == 'pole': col = np.where((np.sin(r[:, 0] * 30 + np.arctan2(r[:, 2], r[:, 1])) > 0)[:, None], coat[0], coat[1])
            if part in ('wood', 'pole'): r = r * [1.7, .8, 1.7] + [0, 1.0, 0]
        for nm, ty, key, val in (('tone', 'FLOAT_COLOR', 'color', np.c_[col, np.ones(n)]), ('surf', 'FLOAT_VECTOR', 'vector', np.tile(np.array(surf, 'f4'), (n, 1))), ('rest', 'FLOAT_VECTOR', 'vector', r[:, [0, 2, 1]])): q = me.attributes.new(nm, ty, 'POINT'); q.data.foreach_set(key, np.asarray(val, 'f4').ravel())
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(50)); me.materials.append(mat); sc.collection.objects.link(bpy.data.objects.new(name + part, me))
STEEL_, IRON_ = (MAIL, (.44, .45, .47), (.30, 1, 0)), (MAIL, (.10, .10, .105), (.45, 1, 0)); shown = 0
for i, m in enumerate(d['meshes']):
    if m.get('unit') not in ('knight', 'ghost'): continue
    W_m = np.array(m['world']).reshape(4, 4).T; x, z = W_m[0, 3], W_m[2, 3]; turn = math.atan2(-W_m[2, 0], W_m[0, 0])
    if m['unit'] == 'knight':
        coat = [((.50, .45, .34), (.030, .075, .20)), ((.26, .018, .016), (.50, .29, .045))][int(x > 9.5)]; sculpt('knight', x, z, turn, dict(steel=STEEL_, trim=(MAIL, (.42, .33, .18), (.35, 1, 0)), mail=(RINGS, (0, 0, 0), (0, 0, 0)), leather=(MAIL, (.070, .032, .016), (.5, 0, 0)), tabard=(MAIL, (0, 0, 0), (.85, 0, 0)), wood=(MAIL, (0, 0, 0), (.55, 0, 0)), pole=(MAIL, (0, 0, 0), (.55, 0, 0)), dark=(BLACK, (0, 0, 0), (0, 0, 0))), coat)
        continue
    aura = AURA[seen % 2]; mat = ghost_mat(f'ghost{i}', aura); wisp(x, z, aura, (-W_m[0, 0], -W_m[2, 0])); L_ = bpy.data.lights.new('aura', 'POINT'); L_.energy = 4; L_.color = aura; L_.shadow_soft_size = .3; q = bpy.data.objects.new('aura', L_); q.location = (x, -z, .50); sc.collection.objects.link(q)
    pale = [(.26, .40, .35), (.33, .27, .45)][seen % 2]; sculpt(['wraith', 'lady'][seen % 2], x, z, turn, dict(flesh=(mat, [(.34, .36, .25), (.40, .35, .36)][seen % 2], (.6, 0, 0)), bone=(mat, (.34, .30, .20), (.45, 0, 0)), cloth=(mat, pale, (.72, 0, 0)), veil=(mat, (.34, .30, .46), (.72, 0, 0)), hair=(HAIR, (0, 0, 0), (0, 0, 0)), gold=(MAIL, (.85, .50, .14), (.22, 1, .22)), iron=IRON_, eye=(mat, [(.45, 1, .85), (.80, .55, 1)][seen % 2], (.3, 0, 1)), flame=(FLAME, (0, 0, 0), (0, 0, 0)))); seen += 1
    fx, fz = W_m[0, 0], W_m[2, 0]; spot((x + fx * 1.5 - fz * 1.3, 2.3, z + fz * 1.5 + fx * 1.3), (x, 1.05, z), (.80, .90, 1), 150, .55, .8, .05); spot((x - fx * 1.0 + fz * 1.2, 2.6, z - fz * .5 - fx * 1.2), (x, 1.1, z), aura, 14, .7, .8, .1)
    if seen % 2 == 0: L_ = bpy.data.lights.new('lamp', 'POINT'); L_.energy = 7; L_.color = (.85, .55, 1); L_.shadow_soft_size = .03; q = bpy.data.objects.new('lamp', L_); p_ = np.array([.44, .59, -.21]) @ np.array([[math.cos(turn), 0, math.sin(turn)], [0, 1, 0], [-math.sin(turn), 0, math.cos(turn)]]).T + [x, 0, z]; q.location = (p_[0], -p_[2], p_[1]); sc.collection.objects.link(q)
sc.cycles.transparent_max_bounces = 16
# Straw, as in the game, and moonlight through high windows.
bm = bmesh.new()
for _ in range(1500):
    x, z = 8.1 + rng.normal() * .62, 3.5 + rng.normal() * .36; g = bmesh.ops.create_cube(bm, size=1); l_ = .05 + rng.random() * .12; bmesh.ops.scale(bm, vec=(l_, .005, .003), verts=g['verts']); bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(rng.random() * 6.28, 3, 'Z') @ Matrix.Rotation(rng.normal() * .12, 3, 'Y'), verts=g['verts']); bmesh.ops.translate(bm, vec=(x, -z, .005 + rng.random() * .02), verts=g['verts'])
me = bpy.data.meshes.new('straw'); bm.to_mesh(me); bm.free(); give(me, (.34, .22, .075), .7, 0); sc.collection.objects.link(bpy.data.objects.new('straw', me))
