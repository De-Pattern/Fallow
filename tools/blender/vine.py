# The vine that came into the greenhouse: a woody stem that climbs and doubles back, side shoots and tendrils, and lobed leaves with veins, holes and dying edges.
# The leaves' picture is painted here by arithmetic (four of them on one sheet: whole, yellowing, eaten, dead).
#   python tools/blender/vine.py <out folder>
import bpy, math, random, sys, os
import numpy as np
from mathutils import Vector, Matrix
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(7); random.seed(11); R = random
def noise(n, f, s):   # smooth noise on an n by n sheet, f cells across
    g = np.random.default_rng(s).random((f + 2, f + 2)); x = np.linspace(0, f, n, endpoint=False); i = x.astype(int); t = x - i; t = t * t * (3 - 2 * t); a = g[np.ix_(i, i)]; b = g[np.ix_(i, i + 1)]; c = g[np.ix_(i + 1, i)]; d = g[np.ix_(i + 1, i + 1)]; tx = t[None, :]; ty = t[:, None]; return (a * (1 - tx) + b * tx) * (1 - ty) + (c * (1 - tx) + d * tx) * ty
def fbm(n, f, s): return sum(noise(n, f * 2 ** k, s + k) * .5 ** (k + 1) for k in range(4))
def leaf(n, kind):
    y, x = np.mgrid[0:n, 0:n] / n; px = (x - .5) * 2; py = (y - .06) / .9   # stalk at the bottom, tip at the top
    ox, oy = 0, .22; dx = px; dy = (py - oy) * 1.9; r = np.hypot(dx, dy); a = np.arctan2(dx, dy)   # 0 up to the tip
    lob = [(0, 1.45, .50), (.98, 1.02, .42), (-.98, 1.02, .42), (1.95, .66, .42), (-1.95, .66, .42)]; edge = np.full_like(r, .30)
    for c, L, w in lob: edge = np.maximum(edge, .30 + (L - .30) * np.exp(-np.abs((a - c) / w) ** 1.7))
    teeth = .035 * np.abs(((a * 11 / np.pi + .15 * np.sin(a * 5)) % 1) - .5) * 2; edge = edge - teeth - .03 * fbm(n, 9, 40 + kind); edge = np.where(np.abs(a) > 2.75, .12, edge); m = (edge - r) * 40
    vein = np.zeros_like(r); fine = np.zeros_like(r)
    for c, L, w in lob:
        ax, ay = math.sin(c), math.cos(c); t = dx * ax + dy * ay; o = dx * ay - dy * ax; o = o + .02 * np.sin(t * 9 + c); on = (t > 0) & (t < L); wd = .017 * (1 - t / L) + .004; vein = np.maximum(vein, np.where(on, np.exp(-(o / wd) ** 2), 0))
        for k in range(1, 7):
            t0 = L * k / 7.5
            for s in (-1, 1): u = t - t0 - s * o * .85; ln = (.40 * L * (1 - k / 9)); vein = np.maximum(vein, np.where((s * o > 0) & (s * o < ln), .62 * np.exp(-(u / .0085) ** 2), 0))
    cell = np.abs(fbm(n, 34, 90) - .47); fine = np.exp(-(cell / .02) ** 2) * .35
    big = fbm(n, 4, 10 + kind * 9); mid = fbm(n, 14, 20 + kind * 9); rimd = np.clip((edge - r) / .16, 0, 1)
    G = np.array([.052, .088, .026]); Y = np.array([.30, .235, .045]); B = np.array([.105, .052, .022]); D = np.array([.055, .035, .022])
    die = {0: .06, 1: .52, 2: .22, 3: .98}[kind]; w = np.clip((1 - rimd) * 1.1 * (die + .15) + (big - .5) * 1.8 * (die > .1) + die - .35, 0, 1)[..., None]; col = G * (.65 + .9 * mid[..., None]); col = col * (1 - w) + (Y * (.7 + .6 * mid[..., None])) * w
    b2 = np.clip((1 - rimd) * 1.4 - .75 + (mid - .45) * 1.6 + (die - .4) * 1.5, 0, 1)[..., None]; col = col * (1 - b2) + (B if kind != 3 else B * 1.15) * (.6 + .8 * mid[..., None]) * b2; sp = (fbm(n, 26, 77 + kind) > .685)[..., None]; col = np.where(sp, D, col)
    col = col * (1 - .28 * fine[..., None]) + (np.array([.17, .19, .075]) * (1 - w) + np.array([.34, .24, .09]) * w - col) * (.72 * vein[..., None]); al = np.clip(m + .5, 0, 1)
    if kind >= 2:
        for q in range(9 if kind == 2 else 5): hx, hy = rng.uniform(-.55, .55), rng.uniform(.18, .8); hr = rng.uniform(.03, .10); d = np.hypot(px - hx, (py - hy) * 1.9) + .035 * (mid - .5) * 4; al = np.where((d < hr) & (vein < .35), 0, al); col = np.where(((d < hr + .035) & (d >= hr))[..., None], B * .8, col)
    st = (np.abs(px) < .018 + .012 * (py < .02)) & (py < oy); al = np.where(st, 1, al); col = np.where(st[..., None], np.array([.16, .10, .05]), col); h = .55 * vein + .25 * mid + .12 * fine; return col, al, h
