# The walker's two hands. The bare shape and its weights are the generic hand of the WebXR Input Profiles (MIT, (c) Amazon); everything else is made here: a forearm, a skeleton whose fingers
# all bend about their own x, fingerless knitted gloves, nails, creases, dirt, and the sleeve of a waxed coat; painted by arithmetic and baked to one picture each of colour, slope and roughness.
#   python tools/blender/hands.py <right.glb> <out folder> [size]
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector, Matrix, noise
SRC, OUT = sys.argv[1], sys.argv[2]; SIZE = int(sys.argv[3]) if len(sys.argv) > 3 else 2048; os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=SRC); sc = bpy.context.scene
arm0 = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); me0 = next(o for o in bpy.data.objects if o.type == 'MESH' and 'hand' in o.name)
C = Matrix(((0, -1, 0), (0, 0, -1), (1, 0, 0))); w0 = arm0.matrix_world @ arm0.data.bones['wrist'].head_local; K = 1.05
T = lambda p: (C @ (p - w0)) * K
J = {b.name: T(arm0.matrix_world @ b.head_local) for b in arm0.data.bones}
FN = ['index', 'middle', 'ring', 'pinky']
names = {g.index: g.name for g in me0.vertex_groups}
def bone_of(n):
    if n.startswith('thumb'): return {'thumb-metacarpal': 't_0', 'thumb-phalanx-proximal': 't_1', 'thumb-phalanx-distal': 't_2', 'thumb-tip': 't_2'}[n]
    for i, f in enumerate(FN):
        if n.startswith(f): k = n.split('-')[-1] if 'phalanx' in n else ('tip' if n.endswith('tip') else 'metacarpal'); return {'proximal': f'f{i}_1', 'intermediate': f'f{i}_2', 'distal': f'f{i}_3', 'tip': f'f{i}_3', 'metacarpal': 'hand'}[k]
    return 'hand'
# ---- the mesh, in its own frame: fingers along +y, back of the hand +z, thumb toward -x
bm = bmesh.new(); bm.from_mesh(me0.data); dl0 = bm.verts.layers.deform.active; W = {}
for v in bm.verts: v.co = T(me0.matrix_world @ v.co)
bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
ymin = min(v.co.y for v in bm.verts); cap = [f for f in bm.faces if f.normal.y < -.8 and f.calc_center_median().y < ymin + .02]; print('cap', len(cap), 'of', len(bm.faces), ymin, max(v.co.y for v in bm.verts)); bmesh.ops.delete(bm, geom=cap, context='FACES'); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
loop = [e for e in bm.edges if e.is_boundary]
# the forearm goes on from the wrist, a little flat, thicker toward the elbow
cur = loop; c0 = sum((v.co for e in loop for v in e.verts), Vector()) / (2 * len(loop))
for i in range(11):
    r = bmesh.ops.extrude_edge_only(bm, edges=cur); vs = [g for g in r['geom'] if isinstance(g, bmesh.types.BMVert)]; cur = [g for g in r['geom'] if isinstance(g, bmesh.types.BMEdge) and all(v in vs for v in g.verts)]
    t = (i + 1) / 11; s = 1.012 + .035 * math.sin(t * 2.4)
    for v in vs: v.co.y -= .024; v.co.x = c0.x + (v.co.x - c0.x) * s; v.co.z = c0.z + (v.co.z - c0.z) * s
bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4]); bmesh.ops.join_triangles(bm, faces=bm.faces, angle_face_threshold=.6, angle_shape_threshold=.8)
me = bpy.data.meshes.new('hand'); names_new = ['forearm', 'hand', 't_0', 't_1', 't_2'] + [f'f{i}_{k}' for i in range(4) for k in (1, 2, 3)]
WT = []
for v in bm.verts:
    d = {}
    for g, w in v[dl0].items(): n = bone_of(names[g]); d[n] = d.get(n, 0) + w
    s = sum(d.values()) or 1; d = {k: x / s for k, x in d.items()} if d else {'hand': 1}
    f = min(1, max(0, (-v.co.y - .000) / .05)); f = f * f * (3 - 2 * f)
    if v.co.y < .02: d = {k: x * (1 - f) for k, x in d.items()}; d['forearm'] = d.get('forearm', 0) + f
    WT.append(d)
