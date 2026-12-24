# The shadow figure as the mall's photo booth took it: head and shoulders of the game's own model, lit by a flash. The picture goes at the foot of one of the booth's strips.
#   python tools/blender/booth.py <figure.glb> <out.png> [yaw degrees] [samples]
import bpy, sys, math, mathutils as mu
src, out = sys.argv[1:3]; yaw = float(sys.argv[3]) if len(sys.argv) > 3 else 0; n = int(sys.argv[4]) if len(sys.argv) > 4 else 24
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src); S = bpy.context.scene
arm = next((o for o in S.objects if o.type == 'ARMATURE'), None); print('actions', [a.name for a in bpy.data.actions], 'meshes', [(o.name, [m.name for m in o.data.materials]) for o in S.objects if o.type == 'MESH'])
if arm:
    st = next((a for a in bpy.data.actions if a.name.lower().startswith('stand')), None)
    if arm.animation_data is None: arm.animation_data_create()
    if arm.animation_data.nla_tracks:
        for t in arm.animation_data.nla_tracks: t.mute = True
    if st: arm.animation_data.action = st
S.frame_set(1); bpy.context.view_layer.update()
head = arm.matrix_world @ arm.pose.bones['Head'].head if arm else mu.Vector((0, 0, 1.6)); print('head', head)
def put(kind, name, loc, to, **k):
    d = bpy.data.cameras.new(name) if kind == 'cam' else bpy.data.lights.new(name, kind); o = bpy.data.objects.new(name, d); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (mu.Vector(to) - mu.Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    for a, b in k.items(): setattr(d, a, b)
    return o
a = math.radians(yaw); f = mu.Vector((math.sin(a), -math.cos(a), 0)); aim = head + mu.Vector((0, 0, -.02)); eye = aim + f * 1.5
S.camera = put('cam', 'c', eye, aim, lens=70); side = mu.Vector((f.y, -f.x, 0))
put('AREA', 'flash', eye + mu.Vector((0, 0, .35)) + side * .3, aim, energy=95, size=.25); put('AREA', 'rim', head - f * .9 + side * .8 + mu.Vector((0, 0, .5)), aim, energy=60, size=.4)
S.render.engine = 'CYCLES'; S.cycles.samples = n; S.cycles.device = 'CPU'; S.cycles.use_denoising = False; S.render.threads_mode = 'FIXED'; S.render.threads = 2; S.render.resolution_x = 330; S.render.resolution_y = 440; S.render.film_transparent = True; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = out; S.view_settings.view_transform = 'Standard'
bpy.ops.render.render(write_still=True)
