# Turns a skinned T-pose model from a pack (Sketchfab, etc.) into the arms-down rest that
# rig_character.py expects: lowers both upper arms and bakes the pose into the mesh, renames its skin
# weights after our bones (each pack bone goes to the nearest of its ancestors we know), stores its
# joints as the mesh property "joints", drops the armature, shrinks the textures and saves a .blend.
# Knows the Character Creator skeleton (CC_Base_*).
# blender -b -P tools/blender/prepose.py -- <in.glb> <out.blend> [arm_angle_deg=15] [tex=2048]
import bpy, sys, math, re
from mathutils import Vector, Matrix

ARGS = sys.argv[sys.argv.index("--") + 1:]
src, out = ARGS[:2]
OPT = dict(a.split("=") for a in ARGS[2:])
ANGLE = math.radians(float(OPT.get("arm_angle_deg", 15)))  # angle of the lowered arm out from the body
TEX = int(OPT.get("tex", 2048))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
scn = bpy.context.scene
arm = [o for o in scn.objects if o.type == "ARMATURE"][0]
meshes = [o for o in scn.objects if o.type == "MESH" and o.find_armature() == arm]
bpy.context.view_layer.update()

for pb in arm.pose.bones:
    n = pb.name.lower()
    if "upperarm" not in n or "twist" in n or "scale" in n:
        continue
    M = arm.matrix_world
    head = M @ pb.head
    d = ((M @ pb.tail) - head).normalized()
    side = 1.0 if d.x > 0 else -1.0
    goal = Vector((side * math.sin(ANGLE), 0.0, -math.cos(ANGLE)))
    R = d.rotation_difference(goal).to_matrix().to_4x4()
    pb.matrix = M.inverted() @ Matrix.Translation(head) @ R @ Matrix.Translation(-head) @ M @ pb.matrix
    bpy.context.view_layer.update()
    print("lowered", pb.name, tuple(round(c, 2) for c in d), "->", tuple(round(c, 2) for c in goal))

# our bone -> pack bone whose weights it takes; joint name -> (pack bone, head or tail)
KEY = {"Hip": "pelvis", "Pelvis": "pelvis", "Waist": "spine_01", "Spine01": "spine_02", "Spine02": "spine_03",
       "NeckTwist01": "neck_01", "Head": "Head"}
for S, s_ in (("L", "l"), ("R", "r")):
    KEY.update({f"{S}_Clavicle": f"clavicle_{s_}", f"{S}_Upperarm": f"upperarm_{s_}", f"{S}_Forearm": f"lowerarm_{s_}",
                f"{S}_Hand": f"hand_{s_}", f"{S}_Thigh": f"thigh_{s_}", f"{S}_Calf": f"calf_{s_}",
                f"{S}_Foot": f"foot_{s_}", f"{S}_ToeBase": f"ball_{s_}"})
JOINT = {"pelvis": ("Hip", "head"), "spine_02": ("Spine01", "head"), "spine_03": ("Spine02", "head"),
         "neck_01": ("NeckTwist01", "head"), "Head": ("Head", "head")}
for S, s_ in (("L", "l"), ("R", "r")):
    JOINT.update({f"clavicle_{s_}": (f"{S}_Clavicle", "head"), f"upperarm_{s_}": (f"{S}_Upperarm", "head"),
                  f"lowerarm_{s_}": (f"{S}_Forearm", "head"), f"hand_{s_}": (f"{S}_Hand", "head"),
                  f"fingers_{s_}": (f"{S}_Index1", "head"), f"thigh_{s_}": (f"{S}_Thigh", "head"),
                  f"calf_{s_}": (f"{S}_Calf", "head"), f"foot_{s_}": (f"{S}_Foot", "head"),
                  f"ball_{s_}": (f"{S}_ToeBase", "head"), f"toe_{s_}": (f"{S}_ToeBase", "tail")})


def base(name):  # CC_Base_L_Thigh_04 -> L_Thigh
    return re.sub(r"_\d+$", "", name).replace("CC_Base_", "")


by_base = {base(pb.name): pb for pb in arm.pose.bones if "scaleCompensation" not in pb.name}
M = arm.matrix_world
joints = {}
for j, (b, end) in JOINT.items():
    pb = by_base[b]
    joints[j] = list(M @ (pb.head if end == "head" else pb.tail))


def ours(bone):
    while bone is not None:
        if base(bone.name) in KEY:
            return KEY[base(bone.name)]
        bone = bone.parent
    return "pelvis"



for ob in meshes:
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.convert(target="MESH")  # bakes the armature modifier
    bpy.ops.object.parent_clear(type="CLEAR_KEEP_TRANSFORM")
for ob in meshes:
    # merge the pack's groups into ours once the pose is baked (convert keeps the vertex groups)
    target = {g.index: ours(arm.data.bones.get(g.name)) for g in ob.vertex_groups}
    acc = [dict() for _ in ob.data.vertices]
    for v in ob.data.vertices:
        for g in v.groups:
            t = target[g.group]
            acc[v.index][t] = acc[v.index].get(t, 0.0) + g.weight
    ob.vertex_groups.clear()
    groups = {}
    for i, ws in enumerate(acc):
        tot = sum(ws.values()) or 1.0
        for t, w in ws.items():
            if t not in groups:
                groups[t] = ob.vertex_groups.new(name=t)
            groups[t].add([i], w / tot, "REPLACE")
    print("groups", sorted(groups))
for o in list(scn.objects):
    if o not in meshes:
        bpy.data.objects.remove(o)
for im in bpy.data.images:
    if im.size[0] > TEX:
        im.scale(TEX, TEX)
        im.pack()
if len(meshes) > 1:
    bpy.ops.object.select_all(action="DESELECT")
    for o in meshes:
        o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.join()
ob = bpy.context.view_layer.objects.active
ob["joints"] = joints
for im in bpy.data.images:
    if not im.packed_file:
        im.pack()
bpy.ops.wm.save_as_mainfile(filepath=out)
print("written", out, ob.name, "joints", len(joints))
