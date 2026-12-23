# The handheld recorder: a waisted case with two crossed capsules between guard arms, a screen under black glass, a row of three keys with a ringed one to record, and a round pad below.
# No maker's name is on it. Frame: x right, y toward the capsules, z out of the face; the game's keys are nodes called key_<name>, each with its origin where it is pressed.
#   python tools/blender/recorder.py <out.glb> [preview.png]
import bpy, bmesh, math, sys
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True); C = bpy.context.collection
def mat(n, col, r, m=0, emit=None):
    x = bpy.data.materials.new(n); x.use_nodes = True; b = x.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = m
    if emit: b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = 1
    return x
BODY = mat('case', (.020, .021, .023), .56); SIDE = mat('side', (.011, .012, .013), .7); GLASS = mat('blackglass', (.004, .004, .005), .09); KEY = mat('key', (.028, .029, .032), .5); PAD = mat('pad', (.009, .0095, .0105), .42)
CHR = mat('capsule', (.60, .585, .565), .24, 1); GUN = mat('gunmetal', (.16, .155, .15), .3, 1); RED = mat('redring', (.55, .012, .014), .3, .55); INK = mat('ink', (.62, .64, .64), .6); GAUZE = mat('gauze', (.012, .012, .013), .8, .4); BAR = mat('bar', (.012, .012, .013), .38, .2); ORG = mat('orange', (.75, .20, .03), .45); REC = mat('recring', (.55, .012, .01), .35); DOT = mat('recdot', (.75, .02, .015), .4)
def finish(o, bev=0, seg=3, ang=35):
    if bev: m = o.modifiers.new('b', 'BEVEL'); m.width = bev; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = math.radians(ang); m.harden_normals = False
    bpy.context.view_layer.objects.active = o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    bpy.ops.object.shade_auto_smooth(angle=math.radians(38)) if hasattr(bpy.ops.object, 'shade_auto_smooth') else bpy.ops.object.shade_smooth()
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    return o
def prism(n, pts, z0, z1, mt, bev=.001, seg=3, org=(0, 0, 0)):
    me = bpy.data.meshes.new(n); b = bmesh.new(); vs = [b.verts.new((x - org[0], y - org[1], z0 - org[2])) for x, y in pts]; f = b.faces.new(vs); r = bmesh.ops.extrude_face_region(b, geom=[f]); bmesh.ops.translate(b, verts=[v for v in r['geom'] if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, z1 - z0)); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    o = bpy.data.objects.new(n, me); o.location = org; C.objects.link(o); me.materials.append(mt); return finish(o, bev, seg)