bm.verts.layers.deform.remove(dl0); bm.verts.index_update(); bm.to_mesh(me); bm.free()
for l in list(me.uv_layers): me.uv_layers.remove(l)
o = bpy.data.objects.new('hand', me); bpy.context.collection.objects.link(o); me.materials.clear()
for g in list(o.vertex_groups): o.vertex_groups.remove(g)
G = {n: o.vertex_groups.new(name=n) for n in names_new}
for i, d in enumerate(WT):
    for n, w in d.items():
        if w > .002: G[n].add([i], w, 'REPLACE')
for x in (arm0, me0): bpy.data.objects.remove(x)
bpy.context.view_layer.objects.active = o; o.select_set(True)
md = o.modifiers.new('s', 'SUBSURF'); md.levels = 2; bpy.ops.object.modifier_apply(modifier='s'); me = o.data
# ---- where every point is on its finger: along it from each joint, across it, and round it. The painting is done in these
CH = {f'f{i}': [J[f'{f}-finger-phalanx-proximal'], J[f'{f}-finger-phalanx-intermediate'], J[f'{f}-finger-phalanx-distal'], J[f'{f}-finger-tip']] for i, f in enumerate(FN)}
CH['t'] = [J['thumb-metacarpal'], J['thumb-phalanx-proximal'], J['thumb-phalanx-distal'], J['thumb-tip']]
N = len(me.vertices); co = np.zeros(N * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3); no = np.zeros(N * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
gi = {g.index: g.name for g in o.vertex_groups}; dom = []
for v in me.vertices: q = max(v.groups, key=lambda g: g.weight, default=None); dom.append(gi[q.group] if q else 'hand')
A = {k: np.zeros(N, np.float32) for k in ('gd', 'j1', 'j2', 'nu', 'nv', 'nb', 'fg')}; A['gd'][:] = -.05; A['j1'][:] = A['j2'][:] = 1; A['nu'][:] = 1; A['nv'][:] = 1
BACK = {'f0': Vector((-.05, 0, 1)), 'f1': Vector((0, 0, 1)), 'f2': Vector((.12, 0, 1)), 'f3': Vector((.24, 0, 1))}
ch = CH['t']; dT = (ch[3] - ch[2]).normalized(); BACK['t'] = (Vector((-.72, 0, .62)) - dT * Vector((-.72, 0, .62)).dot(dT)).normalized()
for i in range(N):
    n = dom[i]; key = 't' if n[0] == 't' else n[:2] if n[0] == 'f' and n[1].isdigit() else None
    if not key: continue
    ch = CH[key]; p = Vector(co[i]); s = 0; best = (9, 0, 0)
    acc = 0
    for k in range(3):
        a, b = ch[k], ch[k + 1]; d = b - a; L = d.length; u = (p - a).dot(d) / (L * L); uc = max(-1 if k == 0 else 0, min(1 if k < 2 else 2, u)); e = (p - (a + d * uc)).length
        if e < best[0]: best = (e, acc + uc * L, k)
        acc += L
    al = best[1]; L1 = (ch[1] - ch[0]).length; L2 = (ch[2] - ch[1]).length; L3 = (ch[3] - ch[2]).length
    A['fg'][i] = 1; A['gd'][i] = al - ((L1 * .62) if key != 't' else L1 + L2 * .42); A['j1'][i] = al - L1; A['j2'][i] = al - L1 - L2
    bk = BACK[key]; dd = (ch[3] - ch[2]).normalized(); bk = (bk - dd * bk.dot(dd)).normalized(); sd = dd.cross(bk); q = p - ch[2]; A['nu'][i] = q.dot(dd) / L3; A['nv'][i] = q.dot(sd) / .0072 if key != 't' else q.dot(sd) / .0092; A['nb'][i] = Vector(no[i]).dot(bk)
# the glove is a thing worn: it stands off the hand, with a rolled hem where the fingers come out; the finger ends are a little fuller and the nails sit in them
for i in range(N):
    g = A['gd'][i]; k = 1 if g < 0 else 0; off = 0
    if A['fg'][i] == 0 or g < .001: off = .0013 + .0009 * math.exp(-((g + .0018) / .0016) ** 2) + .00025 * noise.noise(Vector(co[i]) * 160)
    elif g < .004: off = .0005
    nu, nv, nb = A['nu'][i], A['nv'][i], A['nb'][i]
    if A['fg'][i] and .1 < nu < 1.55 and nb > .25 and abs(nv) < 1.0: off -= .0005 * max(0, nb) * (1 - abs(nv) ** 4)
    co[i] += no[i] * off
me.vertices.foreach_set('co', co.reshape(-1)); me.update()
for k, a in A.items(): at = me.attributes.new(k, 'FLOAT', 'POINT'); at.data.foreach_set('value', a)
at = me.attributes.new('sl', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.zeros(N, np.float32))
# ---- the sleeve: a tube with folds that gather at the wrist, a turned hem and a strap
sm = bpy.data.meshes.new('sl'); S = bmesh.new(); nr, ns = 74, 72; rings = []
for i in range(nr):
    t = i / (nr - 1); y = -.052 - .30 * t; row = []
    for j in range(ns):
        a = j / ns * 2 * math.pi; r = .0385 + .018 * t ** .7; q = Vector((math.cos(a) * 1.4, math.sin(a) * 1.4, y * 21)); fold = noise.noise(q) * .0052 + noise.noise(q * Vector((.8, .8, 2.4)) + Vector((7, 3, 1))) * .0042 * (1 - .4 * t) + math.sin(y * 210 + 2.4 * math.sin(a + .6) + noise.noise(q) * 3) * .0024 * math.exp(-t * 2.2)
        fold += .0016 if t < .055 else 0; fold += .0022 * math.exp(-((t - .16) / .022) ** 6) if math.cos(a) < .9 else 0
        row.append(S.verts.new((c0.x + math.cos(a) * (r + fold) * 1.05, y, c0.z + math.sin(a) * (r + fold) * .92)))
    rings.append(row)
inner = [S.verts.new((v.co.x * .9 + c0.x * .1, v.co.y - .02, v.co.z * .9 + c0.z * .1)) for v in rings[0]]; first = [inner] + rings
for i in range(len(first) - 1):
    for j in range(ns): S.faces.new((first[i][j], first[i + 1][j], first[i + 1][(j + 1) % ns], first[i][(j + 1) % ns]))
bmesh.ops.recalc_face_normals(S, faces=S.faces); S.to_mesh(sm); S.free(); so = bpy.data.objects.new('sl', sm); bpy.context.collection.objects.link(so); ns_ = len(sm.vertices)
if sm.polygons[ns * 5].normal.dot(sm.polygons[ns * 5].center - Vector((c0.x, sm.polygons[ns * 5].center.y, c0.z))) < 0: sm.flip_normals()
for k in A: at = sm.attributes.new(k, 'FLOAT', 'POINT'); at.data.foreach_set('value', np.full(ns_, 1 if k != 'fg' else 0, np.float32))
at = sm.attributes.new('sl', 'FLOAT', 'POINT'); at.data.foreach_set('value', np.ones(ns_, np.float32)); so.vertex_groups.new(name='forearm').add(range(ns_), 1, 'REPLACE')
# what the sleeve covers is taken away
bpy.ops.object.select_all(action='DESELECT'); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if all(v.co.y < -.085 for v in f.verts)], context='FACES'); bm.to_mesh(o.data); bm.free()
so.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join(); me = o.data
for p in me.polygons: p.use_smooth = True
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=.004, area_weight=.2); bpy.ops.object.mode_set(mode='OBJECT')
# ---- the painting
mat = bpy.data.materials.new('hands'); mat.use_nodes = True; nt = mat.node_tree; nd, lk = nt.nodes, nt.links; nd.clear(); out = nd.new('ShaderNodeOutputMaterial'); bs = nd.new('ShaderNodeBsdfPrincipled'); lk.new(bs.outputs[0], out.inputs[0]); me.materials.clear(); me.materials.append(mat)
def attr(n): a = nd.new('ShaderNodeAttribute'); a.attribute_name = n; return a.outputs['Fac']
def M(op, a, b=None, c=None, clamp=False):
    m = nd.new('ShaderNodeMath'); m.operation = op; m.use_clamp = clamp
    for i, x in enumerate((a, b, c)):
        if x is None: continue
        if isinstance(x, (int, float)): m.inputs[i].default_value = x
        else: lk.new(x, m.inputs[i])
    return m.outputs[0]
