# The five players, dressed again. Their bones, clips and bodies are the ones they came with; over them go a skirt, a mantle and a cowl of real cloth, let fall on the figure where it sits
# (they are only ever seen sitting) and then carried back to the skeleton's rest, so that the folds are the ones the cloth made. The hands get knuckles, and every point is darkened by
# what stands round it.
#   python tools/blender/players.py <out folder> [skins lyre bow reed harp]       then: node tools/players-pack.mjs <out folder>
import bpy, bmesh, sys, os, time, math, random, struct, json
from mathutils import Vector as V, Matrix, noise
from mathutils.bvhtree import BVHTree
OUT = sys.argv[1]; WHO = sys.argv[2:] or ['skins', 'lyre', 'bow', 'reed', 'harp']; ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
SRC = os.environ.get('FALLOW_PLAYERS', os.path.join(ROOT, 'public', 'scan', 'models'))
# how each wears it: mantle's reach, how ragged, how far the cowl stands, the tones of skirt, mantle, cowl over the cloth's own picture, and which way the mantle hangs
# (the owner's colours: pale undyed linen all over, one shade apart at most; what is under it is charcoal, smooth and dark, face and hands)
WEAR = {'skins': (.50, .8, .2, (.93, .90, .84), (.97, .94, .88), (.95, .92, .86), .06), 'lyre': (.54, .5, .205, (.94, .92, .87), (.97, .95, .90), (.93, .90, .84), -.05), 'bow': (.48, 1., .175, (.90, .87, .81), (.95, .92, .86), (.96, .93, .87), .0),
        'reed': (.55, .7, .165, (.92, .89, .83), (.94, .91, .85), (.97, .94, .88), .08), 'harp': (.52, .4, .2, (.96, .93, .88), (.93, .90, .85), (.95, .92, .87), -.08)}
SKIN = (.060, .061, .066)
def fb(p, f, s=0.): return noise.noise(V(p) * f + V((s, s * 1.7, s * .3))) * .6 + noise.noise(V(p) * f * 2.3 + V((s, 3, s))) * .4
def sheet(name, pts, faces): me = bpy.data.meshes.new(name); me.from_pydata(pts, [], faces); me.update(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); return o
def tube(rings, seg, close=False):
    f = []
    for r in range(rings - 1):
        for s in range(seg): a, b = r * seg + s, r * seg + (s + 1) % seg; f.append((a, b, b + seg, a + seg))
    return f
def cloth(o, pin, frames, coll, bend=.25, mass=.35, gap=.006):
    g = o.vertex_groups.new(name='pin')
    for i, w in pin: g.add([i], w, 'REPLACE')
    m = o.modifiers.new('c', 'CLOTH'); s = m.settings; s.quality = 5; s.mass = mass; s.tension_stiffness = 12; s.compression_stiffness = 12; s.shear_stiffness = 4; s.bending_stiffness = bend; s.air_damping = 2.5; s.vertex_group_mass = 'pin'
    c = m.collision_settings; c.collision_quality = 2; c.distance_min = gap; c.use_self_collision = True; c.self_distance_min = .005; c.self_friction = 8; m.point_cache.frame_start = 1; m.point_cache.frame_end = frames
    sc = bpy.context.scene; t0 = time.time()
    for f in range(1, frames + 1): sc.frame_set(f)
    dg = bpy.context.evaluated_depsgraph_get(); e = o.evaluated_get(dg); pts = [v.co.copy() for v in e.data.vertices]; o.modifiers.remove(m)
    for v, p in zip(o.data.vertices, pts): v.co = p
    o.data.update(); print('CLOTH', o.name, len(o.data.vertices), round(time.time() - t0, 1), 's', flush=True)
