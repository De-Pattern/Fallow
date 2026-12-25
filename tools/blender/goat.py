# The black goats of the hills on the Quiet (src/island/goats.js). Two bodies, a billy and a nanny; the game makes six of them unlike by size, horn, beard and belly. Same tools as creatures.py:
# a field of limbs turned into a skin, on bones. What is new here is the coat: locks of long hair laid one at a time, each let hang from where it grows, pushed off the body wherever it would go
# through it, and told how far down itself every point is (its uv), so that the game can draw single hairs in it and let its end lag. The mouth is modelled open; the game shuts it.
#   python tools/blender/goat.py <out folder> [goat_billy|goat_nanny]        then  node tools/goat-pack.mjs <out folder>        Front -z, metres.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
from sculpt import field as FIELD
def unit(a): return a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def fbm(p, f, s=0): return noise(p, f, s) * .55 + noise(p, f * 2.3, s + 1) * .3 + noise(p, f * 5.1, s + 2) * .15
def curve(pts, n):   # a smooth line through points
    f = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]; o = []
    for i in range(1, len(pts)):
        for k in range(n): t = k / n; o.append(.5 * (2 * f[i] + (f[i + 1] - f[i - 1]) * t + (2 * f[i - 1] - 5 * f[i] + 4 * f[i + 1] - f[i + 2]) * t * t + (3 * f[i] - f[i - 1] - 3 * f[i + 1] + f[i + 2]) * t ** 3))
    return np.array(o + [pts[-1]])
