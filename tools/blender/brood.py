# The two that sit by the quarry pool. One body for both, grown from the base the people and the drummers are grown from: thin in the waist, ribbed, long in the arm and shin, with webbed hands and feet far too
# large for it; for a head a long smooth hood, blunt at the end, with a fringe of pale feelers hanging under it and ten plumes of gill sweeping back from behind it (the owner's pictures, 28 December 2026).
#   FALLOW_MH=<folder> python tools/blender/brood.py <out folder>        then: node tools/drummers-pack.mjs <out folder> brood
import sys, os, math, json, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, bpy, drummers as dr, callers as c, mh
from callers import A, nrm, fbm, noise, cell, ss, turn, onto, normals, Sub
FAST = dr.FAST; MIX = {k: v for k, v in dr.GAUNT.items() if 'fingers' not in k}; MIX.update({'macrodetails/universal-male-young-minmuscle-minweight': .40, 'macrodetails/universal-male-young-averagemuscle-minweight': .60, 'armslegs/l-hand-fingers-length-incr': 1., 'armslegs/r-hand-fingers-length-incr': 1.})
c.WAYS['brood'] = dict(mix=MIX, seed=29, tone=(.3, .25, .2), leg=1., sex=1, r=((-.36, -.62, -.62), (.04, -.52, -.80)), l=((.36, -.62, -.62), (-.04, -.52, -.80)))
old_home = c.home
def home(b):
    sd = b[-2:] if b[-2:] in ('.L', '.R') else ''; q = b[:-2] if sd else b
    if q.startswith('toe'): return f"{q[:4]}-{'1' if q.endswith('-1') else '2'}{sd}"
    if q.startswith('foot'): return 'foot' + sd
    if q.startswith('lowerleg'): return 'lowerleg01' + sd
    if q.startswith('upperleg'): return 'upperleg01' + sd
    return old_home(b)
