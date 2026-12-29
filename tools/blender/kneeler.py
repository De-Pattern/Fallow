# The one in the grass: a man on his knees over a broken pumpkin. Made as the two at the doors are (callers.py): the same bones, body and way of painting a skin; a face, a jacket and hands of his own.
#   FALLOW_MH=<folder> python tools/blender/kneeler.py <out folder>        then: node tools/callers-pack.mjs <out folder> kneeler
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); sys.argv = sys.argv[:2] + ['kneeler']
import callers as C, numpy as np, bpy
from callers import A, ss, fbm, noise, cell, nrm, normals, Sub, smooth
from mathutils import Vector
from mathutils.bvhtree import BVHTree
E = C.E
MIX = {'macrodetails/caucasian-male-young': .38, 'macrodetails/caucasian-male-old': .62, 'head/head-fat-decr': .55, 'head/head-invertedtriangular': .30, 'head/head-oval': .35, 'head/head-scale-vert-incr': .10, 'forehead/forehead-scale-vert-incr': .15, 'head/head-back-scale-depth-incr': .3, 'forehead/forehead-temple-decr': .25,
       'cheek/*-cheek-bones-incr': .55, 'cheek/*-cheek-volume-decr': .55, 'nose/nose-scale-vert-incr': .45, 'nose/nose-hump-incr': .15, 'nose/nose-point-width-incr': .45, 'nose/nose-point-down': .25, 'nose/nose-scale-depth-incr': .15, 'nose/nose-width1-decr': .3, 'eyes/*-eye-bag-incr': 1., 'eyes/*-eye-trans-in': .15, 'eyes/*-eye-push1-in': .3,
       'eyebrows/eyebrows-trans-down': .35, 'chin/chin-height-incr': .35, 'chin/chin-prominent-incr': .35, 'chin/chin-width-decr': .15, 'ears/*-ear-scale-incr': .30, 'ears/*-ear-wing-incr': .55, 'mouth/mouth-scale-horiz-incr': .40, 'mouth/mouth-upperlip-volume-decr': .7, 'mouth/mouth-lowerlip-volume-decr': .35, 'mouth/mouth-laugh-lines-in': .7, 'neck/neck-scale-horiz-decr': .25}