def solid(o, gap=.004, fr=14): m = o.modifiers.new('k', 'COLLISION'); o.collision.thickness_outer = gap; o.collision.cloth_friction = fr
def one(who):
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=os.path.join(SRC, 'made_player_%s.glb' % who)); random.seed(who); sd = random.random() * 40
    R, rag, cw, cS, cM, cC, lean = WEAR[who]; sc = bpy.context.scene
    arm = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]; body = [o for o in bpy.data.objects if o.type == 'MESH' and 'player' in o.name][0]
    # (tools/players-skin.mjs: which points were dark in the file)
    q = json.load(open(os.path.join(OUT, who + '.skin.json'))); at_ = body.data.attributes.new('bare', 'FLOAT', 'POINT'); assert len(q) == len(body.data.vertices)
    for i, v in enumerate(q): at_.data[i].value = 1. if v[3] < .12 else 0.
    for t in arm.animation_data.nla_tracks: t.mute = True
    for k in (body.data.shape_keys.key_blocks if body.data.shape_keys else []): k.value = 0
    if body.data.shape_keys: body.data.shape_keys.animation_data_clear(); body.shape_key_clear()
    arm.animation_data.action = bpy.data.actions['sit_idle']; sc.frame_set(40); arm.animation_data.action = None
    names = [b.name for b in arm.data.bones]; inv = body.matrix_world.inverted(); SK = {n: inv @ arm.matrix_world @ arm.pose.bones[n].matrix @ arm.data.bones[n].matrix_local.inverted() @ arm.matrix_world.inverted() @ body.matrix_world for n in names}
    at = lambda n: arm.matrix_world @ arm.pose.bones[n].head
    # ---- the old body, without its bib and hanging flaps (loose pieces that are neither the body nor the sleeves), one step finer
    bm = bmesh.new(); bm.from_mesh(body.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bm.verts.ensure_lookup_table(); seen = set(); drop = []
    for v in bm.verts:
        if v in seen: continue
        st = [v]; seen.add(v); vs = []
        while st:
            a = st.pop(); vs.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if b not in seen: seen.add(b); st.append(b)
        if len(vs) < 60 or 440 < len(vs) < 1200: drop += vs
    bmesh.ops.delete(bm, geom=drop, context='VERTS'); bm.to_mesh(body.data); bm.free(); body.data.shade_smooth()
    G = {g.index: g.name for g in body.vertex_groups}
    def wts(me): return [sorted([(G[g.group], g.weight) for g in v.groups if g.group in G and g.weight > .001], key=lambda q: -q[1])[:4] for v in me.vertices]
    # hands: thicker at the root, a knuckle at every joint, narrow between
    W = wts(body.data); J = {}
    for s in 'LR':
        for a in range(1, 5):
            c = [arm.matrix_world @ arm.data.bones['%s_Digit_%d_%d' % (s, a, b)].head_local for b in (1, 2, 3)]; e = arm.matrix_world @ arm.data.bones['%s_Digit_%d_3' % (s, a)].tail_local; J[s + str(a)] = c + [e]
    mw = body.matrix_world; mi = mw.inverted()
    for v, w in zip(body.data.vertices, W):
        if not w or 'Digit' not in w[0][0]: continue
        q = w[0][0].split('_'); L = J[q[0] + q[2]]; p = mw @ v.co; best = None
        for k in range(3):
            d = L[k + 1] - L[k]; t = max(0, min(1, (p - L[k]).dot(d) / max(1e-9, d.length_squared))); c = L[k] + d * t; r = (p - c).length
            if best is None or r < best[0]: best = (r, k, t, c)
        r, k, t, c = best; u = k + t; near = min(abs(u - j) for j in (0, 1, 2)); s = 1.06 - .13 * u + .16 * math.exp(-(near / .13) ** 2); v.co = mi @ (c + (p - c) * s)
    # ---- where it sits: the body as it is posed, for the cloth to fall on
    dg = bpy.context.evaluated_depsgraph_get(); pm = bpy.data.meshes.new_from_object(body.evaluated_get(dg)); W = wts(body.data)
    def solidof(name, keep, vox):
        me = pm.copy(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); o.matrix_world = mw; b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[v for v in b.verts if not keep(W[v.index], mw @ v.co)], context='VERTS'); b.to_mesh(me); b.free()
        m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .02; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('m', 'SMOOTH'); m.iterations = 4; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me2 = bpy.data.meshes.new_from_object(e); o.modifiers.clear(); o.data = me2; return o
    is_ = lambda w, *n: bool(w) and w[0][0].startswith(n)
    low = solidof('low', lambda w, p: p.z > -.02 and not is_(w, 'Forearm', 'Hand', 'L_D', 'R_D', 'UpperArm', 'Head', 'Neck'), .016); up = solidof('up', lambda w, p: p.z > .25 and not is_(w, 'Hand', 'L_D', 'R_D', 'Thigh', 'Shin', 'Foot'), .014)
    gr = sheet('ground', [(-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0)], [(0, 1, 2, 3)]); solid(gr, .003, 30); solid(low); up.hide_viewport = True
    out = []
    # ---- the skirt: from the waist, over the knees, to the ground
    sg, rn = 112, 52; hp = at('Hips'); pts = []
    for r in range(rn):
        k = r / (rn - 1)
        for s in range(sg):
            a = s / sg * math.tau; x, y = math.sin(a), math.cos(a); rr = .13 + (.64 + .2 * max(0, y) + .06 * fb((x * 2, y * 2, 0), 1.1, sd)) * k; e = max(0, k - .93) / .07; rr += e * .05 * rag * fb((x * 9, y * 9, 1), 1., sd)
            pts.append((hp.x + x * rr * 1.12, hp.y + y * rr + .02, hp.z + .47 - .2 * k + .012 * fb((x * rr * 9, y * rr * 9, 0), 1., sd + 2)))
    sk = sheet('skirt', pts, tube(rn, sg)); cloth(sk, [(s, 1.) for s in range(sg)] + [(sg + s, .5) for s in range(sg)], 42, low, .18); out.append((sk, cS, 'low')); solid(sk, .004, 10)
    # ---- the mantle: a round of heavier cloth over the shoulders, cut off the middle
    up.hide_viewport = False; solid(up); nk = at('Neck'); hd = at('Head'); ce = nk.lerp(hd, .75); rn2, sg2 = 36, 104; pts = []
    for r in range(rn2):
        k = r / (rn2 - 1)
        for s in range(sg2):
            a = s / sg2 * math.tau; x, y = math.sin(a), math.cos(a); rr = .1 + (R + .05 * fb((x * 2, y * 2, 4), 1., sd)) * k; e = max(0, k - .9) / .1; rr += e * .06 * rag * fb((x * 11, y * 11, 7), 1., sd + 5) - e * .03 * rag * (fb((x * 34, y * 34, 7), 1., sd + 5) > .25)
            pts.append((nk.x + x * rr * 1.06 + lean * k, nk.y + y * rr * .98 - .02, nk.z + .06 - .06 * k + .01 * fb((x * rr * 11, y * rr * 11, 2), 1., sd)))
    mt = sheet('mantle', pts, tube(rn2, sg2)); cloth(mt, [(s, 1.) for s in range(sg2)] + [(sg2 + s, .6) for s in range(sg2)], 38, up, .4, .45); out.append((mt, cM, 'up')); solid(mt, .004, 14)
    # ---- the cowl: a loop of cloth dropped round the neck, more of it than there is room for
    rn3, sg3 = 34, 88; pts = []
    for r in range(rn3):
        k = r / (rn3 - 1)
        for s in range(sg3):
            a = s / sg3 * math.tau; x, y = math.sin(a), math.cos(a); rr = cw + .02 * math.sin(k * 15 + 2 * math.sin(a + sd)) + .035 * k + .008 * fb((x * 6, y * 6, k * 8), 1., sd + 9); pts.append((ce.x * (1 - k) + nk.x * k + x * rr * 1.02, ce.y * (1 - k) + nk.y * k + y * rr * 1.04 - .025 + .02 * k, nk.z + .17 - .16 * k + .03 * y * (1 - k)))
    cl = sheet('cowl', pts, tube(rn3, sg3)); cloth(cl, [(s, .22) for s in range(sg3)], 34, up, .5, .5, .007); out.append((cl, cC, 'up'))
    # ---- everything on one skeleton: the new cloth takes the weights of the body under it, softened, and goes back to rest by them undone
    bare = [d.value for d in pm.attributes['bare'].data]
    bv = BVHTree.FromPolygons([mw @ v.co for v in pm.vertices], [tuple(p.vertices) for p in pm.polygons]); P, N, C, T, WW, F = [], [], [], [], [], []
    def soft(o, w, n):
        nb = [[] for _ in w]
        for e in o.data.edges: a, b = e.vertices; nb[a].append(b); nb[b].append(a)
        for _ in range(n):
            q = []
            for i, a in enumerate(w):
                d = dict(a)
                for j in nb[i]:
                    for k, x in w[j].items(): d[k] = d.get(k, 0) + x
                t = sum(d.values()); q.append({k: x / t for k, x in d.items() if x / t > .004})
            w = q
        return w
    def rest(p, w):
        M = Matrix(((0,) * 4,) * 4)
        for k, x in w: M = M + SK[k] * x
        return M.inverted_safe() @ p
    allw = []
    for o, col, part in out:
        m = o.modifiers.new('sm', 'SUBSURF'); m.levels = 1; m = o.modifiers.new('de', 'DECIMATE'); m.ratio = .36; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear(); o.data = me; w = []
        for v in me.vertices:
            p = v.co; co, no, i, d = bv.find_nearest(p); a = {}
            for vi in pm.polygons[i].vertices:
                k = 1 / (1e-4 + (mw @ pm.vertices[vi].co - co).length)
                for n, x in W[vi]:
                    if part == 'low' and not n.startswith(('Hips', 'Thigh', 'Shin', 'Foot', 'Spine')): n = 'Hips'
                    if part == 'up' and n.startswith(('Hand', 'L_D', 'R_D')): n = 'Forearm_' + ('L' if 'L' in n.split('_') else 'R')
                    if part == 'up' and n in ('Head',): n = 'Neck'
                    a[n] = a.get(n, 0) + x * k
            t = sum(a.values()) or 1; w.append({k: x / t for k, x in a.items()} if a else {'Spine_3': 1.})
        w = soft(o, w, 14); w = [sorted(q.items(), key=lambda z: -z[1])[:4] for q in w]; w = [[(k, x / sum(z[1] for z in q)) for k, x in q] for q in w]; allw.append(w)
    # how much sky each point sees, cast on everything as it sits
    vv, ff = [mw @ v.co for v in pm.vertices], [tuple(p.vertices) for p in pm.polygons]
    for o, _, _ in out: b = len(vv); vv += [v.co.copy() for v in o.data.vertices]; ff += [tuple(b + i for i in p.vertices) for p in o.data.polygons]
    occ = BVHTree.FromPolygons(vv, ff); DIR = []
    for i in range(18): z = 1 - (i + .5) / 18; r = math.sqrt(1 - z * z); a = i * 2.39996; DIR.append(V((r * math.cos(a), r * math.sin(a), z)))
    def ao(p, n):
        q = n.to_track_quat('Z', 'Y'); h = 0
        for d in DIR:
            hit = occ.ray_cast(p + n * .004, q @ d, .22)
            if hit[0] is not None: h += 1 - hit[3] / .22
        return 1 - h / len(DIR)
    def put(me, M, w, col, keep, wide, isbody):
        base = len(P); idx = {}; me.calc_loop_triangles()
        for v in me.vertices:
            p = M @ v.co; n = (M.to_3x3() @ v.normal).normalized()
            if not keep(v.index, p): continue
            idx[v.index] = len(P); q = body.data.vertices[v.index].co if isbody else rest(mi @ p, w[v.index]); a = min(ao(p, n), ao(p, -n) + .25) if not isbody else ao(p, n); dk = isbody and bare[v.index] > .5; a = max(.12, a) ** 1.35 if not dk else .55 + .45 * a; hand = dk; c = SKIN if dk else col
            mud = max(0, min(1, (.12 - p.z) / .12)) * .45 if not hand else 0; t = .9 + .22 * fb(p, 5., sd) + .12 * fb(p, 23., sd); P.append(q); N.append(n); C.append([max(0, x * a * t * (1 - mud) + mud * m * a) for x, m in zip(c, (.42, .37, .30))]); WW.append(w[v.index])
        for t in me.loop_triangles:
            if all(i in idx for i in t.vertices): F.append([idx[i] for i in t.vertices])
        return base
    # what is hidden under the skirt or in the ground is not kept
    hid = lambda i, p: not (p.z < .3 and is_(W[i], 'Hips', 'Hem', 'Spine_1')) and p.z > -.04
    put(pm, mw, W, WEAR[who][5], hid, 0, True)
    for (o, col, part), w in zip(out, allw): put(o.data, Matrix.Identity(4), w, col, lambda i, p: True, 0, False)
    # seat of the picture: laid over the rest by its own plane, 0.42 m to a tile
    pr = [mw @ p for p in P]; nr = [V((0, 0, 0)) for _ in P]
    for f in F:
        a, b, c = (pr[i] for i in f); n = (b - a).cross(c - a)
        for i in f: nr[i] += n
    for p, n in zip(pr, nr): T.append((math.atan2(p.x, p.y - .26) * .5 if abs(n.normalized().z) < .92 else p.x * 2, p.z * 2.2));
    gl = lambda p: (p.x, p.z, -p.y)
    B = {n: i for i, n in enumerate(names)}; ws = []
    for w in WW: w = (w or [('Hips', 1.)]) + [(names[0], 0.)] * 4; t = sum(x for _, x in w[:4]) or 1; ws.append([(B[k], x / t) for k, x in w[:4]])
    with open(os.path.join(OUT, who + '.bin'), 'wb') as h:
        for a in [gl(p) for p in pr]: h.write(struct.pack('<3f', *a))
        for a in [gl(n.normalized()) for n in nr]: h.write(struct.pack('<3f', *a))
        for a in T: h.write(struct.pack('<2f', *a))
        for a in C: h.write(struct.pack('<3f', *a))
        for a in ws: h.write(struct.pack('<4H', *[k for k, _ in a]))
        for a in ws: h.write(struct.pack('<4f', *[x for _, x in a]))
        for a in F: h.write(struct.pack('<3I', *a))
    json.dump({'n': len(P), 't': len(F), 'bones': names}, open(os.path.join(OUT, who + '.json'), 'w')); print('MADE', who, len(P), len(F))
    if os.environ.get('SHOW'):
        for o in list(sc.objects):
            if o.type != 'ARMATURE': o.hide_render = True
        o = sheet('show', [tuple(p) for p in pr], F); a = o.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, c in enumerate(C): a.data[i].color = (*[min(1, x * 1.6) for x in c], 1)
        for i, n in enumerate(names):
            g = o.vertex_groups.new(name=n)
        for i, w in enumerate(WW):
            for k, x in (w or [('Hips', 1.)]): o.vertex_groups[k].add([i], x, 'REPLACE')
        m = o.modifiers.new('a', 'ARMATURE'); m.object = arm; o.data.shade_smooth(); sc.render.engine = 'BLENDER_WORKBENCH'; sh = sc.display.shading; sh.light = 'STUDIO'; sh.color_type = 'VERTEX'; sh.show_cavity = False; sc.render.resolution_x = 620; sc.render.resolution_y = 780
        c = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', c); sc.collection.objects.link(co); sc.camera = co
        for act, tag in (('sit_idle', 'i'), ('play', 'p')):
            arm.animation_data.action = bpy.data.actions[act]; sc.frame_set(60)
            for n, (p, t, l) in {'f': ((.8, 2.3, 1.35), (0, .15, .62), 42), 'h': ((.5, 1.25, 1.4), (0, 0.1, 1.0), 42), 'b': ((-1., -2.2, 1.5), (0, 0, .62), 42)}.items():
                if tag == 'p' and n != 'f': continue
                co.location = p; co.rotation_euler = (V(t) - V(p)).to_track_quat('-Z', 'Y').to_euler(); c.lens = l; sc.render.filepath = os.path.join(OUT, who + '_' + tag + n + '.png'); bpy.ops.render.render(write_still=True)
for w in WHO: one(w)