c.home = home; NG, NF, KG, KF = 10, 7, 4, 3; L_ = ('.L', '.R')
class Brood(dr.Drummer):
    half = False
    # longer in the arm and the shin; the foot drawn out into five long toes, fanned
    def tall(s, w):
        dr.ARM = 1.10; dr.Drummer.tall(s, w); J = dict(s.J); n = len(s.calm); W = {b: (lambda a, l: (np.add.at(a, l[:, 0].astype(int), l[:, 1]), a)[1])(np.zeros(n), np.array(l)) for b, l in mh.weights().items()}; tot = np.maximum(sum(W.values()), 1e-9); kn = J['lowerleg01.L'][0][2]; hp = J['upperleg01.L'][0][2] - .05
        up = lambda q: np.concatenate([q[..., :2], (np.interp(q[..., 2:], [0, .06, kn, hp], [0, .06, kn + .055, hp + .085]) + np.maximum(q[..., 2:] - hp, 0))], -1); move = {}
        q = s.calm.copy(); slim = np.exp(-((q[:, 2] - J['spine04'][0][2] - .02) / .10) ** 2) * (np.abs(q[:, 0]) < .22); q[:, 0] *= 1 - .17 * slim; q[:, 1] = q[:, 1] * (1 - .13 * slim)
        for sd, sg in (('.L', 1), ('.R', -1)):
            a = J['foot' + sd][0]; bs = {i: J[f'toe{i}-1{sd}'][0] for i in range(1, 6)}; mid = np.mean(list(bs.values()), 0); ln = a[1] - mid[1]
            def foot(p, a=a, ln=ln, mid=mid): u = np.clip((a[1] - p[..., 1:2]) / ln, 0, 1); return np.concatenate([p[..., :1] + (p[..., :1] - mid[0]) * .55 * u + sg * .02 * u, p[..., 1:2] - .075 * u, p[..., 2:] * (1 - .32 * u)], -1)
            for i in range(1, 6):
                b0 = bs[i]; nb = foot(b0); ang = ({1: -.42, 2: -.16, 3: .04, 4: .25, 5: .50}[i]) * sg; dn = A(math.sin(ang), -math.cos(ang), 0); sc = {1: 2.5, 2: 4.4, 3: 5.2, 4: 5.4, 5: 4.8}[i]; th = .72 if i == 1 else 1.
                def toe(p, b0=b0, nb=nb, dn=dn, sc=sc, th=th): d = p - b0; al = -d[..., 1:2]; return nb + dn * (al * np.where(al > 0, sc, 1.)) + A(dn[1] * -1, dn[0], 0) * d[..., :1] * th + A(0, 0, 1) * (d[..., 2:] * .85 - .006 * np.clip(al * sc / .1, 0, 1))
                for b in W:
                    if b.startswith(f'toe{i}-') and b.endswith(sd): move[b] = toe
            for b in W:
                if b.startswith('foot') and b.endswith(sd): move[b] = foot
            w0 = J['wrist' + sd][0]; big = lambda p, w0=w0: w0 + (p - w0) * 1.36
            for b in W:
                if b.endswith(sd) and b.startswith(('metacarpal', 'finger', 'wrist')): move[b] = big
        thigh = np.maximum(ss(kn - .02, kn + .10, q[:, 2]) * ss(hp + .06, hp - .06, q[:, 2]), 0) * (np.abs(q[:, 0]) < .3)
        for sd, sg in (('.L', 1), ('.R', -1)): m = np.sign(q[:, 0]) == sg; f_ = (q[:, 2] - kn) / (hp - kn); cx = J['lowerleg01' + sd][0] * (1 - f_)[:, None] + J['upperleg01' + sd][0] * f_[:, None]; q[m, :2] += ((q - cx)[:, :2] * (.16 * thigh)[:, None])[m]
        out = np.zeros_like(q); done = np.zeros(n)
        for b, f in move.items(): a = W[b] / tot; out += a[:, None] * f(q); done += a
        s.calm = up(out + (1 - done)[:, None] * q); s.J = {b: (up(move[b](p[None])[0] if b in move else p), up(move[b](t[None])[0] if b in move else t), k) for b, (p, t, k) in J.items()}
    def stand(s):
        R, T, J, extra = {}, {}, s.J, {}
        for sd, sg in (('.R', -1), ('.L', 1)):
            u_, fo = s.w['r' if sg < 0 else 'l']; sh, el, wr = J['upperarm01' + sd][0], J['lowerarm01' + sd][0], J['wrist' + sd][0]; r1 = onto(el - sh, A(*u_)); r2 = onto(r1 @ (wr - el), A(*fo)); extra['upperarm01' + sd] = r1; extra['lowerarm01' + sd] = r2
            for i in range(1, 6):
                for k in (1, 2, 3): extra[f'finger{i}-{k}{sd}'] = ('curl', .10, (0 if k > 1 else [.10, -.30, -.10, .12, .36][i - 1]))
            extra['upperleg01' + sd] = turn(A(0, 0, 1), .30 * sg) @ turn(A(1, 0, 0), -1.25); extra['lowerleg01' + sd] = turn(A(1, 0, 0), 1.45)
        extra['spine03'] = turn(A(1, 0, 0), .10); extra['spine01'] = turn(A(1, 0, 0), .10); seen = []; go = lambda b: b in seen or ((go(J[b][2]) if J[b][2] else 0), seen.append(b)); [go(b) for b in J]
        for pas in (0, 1):
            R.clear(); T.clear()
            for b in seen:
                h, t, p = J[b]; pr = R.get(p, np.eye(3)) if p else np.eye(3); q = extra.get(b, np.eye(3))
                if isinstance(q, tuple):
                    sd = b[-2:]; sg = 1 if sd == '.L' else -1; k = nrm(J['finger2-1' + sd][0] - J['finger5-1' + sd][0]); d = nrm(J['finger3-1' + sd][0] - J['wrist' + sd][0]); pn = nrm(np.cross(k, d)); ax = k if not b.startswith('finger1') else nrm(np.cross(pn, nrm(J['finger1-3' + sd][1] - J['finger1-1' + sd][0]))); fan = turn(pr @ pn, q[2] * np.sign(np.cross(pn, d) @ -k)); q = fan @ turn(pr @ ax, q[1] * s.sign(b, sd, ax, pn))
                R[b] = q @ pr; T[b] = (T[p] + pr @ (h - J[p][0])) if p else h.copy()
            if pas == 0:
                for sd in L_: f = nrm(T['wrist' + sd] - T['lowerarm01' + sd]); k = nrm(T['finger2-1' + sd] - T['finger5-1' + sd]); k = nrm(k - f * (k @ f)); want = A(-1 if sd == '.L' else 1, 0, 0); want = nrm(want - f * (want @ f)); a = math.atan2(np.cross(k, want) @ f, k @ want); print('palm', sd, round(a, 2)); extra['lowerarm02' + sd] = turn(f, a * .5); extra['wrist' + sd] = turn(f, a * .5)
        s.R, s.T = R, T; s.neck0 = J['neck03'][0][2]
    # the bones it has beside a man's: the plumes and the feelers
    def grow(s):
        s.L = nrm(A(0, -.80, -.60)); s.U = nrm(A(0, -.60, .80)); s.O = s.T['neck03'] + s.L * .005 + A(0, 0, .02); rng = s.rng; new = []; s.G = []; s.Fr = []
        for j in range(NG):   # five to a side: where it starts, which way it goes first, which way it bends, how long
            sg = 1 if j % 2 else -1; k = j // 2; an = [.22, .62, 1.02, 1.50, 1.98][k]; v = [.155, .175, .20, .235, .29][k]; ln = [.66, .74, .62, .46, .34][k] * (.92 + .16 * rng.random()); p = s.hood(v, sg * an)[0]; out = nrm(p - (s.O + s.L * .10)); a0 = nrm(out * .62 + s.U * .46 - s.L * .42); en = nrm(-s.L * .86 + s.U * (.40 - .23 * k) + A(1, 0, 0) * sg * (.16 + .15 * k) + A(0, 0, -.10 - .05 * k)); X = [p - a0 * .012]; d = a0; N = 40
            for i in range(N): u = i / N; d = nrm(a0 * (1 - ss(.02, .55, u)) + en * ss(.02, .55, u) + s.U * .25 * math.sin(u * 5.2 + k) * u); X.append(X[-1] + d * ln / N)
            X = np.array(X); side = nrm(A(1, 0, 0) * sg * (.35 + .22 * k) - s.U * (.75 - .1 * k)); s.G.append(dict(X=X, side=side, ln=ln, k=k, sg=sg)); at = [0, 9, 20, 30]
            for q in range(KG): new.append((f'gill{j}-{q}', X[at[q]], 'head' if q == 0 else f'gill{j}-{q - 1}'))
        for j in range(NF):
            u = (j - (NF - 1) / 2) / ((NF - 1) / 2); r = s.hood(.80 - .20 * abs(u) ** 1.5, math.pi)[0] + A(1, 0, 0) * u * .066 + s.U * .010
            for q in range(KF): new.append((f'feel{j}-{q}', r - A(0, 0, 1) * (.02 + .085 * q), 'head' if q == 0 else f'feel{j}-{q - 1}'))
        for b, p, par in new: s.names.append(b); s.bones.append((b, [float(x) for x in p], par)); s.T[b] = np.array(p); s.R[b] = np.eye(3)
        s.W = np.concatenate([s.W, np.zeros((len(s.W), len(new)))], 1); s.one = lambda b, m: np.tile(np.eye(len(s.names))[s.names.index(b)], (m, 1))
    # the hood: a place on it, v from the nape (0) to the end of the snout (1), a round from the top. Its top is domed and its underside drawn up, with a brim
    def hood(s, v, a):
        v = np.asarray(v, float); a = np.asarray(a, float); ln = .52; w = np.interp(v, [0, .06, .18, .40, .62, .80, .92, .975, 1], [.004, .052, .080, .110, .106, .085, .060, .035, .002]); h = np.interp(v, [0, .06, .18, .40, .62, .80, .92, .975, 1], [.004, .054, .082, .100, .092, .070, .046, .025, .001]); lo = np.interp(v, [0, .06, .2, .45, .7, .9, 1], [.004, .056, .062, .042, .018, .010, .001]); cs, sn = np.cos(a), np.sin(a); y = np.where(cs > 0, h * np.abs(cs) ** .92, -lo * np.abs(cs) ** .7 + .028 * ss(.45, .75, v) * ss(1., .9, v) * ss(.3, .95, -cs)); x = w * np.sign(sn) * np.abs(sn) ** .88
        c_ = s.O + (v * ln - .075)[..., None] * s.L + (-.050 * v ** 2 + .012 * np.sin(v * 3.1))[..., None] * s.U; return (c_ + x[..., None] * A(1, 0, 0) + y[..., None] * s.U,)
    def head(s):
        nu, nv = 96, 84; U, V = np.meshgrid(np.arange(nu + 1) / nu, np.arange(nv + 1) / nv); vv = V * .996 + .001; vv = np.where(vv > .85, .85 + .15 * np.sin((vv - .85) / .15 * np.pi / 2) ** .9, vv); P0 = s.hood(np.clip(vv, 0, .9995), (U - .5) * 2 * np.pi)[0].reshape(-1, 3); ix = lambda j, i: j * (nu + 1) + i; F = np.array([[ix(j, i), ix(j + 1, i), ix(j + 1, i + 1), ix(j, i + 1)] for j in range(nv) for i in range(nu)]); UV = np.stack([U, V], -1).reshape(-1, 2)[F]; N0 = normals(P0, F); seam = np.arange(nv + 1) * (nu + 1); m_ = nrm(N0[seam] + N0[seam + nu]); N0[seam] = N0[seam + nu] = m_
        if (N0 * (P0 - s.O - s.L * .17)).sum() < 0: F = F[:, ::-1]; UV = UV[:, ::-1]; N0 = -N0
        lv = (P0 - s.O) @ s.L
        def rel(p): l = (p - s.O) @ s.L; h = (p - s.O) @ s.U; r = np.stack([p[:, 0] * 34, l * 8, h * 34], 1); rg = (1 - np.abs(2 * fbm(r, 1., 205, 3) - 1)) ** 4 * ss(.16, .0, l); c1 = cell(p, 210, 13); c2 = cell(p, 95, 17); dr = ss(.40, .62, fbm(p, 21, 203, 3)); return .0042 * (fbm(p, 13, 201, 3) - .5) * 2, .0006 * np.exp(-(c1 / .38) ** 2) + .0013 * np.exp(-(c2 / .33) ** 2) * dr + .0019 * rg + .0006 * (fbm(p, 150, 207, 3) - .5) * 2, rg, l
        l, f, _, _ = rel(P0); P = P0 + N0 * (l + .5 * f)[:, None]; H = W = dr.TW // 2; (pp, nn), on = s.raster(F, UV, [P + A(0, 0, 9), N0], W, H); p = pp[on].astype(float) - A(0, 0, 9); no = nn[on].astype(float); l, f, rg, lv = rel(p); hh = np.zeros((H, W)); hh[on] = f; b = fbm(p, 9, 211, 3); m = fbm(p, 42, 213, 3); fi = fbm(p, 180, 215, 2); und = ss(.1, -.5, no @ s.U) * ss(.10, .22, lv)
        col = A(.092, .096, .106) * (1 + .9 * (b - .5) + .9 * (m - .5) + .5 * (fi - .5))[:, None]; sp = np.exp(-(cell(p, 130, 221) / .24) ** 2) * ss(.45, .6, fbm(p, 24, 223, 2)); col = col + sp[:, None] * A(.13, .125, .115); br = ss(.55, .72, fbm(p, 16, 225, 3)); col = col * (1 - .45 * br[:, None] * A(.4, .7, 1.)); col = col * (1 - .4 * rg)[:, None]; col = col * (1 - .85 * und[:, None]) + .85 * und[:, None] * A(.30, .125, .105) * (.6 + .8 * m)[:, None]; ro = .40 + .32 * (m - .5) + .2 * (fi - .5); cd = cell(p, 160, 25); bd = ss(.31, .22, cd) * ss(.46, .58, fbm(p, 17, 227, 2)) * (und < .5); hh[on] += .0012 * np.sqrt(np.clip(1 - (cd / .31) ** 2, 0, 1)) * bd; ro = ro * (1 - bd) + .05 * bd
        s.pics('hood', on, col, hh, ro, .42 / H); s.put('hood', P, F, s.one('head', len(P)), N0, np.ones((len(P), 3)), UV)
    # one picture for all that is thin: three plumes' films, and the skin between the fingers. Across, the stem is at the left; below the ragged edge there is nothing
    def film(s):
        rng = s.rng; H, W = (512, 512) if FAST else (1024, 1024); img = np.zeros((H, W, 3)); al = np.zeros((H, W)); ve = np.zeros((H, W)); yy, xx = np.mgrid[0:H, 0:W]; cw = W // 4; s.edge = []
        def vein(x0, y0, a, w, ln, dep, q):   # drawn as it goes, forking
            n = int(ln * H / 5); x, y = x0, y0
            for i in range(n):
                a += rng.normal(0, .055) + .006 * (1 if a < .9 else -1); x += math.sin(a) * 5 * (W / 1024) ; y += math.cos(a) * 5 * (H / 1024); ww = w * (1 - .75 * i / n) * W / 1024
                if x < q * cw + 1 or x > (q + 1) * cw - 2 or y < 2 or y > H - 3: return
                r = int(ww * 2 + 2); y0_, y1_, x0_, x1_ = max(0, int(y) - r), min(H, int(y) + r + 1), max(q * cw, int(x) - r), min((q + 1) * cw, int(x) + r + 1); d = np.hypot(yy[y0_:y1_, x0_:x1_] - y, xx[y0_:y1_, x0_:x1_] - x); ve[y0_:y1_, x0_:x1_] = np.maximum(ve[y0_:y1_, x0_:x1_], np.clip(ww + .6 - d, 0, 1) * (.55 + .45 * min(1, ww / 2.5)))
                if dep and rng.random() < .13: vein(x, y, a + rng.choice([-1, 1]) * rng.uniform(.25, .6), ww * 1024 / W * .62, ln * (1 - i / n) * .62, dep - 1, q)
        for q in range(4):
            for y in np.arange(.004, .97, .020 if q < 3 else .045): vein(q * cw + 1, y * H, rng.uniform(.62, .95) if q < 3 else rng.uniform(.9, 1.4), rng.uniform(2.0, 3.6), rng.uniform(.26, .5), 3, q)
            y = np.arange(H) / H; P2 = np.stack([y * 9, np.full(H, q * 7.), np.zeros(H)], 1); lob = fbm(P2, 1., 31, 3); jag = (np.abs(((y * 21 + 2 * fbm(P2, .6, 33, 2)) % 1) - .5) * 2); e = (.44 + .62 * lob) * np.interp(y, [0, .06, .30, .62, .88, 1], [.10, .46, .92, .80, .34, .06]) + .13 * (jag ** 2.2 - .4) * np.interp(y, [0, .1, 1], [.2, 1, .8]) + .05 * (fbm(P2, 7, 35, 3) - .5)
            if q == 3: e = np.ones(H)
            X = (xx[:, q * cw:(q + 1) * cw] - q * cw + .5) / cw; Q = np.stack([X * 3 + q * 9, yy[:, :cw] / H * 11, 0 * X], -1).reshape(-1, 3); n1 = fbm(Q, 1., 41, 4).reshape(H, cw); n2 = fbm(Q, 6., 43, 3).reshape(H, cw); hole = (n2 < .305) & (X > .35) if q < 3 else np.zeros((H, cw), bool); v_ = ve[:, q * cw:(q + 1) * cw]; al[:, q * cw:(q + 1) * cw] = np.where((X < np.clip(e, .02, .97)[:, None] + .05 * (v_ > .3)) & ~(hole & (v_ < .3)), 1, 0); t = np.clip(X / np.maximum(e, .1)[:, None], 0, 1) + .55 * (n1 - .5)
            am, aq, pl = A(.42, .215, .120), A(.300, .385, .345), A(.50, .43, .33); k = ss(.18, .62, t)[..., None]; C = am * (1 - k) + aq * k; rimk = ss(.80, 1.0, t)[..., None] * .6; C = C * (1 - rimk) + pl * rimk; C = C if q < 3 else A(.30, .385, .345) * (1 - .4 * (1 - k)) ; C = C * (.70 + .6 * n2 + .35 * (n1 - .5))[..., None]; C = C * (1 - .85 * v_[..., None]) + .85 * v_[..., None] * (A(.22, .070, .040) if q < 3 else A(.25, .17, .14)); img[:, q * cw:(q + 1) * cw] = C; s.edge.append(e)
        s.film_h = ve * .0011; H_ = s.film_h; tx = .20 / cw; dx = (np.roll(H_, -1, 1) - np.roll(H_, 1, 1)) / (2 * tx); dy = (np.roll(H_, -1, 0) - np.roll(H_, 1, 0)) / (2 * tx); N = nrm(np.stack([-np.clip(dx, -1.4, 1.4), np.clip(dy, -1.4, 1.4), np.ones_like(dx)], -1)); s.pic('film_c', img, srgb=True, alpha=al); s.pic('film_n', N * .5 + .5); s.pic('film_r', np.stack([np.ones_like(ve), .30 + .25 * ve, np.zeros_like(ve)], -1), half=True); print('  film', round(al.mean(), 2), 'covered', flush=True)
    def gills(s):
        rng = s.rng
        for j, g in enumerate(s.G):
            X = g['X']; n = len(X); T = nrm(np.gradient(X, axis=0)); u = np.linspace(0, 1, n); Wt = np.zeros((n, len(s.names)))
            for i in range(n):
                q = np.interp(i, [0, 9, 20, 30, 40], [0, 1, 2, 3, 3.4]) - .5; a = int(np.clip(math.floor(q), 0, KG - 1)); b = min(a + 1, KG - 1); f = np.clip(q - a, 0, 1); Wt[i, s.names.index(f'gill{j}-{a}')] += 1 - f; Wt[i, s.names.index(f'gill{j}-{b}')] += f
            h_ = ss(.03, .0, u); Wt *= (1 - h_)[:, None]; Wt[:, s.names.index('head')] += h_; S = nrm(g['side'] - T * (T @ g['side'])[:, None]); B = np.cross(T, S); r = (.0165 if g['k'] < 3 else .0125) * (1 - u) ** .8 + .0016; r = r * (1 + .55 * ss(.12, .0, u)); na = 14; rows = []; col = []
            for i in range(n):
                th = np.linspace(0, 2 * np.pi, na, False); wr = 1 + .07 * math.sin(i * 2.7) + .10 * np.sin(th * 3 + i * .7); rows.append(X[i] + (np.cos(th) * r[i] * wr)[:, None] * S[i] + (np.sin(th) * r[i] * .85 * wr)[:, None] * B[i]); k = ss(.08, .55, u[i]); cc = A(.125, .105, .105) * (1 - k) + A(.27, .165, .120) * k; col.append(np.tile(cc, (na, 1)) * rng.uniform(.7, 1.3, (na, 1)))
            P = np.concatenate(rows); F = np.array([[i * na + a, i * na + (a + 1) % na, (i + 1) * na + (a + 1) % na, (i + 1) * na + a] for i in range(n - 1) for a in range(na)]); N = normals(P, F); c0 = np.repeat(X, na, 0)
            if (N * (P - c0)).sum() < 0: F = F[:, ::-1]; N = -N
            s.put('stem', P, F, np.repeat(Wt, na, 0), N, np.concatenate(col), None)
            # the film, ruffled along its edge; and a narrower one on the other side of the stem
            for sidek, (wd, reg) in enumerate(((.245 * (.75 + .35 * rng.random()) * [1, 1, .88, .66, .5][g['k']], (j * 7) % 3), (.075 * [1, 1, .9, .7, .6][g['k']], (j * 7 + 1) % 3))):
                m = 12; sd = S if sidek == 0 else -S * .8 + B * .6; ph = rng.uniform(0, 6.28); P = []; UV = []; C = []
                for i in range(n):
                    for a in range(m + 1): x = a / m; droop = A(0, 0, -1) * .22 * x * x * wd; ruf = B[i] * (math.sin(u[i] * 23 + ph + 2.2 * x) * .020 + math.sin(u[i] * 51 + ph * 2) * .008) * x ** 1.3 * min(1, wd / .15); P.append(X[i] + sd[i] * (r[i] * .6 + x * wd) + ruf + droop + T[i] * .30 * x * wd); UV.append(((reg + .004 + .992 * x) / 4, 1 - (.004 + .992 * u[i]))); C.append(np.ones(3) * (.62 + .38 * x))
                P = np.array(P); F = np.array([[i * (m + 1) + a, i * (m + 1) + a + 1, (i + 1) * (m + 1) + a + 1, (i + 1) * (m + 1) + a] for i in range(n - 1) for a in range(m)]); s.put('film', P, F, np.repeat(Wt, m + 1, 0), normals(P, F), np.array(C), np.array(UV)[F])
            # threads off the stem's back and along the film
            for q in range(26 if not FAST else 8):
                i = int(rng.integers(3, n - 2)); d = nrm(-S[i] * rng.uniform(-.2, 1) + B[i] * rng.normal(0, .8) + T[i] * .7); s.thread(X[i] + d * r[i] * .6, d, rng.uniform(.012, .050), .0011, Wt[i], A(.40, .23, .14) * rng.uniform(.6, 1.25), 5, .5)
    def thread(s, p, d, ln, r, wt, col, n, drop, tip=0, wts=None):
        na = 5; rows, C, W = [], [], []; p = np.array(p, float); col = np.asarray(col)
        for i in range(n + 1):
            u = i / n; e1 = nrm(np.cross(d, A(.3, .9, .2))); e2 = np.cross(d, e1); rr = r * (1 - .62 * u) * (1 + (tip * math.exp(-((u - .97) / .05) ** 2) if tip else 0)) + .0001; rows.append([p + (math.cos(t) * e1 + math.sin(t) * e2) * rr for t in np.linspace(0, 2 * np.pi, na, False)]); C += [col * (.72 + .5 * u)] * na; W += [wt if wts is None else wts[i]] * na; d = nrm(d + A(0, 0, -1) * drop / n * 1.6 + s.rng.normal(0, .06, 3)); p = p + d * ln / n
        P = np.array(rows).reshape(-1, 3); F = np.array([[i * na + a, i * na + (a + 1) % na, (i + 1) * na + (a + 1) % na, (i + 1) * na + a] for i in range(n) for a in range(na)]); N = normals(P, F); mid = np.repeat(np.array(rows).mean(1), na, 0)
        if (N * (P - mid)).sum() < 0: F = F[:, ::-1]; N = -N
        s.put('feel', P, F, np.array(W), N, np.array(C), None)
    def feelers(s):
        rng = s.rng; n = 26 if FAST else 104
        for q in range(n):
            u = rng.uniform(-1, 1); row = rng.random() ** .8; v = .86 - .20 * abs(u) ** 1.6 - .34 * row; p = s.hood(v, math.pi)[0] + A(1, 0, 0) * u * .080 * (1 - .15 * row) + s.U * .004; ln = rng.uniform(.10, .30) * (1.1 - .45 * row) * (1.15 - .4 * abs(u)); f = (u + 1) / 2 * (NF - 1); a = int(min(f, NF - 2)); b = a + 1; f -= a; m = 16; W = []
            for i in range(m + 1):
                z = i / m * ln / .085 - .3; k = int(np.clip(math.floor(z), 0, KF - 1)); k2 = min(k + 1, KF - 1); g = np.clip(z - k, 0, 1); w = np.zeros(len(s.names)); h = float(ss(.14, .0, i / m)); [w.__setitem__(s.names.index(f'feel{j}-{kk}'), w[s.names.index(f'feel{j}-{kk}')] + (1 - h) * fw * gw) for j, fw in ((a, 1 - f), (b, f)) for kk, gw in ((k, 1 - g), (k2, g))]; w[s.names.index('head')] += h; W.append(w)
            s.thread(p, nrm(A(rng.normal(0, .12), rng.normal(0, .12), -1) - s.U * .2), ln, rng.uniform(.0028, .0052), None, (A(.56, .36, .285) if rng.random() < .7 else A(.60, .49, .37)) * rng.uniform(.75, 1.15), m, .25, tip=rng.uniform(.4, 1.1), wts=W)
    # the skin between the fingers and between the toes, drawn in between their ends
    def webs(s):
        for sd in L_:
            for kind, ids in (('finger', range(1, 6)), ('toe', range(1, 6))):
                C = []
                for i in ids:
                    js = [b for b in (f'{kind}{i}-{k}{sd}' for k in (1, 2, 3)) if b in s.J]; X = [s.T[b] for b in js] + [s.T[js[-1]] + s.R[js[-1]] @ (s.J[js[-1]][1] - s.J[js[-1]][0])]; X = np.array(X); w = s.T[('wrist' if kind == 'finger' else 'foot') + sd]; X = np.concatenate([[X[0] + (w - X[0]) * (.22 if kind == 'finger' else .06)], X]); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(X, axis=0), axis=1))]); L /= L[-1]; C.append((lambda t, X=X, L=L: np.array([np.interp(t, L, X[:, a]) for a in range(3)]), js, L))
                for (fa, ja, La), (fb, jb, Lb) in zip(C[:-1], C[1:]):
                    nl, nc = 18, 9; P, W, UV = [], [], []; thumb = kind == 'finger' and ja[0].startswith('finger1'); up = A(0, 0, 1) if kind == 'toe' else nrm(np.cross(fb(.9) - fb(.1), fa(.5) - fb(.5))); up = up * (1 if up[2] > 0 else -1)
                    for i in range(nl + 1):
                        for a in range(nc + 1):
                            x = a / nc; dip = math.sin(math.pi * x); reach = (.90 if not thumb else .80) * (1 - (.42 if kind == 'finger' else .36) * dip ** .8); t = i / nl * reach; p = fa(t) * (1 - x) + fb(t) * x; P.append(p - up * (.0035 * dip + .0010 + .006 * max(0, 1 - i / 3)) + up * .0016 * math.sin(i * 1.4 + a * 2.1) * dip); w = np.zeros(len(s.names))
                            for js, Lx, k in ((ja, La, 1 - x), (jb, Lb, x)): q = int(np.clip(np.searchsorted(Lx, t) - 2, 0, len(js) - 1)); b = home(js[q]); w[s.names.index(b)] += k
                            W.append(w); UV.append(((3.01 + .98 * (i / nl)) / 4, .02 + .96 * x))
                    P = np.array(P); F = np.array([[i * (nc + 1) + a, i * (nc + 1) + a + 1, (i + 1) * (nc + 1) + a + 1, (i + 1) * (nc + 1) + a] for i in range(nl) for a in range(nc)]); s.put('film', P, F, np.array(W), normals(P, F), np.ones((len(P), 3)), np.array(UV)[F])
    # ribs all the way round, the spine a row of knobs, the muscles of the thigh drawn long; pads at the ends of the fingers and toes
    def relief(s, p, n):
        b, f, M = dr.Drummer.relief(s, p, n); J = s.J; x, y, z = p.T; ax = np.abs(x); shz = J['upperarm01.L'][0][2]; hip = J['upperleg01.L'][0][2]; b = b * 1.7; thigh = ss(hip + .02, hip - .06, z) * ss(.05, .12, z) * (M['t'] < .02); q = np.stack([x * 30, y * 30, z * 3.2], 1); rg = (1 - np.abs(2 * fbm(q, 1., 107, 3) - 1)) ** 3; f = f + thigh * .0026 * (rg - .35); b = b + thigh * .0022 * (fbm(q * A(.4, .4, .7), 1., 109, 2) - .5) * 2
        fine = (1 - np.abs(2 * fbm(p * A(1, 1, .5), 210, 111, 3) - 1)) ** 3; f = f + .00042 * (fine - .3) * (1 - .3 * M['hand']); feet = ss(.075, .035, z); pad = np.zeros(len(p)); tk = np.zeros(len(p)); cr = np.zeros(len(p))
        for sd, q_ in (('.L', 1), ('.R', -1)):
            m = (np.sign(x) == q_) & (feet > 0); P = p[m]
            for i in range(1, 6):
                js = [b_ for b_ in (f'toe{i}-{k}{sd}' for k in (1, 2, 3)) if b_ in J]; tip = J[js[-1]][1]; pad[m] = np.maximum(pad[m], np.exp(-(np.linalg.norm(P - tip, axis=1) / .015) ** 2)); X = [J['foot' + sd][0] * A(1, 1, .5)] + [J[b_][0] for b_ in js] + [tip]
                for a, e in zip(X[:-1], X[1:]):
                    d = e - a; u = np.clip((P - a) @ d / (d @ d), 0, 1); r = P - a - u[:, None] * d; sw = np.cross(nrm(d), A(0, 0, 1)); tk[m] = np.maximum(tk[m], np.exp(-((r @ sw) / .0045) ** 2) * (np.linalg.norm(r, axis=1) < .035))
                for j in [J[b_][0] for b_ in js]: cr[m] = np.maximum(cr[m], np.exp(-(np.linalg.norm(P - j, axis=1) / .010) ** 2))
            for i in range(1, 6): pad = np.maximum(pad, np.exp(-(np.linalg.norm(p - J[f'finger{i}-3{sd}'][1], axis=1) / .0125) ** 2))
        b = b + .0042 * pad + .0016 * cr * feet; f = f + .0020 * tk * feet; M['pad'] = pad; M['feet'] = feet; M['thigh'] = thigh * rg; M['ends'] = np.maximum(ss(.10, -.01, M['up']), ss(.115, .03, z)); return b, f, M
    def skin(s):
        b, f, _ = s.relief(s.bc, s.bNc); Np = normals(s.bP, s.bF); s.bP = s.bP + Np * (b + .5 * f)[:, None]; Np = normals(s.bP, s.bF); T = dr.TW; (pos, nor), on = s.raster(s.bF, s.bU, [s.bc, s.bNc], T, T); p, n = pos[on].astype(float), nrm(nor[on].astype(float)); print('  painting', len(p), 'texels', flush=True); b, f, M = s.relief(p, n); hh = np.zeros((T, T)); hh[on] = b * .3 + f; x, y, z = p.T; ax = np.abs(x); J = s.J
        big = fbm(p, 6, 71, 3); mid = fbm(p, 30, 73, 3); fin = fbm(p, 160, 75, 2); run = fbm(np.stack([x * 55, y * 55, z * 5], 1), 1., 77, 3); col = A(.052, .049, .046) * (1 + 1.0 * (big - .5) + .9 * (mid - .5) + .6 * (fin - .5) + .7 * (run - .5))[:, None]; col = col * (1 + .8 * np.clip(M['thigh'], 0, 1) + .5 * M['sinew'])[:, None]; ol = ss(.52, .72, fbm(p, 12, 79, 3)); col = col * (1 - .4 * ol[:, None] * A(.2, .4, 1.)); col *= (1 - .45 * ss(.3, -.6, M['rib']) * M['trunk'])[:, None]; belly = ss(-.02, -.09, y) * M['trunk'] * ss(J['upperleg01.L'][0][2] - .05, J['upperleg01.L'][0][2] + .1, z); col = col * (1 - .45 * belly[:, None]) + .45 * belly[:, None] * A(.115, .100, .088)
        e = np.clip(M['ends'] + .5 * (mid - .5), 0, 1); k = ss(.35, 1., e)[:, None] * .78; fl = A(.305, .235, .205) * (1 + .5 * (mid - .5) + .4 * (fin - .5) - .3 * M['crease'])[:, None]; col = col * (1 - k) + fl * k; pd = np.clip(M['pad'], 0, 1)[:, None]; col = col * (1 - .6 * pd) + .6 * pd * A(.40, .285, .235); col *= (1 - .40 * ss(0, -.0016, f) + .30 * ss(.0004, .002, f))[:, None]
        # pale spots: a row down each side of the back, and a dust of them everywhere on the flanks and thighs
        s1 = np.exp(-(cell(p, 62, 83) / .20) ** 2) * np.exp(-((ax - .052 - .02 * np.sin(z * 9)) / .020) ** 2) * ss(-.01, .03, y) * M['trunk']; s2 = np.exp(-(cell(p, 105, 85) / .17) ** 2) * ss(.46, .62, fbm(p, 14, 87, 2)); sp = np.clip(1.2 * s1 + .55 * s2, 0, 1); col = col * (1 - sp[:, None]) + sp[:, None] * A(.52, .49, .41); hh[on] += .0009 * s1 + .0004 * s2; ro = .40 + .42 * (mid - .5) + .26 * (fin - .5) - .10 * k[:, 0]; cd = cell(p, 150, 5); bd = ss(.30, .20, cd) * ss(.47, .60, fbm(p, 19, 91, 2)); hh[on] += .0011 * np.sqrt(np.clip(1 - (cd / .30) ** 2, 0, 1)) * bd; ro = ro * (1 - bd) + .05 * bd
        s.pics('skin', on, col, hh, ro, s.tex); s.put('skin', s.bP, s.bF, s.bW, Np, np.ones((len(s.bP), 3)), s.bU)
    def shade(s):   # the thin things take no shade from one another
        for p in s.prims: p['real'] = p['mat']; p['mat'] = 'hair' if p['mat'] in ('film', 'feel') else p['mat']
        c.Man.shade(s)
        for p in s.prims: p['mat'] = p['real']
    def write(s):
        s.runs = s.J['head'][0]; c.Man.write(s); f = os.path.join(c.OUT, 'brood.json'); j = json.load(open(f)); g = lambda p: [float(p[0]), float(p[2]), float(-p[1])]; tipof = lambda b: s.T[b] + s.R[b] @ (s.J[b][1] - s.J[b][0]); j['palm'] = {}; j['sole'] = {}; j['tips'] = {}
        for sd in L_:
            for a, b_, w in (('palm', 'finger', 'wrist'), ('sole', 'toe', 'foot')): W = s.T[w + sd]; k = nrm(s.T[b_ + '2-1' + sd] - s.T[b_ + '5-1' + sd]); d = nrm(s.T[b_ + '3-1' + sd] - W); n = nrm(np.cross(k, d)); n = n * (np.sign(n[2]) if a == 'palm' else np.sign(n @ (s.R['foot' + sd] @ A(0, 0, 1)))); j[a][sd[1]] = dict(d=g(d), up=g(n))
            for i in range(1, 6): j['tips'][f'finger{i}{sd[1]}'] = g(tipof(f'finger{i}-3{sd}')); q = [b for b in (f'toe{i}-{k}{sd}' for k in (1, 2, 3)) if b in s.J][-1]; j['tips'][f'toe{i}{sd[1]}'] = g(tipof(q))
        j['hood'] = dict(l=g(s.L), u=g(s.U), snout=g(s.hood(.97, 0.)[0])); json.dump(j, open(f, 'w')); low = s.T['foot.L']; print('hip', s.T['upperleg01.L'].round(3), 'knee', s.T['lowerleg01.L'].round(3), 'foot', low.round(3), 'shoulder', s.T['upperarm01.L'].round(3), 'elbow', s.T['lowerarm01.L'].round(3), 'wrist', s.T['wrist.L'].round(3), 'snout', s.hood(1., 0.)[0].round(3))