C.MORPH['grin'] = {E + 'mouth-corner-puller': 1., E + 'mouth-retraction': .45, E + 'mouth-part-later': .55, E + 'mouth-elevation': .35, E + 'mouth-depression-retraction': .25, E + 'eye-left-slit': .20, E + 'eye-right-slit': .20}
# his skin: raw across the brow, the cheeks and the whole of the nose; brown spots; heavy bruised bags; creases; and the grey shadow of shaved hair round the sides
def face(s, p, n, col, ht, ro, k):
    hz, m0, hw, ec, nose, front, g, lip, bl, bl2 = (k[q] for q in ('hz', 'm0', 'hw', 'ec', 'nose', 'front', 'g', 'lip', 'bl', 'bl2')); x, y, z = p.T; ax = np.abs(x); zz = z - hz; keep = 1 - lip
    raw = np.clip((fbm(p, 26, 41, 4) - .47) * 5, 0, 1); web = np.exp(-((np.abs(fbm(p, 150, 44, 3) - .5)) / .035) ** 2)
    a = 1.0 * g(nose + A(0, .012, .004), (.017, .030, .016)) + .55 * g(nose + A(0, .02, .030), (.010, .03, .020))
    for sd, sg in (('L', 1), ('R', -1)): a = a + (.85 * g(ec[sd] + A(sg * .016, 0, -.040), (.021, .04, .015)) + .35 * g(ec[sd] + A(sg * .004, 0, .034), (.024, .04, .010)))
    a = a + .75 * g(A(.006, nose[1] + .01, hz + .085), (.034, .05, .020)) + .45 * g(A(-.030, nose[1] + .02, hz + .050), (.022, .05, .012)) + .45 * raw * ss(.02, .07, zz) * front; a = a * (.45 + .75 * raw + .45 * web); a = np.clip(a, 0, 1.25) * keep
    col = col * (1 - a[:, None] * A(.06, .40, .40))
    rng = np.random.default_rng(12); top = np.where(front & (zz > .025) | (zz > .06))[0]; low = np.where(front & (zz < .02) & (zz > -.09))[0]
    for i in range(120): c = p[rng.choice(top if i % 4 else low)]; r = rng.uniform(.0008, .0048) * (1 if i % 5 else 1.5); d = p - c; q = ss(1., .55, np.sqrt((d ** 2).sum(1)) / r + .5 * bl2 * 2); m = rng.uniform(.18, .50); col = col * (1 - (q * m)[:, None] * A(.38, .60, .72)); ht = ht + q * 2.5e-5 * (i % 3 == 0)
    for sd, sg in (('L', 1), ('R', -1)):   # what hangs under each eye: a full fold, dark at the inner end, a second line under it; and lines out from the corner
        e = p - ec[sd]; xo = e[:, 0] * sg; e2 = e[:, 2] + .0165 - 11 * (xo - .001) ** 2 - .10 * xo; w = ss(.027, .014, np.abs(xo - .001)) * front; bag = np.exp(-(e2 / .0013) ** 2) * w; full = np.exp(-((e2 - .0055) / .0045) ** 2) * w; b2 = np.exp(-((e2 + .0065 + .0010 * np.sin(xo * 260)) / .0010) ** 2) * w
        col = col * (1 - .34 * bag[:, None] * A(.8, 1., .9)) * (1 - full[:, None] * A(.20, .33, .22)) * (1 - .10 * b2[:, None]); ht = ht - 4.6e-4 * bag + 2.6e-4 * full - 1.8e-4 * b2; inn = g(ec[sd] + A(-sg * .017, .004, -.003), (.009, .03, .013)); col = col * (1 - inn[:, None] * A(.42, .52, .42))
        # from the wing of the nose round the corner of the mouth, and a second fold outside it
        for o, am, wd in ((0., 6.2e-4, .0019), (.0125, 2.8e-4, .0015)):
            t = np.clip((nose[2] + .008 - z) / (nose[2] + .008 - (m0[2] - .012)), 0, 1); path = .0165 + o + (hw + .0085 - .0165) * t ** .75 + .003 * np.sin(t * 3.14); d = (ax - path); q = np.exp(-(d / wd) ** 2) * ss(-.02, .10, t) * ss(1.0, .80, t) * (np.sign(x) == sg) * front; ht = ht - am * q; col = col * (1 - .30 * q[:, None] * (1 if not o else .5))
    lines = 0 # the brow, creased from side to side by a face that has been lifted often; two upright between the eyes
    for i, h in enumerate((.040, .0485, .058, .069, .080)): q = zz - h - .0032 * np.sin(x * (52 + 6 * i) + i) - .06 * ax + .004 * (fbm(p, 55, 60 + i, 2) - .5) * 2; lines = lines + np.exp(-(q / .00085) ** 2) * ss(.056, .030, ax + .004 * i) * (.45 + .8 * noise(p, 60, 70 + i)) * front
    for sg in (1, -1): lines = lines + .8 * np.exp(-((x - sg * .0062 - .10 * (zz - .025)) / .0009) ** 2) * ss(.006, .013, zz) * ss(.036, .026, zz) * front
    ht = ht - 3.0e-4 * lines; col = col * (1 - .15 * np.clip(lines, 0, 1)[:, None]); fine = np.abs(2 * fbm(p * A(1, 1, 2.2), 260, 80, 2) - 1); ht = ht - 4.5e-5 * (1 - fine) ** 5 * front
    c = np.arctan2(ax, -(y - s.J['head'][0][1] + .004)); side = ss(.95, 1.45, c + .18 * (fbm(p, 40, 90, 3) - .5)) * ss(-.050, -.030, zz + .10 * ss(1.5, 2.6, c)) * ss(.128, .085, zz + .02 * (fbm(p, 60, 91, 2) - .5)); st = np.exp(-(cell(p, 1050, 92) / .34) ** 2); jaw = .45 * ss(-.020, -.045, zz) * ss(-.125, -.10, zz) * front * keep; col = col * (1 - side[:, None] * .26); col = col * (1 - (side * .55 * st)[:, None]) + (side * .55 * st)[:, None] * A(.20, .19, .185); col = col * (1 - (jaw * .30 * st)[:, None]); ht = ht + 5e-5 * st * np.maximum(side, jaw)
    ro = ro - .06 * ss(.03, .09, zz) + .05 * bl2 - .10 * a; return col, ht, ro