S = 512; atl = np.zeros((S * 2, S * 2, 3)); alp = np.zeros((S * 2, S * 2)); hgt = np.zeros((S * 2, S * 2))
for k in range(4): c, a, h = leaf(S, k); i, j = divmod(k, 2); atl[i * S:(i + 1) * S, j * S:(j + 1) * S] = c; alp[i * S:(i + 1) * S, j * S:(j + 1) * S] = a; hgt[i * S:(i + 1) * S, j * S:(j + 1) * S] = h
for _ in range(20):   # colour spread out under the cut-out
    k = alp > .4; acc = np.zeros_like(atl); w = np.zeros_like(alp)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)): acc += np.roll(atl * k[..., None], (dy, dx), (0, 1)); w += np.roll(k, (dy, dx), (0, 1))
    f = ~k & (w > 0); atl[f] = acc[f] / w[f][..., None]; alp = np.where(f, np.maximum(alp, .4001) * 1.0, alp) if False else alp; grow = f; alp_known = k | f; tmp = alp.copy(); tmp[f] = .41; alp2 = alp; alp = tmp if _ < 19 else tmp
al_final = np.zeros((S * 2, S * 2))
for k in range(4): c, a, h = leaf(S, k); i, j = divmod(k, 2); al_final[i * S:(i + 1) * S, j * S:(j + 1) * S] = a
gy, gx = np.gradient(hgt); nx, ny = -gx * 7, -gy * 7; nz = np.ones_like(nx); L = np.sqrt(nx * nx + ny * ny + 1); nor = np.stack([nx / L * .5 + .5, ny / L * .5 + .5, nz / L * .5 + .5], -1)
srgb = lambda c: np.where(c <= .0031308, c * 12.92, 1.055 * np.clip(c, 0, 1) ** (1 / 2.4) - .055)
bpy.ops.wm.read_factory_settings(use_empty=True)
def img(n, rgb, a, data):
    im = bpy.data.images.new(n, S * 2, S * 2, alpha=True); im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; px = np.ones((S * 2, S * 2, 4), np.float32); px[..., :3] = rgb; px[..., 3] = a; im.pixels.foreach_set(px.ravel()); im.filepath_raw = os.path.join(OUT, n + '.png'); im.file_format = 'PNG'; im.save(); return im
ID = img('vine_diff', srgb(atl), al_final, 0); IN = img('vine_nor', nor, 1, 1)
def mat(n, tex):
    m = bpy.data.materials.new(n); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .62 if tex else .85
    if tex: t = nt.nodes.new('ShaderNodeTexImage'); t.image = ID; nt.links.new(t.outputs[0], b.inputs['Base Color']); nt.links.new(t.outputs[1], b.inputs['Alpha']); u = nt.nodes.new('ShaderNodeTexImage'); u.image = IN; q = nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(u.outputs[0], q.inputs['Color']); nt.links.new(q.outputs[0], b.inputs['Normal']); m.blend_method = 'CLIP' if hasattr(m, 'blend_method') else None; m.use_backface_culling = False
    else: a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; nt.links.new(a.outputs[0], b.inputs['Base Color'])
    return m
V, F, C, UV = [], [], [], []; LV, LF, LU = [], [], []
def tube(pts, r0, r1, col, n=7):
    base = len(V); up = Vector((.3, .2, 1)).normalized()
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); a = d.cross(up).normalized() if abs(d.dot(up)) < .97 else d.orthogonal().normalized(); b = d.cross(a); t = i / (len(pts) - 1); r = (r0 + (r1 - r0) * t) * (1 + .22 * math.sin(i * 1.9) * (1 if r0 > .006 else 0))
        for k in range(n): q = k / n * 6.28319; V.append(p + (a * math.cos(q) + b * math.sin(q)) * r * (1 + .16 * math.sin(q * 3 + i * .7))); g = R.uniform(.7, 1.25); C.append(tuple(c * g for c in col))
    for i in range(len(pts) - 1):
        for k in range(n): F.append((base + i * n + k, base + i * n + (k + 1) % n, base + (i + 1) * n + (k + 1) % n, base + (i + 1) * n + k))
