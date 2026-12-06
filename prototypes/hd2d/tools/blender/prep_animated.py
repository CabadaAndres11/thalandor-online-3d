# Readies an already rigged and animated pack model (a Sketchfab creature, etc.) for the game: scales it
# to its height with the feet at 0 and centred, drops stray objects, shrinks the textures and gives the
# animations clean names ("magic_wolf|claw attack" -> "claw_attack").
# blender -b -P tools/blender/prep_animated.py -- <in.glb> <out.glb> <height_m> [tex=1024]
import bpy, sys, re
from mathutils import Vector, Matrix

ARGS = sys.argv[sys.argv.index("--") + 1:]
src, out, height = ARGS[0], ARGS[1], float(ARGS[2])
OPT = dict(a.split("=") for a in ARGS[3:])
TEX = int(OPT.get("tex", 1024))

bpy.ops.wm.read_factory_settings(use_empty=True)
# Sketchfab's converted skins come apart if the importer guesses the bind pose from the first frame
bpy.ops.import_scene.gltf(filepath=src, guess_original_bind_pose=False)
scn = bpy.context.scene
arm = [o for o in scn.objects if o.type == "ARMATURE"][0]
for pb in arm.pose.bones:  # the importer's bone display shapes would be exported as meshes
    pb.custom_shape = None
for o in list(scn.objects):  # meshes that no armature moves (helpers left in the file)
    if o.type == "MESH" and o.find_armature() is None:
        bpy.data.objects.remove(o)
meshes = [o for o in scn.objects if o.type == "MESH"]
dg = bpy.context.evaluated_depsgraph_get()
pts = []
for o in meshes:
    e = o.evaluated_get(dg)
    pts += [o.matrix_world @ v.co for v in e.to_mesh().vertices]
    e.to_mesh_clear()
lo = Vector([min(p[i] for p in pts) for i in range(3)])
hi = Vector([max(p[i] for p in pts) for i in range(3)])
k = height / (hi.z - lo.z)
roots = [o for o in scn.objects if o.parent is None]
for r in roots:  # scale about the floor centre so the model stands at the origin
    c = Vector(((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, lo.z))
    r.matrix_world = Matrix.Scale(k, 4) @ Matrix.Translation(-c) @ r.matrix_world
print("scale", k, "size", tuple(round((hi[i] - lo[i]) * k, 2) for i in range(3)))
for im in bpy.data.images:
    if im.size[0] > TEX:
        im.scale(TEX, TEX)
for a in list(bpy.data.actions):
    a.name = re.sub(r"[^a-z0-9]+", "_", a.name.split("|")[-1].lower()).strip("_")
    print("action", a.name, tuple(round(f) for f in a.frame_range))
bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_animation_mode="ACTIONS")
print("written", out)
