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
    gone = ramp(ma('ADD', ma('MULTIPLY', ma('SUBTRACT', strand, .5), 1.5), ma('ADD', ma('MULTIPLY', ma('SUBTRACT', mid, .5), .5), ma('MULTIPLY', ma('SUBTRACT', .80, y), 1.15))), .20, .46)  # holes, more and more of them further down
    face = k.new('ShaderNodeLayerWeight'); face.inputs['Blend'].default_value = .45; rim = ma('POWER', face.outputs['Facing'], 2.2)
    thick = ma('ADD', .42, ma('ADD', ma('MULTIPLY', rim, .5), ma('MULTIPLY', ma('SUBTRACT', thread, .5), .7)), clamp=True); alpha = ma('ADD', ma('MULTIPLY', veil, ma('MULTIPLY', thick, ma('SUBTRACT', 1, gone))), ma('MULTIPLY', ma('SUBTRACT', 1, veil), ramp(y, .30, .75)))
    deep = ramp(k.point, .5, .45); c = mix(ma('MULTIPLY', ramp(mid, .45, .7), .5), col, tuple(q * .10 for q in aura)); c = mix(ma('MULTIPLY', deep, .9), c, (.002, .004, .004)); k.put(k.p.inputs['Base Color'], c); k.put(k.p.inputs['Roughness'], ma('ADD', .25, ma('MULTIPLY', mid, .5))); k.put(k.p.inputs['Metallic'], metal); k.put(k.p.inputs['Alpha'], alpha)
    # The torn edge burns, as it does in the game.
    burn = ma('MULTIPLY', ma('MULTIPLY', ramp(gone, .02, .5), ma('SUBTRACT', 1, ramp(gone, .6, .98))), veil); lit = ma('ADD', ma('MULTIPLY', veil, ma('ADD', ma('MULTIPLY', rim, 1.15), .05)), ma('ADD', ma('MULTIPLY', burn, 1.6), ma('MULTIPLY', ma('MULTIPLY', ma('SUBTRACT', 1, veil), rim), .30))); eyes = ramp(glow, .5, 1)
    k.put(k.p.inputs['Emission Color'], mix(eyes, aura, col)); k.put(k.p.inputs['Emission Strength'], ma('ADD', lit, ma('MULTIPLY', eyes, 14)))
    b = k.new('ShaderNodeBump'); b.inputs['Strength'].default_value = .8; b.inputs['Distance'].default_value = .012; k.L.new(ma('ADD', ma('MULTIPLY', thread, .5), ma('ADD', strand, mid)), b.inputs['Height']); k.L.new(b.outputs[0], k.p.inputs['Normal']); return k.m
def wisp(x, z, aura, back):
    """Mist that pours off the hem and lies on the floor behind."""
    bpy.ops.mesh.primitive_uv_sphere_add(radius=1, location=(x + back[0] * .3, -z - back[1] * .3, .30), scale=(.80, .80, .52)); o = bpy.context.object; m = bpy.data.materials.new('wisp'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); N, L = t.nodes, t.links
    v = N.new('ShaderNodeVolumePrincipled'); co_ = N.new('ShaderNodeTexCoord'); n_ = N.new('ShaderNodeTexNoise'); n_.inputs['Scale'].default_value = 2.1; n_.inputs['Detail'].default_value = 5; n_.inputs['Distortion'].default_value = 1.3; L.new(co_.outputs['Object'], n_.inputs['Vector']); ln = N.new('ShaderNodeVectorMath'); ln.operation = 'LENGTH'; L.new(co_.outputs['Object'], ln.inputs[0])
    e = N.new('ShaderNodeMapRange'); e.inputs[1].default_value = 1; e.inputs[2].default_value = -.1; L.new(ln.outputs['Value'], e.inputs[0]); r_ = N.new('ShaderNodeMapRange'); r_.inputs[1].default_value = .47; r_.inputs[2].default_value = .72; L.new(n_.outputs[0], r_.inputs[0]); q = N.new('ShaderNodeMath'); q.operation = 'MULTIPLY'; L.new(e.outputs[0], q.inputs[0]); L.new(r_.outputs[0], q.inputs[1]); g = N.new('ShaderNodeMath'); g.operation = 'MULTIPLY'; g.inputs[1].default_value = 3.2; L.new(q.outputs[0], g.inputs[0]); L.new(g.outputs[0], v.inputs['Density']); s = N.new('ShaderNodeMath'); s.operation = 'MULTIPLY'; s.inputs[1].default_value = .55; L.new(q.outputs[0], s.inputs[0]); L.new(s.outputs[0], v.inputs['Emission Strength'])
    v.inputs['Color'].default_value = (.7, .8, .8, 1); v.inputs['Emission Color'].default_value = (*aura, 1); out = N.new('ShaderNodeOutputMaterial'); L.new(v.outputs[0], out.inputs[1]); o.data.materials.append(m)
MAIL = knight_mat(); AURA = [(.16, 1, .72), (.52, .26, 1)]; seen = 0
for i, m in enumerate(d['meshes']):
    if m.get('unit') not in ('knight', 'ghost'): continue
    here = [o for o in bpy.data.objects if o.name.startswith(f'{i}-')]
    if not here: continue
    if m['unit'] == 'knight': mat = MAIL
    else:
        aura = AURA[seen % 2]; seen += 1; mat = ghost_mat(f'ghost{i}', aura); W_m = np.array(m['world']).reshape(4, 4).T; x, z = W_m[0, 3], W_m[2, 3]; wisp(x, z, aura, (-W_m[0, 0], -W_m[2, 0])); L_ = bpy.data.lights.new('aura', 'POINT'); L_.energy = 11; L_.color = aura; L_.shadow_soft_size = .3; q = bpy.data.objects.new('aura', L_); q.location = (x, -z, .55); sc.collection.objects.link(q)
    for o in here:
        o.data.materials[0] = mat
        if m['unit'] == 'ghost': [setattr(q, 'levels', 1) or setattr(q, 'render_levels', 1) for q in o.modifiers]
sc.cycles.transparent_max_bounces = 16
# Straw, as in the game, and moonlight through high windows.
bm = bmesh.new()
for _ in range(1500):
    x, z = 8.1 + rng.normal() * .62, 3.5 + rng.normal() * .36; g = bmesh.ops.create_cube(bm, size=1); l_ = .05 + rng.random() * .12; bmesh.ops.scale(bm, vec=(l_, .005, .003), verts=g['verts']); bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=Matrix.Rotation(rng.random() * 6.28, 3, 'Z') @ Matrix.Rotation(rng.normal() * .12, 3, 'Y'), verts=g['verts']); bmesh.ops.translate(bm, vec=(x, -z, .005 + rng.random() * .02), verts=g['verts'])
me = bpy.data.meshes.new('straw'); bm.to_mesh(me); bm.free(); give(me, (.34, .22, .075), .7, 0); sc.collection.objects.link(bpy.data.objects.new('straw', me))
