# The one in the television: a hunched figure in a black cloak, seen from behind, going through snow. A MakeHuman body (mh.py) is walked over the ground bone by bone, bent, its feet planted; a robe, a cloak
# slit and torn at its hem, two ragged wraps, a hood and loose strips are let fall on it as cloth and carried along through the wind; then all of that is brought down to bones the game can play
# (each a small patch of cloth, moved as the cloth moved), and the cloth drawn finer, torn and frayed. In metres, z up, going along -y; the file faces +z.
#   FALLOW_MH=<folder> python tools/blender/walker.py <out folder> [body cloth fit cut draw look]        then: node tools/walker-pack.mjs <out folder>
import sys, os, math, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); ARGV = sys.argv[:]; sys.argv = sys.argv[:2] + ['walker']
import bpy, numpy as np, mh, callers as C, struct
from callers import A, ss, fbm, noise, nrm, normals, turn, onto, mesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
OUT = ARGV[1]; DO = ARGV[2:] or ['body', 'cloth', 'fit', 'cut', 'draw']; TAU = math.tau; at = lambda f: os.path.join(OUT, f)
# ---- time. 24 pictures a second. First the cloth falls on him as he stands, then he walks, then he stops and stands
FPS = 24; CYC = 48; STRIDE = 1.04; DUTY = .66; DROP = 46; TURNS = 4; W0 = DROP; W1 = DROP + CYC * TURNS; STOP = 60; IDLE = 96; I0 = W1 + STOP; END = I0 + 2 * IDLE; V = STRIDE / CYC
def ease(t): return t * t * (3 - 2 * t)
# where a foot (0 right, 1 left) is along the way and how high, and how it is pitched, at a time counted in frames
def foot(t, k):
    ph = .5 * k; mid = lambda i: (i + ph) * STRIDE; sw = 1 - DUTY; last = TURNS - (1 if k else 0); t = (t - W0) / CYC; at_ = lambda i: mid(i) if i < last else mid(last - 1) + STRIDE * (.5 if k == 0 else .52) if i == last else None
    # the middle of its stance i is when the body is over it: at time i + ph
    i = math.floor(t - ph + .5); i0 = max(0 if k else 0, i); lo, hi = i + ph - DUTY / 2, i + ph + DUTY / 2
    X = lambda j: 0. if j < 0 else (j + ph) * STRIDE if j <= last - 1 else (TURNS - .5) * STRIDE + (.05 if k else .33)
    Yaw = 0.
    if i < 0: return X(0) if k == 0 else (.0 + (0 if t < ph - .5 + sw / 2 else 0)), 0., 0.
    if t > hi and i <= last - 1: a, b, u = i, i + 1, (t - hi) / sw
    elif t < lo and i <= last: a, b, u = i - 1, i, (t - lo) / sw + 1
    else: a = None
    if a is None or a >= last:
        j = min(i, last); u = (t - (j + ph)) / (DUTY / 2); r = ss(.45, 1, u) if j < last else 0.; return X(j), .055 * r, .62 * r   # the heel comes up
    x0, x1 = (X(a) if a >= 0 else (.0 if k else 0.)), X(b); e = ease(ease(u) * .35 + u * .65); h = .055 * (1 - u) + .15 * math.sin(math.pi * min(1, u * 1.12)) ** 1.4 * (u < .893); return x0 + (x1 - x0) * e, h, .62 * (1 - ss(0, .55, u)) - .26 * ss(.55, .85, u) * (1 - ss(.92, 1., u))
class Body:
    def __init__(s):
        v, vt, g = mh.base(); v = mh.shaped(v, {**C.MAS, 'macrodetails/height/male-young-averagemuscle-averageweight-maxheight': .22}); sk = mh.skeleton(v); z = mh.zup(v); ids = np.array(sorted({i for f in g['body'] for i, _ in f})); fl = z[ids, 2].min(); k = 1.85 / (z[ids, 2].max() - fl); q = lambda p: (p - A(0, 0, fl)) * k
        s.J = {b: (q(mh.zup(h)), q(mh.zup(t)), p) for b, (h, t, p) in sk.items()}; m = -np.ones(len(z), int); m[ids] = np.arange(len(ids)); s.F = np.array([[m[i] for i, _ in f] for f in g['body']]); s.v = q(z)[ids]; n = len(z); W = {}
        for b, l in mh.weights().items():
            b = next((c + b[-2:] for c in ('foot', 'wrist') if (b.startswith('toe') and c == 'foot') or (b.startswith(('metacarpal', 'finger')) and c == 'wrist')), b); b = 'spine02' if b.startswith('breast') else b
            if b not in s.J or any(b.startswith(c) for c in ('oris', 'levator', 'orbic', 'temporal', 'risor', 'tongue', 'ocul', 'special', 'eye', 'jaw')): b = 'head'
            a = W.setdefault(b, np.zeros(n)); l = np.array(l); np.add.at(a, l[:, 0].astype(int), l[:, 1])
        s.b = list(W); M = np.stack([W[b][ids] for b in s.b], 1); M[M.sum(1) < 1e-6, s.b.index('head')] = 1; s.W = M / M.sum(1, keepdims=True); s.order = []; go = lambda b: b in s.order or ((go(s.J[b][2]) if s.J[b][2] else 0), s.order.append(b)); [go(b) for b in s.b]
        N = normals(s.v, s.F); c = s.J['spine02'][0] + A(0, .10, .02); d = (s.v - c) / A(.17, .16, .19); s.v = s.v + N * (.060 * np.exp(-(d ** 2).sum(1)) + .012)[:, None] * (1 - M[:, [s.b.index(q) for q in ('foot.L', 'foot.R')]].sum(1) / M.sum(1))[:, None]   # what is worn under the cloak: a hump on his back
        s.ank = {sd: s.J['foot' + sd][0] for sd in ('.R', '.L')}; print('stands', s.v[:, 2].max(), 'hip', s.J['upperleg01.L'][0], 'ankle', s.ank['.L'], len(s.v), flush=True)
    # t: frames. How he is bent, where his weight is, his feet by the way they are planted, his arms drawn in under the cloth
    def pose(s, t):
        J = s.J; w = ss(W0 - 14, W0 + 26, t) * (1 - ss(W1 - 26, W1 + 30, t)); p = (t - W0) / CYC * TAU; b = TAU * (t - I0) / IDLE; st = 1 - w; X = A(1, 0, 0); Y = A(0, 1, 0); Z = A(0, 0, 1)
        end = (TURNS - .5) * STRIDE + .19; y = V * (t - W0); y = 0. if t < W0 - 14 else y
        a, c = W0 - 14, W0 + 26; y = (V * (t - a) ** 2 / (2 * (c - a)) if t > a else 0.) if t < c else V * (t - W0) ; e0 = W1 - 24; ye = V * (e0 - W0)
        if t > e0: T = 2 * (end - ye) / V; u = min(1, (t - e0) / T); y = ye + (end - ye) * (2 * u - u * u)
        s.y = y; breath = math.sin(b * 1) * st; sway = st * (.012 * math.sin(b + .7) + .006 * math.sin(2 * b))
        # hips: low, over the foot that bears, rolling and turning with each step (right foot bears at p = 0)
        lat = -.036 * math.cos(p) * w + sway; root = A(lat, -y + .10 + .012 * math.cos(2 * p + .6) * w, -.085 - .014 * st + .016 * math.cos(2 * p + .1) * w + .002 * breath)
        R0 = turn(Y, -.050 * math.cos(p + .25) * w + .02 * st) @ turn(Z, -.10 * math.sin(p) * w) @ turn(X, .17)   # (+x bends him forward: he looks along -y)
        ex = {'spine05': turn(X, .11) @ turn(Y, .03 * math.cos(p) * w), 'spine04': turn(X, .14 + .008 * breath), 'spine03': turn(X, .17 + .012 * breath), 'spine02': turn(X, .17) @ turn(Z, .06 * math.sin(p) * w) @ turn(Y, .045 * math.cos(p) * w), 'spine01': turn(X, .10),
              'neck01': turn(X, -.02 - .02 * breath), 'neck02': turn(X, -.13), 'neck03': turn(X, -.12), 'head': turn(X, .02 + .035 * math.sin(2 * p + .8) * w + .02 * breath) @ turn(Z, .04 * math.sin(p + .5) * w + st * .05 * math.sin(b + 2))}
        for sd, sg in (('.R', -1), ('.L', 1)): ex['clavicle' + sd] = turn(X, -.05) @ turn(Z, .22 * sg)
        R, P = {}, {}
        for b_ in s.order:
            h, tl, par = J[b_]; q = R[par] if par else np.eye(3); P[b_] = (P[par] + R[par] @ (h - J[par][0])) if par else h + root
            if b_ == 'root': R[b_] = R0; continue
            sd = b_[-2:]; sg = -1 if sd == '.R' else 1
            if b_.startswith('upperleg01'):
                x, hz, pit = foot(t, 0 if sg < 0 else 1); an = s.ank[sd]; ft = A(an[0] * .80 + sg * .012, an[1] - x, an[2] + hz); sole = an[2]; ball = .135; ft = ft + A(0, ball * (1 - math.cos(pit)) * -1, 0) * (pit > 0) + A(0, 0, max(0, math.sin(pit)) * ball - .055 * min(1, pit / .62) * (pit > 0)); s.foot = getattr(s, 'foot', {}); s.foot[sd] = (ft, turn(Z, -.10 * -sg) @ turn(X, pit))
                kn, a0 = J['lowerleg01' + sd][0], J['foot' + sd][0]; l1, l2 = np.linalg.norm(kn - h), np.linalg.norm(a0 - kn); d = ft - P[b_]; L = min(np.linalg.norm(d), (l1 + l2) * .9985); dn = nrm(d); ca = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L); fwd = A(sg * .20, -1, 0); fwd = nrm(fwd - dn * (fwd @ dn)); k_ = P[b_] + dn * l1 * ca + fwd * l1 * math.sqrt(max(0, 1 - ca * ca)); an_ = P[b_] + dn * L
                R[b_] = onto(kn - h, k_ - P[b_]) ; s.low = getattr(s, 'low', {}); s.low[sd] = onto(a0 - kn, an_ - k_)
            elif b_.startswith('lowerleg01'): R[b_] = s.low[sd]
            elif b_.startswith('foot'): R[b_] = s.foot[sd][1]
            elif b_.startswith('upperarm01'): R[b_] = onto(J['lowerarm01' + sd][0] - h, A(sg * .13, -.075 - .012 * math.sin(p + (sg > 0) * math.pi) * w, -.27))
            elif b_.startswith('lowerarm01'): R[b_] = onto(J['wrist' + sd][0] - h, A(-sg * .175, -.15, .045 + .02 * (sg > 0)))
            else: R[b_] = ex.get(b_, np.eye(3)) @ q if b_ in ex else q
        s.R, s.P = R, P; o = np.zeros_like(s.v)
        for i, b_ in enumerate(s.b): w_ = s.W[:, i]; k = w_ > 0; o[k] += w_[k, None] * ((s.v[k] - J[b_][0]) @ R[b_].T + P[b_])
        return o
