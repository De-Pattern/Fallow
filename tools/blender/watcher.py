# The woman of the Numb (docs/north/FOREST.md): far off, always watching, half behind a trunk. Grown from the same base as the people at the doors (mh.py, callers.py): thin, her hair down past the shoulder
# blades, bare feet, and a long pale dress: an opaque shift to the calf, over it a veil of thin open weave with sleeves, and over that a shorter torn one. All three are let fall on her as cloth.
# Her clips are made here too, in place: stand, peek, hold (the end of peek, going on), back, run. In the run a foot on the ground goes back under her at exactly V metres a second. The dress hangs on
# sixteen strings of bones and the hair on nine; how they swing is worked out for every clip (the dress: a string from the waist over whatever of the legs stands in its way and down from there, late and shaken by the air; the hair: particles on threads).
#   FALLOW_MH=<folder> python tools/blender/watcher.py <out folder>        then: node tools/watcher-pack.mjs <out folder>        SHOT=1: also grey pictures of the body and of moments of the clips
import sys, os, math, json, time, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT_ = sys.argv[1]; sys.argv = [sys.argv[0], OUT_, 'none']
import numpy as np, bpy, callers as c
from callers import A, nrm, fbm, noise, cell, ss, turn, onto, normals, Sub, rim, mesh, smooth
from mathutils import Vector
from mathutils.bvhtree import BVHTree
FAST = c.FAST; TAU = 2 * math.pi
def trunk_(s, Pc):   # 1 on her body, 0 on an arm
    a, e = s.J['upperarm01.L'][0], s.J['lowerarm01.L'][0]; pm = np.abs(Pc) * A(1, 0, 0) + Pc * A(0, 1, 1); d = nrm(e - a); t = (pm - a) @ d; return np.maximum(ss(.058, .085, np.linalg.norm(pm - a - np.clip(t, 0, 1)[:, None] * d, axis=1)), ss(.03, .0, t))
def browline(e, sg, t): return e[0] + sg * (-.016 + .044 * t), e[2] + .0200 + .0058 * np.sin(np.minimum(t / .66, 1) * 1.57) - .0095 * np.maximum(0, t - .66) / .34
def face(s, p, n, col, ht, ro, q):   # cold: pale, but with blood and veins under it: red at the nose, the ears, the lids and in patches on the cheeks, blue at the temples, under the eyes and along the jaw
    g = q['g']; front = q['front']; ec = q['ec']; nose = q['nose']; grey = col.mean(1, keepdims=True); col = grey * .36 * A(1.0, .985, .98) + col * .64; col *= (1 + .30 * q['bl'] + .16 * q['bl2'])[:, None]; pat = fbm(p, 55, 91, 4); red = .55 * g(nose, (.014, .024, .012)); blue = np.zeros(len(p))
    for k, sg in (('L', 1), ('R', -1)):
        e = ec[k]; d = (p - e) / A(.026, .03, .020); r = np.linalg.norm(d, axis=1); h = np.exp(-((r - .80) / .62) ** 2) * front; col *= 1 - h[:, None] * A(.08, .105, .06); low = np.exp(-(((p[:, 0] - e[0]) / .017) ** 2 + ((p[:, 2] - e[2] + .017) / .008) ** 2)) * front; blue += .4 * low; lid = np.exp(-((np.linalg.norm(p - e, axis=1) - .0165) / .0026) ** 2) * front; red += .5 * lid; red += .62 * g(e + A(sg * .016, -.004, -.040), (.021, .03, .015)) * (.5 + pat); red += .45 * ss(.064, .074, p[:, 0] * sg) * ss(.05, .03, np.abs(p[:, 2] - e[2] + .02)) * (p[:, 1] > e[1] + .05); blue += .5 * g(e + A(sg * .036, .035, .022), (.018, .04, .020))
        # under the brow's hairs, their own shade: soft, and thinner to both ends
        x, z = p[:, 0], p[:, 2]; t = (sg * (x - e[0]) + .016) / .044; _, zb = browline(e, sg, np.clip(t, 0, 1)); w = .0034 * (1 - .6 * np.clip(t, 0, 1) ** 1.5); st = fbm(np.stack([x * 260 + sg * z * 300, z * 90, 0 * x], 1), 1., 13, 2); br = np.exp(-((z - zb) / w) ** 2) * ss(-.04, .16, t) * ss(1.04, .62, t) * front; col *= 1 - (br * (.22 + .34 * st))[:, None] * A(.9, .95, 1.)
    red += .30 * g(A(0, nose[1], q['m0'][2] - .030), (.018, .03, .010)); red += .30 * ss(.52, .72, pat) * front; red = np.clip(red, 0, 1.2) * (.65 + .7 * fbm(p, 150, 92, 3)); blue += .55 * ss(.50, .30, fbm(p, 24, 95, 3)); col *= 1 + red[:, None] * A(.12, -.24, -.17); col *= 1 - np.clip(blue, 0, 1.2)[:, None] * A(.24, .13, .03)
    vn = np.abs(fbm(p, 40, 71, 3) - .5); vd = np.exp(-(vn / .026) ** 2) * ss(.40, .60, fbm(p, 15, 72, 2)); col *= 1 - .085 * vd[:, None] * A(1.2, .7, .25)
    for f_, k_, a_ in ((980, 41, 1.15e-4), (560, 42, .75e-4)): po = cell(p, f_, k_); pit = np.exp(-(po / .27) ** 2) * front * (1 - q['lip']); ht = ht - a_ * pit; col *= 1 - (.10 * pit)[:, None]
    ht = ht + 5e-5 * (fbm(p, 330, 43, 3) - .5) * front; lp = q['lip'][:, None]; col = col * (1 - .55 * lp) + .55 * lp * A(.44, .310, .290); up = ss(-15, 3, s.scalp(p) + 7 * (fbm(p, 1100, 17, 2) - .5) + 5 * (noise(p, 160, 18) - .5)) * .86
    return col * (1 - up[:, None]) + up[:, None] * A(.034, .028, .025), ht, np.clip(ro + .02 - .10 * np.clip(red, 0, 1), 0, 1)
MIX = {'macrodetails/caucasian-female-young': .74, 'macrodetails/caucasian-female-old': .26, 'head/head-fat-decr': .5, 'head/head-oval': .5, 'cheek/*-cheek-bones-incr': .45, 'cheek/*-cheek-volume-decr': .75, 'nose/nose-scale-horiz-decr': .45, 'nose/nose-scale-vert-incr': .15, 'mouth/mouth-scale-horiz-decr': .2, 'mouth/mouth-angles-down': .25, 'eyes/*-eye-scale-incr': .15, 'neck/neck-scale-vert-incr': .6, 'neck/neck-scale-horiz-decr': .5, 'chin/chin-width-decr': .3}
MIX = {k: v for k, v in MIX.items() if all(os.path.exists(os.path.join(c.mh.T, x + '.target')) or print('no shape', x) for x in ([k.replace('*', 'l', 1), k.replace('*', 'r', 1)] if '*' in k else [k]))}
c.WAYS['watcher'] = dict(mix=MIX, seed=47, tone=(.52, .420, .370), glove=(.4, .4, .4), cuff=.02, r=((-.25, .01, -.96), (-.13, -.16, -.97)), l=((.25, .01, -.96), (.13, -.16, -.97)), hair='long', sex=0, leg=1.04, hip=.02, iris=(.105, .118, .125), brow=(.022, .018, .016), face=face)
_home = c.home; c.home = lambda b: 'toe1-1' + b[-2:] if b.startswith('toe') else _home(b)
for k in list(c.MORPH):
    if k != 'blink': del c.MORPH[k]
