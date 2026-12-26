# The growth (src/game/beings.js), the stems it sends out (src/game/fauna.js: 1.5 and 1.2 m along x) and the small fungi on the island's fallen trunks (src/island/forest2.js).
# Everything is swept or turned: arms of cords run together and twisted, a body of folds that stands open in front, caps with their gills modelled, brackets with a ring for each year, wet threads.
#   python tools/blender/growth.py <out folder> [preview]      then  node tools/carcass-pack.mjs <out folder> growth fungus_set stem_arch stem_fork        y up, metres; the opening faces +z
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sculpt import *
nz = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-9)
def fbm(p, f, s=0): return noise(p, f, s) * .53 + noise(p, f * 2.1, s + 1) * .29 + noise(p, f * 4.4, s + 2) * .18
def curve(pts, n):
    pts = [V(*p) for p in pts]; f = [pts[0] * 2 - pts[1]] + pts + [pts[-1] * 2 - pts[-2]]; o = []
    for i in range(1, len(pts)):
        for k in range(8): t = k / 8; o.append(.5 * (2 * f[i] + (f[i + 1] - f[i - 1]) * t + (2 * f[i - 1] - 5 * f[i] + 4 * f[i + 1] - f[i + 2]) * t * t + (3 * f[i] - f[i - 1] - 3 * f[i + 1] + f[i + 2]) * t ** 3))
    c = np.array(o + [pts[-1]]); l = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(c, axis=0), axis=1))]); q = np.linspace(0, l[-1], n); return np.stack([np.interp(q, l, c[:, i]) for i in range(3)], 1), l[-1]
PARTS = {}
def put(mat, P, F, C):
    q = PARTS.setdefault(mat, dict(P=[], F=[], C=[], n=0)); q['F'] += [tuple(int(i) + q['n'] for i in f) for f in F]; q['P'].append(np.asarray(P, float)); q['C'].append(np.broadcast_to(C, (len(P), 3))); q['n'] += len(P)
def grid(n, M, wrap=True): return [(j * M + q, j * M + (q + 1) % M, (j + 1) * M + (q + 1) % M, (j + 1) * M + q) for j in range(n - 1) for q in range(M if wrap else M - 1)]
CREAM, GREY, BROWN, DEEP, GREEN = V(.50, .43, .32), V(.30, .27, .215), V(.135, .092, .062), V(.05, .033, .025), V(.17, .19, .09)
def frames(c):   # directions across a line that do not spin about it
    g = nz(np.gradient(c, axis=0)); a = nz(np.cross(g[0], V(.31, .9, .22))); A = [a]
    for t in g[1:]: a = a - t * (a @ t); a = nz(a); A.append(a)
    A = np.array(A); return g, A, np.cross(g, A)