# ---- pictures, plain, to look at
def shoot(objs, cams, out, res=(700, 900), smp=16, col=(.32, .32, .33), z0=0.):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = smp; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .6, .66, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .8
    su = bpy.data.objects.new('su', bpy.data.lights.new('su', 'SUN')); su.data.energy = 2.6; su.data.angle = .1; su.rotation_euler = (.75, .5, .6); sc.collection.objects.link(su); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; gr = mesh('gr', A((-9, -20, z0), (9, -20, z0), (9, 9, z0), (-9, 9, z0)), [(0, 1, 2, 3)]); sc.render.threads_mode = 'FIXED'; sc.render.threads = 8
    for i, (e, t, l) in enumerate(cams): cam.location = e; cam.data.lens = l; cam.data.clip_start = .01; cam.rotation_euler = (Vector(t) - Vector(e)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{out}{i}.png'; bpy.ops.render.render(write_still=True)
clean = lambda: bpy.ops.wm.read_factory_settings(use_empty=True)
if 'body' in DO:
    B = Body(); fr = range(END + 1); Q = []; Rs = []; keep = ['root', 'spine02', 'spine01', 'neck01', 'neck02', 'head', 'upperleg01.L', 'upperleg01.R', 'lowerleg01.L', 'lowerleg01.R', 'foot.L', 'foot.R', 'upperarm01.L', 'upperarm01.R', 'lowerarm01.L', 'lowerarm01.R']; Y = []
    for t in fr: Q.append(B.pose(t).astype(np.float32)); Rs.append([np.concatenate([B.R[b], B.P[b][:, None]], 1) for b in keep]); Y.append(B.y)
    np.savez(at('body.npz'), P=np.array(Q), F=B.F, M=np.array(Rs, np.float32), names=keep, Y=np.array(Y), rest=B.v, J=np.array([[B.J[b][0], B.J[b][1]] for b in keep]), W=B.W, b=B.b)
    if "seebody" in DO:
        clean(); ts = [W0 + CYC * 3 + k for k in range(0, 48, 6)] + [0, END - 40]
        for j, t in enumerate(ts): o = mesh('m', Q[t] + A(0, Y[t], 0) + A(0, 0, 0), B.F); o.location = ((j % 5) * 1.1, 0, (j // 5) * 2.0)
        shoot([], [((-9, -6, 2.4), (2.2, 0, 1.75), 60), ((2.2, 11, 2.4), (2.2, 0, 1.75), 60)], at('body'), (1300, 1000), 8); f = B

# ---- cloth. Every piece is a net of squares, slit where it is torn; let fall over what is under it, then taken along
HOLD = 30   # until then he has not moved, and what lies under a new piece is as it came to lie
def pc2(f, P): open(f, 'wb').write(b'POINTCACHE2\0' + struct.pack('<iiffi', 1, P.shape[1], 0., 1., len(P)) + P.astype('<f4').tobytes())
def cached(o, f, P): pc2(f, P); m = o.modifiers.new('pc', 'MESH_CACHE'); m.cache_format = 'PC2'; m.filepath = f; m.frame_start = 0; m.interpolation = 'NONE'; return m
def wind(t):   # where it goes and how hard: comes round with the step, and with the breath when he stands
    w = ss(W1, I0, t); p = (t - W0) / CYC * TAU; b = (t - I0) / IDLE * TAU; k = (1 + .55 * math.sin(p + 1.) + .35 * math.sin(2 * p + 2.4) + .3 * math.sin(3 * p)) * (1 - w) + (1.1 + .6 * math.sin(b) + .4 * math.sin(2 * b + 1) + .3 * math.sin(5 * b + 2)) * w; a = (.35 * math.sin(p + .4) + .3 * math.sin(2 * p)) * (1 - w) + (.35 * math.sin(b + 2) + .25 * math.sin(3 * b)) * w; on = ss(20, 60, t); return on * k, nrm(A(.45 + a, .85, .10 + .2 * math.sin(p * 2 + b * 3)))
class Net:   # rows by columns; closed: goes round; slits: (column, from which row down)
    def __init__(s, nm, R, K, closed, slits):
        s.nm = nm; s.R, s.K, s.closed = R, K, closed; sl = {}; [sl.__setitem__(c % K, min(r, sl.get(c % K, 999))) for c, r in slits]; s.sl = sl; n = K if closed else K + 1; ids = np.arange(R * n).reshape(R, n); s.rc = [(r, c) for r in range(R) for c in range(n)]; right = ids.copy(); k = R * n
        for c, r0 in sl.items():
            for r in range(r0 + 1, R): right[r, c] = k; s.rc.append((r, c)); k += 1   # (what is right of the cut)
        F = []; U = []
        for r in range(R - 1):
            for c in range(K): d = (c + 1) % n if closed else c + 1; F.append((right[r, c], ids[r, d], ids[r + 1, d], right[r + 1, c])); U.append(((c, r), (c + 1, r), (c + 1, r + 1), (c, r + 1)))
        s.F = np.array(F); s.U = np.array(U, float) / A(K, R - 1); s.rc = np.array(s.rc); s.cut = np.array([(i >= R * n) for i in range(k)])
    def pts(s, G): return G[s.rc[:, 0], s.rc[:, 1]]
def fall(net, init, rest, goal, pin, under, mass=.35, bend=.6, tens=14, gap=.007, wk=1., damp=1.2, fr=8, selfd=.007, shear=5):
    clean(); sc = bpy.context.scene; sc.frame_start = 0; sc.frame_end = END; o = mesh(net.nm, init, net.F); o.shape_key_add(name='Basis'); k = o.shape_key_add(name='rest'); k.data.foreach_set('co', rest.astype(np.float32).ravel()); k.value = 0
    cached(o, at(net.nm + '_goal.pc2'), goal); g = o.vertex_groups.new(name='pin'); [g.add([int(i)], float(pin[i]), 'REPLACE') for i in np.where(pin > 0)[0]]
    m = o.modifiers.new('c', 'CLOTH'); q = m.settings; q.quality = 6; q.mass = mass; q.tension_stiffness = q.compression_stiffness = tens; q.shear_stiffness = shear; q.bending_stiffness = bend; q.bending_damping = 1.; q.air_damping = damp; q.vertex_group_mass = 'pin'; q.rest_shape_key = k; c = m.collision_settings; c.collision_quality = 3; c.distance_min = gap; c.use_self_collision = True; c.self_distance_min = selfd; c.self_friction = 5; m.point_cache.frame_start = 0; m.point_cache.frame_end = END
    for i, (P, F) in enumerate(under + [(None, None)]):
        if P is None: b = mesh('g', A((-6, -9, 0), (6, -9, 0), (6, 6, 0), (-6, 6, 0)), [(0, 1, 2, 3)])
        else: Q = P.copy(); Q[:HOLD] = Q[HOLD]; b = mesh('u%d' % i, Q[0], F); cached(b, at(net.nm + '_under%d.pc2' % i), Q)
        b.modifiers.new('k', 'COLLISION'); b.collision.thickness_outer = .004; b.collision.thickness_inner = .03; b.collision.cloth_friction = fr if P is not None else 14; b.collision.use_culling = False
    bpy.ops.object.effector_add(type='WIND'); e = bpy.context.object; e.field.flow = 0; X = np.zeros((END + 1, len(init), 3), np.float32); t0 = time.time()
    for f in range(END + 1):
        if f > int(os.environ.get('UPTO', END)): X[f] = X[f - 1]; continue   # (a quick look at how it begins)
        kk, d = wind(f); e.field.strength = 5.5 * kk * wk; e.rotation_mode = 'QUATERNION'; e.rotation_quaternion = Vector(d).to_track_quat('Z', 'Y'); sc.frame_set(f); ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data; ev.vertices.foreach_get('co', X[f].reshape(-1))
        if f % 60 == 0: print(net.nm, f, round(time.time() - t0), 's', 'low', X[f][:, 2].min().round(3), flush=True)
    for f in os.listdir(OUT):
        if f.startswith(net.nm + '_') and f.endswith('.pc2'):
            try: os.remove(at(f))
            except OSError: pass
    np.savez(at(net.nm + '.npz'), X=X, F=net.F, U=net.U, rc=net.rc, cut=net.cut, R=net.R, K=net.K, closed=net.closed, sl=np.array(list(net.sl.items())).reshape(-1, 2), rest=rest); return X
def ride(M, p0, k):   # places that go with one bone, from where they are at the start
    q = (p0 - M[0, k, :, 3]) @ M[0, k, :, :3]; return np.einsum('tij,nj->tni', M[:, k, :, :3], q) + M[:, k, None, :, 3]
def smoothr(a, n, ax=0):
    for _ in range(n): a = a * .5 + (np.roll(a, 1, ax) + np.roll(a, -1, ax)) * .25
    return a
# a piece hung round the neck: over what is there as a tent would be, angle by angle (0 is his front, a quarter is his left)
def tent(cloud, c, r0, K, L, R, out=.26, m=.035):
    a = np.arange(K) / K * TAU; q = cloud - c; rh = np.hypot(q[:, 0], q[:, 1]); an = np.arctan2(q[:, 0], -q[:, 1]); G = np.zeros((R, K, 3)); Z = []
    for i in range(K):
        d = np.abs((an - a[i] + math.pi) % TAU - math.pi); k = (d < .24) & (rh > r0 * .8); pr = np.stack([rh[k] * np.cos(d[k]) + m, q[k, 2] + m], 1); h = [A(r0, 0.)]; pr = pr[pr[:, 0] > r0]; end_ = pr[:, 0].max() if len(pr) else r0
        while h[-1][0] < end_ - 1e-6 and len(pr):   # the next place a rope pulled tight over it would touch
            s_ = (pr[:, 1] - h[-1][1]) / (pr[:, 0] - h[-1][0]); j = s_.argmax(); h.append(pr[j]); pr = pr[pr[:, 0] > pr[j, 0] + 1e-6]
        dn = h[-1][1] + c[2] - .015; h.append(h[-1] + A(out * dn, -dn)); h.append(h[-1] + A(1.5, 0)); Z.append(np.array(h))
    S = np.linspace(0, 1, R)
    for i in range(K):
        h = Z[i]; l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(h, axis=0), axis=1))]; Li = L(a[i], l[-2]); t = S * Li; G[:, i, 0] = np.interp(t, l, h[:, 0]); G[:, i, 1] = np.interp(t, l, h[:, 1])
    G[..., :2] = smoothr(G[..., :2], 6, 1); rr, zz = G[..., 0].copy(), G[..., 1].copy(); G[..., 0] = c[0] + rr * np.sin(a); G[..., 1] = c[1] - rr * np.cos(a); G[..., 2] = np.maximum(c[2] + zz, .012); return G, a