NC, NR, NH, NK = 16, 8, 9, 5; V, T = 3.9, .62   # strings of the dress and bones in each; the same for the hair; the run: metres a second, seconds for two steps
sk = lambda i, r: f'sk{i % NC:02d}_{r}'; hk = lambda i, r: f'hr{i}_{r}'
def frame(d, side): d = nrm(np.asarray(d, float)); x = nrm(side - d * np.sum(side * d, -1, keepdims=True)); return np.stack([x, np.cross(d, x), d], -1)
class Watcher(c.Man):
    def tall(s, w):   # and thinner than the base has it: arms, trunk, the chest nearly flat
        super().tall(w); p = s.calm; t, up, _ = s.arm(p); J = s.J; hz, nz = J['root'][0][2], J['neck01'][0][2]; B = c.mh.weights(); br = np.zeros(len(p))
        for b in ('breast.L', 'breast.R'): l = np.array(B[b]); br[l[:, 0].astype(int)] += l[:, 1]
        k = ss(hz - .25, hz, p[:, 2]) * ss(nz - .01, nz - .10, p[:, 2]) * (1 - ss(-.01, .06, t)); my = J['spine03'][0][1]; q = p.copy(); q[:, 0] *= 1 - .085 * k; q[:, 1] = my + (q[:, 1] - my) * (1 - .10 * k); q[:, 1] += .030 * np.clip(br, 0, 1)
        for sd, sg in (('.L', 1), ('.R', -1)):
            a, e, r = J['upperarm01' + sd][0], J['lowerarm01' + sd][0], J['wrist' + sd][0]; d1, d2 = nrm(e - a), nrm(r - e); L1 = np.linalg.norm(e - a); m = (t > .04) & (np.sign(p[:, 0]) == sg); lo = t[m] > L1; ax = np.where(lo[:, None], e + (t[m] - L1)[:, None] * d2, a + t[m][:, None] * d1); q[m] += (ax - p[m]) * (.15 * ss(.04, .12, t[m]) * ss(-.01, .05, up[m]))[:, None]
        s.calm = q
    def paint(s):
        if os.environ.get('KEEPSKIN') and os.path.exists(os.path.join(c.OUT, 'watcher_skin_r.png')): return
        super().paint()
    # the brows again: many, fine and short, sparse at both ends
    def lashes(s):
        super().lashes(); s.prims.pop(); rng = s.rng; ids = np.where(s.hW[:, s.names.index('head')] > .9)[0]; paths, outs, mi, wide = [], [], [], []; bv = BVHTree.FromPolygons([tuple(q) for q in s.hc], [tuple(map(int, f)) for f in s.hF])
        for sd, sg in (('L', 1), ('R', -1)):
            e = s.eyec[sd]
            for _ in range(400):
                t = rng.beta(1.35, 1.6); x, zb = browline(e, sg, t); z = zb + rng.normal(0, .5) * .0036 * (1 - .62 * t ** 1.5); hit = bv.ray_cast(Vector((x, e[1] - .08, z)), Vector((0, 1, 0)))
                if hit[0] is None: continue
                o, nn = np.array(hit[0]), np.array(hit[1]); nn = nn if nn[1] < 0 else -nn; over = np.sign(z - zb); dr = nrm(A(sg * (.45 + .9 * t), 0, .75 * (1 - t) ** 1.6 - .05 - .28 * over + rng.normal(0, .10))); dr = nrm(dr - nn * (dr @ nn)); L = rng.uniform(.0038, .0072) * (1 - .3 * t); u = np.linspace(0, 1, 4)[:, None]; path = o - nn * .0002 + dr * L * u + nn * (.0002 + .0006 * np.sin(u * 2.6)); paths.append((path - s.J['head'][0]) @ s.hR.T + s.T['head']); outs.append(s.hR @ nn); mi.append(ids[np.argmin(((s.hc[ids] - o) ** 2).sum(1))]); wide.append(rng.uniform(.00012, .00021))
        n = len(paths); w = np.zeros((n, len(s.names))); w[:, s.names.index('head')] = 1; s.blades('lash', np.array(paths), np.array(outs), np.array(wide), w, {k: d[mi] for k, d in s.hM.items()}, np.tile(A(.105, .084, .072), (n, 1)) * rng.uniform(.6, 1.5, (n, 1)))
    # ---- hands and feet: her own skin, their picture laid out side by side
    def flesh(s):
        t, up, _ = s.arm(s.calm); F, U = [], []; pm = np.abs(s.calm) * A(1, 0, 0) + s.calm * A(0, 1, 1); a, e, w = (s.J[k + '.L'][0] for k in ('upperarm01', 'lowerarm01', 'wrist')); seg = lambda a, b: np.linalg.norm(pm - a - np.clip((pm - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1)[:, None] * (b - a), axis=1); off = np.minimum(seg(a, e), seg(e, w))   # how far from the bones of the arm: her side lies near an arm that hangs, and is not wanted here
        for f in s.g['body']:
            i = [a for a, _ in f]
            if s.calm[i][:, 2].mean() < .74 and abs(s.calm[i][:, 0].mean()) < .32 or up[i].mean() < .19 or up[i].mean() < .45 and off[i].max() < .066: F.append(i); U.append([s.vt[k] for _, k in f])
        F, U = np.array(F), np.array(U); key = np.round(U.reshape(-1, 2) * 1e5).astype(int); _, inv = np.unique(np.concatenate([F.reshape(-1, 1), key], 1), axis=0, return_inverse=True); inv = inv.reshape(-1, 4); par = np.arange(inv.max() + 1)
        def find(a):
            while par[a] != a: par[a] = par[par[a]]; a = par[a]
            return a
        for f in inv:
            r = find(f[0])
            for k in f[1:]: par[find(k)] = r
        isl = np.array([find(f[0]) for f in inv]); boxes = []
        for i in np.unique(isl):
            m = isl == i; u = U[m].reshape(-1, 2); P = s.calm[F[m]]; ar3 = np.linalg.norm(np.cross(P[:, 2] - P[:, 0], P[:, 3] - P[:, 1]), axis=1).sum() / 2; d = U[m]; ar2 = np.abs((d[:, 2, 0] - d[:, 0, 0]) * (d[:, 3, 1] - d[:, 1, 1]) - (d[:, 2, 1] - d[:, 0, 1]) * (d[:, 3, 0] - d[:, 1, 0])).sum() / 2; k = math.sqrt(ar3 / max(ar2, 1e-9)) * (1.6 if up[F[m]].mean() < .1 else .42 if P[..., 2].mean() > .2 and up[F[m]].mean() > 1 else 1); lo = u.min(0); boxes.append([m, lo, k, (u.max(0) - lo) * k])
        print('  islands', [(int(b[0].sum()), b[3].round(3).tolist(), round(b[2], 2)) for b in boxes]); boxes.sort(key=lambda b: -b[3][1]); W = .1
        while True:
            x = y = h = 0; ok = True; at = []; pad = W * .008
            for m, lo, k, sz in boxes:
                if x + sz[0] + pad > W: x = 0; y += h + pad; h = 0
                if sz[0] > W or y + sz[1] > W: ok = False; break
                at.append((x, y)); x += sz[0] + pad; h = max(h, sz[1])
            if ok: break
            W *= 1.03
        for (m, lo, k, sz), a in zip(boxes, at): U[m] = ((U[m] - lo) * k + np.array(a) + pad / 2) / W
        sub = Sub([tuple(int(a) for a in f) for f in F], U, 1); Pc, P, w = sub(s.calm), sub(s.P), sub(s.W); F, UV = sub.F, sub.UV; sub.done(); S = 512 if FAST else 2048; Nc = normals(Pc, F); s.kind, kd = np.zeros(len(F), int), s.kind; hold = s.hF, s.hUV, s.hc, s.hNc; s.hF, s.hUV, s.hc, s.hNc = F, UV, Pc, Nc; pos, nor, on = s.raster(S, S); s.hF, s.hUV, s.hc, s.hNc = hold; s.kind = kd
        p, n = pos[on], nrm(nor[on]); col = np.tile(A(.40, .365, .350), (len(p), 1)); bl = fbm(p, 40, 3, 4) - .5; col *= (1 + .5 * bl)[:, None]; ht = 1.6e-4 * (fbm(p, 230, 5, 2) - .5) - 1.2e-4 * np.exp(-(cell(p, 620, 7) / .3) ** 2); cold = np.zeros(len(p)); nail = np.zeros(len(p))
        for sd in ('.L', '.R'):
            k = nrm(s.J['finger2-1' + sd][0] - s.J['finger5-1' + sd][0]); d = nrm(s.J['finger3-1' + sd][0] - s.J['wrist' + sd][0]); pn = nrm(np.cross(k, d)); pal = pn * np.sign(pn @ (s.J['finger1-2' + sd][0] - s.J['finger3-1' + sd][0]))
            for i in range(1, 6):
                for j in (1, 2, 3):
                    a, b, _ = s.J[f'finger{i}-{j}{sd}']; L = np.linalg.norm(b - a); q = p - a; al = q @ nrm(b - a); r = np.linalg.norm(q - al[:, None] * nrm(b - a), axis=1); nr = r < .016; back = ss(.0, .5, n @ -pal)
                    kn = np.exp(-(al / .008) ** 2) * nr; cold = np.maximum(cold, kn * .8); ht -= kn * back * 2.6e-4 * (.5 + .5 * np.sin(al * 5200 + 4 * noise(p, 300, 8))) ** 2
                    if j == 3: u = al / L; m = nr * ss(.42, .50, u) * ss(1.06, .98, u) * ss(.55, .75, n @ -pal) if i > 1 else nr * ss(.42, .50, u) * ss(1.06, .98, u) * ss(.5, .72, n @ nrm(np.cross(nrm(b - a), k)) * np.sign(np.cross(nrm(b - a), k) @ -d + 1e-9)); nail = np.maximum(nail, m); cold = np.maximum(cold, nr * ss(.2, .9, u) * .8)
            f = s.J['foot' + sd]; cold = np.maximum(cold, (p[:, 2] < .05) * ss(-.09, -.16, p[:, 1] - f[0][1]) * .8)
        vein = np.exp(-(np.abs(fbm(p, 26, 61, 2) - .5) / .022) ** 2) * (1 - nail); ht += vein * 1.5e-4; col *= 1 - .16 * vein[:, None] * A(1.2, .8, .5); col *= 1 - np.clip(cold * (.6 + 1.2 * (bl + .5)), 0, 1)[:, None] * A(.10, .30, .22); soil = ss(.45, .75, fbm(p, 30, 19, 3)) * ss(.10, .0, p[:, 2]); col *= 1 - .45 * soil[:, None]; col = col * (1 - .7 * nail[:, None]) + .7 * nail[:, None] * A(.36, .33, .36); ht = ht * (1 - nail) + nail * 2e-4
        img = np.tile(A(.36, .33, .32), (S, S, 1)); img[on] = np.clip(col, .004, 1); hh = np.zeros((S, S)); hh[on] = ht; rr = np.full((S, S), .6); rr[on] = .58 - .28 * nail + .1 * bl; tx = W / S; dx = (np.roll(hh, -1, 1) - np.roll(hh, 1, 1)) / (2 * tx); dy = (np.roll(hh, -1, 0) - np.roll(hh, 1, 0)) / (2 * tx); ok = on & np.roll(on, 1, 0) & np.roll(on, -1, 0) & np.roll(on, 1, 1) & np.roll(on, -1, 1); dx[~ok] = dy[~ok] = 0
        s.pic('flesh_c', img, srgb=True); s.pic('flesh_n', nrm(np.stack([-dx, dy, np.ones_like(dx)], -1)) * .5 + .5); s.pic('flesh_r', np.stack([np.ones_like(rr), rr, np.zeros_like(rr)], -1), half=True); s.put('flesh', P, F, w, None, np.ones((len(P), 3)), UV); print('  hands and feet: a dot is', round(tx * 1000, 2), 'mm')
    # ---- the dress
    def pieces(s):
        J = s.J; s.zw = J['spine04'][0][2] + .035; s.cloths = []; lin = A(.400, .395, .375); vl = A(.720, .725, .695); fr = 14 if FAST else 48; nz = J['neck01'][0][2]; hole = lambda q: q[2] > nz - .046 + .20 * max(0, q[1] - J['neck01'][0][1]) + .30 * max(0, abs(q[0]) - .055) - .10 * max(0, q[0])
        def bare(q):   # the shift ends high on the arm: only what lies close round the arm's own bone is left out, never her side
            a, e = J['upperarm01.L'][0] * A(np.sign(q[0]), 1, 1), J['lowerarm01.L'][0] * A(np.sign(q[0]), 1, 1); d = nrm(e - a); t = (q - a) @ d; return t > .115 and np.linalg.norm(q - a - d * min(t, np.linalg.norm(e - a))) < .062
        def bodice(mat, cut, off, sleeve, shrink, bend, amp, tint, seed):
            Pc, P, W, F = s.garment(s.zw - .035, 9, cut, 1, hole=hole if mat == 'veil' else lambda q: hole(q) or bare(q)); P, Pc = c.even(F, P, Pc); N = normals(P, F); t, up, _ = s.arm(Pc); P = P + N * (off + sleeve * ss(.02, .30, t))[:, None]; edge = np.ones(len(P))
            if mat == 'veil':
                cnt = {}; [cnt.__setitem__(tuple(sorted((int(f[i]), int(f[(i + 1) % 4])))), cnt.get(tuple(sorted((int(f[i]), int(f[(i + 1) % 4])))), 0) + 1) for f in F for i in range(4)]; RR = 7
                for sd, sg in (('.L', 1), ('.R', -1)):
                    ed = [(int(f[i]), int(f[(i + 1) % 4])) for f in F for i in range(4) if cnt.get(tuple(sorted((int(f[i]), int(f[(i + 1) % 4])))), 0) == 1 and t[f[i]] > .1 and t[f[(i + 1) % 4]] > .1 and np.sign(Pc[f[i], 0]) == sg]; lp = sorted({a for e in ed for a in e}); dd, dc = nrm(s.T['wrist' + sd] - s.T['lowerarm01' + sd]), nrm(s.J['wrist' + sd][0] - s.J['lowerarm01' + sd][0]); far = np.mean([(s.T['wrist' + sd] - P[a]) @ dd for a in lp]) + .045; mid = P[lp].mean(0); rd = P[lp] - mid; rd = nrm(rd - (rd @ dd)[:, None] * dd); prev = {a: a for a in lp}; rag = np.array([1 + .16 * math.sin(k * .9 + sg) + .10 * math.sin(k * 2.7) for k in range(len(lp))]); th = np.arctan2(rd @ nrm(np.cross(dd, A(0, 1, 0))), rd @ A(0, 1, 0)); rag = 1 + .13 * np.sin(th * 2 + sg) + .07 * np.sin(th * 7 + 1); print('   sleeve goes on', round(far, 3), 'm from', len(lp), 'points')
                    mk = np.where((t > .1) & (np.sign(Pc[:len(t), 0]) == sg))[0]; edge[mk] = np.clip((np.mean([up[a] for a in lp]) * -1 + up[mk] + far) / .5, 0, 1)
                    for r in range(1, RR + 1):
                        u = r / RR; b = len(P); cur = {a: b + k for k, a in enumerate(lp)}; P = np.concatenate([P, P[lp] + dd * (far * u * rag)[:, None] + rd * (.022 * u)]); Pc = np.concatenate([Pc, Pc[lp] + dc * (far * u * rag)[:, None]]); W = np.concatenate([W, W[lp]]); F = np.concatenate([F, np.array([(y, x, cur[x], cur[y]) if False else (prev[y], prev[x], cur[x], cur[y]) for x, y in ed])]); edge = np.concatenate([edge, np.clip(far * (1 - u) * rag / .5, 0, 1)]); prev = cur
            t, up, _ = s.arm(Pc); B = rim(F); pin = [(int(i), 1.) for i in B if t[i] < .05 or Pc[i, 2] > nz - .14 and up[i] > 1] + [(int(i), .5) for i in B if t[i] > .09 and mat == 'under']; sh = np.where((Pc[:, 2] > J['upperarm01.L'][0][2] - .015) & (np.abs(Pc[:, 0]) < .15))[0]; seen = {i for i, _ in pin}; pin += [(int(i), .15) for i in sh if int(i) not in seen]
            o = mesh(mat, P, F); Q = c.cloth(o, pin, s.body, fr, bend=bend, mass=.12, gap=.003, stiff=12, shrink=shrink, fr=8); Q = smooth(Q, F, 1, .4); bpy.data.objects.remove(o); s.solidify(mat + 'b', Q, [f for f in F if s.arm(Pc[f])[0].max() < .03])
            if not FAST: F, Q, Pc, W, edge = s.finer(F, Q, Pc, W, edge); Q = Q + normals(Q, F) * (.0016 * (fbm(Pc * A(1, 1, .5), 60, seed, 3) - .5) * 2)[:, None]; t, up, _ = s.arm(Pc)
            a_, _ = J['upperarm01.L'][0], 0; fl = trunk_(s, Pc) * ss(.05, -.02, Pc[:, 1]) * ss(s.zw + .03, s.zw + .10, Pc[:, 2]) * ss(a_[2] + .02, a_[2] - .04, Pc[:, 2]); Q = Q + (smooth(Q, F, 170 if not FAST else 40, .6) + normals(Q, F) * .007 - Q) * fl[:, None]   # loose over her front: nothing of her shows through it
            # drawn in folds at the waist and under the arms, the same in both layers so that they still lie on each other
            t, up, ang = s.arm(Pc); C2, rd, av = s.crease(Q, F, Pc); z, ax = Pc[:, 2], np.abs(Pc[:, 0]); body = 1 - ss(-.01, .05, t); az = np.arctan2(Pc[:, 0], -(Pc[:, 1] - s.T['spine04'][1])); rid = lambda q, k: (1 - np.abs(2 * fbm(q, 1., k, 2) - 1)) ** 1.8; bust = ss(-.04, -.075, Pc[:, 1]) * ss(s.zw + .07, s.zw + .12, z) * trunk_(s, Pc); r4 = rid(np.stack([Pc[:, 0] * 34 + 1.2 * np.sin(z * 9), z * 1.6, 0 * z], 1), 84); hz_ = np.exp(-((z - s.zw - .060) / .042) ** 2) * ss(.012, .035, z - s.zw); pit = np.exp(-((z - s.J['upperarm01.L'][0][2] + .075) / .065) ** 2) * ss(.055, .12, ax); r1 = rid(np.stack([np.sin(az) * 7, np.cos(az) * 7, (z - s.zw) * 40 + 1.1 * np.sin(az * 5)], 1), 81); r2 = rid(np.stack([(ax * .75 + z * .66) * 46, (z * .75 - ax * .66) * 8, np.sign(Pc[:, 0]) * 3.], 1), 82); r3 = rid(np.stack([np.sin(az) * 16, np.cos(az) * 16, z * 5], 1), 83); f_ = body * (.0075 * hz_ * (r1 - .3) + .0065 * pit * (1 - bust) * (r2 - .3) + .0042 * ss(.17, .05, z - s.zw) * ss(.012, .035, z - s.zw) * (r3 - .3)); Q = Q + (.95 * (1 - bust))[:, None] * (C2 - Q) + normals(Q, F) * (1.7 * f_ + .0060 * bust * r4)[:, None]   # (over her front only long folds that hang from the neck)
            if mat == 'veil':   # it lies over the shift everywhere, and never lets it through
                uQ, uF = s.up[0], s.up[1]; bv = BVHTree.FromPolygons([tuple(q) for q in uQ], [tuple(map(int, f)) for f in uF])
                for _ in range(3):
                    mv = np.zeros_like(Q)
                    for i in np.where(trunk_(s, Pc) > .3)[0]:
                        h_ = bv.find_nearest(Vector(Q[i]), .05)
                        if h_[0] is None: continue
                        nn = np.array(h_[1]); dd = (Q[i] - np.array(h_[0])) @ nn
                        if dd < .005: mv[i] = nn * (.0055 - dd)
                    Q = Q + mv
            col = s.dye(Pc, tint, seed); s.cloths.append([mat, Q, F, W, s.clothuv(Pc, F, 25.), col, edge]); s.bod = getattr(s, 'bod', {}); s.bod[id(s.cloths[-1])] = s.arm(Pc)[0]; s.upW = W; return Q, F, Pc
        # a skirt: a straight piece of cloth gathered on to the waist, w metres round, its foot torn; slits cut into it before it is let fall
        def skirt(mat, top, w, hem, cols, rows, flare, slits, bend, amp, tint, seed, skew=0.):
            rng = np.random.default_rng(seed); zt = s.zw + .012; a = np.arange(cols) / cols * TAU; ring = s.hoop(zt, cols, top); L = zt - hem; i, j = np.meshgrid(np.arange(rows + 1), np.arange(cols), indexing='ij'); u = i / rows; wav = (np.sin(a[j] * 31 + 2.2 * np.sin(a[j] * 3 + seed)) + .7 * np.sin(a[j] * 53 + 3 * np.sin(a[j] * 2 + seed))) if mat == 'veil' else np.sin(a[j] * 23 + 2 * np.sin(a[j] * 3 + seed)); dr = np.stack([np.sin(a), -np.cos(a), 0 * a], 1)[j]; low = L * (1 + skew * np.sin(a[j] * 1 + seed) + .5 * skew * np.sin(a[j] * 2 + 1 + seed)); 
            # it begins lying on what is under it (her, and the skirts already on), in even gathers, so that it only has to settle
            cn = ring.mean(0); sf = [([tuple(q) for q in s.P], legs)] + [([tuple(q) for q in e[1]], [tuple(int(b) for b in f) for f in e[2]]) for e in s.cloths if e[3] is None]; bv = [BVHTree.FromPolygons(V_, F_) for V_, F_ in sf]; zz = zt - low * u; rr = np.zeros_like(zz); rr[0] = np.linalg.norm((ring - cn)[:, :2], axis=1)
            for y in range(1, rows + 1):
                for x in range(cols):
                    e = dr[y, x]; hs = [b.ray_cast(Vector((cn[0] + e[0], cn[1] + e[1], zz[y, x])), Vector(-e), 1.) for b in bv]; hs = [1 - h[3] for h in hs if h[0] is not None]; rr[y, x] = max([rr[y - 1, x]] + hs)
            for _ in range(3): rr[1:] = np.maximum(rr[1:], (np.roll(rr[1:], 1, 1) + np.roll(rr[1:], -1, 1)) / 2)
            g = ss(0, .07, u); P = np.zeros(zz.shape + (3,)); P[...] = cn; P += dr * (rr + g * (.008 + .30 * flare * u + (.0068 if mat == 'veil' else .0050) * (wav + 1.7) * (1 + 1.2 * u)))[..., None]; P[..., 2] = zz; P = P.reshape(-1, 3); k = lambda i, j: i * cols + j % cols
            cut = {}
            for q in range(slits): b = rng.integers(cols); cut[b] = max(cut.get(b, 0), int(rows * rng.uniform(.05, .34) ** 1.3))
            FF, UV = [], []
            for r in range(rows):
                for q in range(cols):
                    if cut.get(q, 0) > rows - 1 - r: continue
                    FF.append((k(r, q), k(r + 1, q), k(r + 1, q + 1), k(r, q + 1))); x0, x1 = q / cols * w, (q + 1) / cols * w; UV.append([(x0, -r), (x0, -r - 1), (x1, -r - 1), (x1, -r)])
            F = np.array(FF); UV = np.array(UV, float); UV[..., 1] *= L / rows; UV *= 25.; pin = [(x, 1.) for x in range(cols)] + [(cols + x, .35) for x in range(cols)]
            o = mesh(mat, P, F); Q = c.cloth(o, pin, s.body, fr + (6 if FAST else 34), bend=bend, mass=.12, gap=.004, stiff=14, shrink=0, fr=5); Q = smooth(Q, F, 1, .35); bpy.data.objects.remove(o); s.solidify(mat + 's' + str(seed), Q, F)
            # how far each place is from the nearest torn edge, along the cloth
            flat = np.stack([j.ravel() / cols * w, u.ravel() * L], 1); used = np.unique(F); B = np.array([b for b in rim(F) if b >= cols * 2]); d = np.full(len(P), 9.)
            for x in range(0, len(used), 2000): q = flat[used[x:x + 2000], None] - flat[B][None]; q[..., 0] = (q[..., 0] + w / 2) % w - w / 2; d[used[x:x + 2000]] = np.sqrt((q ** 2).sum(-1)).min(1)
            col = s.dye(np.stack([flat[:, 0], np.zeros(len(P)), Q[:, 2]], 1), tint, seed); s.cloths.append([mat, Q, F, None, UV, col, np.clip(d / .5, 0, 1)]); return Q, F, a[j].ravel(), u.ravel()
        t_, _, _ = s.arm(s.calm); legs = [[i for i, _ in f] for f in s.g['body'] if t_[[i for i, _ in f]].max() < .03]
        s.up = bodice('under', .27, .004, .002, -.02, .5, 1, lin, 4); s.trunk = mesh('trunk', s.P, legs); s.whole, s.body = s.body, s.trunk; s.off(s.whole); s.skirts = [skirt('under', .003, 1.7, .40, 90 if FAST else 116, 40 if FAST else 46, .11, 3, .5, 1, lin, 5)]
        s.body = s.whole; s.off(s.trunk); s.up = bodice('veil', .035, .008, .007, -.05, .12, 1, vl, 14); s.off(s.whole); s.body = s.trunk; s.skirts += [skirt('veil', .006, 2.4, .065, 130 if FAST else 224, 50 if FAST else 58, .15, 16, .10, 1, vl, 15, .012), skirt('veil', .009, 2.1, .50, 120 if FAST else 200, 34 if FAST else 36, .13, 22, .08, 1, vl * .97, 16, .16)]
        s.body = s.whole
        # gathered cloth springs off her as it settles: at the waist all of it is drawn in again on to the bodice as it now is, one skirt on another, and let go a hand's breadth down
        zt = s.zw + .012; mid = A(0, s.T['spine04'][1] - .01); bvs = [BVHTree.FromPolygons([tuple(q) for q in s.P], legs)] + [BVHTree.FromPolygons([tuple(q) for q in e[1]], [tuple(int(b) for b in f) for f in e[2] if abs(e[1][f][:, 2].mean() - zt) < .12 and np.abs(e[1][f][:, 0]).max() < .16 and s.bod[id(e)][f].max() < .03]) for e in s.cloths if e[3] is not None]
        def out(a, z):
            r = []
            for b in bvs: h = b.ray_cast(Vector((mid[0] + math.sin(a) * .5, mid[1] - math.cos(a) * .5, z)), Vector((-math.sin(a), math.cos(a), 0)), .5); r += [.5 - h[3]] if h[0] is not None else []
            return max(r) if r else np.nan
        tab = np.array([[out(a, z) for a in np.arange(180) / 180 * TAU] for z in np.linspace(zt - .075, zt + .015, 13)]); tab = np.where(np.isnan(tab), np.nanmax(tab), tab); tab = np.maximum(tab, (np.roll(tab, 1, 1) + np.roll(tab, -1, 1)) / 2)
        def wide(a, z): x = (a % TAU) / TAU * 180; i = x.astype(int) % 180; f = x - np.floor(x); y = np.clip((z - zt + .075) / .090 * 12, 0, 11.999); j = y.astype(int); g = y - j; q = lambda j: tab[j, i] * (1 - f) + tab[j, (i + 1) % 180] * f; return q(j) * (1 - g) + q(j + 1) * g
        for (Q, F, a_, u_), off in zip(s.skirts, (.002, .0045, .007)): dx, dy = Q[:, 0] - mid[0], Q[:, 1] - mid[1]; a = np.arctan2(dx, -dy); r = np.hypot(dx, dy); k = 1 - ss(.014, .070, zt - Q[:, 2]); r2 = r + (np.minimum(r, wide(a, Q[:, 2]) + off + .0012 * np.sin(a * 41)) - r) * k; Q[:, 0] = mid[0] + np.sin(a) * r2; Q[:, 1] = mid[1] - np.cos(a) * r2
        # the cord her waist is tied with, a strip of the same cloth twisted, its two ends left hanging
        tc = np.arange(120) / 120 * TAU; r = np.array([np.stack([mid[0] + np.sin(tc) * q, mid[1] - np.cos(tc) * q, np.full(120, zt + dz)], 1) for q, dz in [(wide(tc, np.full(120, zt)) + .0105 + o, dz) for o, dz in ((-.006, -.011), (.001, -.010), (.0035, -.004), (.002, .001), (.0035, .005), (.001, .010), (-.006, .011))]]); th = np.arange(120) / 120 * TAU; r[..., 2] += .003 * np.sin(th * 5 + 1) + .002 * np.sin(th * 13); s.loft2('under', r, True, lin * .82)
        for x, L, sd in ((.030, .30, 3), (.045, .23, 5)):
            rows = []; top = r[3][int(x / TAU * 120 * 8) % 120]
            for q in np.linspace(0, 1, 26): y = top + A(.012 * math.sin(q * 5 + sd) + .03 * q * (1 if sd > 3 else -.4), -.010 - .020 * math.sin(min(1, q * 3) * 1.57), -L * q); w = .009 * (1 + .3 * math.sin(q * 9 + sd)); tw = .8 * math.sin(q * 4 + sd); rows.append([y + A(math.cos(tw) * k * w, math.sin(tw) * k * w, 0) for k in (-1, -.33, .33, 1)])
            s.loft2('under', np.array(rows), False, lin * .85)
        def lin_(x, y, n, seed, thin):   # threads over and under each other, none as thick as its neighbour and none quite straight: how high, how dark, and what is thread at all
            rng = np.random.default_rng(seed); tx, ty = rng.uniform(.72, 1.28, n), rng.uniform(.72, 1.28, n); sl = lambda k: 1 + .35 * np.sin(k * TAU + rng.uniform(0, 6)) * np.sin(2 * k * TAU + rng.uniform(0, 6)); wob = lambda v, m: sum(np.sin(v * TAU * f + rng.uniform(0, 6)) * a for f, a in ((1, .22), (2, .16), (5, .08), (11, .04)))
            ux = (x + (wob(y, 0) + .3 * np.sin(y * TAU * 3 + np.floor(x * n) * 2.4)) * .30 / n) % 1 * n; uy = (y + (wob(x, 1) + .3 * np.sin(x * TAU * 2 + np.floor(y * n) * 1.7)) * .30 / n) % 1 * n; ix, iy = ux.astype(int) % n, uy.astype(int) % n; a, b = ux % 1 - .5, uy % 1 - .5; wx, wy = thin * tx[ix] * (1 + .22 * np.sin(y * TAU * 7 + ix * 1.9)), thin * ty[iy] * (1 + .22 * np.sin(x * TAU * 6 + iy * 2.3)); ha, hb = np.sqrt(np.clip(1 - (a / wx) ** 2, 0, 1)), np.sqrt(np.clip(1 - (b / wy) ** 2, 0, 1)); ov = np.where((ix + iy) % 2 == 0, 1, -1); za = ha * (.62 + .38 * ov * np.cos(b * np.pi)); zb = hb * (.62 - .38 * ov * np.cos(a * np.pi)); h = np.maximum(za, zb); al = np.clip(np.maximum((wx - np.abs(a)), (wy - np.abs(b))) * 9 + .5, 0, 1); ply = .5 + .5 * np.sin(np.where(za > zb, y * n * 3 + a * 5, x * n * 3 + b * 5) * TAU); fz = rng.normal(0, 1, x.shape); return h, np.clip(.55 + .34 * h + .08 * ply + .05 * fz, 0, 1), al
        S = 384 if FAST else 768; y, x = (np.mgrid[0:S, 0:S] + .5) / S; 
        for mat, n, thin in (('veil', 48, .150), ('under', 54, .46)):
            h, q, al = lin_(x, y, n, 9, thin); k = .020 / n * S * (.9 if mat == 'veil' else .7); dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * k * 40; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * k * 40; s.pic(mat + '_n', nrm(np.stack([-dx, dy, np.ones_like(h)], -1)) * .5 + .5); s.pic(mat + '_c', np.repeat(q[..., None], 3, 2), srgb=True, alpha=al if mat == 'veil' else None); print('  ', mat, 'thread covers', round(float(al.mean()), 2))
    def dye(s, p, tint, k):
        q = p * A(1, 1, 0) + A(0, 0, 0); e = .150 + .16 * (fbm(q, 4.5, k, 3) - .35) + .030 * (fbm(q, 24, k + 1, 3) - .5); z = p[:, 2]; wet = ss(e + .012, e - .030, z); tide = np.exp(-((z - e) / .0075) ** 2); old = ss(e + .13, e + .10, z + .05 * fbm(q, 9, k + 2, 2)); mud = ss(.17, .02, z) * ss(.56, .72, fbm(p, 70, k + 3, 3)); c_ = np.tile(tint, (len(p), 1)) * (.95 + .10 * fbm(p, 5, k, 3))[:, None]; c_ *= 1 - (.34 * wet + .10 * tide + .06 * old)[:, None] * A(.90, .95, 1.10); return c_ * (1 - (.45 * mud)[:, None] * A(.7, .85, 1.05))
    def off(s, o):
        for q in list(o.modifiers): o.modifiers.remove(q)
    def solidify(s, name, P, F): o = mesh('solid_' + name, P, F); o.modifiers.new('k', 'COLLISION'); o.collision.thickness_outer = .003; o.collision.cloth_friction = 4
    def hoop(s, z, n, off):   # a loop round the bodice at a height, going round from the front to her left
        bv = BVHTree.FromPolygons([tuple(p) for p in s.up[0]], [tuple(map(int, f)) for f in s.up[1] if s.arm(s.up[2][f])[0].max() < .02]); mid = A(0, s.T['spine04'][1] - .01, 0); out = []
        for k in range(n): a = k / n * TAU; d = A(math.sin(a), -math.cos(a), 0); h = bv.ray_cast(Vector(mid + d * .5 + A(0, 0, z)), Vector(-d), .5); out.append(np.linalg.norm((np.array(h[0]) - mid)[:2]) if h[0] is not None else np.nan)
        r = np.array(out); r = np.where(np.isnan(r), np.nanmean(r), r); f = np.fft.rfft(r); f[7:] = 0; r = np.fft.irfft(f, n) + off; a = np.arange(n) / n * TAU; return np.stack([np.sin(a) * r, mid[1] - np.cos(a) * r, np.full(n, z)], 1)
    def loft2(s, mat, rows, closed, tint):
        m, n, _ = rows.shape; P = rows.reshape(-1, 3); nn = n if closed else n - 1; F = np.array([(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(m - 1) for k in range(nn)]); st = np.linalg.norm(np.diff(rows, axis=1), axis=2).mean(); dn = np.linalg.norm(np.diff(rows, axis=0), axis=2).mean(); UV = np.array([[(k * st, i * dn), ((k + 1) * st, i * dn), ((k + 1) * st, (i + 1) * dn), (k * st, (i + 1) * dn)] for i in range(m - 1) for k in range(nn)]) * 25.; s.cloths.append([mat, P, F, None, UV, np.tile(tint, (len(P), 1)) * (.8 + .4 * noise(P, 90, 3))[:, None], np.ones(len(P))])
    # ---- strings of bones for the dress and the hair, and what hangs on which
    def strings(s):
        s.par0 = {b: p for b, _, p in s.bones}; mid = A(0, s.T['spine04'][1] - .01); s.mid = mid; Q, F, a, u = s.skirts[1]; Q2 = s.skirts[0][0]; s.zs = np.linspace(s.zw - .035, .075, NR + 1); an = lambda P: np.arctan2(P[:, 0] - mid[0], -(P[:, 1] - mid[1])) % TAU; s.an = an; r = np.hypot(Q[:, 0] - mid[0], Q[:, 1] - mid[1]); th = an(Q); R = np.zeros((NC, NR + 1))
        for i in range(NC):
            for k, z in enumerate(s.zs): w = np.exp(-(((th - i / NC * TAU + np.pi) % TAU - np.pi) / .22) ** 2 - ((Q[:, 2] - z) / .035) ** 2); R[i, k] = (w * r).sum() / max(w.sum(), 1e-9)
        R = (R + np.roll(R, 1, 0) + np.roll(R, -1, 0)) / 3; s.SJ = np.stack([mid[0] + np.sin(np.arange(NC) / NC * TAU)[:, None] * R, mid[1] - np.cos(np.arange(NC) / NC * TAU)[:, None] * R, np.tile(s.zs, (NC, 1))], -1); V = s.lock; hc = s.T['head'] + A(0, .015, 0); s.hc0 = hc; s.zh = np.linspace(s.T['head'][2] - .015, V[:, 2].min() + .02, NK + 1); s.ha = np.linspace(-2.45, 2.45, NH); ha = lambda P: np.arctan2(P[:, 0] - hc[0], P[:, 1] - hc[1]); s.han = ha; th = ha(V); s.HJ = np.zeros((NH, NK + 1, 3))
        for i in range(NH):
            for k, z in enumerate(s.zh): w = np.exp(-((th - s.ha[i]) / .33) ** 2 - ((V[:, 2] - z) / .035) ** 2) + 1e-12; s.HJ[i, k] = (w[:, None] * V).sum(0) / w.sum(); s.HJ[i, k, 2] = z
        s.HJ[:, :, :2] = (s.HJ[:, :, :2] + s.HJ[[0, *range(NH - 1)]][:, :, :2] + s.HJ[[*range(1, NH), NH - 1]][:, :, :2]) / 3; J2 = [(sk(i, r), s.SJ[i, r], 'spine04' if r == 0 else sk(i, r - 1)) for i in range(NC) for r in range(NR)] + [(hk(i, r), s.HJ[i, r], 'head' if r == 0 else hk(i, r - 1)) for i in range(NH) for r in range(NK)]
        s.n0 = len(s.names); s.names = s.names + [b for b, _, _ in J2]; s.bones = s.bones + [(b, [float(x) for x in p], q) for b, p, q in J2]; s.ix = {b: i for i, b in enumerate(s.names)}
        for p in s.prims: p['W'] = np.pad(p['W'], ((0, 0), (0, len(J2))))
        for mat, Q, F, W, UV, C, X in s.cloths:
            W = np.pad(W, ((0, 0), (0, len(J2)))) if W is not None else s.hang(Q); s.put(mat, Q, F, W, None, C, UV, None, X)
        h = s.hairp; h['W'] = s.hang_hair(h['P']); s.prims.append(h)
    def hang(s, P):
        W = np.zeros((len(P), len(s.names))); q = np.interp(-P[:, 2], -s.zs, np.arange(NR + 1)) - .5; q = np.where(P[:, 2] > s.zs[0], -1 + 0 * q, q); i = np.floor(q).astype(int); f = q - i; g = s.an(P) / TAU * NC; j = np.floor(g).astype(int); e = g - j; e = e * e * (3 - 2 * e); n = np.arange(len(P)); base = s.ix['spine04']
        for dj, we in ((0, 1 - e), (1, e)):
            for di, wi in ((0, 1 - f), (1, f)): r = i + di; col = np.where(r < 0, base, [s.ix[sk(int(a), int(min(max(b, 0), NR - 1)))] for a, b in zip(j + dj, r)]); np.add.at(W, (n, col), we * wi)
        k = np.where(W[:, base] > 0)[0]; share = W[k, base].copy(); W[k, base] = 0; Q, F, Pc = s.up; B = s.upW; near = np.where((s.arm(Pc)[0] < .02) & (np.abs(Pc[:, 2] - s.zw) < .12))[0]
        for i, v in zip(k, share): d = ((Q[near] - P[i]) ** 2).sum(1); o = np.argpartition(d, 5)[:5]; g = 1 / (d[o] + 2e-5); b_ = (B[near[o]] * g[:, None]).sum(0) / g.sum(); t2 = np.argsort(-b_)[:3 if v > .9 else 2]; W[i, t2] += v * b_[t2] / b_[t2].sum()
        return W
    def hang_hair(s, P):
        W = np.zeros((len(P), len(s.names))); q = np.interp(-P[:, 2], -s.zh, np.arange(NK + 1)) - .5; i = np.floor(q).astype(int); f = q - i; g = np.clip(np.interp(s.han(P), s.ha, np.arange(NH)), 0, NH - 1.001); j = np.floor(g).astype(int); e = g - j; n = np.arange(len(P)); base = s.ix['head']; top = P[:, 2] > s.zh[0]
        for dj, we in ((0, 1 - e), (1, e)):
            for di, wi in ((0, 1 - f), (1, f)): r = i + di; col = np.where((r < 0) | top, base, [s.ix[hk(int(a), int(min(max(b, 0), NK - 1)))] for a, b in zip(j + dj, r)]); np.add.at(W, (n, col), we * wi)
        return W
    # the cloth's threads: round her, and round the arm only where it is clear of the body (nearer in, they would run in rings round the shoulder's middle)
    def clothuv(s, Pc, F, k=10.):
        t, _, ang = s.arm(Pc); fm = (t[F] > .075).all(1); th = np.arctan2(Pc[:, 0], -Pc[:, 1] - .02); uv = np.zeros((len(F), 4, 2)); a = np.where(fm[:, None], ang[F], th[F]); a = a[:, :1] + (a - a[:, :1] + np.pi) % (2 * np.pi) - np.pi; uv[..., 0] = a * np.where(fm, .058, .165)[:, None] * k; uv[..., 1] = np.where(fm[:, None], -t[F], Pc[F, 2]) * k; return uv
    # how much of the sky each point sees. The veil lets light through, so it does not darken what is under it as a wall would: only a little
    def shade(s):
        base = [(p, p['C'].copy(), p['P'][:, 2] > s.zw) for p in s.prims if p['mat'] in ('under', 'veil')]; al = s.prims; rest = [p for p in al if p['mat'] != 'veil']; fl = [p for p in rest if p['mat'] == 'flesh']; s.prims = rest
        for p in fl: p['mat'] = 'skin'
        c.Man.shade(s)
        for p in fl: p['mat'] = 'flesh'
        for p in rest:
            if p['mat'] == 'under':
                lb = BVHTree.FromPolygons([tuple(q) for q in s.P], [[i for i, _ in f] for f in s.g['body']]); z = p['P'][:, 2]; d = np.array([lb.find_nearest(Vector(q), .08)[3] or .08 if zz < .70 else .08 for q, zz in zip(p['P'], z)]); p['C'] = p['C'] * .92 * (1 - .50 * np.exp(-(d / .022) ** 2) * ss(.68, .52, z))[:, None]   # thin: darker where a shin lies close behind it
        kept = [p['C'] for p in rest]; s.prims = al; c.Man.shade(s)
        for p, k in zip(rest, kept): p['C'] = k
        for p, k, up in base: p['C'][up] = np.maximum(p['C'][up], k[up] * .68)   # her arms do not always hang: what lies under them is not kept dark
    # ---- her hair: let down from the scalp a step at a time (as callers.py does it), but long, finer in the lock, uncombed
    def hair(s):
        rng = s.rng; tri = np.concatenate([s.hF[:, [0, 1, 2]], s.hF[:, [0, 2, 3]]]); kd = np.concatenate([s.kind, s.kind]); tri = tri[kd == 0]; uvc = np.concatenate([s.hUV.mean(1), s.hUV.mean(1)])[kd == 0]; m = s.hc[tri].mean(1); ears = np.zeros(len(tri), bool)
        for y in (338, 592): e = A((760 / 900 - .635) * 2445 / 1024 + .01, (1 - y / 900 - .145) * 2445 / 2048 + .003); ears |= np.hypot((uvc[:, 0] - e[0]) * 1024, (uvc[:, 1] - e[1]) * 2048) < 95
        sc = s.scalp(m); ok = (sc > np.where((np.abs(m[:, 0]) < .062) & (m[:, 1] < s.J['head'][0][1]), -8, -2)) & ~ears; tri, m, sc = tri[ok], m[ok], sc[ok]; a = np.linalg.norm(np.cross(s.hP[tri[:, 1]] - s.hP[tri[:, 0]], s.hP[tri[:, 2]] - s.hP[tri[:, 0]]), axis=1); n = 700 if FAST else 1800; a = a * (1 + 5 * np.exp(-(m[:, 0] / .013) ** 2) * ss(-9, -2, sc) + 1.6 * ss(12, 0, sc) * (m[:, 1] < s.J['head'][0][1])); pk = rng.choice(len(tri), n, p=a / a.sum()); b = rng.dirichlet((1, 1, 1), n); mix = lambda D: (D[tri[pk]] * b[..., None]).sum(1); p, nn, cc = mix(s.hP), nrm(mix(s.hN)), mix(s.hc); sc = sc[pk]
        vs = [tuple(q) for q in s.hP]; fs = [tuple(map(int, f)) for f, k in zip(s.hF, s.kind) if k == 0]; b1 = BVHTree.FromPolygons(vs, fs); Q, F, _ = s.up; b2 = BVHTree.FromPolygons([tuple(q) for q in Q], [tuple(map(int, f)) for f in F]); part = -.004 + .010 * np.sin(cc[:, 1] * 40); side = np.sign(cc[:, 0] - part + rng.normal(0, .0055, n)) * ss(.060, -.02, cc[:, 1] - s.J['head'][0][1]); top = ss(20, 50, sc); lay = rng.uniform(0, 1, n); fly = rng.uniform(0, 1, n) < .15; loose = np.zeros(n, bool); lk = np.where((sc < 9) & (np.abs(cc[:, 0]) < .066) & (cc[:, 1] < s.J['head'][0][1] - .03))[0]; loose[rng.choice(lk, min(16, len(lk)), replace=False)] = True; lay[loose] = .2; fly &= ~loose
        L = rng.uniform(.40, .66, n) * np.where(rng.uniform(0, 1, n) < .28, rng.uniform(.45, .9, n), 1); L[loose] = rng.uniform(.16, .40, loose.sum()); st = 19; d = nrm(nn * .12 + np.stack([side * (.75 + .3 * top), .25 * np.ones(n) + .45 * (cc[:, 1] > 0), .05 * top - .35 * (1 - top)], 1)); path = [p - nn * .002]; cur = p + nn * .0008; h = L / st; wob = rng.normal(0, 1, (n, 3)); ph = rng.uniform(0, 6.28, n); hc_ = s.T['head'] + A(0, .015, 0); clump = np.floor(np.arctan2(cc[:, 0], cc[:, 1]) * 7); cp = clump * 2.4
        near = np.interp(np.arange(1, st + 1), [1, 7, st], [.30, .55, 1.6]); near /= near.mean(); arc = np.cumsum(near)[None] * h[:, None]   # short steps where it bends over her head, long ones where it hangs
        for k in range(1, st + 1):
            cur = cur + d * h[:, None] * near[k - 1]
            for i in range(n):
                q, no, _, ds = b1.find_nearest(Vector(cur[i])); no = np.array(no); q = np.array(q); gap = .0025 + (.0105 * lay[i] + (.007 if fly[i] else 0)) * min(1, arc[i, k - 1] / .15) ** 1.3; dist = (cur[i] - q) @ no
                if dist < gap and ds < .05: cur[i] = q + no * gap
                q, no, _, ds = b2.find_nearest(Vector(cur[i]), .06)
                if q is not None:
                    no = np.array(no); q = np.array(q); dist = (cur[i] - q) @ no; gap = .006 + .014 * lay[i]
                    if dist < gap: cur[i] = q + no * gap
            path.append(cur.copy()); v = nrm(cur - path[-2]); ax = hc_ + A(0, 0, 1) * (cur - hc_)[:, 2:]; d = nrm(v * .56 + A(0, 0, -.56) - nrm(cur - ax) * .16 + np.stack([np.sin(ph * .4 + cp + k * .42), np.cos(ph * .4 + cp * 1.7 + k * .36), 0 * ph], 1) * .085 + wob * np.where(fly, .06, .024)[:, None]); f = (cur[:, 1] < s.T['head'][1] - .055) & (cur[:, 2] > s.T['head'][2] - .10); f &= ~loose; d[f] = nrm(d[f] + np.stack([side[f] * .50, .26 * np.ones(f.sum()), 0 * side[f]], 1) * (np.abs(cur[f, 0]) < .078)[:, None])
        P = np.stack(path, 1); [P.__setitem__((slice(None), slice(2, -1)), .5 * P[:, 2:-1] + .25 * (P[:, 1:-2] + P[:, 3:])) for _ in range(3)]; hc = s.T['head'] + A(0, .01, .06); low = ss(.075, -.03, P[..., 2:] - hc[2]); out = nrm(P - hc - A(0, 0, 1) * ((P - hc)[..., 2:] * .9 * low)); tn = nrm(np.gradient(P, axis=1)); sd = nrm(np.cross(tn, out)); tw = (rng.normal(0, .45, n)[:, None] * np.interp(np.linspace(0, 1, st + 1), [0, .3], [.25, 1])[None] + .5 * np.sin(np.arange(st + 1)[None] * .5 + ph[:, None]) * np.linspace(0, 1, st + 1)[None])[..., None]; sd = nrm(sd + out * tw); r = st + 1; u = np.linspace(0, 1, r); kind = np.where(fly | loose, 5, np.where(lay < .38, rng.integers(0, 3, n), np.where(rng.uniform(0, 1, n) < .25, 5, rng.integers(3, 5, n)))); wd = np.where(kind < 3, rng.uniform(.008, .015, n), np.where(kind < 5, rng.uniform(.005, .010, n), rng.uniform(.006, .012, n)))[:, None, None] * np.interp(u, [0, .05, .16, .6, 1], [.30, .75, 1, .9, .25])[None, :, None] / 2
        V = np.stack([P - sd * wd, P + sd * wd], 2).reshape(-1, 3); i = (np.arange(n)[:, None] * r * 2 + np.arange(st)[None] * 2); F = np.stack([i, i + 1, i + 3, i + 2], -1).reshape(-1, 4); cd = kind; fl = rng.integers(0, 2, n); u0 = np.where(fl, cd + .98, cd + .02) / 6; u1 = np.where(fl, cd + .02, cd + .98) / 6; e = lambda z: np.broadcast_to(z, (n, st)); va, vb = e(1 - u[:-1][None]), e(1 - u[1:][None]); UV = np.stack([np.stack([e(u0[:, None]), va], -1), np.stack([e(u1[:, None]), va], -1), np.stack([e(u1[:, None]), vb], -1), np.stack([e(u0[:, None]), vb], -1)], 2).reshape(-1, 4, 2)
        N = nrm(V - hc - A(0, 0, 1) * ((V - hc)[:, 2:] * .55)); dk = (.74 + .26 * np.repeat(np.tile(u[None], (n, 1)), 2).reshape(-1) ** .5) * np.repeat(.72 + .28 * lay, r * 2) * np.repeat(rng.uniform(.42, 1.75, n), r * 2); gy = rng.uniform(0, 1, n) ** 2.4; gy[rng.uniform(0, 1, n) < .05] = 1.9; C = np.repeat(A(.074, .054, .042) + (A(.150, .144, .140) - A(.074, .054, .042)) * gy[:, None], r * 2, 0) * dk[:, None]; s.put('hair', V, F, np.zeros((len(V), len(s.names))), N, C, UV); s.hairp = s.prims.pop(); s.lock = P[:, 1:].reshape(-1, 3)
        s.wisps(rng); H, WW = 1024, 1152; al = np.zeros((H, WW)); co = np.zeros((H, WW)); y = np.arange(H) / H; x = np.arange(WW)
        for q, ns in enumerate((26, 24, 22, 15, 13, 5)):   # six kinds of lock: three thick, two thin, one of a few single hairs; no two hairs of one length, and they part toward the tip
            for j in range(ns): x0 = rng.uniform(.10, .90); am = rng.uniform(.01, .05); fq = rng.uniform(1, 3); p0 = rng.uniform(0, 6.28); t0 = rng.uniform(-.2, 0) if j % 5 else rng.uniform(0, .10); t1 = 1 - .52 * rng.uniform() ** 1.7; wdt = rng.uniform(1.0, 2.6); par = (.30 if q < 3 else .15) * (.5 - x0) * (1 - y) * y * 2; xc = (q + np.clip(x0 + par + am * np.sin(y * fq * 3.1 + p0) + rng.normal(0, .16) * ss(.45, 1, y) ** 2, .02, .98)) * WW / 6; sh = np.clip((wdt * (1 - np.clip((y - t1 + .35) / .35, 0, 1) * .85))[:, None] - np.abs(x[None] - xc[:, None]) + .5, 0, 1) * ((y > t0) & (y < t1))[:, None]; rd_ = np.clip(1 - np.abs(x[None] - xc[:, None]) / (wdt + .5), 0, 1); co = np.where(sh > al * .9, rng.uniform(.30, 1) * (.55 + .45 * rd_), co); al = np.maximum(al, sh)
        co = np.where(al > 0, co, .6); s.pic('hair_c', np.repeat(co[..., None], 3, 2), alpha=al)
    # fine short hairs: some lying over the parting from one side to the other, some along the brow, each going the way of what is round it
    def wisps(s, rng):
        q = s.hc; ey = (s.eyec['L'][2] + s.eyec['R'][2]) / 2; hy = s.J['head'][0][1]; paths, outs, wide = [], [], []; n = 300 if FAST else 1150; back = lambda p: (p - s.J['head'][0]) @ s.hR.T + s.T['head']; bc = BVHTree.FromPolygons([tuple(p) for p in q], [tuple(map(int, f)) for f, k in zip(s.hF, s.kind) if k == 0]); c0 = A(0, hy - .005, ey + .035)
        for i in range(n * 3):
            if len(paths) >= n: break
            crown = i % 8 < 1; sg = 1 if rng.uniform() < .5 else -1
            if crown: e = rng.uniform(.62, 2.35); x = -.004 + rng.normal(0, .007); d = nrm(A(x * 8, -math.cos(e), math.sin(e)))
            else: az = rng.uniform(-1.42, 1.42); line = np.interp(abs(math.degrees(az)), [0, 25, 45, 62, 78, 92], [40, 39, 33, 13, -8, -22]) + 3 - 13 * rng.uniform() ** 1.8; el = math.radians(line); d = A(math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)); sg = np.sign(d[0] + .01)
            h = bc.ray_cast(Vector(c0 + d * .4), Vector(-d), .5)
            if h[0] is None: continue
            o, no = np.array(h[0]), np.array(h[1]); no = no if no @ d > 0 else -no; go = nrm(A(sg * (1.1 if crown else .75), rng.normal(.45, .14), 0 if crown else .45)); go = nrm(go - no * (go @ no)); L = rng.uniform(.018, .040) if crown else rng.uniform(.012, .044); pt = [o - no * .0006]; cu = o + no * .0004; dv = nrm(go + no * .10); m = 4
            for k in range(m):
                cu = cu + dv * L / m; w = bc.find_nearest(Vector(cu)); g, gn = np.array(w[0]), np.array(w[1]); gn = gn if gn @ (cu - c0) > 0 else -gn; hgt = .0008 + .0024 * math.sin(math.pi * min(1, (k + 1) / m)) * (1 + (i % 7 == 0) * 1.5); cu = g + gn * hgt; dv = nrm(dv - gn * (dv @ gn) + rng.normal(0, .035, 3)); pt.append(cu.copy())
            paths.append(back(np.array(pt))); outs.append(s.hR @ no); wide.append(rng.uniform(.00018, .00036))
        n = len(paths); w = np.zeros((n, len(s.names))); w[:, s.names.index('head')] = 1; s.blades('lash', np.array(paths), np.array(outs), np.array(wide), w, {k: np.zeros((n, 3)) for k in s.M}, np.tile(A(.075, .060, .052), (n, 1)) * rng.uniform(.6, 1.5, (n, 1)))
# ==== how she moves. D: how far each bone is turned from where it stands in the body as made (in the world), O: where the root is carried
class Mover:
    def __init__(m, bones, T): m.bones = bones; m.T = {b: A(*p) for b, p, _ in bones}; m.par = {b: p for b, _, p in bones}; m.body = []; [m.add(b) for b, _, _ in bones if b[:2] not in ('sk', 'hr')]; m.tail = {'foot' + k: m.T['toe1-1' + k] for k in ('.L', '.R')}; m.full = T
    def add(m, b):   # whoever holds a bone comes before it
        if b in m.body: return
        m.add(m.par[b]) if m.par[b] else 0; m.body.append(b)
    def fk(m, X, O):   # X: turns in the world that each bone adds to its parent's
        D, P = {}, {}
        for b in m.body: p = m.par[b]; pd = D[p] if p else np.eye(3); D[b] = X[b](pd) if callable(X.get(b)) else X[b] @ pd if b in X else pd; P[b] = (P[p] + pd @ (m.T[b] - m.T[p])) if p else m.T[b] + O
        return D, P
    def limb(m, D, P, a, b, e, target, hinge):   # two bones to a place, bent about the hinge
        ta, tb, te = m.T[a], m.T[b], m.T[e]; L1, L2 = np.linalg.norm(tb - ta), np.linalg.norm(te - tb); h = P[a]; v = target - h; l = min(np.linalg.norm(v), (L1 + L2) * .9985); d = nrm(v); hz = nrm(hinge - d * (hinge @ d)); bend = np.cross(hz, d); ca = np.clip((L1 * L1 + l * l - L2 * L2) / (2 * L1 * l), -1, 1); k = h + (d * ca + bend * math.sqrt(1 - ca * ca)) * L1; en = h + d * l; r0 = nrm(np.cross(nrm(te - tb), nrm(tb - ta))) if np.linalg.norm(np.cross(nrm(te - tb), nrm(tb - ta))) > .12 else None; return k, en, hz
    def leg(m, D, P, sd, ball, pitch, yaw=0.):   # ball: where the ball of the foot is; pitch: heel up (radians)
        R = turn(A(0, 0, 1), yaw) @ turn(A(1, 0, 0), pitch); f = 'foot' + sd; toe = 'toe1-1' + sd; an = ball - R @ (m.T[toe] - m.T[f]); u, l = 'upperleg01' + sd, 'lowerleg01' + sd; hinge = nrm(D['root'] @ A(1, 0, 0) + turn(A(0, 0, 1), yaw) @ A(1, 0, 0)); k, en, hz = m.limb(D, P, u, l, f, an, -hinge); x0 = A(1, 0, 0); D[u] = frame(k - P[u], -hz) @ frame(m.T[l] - m.T[u], x0).T; D[l] = frame(en - k, -hz) @ frame(m.T[f] - m.T[l], x0).T; P[l] = k; P[f] = en; D[f] = R; P[toe] = en + R @ (m.T[toe] - m.T[f]); D[toe] = turn(A(0, 0, 1), yaw) @ turn(A(1, 0, 0), min(pitch, .55) if pitch > 0 and ball[2] - m.T[toe][2] < .004 else 0) if False else turn(A(0, 0, 1), yaw) @ turn(A(1, 0, 0), pitch * (.25 if ball[2] - m.T[toe][2] < .012 else .75)); return np.linalg.norm(an - en)
    def arm(m, D, P, sd, up, fo, pd):   # directions of the two halves, in the frame of the chest
        a, b, w = 'upperarm01' + sd, 'lowerarm01' + sd, 'wrist' + sd; r1 = nrm(m.T[b] - m.T[a]); r2 = nrm(m.T[w] - m.T[b]); U = pd @ onto(r1, A(*up)); X = U @ onto(r2, U.T @ pd @ A(*fo)); return U, X
    def solve(m, pose):   # a pose as told by a clip, made whole
        X, O = pose['X'], pose['O']; D, P = m.fk(X, O)
        for sd in ('.L', '.R'): m.miss = max(getattr(m, 'miss', 0), m.leg(D, P, sd, *pose['foot'][sd]))
        for sd in ('.L', '.R'):
            q = pose['arm'][sd]; ch = D['spine01']; a, b, w = 'upperarm01' + sd, 'lowerarm01' + sd, 'wrist' + sd
            U, Fo = m.arm(D, P, sd, q['up'], q['fo'], ch)
            if q.get('to', 0) > 0:   # and as far as asked, to a place
                k, en, hz = m.limb(D, P, a, b, w, q['at'], q['hinge']); u2, f2 = nrm(k - P[a]), nrm(en - k); r1, r2 = nrm(m.T[b] - m.T[a]), nrm(m.T[w] - m.T[b]); t = q['to']; u = nrm(nrm(U @ r1) * (1 - t) + u2 * t); f = nrm(nrm(Fo @ r2) * (1 - t) + f2 * t); U = onto(U @ r1, u) @ U; Fo = onto(Fo @ r2, f) @ Fo
            for x in m.body:
                if x.endswith(sd) and x.startswith('upperarm'): D[x] = U
                elif x.endswith(sd) and x.startswith('lowerarm'): D[x] = Fo
            H = Fo @ q.get('hand', np.eye(3))
            if q.get('to', 0) > 0:
                t = q['to']; f0 = nrm(m.T['finger3-1' + sd] - m.T[w]); k0 = nrm(m.T['finger2-1' + sd] - m.T['finger5-1' + sd]); want = frame(q['fing'], q['knuck']) @ frame(f0, k0).T; H = slerp(H, want, t); half = slerp(np.eye(3), H @ Fo.T, .4); ax = nrm(Fo @ nrm(m.T[w] - m.T[b])); tws = twist(H @ Fo.T, ax); D['lowerarm02' + sd] = turn(ax, tws * .6) @ Fo
            for x in m.body:
                if x == w: D[x] = H
                elif x.startswith('finger') and x.endswith(sd):
                    k = nrm(m.T['finger2-1' + sd] - m.T['finger5-1' + sd]); cu = q.get('curl', 0) * (.5 if x[6] == '1' else 1) * (1 if x[8] == '1' else .8) * (1 + .13 * (int(x[6]) - 3)); D[x] = D[m.par[x]] @ turn(k, cu * m.close(sd))
        # places again, with everything turned
        for b in m.body: p = m.par[b]; P[b] = (P[p] + D[p] @ (m.T[b] - m.T[p])) if p else P[b]
        return D, P
    def close(m, sd): k = nrm(m.T['finger2-1' + sd] - m.T['finger5-1' + sd]); a, b = m.T['finger3-1' + sd], m.T['finger3-2' + sd]; d = nrm(b - a); th = m.T['finger1-2' + sd] - a; pn = nrm(np.cross(k, d)); return 1 if np.cross(k, d) @ (pn * np.sign(pn @ th)) > 0 else -1
def twist(R, ax): from mathutils import Matrix; q = Matrix(R.tolist()).to_quaternion(); return 2 * math.atan2(A(q.x, q.y, q.z) @ ax, q.w) if q.w >= 0 else 2 * math.atan2(-(A(q.x, q.y, q.z) @ ax), -q.w)
def quat(R): from mathutils import Matrix; q = Matrix(np.asarray(R).tolist()).to_quaternion(); return A(q.x, q.y, q.z, q.w)
def slerp(R, S, t): from mathutils import Matrix; return np.array(Matrix(np.asarray(R).tolist()).to_quaternion().slerp(Matrix(np.asarray(S).tolist()).to_quaternion(), t).to_matrix())
rx, ry, rz = (lambda a: turn(A(1, 0, 0), a)), (lambda a: turn(A(0, 1, 0), a)), (lambda a: turn(A(0, 0, 1), a)); e5 = lambda a, b, x: (lambda t: t * t * t * (t * (6 * t - 15) + 10))(min(1, max(0, (x - a) / (b - a))))
SP = ['spine05', 'spine04', 'spine03', 'spine02', 'spine01']; HANG = {'.L': dict(up=(.13, .05, -.99), fo=(.05, -.13, -.99), curl=.10), '.R': dict(up=(-.13, .05, -.99), fo=(-.05, -.13, -.99), curl=.10)}
class Clips:
    def __init__(k, m): k.m = m; k.ball = {sd: m.T['toe1-1' + sd] for sd in ('.L', '.R')}
    # breathing, and the little a body is never still; t in turns of the loop
    def still(k, t, lean=0., head=None, root=0., hand=0., fwd=None):
        head = lean if head is None else head; fwd = lean if fwd is None else fwd; b = math.sin(t * TAU * 2); w = math.sin(t * TAU) * (1 - .6 * lean); X = {}
        X['root'] = ry(.05 * root + .006 * w) @ rx(.03 * fwd)
        for i, x in enumerate(SP): X[x] = ry(lean * (.085, .105, .105, .09, .07)[i] - .003 * w) @ rx(fwd * .045 + (-.008 * b if i > 1 else .004 * b)) @ rz(-lean * .02)
        X['clavicle.L'] = ry(-.02 * b * .3 - .10 * hand); X['clavicle.R'] = ry(.02 * b * .3)
        for x, s_ in (('neck01', .3), ('neck02', .3), ('neck03', .2), ('head', .5)): X[x] = ry(-lean * .30 * s_ + head * .34 * s_ + .010 * math.sin(t * TAU + 1) * s_) @ rx((.05 + .006 * b) * s_ - .10 * s_ * fwd) @ rz((.02 * math.sin(t * TAU * 2 + .7) - .16 * head) * s_)
        O = A(.150 * root + .006 * w, -.050 * fwd, -.012 - .020 * root); arm = {sd: dict(q) for sd, q in HANG.items()}; arm['.R']['up'] = (-.13 - .10 * lean, .05 - .05 * fwd, -.99)
        if hand > 0: arm['.L'].update(to=hand, at=A(.27 + .11 * hand, -.43, 1.20 + .02 * math.sin(t * TAU)), hinge=A(-.55, -.35, .75), fing=A(-.38, -.62, .70), knuck=A(-.45, -.55, -.72), curl=.10 + .22 * hand)
        return dict(X=X, O=O, foot={'.L': (k.ball['.L'] + A(.02, -.02, 0), 0., .16), '.R': (k.ball['.R'] + A(-.01, .03, 0), .35 * e5(.4, 1, root), -.14)}, arm=arm)
    def stand(k, t): return k.still(t / 6)
    def peek(k, t): return k.still(0, lean=e5(.75, 3.3, t), head=e5(.45, 2.9, t), root=e5(.6, 3.2, t), hand=e5(0., 1.35, t), fwd=e5(.9, 3.4, t))
    def hold(k, t): return k.still(t / 5, 1, 1, 1, 1, 1)
    def back(k, t): return k.still(0, lean=1 - e5(0., 1.25, t), head=1 - e5(.1, 1.1, t), root=1 - e5(.05, 1.35, t), hand=1 - e5(.55, 1.55, t), fwd=1 - e5(0, 1.1, t))
    def run(k, t):
        ph = t / T; X = {}; s1 = math.sin(ph * TAU); duty = .32; foot = {}
        for sd, o in (('.R', 0.), ('.L', .5)):
            q = (ph + o) % 1; b = k.ball[sd] * A(.35, 1, 1); fr, bk = -.30, -.30 + V * T * duty   # forward is -y
            if q < duty: u = q / duty; y = fr + V * T * q; z = 0.; pit = -.06 * (1 - ss(0, .25, u)) + .95 * e5(.42, 1.12, u)
            else:
                u = (q - duty) / (1 - duty); sw = T * (1 - duty); h00, h10, h01, h11 = 2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u; y = h00 * bk + h10 * V * sw * .75 + h01 * fr + h11 * V * sw * .55; z = .235 * math.sin(math.pi * min(1, u / .92) ** .80) ** 1.35 * (1 - .35 * u) if u < .92 else 0.; pit = np.interp(u, [0, .10, .30, .50, .75, .92, 1], [.71, 1.0, 1.15, .80, .12, -.10, -.06])
            foot[sd] = (b + A(0, y + .02, z), pit, 0.)
        # the weight is lowest when a foot is under it and highest when neither is down
        bob = -math.cos((ph - duty * .42) * 2 * TAU); X['root'] = rz(-.15 * math.cos((ph - .02) * TAU)) @ ry(-.045 * math.sin((ph + .08) * TAU)) @ rx(.13); O = A(.008 * math.sin((ph + .1) * TAU), .0, -.078 + .026 * bob); sw = math.cos((ph - .02) * TAU)
        for i, x in enumerate(SP): X[x] = rz(.075 * sw) @ ry(.014 * math.sin((ph + .08) * TAU)) @ rx(.022)
        for x, s_ in (('neck01', .3), ('neck02', .2), ('neck03', .2), ('head', .3)): X[x] = rz(-.21 * sw * s_) @ rx(-.17 * s_ + .02 * bob * s_)
        arm = {}
        for sd, sg, o in (('.R', -1, 1), ('.L', 1, -1)): th = -.28 + .62 * sw * o; fl = 1.22 + .22 * sw * o; x = sg * (.24 - .05 * sw * o); arm[sd] = dict(up=(x, -math.sin(th), -math.cos(th)), fo=(x * .3 - sg * .10, -math.sin(th + fl), -math.cos(th + fl)), curl=.22, hand=ry(-sg * .10) @ rx(.10 * sw * o + .15))
        X['clavicle.L'] = rz(-.05 * sw); X['clavicle.R'] = rz(-.05 * sw); return dict(X=X, O=O, foot=foot, arm=arm)
    LEN = dict(stand=6., peek=3.5, hold=5., back=1.7, run=T); FPS = dict(stand=12, peek=20, hold=12, back=24, run=40); LOOP = ('stand', 'hold', 'run')
# the dress: every string of it keeps its own side of her. In the upright plane through its side it goes from the waist, tight, over whatever of the legs stands in its way there, and hangs from the last of that; the air
# she runs through leans it back; it comes a little late, the later the lower
class Skirt:
    def __init__(q, m, SJ): q.m = m; q.S0 = SJ; q.S = SJ.copy(); q.c0 = SJ[:, 0].mean(0); d = SJ[:, 0] - q.c0; d[:, 2] = 0; q.d0 = nrm(d); q.L = np.linalg.norm(np.diff(SJ, axis=1), axis=2); r = ((SJ - q.c0) * q.d0[:, None]).sum(-1); q.rest = np.arctan2(np.diff(r, axis=1), -np.diff(SJ[..., 2], axis=1)); q.a = q.rest.copy(); q.v = np.zeros_like(q.a); q.k = (np.arange(NR) + .5) / NR
    def legs(q, P):
        out = []
        for sd in ('.L', '.R'):
            hp, kn, an, to = P['upperleg01' + sd], P['lowerleg01' + sd], P['foot' + sd], P['toe1-1' + sd]
            for a, b, r0, r1, n in ((hp, kn, .080, .066, 7), (kn, an, .066, .048, 8), (an, to, .046, .038, 3)): u = np.linspace(0, 1, n)[:, None]; out.append(np.concatenate([a + (b - a) * u, r0 + (r1 - r0) * u + .016], 1))
        return np.concatenate(out)
    def step(q, D, P, dt, wind, t):
        m = q.m; b = 'spine04'; W = (q.S0[:, 0] - m.T[b]) @ D[b].T + P[b]; c_ = W.mean(0); Y = D['root'][:2, 0]; yaw = math.atan2(Y[1], Y[0]); Rz = rz(yaw); d = q.d0 @ Rz.T; tg = np.stack([-d[:, 1], d[:, 0], 0 * d[:, 0]], 1); w = wind(t); sp = np.linalg.norm(w); lg = q.legs(P); tilt = np.arctan(.95 * (d @ w) * 1.15 / 9.81)[:, None] * ss(0, .55, q.k)[None]; q.S[:, 0] = W; r0 = ((W - c_) * d).sum(1); want = np.zeros_like(q.a); i = np.arange(NC)[:, None]; sway = (.012 + .020 * sp) * q.k[None] * (np.sin(t * (4.1 if sp < 2 else 2 * TAU / T) + i * 1.9 - q.k[None] * 4.5) + .6 * np.sin(t * (6.7 if sp < 2 else 3 * TAU / T) - i * 2.7 - q.k[None] * 6)); pref = q.rest + tilt + sway
        def over(ang, look):   # the string laid: at each piece the angle it needs to clear what is ahead of it
            out = np.zeros_like(ang)
            for a in range(NC):
                r, z = r0[a], W[a, 2]; rs = (lg[:, :3] - c_) @ d[a] + lg[:, 3]; zs = lg[:, 2]
                for k in range(NR):
                    left = q.L[a, k:].sum() if look else q.L[a, k] * 1.15; dz = z - zs; dr = rs - r; near = (dz > .004) & (np.hypot(dz, dr) < left); f = ang[a, k]
                    if near.any(): f = max(f, float(np.arctan2(dr[near], dz[near]).max()))
                    f = min(f, 1.45); out[a, k] = f; r += math.sin(f) * q.L[a, k]; z -= math.cos(f) * q.L[a, k]
            return out
        want = over(pref, True); want = np.maximum(want, (np.roll(want, 1, 0) + 2 * want + np.roll(want, -1, 0)) / 4) if sp > 2 else want; om = 24 - 13 * q.k[None]; h = dt / 4
        for _ in range(4): q.v += h * (om * om * (want - q.a) - 2 * .62 * om * q.v); q.a += h * q.v
        a = over(q.a, False); side = np.arctan(.80 * (tg @ w) * 1.15 / 9.81)[:, None] * ss(0, .7, q.k)[None] * .62 + sway * .5
        for k in range(NR): e = d * np.sin(a[:, k:k + 1]) + tg * np.sin(side[:, k:k + 1]) * np.cos(a[:, k:k + 1]) - A(0, 0, 1) * (np.cos(a[:, k:k + 1]) * np.cos(side[:, k:k + 1])); q.S[:, k + 1] = q.S[:, k] + e * q.L[:, k:k + 1]
# threads: points hung from her, pulled down, blown, kept apart and off her
class Threads:
    def __init__(q, m, SJ, HJ): q.m = m; q.S0, q.H0 = SJ, HJ; q.S, q.H = SJ.copy(), HJ.copy(); q.vS, q.vH = np.zeros_like(SJ), np.zeros_like(HJ); q.lS = np.linalg.norm(np.diff(SJ, axis=1), axis=2); q.lH = np.linalg.norm(np.diff(HJ, axis=1), axis=2); q.aS = np.linalg.norm(np.roll(SJ, -1, 0) - SJ, axis=2); q.aH = np.linalg.norm(np.diff(HJ, axis=0), axis=2)
    def capsule(q, X, a, b, r, k=1.): d = b - a; u = np.clip(((X - a) @ d) / (d @ d), 0, 1); c_ = a + u[..., None] * d; v = X - c_; l = np.linalg.norm(v, axis=-1); push = np.maximum(0, r - l); X += v / np.maximum(l, 1e-6)[..., None] * push[..., None] * k
    def step(q, D, P, dt, wind, t):
        m = q.m; at = lambda X0, b: (X0 - m.T[b]) @ D[b].T + P[b]; n = 6; h = dt / n
        for z in range(n):
            for X, Ve, X0, L, ac, b, kd, clo in ((q.H, q.vH, q.H0, q.lH, q.aH, 'head', 1.9, 0),):
                old = X.copy(); r = np.arange(X.shape[1]); i = np.arange(X.shape[0])[:, None]; g = np.stack([np.sin(t * 5.1 + i * 1.7 + r * .9) * .5 + .5 * np.sin(t * 9.7 + i * 2.9 - r * .7), np.cos(t * 6.3 + i * 2.3 + r * .6), .6 * np.sin(t * 7.7 + i * 1.1 - r * 1.3)], -1); air = wind(t) * (1 + .22 * g[..., :1]) + g * (.10 + .10 * np.linalg.norm(wind(t))); Ve += h * (A(0, 0, -9.81) + kd * (air - Ve)); home = at(X0, b); st = 26. if clo else 18.; Ve[:, 1:] += h * st * (home[:, 1:] - X[:, 1:]) * np.linspace(1, .22, X.shape[1] - 1)[None, :, None] * (1. if clo else .8); X += h * Ve; X[:, 0] = home[:, 0]; Rw = D[b]
                for it in range(6):
                    for k in range(X.shape[1] - 1): v = X[:, k + 1] - X[:, k]; l = np.linalg.norm(v, axis=1, keepdims=True); e = (l - L[:, k:k + 1]) / l * v; X[:, k + 1] -= e * (1 if k == 0 else .6); X[:, k] += 0 if k == 0 else e * .4
                    if clo: v = np.roll(X, -1, 0) - X; l = np.linalg.norm(v, axis=2); w = np.where(l > ac * 1.14, l - ac * 1.14, np.where(l < ac * .5, l - ac * .5, 0)) / np.maximum(l, 1e-6) * .45; w[:, 0] = 0; e = v * w[..., None]; X += e; X -= np.roll(e, 1, 0)
                    else: v = X[1:] - X[:-1]; l = np.linalg.norm(v, axis=2); w = np.where(l > ac * 1.5, l - ac * 1.5, np.where(l < ac * .5, l - ac * .5, 0)) / np.maximum(l, 1e-6) * .4; w[:, 0] = 0; e = v * w[..., None]; X[:-1] += e; X[1:] -= e
                    if clo:
                        for sd in ('.L', '.R'):
                            hp, kn, an, to = P['upperleg01' + sd], P['lowerleg01' + sd], P['foot' + sd], P['toe1-1' + sd]; q.capsule(X[:, 1:], hp, kn, .118); q.capsule(X[:, 1:], kn, an, .094); q.capsule(X[:, 1:], an, to, .075); M = (X[:, 1:] + X[:, :-1]) / 2; M0 = M.copy(); q.capsule(M, hp, kn, .112); q.capsule(M, kn, an, .090); e = M - M0; X[:, 1:] += e; X[:, 1:-1] += e[:, 1:] * .6; M = (X + np.roll(X, -1, 0)) / 2; M0 = M.copy(); q.capsule(M, hp, kn, .112); q.capsule(M, kn, an, .090); e = (M - M0) * .8; e[:, 0] = 0; X += e; X += np.roll(e, 1, 0)
                        X[:, 1:, 2] = np.maximum(X[:, 1:, 2], .035)
                    else:
                        q.capsule(X[:, 1:], P['spine03'] + D['spine03'] @ A(0, -.03, 0), P['spine01'] + D['spine01'] @ A(0, -.02, -.02), .118); q.capsule(X[:, 1:], P['upperarm01.L'] + D['spine01'] @ A(-.03, .0, -.01), P['upperarm01.R'] + D['spine01'] @ A(.03, .0, -.01), .066); q.capsule(X[:, 1:], P['neck01'], P['head'], .060)
                loc = (X - P['spine01']) @ D['spine01'] + m.T['spine01']; on = (np.abs(loc[..., 0]) < .165) & (loc[..., 2] > .95) & (loc[..., 2] < 1.40) & (np.abs(X0[..., 0]) < .165) & (X0[..., 2] < 1.40); fr = X0[..., 1] < -.058; ly = np.where(on & fr, np.minimum(loc[..., 1], X0[..., 1] - .016), np.where(on, np.maximum(loc[..., 1], X0[..., 1] + .010), loc[..., 1])); loc[..., 1] = ly; X[:] = (loc - m.T['spine01']) @ D['spine01'].T + P['spine01']   # it lies on the dress, before and behind, as deep as it was made to lie
                X[:, 0] = home[:, 0]; Ve[:] = np.clip((X - old) / h, -14, 14)
    def turns(q, D):   # what each bone of a thread is turned by
        out = {}
        for X, X0, nm, clo in ((q.S, q.S0, sk, 1), (q.H, q.H0, hk, 0)):
            mid = lambda Y: (Y[:, 1:] + Y[:, :-1]) / 2; side = (lambda Y: np.roll(mid(Y), -1, 0) - np.roll(mid(Y), 1, 0)) if clo else (lambda Y: mid(Y)[[*range(1, len(Y)), len(Y) - 1]] - mid(Y)[[0, *range(len(Y) - 1)]]); R = frame(np.diff(X, axis=1), side(X)) @ np.swapaxes(frame(np.diff(X0, axis=1), side(X0)), -1, -2)
            for i in range(X.shape[0]):
                for r in range(X.shape[1] - 1): out[nm(i, r)] = R[i, r]
        return out
def clips(bones, SJ, HJ):
    m = Mover(bones, None); k = Clips(m); th = Threads(m, SJ, HJ); dr = Skirt(m, SJ); th.S = dr.S; out = {}; feet = {}; end = {}
    air = {'run': lambda t: A(0, V, .15), 'x': lambda t: A(.30 * math.sin(t * 1.05) + .25 * math.sin(t * 2.51), .20 * math.sin(t * 1.57 + 1), 0)}
    def play(name, turns_, warm):
        L, f = k.LEN[name], k.FPS[name]; n = round(L * f); fn = getattr(k, name); fr = []; w = air.get(name, air['x']); per = L if name != 'run' else T
        for i in range(-round(warm * f), n * turns_ + 1):
            t = i / f; D, P = m.solve(fn(t % L if name in k.LOOP else min(max(t, 0), L))); q = t * TAU / L if name in ('stand', 'hold') else t; th.step(D, P, 1 / f, w, q if name in ('stand', 'hold') else t); dr.step(D, P, 1 / f, w, t); D = dict(D); D.update(th.turns(D)); fr.append((D, P))
        fr = fr[-(n + 1):]
        if name in k.LOOP: # the threads do not come round exactly to where they were: the difference is let out along the loop
            a, b = fr[0][0], fr[-1][0]
            for i, (D, P) in enumerate(fr):
                for x in D:
                    if x[:2] in ('sk', 'hr'): D[x] = slerp(np.eye(3), a[x] @ b[x].T, i / n) @ D[x] if i < n else a[x]
        return fr, L
    st = lambda: (dr.a.copy(), th.H.copy(), dr.v.copy(), th.vH.copy())
    def put(q): dr.a[:], th.H[:], dr.v[:], th.vH[:] = q
    out['stand'] = play('stand', 2, 3); a = st(); out['peek'] = play('peek', 1, .5); b = st(); out['hold'] = play('hold', 2, 0); put(b); out['back'] = play('back', 1, 0); put(a); out['run'] = play('run', 9, 0); print('legs too short by', round(m.miss * 1000, 1), 'mm at most'); return m, out
def skinned(prims, names, m, fr):
    D, P = fr; PP = dict(P); 
    for b, p, q in m.bones:
        if b not in PP: PP[b] = PP[q] + D[q] @ (m.T[b] - m.T[q])
    R = np.stack([D[b] for b in names]); O = np.stack([PP[b] - D[b] @ m.T[b] for b in names]); out = []
    for p in prims:
        W = p['W']; o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= np.maximum(w.sum(1, keepdims=True), 1e-9); Q = sum(w[:, i:i + 1] * (np.einsum('nij,nj->ni', R[o[:, i]], p['P']) + O[o[:, i]]) for i in range(4)); out.append(Q)
    return out
# grey pictures: the shape, without any of the game's help
def shoot(prims, places, name, views, res=(620, 900)):
    sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]; sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x, sc.render.resolution_y = res; sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.32, .34, .36, 1); sc.view_settings.view_transform = 'Standard'
    for p, Q in zip(prims, places):
        o = mesh(p['mat'], Q, p['F']); me = o.data; [setattr(f, 'use_smooth', True) for f in me.polygons]; mt = bpy.data.materials.new(p['mat']); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']; g = {'hair': .10, 'skin': .42, 'eye': .5, 'lash': .03, 'mouth': .2, 'flesh': .42}.get(p['mat'], .55); bs.inputs['Base Color'].default_value = (g, g, g, 1); bs.inputs['Roughness'].default_value = .8; me.materials.append(mt)
        if p['UV'] is not None: l = me.uv_layers.new(name='u'); l.data.foreach_set('uv', p['UV'].ravel())
        if p['mat'] == 'hair': im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(os.path.join(c.OUT, 'watcher_hair_c.png'))); nt.links.new(im.outputs['Alpha'], bs.inputs['Alpha'])
        if p['mat'] == 'eye': im = nt.nodes.new('ShaderNodeTexImage'); im.image = bpy.data.images.load(os.path.abspath(os.path.join(c.OUT, 'watcher_eye_c.png'))); nt.links.new(im.outputs['Color'], bs.inputs['Base Color'])
        if p['mat'] == 'veil': bs.inputs['Alpha'].default_value = .55
    fl = mesh('floor', [(-4, -4, 0), (4, -4, 0), (4, 4, 0), (-4, 4, 0)], [(0, 1, 2, 3)]); fl.data.materials.append(bpy.data.materials.new('f')); ld = bpy.data.lights.new('s', 'SUN'); ld.energy = 3.2; ld.angle = .15; lo = bpy.data.objects.new('s', ld); sc.collection.objects.link(lo); lo.rotation_euler = (.75, .15, -.7); cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co
    for i, (at, eye, lens) in enumerate(views): cd.lens = lens; co.location = eye; co.rotation_euler = (Vector(at) - Vector(eye)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.abspath(os.path.join(c.OUT, f'shot_{name}_{i}.png')); bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    t0 = time.time(); pk = os.path.join(c.OUT, 'watcher.pkl')
    if not os.environ.get('CLIPS'):   # CLIPS=1: the body as it was made last time, only the clips made again
        m = Watcher('watcher')
        for step in ('head', 'paint', 'skin', 'eyes', 'lashes', 'solid', 'pieces', 'flesh', 'hair', 'strings', 'shade', 'write'): getattr(m, step)(); print('watcher', step, round(time.time() - t0, 1), 's', flush=True)
        pickle.dump((m.prims, m.bones, m.names, m.SJ, m.HJ), open(pk, 'wb'))
    prims, bones, names, SJ, HJ = pickle.load(open(pk, 'rb')); mv, cl = clips(bones, SJ, HJ); print('clips', round(time.time() - t0, 1), 's', flush=True); C = A([1, 0, 0], [0, 0, 1], [0, -1, 0]) if False else np.array([[1., 0, 0], [0, 0, 1], [0, -1, 0]]); J = dict(v=V, T=T, clips={}); par = mv.par
    for n, (fr, L) in cl.items():
        tr = {}
        for b in names: q = np.array([quat(C @ ((D[par[b]].T if par[b] else np.eye(3)) @ D[b]) @ C.T) for D, _ in fr]); 
        for b in names:
            q = np.array([quat(C @ ((D[par[b]].T if par[b] else np.eye(3)) @ D[b]) @ C.T) for D, _ in fr])
            for i in range(1, len(q)): q[i] *= -1 if q[i] @ q[i - 1] < 0 else 1
            tr[b] = q.round(5).ravel().tolist()
        J['clips'][n] = dict(L=L, n=len(fr), rot=tr, root=(np.array([P['root'] for _, P in fr]) @ C.T).round(5).ravel().tolist())
    json.dump(J, open(os.path.join(c.OUT, 'watcher_clips.json'), 'w'))
    if os.environ.get('SHOT'):
        W = os.environ['SHOT'].split(','); [prims.__setitem__(i, dict(p, UV=p['UV'])) for i, p in enumerate(prims)]; full = lambda y: [((0, 0, .88), (0, -3.4, 1.15), 62), ((0, 0, .88), (3.3, -.5, 1.15), 62), ((0, 0, .88), (-1.6, 3.0, 1.15), 62)]
        if 'rest' in W: shoot(prims, [p['P'] for p in prims], 'rest', full(0) + [((0, -.05, 1.55), (.18, -.75, 1.58), 70), ((0, 0, .15), (.6, -1.0, .4), 60), ((.3, 0, .85), (1.0, -.7, .95), 70)])
        for w in W:
            if ':' in w: n, i = w.split(':'); fr = cl[n][0]; shoot(prims, skinned(prims, names, mv, fr[int(float(i) * (len(fr) - 1))]), f'{n}{i}', full(0)[:3])
        print('shot', round(time.time() - t0, 1), 's')