# an arm: some cords grown together, twisting; r along it; dark in its creases, pale on its backs; knots where something once came out
def arm(pts, r0, r1, n=64, M=30, lobes=5, twist=2.2, seed=0, base=.35, mat='stalk', deep=.2, tipk=1.5):
    c, L0 = curve(pts, n); g, A, B = frames(c); P, C, S = [], [], []; u = np.linspace(0, 1, n); kn = [(R.uniform(.1, .85), R.uniform(0, 6.28), R.uniform(.08, .2)) for _ in range(5)]; ph = 2 * np.pi * np.arange(M) / M
    for j in range(n):
        r = (r1 + (r0 - r1) * (1 - u[j]) ** tipk) * (1 + .1 * math.sin(u[j] * 9 + seed)); q = np.abs(np.cos(lobes * .5 * (ph - twist * u[j] * L0 - .5 * math.sin(u[j] * 7 + seed)))); cre = (1 - q) ** 2.2; k = 1 - deep * cre
        for a, b, h in kn: k = k + h * np.exp(-((u[j] - a) * L0 / (r0 * 1.3)) ** 2 - ((ph - b + np.pi) % (2 * np.pi) - np.pi) ** 2 * 1.8)
        p = c[j] + (A[j] * np.cos(ph)[:, None] + B[j] * np.sin(ph)[:, None]) * (r * k)[:, None]; P.append(p); w = np.clip(1 - u[j] / base, 0, 1); col = CREAM * (1 - w) + BROWN * 1.5 * w; S.append(cre); C.append(col[None] * (1 - .72 * cre)[:, None])
    P = np.concatenate(P); C = np.concatenate(C); Nn = nz(P - np.repeat(c, M, 0)); f = fbm(P + seed, 9, seed); f2 = fbm(P + seed, 34, seed + 3); P = P + Nn * ((f - .5) * .22 * r0 + (f2 - .5) * .10 * r0)[:, None]; gm = np.clip((fbm(P, 3.2, 21) - .52) * 7, 0, 1) * np.clip(.35 + Nn[:, 1], 0, 1) * .6; gy = np.clip((fbm(P, 5, 25) - .45) * 4, 0, 1) * .6
    C = C * (1 - gy[:, None]) + GREY * C / CREAM.max() * 1.9 * gy[:, None]; C = C * (1 - gm[:, None]) + GREEN * gm[:, None]; C = C * (.55 + .9 * f2)[:, None]; P = np.concatenate([P, [c[-1] + g[-1] * r1 * .8, c[0]]]); C = np.concatenate([C, [C[-1], C[0]]]); m = len(P) - 2; put(mat, P, grid(n, M) + [(m, (n - 1) * M + q, (n - 1) * M + (q + 1) % M) for q in range(M)] + [(m + 1, (q + 1) % M, q) for q in range(M)], C); return c, g, (lambda t: (r1 + (r0 - r1) * (1 - t) ** tipk))
def tube(pts, rs, n, M, col, mat, seed=0):
    c, _ = curve(pts, n); g, A, B = frames(c); r = np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(rs)), rs); ph = 2 * np.pi * np.arange(M) / M; P = (c[:, None] + (A[:, None] * np.cos(ph)[None, :, None] + B[:, None] * np.sin(ph)[None, :, None]) * r[:, None, None]).reshape(-1, 3); col = np.asarray(col); C = np.repeat(col[None] if col.ndim == 1 else np.stack([np.interp(np.linspace(0, 1, n), np.linspace(0, 1, len(col)), col[:, i]) for i in range(3)], 1), n if col.ndim == 1 else 1, 0); C = np.repeat(C, M, 0) * (.7 + .6 * noise(P + seed, 60, 3))[:, None]; put(mat, P, grid(n, M) + [tuple(range(M))[::-1], tuple((n - 1) * M + q for q in range(M))], C); return c