K, KB, SK, HF = (.024, .0215, .0205), (.034, .027, .022), (.036, .032, .031), (.03, .027, .025)   # the hair, the hair the sun has browned, bare skin, hoof
class Goat(Body):
    def __init__(s, bones): super().__init__(bones); s.U = []; s.hair = {k: [] for k in 'PNUCW'}
    def add(s, P, F, C, W, m, uv=None): super().add(P, F, C, W, m); s.U.append(uv if uv is not None else np.zeros((len(P), 2)))
    def save(s, name, mats, tris, hair):
        bpy.ops.wm.read_factory_settings(use_empty=True); P = np.concatenate(s.P); C = np.concatenate(s.C); U = np.concatenate(s.U); M = np.array(s.M); mt = {}
        for m, (r, two) in mats.items(): x = bpy.data.materials.new(m); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = r; at = x.node_tree.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Col'; x.node_tree.links.new(at.outputs[0], b.inputs['Base Color']); x.use_backface_culling = not two; mt[m] = x
        ad = bpy.data.armatures.new('rig'); ao = bpy.data.objects.new('rig', ad); bpy.context.collection.objects.link(ao); bpy.context.view_layer.objects.active = ao; bpy.ops.object.mode_set(mode='EDIT'); E = {}
        for n, (h, par) in s.B.items(): e = ad.edit_bones.new(n); e.head = (h[0], -h[2], h[1]); e.tail = e.head + Vector((0, 0, .05)); e.parent = E.get(par); E[n] = e
        bpy.ops.object.mode_set(mode='OBJECT'); tot = 0
        def put(nm, P, F, C, W, U, sl, N=None):
            nonlocal tot
            me = bpy.data.meshes.new(nm); me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], F); used = sorted(set(sl)); [me.materials.append(mt[m]) for m in used]; me.polygons.foreach_set('material_index', [used.index(m) for m in sl]); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).ravel())
            if U is not None: ul = me.uv_layers.new(name='uv'); vi = np.empty(len(me.loops), int); me.loops.foreach_get('vertex_index', vi); ul.data.foreach_set('uv', U[vi].ravel())
            if N is not None: me.normals_split_custom_set_from_vertices([(n[0], -n[2], n[1]) for n in N])
            o = bpy.data.objects.new(nm, me); bpy.context.collection.objects.link(o); G = {n: o.vertex_groups.new(name=n) for n in s.names}
            for i, d in enumerate(W):
                for n, w in d.items():
                    if w > .02: G[n].add([i], w, 'REPLACE')
            bpy.context.view_layer.objects.active = o; have = sum(len(p.vertices) - 2 for p in me.polygons)
            if nm == 'hide' and have > tris: md = o.modifiers.new('d', 'DECIMATE'); md.ratio = tris / have; bpy.ops.object.modifier_apply(modifier='d')
            o.parent = ao; o.modifiers.new('a', 'ARMATURE').object = ao; t = sum(len(p.vertices) - 2 for p in o.data.polygons); tot += t; print('  ', nm, t)
        for nm, keep in (('hide', (M == 'hide') | (M == 'nose')), ('parts', (M != 'hide') & (M != 'nose'))):
            fi = np.nonzero(keep)[0]; Fs = [s.F[i] for i in fi]; vs = sorted({v for f in Fs for v in f}); ix = {v: i for i, v in enumerate(vs)}; put(nm, P[vs], [tuple(ix[v] for v in f) for f in Fs], C[vs], [s.W[v] for v in vs], U[vs] if nm == 'parts' else None, list(M[fi]))
        H = s.hair; hp = np.concatenate(H['P']); q = []
        for base, cols, rows in hair:
            for r in range(rows - 1): q.append((base + 2 * r, base + 2 * r + 1, base + 2 * r + 3, base + 2 * r + 2))
        put('locks', hp, q, np.concatenate(H['C']), H['W'], np.concatenate(H['U']), ['hair'] * len(q), np.concatenate(H['N']))
        f = os.path.join(OUT, name + '.glb'); bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True); print(name, tot, 'triangles', os.path.getsize(f) // 1024, 'KB')

def goat(name, male):
    m = 1. if male else 0.; X = lambda s, x, y, z: (s * x, y, z)
    B = {'trunk': ((0, .62, .03), None), 'loin': ((0, .66, .13), 'trunk'), 'chest': ((0, .64, -.08), 'trunk'), 'belly': ((0, .52, .03), 'trunk'), 'neck1': ((0, .7, -.27), 'chest'), 'neck2': ((0, .83, -.375), 'neck1'), 'head': ((0, .955, -.475), 'neck2'), 'jaw': ((0, .912, -.522), 'head'), 'beard': ((0, .805, -.655), 'jaw'), 'lip': ((0, .87, -.69), 'head'), 'tail1': ((0, .735, .42), 'loin'), 'tail2': ((0, .775, .485), 'tail1')}
    for s, n in ((-1, 'L'), (1, 'R')):
        B[f'fore_{n}_upper'] = (X(s, .088, .575, -.275), 'chest'); B[f'fore_{n}_lower'] = (X(s, .092, .455, -.19), f'fore_{n}_upper'); B[f'fore_{n}_cannon'] = (X(s, .088, .262, -.203), f'fore_{n}_lower'); B[f'fore_{n}_hoof'] = (X(s, .086, .098, -.2), f'fore_{n}_cannon')
        B[f'hind_{n}_upper'] = (X(s, .075, .655, .29), 'loin'); B[f'hind_{n}_lower'] = (X(s, .1, .47, .185), f'hind_{n}_upper'); B[f'hind_{n}_cannon'] = (X(s, .088, .3, .372), f'hind_{n}_lower'); B[f'hind_{n}_hoof'] = (X(s, .086, .098, .345), f'hind_{n}_cannon')
    # the head's own directions: from between the eyes, a along the face, h up from it
    lean = .62; H0 = V(0, .975, -.495); f = V(0, -math.sin(lean), -math.cos(lean)); u = V(0, math.cos(lean), -math.sin(lean)); q = lambda x, a, h: V(x, 0, 0) + H0 + f * a + u * h
    open_ = .3; jq = V(*B['jaw'][0])   # the jaw is modelled this far open, about its hinge
    def j(x, a, h): p = q(x, a, h) - jq; c, sn = math.cos(open_), math.sin(open_); return V(p[0], p[1] * c + p[2] * sn, p[2] * c - p[1] * sn) + jq
    for s, n in ((-1, 'L'), (1, 'R')):
        B[f'horn_{n}'] = (tuple(q(s * .024, -.022, .042)), 'head'); B[f'ear_{n}'] = (tuple(q(s * .05, -.052, .012)), 'head'); B[f'eye_{n}'] = (tuple(q(s * .0372, .0425, .0135)), 'head'); B[f'lid_{n}'] = (B[f'eye_{n}'][0], 'head')
    b = Goat(B); T = []
    a = lambda bn, p, r, ra, rb, c=K, k=.05, sc=(1, 1, 1), cut=False: T.append(L(bn, tuple(p), tuple(r), ra, rb, c, k, sc, cut))
    # the trunk: a barrel wider behind than before, withers, a hard spine, hips that show; the billy heavier in front
    a('chest', (0, .6, -.17), (0, .6, -.02), .138 + .012 * m, .15, k=.08, sc=(.8, 1.12, 1)); a('trunk', (0, .595, .0), (0, .585, .16), .156, .152 + .014 * (1 - m), k=.08, sc=(.88, 1.02, 1)); a('belly', (0, .53, .02), (0, .52, .14), .118, .112 + .02 * (1 - m), k=.08, sc=(1., .9, 1)); a('loin', (0, .645, .22), (0, .64, .33), .115, .1, k=.09, sc=(.95, 1, 1)); a('loin', (0, .69, .33), (0, .7, .4), .06, .04, k=.06)
    a('chest', (0, .74, -.2), (0, .735, -.05), .042, .03, k=.06, sc=(.8, 1, 1)); a('trunk', (0, .735, -.05), (0, .75, .15), .026, .026, k=.05); a('loin', (0, .75, .15), (0, .735, .38), .026, .024, k=.05); a('chest', (0, .53, -.23), (0, .58, -.27), .08, .078, k=.07, sc=(.8, 1, 1)); a('tail1', (0, .73, .4), (0, .775, .485), .02, .013, k=.03); a('tail2', (0, .775, .485), (0, .8, .54), .013, .008, k=.02)
    w = 1 + .16 * m; a('chest', (0, .665, -.2), (0, .72, -.29), .108 * w, .09 * w, k=.08, sc=(.74, 1.1, 1)); a('neck1', (0, .71, -.285), (0, .825, -.375), .084 * w, .068 * w, k=.06, sc=(.78, 1, 1)); a('neck2', (0, .815, -.37), (0, .93, -.452), .067 * w, .054 * (1 + .08 * m), k=.05, sc=(.84, 1, 1)); a('neck2', (0, .84, -.42), (0, .915, -.488), .032, .03, k=.04)
    for s, n in ((-1, 'L'), (1, 'R')):
        a('chest', X(s, .062, .72, -.17), X(s, .092, .585, -.265), .046, .05, k=.06, sc=(.6, 1, 1)); a('loin', X(s, .085, .725, .27), X(s, .088, .715, .29), .022, .022, k=.05); a('loin', X(s, .045, .7, .41), X(s, .045, .69, .415), .022, .022, k=.04)
        F = f'fore_{n}_'; a(F + 'upper', X(s, .09, .58, -.265), X(s, .095, .47, -.195), .056, .042, k=.05, sc=(.68, 1, 1)); a(F + 'lower', X(s, .092, .47, -.182), X(s, .092, .465, -.165), .022, .018, k=.03); a(F + 'lower', X(s, .093, .455, -.193), X(s, .089, .29, -.203), .033, .0195, k=.03, sc=(.85, 1, 1)); a(F + 'lower', X(s, .088, .285, -.207), X(s, .088, .258, -.208), .0215, .0215, k=.02, sc=(1, 1, .95)); a(F + 'cannon', X(s, .088, .25, -.203), X(s, .087, .12, -.2), .0155, .0148, k=.018, sc=(.95, 1, 1)); a(F + 'cannon', X(s, .087, .22, -.187), X(s, .087, .12, -.187), .007, .007, k=.012); a(F + 'cannon', X(s, .087, .102, -.2), X(s, .087, .096, -.199), .0192, .0186, k=.018)
        a(F + 'hoof', X(s, .087, .092, -.203), X(s, .087, .052, -.219), .0155, .0165, k=.014)
        Q = f'hind_{n}_'; a(Q + 'upper', X(s, .072, .655, .285), X(s, .1, .5, .2), .1, .062, k=.07, sc=(.62, 1, 1)); a(Q + 'upper', X(s, .075, .64, .36), X(s, .092, .49, .3), .062, .034, k=.06, sc=(.6, 1, 1)); a(Q + 'lower', X(s, .1, .475, .195), X(s, .092, .35, .325), .044, .021, k=.04, sc=(.72, 1, 1)); a(Q + 'lower', X(s, .091, .36, .372), X(s, .089, .315, .388), .0095, .012, k=.02); a(Q + 'lower', X(s, .092, .36, .318), X(s, .088, .305, .367), .02, .021, k=.025); a(Q + 'cannon', X(s, .088, .3, .37), X(s, .087, .12, .347), .0175, .0155, k=.018, sc=(.95, 1, 1)); a(Q + 'cannon', X(s, .087, .102, .345), X(s, .087, .096, .345), .02, .019, k=.018); a(Q + 'hoof', X(s, .087, .092, .342), X(s, .087, .052, .327), .016, .017, k=.014)
        for r in range(7): z = -.13 + r * .045; a('chest' if z < -.02 else 'trunk', X(s, .06, .725, z - .01), X(s, .118 + .004 * r, .62, z + .012), .01, .011, k=.03)
    trunk = list(T); T.clear()
    # the head: a long narrow wedge, a domed brow, cheeks, a dished face, a square mouth
    hm = 1 + .07 * m; a('head', q(0, -.03, -.004), q(0, .02, .0), .05 * hm, .0445 * hm, k=.03, sc=(.9, 1, 1)); a('head', q(0, .02, .01), q(0, .07, .004), .036 * hm, .031, k=.03, sc=(1.06, 1, 1)); a('head', q(0, .06, .0), q(0, .19, -.006), .032, .0215, k=.03, sc=(.82, 1, 1)); a('head', q(0, .05, -.018), q(0, .17, -.021), .032, .0225, k=.03, sc=(.86, 1, 1)); a('lip', q(0, .19, -.012), q(0, .212, -.016), .0235, .0215, k=.02, sc=(1.0, 1, 1)); a('head', q(0, -.045, .03), q(0, -.03, .042), .032 * hm, .03 * hm, k=.03, sc=(1.1, 1, 1)); a('head', q(0, .1, .013), q(0, .16, .004), .012, .011, k=.03)
    a('neck2', (0, .9, -.43), q(0, -.045, -.02), .054, .046, k=.04, sc=(.85, 1, 1))
    for s, n in ((-1, 'L'), (1, 'R')):
        a('head', q(s * .037, .012, .024), q(s * .038, .052, .027), .0115, .0115, k=.014); a('head', q(s * .036, .02, -.004), q(s * .031, .075, -.004), .0115, .01, k=.016); a('head', q(s * .0395, .042, .013), q(s * .06, .044, .014), .0122, .015, k=.007, cut=True); a('head', q(s * .028, .015, -.034), q(s * .022, .075, -.036), .025, .018, k=.022); a('head', q(s * .024, -.022, .04), q(s * .027, -.032, .062), .02 + .004 * m, .018 + .003 * m, k=.016); a('head', q(s * .044, -.052, .008), q(s * .056, -.056, .01), .015, .012, k=.018)
        a('jaw', j(s * .025, .005, -.05), j(s * .021, .065, -.056), .027, .019, k=.022); a('jaw', j(s * .02, .06, -.052), j(s * .0125, .17, -.047), .0145, .0115, k=.016); a('jaw', j(s * .017, .1, -.041), j(s * .015, .185, -.0405), .008, .0075, k=.012); a('lip', q(s * .0135, .2, -.022), q(s * .009, .215, -.028), .0115, .01, k=.012); a('lip', q(s * .0085, .219, .0005), q(s * .0165, .2205, -.0095), .0062, .0055, k=.007); a('lip', q(s * .0085, .2275, -.0105), q(s * .0135, .2305, -.0045), .0034, .0047, k=.003, cut=True); a('lip', q(s * .0135, .2305, -.0045), q(s * .0205, .2215, .0005), .0047, .002, k=.003, cut=True); a('head', q(s * .017, .115, -.012), q(s * .015, .17, -.018), .014, .013, k=.02)
    a('jaw', j(0, .05, -.054), j(0, .17, -.05), .0185, .0145, k=.02, sc=(1.1, 1, 1)); a('jaw', j(0, .178, -.05), j(0, .2, -.045), .016, .0135, k=.014, sc=(1.28, 1, 1)); a('neck2', (0, .87, -.478), j(0, .015, -.06), .026, .024, k=.03, sc=(.95, 1, 1))
    INSIDE = [L('head', q(0, .07, -.04), q(0, .23, -.049), .009, .0125, K, .008, (1.5, 1, 1), True)]; T += INSIDE
    head = list(T); allT = trunk + head
    mouthc = [q(0, .07, -.041), q(0, .21, -.049)]
    def paint(P, N, C):
        n = fbm(P, 60)[:, None]; big = noise(P, 6, 3)[:, None]; C = np.broadcast_to(V(*K), C.shape) * (.55 + .9 * n) + (V(*KB) - V(*K)) * np.clip(big * 2 - .9, 0, 1) * .8
        t = np.clip(((P - mouthc[0]) @ (mouthc[1] - mouthc[0])) / ((mouthc[1] - mouthc[0]) @ (mouthc[1] - mouthc[0])), 0, 1)[:, None]; d = np.linalg.norm((P - (mouthc[0] + (mouthc[1] - mouthc[0]) * t)) * V(.8, 1, 1), axis=1)[:, None]; inn = np.clip((.0165 - d) * 260, 0, 1) * (P[:, 2:3] < -.55); C = C * (1 - inn) + V(.075, .02, .022) * (.6 + .6 * n) * inn
        ns = np.clip(((P - H0) @ f - .205) * 200, 0, 1)[:, None] * np.clip(((P - H0) @ u + .03) * 200, 0, 1)[:, None]; C = C * (1 - ns) + V(.03, .026, .026) * (.7 + .5 * noise(P, 700)[:, None]) * ns; dk = np.clip(1 - np.min([np.linalg.norm(P - q(s * .0145, .229, -.005), axis=1) for s in (-1, 1)], 0) / .007, 0, 1)[:, None]; C = C * (1 - .9 * dk)
        for s in (-1, 1): e = np.linalg.norm(P - q(s * .043, .043, .013), axis=1)[:, None]; r = np.clip((.022 - e) * 160, 0, 1); C = C * (1 - r) + V(.016, .013, .013) * r
        leg = np.clip((.34 - P[:, 1:2]) * 6, 0, 1); C = C * (1 - .25 * leg); mud = np.clip(1 - P[:, 1:2] / .17, 0, 1) * (.35 + .8 * noise(P, 34, 6)[:, None]) * .7; return C * (1 - mud) + V(.062, .05, .037) * mud
    zc = -.43
    b.flesh(trunk, .0105, 'hide', paint, .022, box=(V(-1, .3, zc + .012), V(1, 2, 2))); b.flesh(trunk, .0052, 'hide', paint, .012, box=(V(-1, -.2, -1), V(1, .325, 2)))
    b.flesh([l for l in allT if min(l.a[2], l.b[2]) < -.3], .0036, 'hide', paint, .0085, box=(V(-1, .7, -1.2), V(1, 1.4, zc + .02)))
    # the bare wet nose: that part of the skin is another stuff
    PP = np.concatenate(b.P)
    for i, fc in enumerate(b.F):
        c = PP[list(fc)].mean(0) - H0
        if c @ f > .2075 + .012 * abs(math.sin(c[0] * 90)) and -.03 < c @ u < .012 and c[2] < -.1: b.M[i] = 'nose'
    # lower front teeth, a tongue, the hard pad above
    for i in range(8): x = (i - 3.5) * .0044; b.rod('jaw', [tuple(j(x * .85, .1865 - abs(x) * .3, -.039)), tuple(j(x, .196 - abs(x) * .35, -.0305)), tuple(j(x * 1.03, .1995 - abs(x) * .4, -.0255))], [.0026, .0027, .0013], V(.36, .31, .2) * (.75 + .4 * R.random()), 'tooth', 5)
    for s in (-1, 1):
        for i in range(6): b.rod('jaw', [tuple(j(s * .0135, .06 + i * .011, -.046)), tuple(j(s * .0135, .061 + i * .011, -.0345))], [.0052, .0038], (.3, .25, .16), 'tooth', 5); b.rod('head', [tuple(q(s * .0155, .06 + i * .011, -.03)), tuple(q(s * .0155, .061 + i * .011, -.0405))], [.005, .0036], (.28, .23, .15), 'tooth', 5)
    b.flesh([L('jaw', j(0, .07, -.043), j(0, .15, -.036), .0085, .0095, (.12, .045, .045), .01, (1.35, 1, 1)), L('jaw', j(0, .15, -.036), j(0, .178, -.032), .0095, .006, (.12, .045, .045), .008, (1.35, 1, 1))], .006, 'tongue')
    # eyes: a ball with the iris laid over its front (uv), lids over it
    for s, n in ((-1, 'L'), (1, 'R')):
        c = V(*B[f'eye_{n}'][0]); g = unit(V(s * .93, .05, 0) + f * .36); up = unit(u - g * (u @ g)); rt = np.cross(up, g); r = .0158; P, F, U = [], [], []; nn, mm = 14, 26
        for i in range(nn + 1):
            for k in range(mm): t, ph = math.pi * i / nn, 2 * math.pi * k / mm; d = g * math.cos(t) + (rt * math.cos(ph) + up * math.sin(ph)) * math.sin(t); bulge = 1 + .07 * max(0, math.cos(t)) ** 6; P.append(c + d * r * bulge); U.append((.5 + .5 * math.cos(ph) * (math.sin(t) / .9 if t < 1.571 else 1.12), .5 + .5 * math.sin(ph) * (math.sin(t) / .9 if t < 1.571 else 1.12)))
        for i in range(nn):
            for k in range(mm): F.append((i * mm + k, i * mm + (k + 1) % mm, (i + 1) * mm + (k + 1) % mm, (i + 1) * mm + k))
        b.add(np.array(P), F, V(1, 1, 1), [{f'eye_{n}': 1}] * len(P), 'eye', np.array(U))
        for bone, d0, wide, cc in ((f'lid_{n}', unit(up * 1. + g * .28), 1.16, .9), ('head', unit(-up + g * .16), 1.06, 1.)):   # upper lid, which shuts by turning about the eye; lower lid
            x = unit(np.cross(d0, V(.1, .2, 1.))); y = np.cross(d0, x); LP, LF, N1, M1 = [c + d0 * r * 1.09], [], 9, 26
            for i in range(1, N1 + 1): rr = r * (1.09 + (.05 if i == N1 - 1 else 0) - (.05 if i == N1 else 0)); LP += [c + rr * (d0 * math.cos(wide * i / N1) + math.sin(wide * i / N1) * (x * math.cos(k / M1 * 6.2832) + y * math.sin(k / M1 * 6.2832))) for k in range(M1)]
            LF += [(0, 1 + k, 1 + (k + 1) % M1) for k in range(M1)] + [(1 + (i - 1) * M1 + k, 1 + i * M1 + k, 1 + i * M1 + (k + 1) % M1, 1 + (i - 1) * M1 + (k + 1) % M1) for i in range(1, N1) for k in range(M1)]; b.add(np.array(LP), LF, V(.017, .0145, .014) * cc, [{bone: 1}] * len(LP), 'lid')
        for i in range(15): t = (i / 14 - .5) * 1.9; o = c + r * 1.1 * (g * .72 + up * .62) + rt * r * .95 * math.sin(t); o = c + unit(o - c) * r * 1.08; b.blade(f'lid_{n}', o, g * 1. - up * .25 + rt * .5 * math.sin(t), rt, .011 + .003 * R.random(), .00055, (.01, .009, .009), (.012, .01, .01), 'lash', bend=.35, n=3, tipw=.2)
    # ears: a long leaf, held out level, cupped, thick at the root, paler and thinly haired within
    for s, n in ((-1, 'L'), (1, 'R')):
        o = V(*B[f'ear_{n}'][0]); d0 = unit(V(s * .93, .02, .1) + f * -.12); fw = unit(V(0, .25, 0) + f * .9); fw = unit(fw - d0 * (fw @ d0)); nn = np.cross(d0, fw) * s; ln = .145; rows, cols = 15, 11
        if nn[1] < 0: nn = -nn
        for face in (0, 1):
            P, F, C, W = [], [], [], []
            for i in range(rows):
                t = i / (rows - 1); w_ = .034 * (math.sin(math.pi * min(1, t * .82 + .17)) ** .8) * (1 - .15 * t) if t < 1 else .0015; cen = o + d0 * ln * t - V(0, .035, 0) * t * t; cup = 1.25 * (1 - t) ** 1.3 + .35
                for k in range(cols): v = k / (cols - 1) * 2 - 1; ang = v * cup; hf = w_ * math.sin(ang) / max(math.sin(cup), .2); dep = w_ * (1 - math.cos(ang)) * 1.0; p = cen + fw * hf + nn * (dep - .5 * w_ * cup * .3) - nn * (0 if face else .0022 * (1 - v * v) * (1 - t * .8)); P.append(p); C.append(V(*K) * 1.0 if not face else (V(.052, .036, .033) * (.55 + .5 * abs(v)) * (.45 + .6 * t))); W.append({f'ear_{n}': min(1, .35 + 3 * t), 'head': max(0, .65 - 3 * t)})
            for i in range(rows - 1):
                for k in range(cols - 1): e = i * cols + k; F.append((e, e + 1, e + cols + 1, e + cols))
            b.add(np.array(P), F, np.array(C), W, 'ear')
        for i in range(44): t = .08 + .8 * R.random(); v = R.choice((-1, 1)) * (.75 + .25 * R.random()); cen = o + d0 * ln * t - V(0, .035, 0) * t * t; w_ = .034 * (math.sin(math.pi * min(1, t * .82 + .17)) ** .8); b.blade(f'ear_{n}', cen + fw * v * w_ * .8 + nn * w_ * .35, d0 * 1.3 - fw * v * .5 + nn * .22, fw, .02 + .014 * R.random(), .0012, K, K, 'lash', bend=.2 * -v, n=3, tipw=.2)
    # horns: grown ring on ring, keeled in front, swept up, back and apart. The billy's go a long way
    for s, n in ((-1, 'L'), (1, 'R')):
        o = V(*B[f'horn_{n}'][0]); LN = .5 if male else .235; R0 = .0275 if male else .0165; N1, M1 = (104, 16) if male else (56, 13); p = o - u * .012; P, F, C = [], [], []; al0 = .28; turn = 2.05 if male else 1.25
        for i in range(N1 + 1):
            t = i / N1; al = al0 + turn * t ** .85; out = (.12 + .55 * t ** 1.2) if male else (.1 + .26 * t); dr = unit(V(s * out, math.cos(al), math.sin(al))); p = p + dr * LN / N1; front = unit(V(0, math.sin(al), -math.cos(al))); front = unit(front - dr * (front @ dr)); side = np.cross(dr, front); tw = s * .5 * t; ff = front * math.cos(tw) + side * math.sin(tw); sd = np.cross(dr, ff)
            rk = R0 * (1 - t ** 1.7) ** .8 + .0009; ring = (t * LN / (.021 - .008 * t)); saw = (ring % 1); amp = .085 * (1 - t) ** .5 * min(1, t * 14)
            for k in range(M1): g = 2 * math.pi * k / M1; cx, sx = math.cos(g), math.sin(g); keel = 1 + .28 * max(0, cx) ** 3; rg = 1 + amp * (math.sin(math.pi * saw) ** .6 - .35) * (.45 + .75 * max(0, cx * .8 + .2)) + .018 * math.sin(k * 5.1 + i * .23) + .02 * (R.random() - .5) * (1 - t); P.append(p + (ff * cx * 1.12 * keel + sd * sx * .74) * rk * rg); dark = .55 + .5 * math.sin(math.pi * saw) ** .8; C.append(V(.062, .05, .04) * dark * (1 + .35 * t) * (.8 + .4 * R.random()) + V(.05, .042, .03) * max(0, t - .7))
        for i in range(N1):
            for k in range(M1): e = i * M1; F.append((e + k, e + (k + 1) % M1, e + M1 + (k + 1) % M1, e + M1 + k))
        F.append(tuple(N1 * M1 + k for k in range(M1))); b.add(np.array(P), F, np.array(C), [{f'horn_{n}': 1}] * len(P), 'horn')
    # cloven feet: two claws each, a soft heel, dew claws behind
    for s, n in ((-1, 'L'), (1, 'R')):
        for leg, z0 in (('fore', -.219), ('hind', .327)):
            bn = f'{leg}_{n}_hoof'
            for t in (-1, 1):
                x = s * .087 + t * .0125; b.flesh([L(bn, (x, .046, z0 + .004), (x + t * .0012, .012, z0 - .012), .0118, .0142, HF, .006, (.86, 1, 1.15)), L(bn, (x + t * .001, .012, z0 - .014), (x - t * .002, .008, z0 - .04), .0125, .0055, HF, .008, (.86, 1, 1)), L(bn, (x, .014, z0 + .016), (x, .01, z0 + .014), .0118, .0115, HF, .008, (.9, 1, 1)), L(bn, (0 + x, -.021, z0 + .05), (x, -.021, z0 - .08), .021, .021, HF, .002, (1, 1, 1), True)], .0047, 'hoof', lambda P, N, C: C * (.5 + .9 * fbm(P * V(1, 3, 1), 90)[:, None]) + V(.03, .025, .018) * np.clip(1 - P[:, 1:2] / .03, 0, 1))
                b.rod(bn, [(s * .087 + t * .011, .084, z0 + .034), (s * .087 + t * .0135, .066, z0 + .04)], [.0062, .0024], HF, 'hoof', 7)
    # ---------- the coat
    solid = [l for l in allT if not l.cut]; sk = [l for l in allT]; hairs = []; base = 0
    P0 = np.concatenate([p for p, k in zip(b.P, range(len(b.P)))][:3]); F0 = [fc for fc, mt in zip(b.F, b.M) if mt == 'hide']; F0 = np.array(F0); ce = P0[F0].mean(1); fn = np.cross(P0[F0[:, 2]] - P0[F0[:, 0]], P0[F0[:, 3]] - P0[F0[:, 1]]); ar = np.linalg.norm(fn, axis=1) * .5; Dm = np.stack([l.d(ce) for l in solid], 1); bone = np.array([l.bone for l in solid])[Dm.argmin(1)]
    def G(p, e=.004): return unit(np.stack([(FIELD(near, p + V(*(e if q_ == i else 0 for q_ in range(3)))) - FIELD(near, p - V(*(e if q_ == i else 0 for q_ in range(3))))) for i in range(3)], 1))
    near = sk; Nc = unit(G(ce)); y, z = ce[:, 1], ce[:, 2]; ln, dens, gx, up_ = np.zeros(len(ce)), np.zeros(len(ce)), np.zeros((len(ce), 3)), np.full(len(ce), .3); br = lambda *ks: np.isin(bone, ks); rel = np.clip((.76 - y) / .3, 0, 1)
    k = br('trunk', 'belly', 'loin', 'chest'); ln[k] = (.075 + .085 * rel[k] ** 1.1 + .03 * (Nc[k, 1] < -.35)) * (1 + .12 * m); dens[k] = 1 + 1.3 * np.clip(Nc[k, 1] * 3 - 2, 0, 1); gx[k] = V(0, -1, .28)
    k = br('neck1', 'neck2'); fr = np.clip(-Nc[:, 2] * 1.1 - Nc[:, 1] * .6, 0, 1); ln[k] = (.07 + .075 * fr[k] * (.55 + .75 * m)) ; dens[k] = 1.15; gx[k] = V(0, -1, .22)
    k = np.char.endswith(bone, '_upper'); ln[k] = .115; dens[k] = 1.; gx[k] = V(0, -1, .16); k = np.char.endswith(bone, '_lower') & (y > .37); ln[k] = np.clip((y[k] - .3) * .75, .03, .1); dens[k] = 1.25; gx[k] = V(0, -1, .1); k = np.char.endswith(bone, '_lower') & (y <= .37); ln[k] = 0; dens[k] = 0; gx[k] = V(0, -1, .12)
    k = br('tail1', 'tail2'); ln[k] = .085; dens[k] = 4.; gx[k] = V(0, .2, 1); up_[k] = .7
    k = br('head', 'jaw', 'lip'); af = (ce - H0) @ f; hh = (ce - H0) @ u; ln[k] = 0; tuft = k & (af < .022) & (hh > .028); ln[tuft] = .034 + .016 * m; dens[tuft] = 5.; gx[tuft] = f * 1. - u * .1; up_[tuft] = .5; ck = k & (af < .045) & (hh < -.03); ln[ck] = .042; dens[ck] = 1.6; gx[ck] = V(0, -1, .5)
    chin = br('jaw') & (((ce - j(0, .18, -.05)) ** 2).sum(1) < .024 ** 2) & (Nc[:, 1] < .1); ln[chin] = .19 if male else .1; dens[chin] = 42. if male else 26.; gx[chin] = V(0, -1, .14); up_[chin] = .12
    front = (y < .66) & (z < -.27) & br('chest'); ln[front] *= 1.15 + .25 * m
    dens *= (ln > .02); pr = ar * dens; N_ = 3300 if male else 3000; pick = R.choice(len(ce), N_, p=pr / pr.sum()); jit = R.random((N_, 2)); tri = P0[F0[pick]]; ro = (tri[:, 0] * (1 - jit[:, :1]) + tri[:, 1] * jit[:, :1]) * (1 - jit[:, 1:]) + (tri[:, 3] * (1 - jit[:, :1]) + tri[:, 2] * jit[:, :1]) * jit[:, 1:]
    N0 = Nc[pick]; Ln = ln[pick] * (.72 + .55 * R.random(N_)); g0 = unit(gx[pick] + (R.random((N_, 3)) - .5) * V(.35, .2, .35)); isb = chin[pick]; tb = br('tail1', 'tail2')[pick]; tg = unit(g0 - N0 * (g0 * N0).sum(1, keepdims=True) + 1e-4); topk = (N0[:, 1] > .75) & ~tb & ~tuft[pick]; sd0 = np.sign(ro[:, 0] + (R.random(N_) - .5) * .03); tg[topk] = unit(np.column_stack([sd0 * np.where(np.arange(N_) % 5 < 2, .16, .85), -N0[:, 1] * .1, np.where(np.arange(N_) % 5 < 2, 1., .4)])[topk]); up_[pick[topk]] = .22
    S = 6; pos = ro - N0 * .004; di = unit(tg + N0 * up_[pick][:, None]); wd = np.where(isb, .0085, np.where(tuft[pick] | tb, .013, .019 + .012 * R.random(N_))) * np.clip(Ln / .1, .55, 1.15); ph1, ph2 = R.random(N_) * 6.28, R.random(N_) * 6.28; lay = R.random(N_); rowP, rowN, rowW = [pos], [N0], []; grav = np.where(tb[:, None], V(0, -.1, .3), V(0, -1, .02)); rn = Dm[pick]
    def wt(D, soft=.022): w = np.exp(-np.maximum(D - D.min(1, keepdims=True), 0) / soft); w[w < .06] = 0; return w / w.sum(1, keepdims=True)
    wroot = wt(rn)
    Wrows = [wroot]
    for i in range(1, S + 1):
        t = i / S; wob = np.column_stack([np.sin(ph1 + t * 7), 0 * ph1, np.cos(ph2 + t * 6)]) * .16; di = unit(di + grav * (.34 + .3 * t) + wob * (.4 + t)); pos = pos + di * (Ln / S)[:, None]
        for _ in range(2): d = FIELD(sk, pos); mg = .004 + (.004 + .02 * lay) * np.sin(math.pi * min(1, t * .75 + .1)) * np.where(isb, .1, 1); g = G(pos); push = np.maximum(mg - d, 0); pos = pos + g * push[:, None]
        if isb.any(): cz = pos[isb, 2].mean(); pos[isb, 0] *= .8; pos[isb, 2] = cz + (pos[isb, 2] - cz) * .84   # a beard draws together toward its end
        far = np.clip(d / .05, 0, 1)[:, None]; rowP.append(pos); rowN.append(unit(g * (1 - .3 * far) + N0 * .5 + unit(np.column_stack([pos[:, 0], 0 * d, 0 * d]) + 1e-5) * .15)); w2 = wt(np.stack([l.d(pos) for l in solid], 1), .03); keep = np.where((isb | tb | tuft[pick] | ck[pick]), 0, .75 * t)[:, None]; Wrows.append(wroot * (1 - keep) + w2 * keep)
    b_i = [l.bone for l in solid]; tone = R.random(N_); sun = np.clip(noise(ro, 5, 3) * 2 - .75, 0, 1); order = R.permutation(N_)
    for c_i in order:
        pts = np.array([r[c_i] for r in rowP]); nr = np.array([r[c_i] for r in rowN]); tn = unit(np.gradient(pts, axis=0)); sv = unit(np.cross(tn, nr)); tw = (R.random() - .5) * 1.1; sv = unit(sv * math.cos(tw) + nr * math.sin(tw)); hP, hN, hU, hC = [], [], [], []
        for i in range(S + 1):
            t = i / S; w_ = wd[c_i] * (1.05 - .42 * t); hP += [pts[i] - sv[i] * w_ * .5 + nr[i] * .0, pts[i] + sv[i] * w_ * .5]; hN += [unit(nr[i] - sv[i] * .35), unit(nr[i] + sv[i] * .35)]; hU += [(0, 1 - t), (1, 1 - t)]; c = (V(*K) * (.62 + .75 * tone[c_i]) + (V(*KB) * 1.25 - V(*K)) * np.clip(sun[c_i] * .9 * (.15 + t), 0, 1)) * (.42 + .58 * min(1, t * 2.2)); hC += [c, c]
            dct = {}
            for bn, ww in zip(b_i, Wrows[i][c_i]):
                if ww > .02: dct[bn] = dct.get(bn, 0) + ww
            if isb[c_i]: q1 = min(1, t * 1.6); dct = {'jaw': 1 - q1, 'beard': q1}
            b.hair['W'] += [dct, dct]
        b.hair['P'].append(np.array(hP)); b.hair['N'].append(np.array(hN)); b.hair['U'].append(np.array(hU)); b.hair['C'].append(np.array(hC)); hairs.append((base, 2, S + 1)); base += 2 * (S + 1)
    b.save(name, {'hide': (.8, False), 'nose': (.3, False), 'eye': (.05, False), 'lid': (.5, True), 'lash': (.6, True), 'ear': (.85, True), 'horn': (.55, False), 'hoof': (.6, False), 'tooth': (.35, False), 'tongue': (.35, False), 'hair': (.55, True)}, 15000, hairs)
for w in WANT or ['goat_billy', 'goat_nanny']: goat(w, w == 'goat_billy')
