# Photographs of a model file from a few sides, for looking at while it is being made:  python tools/blender/portrait.py <glb> <out.png> [yaw,yaw...] [distance factor] [hide pattern]
import bpy, sys, math, re
from mathutils import Vector
f, out = sys.argv[1], sys.argv[2]; yaws = [float(x) for x in (sys.argv[3] if len(sys.argv) > 3 else '30,90,200').split(',')]; k = float(sys.argv[4]) if len(sys.argv) > 4 else 1
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f); sc = bpy.context.scene; ms = [o for o in bpy.data.objects if o.type == 'MESH']; [bpy.data.objects.remove(o) for o in list(ms) if o.name.startswith('Icosphere')]; ms = [o for o in bpy.data.objects if o.type == 'MESH']
P = [o.matrix_world @ Vector(c) for o in ms for c in o.bound_box]; lo = Vector(min(p[i] for p in P) for i in range(3)); hi = Vector(max(p[i] for p in P) for i in range(3)); c = (lo + hi) / 2; r = (hi - lo).length / 2
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.5, .55, .6, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
l = bpy.data.lights.new('l', 'SUN'); l.energy = 3; l.angle = .2; lo_ = bpy.data.objects.new('l', l); lo_.rotation_euler = (.8, .2, .6); sc.collection.objects.link(lo_); cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cd); sc.collection.objects.link(co); sc.camera = co; cd.lens = 60; cd.clip_start = .001
sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.render.resolution_x = 560; sc.render.resolution_y = 480; sc.view_settings.view_transform = 'Standard'
try:
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'OPTIX'; pr.get_devices(); [setattr(d, 'use', True) for d in pr.devices]; sc.cycles.device = 'GPU'
except Exception as e: print(e)
import numpy as np; row = []
for i, y in enumerate(yaws):
    a = math.radians(y); d = r * 3.1 * k; co.location = c + Vector((math.sin(a) * d, math.cos(a) * d, d * .16)); co.rotation_euler = (c - co.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = out + f'.{i}.png'; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(sc.render.filepath); row.append(np.array(im.pixels[:]).reshape(480, 560, 4))
A = np.concatenate(row, 1); o = bpy.data.images.new('o', A.shape[1], 480); o.pixels = A.ravel(); o.filepath_raw = out; o.file_format = 'PNG'; o.save()