def basis(up): up = nz(V(*up)); a = nz(np.cross(up, V(.2, .1, 1.) if abs(up[2]) < .9 else V(1., 0, 0))); return a, up, np.cross(a, up)
# a cap on its stalk. The top is felted and cracked and turned down at its rim; under it stand the gills, one long, one short; a torn skirt on the stalk
def cap(at, up, R0, h, stem, col=V(.17, .075, .05), q=1., bend=None, seed=0, mats=('cap', 'gill', 'stalk'), bell=.0):
    at = V(*at); a, u, b = basis(up); foot = at; top = at + u * stem; k = [foot, foot + u * stem * .5 + (a * R.normal(0, .12) + b * R.normal(0, .12)) * stem, top]; tube(k, [R0 * .17, R0 * .105, R0 * .115, R0 * .15], max(4, int(9 * q)), max(6, int(12 * q)), np.array([BROWN * 1.3, CREAM * .8, CREAM * .95]), mats[2], seed)
    M = max(14, int(44 * q)) ; J = max(4, int(9 * q)); ph = 2 * np.pi * np.arange(M) / M; edge = 1 + .07 * np.sin(ph * 3 + seed) + .05 * np.sin(ph * 5 + seed * 2) + .03 * np.sin(ph * 11 + seed); tilt = .16 * np.cos(ph + seed); P, C = [top + u * h], [col * .75]
    for j in range(1, J + 1):
        t = j / J; y = h * (1 - t ** (2.3 - bell)) - (h * .5 * max(0, t - .8) / .2 * .55); w = .5 + .5 * np.cos(ph * 2 + seed); rr = R0 * t * (1 + (edge - 1) * t); P += list(top + a * (np.cos(ph) * rr)[:, None] + b * (np.sin(ph) * rr)[:, None] + u * (y + tilt * h * t * .8)[:, None]); f = noise(np.stack([np.cos(ph) * t * 4, np.sin(ph) * t * 4, ph * 0 + seed], 1), 1.6, 5); C += list((col * (1 - t ** 3 * .1) + CREAM * .5 * t ** 7)[None] * (.6 + .75 * f)[:, None])
    F = [(0, 1 + (x + 1) % M, 1 + x) for x in range(M)] + [tuple(1 + i for i in f)[::-1] for f in grid(J, M)]; P = np.array(P); P = P + (noise(P + seed, 7 / R0 * .35, 4)[:, None] - .5) * u * h * .22; put(mats[0], P, F, np.array(C)); rim = P[-M:]
    G = max(20, int(R0 * 100 + 46 * q)) * 2; K = 5; pg = 2 * np.pi * np.arange(G) / G; Pg, Cg = [], []; ri = np.stack([np.interp(pg, np.append(ph, 2 * np.pi), np.append(rim[:, i], rim[0, i])) for i in range(3)], 1)
    for j in range(K + 1):
        t = j / K; inn = top + (a * np.cos(pg)[:, None] + b * np.sin(pg)[:, None]) * R0 * .13 - u * h * .02; p = ri * (1 - t) + inn * t; lift = h * .52 * math.sin(math.pi * min(1, t * .9 + .05)) ** .7; low = np.where(np.arange(G) % 2 == 0, np.where(np.arange(G) % 4 == 0, 1., .55 if t < .55 else .0), 0.); p = p + u * (lift - low * h * .34 * math.sin(math.pi * min(1, t * .8 + .12)))[:, None]; Pg += list(p); Cg += list(np.where((low > .2)[:, None], CREAM * .92, V(.12, .06, .045))) if 0 < j < K else [CREAM * .5] * G
    put(mats[1], np.array(Pg), grid(K + 1, G), np.array(Cg)); 
    if q > .55:   # the skirt
        s0 = foot * .32 + top * .68; Mm = 26; pp = 2 * np.pi * np.arange(Mm) / Mm; Ps, Cs = [], []
        for j in range(4): t = j / 3; rr = R0 * (.12 + .15 * t) * (1 + .12 * np.sin(pp * 6 + j)); Ps += list(s0 + (a * np.cos(pp)[:, None] + b * np.sin(pp)[:, None]) * rr[:, None] - u * (R0 * (.02 + .15 * t * t) * (1 + .5 * np.sin(pp * 4 + seed)))[:, None]); Cs += [CREAM * (.95 - .4 * t)] * Mm
        put(mats[1], np.array(Ps), grid(4, Mm), np.array(Cs))