def look(m, out):   # four quick pictures of it as it was made
    sc = bpy.context.scene
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    for p in m.prims:
        me = bpy.data.meshes.new(p['mat']); me.from_pydata([tuple(q) for q in p['P']], [], [tuple(map(int, f)) for f in p['F']]); o = bpy.data.objects.new(p['mat'], me); sc.collection.objects.link(o); [setattr(q, 'use_smooth', True) for q in me.polygons]; mt = bpy.data.materials.new(p['mat']); mt.use_nodes = True; nt = mt.node_tree; bs = nt.nodes['Principled BSDF']; bs.inputs['Roughness'].default_value = .4; ca = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT'); C = np.ones((len(p['P']), 4)); C[:, :3] = p['C']; ca.data.foreach_set('color', C.ravel()); vc = nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'c'; nt.links.new(vc.outputs[0], bs.inputs['Base Color']); pic = os.path.join(c.OUT, 'brood_' + p['mat'] + '_c.png')
        if p['UV'] is not None and os.path.exists(pic):
            uv = me.uv_layers.new(); uv.data.foreach_set('uv', np.asarray(p['UV']).reshape(-1)); ti = nt.nodes.new('ShaderNodeTexImage'); ti.image = bpy.data.images.load(pic, check_existing=True); mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(ti.outputs[0], mx.inputs[6]); nt.links.new(vc.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], bs.inputs['Base Color'])
            if p['mat'] == 'film': nt.links.new(ti.outputs[1], bs.inputs['Alpha'])
        me.materials.append(mt)
    from mathutils import Vector
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.55, .6, .66, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.1; su = bpy.data.objects.new('su', bpy.data.lights.new('su', 'SUN')); su.data.energy = 2.2; su.rotation_euler = (.7, .3, .6); sc.collection.objects.link(su); cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.use_denoising = True; sc.render.resolution_x = 760; sc.render.resolution_y = 760; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = .9
    h = m.T['head']; ft = m.T['foot.L']; hd = m.T['wrist.L']
    for i, (t, d, a, e, ln) in enumerate(((m.T['spine03'] + A(0, -.1, -.15), 3.1, .9, .15, 45), (m.T['spine03'] + A(0, -.1, -.15), 3.1, 2.5, .3, 45), (h + A(0, -.12, 0), 1.25, .55, .1, 45), (h + A(0, .05, .1), 1.6, 2.2, .35, 45), (hd + A(0, -.07, -.05), .65, .3, .9, 45), (ft + A(0, -.1, -.03), .85, .4, .9, 45))):
        cam.data.lens = ln; p = t + d * A(math.sin(a) * math.cos(e), -math.cos(a) * math.cos(e), math.sin(e)); cam.location = p; cam.rotation_euler = Vector(t - p).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = os.path.join(out, f'look{i}.png'); bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    t0 = time.time(); m = Brood('brood')
    for step in ('grow', 'cut', 'film', 'skin', 'head', 'gills', 'feelers', 'webs', 'shade', 'write'): getattr(m, step)(); print(step, round(time.time() - t0, 1), 's', flush=True)
    if os.environ.get('SHOW'): look(m, c.OUT)