def rrect(cx, cy, w, h, r, n=5): return [(cx + sx * (w / 2 - r) + r * math.cos(a0 + i / n * math.pi / 2), cy + sy * (h / 2 - r) + r * math.sin(a0 + i / n * math.pi / 2)) for sx, sy, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, 3 * math.pi / 2)) for i in range(n + 1)]
def disc(cx, cy, r, n=40): return [(cx + r * math.cos(i / n * 6.28319), cy + r * math.sin(i / n * 6.28319)) for i in range(n)]
def lathe(n, prof, M, mt, seg=36):
    me = bpy.data.meshes.new(n); b = bmesh.new(); rows = [[b.verts.new(M @ Vector((r * math.cos(k / seg * 6.28319), r * math.sin(k / seg * 6.28319), z))) for k in range(seg)] for r, z in prof]
    for i in range(len(rows) - 1):
        for k in range(seg): b.faces.new((rows[i][k], rows[i][(k + 1) % seg], rows[i + 1][(k + 1) % seg], rows[i + 1][k]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); o = bpy.data.objects.new(n, me); C.objects.link(o); me.materials.append(mt); return finish(o)
def text(s, x, y, z, size, parent=None, rot=0, mt=INK, bold=0):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.resolution_u = 2; cu.offset = bold; o = bpy.data.objects.new('t', cu); C.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.clear(); o.data.materials.append(mt); o.rotation_euler = (0, 0, rot)
    if parent: o.parent = parent; o.location = Vector((x, y, z)) - parent.location
    else: o.location = (x, y, z)
    return o
STATIC = []; add = lambda o: (STATIC.append(o), o)[1]
# ---- the case: narrower at the foot, two shoulders, and a hollow between them where the capsules cross
half = [(.0265, -.0795), (.0302, -.0772), (.0318, -.072), (.0338, -.02), (.0352, .035), (.0352, .068), (.0336, .0755), (.0285, .0822), (.0222, .0850), (.0190, .0822)]
arc = [(.019 * math.cos(a) * 1.0, .0822 - .0135 * math.sin(a)) for a in [math.pi * i / 14 for i in range(1, 14)]]
out = half + arc + [(-x, y) for x, y in reversed(half)]
add(prism('case', out, -.0112, .0118, BODY, .0026, 5)); add(prism('seam', [(x * 1.006, y * 1.003) for x, y in out], -.0026, -.0014, SIDE, .0002, 1))
add(prism('foot', rrect(0, -.0795, .05, .003, .0012), -.008, .008, SIDE, .0004, 2))
for s in (-1, 1):
    for k in range(9): add(prism('rib', rrect(s * .0345, -.052 + k * .0038, .0022, .0019, .0006, 2), -.0075, .0042, SIDE, .0003, 1))
    add(lathe('screw', [(.0001, .0004), (.0010, .0002), (.0017, .0006), (.0019, 0)], Matrix.Translation((s * .0282, .0752, .0118)), GUN, 20)); add(prism('slot', rrect(s * .0282, .0752, .0021, .0004, .0001, 1), .0121, .01235, GAUZE, 0))
# ---- under the glass
add(prism('glass', rrect(0, .0305, .0592, .0605, .0036), .0116, .0127, GLASS, .0004, 3)); add(prism('well', rrect(0, .0358, .0535, .0405, .0012), .01265, .01282, GAUZE, 0))
for x, w, s in ((-.0192, .0178, '1/2'), (0, .0178, '3/4'), (.0192, .0178, 'REC MODE')): add(prism('soft', rrect(x, .0063, w, .0058, .0009), .0120, .01335, KEY, .0003, 2)); add(text(s, x, .0063, .01338, .0026 if len(s) < 4 else .0022))
add(text('INPUT', 0, .0113, .01276, .0021)); add(text('FIELD RECORDER', 0, .0584, .01276, .0027, bold=.00003))
for y, s in ((.0405, '4CH'), (.0345, 'DUB')): add(prism('mark', rrect(-.0335, y, .0028, .0012, .0004, 2), .0117, .01225, ORG, .0001, 1)); add(text(s, -.0332, y + .0022, .01192, .0014))
add(text('PEAK', .0331, .0372, .01192, .0014))
# ---- the capsules, crossed; each a ribbed collar, a red ring, a faceted barrel with windows, a rim and a gauze face
for s in (-1, 1):
    d = Vector((-s * .60, .80, 0)).normalized(); M = Matrix.Translation(Vector((s * .0246, .0800, .0008 + s * .0011)) - d * .003) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    add(lathe('collar', [(.0001, -.004), (.0074, -.004), (.0086, -.001), (.0089, .003), (.0089, .0062), (.0082, .0066)], M, BAR)); add(lathe('red', [(.0083, .0064), (.0093, .0068), (.0093, .0083), (.0083, .0087)], M, RED))
    add(lathe('barrel', [(.0083, .0086), (.0091, .0091), (.0091, .0118), (.0082, .0121)], M, CHR, 14)); add(lathe('inner', [(.0079, .0118), (.0079, .0186)], M, GAUZE)); add(lathe('band', [(.0081, .0146), (.0088, .0148), (.0088, .0160), (.0081, .0162)], M, CHR, 14)); add(lathe('rim', [(.0082, .0181), (.0091, .0184), (.0091, .0214), (.0083, .0224), (.0072, .0226), (.0070, .0218)], M, CHR, 14)); add(lathe('face', [(.0071, .0217), (.0045, .0229), (.0001, .0234)], M, GAUZE))
    for k in range(7):
        a = k / 7 * 6.28319
        for z0, z1 in ((.0117, .0148), (.0159, .0184)): me = bpy.data.meshes.new('p'); b = bmesh.new(); bmesh.ops.create_cube(b, size=1, matrix=M @ Matrix.Rotation(a + (z0 > .013) * .45, 4, 'Z') @ Matrix.Translation((.0084, 0, (z0 + z1) / 2)) @ Matrix.Diagonal((.0012, .0024, z1 - z0, 1))); b.to_mesh(me); b.free(); o = bpy.data.objects.new('p', me); C.objects.link(o); me.materials.append(CHR); add(o)
    cu = bpy.data.curves.new('g', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .00165; cu.bevel_resolution = 5; cu.resolution_u = 14; sp = cu.splines.new('BEZIER'); P = [(s * .0318, .0735, .001), (s * .0352, .0905, .001), (s * .0318, .1045, .001), (s * .0225, .1105, .001)]; sp.bezier_points.add(len(P) - 1)
    for q, p in zip(sp.bezier_points, P): q.co = p; q.handle_left_type = q.handle_right_type = 'AUTO'
    cu.use_fill_caps = True; o = bpy.data.objects.new('g', cu); C.objects.link(o); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); o = bpy.context.object; o.data.materials.append(BAR); bpy.ops.object.shade_smooth(); add(o)
# ---- the three keys, and the ring of light round the one that records
yT = -.0118
for n, x in (('stop', -.0195), ('play', 0)):
    add(prism('w', disc(x, yT, .0062), .0112, .0123, PAD, .0004, 2)); k = prism('key_' + n, disc(x, yT, .0049), .0119, .0141, KEY, .0007, 4, (x, yT, .012))
    if n == 'stop': o = prism('i', rrect(x, yT, .0026, .0026, .0002, 1), .01408, .0142, INK, 0)
    else: o = prism('i', [(x - .0011, yT - .0017), (x + .0018, yT), (x - .0011, yT + .0017)], .01408, .0142, INK, 0)
    o.parent = k; o.location = -k.location + o.location
x = .0195; ring = prism('rec_ring', rrect(x, yT, .0158, .0122, .0058, 8), .0112, .0129, REC, .0006, 3); add(prism('w', rrect(x, yT, .0128, .0092, .0044, 8), .0126, .01305, PAD, .0001, 1)); k = prism('key_rec', rrect(x, yT, .0112, .0078, .0037, 8), .0121, .0146, KEY, .0007, 4, (x, yT, .012)); o = prism('i', disc(x, yT, .0021, 24), .01458, .01472, DOT, 0); o.parent = k; o.location = -k.location + o.location
add(text('HOME', -.0195, -.0036, .01192, .0019)); add(text('REC', x, -.0036, .01192, .0021))
# ---- the round pad: a dished ring in eight pieces about a button
cy = -.0468; add(lathe('dish', [(.0252, .0117), (.0250, .0126), (.0240, .0128), (.0232, .0116), (.0001, .0113)], Matrix.Translation((0, cy, 0)), PAD, 64))
def sector(n, a0, a1, r0, r1, z, mt, key):
    m = (a0 + a1) / 2; N = 9; pts = [(r1 * math.cos(math.radians(a0 + (a1 - a0) * i / N)), cy + r1 * math.sin(math.radians(a0 + (a1 - a0) * i / N))) for i in range(N + 1)] + [(r0 * math.cos(math.radians(a1 - (a1 - a0) * i / N)), cy + r0 * math.sin(math.radians(a1 - (a1 - a0) * i / N))) for i in range(N + 1)]
    r = (r0 + r1) / 2; c = (r * math.cos(math.radians(m)), cy + r * math.sin(math.radians(m)), .012); return prism(n, pts, .0116, z, mt, .0005, 3, c if key else (0, 0, 0)), c
for n, a, s, sz in (('up', 90, '+', .0062), ('left', 180, '<<', .0044), ('down', 270, '-', .0062), ('right', 0, '>>', .0044)): k, c = sector('key_' + n, a - 24, a + 24, .0088, .0226, .0139, KEY, 1); text(s, c[0], c[1], .01394, sz, k, bold=.00008)
for n, a, s in (('key_menu', 135, 'MENU'), ('key_mark', 45, 'MARK'), ('pb', 225, 'CUT'), ('mx', 315, 'MIX')): k, c = sector(n, a - 19, a + 19, .0098, .0222, .0132, PAD, 1); text(s, c[0], c[1], .01324, .0026, k, math.radians(a - 90 if a < 180 else a + 90)); (add(k) if n in ('pb', 'mx') else 0)
k = prism('key_enter', disc(0, cy, .0072), .0118, .0144, KEY, .0009, 4, (0, cy, .012)); text('OK', 0, cy, .01444, .0042, k, bold=.00006)
# ---- the fixed parts made one, material by material
bpy.ops.object.select_all(action='DESELECT'); STATIC = [o for o in STATIC if o.name in bpy.data.objects]
for o in STATIC: o.select_set(True)
for o in list(STATIC):
    for ch in o.children: ch.select_set(True)
bpy.context.view_layer.objects.active = STATIC[0]; bpy.ops.object.join(); STATIC[0].name = 'body'
for o in [o for o in bpy.data.objects if o.name.startswith('key_')]:
    ch = list(o.children)
    if ch: bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); [c.select_set(True) for c in ch]; bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=sys.argv[1], export_format='GLB', export_yup=True, export_animations=False); print('nodes', [(o.name, len(o.data.polygons)) for o in bpy.data.objects if o.type == 'MESH'])
if len(sys.argv) > 2:
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 64; sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .6, 1); sc.render.resolution_x = 640; sc.render.resolution_y = 1000; l = bpy.data.objects.new('l', bpy.data.lights.new('l', 'AREA')); l.data.energy = 1.2; l.data.size = .3; l.location = (-.2, .25, .4); l.rotation_euler = (Vector((0, 0, 0)) - l.location).to_track_quat('-Z', 'Y').to_euler(); C.objects.link(l)
    cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); C.objects.link(cam); cam.data.lens = 70; cam.data.clip_start = .01; cam.location = (.06, -.10, .52); cam.rotation_euler = (Vector((0, .014, 0)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.camera = cam; sc.render.filepath = sys.argv[2]; bpy.ops.render.render(write_still=True)