# a bracket: half a disc standing out from what it grows on, thick at the root, a ring for each year, its rim pale and fat, fine pores under it
def bracket(at, out, R0, th, seed=0, q=1., up=(0, 1, 0), pal=(V(.20, .10, .055), V(.36, .22, .12), V(.09, .05, .035))):
    at = V(*at); o = nz(V(*out)); u = nz(V(*up) - o * (V(*up) @ o)); s = np.cross(u, o); M = max(12, int(30 * q)); J = max(6, int(13 * q)); an = np.linspace(-1.62, 1.62, M); ed = 1 + .06 * np.sin(an * 4 + seed) + .04 * np.sin(an * 9 + seed * 3); P, C = [], []
    for side in (1, -1):
        for j in range(J + 1):
            t = j / J; rr = R0 * t * ed * (.62 + .38 * np.cos(an) ** 2 * 1.0 + .1); ring = math.sin(t * 19 + seed); y = (th * (1 - t) ** .8 * .8 + th * .28 * math.sqrt(max(0, 1 - t ** 6)) + ring * th * .055) if side > 0 else (-th * (1 - t) ** 1.2 * .75 - th * .1 * math.sqrt(max(0, 1 - t ** 8))); y = y + R0 * .1 * t * t * np.sin(an * 2.4 + seed) + R0 * .05 * t * np.cos(an * 5 + seed); P += list(at - o * R0 * .1 + o * (np.cos(an) * rr)[:, None] + s * (np.sin(an) * rr)[:, None] + u * y[:, None]); c = pal[int(t * 6 + .3 * seed) % 3] if t < .86 else CREAM * 1.05; c = c if side > 0 else CREAM * (.75 - .25 * (1 - t)); C += list(c[None] * (.7 + .6 * noise(np.stack([an * 3, an * 0 + t * 5, an * 0 + seed], 1), 1.4, 6))[:, None])
    n = (J + 1) * M; put('cap', np.array(P), [f[::-1] for f in grid(J + 1, M, False)] + [tuple(i + n for i in f) for f in grid(J + 1, M, False)] + [(J * M + i, J * M + i + 1, n + J * M + i + 1, n + J * M + i) for i in range(M - 1)], np.array(C))
def thread(p, l, r=.004, col=V(.13, .085, .05)):   # wet, hanging, a drop at its end
    p = V(*p); d = V(R.normal(0, .03), -1, R.normal(0, .03)); tube([p + V(0, .01, 0), p + d * l * .5 + V(R.normal(0, .008), 0, R.normal(0, .008)), p + d * l * .93, p + d * l], [r * 1.7, r * .55, r * .4, r * 1.3, r * 2.1, r * .5], 13, 7, col, 'flesh')
def hook(at, d, l, r, seed=0): at = V(*at); d = nz(V(*d)); tube([at - d * r, at + d * l * .4 - V(0, l * .05, 0), at + d * l * .8 + V(0, l * .1, 0), at + d * l + V(0, l * .3, 0)], [r * 1.5, r * .8, r * .4, .0015], 15, 10, np.array([CREAM * .8, BROWN * 1.3, DEEP]), 'stalk', seed)
def out(name, tris=None, one=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); tot = 0
    for m, q in PARTS.items():
        nm = m if not one else m; P = np.concatenate(q['P']); C = np.clip(np.concatenate(q['C']), 0, 1); me = bpy.data.meshes.new(nm); me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], q['F']); me.validate(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); x = bpy.data.materials.new(m); x.use_nodes = True; bs = x.node_tree.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = dict(stalk=.66, cap=.5, gill=.75, flesh=.24).get(m, .55); vc = x.node_tree.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'Col'; x.node_tree.links.new(vc.outputs[0], bs.inputs['Base Color']); x.use_backface_culling = m == 'stalk'; me.materials.append(x); ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.column_stack([C, np.ones(len(C))]).ravel()); o = bpy.data.objects.new(nm, me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active = o; have = sum(len(p.vertices) - 2 for p in me.polygons)
        lim = tris.get(m, 1e9) if isinstance(tris, dict) else tris
        if lim and have > lim: md = o.modifiers.new('d', 'DECIMATE'); md.ratio = lim / have; bpy.ops.object.modifier_apply(modifier='d')
        t = sum(len(p.vertices) - 2 for p in o.data.polygons); tot += t; print('  ', m, have, '->', t)
    print(name, tot); bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, name + '.glb'), export_format='GLB', export_animations=False, export_yup=True, export_vertex_color='ACTIVE', export_all_vertex_colors=True)
