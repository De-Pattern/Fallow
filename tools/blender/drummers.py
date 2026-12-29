# Those who drum on the water. One body for the four of them, grown from the same base as the people at the doors (tools/blender/mh.py): starved, long in the arm, kneeling to the waist in the mere, skin
# like something that has lain in a bog; pale hands; and for a head a smooth dark egg with no face on it. Water weed is grown over them: what lies flat on them is made here, and where the long strands
# hang from is written down for the game, which lets them hang (src/game/drummers.js).
#   FALLOW_MH=<folder> python tools/blender/drummers.py <out folder>        then: node tools/drummers-pack.mjs <out folder>
import sys, os, math, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT_ = sys.argv[1]; sys.argv = [sys.argv[0], OUT_, 'none']
import numpy as np, bpy, callers as c
from callers import A, nrm, fbm, noise, cell, ss, turn, onto, normals, Sub, rim
from mathutils import Vector
from mathutils.bvhtree import BVHTree
FAST = bool(os.environ.get('FAST')); TW = 1024 if FAST else 2048
GAUNT = {'macrodetails/caucasian-male-young': 1., 'macrodetails/universal-male-young-minmuscle-minweight': .62, 'macrodetails/universal-male-young-averagemuscle-minweight': .38, 'armslegs/l-hand-fingers-length-incr': .75, 'armslegs/r-hand-fingers-length-incr': .75, 'armslegs/l-hand-fingers-diameter-decr': .35, 'armslegs/r-hand-fingers-diameter-decr': .35}
c.WAYS['drummer'] = dict(mix=GAUNT, seed=11, tone=(.4, .3, .25), leg=1., sex=1, r=((-.74, -.30, -.62), (.16, -.92, -.30)), l=((.74, -.30, -.62), (-.16, -.92, -.30)))
def home(b):
    sd = b[-2:] if b[-2:] in ('.L', '.R') else ''; q = b[:-2] if sd else b
    if q.startswith(('toe', 'foot', 'lowerleg', 'upperleg', 'pelvis')): return 'root'
    if q.startswith('breast'): return 'spine02'
    if q.startswith('metacarpal'): return 'wrist' + sd
    if q in ('root', 'head') or q.startswith(('spine', 'neck', 'clavicle', 'shoulder', 'upperarm', 'lowerarm', 'wrist', 'finger')): return b
    return 'head'