def step(x, a, b): n = nd.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; lk.new(x, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; n.inputs[3].default_value = 0; n.inputs[4].default_value = 1; return n.outputs[0]
geo = nd.new('ShaderNodeTexCoord').outputs['Object']
def noi(sc_, det=4, dist=0, scale=None):
    n = nd.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = sc_; n.inputs['Detail'].default_value = det; n.inputs['Distortion'].default_value = dist
    if scale: mp = nd.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale; lk.new(geo, mp.inputs[0]); lk.new(mp.outputs[0], n.inputs[0])
    else: lk.new(geo, n.inputs[0])
    return n.outputs[0]
def mix(f, a, b):
    m = nd.new('ShaderNodeMix'); m.data_type = 'RGBA'; (lk.new(f, m.inputs[0]) if not isinstance(f, (int, float)) else setattr(m.inputs[0], 'default_value', f))
    for k, x in ((6, a), (7, b)):
        if isinstance(x, tuple): m.inputs[k].default_value = (*x, 1)
        else: lk.new(x, m.inputs[k])
    return m.outputs[2]
fmix = lambda f, a, b: M('ADD', M('MULTIPLY', a, M('SUBTRACT', 1, f)), M('MULTIPLY', b, f))
xyz = nd.new('ShaderNodeSeparateXYZ'); lk.new(geo, xyz.inputs[0]); X, Y, Z = xyz.outputs
gd, j1, j2, nu, nv, nb, fg, sl = [attr(k) for k in ('gd', 'j1', 'j2', 'nu', 'nv', 'nb', 'fg', 'sl')]
glove = M('MULTIPLY', M('SUBTRACT', 1, step(M('ADD', gd, M('MULTIPLY', M('SUBTRACT', noi(700), .5), .0012)), -.0003, .0003)), M('SUBTRACT', 1, sl), clamp=True)
# skin: cold and weathered; red over the joints and at the tips, mottled, veined with dirt in what is lowest
mot = noi(55, 5); fine = noi(900, 3); vor = nd.new('ShaderNodeTexVoronoi'); vor.inputs['Scale'].default_value = 1500; vor.feature = 'DISTANCE_TO_EDGE'; lk.new(geo, vor.inputs[0]); cells = step(vor.outputs['Distance'], 0, .22)
jr = M('ADD', M('POWER', 2.718, M('MULTIPLY', M('MULTIPLY', j1, j1), -14000)), M('POWER', 2.718, M('MULTIPLY', M('MULTIPLY', j2, j2), -22000)), clamp=True); back = step(nb, .1, .7)
skin = mix(step(mot, .3, .72), (.30, .165, .115), (.42, .262, .195)); skin = mix(M('MULTIPLY', M('MULTIPLY', jr, back), .55), skin, (.36, .125, .09)); skin = mix(M('MULTIPLY', step(nu, .55, 1.25), M('MULTIPLY', fg, .4)), skin, (.40, .165, .13))
crease = lambda j, f, w: M('MULTIPLY', M('POWER', M('ABSOLUTE', M('SINE', M('ADD', M('MULTIPLY', j, f), M('MULTIPLY', noi(210, 2), 3.2)))), 7), M('POWER', 2.718, M('MULTIPLY', M('MULTIPLY', j, j), w)))
cr = M('ADD', crease(j1, 1500, -26000), crease(j2, 1700, -42000), clamp=True); dirt = M('MULTIPLY', step(noi(38, 6, .6), .5, .74), .55); dirt = M('MAXIMUM', dirt, M('MULTIPLY', cr, .75)); skin = mix(M('MULTIPLY', dirt, .8), skin, (.052, .038, .028))
# the nail: a rounded field on the back of each last joint; pale at its root, ragged and black-edged at its end
nx = M('ABSOLUTE', nv); nlen = M('SUBTRACT', 1.3, M('MULTIPLY', M('MULTIPLY', nx, nx), .22)); nroot = M('ADD', .30, M('MULTIPLY', M('MULTIPLY', nx, nx), .3))
nailm = M('MULTIPLY', M('MULTIPLY', step(nx, .74, .69), M('MULTIPLY', step(M('SUBTRACT', nu, nroot), 0, .035), step(M('SUBTRACT', nu, nlen), .03, 0))), M('MULTIPLY', step(nb, .3, .42), fg))
rim = M('MULTIPLY', M('SUBTRACT', M('MULTIPLY', M('MULTIPLY', step(nx, 1.0, .84), step(M('SUBTRACT', nu, nroot), -.12, .02)), M('MULTIPLY', step(nb, .1, .25), M('MULTIPLY', fg, step(M('SUBTRACT', nu, nlen), .12, .02)))), nailm), 1, clamp=True)
end = step(M('SUBTRACT', nu, nlen), -.13, -.05); nailc = mix(step(M('SUBTRACT', nu, nroot), .22, .1), (.46, .29, .235), (.55, .42, .36)); nailc = mix(end, nailc, (.10, .075, .055)); nailc = mix(M('MULTIPLY', step(noi(260, 3), .52, .7), .5), nailc, (.16, .11, .08))
skin = mix(M('MULTIPLY', rim, .62), skin, (.06, .04, .032)); skin = mix(nailm, skin, nailc)
hs = M('ADD', M('MULTIPLY', cells, .00010), M('ADD', M('MULTIPLY', cr, -.00042), M('ADD', M('MULTIPLY', mot, .0003), M('ADD', M('MULTIPLY', nailm, .00022), M('MULTIPLY', rim, -.0003)))))
# the knit: stocking stitch, each stitch a leaning pair, worn thin and pilled at the palm
kx, ky = 1900, 2300; row = M('FLOOR', M('DIVIDE', M('MULTIPLY', Y, ky), 6.2832)); u = M('ADD', M('MULTIPLY', M('ADD', X, M('MULTIPLY', Z, .55)), kx), M('MULTIPLY', M('SUBTRACT', noi(150, 2), .5), 1.6)); vee = M('ABSOLUTE', M('SUBTRACT', M('FRACT', M('DIVIDE', u, 6.2832)), .5)); st = M('SINE', M('ADD', M('MULTIPLY', Y, ky), M('MULTIPLY', vee, 5.2))); knit = M('MULTIPLY', M('ADD', M('MULTIPLY', st, .5), .5), M('ADD', .35, M('MULTIPLY', step(M('ABSOLUTE', M('SUBTRACT', vee, .25)), .25, .05), .65)))
fuzz = noi(2600, 2); wear = step(noi(30, 5, 1), .48, .7); wool = mix(knit, (.012, .0125, .0135), (.062, .064, .066)); wool = mix(M('MULTIPLY', fuzz, .35), wool, (.10, .10, .098)); wool = mix(M('MULTIPLY', wear, .5), wool, (.085, .068, .05)); hw = M('ADD', M('MULTIPLY', knit, .00085), M('MULTIPLY', fuzz, .00022))
# the coat: waxed cotton, dark olive gone brown and pale along every fold, wet
wv = M('MULTIPLY', M('SINE', M('MULTIPLY', Y, 5200)), M('SINE', M('MULTIPLY', M('ADD', X, Z), 5200))); fold = nd.new('ShaderNodeNewGeometry').outputs['Pointiness']; ed = step(fold, .505, .56); coat = mix(step(noi(16, 6, .8), .35, .7), (.026, .029, .022), (.048, .046, .032)); coat = mix(M('MULTIPLY', ed, .6), coat, (.115, .10, .075)); coat = mix(M('MULTIPLY', step(noi(60, 6), .56, .75), .45), coat, (.03, .024, .018)); hem = M('MULTIPLY', step(Y, -.0705, -.0695), step(Y, -.0685, -.0695)); hc = M('ADD', M('MULTIPLY', wv, .00006), M('ADD', M('MULTIPLY', noi(420, 4), .0004), M('MULTIPLY', hem, -.0012)))
col = mix(sl, mix(glove, skin, wool), coat); hgt = fmix(sl, fmix(glove, hs, hw), hc)
rgh = fmix(sl, fmix(glove, fmix(nailm, M('ADD', .46, M('MULTIPLY', dirt, .35)), M('ADD', .3, M('MULTIPLY', end, .4))), .96), M('ADD', .42, M('MULTIPLY', noi(45, 5), .4)))
bp = nd.new('ShaderNodeBump'); bp.inputs['Distance'].default_value = 1; bp.inputs['Strength'].default_value = 1; lk.new(hgt, bp.inputs['Height']); lk.new(bp.outputs[0], bs.inputs['Normal']); lk.new(col, bs.inputs['Base Color']); lk.new(rgh, bs.inputs['Roughness'])
# ---- baking
sc.render.engine = 'CYCLES'; sc.cycles.samples = 8
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
except Exception as e: print(e)
imgs = {}
for k in ('diff', 'nor', 'rough'):
    im = bpy.data.images.new(k, SIZE, SIZE, float_buffer=False); im.colorspace_settings.name = 'sRGB' if k == 'diff' else 'Non-Color'; t = nd.new('ShaderNodeTexImage'); t.image = im; nd.active = t; t.select = True; sc.render.bake.margin = 12
    if k == 'diff': bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'})
    elif k == 'nor': bpy.ops.object.bake(type='NORMAL')
    else: bpy.ops.object.bake(type='ROUGHNESS')
    im.filepath_raw = os.path.join(OUT, k + '.png'); im.file_format = 'PNG'; im.save(); imgs[k] = im; t.select = False; print('baked', k)
nd.clear(); out = nd.new('ShaderNodeOutputMaterial'); bs = nd.new('ShaderNodeBsdfPrincipled'); lk.new(bs.outputs[0], out.inputs[0])
def ti(im): t = nd.new('ShaderNodeTexImage'); t.image = im; return t.outputs[0]
lk.new(ti(imgs['diff']), bs.inputs['Base Color']); nm = nd.new('ShaderNodeNormalMap'); lk.new(ti(imgs['nor']), nm.inputs['Color']); lk.new(nm.outputs[0], bs.inputs['Normal']); sp = nd.new('ShaderNodeSeparateColor'); lk.new(ti(imgs['rough']), sp.inputs[0]); lk.new(sp.outputs[1], bs.inputs['Roughness'])
# ---- the skeleton: every finger bone lies along +y with its back to +z, so to bend is to turn about x
ad = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', ad); bpy.context.collection.objects.link(ao); bpy.ops.object.select_all(action='DESELECT'); ao.select_set(True); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT')
def B(n, a, b, back, par): e = ad.edit_bones.new(n); e.head = a; e.tail = b; e.align_roll(back); e.parent = par; return e
f = B('forearm', Vector((c0.x, -.27, c0.z)), Vector((0, 0, 0)), Vector((0, 0, 1)), None); h = B('hand', Vector((0, 0, 0)), Vector((0, .07, 0)), Vector((0, 0, 1)), f)
for k in ('f0', 'f1', 'f2', 'f3', 't'):
    p = h
    for q in range(3): p = B(f'{k}_{q + (0 if k == "t" else 1)}', CH[k][q], CH[k][q + 1], BACK[k], p)
bpy.ops.object.mode_set(mode='OBJECT'); o.parent = ao; am = o.modifiers.new('a', 'ARMATURE'); am.object = ao
for a in list(me.attributes):
    if a.name in list(A) + ['sl']: me.attributes.remove(a)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'hands.blend'))
def export(n):
    bpy.ops.object.select_all(action='DESELECT'); ao.select_set(True); o.select_set(True); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, n + '.glb'), use_selection=True, export_format='GLB', export_animations=False, export_image_format='AUTO', export_yup=True)
export('hand_right'); print('right', len(me.polygons))