def cone(R, K, L, circ):   # the same piece as it was cut: how far round it is at each length from the neck
    a = np.arange(K) / K * TAU; G = np.zeros((R, K, 3)); u = np.linspace(0, 4, 900); r = np.array([circ(x) for x in u]) / TAU; dr = np.gradient(r, u); z = -np.r_[0, np.cumsum(np.sqrt(np.maximum(0, 1 - dr ** 2))[:-1] * np.diff(u))]
    for i in range(K): s_ = np.linspace(0, L[i], R); rr = np.interp(s_, u, r); G[:, i] = np.stack([rr * math.sin(a[i]), -rr * math.cos(a[i]), np.interp(s_, u, z)], 1)
    return G
def slits(rng, K, R, n, lo, hi, skip=()): out = []; c = 0; g = K / n; return [(int(round((i + rng.uniform(.15, .85)) * g)) % K, int(R - 1 - rng.uniform(lo, hi) ** 1. * (R - 1))) for i in range(n)]
if 'cloth' in DO or any(d.startswith('cloth:') for d in DO):
    only = [d[6:] for d in DO if d.startswith('cloth:')]; go = lambda n: not only or n in only; B = np.load(at('body.npz')); BP = B['P']; BF = B['F']; M = B['M']; nm = list(B['names']); bn = [str(x) for x in B['b']]; W = B['W']; col = lambda *q: W[:, [bn.index(x) for x in q]].sum(1); hd = col('head', 'neck01', 'neck02', 'neck03'); P0 = BP[0]; got = lambda n, top=0.: (lambda z: (z['X'], z['F'][z['U'][:, :, 1].min(1) >= top]))(np.load(at(n + '.npz'))); rng = np.random.default_rng(11)
    T = {b: M[0, i, :, 3] for i, b in enumerate(nm)}; sp = nm.index('spine01'); neck = T['neck01'] * .75 + T['neck02'] * .25; trunk = P0[(hd < .3)]; print('neck', neck, 'head', T['head'], 'top', P0[:, 2].max(), flush=True)
    # what the cloak hangs on below the shoulders is not two legs and two arms, which it would catch on and be torn through by, but one shape round all of them at every height, and that is also the robe
    # under it: slices drawn together as a string would be, and smoothed up and down, round, and from picture to picture
    if go('robe'):
        R, K = 40, 72; a = np.arange(K) / K * TAU; dr = np.stack([np.sin(a), -np.cos(a)], 1); pe = np.stack([np.cos(a), np.sin(a)], 1); z = np.linspace(1.17, .10, R); P = BP[:, (hd < .2)][:, ::3]; H = np.zeros((len(P), R, K))
        for t in range(len(P)):
            for j in range(R): dz = P[t, :, 2] - z[j]; k = np.abs(dz) < .13; H[t, j] = (P[t][k][:, :2] @ dr.T - (dz[k, None] / .13) ** 2 * .07).max(0)
        H = smoothr(H, 5, 2) + .026
        for _ in range(4): H[:, 1:-1] = H[:, 1:-1] * .5 + (H[:, :-2] + H[:, 2:]) * .25; H[1:-1] = H[1:-1] * .5 + (H[:-2] + H[2:]) * .25
        X = np.zeros((len(P), R, K, 3), np.float32); X[..., :2] = H[..., None] * dr + (np.gradient(np.concatenate([H[..., -1:], H, H[..., :1]], 2), a[1], axis=2)[..., 1:-1])[..., None] * pe; X[..., 2] = z[:, None]; n = Net('robe', R, K, True, slits(rng, K, R, 11, .06, .30)); np.savez(at('robe.npz'), X=X[:, n.rc[:, 0], n.rc[:, 1]], F=n.F, U=n.U, rc=n.rc, cut=n.cut, R=R, K=K, closed=True, sl=np.array(list(n.sl.items())).reshape(-1, 2), rest=X[0, n.rc[:, 0], n.rc[:, 1]])
    def frame_():   # that shape, a finger thicker, closed over at the top and going on into the snow; and the shoulders above it without the lower arms
        q = np.load(at('robe.npz')); X = q['X']; R, K = int(q['R']), int(q['K']); G = X[:, :R * K].reshape(-1, R, K, 3).copy(); m = G.mean(2, keepdims=True); G[..., :2] = m[..., :2] + (G[..., :2] - m[..., :2]) * (1 + .014 / np.maximum(np.linalg.norm(G[..., :2] - m[..., :2], axis=-1, keepdims=True), .05)); rows = []
        for k, dz in ((.12, .075), (.45, .062), (.72, .042), (.90, .018)): g = G[:, 0].copy(); g[..., :2] = m[:, 0, :, :2] + (g[..., :2] - m[:, 0, :, :2]) * k; g[..., 2] += dz; rows.append(g)
        lo = G[:, -1].copy(); lo[..., 2] = -.03; G = np.concatenate([np.stack(rows, 1), G, lo[:, None]], 1); n = Net('f', R + 5, K, True, []); low = col('wrist.L', 'wrist.R', 'lowerarm01.L', 'lowerarm01.R', 'lowerarm02.L', 'lowerarm02.R'); F = BF[(low[BF] < .2).all(1) & (P0[BF][:, :, 2].min(1) > .95)]; return [(G.reshape(len(G), -1, 3), n.F), (BP, F)]
    if go('cloak'):
        R, K = 76, 150; G, a = tent(trunk, neck, .085, K, lambda a, g: g + .02 + .20 * ss(.2, 1, (1 - math.cos(a)) / 2) + .05 * math.sin(3 * a + 1) * .5, R); L = np.linalg.norm(np.diff(G, axis=0), axis=2).sum(0); rng = np.random.default_rng(5)
        n = Net('cloak', R, K, True, slits(rng, K, R, 21, .04, .34) + [(1, 20)]); re = cone(R, K, L, lambda s: .56 + 4.1 * min(s, .24) + 1.45 * max(0, s - .24)); ini = n.pts(G); pin = np.where(n.rc[:, 0] < 2, 1., 0.); fall(n, ini, n.pts(re), ride(M, ini, sp), pin, frame_(), mass=.42, bend=1.1, fr=5)
    if go('wrapa'):
        X, F = got('cloak'); R, K = 48, 116; cl = np.concatenate([trunk, X[HOLD]]); cl = cl[cl[:, 2] > .45]; G, a = tent(cl, neck + A(.01, 0, .02), .10, K, lambda a, g: .52 + .56 * ss(.15, 1, (1 - math.cos(a - .30)) / 2) + .08 * math.sin(2 * a + .5) + .06 * math.sin(5 * a), R); L = np.linalg.norm(np.diff(G, axis=0), axis=2).sum(0); rng = np.random.default_rng(23)
        n = Net('wrapa', R, K, True, slits(rng, K, R, 24, .06, .70)); re = cone(R, K, L, lambda s: .64 + 4.2 * min(s, .27) + 1.5 * max(0, s - .27)); ini = n.pts(G); pin = np.where(n.rc[:, 0] < 2, 1., 0.); fall(n, ini, n.pts(re), ride(M, ini, sp), pin, frame_() + [(X, F)], mass=.36, bend=.8, wk=1.2)
    if go('wrapb'):
        X, F = got('wrapa'); X2, F2 = got('cloak'); R, K = 32, 100; cl = np.concatenate([trunk, X[HOLD], X2[HOLD]]); cl = cl[cl[:, 2] > .75]; G, a = tent(cl, neck + A(-.015, .005, .045), .115, K, lambda a, g: .33 + .30 * ss(.1, 1, (1 - math.cos(a + .55)) / 2) + .06 * math.sin(2 * a + 2) + .04 * math.sin(7 * a), R); L = np.linalg.norm(np.diff(G, axis=0), axis=2).sum(0); rng = np.random.default_rng(37)
        n = Net('wrapb', R, K, True, slits(rng, K, R, 20, .06, .68)); re = cone(R, K, L, lambda s: .74 + 4.2 * min(s, .27) + 1.8 * max(0, s - .27)); ini = n.pts(G); pin = np.where(n.rc[:, 0] < 2, 1., 0.); fall(n, ini, n.pts(re), ride(M, ini, sp), pin, [(X2, F2), (X, F)], mass=.36, bend=.8, wk=1.3)
    if go('hood'):
        X, F = got('wrapb'); hb = nm.index('head'); Rh = M[0, hb, :, :3]; f, u_ = Rh @ A(0, -1, 0), Rh @ A(0, 0, 1); T0 = T['head'] + Rh @ A(0, -.075, -.055); R, K = 40, 46; ph = np.linspace(math.radians(22), math.radians(208), R); G = np.zeros((R, K + 1, 3)); re = G.copy(); bv = BVHTree.FromPolygons([tuple(p) for p in X[HOLD]], [tuple(q) for q in F]); far = np.zeros((R, K + 1)); base = G.copy(); D_ = G.copy(); hit = far.copy()
        for i, p in enumerate(ph):
            k = i / (R - 1); d = f * math.cos(p) + u_ * math.sin(p); rad = .262 + .050 * max(0, math.sin(p)) ** 2 + .17 * ss(.62, 1, k) + .02 * ss(.25, 0, k)
            for j in range(K + 1):
                t = math.pi * j / K; x = -math.cos(t); ba = T0 + f * (.03 - .15 * ss(0, .8, k)) + A(1, 0, 0) * (x * (.115 + .075 * k)) + d * 0; di = nrm(d * max(1e-3, math.sin(t)) ** .72 + A(1, 0, 0) * x * .12); r_ = rad * math.sin(t) ** .72 if 0 < j < K else 0.; r_ += (.008 * math.sin(9 * k + 3 * x) + .013 * math.sin(17 * x + 5 * k + 1.5 * math.sin(7 * k)) * ss(.02, .3, k) + .007 * math.sin(31 * x - 11 * k)) * math.sin(t); base[i, j] = ba; D_[i, j] = di; re[i, j] = ba + di * r_; far[i, j] = r_
                h = bv.ray_cast(Vector(ba + di * 1.2), Vector(-di), 1.2 - max(0, r_)); far[i, j] = max(r_, (Vector(ba) - h[0]).length + .03) if h[0] is not None else r_; hit[i, j] = (Vector(ba) - h[0]).length if h[0] is not None else 0
        e = far - np.linalg.norm(re - base, axis=2); e = np.maximum(e, 0)
        for _ in range(4): e = np.maximum(e, (np.roll(e, 1, 0) + np.roll(e, -1, 0) + np.roll(e, 1, 1) + np.roll(e, -1, 1)) / 4 * (1 if 0 else .98))
        e += np.linalg.norm(re - base, axis=2); kk = np.linspace(0, 1, R)[:, None]; jj = np.linspace(0, 1, K + 1)[None]; low = np.where(hit > 0, hit, e)   # behind the head it lies on the hump from the start, in shallow folds
        for _ in range(3): q = np.pad(low, 1, 'edge'); low = np.maximum(low, (q[:-2, 1:-1] + q[2:, 1:-1] + q[1:-1, :-2] + q[1:-1, 2:]) / 4)
        low += .020 + .010 * np.sin(jj * 31 + 2 * np.sin(kk * 4)) * ss(.5, .9, kk); w2 = ss(.44, .70, kk); e = np.maximum(e * (1 - w2) + low * w2, np.where(hit > 0, hit + .012, 0)); G = base + D_ * e[..., None]; n = Net('hood', R, K, False, [(int(c), int(r)) for c, r in ((9, 33), (15, 31), (20, 34), (26, 32), (31, 34), (37, 30))]); ini = n.pts(G); r, c = n.rc.T; end_ = np.minimum(c, K - c); pin = np.where((end_ < 2) & (r < 15), .95, 0.); pin = np.maximum(pin, .62 * ss(5, 0, r)); pin = np.maximum(pin, .10 + .36 * ss(29, 20, r)); w = ss(28, 8, r)[:, None]; goal = ride(M, ini, hb) * w + ride(M, ini, sp) * (1 - w); fall(n, ini, ini * 1.0, goal, pin, [(BP, BF), (X, F)], mass=.36, bend=5., wk=.35)
    if go('strips'):
        X, F = got('wrapb'); XC, FC = got('wrapa'); N = normals(X[HOLD].astype(float), F); rng = np.random.default_rng(3); cand = np.where((N[:, 1] > -.1) & (X[HOLD][:, 2] > 1.05))[0]; nets = []; I, S, G_, Pn, Fs, Us, rcs, cts = [], [], [], [], [], [], [], []; o = 0; picks = []
        while len(picks) < 13:
            i = rng.choice(cand)
            if all(np.linalg.norm(X[HOLD][i] - X[HOLD][j]) > .085 for j in picks): picks.append(i)
        for s_, i in enumerate(picks):
            ln = rng.uniform(.42, 1.0); wd = rng.uniform(.045, .10); R = int(ln / .026); n = Net('s', R, 3, False, [(1, R // 2)] if s_ % 3 == 0 else []); p = X[HOLD][i] + N[i] * .02; d = nrm(N[i] * .8 + A(0, .5, .25)); sd = nrm(np.cross(d, A(0, 0, 1))); tp = lambda r: 1 - .55 * (r / (R - 1)) ** 2
            g = np.array([[p + d * (ln * r / (R - 1)) + sd * (wd * (c / 3 - .5) * tp(r)) + A(0, 0, -.25 * (r / (R - 1)) ** 2 * ln) for c in range(4)] for r in range(R)]); ini = n.pts(g); gl = ini[None] + (X[:, i] - X[HOLD, i])[:, None]; gl[:HOLD] = ini; I.append(ini); G_.append(gl); Pn.append(np.where(n.rc[:, 0] < 2, 1., 0.)); Fs.append(n.F + o); Us.append(n.U * A(.9 / 13, ln) + A(s_ / 13, 0)); rcs.append(np.c_[n.rc, np.full(len(n.rc), s_)]); cts.append(n.cut); o += len(ini)
        z = Net('strips', 2, 1, False, []); z.F = np.concatenate(Fs); z.U = np.concatenate(Us); z.rc = np.concatenate(rcs); z.cut = np.concatenate(cts); ini = np.concatenate(I); fall(z, ini, ini, np.concatenate(G_, 1), np.concatenate(Pn), [(XC, FC), (X, F)], mass=.16, bend=.25, wk=1.5, gap=.006, selfd=.005, damp=.6)
if 'see' in DO:
    clean(); L = [n for n in ('robe', 'cloak', 'wrapa', 'wrapb', 'hood', 'strips') if os.path.exists(at(n + '.npz'))]; Y = np.load(at('body.npz'))['Y']; ts = [HOLD, W1 - CYC, W1 - 36, W1 - 24, W1 - 12, END]; ts = [int(x) for x in os.environ.get('TS', '').split(',') if x] or ts
    for j, t in enumerate(ts):
        z = np.load(at('body.npz')); 
        for n in ['body'] + L:
            q = z if n == 'body' else np.load(at(n + '.npz')); X = (q['P'] if n == 'body' else q['X'])[t] + A(0, Y[t], 0); o = mesh(n, X, q['F']); o.location = (j * 1.9, 0, 0); o.data.shade_smooth(); mt = bpy.data.materials.new(n); mt.diffuse_color = (1, 1, 1, 1); mt.use_nodes = True; mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (*{'body': (.5, .3, .2), 'robe': (.2, .25, .3), 'cloak': (.3, .3, .3), 'wrapa': (.36, .33, .28), 'wrapb': (.28, .33, .3), 'hood': (.33, .3, .34), 'strips': (.45, .4, .3)}[n], 1); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .9; o.data.materials.append(mt)
    cx = (len(ts) - 1) * .95; shoot([], [((cx - 3, 13, 2.2), (cx, 0, .8), 50), ((cx + 9, 10, 1.6), (cx, 0, .8), 50), ((cx + 5, -12, 1.8), (cx, 0, .8), 50)], at('see'), (1800, 620), 12)
# ---- the cloth brought down to bones: each a patch a hand wide, turned and moved as that patch was; every place on the cloth hangs on the four that carry it best
PIECES = (os.environ.get('PIECES') or 'robe cloak wrapa wrapb hood strips').split(); NB = {'robe': 24, 'cloak': 100, 'wrapa': 78, 'wrapb': 52, 'hood': 26, 'strips': 5}; KW, KI = 24, 24   # pictures kept of each movement
def loop(X, a, n, ext):   # n pictures from a, run into the n before it so that the end is the beginning; and only the going along taken away
    i = np.arange(n); k = (i / n).reshape(-1, *[1] * (X.ndim - 1)); return (X[a + i] + ext(a + i)) * (1 - k) + (X[a + i - n] + ext(a + i - n)) * k
def spread(P, F, n, first):   # n places as far from one another as they can be, along the cloth
    import heapq; nb = [[] for _ in P]; E = {tuple(sorted((int(f[i]), int(f[j])))) for f in F for i, j in ((0, 1), (1, 2), (2, 3), (3, 0), (0, 2), (1, 3))}
    for a, b in E: d = float(np.linalg.norm(P[a] - P[b])); nb[a].append((b, d)); nb[b].append((a, d))
    def run(s):
        D = np.full(len(P), 9.); D[s] = 0; h = [(0., s)]
        while h:
            d, a = heapq.heappop(h)
            if d > D[a]: continue
            for b, l in nb[a]:
                if d + l < D[b]: D[b] = d + l; heapq.heappush(h, (d + l, b))
        return D
    S = [first]; Ds = [run(first)]; m = Ds[0].copy()
    while len(S) < n: i = int(m.argmax()); S.append(i); Ds.append(run(i)); m = np.minimum(m, Ds[-1])
    return S, np.array(Ds)
def rigid(w, p, q):   # the turn and the place that carry p nearest to q (q already holds the share w)
    w2 = (w * w).sum(); pc = (w[:, None] ** 2 * p).sum(0) / w2; qc = (w[:, None] * q).sum(1) / w2; H = np.einsum('n,ni,tnj->tij', w, p - pc, q - w[None, :, None] * qc[:, None]); U, _, Vt = np.linalg.svd(H); d = np.sign(np.linalg.det(np.einsum('tji,tkj->tik', Vt, U))); Vt = Vt.copy(); Vt[:, 2] *= d[:, None]; R = np.einsum('tji,tkj->tik', Vt, U); return R, qc - np.einsum('tij,j->ti', R, pc)
def solve(R, t, w0, p, X, near, ridge):   # shares: none below nothing, together one
    n, k = near.shape; Y = np.einsum('tnkij,nj->tnki', R[:, near], p) + t[:, near]; A_ = Y.transpose(1, 0, 3, 2).reshape(n, -1, k); b = X.transpose(1, 0, 2).reshape(n, -1); G = np.einsum('nai,naj->nij', A_, A_) + ridge * np.eye(k); r = np.einsum('nai,na->ni', A_, b) + ridge * w0; big = 1e3; G = G + big; r = r + big; on = np.ones((n, k), bool)
    for _ in range(6):
        M_ = G * on[:, :, None] * on[:, None, :] + np.eye(k) * ~on[:, :, None]; w = np.linalg.solve(M_, (r * on)[..., None])[..., 0]; bad = w < 0
        if not (bad & on).any(): break
        on &= ~bad
    w = np.clip(w, 0, None); return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
if 'fit' in DO:
    B = np.load(at('body.npz')); Y = B['Y']; M = B['M'].astype(float); s0 = W1 - 26 - CYC; go = lambda f: np.stack([0 * f, V * (f - W0), 0 * f], -1)[:, None]; st = lambda f: np.stack([0 * f, np.full(len(f), Y[END]), 0 * f], -1)[:, None]; out = {}; q = np.r_[0:CYC:CYC // KW]; qi = np.r_[0:IDLE:IDLE // KI]
    # the same, for the bones of the body itself (turns squared up again after the running together)
    def lm(a, n, e): Z = loop(M, a, n, lambda f: np.concatenate([np.zeros((len(f), 1, 3, 3)), e(f)[:, :, :, None]], -1)); U, _, Vt = np.linalg.svd(Z[..., :3]); Z[..., :3] = U @ Vt; return Z
    Mb = np.concatenate([lm(s0, CYC, go)[q], lm(I0 + IDLE, IDLE, st)[qi]]); bones, tracks = [], []; names = [str(x) for x in B['names']]
    for i, n in enumerate(names): bones.append(('b_' + n, Mb[0, i, :, 3])); tracks.append((np.einsum('tij,kj->tik', Mb[:, i, :, :3], Mb[0, i, :, :3]), Mb[:, i, :, 3]))
    for nm in PIECES:
        z = np.load(at(nm + '.npz')); X = z['X'].astype(float); F = z['F']; rc = z['rc']; a, b = loop(X, s0, CYC, go), loop(X, I0 + IDLE, IDLE, st); g = lambda X, n: X if n == 0 else g(X * .5 + (np.roll(X, 1, 0) + np.roll(X, -1, 0)) * .25, n - 1); a, b = g(a, 1), g(b, 2); a[..., 2], b[..., 2] = np.maximum(a[..., 2], .006), np.maximum(b[..., 2], .006)
        if nm == 'strips':   # the small beat of a loose end in the wind, which the cloth was too coarse to have
            dn = z['U'][0][3][1]; ln = np.zeros(len(rc)); ln_ = {}; [ln_.__setitem__(int(s), rc[rc[:, 2] == s, 0].max()) for s in set(rc[:, 2])]; u = np.array([r / ln_[int(s)] for r, c, s in rc]); ph = rc[:, 2] * 2.4
            for X_, n_, (h1, h2) in ((a, CYC, (3, 5)), (b, IDLE, (5, 7))): t = np.arange(n_)[:, None] / n_ * TAU; X_[..., 0] += .030 * u ** 1.6 * np.sin(5.5 * u - h1 * t + ph); X_[..., 2] += .022 * u ** 1.6 * np.sin(7 * u - h2 * t + ph * 1.7)
        X = np.concatenate([a[q], b[qi]]); p = X[0]; S, D = [], []; parts = [np.where(rc[:, 2] == s)[0] for s in sorted(set(rc[:, 2]))] if nm == 'strips' else [np.arange(len(p))]
        near = np.zeros((len(p), 8 if nm != 'strips' else 5), int); w0 = np.zeros(near.shape); nb = 0
        for ids in parts:
            m = -np.ones(len(p), int); m[ids] = np.arange(len(ids)); f = F[(m[F] >= 0).all(1)]; s_, d = spread(p[ids], m[f], NB[nm], 0); k = near.shape[1]; o = np.argsort(d, 0)[:k].T; dd = np.take_along_axis(d.T, o, 1); near[ids] = o + nb; w = np.exp(-(dd / (dd[:, 1:2] * .8 + .02)) ** 2); w0[ids] = w / w.sum(1, keepdims=True); nb += NB[nm]
        def bonesof(w, near, R=None, t=None):
            nR, nt = np.zeros((len(X), nb, 3, 3)), np.zeros((len(X), nb, 3)); Wd = np.zeros((len(p), nb)); np.put_along_axis(Wd, near, w, 1)
            if R is None:
                for j in range(nb): i = Wd[:, j] > .05; ww = np.sqrt(Wd[i, j]); nR[:, j], nt[:, j] = rigid(ww, p[i], X[:, i] * ww[None, :, None])
                return nR, nt
            R, t = R.copy(), t.copy(); cur = sum(w[None, :, k, None] * (np.einsum('tnij,nj->tni', R[:, near[:, k]], p) + t[:, near[:, k]]) for k in range(w.shape[1]))
            for j in range(nb):
                i = np.where(Wd[:, j] > .01)[0]
                if len(i) < 4: continue
                ww = Wd[i, j]; own = ww[None, :, None] * (np.einsum('tij,nj->tni', R[:, j], p[i]) + t[:, None, j]); q_ = X[:, i] - cur[:, i] + own; R[:, j], t[:, j] = rigid(ww, p[i], q_); cur[:, i] += ww[None, :, None] * (np.einsum('tij,nj->tni', R[:, j], p[i]) + t[:, None, j]) - own
            return R, t
        rd = .012; R, t = bonesof(w0, near); w = solve(R, t, w0, p, X, near, rd)
        for _ in range(5): R, t = bonesof(w, near, R, t); w = solve(R, t, w0, p, X, near, rd)
        o = np.argsort(-w, 1)[:, :4]; near, w0_, w = np.take_along_axis(near, o, 1), np.take_along_axis(w0, o, 1), None; w0_ = w0_ / np.maximum(w0_.sum(1, keepdims=True), 1e-9); w = solve(R, t, w0_, p, X, near, rd)
        for _ in range(3): R, t = bonesof(w, near, R, t); w = solve(R, t, w0_, p, X, near, rd)
        Z = sum(w[None, :, k, None] * (np.einsum('tnij,nj->tni', R[:, near[:, k]], p) + t[:, near[:, k]]) for k in range(4)); e = np.linalg.norm(Z - X, axis=2) * 1000; print(nm, len(p), 'places', nb, 'bones; off by', e[:KW].mean().round(1), 'mm walking,', e[KW:].mean().round(1), 'standing; worst', np.percentile(e, 99).round(1), 'moves', (np.linalg.norm(X - X[:KW].mean(0), axis=2)[:KW].mean() * 1000).round(1), flush=True)
        Wd = np.zeros((len(p), nb)); np.put_along_axis(Wd, near, w, 1); c = (Wd.T @ p) / np.maximum(Wd.sum(0)[:, None], 1e-6); base = len(bones); [bones.append((f'{nm}_{j}', c[j])) for j in range(nb)]; [tracks.append((R[:, j], np.einsum('tij,j->ti', R[:, j], c[j]) + t[:, j])) for j in range(nb)]; out[nm + '_J'] = near + base; out[nm + '_w'] = w; out[nm + '_p'] = p; out[nm + '_X'] = X.astype(np.float32)
    np.savez(at('fit.npz'), bn=[b[0] for b in bones], bp=np.array([b[1] for b in bones]), R=np.stack([t[0] for t in tracks], 1), t=np.stack([t[1] for t in tracks], 1), Mb=Mb, **out); print(len(bones), 'bones')
# ---- the cloth as cloth: torn, holed, its edges come apart into threads; and its picture
PX = 680; AW, AH = 4096, 2048; RECT = {'cloak': (.02, .02, 3.36, 1.74), 'wrapa': (3.42, .02, 2.54, 1.0), 'wrapb': (3.42, 1.06, 2.54, .70), 'robe': (.02, 1.80, 2.30, .84), 'hood': (2.36, 1.80, 1.10, 1.02), 'strips': (3.50, 1.80, 1.66, 1.02), 'plain': (5.22, 1.80, .72, 1.0)}   # in metres of cloth: where on the picture, how wide, how long
TONE = {'cloak': (.066, .066, .070), 'wrapa': (.098, .089, .080), 'wrapb': (.076, .080, .081), 'robe': (.045, .043, .042), 'hood': (.040, .039, .039), 'strips': (.115, .104, .091), 'plain': (.074, .068, .062)}
HEM = {'cloak': (.020, .060), 'wrapa': (.01, .24), 'wrapb': (.01, .17), 'robe': (.02, .09), 'hood': (.01, .06), 'strips': (.0, .05)}; HOLES = {'cloak': (34, .050), 'wrapa': (30, .055), 'wrapb': (17, .042), 'robe': (0, 0), 'hood': (7, .020), 'strips': (0, 0)}; PITCH = .0044
def slow(P, H, W, f, s=0, o=3):   # the same dice as fbm for a whole picture; what changes slowly is thrown for fewer points and drawn out between them
    k = 4 if f < 26 else 2; Q = P.reshape(H, W, 3); i, j = np.unique(np.r_[0:H:k, H - 1]), np.unique(np.r_[0:W:k, W - 1]); g = fbm(Q[i][:, j].reshape(-1, 3), f, s, o).reshape(len(i), len(j)); y, x = np.arange(H), np.arange(W); a = np.clip(np.searchsorted(i, y, 'right') - 1, 0, len(i) - 2); b = np.clip(np.searchsorted(j, x, 'right') - 1, 0, len(j) - 2); u, v = ((y - i[a]) / (i[a + 1] - i[a]))[:, None], ((x - j[b]) / (j[b + 1] - j[b]))[None]; return ((g[a][:, b] * (1 - v) + g[a][:, b + 1] * v) * (1 - u) + (g[a + 1][:, b] * (1 - v) + g[a + 1][:, b + 1] * v) * u).ravel()
def field(nm, z):   # how far every point of a piece is inside whole cloth (metres), and where its yarns still hold
    X0, Y0, w, h = RECT[nm]; W_, H_ = int(w * PX), int(h * PX); u, v = np.meshgrid((np.arange(W_) + .5) / W_, (np.arange(H_) + .5) / H_); x, y = (u * w).ravel(), (v * h).ravel(); rng = np.random.default_rng(sum(map(ord, nm))); closed = bool(z['closed']); cyl = np.stack([np.cos(x / w * TAU) * w / TAU, np.sin(x / w * TAU) * w / TAU, y], 1) if closed else np.stack([x, 0 * x, y], 1); L = h; e0, e1 = HEM[nm]; fbm = lambda P, f, s=0, o=3: slow(P, H_, W_, f, s, o)
    n1 = fbm(cyl * A(1, 1, .25), 9, 3); n2 = fbm(cyl * A(1, 1, .3), 46, 8); n3 = noise(cyl * A(1, 1, .2), 190, 12); wob = fbm(cyl, 60, 21); d = L - y - e0 - e1 * np.clip((n1 - .36) * 2.6, 0, 1) ** 1.5 - .030 * np.clip(n2 - .42, 0, 1) * 2 - .010 * n3
    if nm == 'strips':
        s_ = np.floor(x / w * 13); lx = x / w * 13 - s_; F = z['U']; ends = np.array([F[(F[:, 0, 0] * 13).astype(int) == s][:, 2, 1].max() for s in range(13)]) * h; d = ends[np.clip(s_, 0, 12).astype(int)] - y - .06 * n2 - .02 * n3; side = np.minimum(lx, .9 - lx) * w / 13 * 1.0; d = np.minimum(d, side - .010 * wob * ss(0, .3, y) - .012 * np.clip((n1 - .5) * 3, 0, 1)); d = np.where(lx > .92, -1, d)
    else:
        K, R = int(z['K']), int(z['R'])
        for c, r0 in z['sl']:
            if (nm == 'cloak' and c == 1): continue
            yt = (r0 + 1) / (R - 1) * h; dx = (x / w - c / K + .5) % 1 - .5 if closed else x / w - c / K; dx = dx * w + .012 * (wob - .5) * 2; k = np.clip((y - yt) / max(.02, h - yt), 0, 1); half = .002 + rng.uniform(.018, .050) * k ** 1.3 + .008 * (n2 - .5) * k; dd = np.where(y > yt, np.abs(dx) - half, np.hypot(dx, y - yt)); d = np.minimum(d, dd)
        if nm == 'hood': d = np.minimum(d, y - .004 - .022 * np.clip((n1 - .4) * 2.5, 0, 1) - .008 * n3)
    for i in range(HOLES[nm][0]):
        cx, cy = rng.uniform(0, w), h * (1 - rng.uniform(.05, .82) ** 1.25); r = HOLES[nm][1] * rng.uniform(.12, 1) ** 1.8 * (.5 if nm == 'cloak' else 1) + .004; el = rng.uniform(.7, 2.4); t = rng.normal(0, .35)
        if nm == 'cloak' and cy < h * .80 and abs((cx / w + .5) % 1 - .5) < .34: continue   # (before him the cloak hangs clear of the robe, and the snow would be seen through him)
        dx = (x - cx + w / 2) % w - w / 2 if closed else x - cx; dy = y - cy; a = dx * math.cos(t) + dy * math.sin(t); b = (-dx * math.sin(t) + dy * math.cos(t)) / el; q = np.hypot(a, b); m = q < r * 3 + .03; d[m] = np.minimum(d[m], (q - r * (.55 + .9 * wob))[m])
    # yarns: down and across; past the end of the whole cloth each runs on for a length of its own; and where the cloth is worn some are gone
    gone = fbm(cyl, 5.5, 33); worn = ss(.60, .74, gone) * (nm != 'strips') * ss(.05, .3, y); worn = np.where((np.abs((x / w + .5) % 1 - .5) < .36) | (y > h * .66), np.minimum(worn, .42), worn) if nm == 'cloak' else worn; wx, wy = x + .0022 * (fbm(cyl, 30, 40, 2) - .5), y + .0022 * (fbm(cyl, 30, 41, 2) - .5); P_ = w / round(w / PITCH); i, j = np.floor(wx / P_).astype(int) % 4096, np.floor(wy / PITCH).astype(int) % 4096; fi, fj = np.abs(wx / P_ % 1 - .5), np.abs(wy / PITCH % 1 - .5)
    seg = (wy / .045).astype(int) % 997; seg2 = (wx / .045).astype(int) % 997; tab = rng.random((3, 4096)); T2 = rng.random((997, 997)); lv = .003 + .034 * tab[0][i] ** 2.2; lh = .002 + .020 * tab[1][j] ** 2.2; ov = (d > -lv) & (fi < .30); oh = (d > -lh) & (fj < .28); kv = T2[i % 997, seg] > worn * .95; kh = T2[(j + 311) % 997, seg2] > worn * 1.05; gap = (fi > .36) & (fj > .36) & (worn > .25)
    whole = (d > 0) & ~gap & (kv | kh) & ~((~kv) & (fj > .30)) & ~((~kh) & (fi > .30)); a = whole | ov & kv | oh & kh; a &= d > -.05; return dict(a=a.reshape(H_, W_), d=d.reshape(H_, W_), y=(h - y).reshape(H_, W_), cyl=cyl, i=i, j=j, n1=n1, n2=n2, n3=n3, wob=wob, worn=worn, W=W_, H=H_, rng=rng, tab=tab)
def stretch(g, H, W):   # a small grid drawn out over many points
    y = np.linspace(0, g.shape[0] - 1, H); x = np.linspace(0, g.shape[1] - 1, W); i = np.minimum(y.astype(int), g.shape[0] - 2); j = np.minimum(x.astype(int), g.shape[1] - 2); a, b = (y - i)[:, None], (x - j)[None]; return (g[i][:, j] * (1 - a) + g[i + 1][:, j] * a) * (1 - b) + (g[i][:, j + 1] * (1 - a) + g[i + 1][:, j + 1] * a) * b
def paint(nm, f, up):   # its colour: charcoal gone brown and grey, yarn by yarn; rime where it drags, at every tear, and lying on what faces up
    H, W = f['H'], f['W']; c, i, j = f['cyl'], f['i'], f['j']; fbm = lambda P, f, s=0, o=3: slow(P, H, W, f, s, o); t = A(*TONE[nm])[None] * (.62 + .50 * f['tab'][2][i] + .34 * f['tab'][1][j])[:, None] * (.62 + .85 * fbm(c, 3.1, 50))[:, None]; t *= (1 + .55 * (fbm(c, 14, 51)[:, None] - .5)); br = ss(.52, .70, fbm(c, 2.4, 52))[:, None]; t = t * (1 - br * A(-.12, .06, .22)); t *= (.78 + .44 * f['n3'])[:, None]
    d, y = f['d'].ravel(), f['y'].ravel(); g = fbm(c, 24, 60); fine = noise(c, 420, 61) * .6 + noise(c, 900, 62) * .4; low = {'cloak': .34, 'robe': .24}.get(nm, .10); big = fbm(c * A(1, 1, .45), 5, 64); rime = np.clip(1 - (y + (big - .5) * low * 1.3) / low, 0, 1) ** 1.7 * (1.05 if nm in ('cloak', 'robe') else .5) * (.45 + 1.1 * g); rime = np.maximum(rime, .62 * np.exp(-np.maximum(d, 0) / (.002 + .007 * g)) * ss(.3, .7, f['wob'])); rime = np.minimum(rime, 1.); rime = np.maximum(rime, (.12 if nm == 'hood' else .30) * ss(.25, 1.05, up.ravel() + (g - .5) * .5 + (big - .5) * .8) * (.3 + 1.2 * g))
    # it sits in grains on the backs of the yarns, never as a coat
    grain = .55 * fine + .25 * f['n3'] + .20 * f['tab'][0][i]; m = ss(1.02 - rime, 1.22 - rime * .9, grain + .22) * (.35 + .65 * rime); m = (m * .60 + rime * .07)[:, None]
    col = t * (1 - m) + m * A(.36, .41, .44); return np.clip(col, .004, 1).reshape(H, W, 3)
srgb = lambda a: np.where(a < .0031308, a * 12.92, 1.055 * np.maximum(a, 1e-9) ** (1 / 2.4) - .055)
def weave(S=1024, n=38):   # a coarse loose weave, a hand's width of it that joins on to itself: how high each yarn stands, twisted, thick and thin
    rng = np.random.default_rng(9); g = (np.arange(S) + .5) / S; x, y = np.meshgrid(g, g); per = lambda k, s, ax: sum(rng.normal() * np.sin(TAU * (m * ax + rng.random())) / m ** .6 for m in range(1, k)) * s; wx = x + per(9, .0016, y); wy = y + per(9, .0016, x); out = np.zeros((S, S)); H = []
    for a, b, flip in ((wx, wy, 0), (wy, wx, 1)):
        i = np.floor(a * n).astype(int) % n; f = a * n % 1 - .5; j = np.floor(b * n).astype(int) % n; wd = .30 + .15 * rng.random(n)[i] + .08 * np.sin(TAU * (b * rng.integers(2, 6, n)[i] + rng.random(n)[i])); off = .10 * rng.normal(0, 1, n)[i] * .6; q = np.clip(1 - ((f - off) / wd) ** 2, 0, 1); over = np.sin(np.pi * (b * n) + np.pi * ((i + flip) % 2)); tw = np.sin(TAU * (b * n * 2 + (f * 1.6) * (1 if flip else -1) + rng.random(n)[i])); fib = rng.normal(0, 1, (S, S)); fib = (fib + np.roll(fib, 1, 1 - flip) + np.roll(fib, -1, 1 - flip) + np.roll(fib, 2, 1 - flip)) / 4 if 1 else fib; H.append(np.where(q > 0, np.sqrt(q) * (.62 + .10 * tw + .11 * fib) + .30 * over * np.sqrt(q), 0))
    h = np.maximum(H[0], H[1]); h = np.maximum(h, 0); hair = np.zeros((S, S))
    for _ in range(520):   # hairs that have come loose
        p, a, l = rng.random(2) * S, rng.random() * TAU, rng.integers(20, 90); t = np.arange(l); a_ = a + np.cumsum(rng.normal(0, .06, l)); hx = (p[0] + np.cumsum(np.cos(a_))).astype(int) % S; hy = (p[1] + np.cumsum(np.sin(a_))).astype(int) % S; hair[hy, hx] = .30
    h = h + hair; s_ = h
    for ax in (0, 1): s_ = (s_ * 2 + np.roll(s_, 1, ax) + np.roll(s_, -1, ax)) / 4
    k = .95 * S / n * .40; gx = (np.roll(s_, -1, 1) - np.roll(s_, 1, 1)) / 2 * k; gy = (np.roll(s_, -1, 0) - np.roll(s_, 1, 0)) / 2 * k; N = nrm(np.stack([-gx, gy, np.ones_like(gx)], -1)); b = h.copy()
    for _ in range(10):
        for ax in (0, 1): b = (b * 2 + np.roll(b, 1, ax) + np.roll(b, -1, ax)) / 4
    ao = np.clip(.30 + .95 * ss(.05, .85, h) - .5 * np.clip(b - h, 0, 1), .12, 1); return N, ao, np.clip(.98 - .10 * h, .8, 1)
TILE = .155
if 'cut' in DO:
    from PIL import Image
    clean(); fit = np.load(at('fit.npz')); B = np.load(at('body.npz')); names = [str(x) for x in B['names']]; img = np.zeros((AH, AW, 4)); img[..., :3] = A(*TONE['cloak']); nets = {nm: np.load(at(nm + '.npz')) for nm in PIECES}; P = {nm: fit[nm + '_p'] for nm in PIECES}; prim = {k: [] for k in ('pos', 'nor', 'uv', 'uw', 'col', 'jo', 'we', 'ix')}; count = [0]; tri = {}; parts = []
    # which way is out; and how much sky each place sees with everything else about it
    face = {}; nor = {}
    for nm in PIECES: F = nets[nm]['F']; n = normals(P[nm], F); mid = P[nm].mean(0) - A(0, .0, .2); s_ = np.sign(((P[nm] - mid) * n * A(1, 1, .3)).sum(1).sum()); face[nm] = F if s_ > 0 else F[:, ::-1]; nor[nm] = n * s_; print(nm, 'out', s_)
    allP, allF, o = [], [], 0
    for nm in PIECES: allP.append(P[nm]); allF.append(face[nm] + o); o += len(P[nm])
    bv = BVHTree.FromPolygons([tuple(p) for p in np.concatenate(allP)] + [(-4, -4, -.02), (4, -4, -.02), (4, 4, -.02), (-4, 4, -.02)], [tuple(int(i) for i in f) for f in np.concatenate(allF)]); rng = np.random.default_rng(2); dirs = nrm(rng.normal(0, 1, (30, 3))); ao = {}
    def see(p, n, far=.45):
        o_ = np.zeros(len(p))
        for i, (a, b) in enumerate(zip(p, n)):
            s_ = w = 0
            for d in dirs: d = nrm(d + b * 1.05); c = max(.05, d @ b); w += c; h = bv.ray_cast(Vector(a + b * .012), Vector(d), far); s_ += c * (1 if h[0] is None else min(1, h[3] / far) ** 1.4 * .8)
            o_[i] = s_ / w
        return o_
    for nm in PIECES: ao[nm] = see(P[nm], nor[nm]); print(nm, 'light', ao[nm].mean().round(2), flush=True)
    def put(nm, p, n, uv, uw, col, J, w, tris):   # corners as they come; those alike are made one
        for k, a, t in (('pos', p, 'f4'), ('nor', n, 'f4'), ('uv', uv, 'f4'), ('uw', uw, 'f4'), ('col', col, 'f4'), ('jo', J, 'u2'), ('we', w, 'f4')): prim[k].append(np.asarray(a, t))
        parts.append([nm, sum(len(q) for q in prim['ix']) * 3, len(tris) * 3]); prim['ix'].append(np.asarray(tris, 'u4') + count[0]); count[0] += len(p); tri[nm] = tri.get(nm, 0) + len(tris)
    def four(Wd): o = np.argsort(-Wd, 1)[:, :4]; w = np.take_along_axis(Wd, o, 1); return o, w / w.sum(1, keepdims=True)
    toUV = lambda nm, u: np.stack([(RECT[nm][0] + u[..., 0] * RECT[nm][2]) * PX / AW, (RECT[nm][1] + u[..., 1] * RECT[nm][3]) * PX / AH], -1)
    X0, Y0, w, h = RECT['plain']; ph, pw = int(h * PX), int(w * PX); gu, gv = np.meshgrid(np.arange(pw) / PX, np.arange(ph) / PX); c = np.stack([gu.ravel(), 0 * gu.ravel(), gv.ravel()], 1); pl = A(*TONE['plain'])[None] * (.6 + .8 * fbm(c, 9, 1) * (.7 + .6 * noise(c, 300, 2)))[:, None]; fr = (ss(.45, .7, fbm(c, 14, 4)) * ss(.35, .7, noise(c, 420, 5)) * .5 * ss(.35, .9, c[:, 2]))[:, None]; pl = pl * (1 - fr) + fr * A(.34, .39, .42); y0, x0 = int(Y0 * PX), int(X0 * PX); img[y0:y0 + ph, x0:x0 + pw, :3] = pl.reshape(ph, pw, 3); img[y0:y0 + ph, x0:x0 + pw, 3] = 1
    THR = []
    for nm in PIECES:
        z = nets[nm]; F = z['F']; f = field(nm, z); R, K = int(z['R']), int(z['K']); n = nor[nm]
        if nm == 'strips': up = np.zeros(f['a'].shape)
        else:
            nc = K if z['closed'] else K + 1; g = np.zeros((R, nc)); rc = z['rc']; g[rc[:, 0], rc[:, 1]] = n[:, 2]; g = np.c_[g, g[:, :1]] if z['closed'] else g; up = stretch(g, *f['a'].shape)
        c = paint(nm, f, up); X0, Y0, w, h = RECT[nm]; y0, x0 = int(Y0 * PX), int(X0 * PX); al = f['a']; img[y0:y0 + f['H'], x0:x0 + f['W']] = np.dstack([c, al])
        # its net once finer; crumpled; without the squares that are all hole, and without what lies hidden under other pieces
        lev = 1 if nm not in ('robe',) else 0; UVq = z['U'].copy(); base = P[nm]; bnW = np.zeros((len(base), len(fit['bn']))); np.put_along_axis(bnW, fit[nm + '_J'], fit[nm + '_w'], 1); use = np.where(bnW.sum(0) > 0)[0]
        if lev: s_ = C.Sub([tuple(int(i) for i in q) for q in F], [[tuple(c) for c in q] for q in UVq], 1); p = s_(base); W_ = np.clip(s_(bnW[:, use]), 0, None); a_ = s_(ao[nm]); F2 = s_.F; U2 = s_.UV; s_.done()
        else: p, W_, a_, F2, U2 = base, bnW[:, use], ao[nm], F, UVq
        if face[nm] is not F: F2 = F2[:, ::-1]; U2 = U2[:, ::-1]
        uv_ = np.zeros((len(p), 2)); uv_[F2.ravel()] = U2.reshape(-1, 2); wm, hm = RECT[nm][2:]; cy = np.stack([np.cos(uv_[:, 0] * TAU) * wm / TAU, np.sin(uv_[:, 0] * TAU) * wm / TAU, uv_[:, 1] * hm], 1); nn = normals(p, F2); rid = lambda q, s: 1 - np.abs(2 * fbm(q, s, 70 + s, 2) - 1); edge = ss(.0, .5, uv_[:, 1]); p = p + nn * (.0052 * (rid(cy * A(1, 1, .55), 13) - .6) + .0034 * (rid(cy * A(1, 1, .8), 31) - .6) + .0016 * (noise(cy, 90, 77) - .5))[:, None] * (.6 + .6 * edge)[:, None]; nn = normals(p, F2)
        um, uM = U2.min(1), U2.max(1); keep = np.ones(len(F2), bool); ii = np.stack([um[:, 0] * al.shape[1], uM[:, 0] * al.shape[1] + 1, um[:, 1] * al.shape[0], uM[:, 1] * al.shape[0] + 1], 1).astype(int); cs = np.pad(al.astype(int).cumsum(0).cumsum(1), ((1, 0), (1, 0))); ii[:, :2] = ii[:, :2].clip(0, al.shape[1]); ii[:, 2:] = ii[:, 2:].clip(0, al.shape[0]); keep = (cs[ii[:, 3], ii[:, 1]] - cs[ii[:, 2], ii[:, 1]] - cs[ii[:, 3], ii[:, 0]] + cs[ii[:, 2], ii[:, 0]]) > 0; keep &= um[:, 1] >= {'cloak': .09, 'robe': .05}.get(nm, 0)
        F2, U2 = F2[keep], U2[keep]; col = np.clip(.16 + 1.0 * a_ ** 1.25, 0, 1)
        # the weave runs down each gore of it; gores are sewn side to side
        G = {'cloak': 9, 'wrapa': 7, 'wrapb': 7, 'robe': 6}.get(nm, 1); ed = np.linalg.norm(p[F2[:, 1]] - p[F2[:, 0]], axis=1); vb = np.round(U2[:, :, 1].mean(1) * 60).astype(int); per = np.bincount(vb, ed, 61) / np.maximum(np.bincount(vb, minlength=61), 1) ; cu = np.median((U2[:, :, 0].max(1) - U2[:, :, 0].min(1))); wid = per / max(cu, 1e-6); wid = np.where(wid > 0, wid, np.median(wid[wid > 0])); wid = np.convolve(np.pad(wid, 3, 'edge'), np.ones(7) / 7, 'valid'); go = np.floor(U2[:, :, 0].mean(1) * G).astype(int); Wv = np.interp(U2[:, :, 1] * 60, np.arange(61), wid); uw = np.stack([(U2[:, :, 0] - (go[:, None] + .5) / G) * Wv + go[:, None] * .37, U2[:, :, 1] * hm + go[:, None] * .213], -1) / TILE
        if nm == 'strips': sl = np.floor(U2[:, :, 0].mean(1) * 13)[:, None]; uw = np.stack([(U2[:, :, 0] * 13 - sl) * .1 + sl * .17, U2[:, :, 1] * hm + sl * .31], -1) / TILE; go = sl[:, 0].astype(int)
        key = F2.ravel().astype(np.int64) * 64 + np.repeat(go, 4) ; key = key * 4 + (U2.reshape(-1, 2)[:, 0] > .999); _, first, inv = np.unique(key, return_index=True, return_inverse=True); v = F2.ravel()[first]; q = inv.reshape(-1, 4); J, we = four(W_[v]); T = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); put(nm, p[v], nn[v], toUV(nm, U2.reshape(-1, 2)[first]), uw.reshape(-1, 2)[first], np.repeat(col[v][:, None], 3, 1), use[J], we, T)
        if nm in ('hood',):   # its inside: nothing is seen in there
            n0 = nor[nm]; q = face[nm]; q = q[:, ::-1]; uu = z['U'] if face[nm] is not F else z['U'][:, ::-1]; uu = uu if face[nm] is F else z['U']; uu = z['U'][:, ::-1] if face[nm] is F else z['U']; u1 = np.zeros((len(base), 2)); u1[q.ravel()] = uu.reshape(-1, 2); J, we = four(bnW[:, use]); T = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); deep = .02 + .30 * ss(.10, 0, u1[:, 1]); put('lining', base - n0 * .007, -n0, toUV(nm, u1), u1 * A(wm, hm) / TILE, np.repeat(deep[:, None], 3, 1), use[J], we, T)
        # threads: from every edge, some long
        d = f['d']; e = np.argwhere((np.abs(d) < .0035)); N = {'cloak': 700, 'wrapa': 560, 'wrapb': 380, 'robe': 90, 'hood': 170, 'strips': 260}[nm]; e = e[rng.choice(len(e), min(N, len(e)), False)]; uvt = (e[:, ::-1] + .5) / A(al.shape[1], al.shape[0]); lo, hi = z['U'].min(1), z['U'].max(1)
        for k, (u, v_) in enumerate(uvt):
            if v_ < {'cloak': .2}.get(nm, 0): continue
            j = np.where((lo[:, 0] <= u) & (hi[:, 0] >= u) & (lo[:, 1] <= v_) & (hi[:, 1] >= v_))[0]
            if len(j): j = j[0]; q = z['F'][j]; s, t = (u - lo[j, 0]) / (hi[j, 0] - lo[j, 0]), (v_ - lo[j, 1]) / (hi[j, 1] - lo[j, 1]); b4 = A((1 - s) * (1 - t), s * (1 - t), s * t, (1 - s) * t); THR.append((b4 @ base[q], nrm(b4 @ n[q]), b4 @ bnW[q], float(b4 @ ao[nm][q]), nm, nrm(base[q[3]] - base[q[0]] + 1e-6), v_))
        print(nm, 'kept', keep.mean().round(2), 'solid', al.mean().round(2), flush=True)
    # ---- the threads themselves: narrow, curling, hanging the way the wind lets them
    pr, nr, cr, wr, tr, sh = [], [], [], [], [], []; o = 0
    for p, n, w, a, nm, down, v_ in THR:
        long_ = rng.random() ** 3.2; L = .016 + .15 * long_ * (1.2 if nm != 'hood' else .5); k = 3 + int(L / .028); wd = rng.uniform(.0006, .0012) * (1 if rng.random() > .10 else 2.3); g = nrm(A(.12, .42, -.85) * rng.uniform(.7, 1.3) + n * rng.uniform(.0, .5) + rng.normal(0, .22, 3)); d = nrm(down * .8 + n * .35 + rng.normal(0, .3, 3)); q = p + n * .002; cv = rng.normal(0, .30, 3); pts = [q]
        for i in range(k): u = (i + 1) / k; d = nrm(d * (1 - .5 * u) + g * .55 * u + cv * .5 * math.sin(u * 5 + v_ * 40)); q = q + d * L / k; q = q * A(1, 1, 0) + A(0, 0, max(q[2], .006)); pts.append(q)
        pts = np.array(pts); tg = nrm(np.gradient(pts, axis=0)); sd = nrm(np.cross(tg, n + rng.normal(0, .5, 3))); ta = (wd * np.linspace(1, .45, k + 1))[:, None]; pr.append(np.stack([pts - sd * ta, pts + sd * ta], 1).reshape(-1, 3)); m = nrm(np.cross(sd, tg)); m = m * np.sign((m @ n))[:, None]; nr.append(np.repeat(m, 2, 0)); cc = (.55 + .6 * a) * rng.uniform(.5, 1.15); cr.append(np.full((2 * k + 2, 3), min(1, cc))); wr.append(np.repeat(w[None], 2 * k + 2, 0)); sh.append(np.repeat(A(rng.uniform(.05, .95), min(.97, rng.uniform(.0, .5) + (.45 if p[2] < .25 else .0)))[None], 2 * k + 2, 0)); i = np.arange(k)[:, None] * 2; tr.append(np.concatenate([i + A(0, 1, 3).astype(int), i + A(0, 3, 2).astype(int)]) + o); o += 2 * k + 2
    W_ = np.concatenate(wr); J, we = four(W_); u = toUV('plain', np.concatenate(sh)); put('threads', np.concatenate(pr), np.concatenate(nr), u, np.concatenate(sh) * 6, np.concatenate(cr), J, we, np.concatenate(tr))
    # ---- legs wound in rags, and the dark that is under everything: the body, drawn in, with no face
    v, F, Wb = B['rest'], B['F'], B['W']; bn = [str(x) for x in B['b']]; Jp = {n: B['J'][i] for i, n in enumerate(names)}; par = {'spine05': 'root', 'spine04': 'root', 'spine03': 'spine02', 'neck03': 'neck02', 'pelvis.L': 'root', 'pelvis.R': 'root'}; home = lambda b: b if b in names else par.get(b) or next((h + b[-2:] for k, h in (('upperleg', 'upperleg01'), ('lowerleg', 'lowerleg01'), ('upperarm', 'upperarm01'), ('lowerarm', 'lowerarm01'), ('wrist', 'lowerarm01'), ('clavicle', 'upperarm01'), ('shoulder', 'upperarm01')) if b.startswith(k)), 'spine01'); Wk = np.zeros((len(v), len(names))); [np.add.at(Wk, (slice(None), names.index(home(b))), Wb[:, i]) for i, b in enumerate(bn)]; Mb = fit['Mb'][0]
    pose = lambda p, w: sum(w[:, i, None] * ((p - Jp[n][0]) @ Mb[i, :, :3].T + Mb[i, :, 3]) for i, n in enumerate(names))
    leg = Wk[:, [names.index(q) for q in ('foot.L', 'foot.R', 'lowerleg01.L', 'lowerleg01.R')]].sum(1); L_ = F[(leg[F] > .6).all(1) & (v[F][:, :, 2].max(1) < .50)]; ids, inv = np.unique(L_, return_inverse=True); q = v[ids]; w = Wk[ids]; F2 = inv.reshape(-1, 4); q = C.smooth(q, F2, 26, .5) * .75 + q * .25; nn = normals(q, F2); sg = np.sign(q[:, 0]); ax = np.stack([sg * Jp['foot.L'][0][0], np.full(len(q), Jp['foot.L'][0][1]), q[:, 2]], 1); low = q[:, 2] < .10; along = np.where(low, -q[:, 1] + .02 + .06, q[:, 2] + .04); ang = np.where(low, np.arctan2(q[:, 2] - .05, (q[:, 0] - ax[:, 0]) * sg), np.arctan2(q[:, 1] - ax[:, 1], (q[:, 0] - ax[:, 0]) * sg)); ph_ = along / .046 + ang / TAU + .5 * fbm(q, 8, 3); band = ph_ % 1; q = q + nn * (.013 + .008 * band ** .7 - .006 * ss(.93, 1., band) + .010 * (fbm(q, 22, 5) - .4) + .004 * (noise(q, 70, 6) - .5))[:, None]; q[:, 2] = np.maximum(q[:, 2], .001); nn = normals(q, F2)
    p = pose(q, w); nn = nrm(pose(q + nn * .01, w) - p); J, we = four(w); T = np.concatenate([F2[:, [0, 1, 2]], F2[:, [0, 2, 3]]]); a_ = see(p, nn); uw = np.stack([ang / TAU * .34 + band * .02, along], 1) / TILE; uv = np.stack([.08 + .84 * (np.abs(ang / math.pi)), .10 + .85 * ss(.45, 0, q[:, 2])], 1); put('legs', p, nn, toUV('plain', uv), uw, np.repeat(np.clip((.12 + .85 * a_) * (.45 + .6 * ss(.0, .12, band)), 0, 1)[:, None], 3, 1), J, we, T)
    low = Wk[:, [names.index(q) for q in ('lowerarm01.L', 'lowerarm01.R')]].sum(1); rest = F[(low[F] < .3).all(1) & (v[F][:, :, 2].min(1) > .98)];   # (the rest of him is never seen: the robe is before it)
    hw = Wk[:, names.index('head')]; q = C.smooth(v, F, 40, .5, keep=hw < .5); n0 = normals(q, F); q = q - n0 * .010; p = pose(q, Wk); nn = nrm(pose(q + n0 * .01, Wk) - p); ids, inv = np.unique(rest, return_inverse=True); q4 = inv.reshape(-1, 4); J, we = four(Wk[ids]); T = np.concatenate([q4[:, [0, 1, 2]], q4[:, [0, 2, 3]]]); k = np.where(hw[ids] > .3, .015, .16); put('under', p[ids], nn[ids], toUV('plain', np.full((len(ids), 2), .2)), v[ids][:, [0, 2]] / TILE, np.repeat(k[:, None], 3, 1), J, we, T)
    # ---- written down: y up, going along +z
    yup = lambda a: np.stack([a[..., 0], a[..., 2], -a[..., 1]], -1); O = {k: np.concatenate(a) for k, a in prim.items()}; O['pos'], O['nor'] = yup(O['pos']), yup(O['nor']); O['ix'] = O['ix'].reshape(-1); print({k: v for k, v in tri.items()}, sum(tri.values()), 'triangles', count[0], 'points'); S_ = A((1, 0, 0), (0, 0, 1), (0, -1, 0)); R = np.einsum('ij,tnjk,lk->tnil', S_, fit['R'], S_); t = yup(fit['t']); Q = np.zeros(R.shape[:2] + (4,), np.float32)
    from mathutils import Matrix
    for b in range(R.shape[1]):
        last = None
        for f in range(len(R)): x = Matrix(R[f, b].tolist()).to_quaternion(); x = A(x.x, x.y, x.z, x.w); x = -x if last is not None and x @ last < 0 else x; Q[f, b] = last = x
    O['bind'] = yup(fit['bp']).astype('f4'); O['Q'] = Q; O['T'] = t.astype('f4'); blob = b''; head = {'bones': [str(x) for x in fit['bn']], 'walk': [KW, CYC / FPS], 'idle': [KI, IDLE / FPS], 'stride': STRIDE, 'parts': parts, 'a': {}}
    for k, a in O.items(): b = np.ascontiguousarray(a).tobytes(); b += b'\0' * (-len(b) % 4); head['a'][k] = [len(blob), int(a.size), a.dtype.name]; blob += b
    open(at('walker.bin'), 'wb').write(blob); json.dump(head, open(at('walker.json'), 'w'))
    # (what is not there takes the colour of what is beside it, or edges would show a line)
    a8 = (img[..., 3:] * 255).astype(np.uint8); Image.fromarray(np.dstack([(srgb(np.clip(img[..., :3], 0, 1)) * 255 + .5).astype(np.uint8), a8])).save(at('walker_c.png'))
if 'cut' in DO or 'weave' in DO:
    from PIL import Image
    N, ao_, ro = weave(); Image.fromarray(((N * .5 + .5) * 255 + .5).astype(np.uint8)).save(at('walker_n.png')); Image.fromarray((np.dstack([ao_, ro, ro * 0]) * 255 + .5).astype(np.uint8)).save(at('walker_r.png'))