c.home = home; ARM = 1.17
class Drummer(c.Man):
    half = True   # cut off below the knee, under the water
    def tall(s, w):   # longer in the arm than anybody: each place on it is moved on by how far down the arm it is
        def f(p):
            t, up, _ = s.arm(p.reshape(-1, 3)); q = p.reshape(-1, 3).copy()
            for k, sg in (('.L', 1), ('.R', -1)):
                a, e, w = J0['upperarm01' + k][0], J0['lowerarm01' + k][0], J0['wrist' + k][0]; d1, d2 = nrm(e - a), nrm(w - e); L1, L2 = np.linalg.norm(e - a), np.linalg.norm(w - e); m = (np.sign(q[:, 0]) == sg) & (t > 0); q[m] += (ARM - 1) * (np.minimum(t[m], L1)[:, None] * d1 + np.clip(t[m] - L1, 0, L2)[:, None] * d2)
            return q.reshape(p.shape)
        J0 = dict(s.J); s.calm = f(s.calm); s.J = {b: (f(p[None])[0], f(q[None])[0], k) for b, (p, q, k) in s.J.items()}
    def stand(s):
        R, T = {}, {}; J = s.J; extra = {}
        for sd, sg in (('.R', -1), ('.L', 1)):
            up, fo = s.w['r' if sg < 0 else 'l']; sh, el, wr = J['upperarm01' + sd][0], J['lowerarm01' + sd][0], J['wrist' + sd][0]; r1 = onto(el - sh, A(*up)); r2 = onto(r1 @ (wr - el), A(*fo)); extra['upperarm01' + sd] = r1; extra['lowerarm01' + sd] = r2
            for i in range(1, 6):
                for k in (1, 2, 3): extra[f'finger{i}-{k}{sd}'] = ('curl', .10 if i > 1 else .05)
            extra['upperleg01' + sd] = turn(A(0, 1, 0), .16 * sg); extra['lowerleg01' + sd] = turn(A(1, 0, 0), 1.45)
        # the palm is turned to face the water: about the forearm, half of it in the forearm and half at the wrist
        extra['spine03'] = turn(A(1, 0, 0), .10); extra['spine01'] = turn(A(1, 0, 0), .10); extra['neck01'] = turn(A(1, 0, 0), .05)
        seen = []; go = lambda b: b in seen or ((go(J[b][2]) if J[b][2] else 0), seen.append(b)); [go(b) for b in J]
        for pas in (0, 1):
            R.clear(); T.clear()
            for b in seen:
                h, t, p = J[b]; pr = R.get(p, np.eye(3)) if p else np.eye(3); q = extra.get(b, np.eye(3))
                if isinstance(q, tuple):
                    sd = b[-2:]; k = nrm(J['finger2-1' + sd][0] - J['finger5-1' + sd][0]); d = nrm(J['finger3-1' + sd][0] - J['wrist' + sd][0]); pn = nrm(np.cross(k, d)); ax = k if not b.startswith('finger1') else nrm(np.cross(pn, nrm(J['finger1-3' + sd][1] - J['finger1-1' + sd][0]))); q = turn(pr @ ax, q[1] * s.sign(b, sd, ax, pn))
                R[b] = q @ pr; T[b] = (T[p] + pr @ (h - J[p][0])) if p else h.copy()
            if pas == 0:
                for sd in ('.R', '.L'):
                    f = nrm(T['wrist' + sd] - T['lowerarm01' + sd]); k = nrm(T['finger2-1' + sd] - T['finger5-1' + sd]); k = nrm(k - f * (k @ f)); want = nrm(np.cross(f, A(0, 0, 1))) * (1 if sd == '.R' else -1); want = want * np.sign(want @ A(-1 if sd == '.L' else 1, 0, 0)); a = math.atan2(np.cross(k, want) @ f, k @ want); print('palm', sd, round(a, 2)); extra['lowerarm02' + sd] = turn(f, a * .5); extra['wrist' + sd] = turn(f, a * .5)
        s.R, s.T = R, T; s.neck0 = s.J['neck03'][0][2]
    # where the water comes to
    # ---- the body, cut from the base's: no head, nothing below the knee; its picture laid out afresh
    def cut(s):
        J = s.J; hz = J['neck03'][0][2] + .035; kz = J['lowerleg01.L'][0][2] - .02; F = []; U = []
        for f in s.g['body']:
            i = [a for a, _ in f]; q = s.calm[i].mean(0)
            if q[2] > hz or s.half and q[2] < kz and abs(q[0]) < .32: continue
            F.append(i); U.append([s.vt[t] for _, t in f])
        F = np.array(F); U = np.array(U)
        # islands of the picture, put side by side again, the hands larger than the rest
        key = np.round(U.reshape(-1, 2) * 1e5).astype(int); _, inv = np.unique(np.concatenate([F.reshape(-1, 1), key], 1), axis=0, return_inverse=True); inv = inv.reshape(-1, 4); par = np.arange(inv.max() + 1)
        def find(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        for f in inv:
            r = find(f[0])
            for k in f[1:]: par[find(k)] = r
        isl = np.array([find(f[0]) for f in inv]); t, up, _ = s.arm(s.calm); boxes = []
        for i in np.unique(isl):
            m = isl == i; u = U[m].reshape(-1, 2); ar3 = np.linalg.norm(np.cross(s.calm[F[m]][:, 2] - s.calm[F[m]][:, 0], s.calm[F[m]][:, 3] - s.calm[F[m]][:, 1]), axis=1).sum() / 2; d = U[m]; ar2 = np.abs((d[:, 2, 0] - d[:, 0, 0]) * (d[:, 3, 1] - d[:, 1, 1]) - (d[:, 2, 1] - d[:, 0, 1]) * (d[:, 3, 0] - d[:, 1, 0])).sum() / 2; hand = (up[F[m]].mean() < .02); k = math.sqrt(ar3 / max(ar2, 1e-9)) * (1.7 if hand else .8 if s.half and s.calm[F[m]][..., 2].mean() < J['upperleg01.L'][0][2] else 1.); lo = u.min(0); sz = (u.max(0) - lo) * k; boxes.append([m, lo, k, sz, sz[1] > sz[0] * 1.0])
        boxes.sort(key=lambda b: -max(b[3])); W = .2
        while True:
            x = y = h = 0; ok = True; at = []; pad = W * .006
            for m, lo, k, sz, _ in boxes:
                if x + sz[0] + pad > W: x = 0; y += h + pad; h = 0
                if sz[0] > W or y + sz[1] > W: ok = False; break
                at.append((x, y)); x += sz[0] + pad; h = max(h, sz[1])
            if ok: break
            W *= 1.02
        for (m, lo, k, sz, _), a in zip(boxes, at): U[m] = ((U[m] - lo) * k + np.array(a) + pad / 2) / W
        s.tex = W / TW; print(len(F), 'faces', len(boxes), 'islands', 'texel mm', round(s.tex * 1000, 2)); sub = Sub([tuple(int(a) for a in f) for f in F], U, 1); s.bc, s.bP, s.bW, s.bF, s.bU = sub(s.calm), sub(s.P), sub(s.W), sub.F, sub.UV; sub.done(); s.bNc = normals(s.bc, s.bF)
    def raster(s, F, UV, Ds, W, H):
        out = [np.zeros((H, W, D.shape[1]), np.float32) for D in Ds]; on = np.zeros((H, W), bool)
        for q, f in enumerate(F):
            u = UV[q] * A(W, H); u[:, 1] = H - u[:, 1]
            for t in ((0, 1, 2), (0, 2, 3)):
                a, b, d_ = u[list(t)]; x0, y0 = np.floor(np.minimum(np.minimum(a, b), d_) - 2.5).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(a, b), d_) + 2.5).astype(int); x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, W), min(y1, H)
                if x1 <= x0 or y1 <= y0: continue
                X, Y = np.meshgrid(np.arange(x0, x1) + .5, np.arange(y0, y1) + .5); d = (b[0] - a[0]) * (d_[1] - a[1]) - (d_[0] - a[0]) * (b[1] - a[1])
                if abs(d) < 1e-9: continue
                v = ((X - a[0]) * (d_[1] - a[1]) - (d_[0] - a[0]) * (Y - a[1])) / d; w = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; e = 2.2 / math.sqrt(abs(d) + 1e-6); inn = (v >= 0) & (w >= 0) & (v + w <= 1); m = ((v > -e) & (w > -e) & (v + w < 1 + e) & ~on[y0:y1, x0:x1]) | inn
                if not m.any(): continue
                i = [int(f[j]) for j in t]
                for o, D in zip(out, Ds): o[y0:y1, x0:x1][m] = (D[i[0]] * (1 - v - w)[..., None] + D[i[1]] * v[..., None] + D[i[2]] * w[..., None])[m]
                on[y0:y1, x0:x1] |= inn & m
        return out, np.abs(out[0]).sum(-1) > 0
    # ---- how high the skin stands anywhere, in metres, on the body at rest: what is broad goes into the shape, all of it into the picture
    def relief(s, p, n):
        J = s.J; t, up, ang = s.arm(p); sg = np.sign(p[:, 0]); x, y, z = p.T; ax = np.abs(x); trunk = 1 - ss(.0, .05, t); hand = ss(.035, -.01, up); shz = J['upperarm01.L'][0][2]; hip = J['upperleg01.L'][0][2]; bell = lambda v, w: np.exp(-(v / w) ** 2); warp = fbm(p, 9, 3, 2) - .5
        # ribs, running down and round to the front; the arch under them; the breastbone; the spine's knobs
        front = ss(.02, -.05, y); rz = z + .55 * np.maximum(0, .16 - ax) * front * 0 + .42 * ax * front + .20 * (y + .02) * (1 - front) + .012 * warp; pr = rz / .0335 + .25 * (fbm(p, 14, 63, 2) - .5); cage = ss(shz - .36, shz - .30, z + .25 * ax * front) * ss(shz - .05, shz - .10, z) * ss(.028, .055, ax) * trunk; rib = np.sin(pr * 2 * np.pi) - .25 * np.cos(pr * 4 * np.pi); broad = .0021 * cage * rib * (.55 + .9 * fbm(p, 12, 65, 2))
        broad += trunk * (.0030 * bell(ax, .016) * front * ss(shz - .26, shz - .2, z) - .006 * bell(z - shz + .37 + .5 * ax, .05) * front * ss(.13, .05, ax) + .0042 * bell(ax, .014) * (1 - front) * (.5 + .5 * np.sin(z * 2 * np.pi / .034)) - .0030 * bell(ax - .026, .012) * (1 - front))
        # collar bones and the hollows over them
        cz = shz + .012 - .10 * (ax - .10); broad += trunk * front * ss(.012, .03, ax) * ss(.19, .15, ax) * (.0055 * bell(z - cz, .010) - .0060 * bell(z - cz - .026, .014))
        # sinews: drawn long down the limb, or down the trunk, forked and uneven
        lim = np.stack([t * 7, np.cos(ang) * 1.9 + sg * 5, np.sin(ang) * 1.9], 1); tru = np.stack([x * 26 + 6 * warp, y * 26, z * 6], 1); rg = lambda q, k, e: (1 - np.abs(2 * fbm(q, 1., k, 3) - 1)) ** e; a1 = rg(lim, 5, 3.); a2 = rg(tru, 7, 3.); la = ss(.02, .08, t) * (1 - hand); fine = la * .0030 * (a1 - .3) + trunk * .0026 * (a2 - .3)
        a3 = rg(np.stack([t * 26, np.cos(ang) * 4.2 + sg * 3, np.sin(ang) * 4.2], 1), 15, 4.); fine += la * .0011 * a3; fine += (1 - hand) * .0012 * (fbm(p, 95, 31, 3) - .5) * 2
        # veins on the forearm; warts and small blisters in drifts
        fine += la * ss(.30, .12, up) * .0014 * rg(np.stack([t * 11, np.cos(ang) * 2.4, np.sin(ang) * 2.4 + 9], 1), 23, 14.); drift = ss(.46, .66, fbm(p, 13, 41, 3)); c1 = cell(p, 95, 3); c2 = cell(p, 230, 9); wart = np.exp(-(c1 / .34) ** 2) * drift * (1 - hand); blis = np.exp(-(c2 / .36) ** 2) * (1 - .8 * hand) * ss(.35, .6, fbm(p, 24, 51, 2)); fine += .0016 * wart + .0005 * blis
        # hands: a cord from the wrist to each knuckle, the knuckles, creases at every joint, and the skin between gone soft and pleated with water
        crease = np.zeros(len(p)); red = np.zeros(len(p))
        for sd, q in (('.L', 1), ('.R', -1)):
            m = (sg == q) & (up < .06); P = p[m]; h = np.zeros(m.sum()); cr = np.zeros(m.sum()); rd = np.zeros(m.sum()); w = J['wrist' + sd][0]; kk = nrm(J['finger2-1' + sd][0] - J['finger5-1' + sd][0]); d = nrm(J['finger3-1' + sd][0] - w); pn = nrm(np.cross(kk, d)); pn = pn * np.sign(pn[2]); back = ss(-.1, .5, n[m] @ pn)
            for i in range(1, 6):
                js = [J[f'finger{i}-{k}{sd}'][0] for k in (1, 2, 3)] + [J[f'finger{i}-3{sd}'][1]]; seg = [w] + js if i > 1 else js; best = np.full(len(P), 9.)
                for k in range(len(seg) - 1): a, b = seg[k], seg[k + 1]; e = b - a; u = np.clip((P - a) @ e / (e @ e), 0, 1); r = P - a - u[:, None] * e; dist = np.linalg.norm(r, axis=1); side = r @ nrm(np.cross(e, pn)); (h.__iadd__(.0022 * back * np.exp(-(side / .0035) ** 2) * ss(.0, .25, u) * (dist < .03))) if (i > 1 and k == 0) else None
                for k, j in enumerate(js[:3]):
                    fd = nrm(js[k + 1] - j); al = (P - j) @ fd; r = np.linalg.norm(P - j - al[:, None] * fd, axis=1); near = r < .016; h += near * back * .0018 * np.exp(-(al / .008) ** 2) * (1.4 if k == 0 else 1); ln = sum(np.exp(-((al + o + .0012 * np.sin(r * 900)) / .0007) ** 2) for o in (-.0045, -.0022, 0, .0024, .0047)); cr += near * ln * (.6 if k else .35); rd += near * np.exp(-(al / .011) ** 2)
                tip = js[3]; rd += .8 * np.exp(-(np.linalg.norm(P - tip, axis=1) / .013) ** 2)
            plt = rg(np.stack([P @ kk * 190, P @ d * 60, P @ pn * 190], 1), 61, 2.); h += -.0005 * np.clip(cr, 0, 1.2) + .0005 * (plt - .4) + .0004 * (fbm(P, 260, 3, 2) - .5); fine[m] += h * ss(.05, .0, up[m]); crease[m] = np.clip(cr, 0, 1); red[m] = np.clip(rd, 0, 1)
        return broad, fine, dict(t=t, up=up, hand=hand, wart=wart, blis=blis, sinew=np.clip(la * a1 + trunk * a2, 0, 1), crease=crease, red=red, rib=cage * rib, trunk=trunk)
    def skin(s):
        b, f, _ = s.relief(s.bc, s.bNc); Np = normals(s.bP, s.bF); s.bP = s.bP + Np * (b + .55 * f)[:, None]; Np = normals(s.bP, s.bF)
        (pos, nor, npo, _p), on = s.raster(s.bF, s.bU, [s.bc, s.bNc, Np, s.bP], TW, TW); p, n, np_ = pos[on].astype(float), nrm(nor[on].astype(float)), nrm(npo[on].astype(float)); print('  painting', len(p), 'texels', flush=True); b, f, M = s.relief(p, n); hh = np.zeros((TW, TW)); hh[on] = b * .35 + f; up, hand = M['up'], M['hand']
        big = fbm(p, 7, 71, 3); mid = fbm(p, 32, 73, 3); fin = fbm(p, 150, 75, 2); run = fbm(np.stack([p[:, 0] * 60, p[:, 1] * 60, p[:, 2] * 5], 1), 1., 77, 3)
        dark = A(.040, .040, .032) * (1 + .9 * (big - .5) + .7 * (mid - .5) + .5 * (fin - .5))[:, None]; pale_ = ss(.55, .78, run) * .55 + .5 * ss(.35, .8, M['sinew']); dark = dark * (1 + 1.1 * pale_[:, None]) + pale_[:, None] * A(.022, .021, .017); dark *= (1 - .35 * ss(.3, -.6, M['rib']) * M['trunk'])[:, None]
        alg = ss(.10, .75, np_[:, 2]) * ss(.42, .62, mid * .5 + big * .5 + .10 * M['sinew']) * (1 - hand); dark = dark * (1 - .75 * alg[:, None]) + .75 * alg[:, None] * A(.062, .062, .014) * (.6 + .9 * fin)[:, None]
        fl = A(.46, .355, .300) * (1 + .30 * (mid - .5) + .22 * (fin - .5) + .25 * (big - .5))[:, None]; fl = fl * (1 - M['red'][:, None] * A(.05, .30, .30)); bl = ss(.5, .8, fbm(p, 60, 81, 3)); fl = fl * (1 - .16 * bl[:, None] * A(1.3, .7, .35)); fl *= (1 - .55 * M['crease'] ** 1.2 - .22 * M['blis'] * 0)[:, None]; fl *= (1 - .45 * ss(.0, -.0012, f) * hand)[:, None]
        edge = ss(.215, .045, up + .16 * (run - .5) + .12 * (mid - .5) + .05 * M['sinew']); grime = ss(.50, .72, mid + .25 * (fin - .5)) * ss(-.02, .10, up) * .7; k = np.clip(edge * (1 - .75 * grime), 0, 1)[:, None]; col = dark * (1 - k) + fl * k; col *= (1 - .45 * ss(.0, -.0018, f) * (1 - hand) + .35 * ss(.0004, .0022, f) * (1 - hand))[:, None]; col *= (1 - .25 * M['wart'])[:, None]
        ro = .56 + .40 * (mid - .5) + .26 * (fin - .5) - .16 * run + .16 * alg; ro = ro * (1 - k[:, 0]) + (.38 + .2 * (fin - .5)) * k[:, 0]
        # beads of water standing on it
        cd = cell(p, 165, 5); bd = ss(.30, .20, cd) * ss(.5, .62, fbm(p, 20, 91, 2)); hh[on] += .0011 * np.sqrt(np.clip(1 - (cd / .30) ** 2, 0, 1)) * (bd > 0) * bd; ro = ro * (1 - bd) + .06 * bd
        s.pics('skin', on, col, hh, ro, s.tex); s.put('skin', s.bP, s.bF, s.bW, Np, np.ones((len(s.bP), 3)), s.bU)
    def pics(s, name, on, col, hh, ro, tx):
        H, W = on.shape; img = np.full((H, W, 3), .05); img[on] = np.clip(col, .003, 1); rr = np.full((H, W), .45); rr[on] = np.clip(ro, .05, .95); dx = (np.roll(hh, -1, 1) - np.roll(hh, 1, 1)) / (2 * tx); dy = (np.roll(hh, -1, 0) - np.roll(hh, 1, 0)) / (2 * tx); ok = on & np.roll(on, 1, 0) & np.roll(on, -1, 0) & np.roll(on, 1, 1) & np.roll(on, -1, 1); dx[~ok] = dy[~ok] = 0; dx, dy = [np.clip(q, -1.6, 1.6) for q in (dx, dy)]; N = nrm(np.stack([-dx, dy, np.ones_like(dx)], -1)); s.pic(name + '_c', img, srgb=True); s.pic(name + '_n', N * .5 + .5); s.pic(name + '_r', np.stack([np.ones_like(rr), rr, np.zeros_like(rr)], -1), half=True)
    # ---- the head: an egg, blunt above, drawn in to a narrow chin; not one thing on it to look out of
    def egg(s):
        Rh = s.R['head']; o = s.T['head'] + Rh @ A(0, -.030, .082); nu, nv = 72, 54; HH, WX, WY = .182, .104, .124
        def at(u, v):   # u round, v 0 at the crown to 1 at the chin
            th = v * np.pi; cz = np.cos(th); r = np.sin(th) ** .92; low = ss(.15, -1, cz); w = 1 - .40 * low ** 1.25; z = HH * cz * (1 + .16 * low); return np.stack([np.sin(u) * r * WX * w, -np.cos(u) * r * WY * w * (1 + .04 * low) - .030 * low, z], -1)
        U, V = np.meshgrid(np.arange(nu + 1) / nu, np.arange(nv + 1) / nv); P0 = at(U * 2 * np.pi, .004 + V * .992).reshape(-1, 3); ix = lambda j, i: j * (nu + 1) + i; F = np.array([[ix(j, i), ix(j + 1, i), ix(j + 1, i + 1), ix(j, i + 1)] for j in range(nv) for i in range(nu)]); UV = np.stack([U, 1 - V], -1).reshape(-1, 2)[F]
        def rel(p):
            low = ss(.0, -.2, p[:, 2]); lum = .0055 * (fbm(p, 11, 201, 3) - .5) * 2; c1 = cell(p, 130, 13); c2 = cell(p, 290, 17); dr = ss(.36, .60, fbm(p, 17, 203, 3)); rg = (1 - np.abs(2 * fbm(np.stack([p[:, 0] * 30, p[:, 1] * 30, p[:, 2] * 7], 1), 1., 205, 3) - 1)) ** 4; return lum, .0011 * np.exp(-(c1 / .36) ** 2) * dr + .0005 * np.exp(-(c2 / .4) ** 2) + .0016 * low * rg + .0007 * (fbm(p, 120, 207, 3) - .5) * 2, rg, low
        l, f, _, _ = rel(P0); N0 = nrm(P0 / A(WX, WY, HH) ** 2); P1 = P0 + N0 * (l + .5 * f)[:, None]; H, W = TW // 2, TW // 2; (pp,), on = s.raster(F, UV, [P1 + A(0, 0, 9)], W, H); p = pp[on].astype(float) - A(0, 0, 9); l, f, rg, low = rel(p); hh = np.zeros((H, W)); hh[on] = f; b = fbm(p, 9, 211, 3); m = fbm(p, 45, 213, 3); fi = fbm(p, 170, 215, 2)
        col = A(.050, .042, .036) * (1 + 1.0 * (b - .5) + .7 * (m - .5) + .5 * (fi - .5))[:, None]; col = col * (1 - .35 * low * rg)[:, None]; col *= (1 + .5 * ss(.0002, .0012, f))[:, None]; gr = ss(.55, .75, m * .6 + b * .4) * ss(.02, .15, p[:, 2]); col = col * (1 - .5 * gr[:, None]) + .5 * gr[:, None] * A(.05, .05, .014); ro = .50 + .35 * (m - .5) + .22 * (fi - .5); cd = cell(p, 150, 25); bd = ss(.33, .24, cd) * ss(.44, .56, fbm(p, 16, 221, 2)); hh[on] += .0014 * np.sqrt(np.clip(1 - (cd / .33) ** 2, 0, 1)) * bd; ro = ro * (1 - bd) + .05 * bd
        s.pics('egg', on, col, hh, ro, 2 * np.pi * .11 / W); P = o + P1 @ Rh.T; Wt = np.zeros((len(P), len(s.names))); Wt[:, s.names.index('head')] = 1; N = nrm(N0 @ Rh.T); s.put('egg', P, F, Wt, normals(P, F) * .0 + N, np.ones((len(P), 3)), UV); s.eggc = o; s.eggR = Rh; s.eggP, s.eggF = P, F
    # ---- weed that lies on them, and the places the long strands hang from
    def weed(s):
        rng = s.rng; V = [tuple(q) for q in s.bP] + [tuple(q) for q in s.eggP]; F = [tuple(int(i) for i in f) for f in s.bF] + [tuple(int(i) + len(s.bP) for i in f) for f in s.eggF]; bv = BVHTree.FromPolygons(V, F); Wa = np.concatenate([s.bW, np.eye(len(s.names))[[s.names.index('head')] * len(s.eggP)]]); Pa = np.array(V); Na = np.concatenate([normals(s.bP, s.bF), nrm(s.eggP - s.eggc)]); t, up, _ = s.arm(s.bc); t = np.concatenate([t, np.full(len(s.eggP), -2.)]); up = np.concatenate([up, np.full(len(s.eggP), 9.)]); from mathutils.kdtree import KDTree; kd = KDTree(len(Pa)); [kd.insert(Vector(q), i) for i, q in enumerate(Pa)]; kd.balance()
        shz = s.T['upperarm01.L'][2]; s.water = shz - .40; egg = t < -1; top = s.eggc[2]
        # how likely a strand is to start from each place: the crown and back of the head, the shoulders and collar, the arms' upper sides, less towards the wrist
        lie = np.where(egg, 1.1 * ss(top + .02, top + .14, Pa[:, 2]) * ss(-.25, .35, (Pa[:, 1] - s.eggc[1]) / .12 + .4 * Na[:, 2]), ss(.05, .75, Na[:, 2] + .15) * np.where(t > 0, ss(.03, .12, up), 1.) * ss(s.water + .12, shz - .06, np.where(t > 0, 9, Pa[:, 2]))); lie *= .35 + 1.1 * ss(.4, .65, fbm(Pa, 11, 301, 2)); area = np.zeros(len(Pa)); FF = np.array(F); a = np.linalg.norm(np.cross(Pa[FF[:, 2]] - Pa[FF[:, 0]], Pa[FF[:, 3]] - Pa[FF[:, 1]]), axis=1) / 2; [np.add.at(area, FF[:, k], a / 4) for k in range(4)]
        pr = lie * area; pr /= pr.sum(); n = 300 if FAST else 900; P, FQ, W, C, UV = [], [], [], [], []
        for q in rng.choice(len(Pa), n, p=pr):
            p = Pa[q].copy(); nn = Na[q]; d = nrm(rng.normal(0, 1, 3)); L = rng.uniform(.06, .26) * (1.25 if egg[q] else 1); m = 11; w = rng.uniform(.0007, .0026) * (1.5 if rng.random() < .12 else 1); rows = []; hue = rng.random(); co = A(.105, .092, .018) * (1 - hue) + A(.050, .056, .014) * hue; co = co * rng.uniform(.6, 1.35)
            for k in range(m + 1):
                g = A(0, 0, -1) - nn * (-nn[2]); d = nrm(.72 * d + .55 * g + .22 * rng.normal(0, 1, 3)); d = nrm(d - nn * (d @ nn)); h = bv.find_nearest(Vector(p))
                if h[0] is None: break
                nn = nrm(np.array(h[1])); nn = nn if nn @ (p - np.array(h[0]) + nn * 1e-4) >= 0 or k == 0 else -nn; i = kd.find(h[0])[1]; nn = Na[i]; p = np.array(h[0]); sd = np.cross(d, nn); u = k / m; ww = w * (1 - .75 * u ** 2) * (1 + .35 * math.sin(k * 1.9 + q)); lift = .0018 + .0022 * rng.random(); rows.append((p + nn * lift, sd, nn, ww, Wa[i], u)); p = p + d * L / m
            if len(rows) < 5: continue
            o = len(P)
            for c_, sd, nn, ww, wt, u in rows:
                for e in (-1, 0, 1): P.append(c_ + sd * e * ww + nn * (.0016 * (1 - abs(e)) - .0012 * abs(e))); W.append(wt); C.append(co * (.55 + .6 * u + .25 * (1 - abs(e)))); UV.append((e * .5 + .5, u))
            for k in range(len(rows) - 1):
                for e in (0, 1): a = o + k * 3 + e; FQ.append([a, a + 1, a + 4, a + 3])
        P, FQ, W, C, UV = np.array(P), np.array(FQ), np.array(W), np.array(C), np.array(UV); N = normals(P, FQ); s.put('weed', P, FQ, W, N, C, UV[FQ])
        # roots of the hanging ones: name of the bone, the place from its joint, which way is out, how long, and a dice throw that says which of the four wear it
        R = []; under = np.where(egg, lie * 1.35, np.where(t > 0, ss(.02, .10, up) * ss(-.9, .3, Na[:, 2]) * (.5 + .9 * ss(.40, .08, up)), lie * .85)); pr = under * area; pr /= pr.sum(); pts = []; tries = 0
        while len(pts) < 230 and tries < 6000:
            tries += 1; q = rng.choice(len(Pa), p=pr); p = Pa[q]
            if any(np.linalg.norm(p - r) < .011 for r in pts): continue
            pts.append(p); b = int(np.argmax(Wa[q])); j = s.T[s.names[b]]; v = p - j; g = lambda a: [round(float(a[0]), 4), round(float(a[2]), 4), round(float(-a[1]), 4)]; kind = 'h' if egg[q] else 'a' if t[q] > .02 else 's'; L = {'h': rng.uniform(.16, .46), 'a': rng.uniform(.10, .30), 's': rng.uniform(.10, .34)}[kind]; R.append([s.names[b], g(v), g(Na[q]), round(float(L), 3), round(float(rng.random()), 3), kind])
        s.roots = R; print('roots', len(R), {k: sum(r[5] == k for r in R) for k in 'has'})
    def shade(s): c.Man.shade(s)
    def write(s):
        s.runs = s.T['head'] * 0 + s.J['head'][0]; c.Man.write(s); f = os.path.join(c.OUT, 'drummer.json'); j = json.load(open(f)); g = lambda p: [float(p[0]), float(p[2]), float(-p[1])]; j['water'] = float(s.water); j['roots'] = s.roots; j['egg'] = g(s.eggc); j['palm'] = {}
        for sd in ('.L', '.R'): w = s.T['wrist' + sd]; k = nrm(s.T['finger2-1' + sd] - s.T['finger5-1' + sd]); d = nrm(s.T['finger3-1' + sd] - w); n = nrm(np.cross(k, d)); n = n * np.sign(n[2]); j['palm'][sd[1]] = dict(d=g(d), up=g(n))
        j['tips'] = {f'{i}{sd[1]}': g(s.T[f'finger{i}-3{sd}'] + s.R[f'finger{i}-3{sd}'] @ (s.J[f'finger{i}-3{sd}'][1] - s.J[f'finger{i}-3{sd}'][0])) for i in range(1, 6) for sd in ('.L', '.R')}; json.dump(j, open(f, 'w')); print('water at', round(s.water, 3), 'shoulders', round(s.T['upperarm01.L'][2], 3), 'egg', s.eggc.round(3), 'wrist', s.T['wrist.L'].round(3))
if __name__ == '__main__':
    t0 = time.time(); m = Drummer('drummer')
    for step in ('cut', 'skin', 'egg', 'weed', 'shade', 'write'): getattr(m, step)(); print(step, round(time.time() - t0, 1), 's', flush=True)
    if os.environ.get('KEEP'): import pickle; pickle.dump((m.prims, m.bones, m.names), open(os.path.join(c.OUT, 'drummer.pkl'), 'wb'))