def put_leaf(p, d, s, kind):
    N = 4; sd = d.cross(Vector((0, 0, 1))); sd = sd.normalized() if sd.length > .05 else Vector((1, 0, 0)); up = sd.cross(d).normalized(); sd = (Matrix.Rotation(R.uniform(-.7, .7), 3, d) @ sd); up = sd.cross(d).normalized(); droop = R.uniform(.35, 1.1) * (1.8 if kind == 3 else 1); cup = R.uniform(-.25, .5) * (2.4 if kind == 3 else 1); base = len(LV); j, i = kind % 2, kind // 2
    for a in range(N + 1):
        for b in range(N + 1): u, v = b / N, a / N; x = (u - .5) * s; y = v * s; LV.append(p + d * (y * (1 - .22 * droop * v * v)) + sd * (x * (1 - .28 * abs(cup) * v)) + up * (cup * x * x / s * 1.7 + .05 * s * math.sin(v * 7 + u * 5 + kind) * abs(u - .5) * 2) - Vector((0, 0, 1)) * (droop * s * .55 * v * v)); LU.append(((j + .01 + .98 * u) / 2, (i + .01 + .98 * v) / 2))
    for a in range(N):
        for b in range(N): q = base + a * (N + 1) + b; LF.append((q, q + 1, q + N + 2, q + N + 1))
BK = (.085, .062, .045); GR = (.075, .085, .035); H = 2.7
def shoot(p, d, L, r, depth):
    pts = [p.copy()]; n = max(5, int(L / .055)); cur = p.copy(); dr = d.normalized()
    for i in range(n): dr = (dr + Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.3, .55))) * .24).normalized(); cur = cur + dr * (L / n); pts.append(cur.copy())
    tube(pts, r, r * .35, BK if depth == 0 else GR, 7 if depth == 0 else 5); step = 1
    for i in range(1, len(pts) - 1, step):
        if R.random() < .12: continue
        an = R.uniform(0, 6.283); o = Vector((math.cos(an), math.sin(an), R.uniform(.0, .55))).normalized(); st = pts[i] + o * R.uniform(.03, .07); tube([pts[i], pts[i] + o * .02 + Vector((0, 0, .008)), st], .0017, .0013, GR, 4); k = R.choices((0, 1, 2, 3), (5, 2.2, 2.4, 1.6))[0]; put_leaf(st, (o + Vector((0, 0, -.15))).normalized(), R.uniform(.10, .20) * (1 if depth < 2 else .8), k)
    if depth == 1 and R.random() < .8:   # a tendril: straight, then a spring
        e = pts[-1]; t = []
        for i in range(26): q = i * .75; w = .0 if i < 6 else .010; t.append(e + dr * (.012 * min(i, 6) + .0045 * max(0, i - 6)) + Vector((math.cos(q) * w, math.sin(q) * w, 0)))
        tube(t, .0011, .0006, GR, 4)
    return pts
main = []; cur = Vector((0, 0, 0))
for i in range(50): t = i / 49; main.append(Vector((.055 * math.sin(t * 9) + .035 * math.sin(t * 23 + 1), .055 * math.cos(t * 7.5) + .03 * math.sin(t * 19), t * H)))
tube(main, .017, .006, BK, 9); tw = [p + Vector((math.cos(i * .55) * .02, math.sin(i * .55) * .02, 0)) for i, p in enumerate(main[:38])]; tube(tw, .0075, .003, BK, 6)
for i in range(2, 50, 2):
    an = i * 2.4; pts = shoot(main[i], Vector((math.cos(an), math.sin(an), .35)), R.uniform(.22, .55), .0045, 1)
    if i % 6 == 0: q = pts[len(pts) // 2]; shoot(q, Vector((math.cos(an + 1.2), math.sin(an + 1.2), -.5)), R.uniform(.18, .4), .003, 2)
for i in range(6, 50, 2): an = i * 2.4 + 1.9; o = Vector((math.cos(an), math.sin(an), .3)).normalized(); st = main[i] + o * .07; tube([main[i], st], .0018, .0013, GR, 4); put_leaf(st, (o + Vector((0, 0, -.3))).normalized(), R.uniform(.11, .19), R.choices((0, 1, 2, 3), (5, 2.2, 2.4, 1.6))[0])
me = bpy.data.meshes.new('wood'); me.from_pydata([tuple(v) for v in V], [], F); at = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', np.array([(*c, 1) for c in C], np.float32).ravel()); me.materials.append(mat('vine_wood', 0)); [setattr(p, 'use_smooth', True) for p in me.polygons]; o = bpy.data.objects.new('vine_wood', me); bpy.context.collection.objects.link(o)
me = bpy.data.meshes.new('leaves'); me.from_pydata([tuple(v) for v in LV], [], LF); uv = me.uv_layers.new(name='UV'); uv.data.foreach_set('uv', np.array([LU[i] for f in LF for i in f], np.float32).ravel()); me.materials.append(mat('vine_leaf', 1)); [setattr(p, 'use_smooth', True) for p in me.polygons]; o2 = bpy.data.objects.new('vine_leaves', me); bpy.context.collection.objects.link(o2)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'vine.glb'), export_format='GLB', export_yup=True); print('leaves', len(LF) // 16, 'faces', len(F) + len(LF))
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.6, .65, .68, 1); sc.render.resolution_x = 900; sc.render.resolution_y = 900; cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); bpy.context.collection.objects.link(cam); cam.location = (1.1, -1.4, 1.5); cam.rotation_euler = (Vector((0, 0, 1.35)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = 42; sc.camera = cam; sc.render.filepath = os.path.join(OUT, 'vine.png'); bpy.ops.render.render(write_still=True)