C.WAYS['kneeler'] = dict(mix=MIX, seed=17, tone=(.560, .385, .305), glove=(0, 0, 0), cuff=.030, r=((-.150, -.135, -.235), (.055, -.255, -.030)), l=((.150, .135 * -1, -.235), (-.055, -.255, -.030)), hair='none', sex=1, leg=1.0, kneel=1, tail=.13, suit=(.034, .036, .040), iris=(.050, .036, .026), shaven=1, face=face, brow=(.30, .245, .185))
class Kneeler(C.Man):
    def upper(s):
        s.tile, t0 = (lambda name, fn, S=512, amp=1.: t0('coat', lambda x, y: (.0009 * np.sin((x * 90 + y * 90) * 2 * np.pi) + .0006 * np.sin((x * 90 - y * 90) * 2 * np.pi) + .0006 * (np.random.default_rng(3).normal(0, 1, x.shape)), .80 + .10 * np.sin((x * 90 + y * 90) * 2 * np.pi) + .06 * np.random.default_rng(4).normal(0, 1, x.shape)), amp=.8) if name == 'coat' else t0(name, fn, S, amp)), s.tile
        super().upper()
    # the black shirt with its white tab, the collar and lapels, two buttons, the pocket's welt and flaps
    def dress(s):
        J, T, dz = s.J, s.T, s.dz; col = A(*s.w['suit']); zt = J['spine01'][0][2] + .035 - dz; nz = T['neck01'][2]; blk = (.020, .020, .022); bv = BVHTree.FromPolygons([tuple(p) for p in s.P], [tuple(i for i, _ in f) for f in s.g['body']]); c = A(0, T['neck01'][1] + .014, 0); zb = zt - .175
        def on(x, z, off): h = s.upb.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); return (np.array(h[0]) if h[0] is not None else A(x, -.13, z)) + A(0, -off, 0)
        # keep: how much of it stays with the chest. A jacket's collar lies on the shoulders and does not go with the neck when the head hangs: tied to the neck it stood up off his back like a hoop
        def put(mat, rows, closed, cl, keep=0.):
            w = s.near(np.array(rows).reshape(-1, 3)) * (1 - keep); w[:, s.names.index('spine01')] += keep; s.loft(mat, rows, closed, cl, w)
        def even(rows):
            R = np.array(rows); K = R.copy()
            for _ in range(16): K[1:-1] = K[1:-1] * .5 + (K[:-2] + K[2:]) * .25
            R[:, :, 1] = np.minimum(K[:, :, 1], R[:, :, 1]); return list(R)
        zh = zb - .20; put('coat', even([[on(-.022 - .004 * ss(zb, zt, z), z, o) for o in (.0, .006)] + [on(-.018 + q, z, .007 - .007 * (q / .09) ** 3) for q in np.linspace(0, .09, 6)] for z in np.linspace(zb + .01, zh, 34)])[::-1], False, col * 1.03)
        for sg in (1, -1):
            rows = []
            for i in range(22): u = i / 21; z = zb + (zt + .105 - zb) * u; inn = sg * (.002 + .062 * u ** 1.1); wd = .070 * math.sin(min(1, u * 1.5) * math.pi / 2) ** .85 * (1 if u < .74 else .55 if u < .80 else .62 * (1 - (u - .80) * 2.2)); rows.append([on(inn + sg * wd * q, z - .020 * q * u, .005 + .009 * math.sin(math.pi * min(1, q + .12)) + .002) for q in np.linspace(0, 1, 10)] + [on(inn + sg * wd, z - .020 * u, .0004)])
            rows = even(rows); put('coat', rows if sg > 0 else [r[::-1] for r in rows], False, col * 1.12)
        rows = []
        for off, d in ((.013, -.036), (.014, -.012), (.016, .008), (.019, .016), (.024, .014), (.032, -.004), (.040, -.026), (.045, -.044), (.041, -.044)): r = s.ring(nz + d, 100, off, bv, c, -.030, .072); r = r[14:-13]; th = np.linspace(-1, 1, len(r)); r[:, 2] -= .050 * np.abs(th) ** 3 * (1.2 if off > .03 else .8); rows.append(r)
        put('coat', rows[::-1], False, col * 1.08, .92)
        rows = [s.ring(nz + d, 90, o, bv, c, -.030, .070) for o, d in ((.0050, -.070), (.0060, -.045), (.0066, -.020), (.0070, .006), (.0066, .016), (.0040, .017), (.0030, .008))]; put('shirt', rows, True, blk, .45)
        R = [s.ring(nz + d, 180, o, bv, c, -.030, .070) for o, d in ((.0074, -.018), (.0088, -.017), (.0092, .000), (.0088, .012), (.0074, .013))]; put('horn', [np.concatenate([r[-9:], r[:10]]) for r in R], False, (.66, .64, .58), .45)
        sub = [[i for i, _ in f] for f in s.g['body'] if (lambda q: zb + dz - .03 < q[2] < J['neck01'][0][2] + .012 and abs(q[0]) < .172 and (q[1] < .02 or q[2] > J['spine01'][0][2] + .02))(np.mean([s.calm[i] for i, _ in f], 0))]; x = Sub(sub, None, 1); P = x(s.P); W = x(s.W); P = P + normals(P, x.F) * .0055; s.put('shirt', P, x.F, W, None, np.tile(A(*blk), (len(P), 1)), np.array([[(p[0] * 10, p[2] * 10) for p in P[f]] for f in x.F])); x.done()
        for z in (zb - .012, zb - .105): p = on(.004, z, .010); put('horn', [[p + A(math.cos(-a) * r, -y, math.sin(-a) * r) for a in np.linspace(0, 2 * np.pi, 20, False)] for r, y in ((.0098, -.004), (.0104, 0), (.0096, .0024), (.0080, .0028), (.0072, .0016), (.003, .0016), (.0002, .0016))], True, (.016, .015, .015))
        put('coat', [[on(.075 + .085 * u, zt - .085 + .010 * u + h, o) for u in np.linspace(0, 1, 9)] for h, o in ((0, .001), (.001, .0048), (.019, .0048), (.020, .001))], False, col * 1.05)
    # bare hands, wet with what he has been at, and his shoes behind him
    def gloves(s):
        ix = {b: q for q, b in enumerate(s.names)}
        for k, sg in (('.L', 1), ('.R', -1)):
            w0, e0 = s.J['wrist' + k][0], s.J['lowerarm01' + k][0]; ax = nrm(e0 - w0); F = [[i for i, _ in f] for f in s.g['body'] if (lambda c: c[0] * sg > .2 and (c - w0) @ ax < .075 and np.linalg.norm(c - w0) < .30)(np.mean([s.calm[i] for i, _ in f], 0)) and s.W[[i for i, _ in f]][:, [q for b, q in ix.items() if b.endswith(k) and b.startswith(('wrist', 'lowerarm', 'finger'))]].sum() > 2]
            sub = Sub(F, None, 3); c, P, W = sub(s.calm), sub(s.P), sub(s.W); F = sub.F; sub.done(); N = normals(P, F); fin = W[:, [q for b, q in ix.items() if b.startswith('finger')]].sum(1); tip = np.zeros(len(P)); kn = np.zeros(len(P))
            for i in range(1, 6): e2 = s.J[f'finger{i}-3{k}'][1]; tip = np.maximum(tip, np.exp(-(np.linalg.norm(c - e2, axis=1) / .016) ** 2)); kn = np.maximum(kn, np.maximum.reduce([np.exp(-(np.linalg.norm(c - s.J[f'finger{i}-{q}{k}'][0], axis=1) / .009) ** 2) for q in (1, 2, 3)]))
            pal = nrm(np.cross(s.J['finger2-1' + k][0] - s.J['finger5-1' + k][0], s.J['finger3-1' + k][0] - w0)); Nc = normals(c, F); bk = Nc @ pal; th = s.J['finger1-2' + k][0] - s.J['finger3-1' + k][0]; bk = -bk * np.sign(pal @ th); up = ss(-.1, .5, bk)
            vein = np.exp(-((np.abs(fbm(c, 34, 6, 2) - .5)) / .030) ** 2) * up * (1 - fin); wr = (1 - np.abs(2 * fbm(c, 210, 9, 2) - 1)) ** 4; P = P + N * (.0011 * vein + .0007 * kn * up - .0005 * kn * wr + .00025 * (fbm(c, 300, 3, 2) - .5) - .0003 * wr)[:, None]
            C_ = np.tile(A(*s.w['tone']), (len(P), 1)) * (.82 + .34 * fbm(c, 50, 4, 3))[:, None]; C_ *= 1 - (kn * up * .6 + .35 * tip)[:, None] * A(.05, .30, .32); C_ *= 1 - vein[:, None] * A(.22, .12, .05); C_ *= (1 - .22 * wr * up)[:, None]
            pulp = ss(.46, .66, fbm(c, 70, 33, 3) + .30 * tip + .12 * fin - .10) * ss(.02, .4, fin + tip); C_ = C_ * (1 - .72 * pulp[:, None]) + .72 * pulp[:, None] * A(.62, .215, .030); P = P + N * (.0009 * pulp * fbm(c, 260, 35, 2))[:, None]; s.put('flesh', P, F, W, None, C_, None)
            # the shirt's cuff
        for k, sg in (('.L', 1), ('.R', -1)):
            f, t = s.T['foot' + k], s.R['foot' + k]; rows = []; n = 40; heel = s.J['foot' + k][0]
            for i in range(30):
                u = i / 29; y = .078 - .285 * u; wd = np.interp(u, [0, .04, .2, .45, .72, .92, 1], [.004, .026, .037, .037, .048, .035, .003]); h = np.interp(u, [0, .04, .2, .35, .6, .85, .97, 1], [.05, .085, .105, .095, .066, .048, .034, .02]); q = [A(sg * .010 * u + math.sin(a) * wd * (1 if math.cos(a) < .1 else .92), y, max(0, .5 * h - .5 * h * math.copysign(abs(math.cos(a)) ** .6, math.cos(a))) - heel[2]) for a in np.linspace(0, 2 * np.pi, n, False)]; rows.append([t @ v + f for v in q])
            s.loft('shoe', rows, True, (.018, .016, .015), s.near(np.array(rows).reshape(-1, 3)))
if __name__ == '__main__':
    t0 = time.time(); m = Kneeler('kneeler')
    for step in ('head', 'paint', 'skin', 'eyes', 'teeth', 'lashes', 'solid', 'upper', 'lower', 'gloves', 'shade', 'write'): getattr(m, step)(); print('kneeler', step, round(time.time() - t0, 1), 's', flush=True)