def look(name, cams):
    if 'preview' not in WANT: return
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 9; sc.cycles.use_denoising = False; sc.render.threads_mode = 'FIXED'; sc.render.threads = 4; sc.render.resolution_x = 760; sc.render.resolution_y = 620; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.6, .66, .7, 1); sc.view_settings.view_transform = 'Standard'; bpy.ops.mesh.primitive_plane_add(size=30); su = bpy.data.lights.new('s', 'SUN'); su.energy = 2.2; su.angle = .3; so = bpy.data.objects.new('s', su); so.rotation_euler = (.7, .3, 0); bpy.context.collection.objects.link(so); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); sc.camera = cam
    for i, (e, t, fl) in enumerate(cams): cam.location = (e[0], -e[2], e[1]); cam.rotation_euler = (Vector((t[0], -t[2], t[1])) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = fl; sc.render.filepath = os.path.join(OUT, f'{name}{i}.png'); bpy.ops.render.render(write_still=True)
# ==== the growth
pol = lambda a, r, y: (math.sin(a) * r, y, math.cos(a) * r)
nU, nV = 260, 84; U = np.linspace(-np.pi, np.pi, nU, endpoint=False); P, C = [], []
for j in range(nV):   # the body: folds pressed together like a morel's, or a shut hand; in front they part and show what is wet
    v = j / (nV - 1); y = .62 + 2.02 * v; Rr = .80 * math.sin(math.pi * min(1, v * .93 + .055)) ** .62; uc = U - .75 * (v - .5) - .16 * math.sin(v * 11) - .1; wd = .2 + .5 * max(0, v - .2) + .07 * math.sin(v * 23); op = np.clip(1.5 * np.exp(-(uc / wd) ** 4) * math.exp(-((v - .58) / .25) ** 4) - .2, 0, 1); w = U * 23 + 1.3 * np.sin(v * 5 + U * 3) + 2.2 * noise(np.stack([np.cos(U) * 3, np.full(nU, v * 3), np.sin(U) * 3], 1), 1.1, 8); f = np.abs(np.sin(w * .5)); w2 = U * 96 + 2 * np.sin(v * 9 + U * 4); f2 = np.abs(np.sin(w2 * .5)); lip = np.clip(op * (1 - op) * 4, 0, 1) ** 2 * .35
    r = Rr * (1 - .21 * (1 - f) ** 1.6 * (1 - op) - .52 * op + op * .10 * f2 + .13 * lip); X = np.stack([np.sin(U) * r, np.full(nU, y) - .05 * lip, np.cos(U) * r * .96], 1); n1 = fbm(X, 6, 9); n2 = fbm(X, 24, 12); r2 = 1 + (n1 - .5) * .11 + (n2 - .5) * .035; X[:, 0] *= r2; X[:, 2] *= r2; P += list(X); pale = np.clip((noise(np.stack([np.round(w / np.pi / 2), np.full(nU, 1.), np.full(nU, 2.)], 1), 1.7, 3) - .3) * 2, 0, 1); c = (BROWN * 1.15)[None] * (1 - pale)[:, None] + (CREAM * .92)[None] * pale[:, None]; c = c * (.28 + .8 * f ** .8)[:, None]; k = op[:, None]; c = c * (1 - k) + (DEEP[None] * (1 - f2)[:, None] ** .6 + V(.36, .30, .21)[None] * f2[:, None] ** 2.2) * k; c = c * (1 - lip[:, None] * .6) + CREAM * 1.05 * lip[:, None] * .6; C += list(c * (.6 + .8 * n2)[:, None])
P += [V(0, .6, 0), V(0, 2.62, 0)]; C += [DEEP, BROWN]; n = nU * nV; put('stalk', np.array(P), [f for f in grid(nV, nU)] + [(n, (q + 1) % nU, q) for q in range(nU)] + [(n + 1, (nV - 1) * nU + q, (nV - 1) * nU + (q + 1) % nU) for q in range(nU)], np.array(C))
for i in range(19):   # what it stands on: roots like cords, some over others, out into the wet
    a = i / 19 * 6.283 + R.normal(0, .1); l = R.uniform(1.0, 1.9); w = R.normal(0, .35); arm([pol(a, .30, .95), pol(a + .1 * w, .44, .5), pol(a + .4 * w, .72, .14), pol(a + .8 * w, l * .72, .045), pol(a + 1.2 * w, l, -.05)], R.uniform(.085, .13), .012, n=34, M=16, lobes=4, twist=3, seed=i, base=.95, tipk=1.1)
ARMS = []   # the ribs of it: up out of the ground, out, and over; the tallest behind
for i, (a, r, h, t) in enumerate(((.95, 1.35, 2.5, .092), (1.5, 1.6, 3.05, .105), (2.05, 1.62, 3.6, .115), (2.62, 1.5, 4.0, .125), (3.18, 1.62, 4.15, .13), (3.75, 1.55, 3.75, .12), (4.3, 1.66, 3.2, .108), (4.85, 1.5, 2.75, .1), (5.4, 1.3, 2.2, .085), (.42, 1.25, 1.75, .07), (5.95, 1.2, 1.5, .065))):
    w = R.normal(0, .12); c, g, rr = arm([pol(a, .42, .12), pol(a + w, r * .82, .32), pol(a + w, r * 1.02, h * .34), pol(a + w * 2, r * 1.0, h * .68), pol(a + w * 2.4, r * .74, h * .94), pol(a + w * 3, r * .36, h * .985), pol(a + w * 3.4, r * .1, h * .86), pol(a + w * 3.4, r * .06, h * .78)], t, .012, n=78, M=26, seed=i * 3, lobes=5 if i % 2 else 4, twist=R.uniform(1.4, 2.8) * (1 if i % 2 else -1), tipk=.9); ARMS.append((c, g, rr, a))
for i, (a, y, l) in enumerate(((1.25, 1.5, 1.2), (4.9, 1.75, 1.35), (2.4, 1.2, 1.1), (3.9, 1.35, 1.25), (5.5, 1.05, .8), (.85, 1.05, .75))):   # and out of its sides
    c, g, rr = arm([pol(a, .55, y), pol(a, .95, y + .16), pol(a + .1, .7 + l * .7, y + .2), pol(a + .16, .7 + l, y - .02), pol(a + .2, .72 + l * 1.05, y - .22)], .085, .009, n=44, M=20, seed=40 + i, base=.12, tipk=1.); ARMS.append((c, g, rr, a))
for c, g, rr, a in ARMS:
    n = len(c); big = n > 60
    for _ in range(3 if big else 1): j = int(n * R.uniform(.3, .62)); o = nz(V(c[j][0], 0, c[j][2])); hook(c[j] + o * rr(j / n) * .8, o + V(R.normal(0, .35), .25, R.normal(0, .35)), R.uniform(.16, .34), rr(j / n) * .34, j)
    for _ in range(4 if big else 1):   # brackets, always level, on the side away
        j = int(n * R.uniform(.14, .5)); o = nz(V(c[j][0], 0, c[j][2]) + V(*R.normal(0, .5, 3)) * V(1, 0, 1)); bracket(c[j] + o * rr(j / n) * .75, o, R.uniform(.055, .12), R.uniform(.018, .034), seed=j, q=.8)
    for _ in range(3 if big else 2):
        j = int(n * R.uniform(.62, .84)) if big else int(n * R.uniform(.35, .7)); u = nz(V(0, 1, 0) - g[j] * g[j][1] + V(*R.normal(0, .2, 3))); s = R.uniform(.045, .1); cap(c[j] + u * rr(j / n) * .8, u * .6 + V(0, .5, 0), s, s * R.uniform(.5, .8), s * R.uniform(1.0, 2.1), q=.62, seed=j, col=V(.17, .075, .05) * R.uniform(.7, 1.3))
    for _ in range(7 if big else 4): j = int(n * R.uniform(.5, .95)); thread(c[j] - V(0, rr(j / n) * .85, 0), R.uniform(.08, .42), R.uniform(.002, .0042))
for i in range(15):   # the crown on its head, and a skirt of brackets lower down
    a = R.uniform(0, 6.28); r = .5 * math.sqrt(R.random()); s = R.uniform(.07, .19) * (1.15 - r); cap((math.sin(a) * r, 2.60 - r * r * .75, math.cos(a) * r), (math.sin(a) * r * 1.1, 1, math.cos(a) * r * 1.1), s, s * R.uniform(.5, .75), s * R.uniform(.8, 1.7), q=1., seed=i, col=V(.18, .078, .05) * R.uniform(.7, 1.35))
for i in range(20):
    a = R.uniform(.8, 5.5); y = R.uniform(.8, 1.35); bracket(pol(a, .74 * math.sin(math.pi * (.055 + .93 * (y - .62) / 2.02)) ** .62, y), pol(a, 1, 0), R.uniform(.09, .2), R.uniform(.025, .045), seed=i)
for i in range(13): a = R.uniform(-.1, .75); y = R.uniform(1.6, 2.1); thread((math.sin(a) * .5, y, math.cos(a) * .52), R.uniform(.15, .55), R.uniform(.003, .007), V(.14, .10, .06))
for i in range(12): a = R.uniform(0, 6.28); r = R.uniform(.85, 1.7); s = R.uniform(.03, .08); cap(pol(a, r, -.03), (R.normal(0, .25), 1, R.normal(0, .25)), s, s * .75, s * R.uniform(1.3, 2.6), q=.6, seed=i + 70, bell=.6)
out('growth', dict(stalk=84000, cap=46000, gill=44000, flesh=9000)); look('g', (((2.2, 1.7, 5.2), (0, 1.9, 0), 35), ((-4.6, 1.9, -2.8), (0, 1.9, 0), 35), ((.5, 1.6, 2.4), (0, 1.55, 0), 32), ((-.9, 2.6, 2.0), (0, 2.6, 0), 38)))
# ==== the stems it sends out: along x, lying on the ground, one with an arch in it and one forked
for name, L0, pts, more in (('stem_arch', 1.5, [(-.77, -.02, 0), (-.5, .07, .03), (-.2, .19, -.02), (.12, .21, .02), (.45, .09, .05), (.77, -.02, 0)], ()), ('stem_fork', 1.2, [(-.62, -.02, 0), (-.3, .06, .02), (0, .10, -.03), (.32, .06, -.02), (.62, -.02, 0)], (([(.0, .09, -.02), (.18, .13, -.13), (.36, .08, -.25), (.46, .0, -.3)], .034),))):
    PARTS.clear(); c, g, rr = arm(pts, .062, .05, n=52, M=22, lobes=5, twist=6, seed=9 if more else 4, base=.02, tipk=1.); [arm(p, r, .008, n=26, M=14, lobes=4, twist=5, seed=5, base=.02) for p, r in more]
    for i in range(6): a = R.uniform(-1, 1); j = int(R.uniform(.12, .88) * 52); s = R.choice((-1, 1)); tube([c[j] - V(0, .02, 0), c[j] + V(R.normal(0, .05), -.03, s * .09), (c[j][0] + a * .1, -.045, s * R.uniform(.13, .24))], [.016, .009, .002], 10, 7, np.array([CREAM * .7, BROWN]), 'stalk', i)
    for i in range(3): j = int(R.uniform(.2, .8) * 52); s = R.uniform(.022, .042); cap(c[j] + V(0, .045, 0), (R.normal(0, .3), 1, R.normal(0, .3)), s, s * .7, s * R.uniform(1., 2.), q=.6, seed=i)
    bracket(c[30] + V(0, .01, .05), (0, 0, 1), .06, .017, 3, q=.7); out(name)
# ==== the small ones: each a clump of one kind, one stuff to each, 0 at the ground
import bmesh
def small(name): return {k: v for k, v in PARTS.items()}
SETS = {}
PARTS.clear()
for i in range(7):   # cups, open to the sky: thin, waved, pale outside and wet orange-brown within
    a = i * 2.4; r = .035 + .052 * math.sqrt(i); s = R.uniform(.045, .085); M, J = 30, 7; at_ = V(math.cos(a) * r * 1.25, 0, math.sin(a) * r); tl = V(math.cos(a), 0, math.sin(a)) * .35 * (i > 0); P, C = [], []; ph = 2 * np.pi * np.arange(M) / M; wv = .12 * np.sin(ph * 3 + i) + .07 * np.sin(ph * 5 + i * 2)
    for side in (0, 1):
        for j in range(J + 1): t = j / J; rr = s * (.14 + .9 * t ** .75) * (1 + wv * t) - side * .004; y = s * (.95 * t ** 1.6 + .16) + s * .3 * wv * t + side * .003 * (1 - t); X = at_ + np.stack([np.cos(ph) * rr, y, np.sin(ph) * rr], 1); X[:, 0] += tl[0] * y * .8; X[:, 2] += tl[2] * y * .8; P += list(X); C += [V(.42, .33, .22) * (.55 + .4 * t) if not side else V(.30, .11, .045) * (.6 + .5 * t)] * M
    n = (J + 1) * M; put('one', np.array(P), [f[::-1] for f in grid(J + 1, M)] + [tuple(q + n for q in f) for f in grid(J + 1, M)] + [(J * M + q, n + J * M + q, n + J * M + (q + 1) % M, J * M + (q + 1) % M) for q in range(M)] + [tuple(n + q for q in range(M))[::-1]], np.array(C) * (.75 + .5 * noise(np.array(P), 50, 3))[:, None])
SETS['cup_cluster'] = PARTS.pop('one')
for i in range(9): a = i * 2.4; r = .02 + .035 * math.sqrt(i); s = R.uniform(.018, .036); cap((math.cos(a) * r, -.01, math.sin(a) * r), (math.cos(a) * r * 4, 1, math.sin(a) * r * 4), s, s * R.uniform(.7, 1.1), R.uniform(.10, .26), q=.5, seed=i, col=V(.20, .15, .10) * R.uniform(.7, 1.3), mats=('one',) * 3, bell=.9)
SETS['stalk_cluster'] = PARTS.pop('one')
for i, (x, z, s) in enumerate(((0, 0, .1), (.13, .05, .06), (-.05, .12, .045))):   # puffballs: warted, sitting on a foot, a torn hole on top of the oldest
    M, J = 40, 24; P, C = [], []
    for j in range(J + 1):
        th = math.pi * (j / J); ph = 2 * np.pi * np.arange(M) / M; rr = s * math.sin(th) * (1 if th < 1.7 else 1 - .28 * (th - 1.7)); hole = (i == 0) * math.exp(-(th / .2) ** 2); y = s * (.95 + math.cos(th) * .95) - hole * s * .5; X = np.stack([x + np.cos(ph) * rr, np.full(M, y), z + np.sin(ph) * rr], 1); wart = np.clip(noise(X, 95, i) - .52, 0, 1) * (th < 2.2); X = V(x, s * .9, z) + (X - V(x, s * .9, z)) * (1 + wart * .16 + (fbm(X, 14, 3) - .5) * .16)[:, None]; P += list(X); C += list(((V(.46, .39, .29) * (1 - .55 * j / J) * (1 - hole * .85))[None] * (.7 + 1.3 * wart + .35 * noise(X, 30, 7))[:, None]))
    put('one', np.array(P), [f[::-1] for f in grid(J + 1, M)], np.array(C))
SETS['puffball'] = PARTS.pop('one'); PARTS.clear(); PARTS.update(SETS); out('fungus_set', 4200)
