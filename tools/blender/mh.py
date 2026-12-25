# The two who answer their doors are grown from the MakeHuman base body (its body, its shapes and its bones; CC0, see assets/CREDITS.md). This reads those files: FALLOW_MH is the folder they were
# fetched into ((see assets/CREDITS.md)). A body here is its points in metres, z up, looking along -y, as Blender has it.
import os, json, numpy as np
MH = os.environ.get('FALLOW_MH', 'mh'); T = os.path.join(MH, 'targets')
def base():
    v, vt, groups, cur = [], [], {}, None
    for l in open(os.path.join(MH, '3dobjs', 'base.obj')):
        p = l.split()
        if not p: continue
        if p[0] == 'v': v.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': vt.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': cur = groups.setdefault(p[1], [])
        elif p[0] == 'f': cur.append([tuple(int(i) - 1 for i in q.split('/')[:2]) for q in p[1:]])
    return np.array(v), np.array(vt), groups
_c = {}
def target(name):
    if name not in _c:
        i, d = [], []
        for l in open(os.path.join(T, name + '.target')):
            if l[0] == '#' or not l.strip(): continue
            p = l.split(); i.append(int(p[0])); d.append([float(x) for x in p[1:4]])
        _c[name] = (np.array(i, int), np.array(d).reshape(-1, 3))
    return _c[name]
def shift(name, n, k=1.):
    o = np.zeros((n, 3)); i, d = target(name); o[i] += d * k; return o
def shaped(v, mix):
    o = v.copy()
    for k, w in mix.items():
        for nm in ([k.replace('*', 'l', 1), k.replace('*', 'r', 1)] if '*' in k else [k]): o += shift(nm, len(v), w)
    return o
zup = lambda a: np.stack([a[..., 0], -a[..., 2], a[..., 1]], -1) * .1
def skeleton(v):
    s = json.load(open(os.path.join(MH, 'rigs', 'default.mhskel'))); J = {k: v[i].mean(0) for k, i in s['joints'].items()}
    return {b: (J[q['head']], J[q['tail']], q['parent']) for b, q in s['bones'].items()}
def weights():
    return json.load(open(os.path.join(MH, 'rigs', 'default_weights.mhw')))['weights']
