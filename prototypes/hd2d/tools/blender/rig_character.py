# Rigs a Meshy character (D-028 rev.): scale to its height with feet at z 0, decimate, build a
# humanoid armature from slices of the mesh with the bone names of the Quaternius Universal Animation
# Library (UE mannequin style), bind it with automatic weights, retarget the library animations of its
# profile onto it by matching bone directions, and export a GLB. Also renders a contact sheet.
# blender -b -P tools/blender/rig_character.py -- <in.glb> <UAL1.glb> <UAL2.glb> <out.glb> <sheet.png>
#     [profile=hero|brann] [<out.blend>]
# The chibi Meshy bodies share proportions, so the bone heights are fractions of the height.
import bpy, sys, os, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

ARGS = sys.argv[sys.argv.index("--") + 1:]
src, ual1, ual2, out_glb, out_sheet = ARGS[:5]
OPTS = [a for a in ARGS[5:] if a.startswith("profile=")]
PROFILE = OPTS[0].split("=")[1] if OPTS else "hero"
STRAIGHT = {"pelvis": 0, "spine_01": 0, "spine_02": 0, "spine_03": 0, "neck_01": 0, "Head": 0}
# Per character: height, what it holds, the animations it takes from each library, which of them get
# the full upright correction (CALM) with a lean per bone (degrees, + back, - forward), how far
# walking carries the hips ahead of the feet, the arm hold kept while moving, and the sheet rows.
PROFILES = {
    "hero": {
        "height": 1.6, "prop": "sword",
        "take": [["Sword_Idle", "Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Hit_Chest", "Death01", "Roll", "Sword_Attack"],
                 ["Sword_Regular_A", "Sword_Regular_A_Rec", "Sword_Regular_B", "Sword_Regular_B_Rec", "Sword_Regular_C",
                  "Sword_Regular_Combo", "Sword_Heavy_Combo", "Sword_Block", "Sword_Dash"]],
        # walking and running push the trunk forward, enough that the back (thick hood) stays in front of the hips
        "lean": {"Idle_Loop": STRAIGHT, "Sword_Idle": STRAIGHT,
                 "Walk_Loop": {"pelvis": -10, "spine_01": -22, "spine_02": -26, "spine_03": -28, "neck_01": -18, "Head": -8},
                 "Jog_Fwd_Loop": {"pelvis": -12, "spine_01": -26, "spine_02": -30, "spine_03": -32, "neck_01": -22, "Head": -10}},
        "hips_fwd": {"Walk_Loop": 0.08, "Jog_Fwd_Loop": 0.10},
        "hold": ("Sword_Idle", {"Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop"}),
        "sheet": ["Sword_Idle", "Walk_Loop", "Sword_Regular_Combo", "Sword_Heavy_Combo"],
    },
    "brann": {  # the old smith: hammers, waits facing the hero, talks, nods, hands things over, walks
        "height": 1.72, "prop": "hammer",
        "take": [["Idle_Loop", "Walk_Loop", "Idle_Talking_Loop", "Interact"],
                 ["TreeChopping_Loop", "Yes"]],
        # hammering keeps the trunk nearly upright: the library swing bends the waist into the thick tunic
        "lean": {"Idle_Loop": STRAIGHT, "Idle_Talking_Loop": STRAIGHT,
                 "Walk_Loop": {"pelvis": -5, "spine_01": -12, "spine_02": -15, "spine_03": -16, "neck_01": -10, "Head": -4},
                 "TreeChopping_Loop": {"pelvis": 0, "spine_01": -4, "spine_02": -8, "spine_03": -10, "neck_01": -8, "Head": -6}},
        "hips_fwd": {"Walk_Loop": 0.05},
        # the mantle and belly are thicker than the mannequin: gesturing arms would sink into them, so
        # the arms swing forward and out about the shoulder (degrees). Folded arms vanished under the
        # mantle, so he waits with relaxed arms instead.
        "arms": {"Idle_Talking_Loop": {"fwd": 15, "out": 22, "open": 35}},
        # the long tunic follows the hips more than the thighs, so a wide stance does not bulge it
        "skirt": 0.75,
        "depth": "mid",
        "hold": None,
        "sheet": ["Idle_Loop", "Walk_Loop", "TreeChopping_Loop", "Idle_Talking_Loop"],
    },
    "villager_f": {  # village woman (Meshy): long dress and apron, empty hands; talks, nods, hands over, walks
        "height": 1.55, "prop": None,
        "take": [["Idle_Loop", "Walk_Loop", "Idle_Talking_Loop", "Interact"], ["Yes"]],
        "lean": {"Idle_Loop": STRAIGHT, "Idle_Talking_Loop": STRAIGHT,
                 "Walk_Loop": {"pelvis": -4, "spine_01": -8, "spine_02": -10, "spine_03": -10, "neck_01": -6, "Head": -2}},
        "hips_fwd": {"Walk_Loop": 0.03},
        "hold": None,
        "sheet": ["Idle_Loop", "Walk_Loop", "Idle_Talking_Loop", "Interact"],
        "arms": {"Idle_Talking_Loop": {"fwd": 12, "out": 14, "open": 25}},
        "skirt": 0.85, "skirt_low": 0.12,
        "depth": "mid",
    },
    "villager_m": {  # village man (Meshy): shirt, vest and sash, empty hands; talks, nods, hands over, walks
        "height": 1.62, "prop": None,
        "take": [["Idle_Loop", "Walk_Loop", "Idle_Talking_Loop", "Interact"], ["Yes"]],
        "lean": {"Idle_Loop": STRAIGHT, "Idle_Talking_Loop": STRAIGHT,
                 "Walk_Loop": {"pelvis": -5, "spine_01": -10, "spine_02": -12, "spine_03": -12, "neck_01": -8, "Head": -3}},
        "hips_fwd": {"Walk_Loop": 0.04},
        "hold": None,
        "sheet": ["Idle_Loop", "Walk_Loop", "Idle_Talking_Loop", "Interact"],
        "arms": {"Idle_Talking_Loop": {"fwd": 12, "out": 14, "open": 25}},
        "depth": "mid",
    },
    "mira": {  # Mira (Meshy, her own model): the hero's friend; talks, nods, hands over, walks and runs (the assault)
        "height": 1.58, "prop": None,
        "take": [["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Idle_Talking_Loop", "Interact"], ["Yes"]],
        "lean": {"Idle_Loop": STRAIGHT, "Idle_Talking_Loop": STRAIGHT,
                 "Walk_Loop": {"pelvis": -4, "spine_01": -8, "spine_02": -10, "spine_03": -10, "neck_01": -6, "Head": -2},
                 "Jog_Fwd_Loop": {"pelvis": -8, "spine_01": -16, "spine_02": -18, "spine_03": -18, "neck_01": -12, "Head": -5}},
        "hips_fwd": {"Walk_Loop": 0.03, "Jog_Fwd_Loop": 0.06},
        "hold": None,
        "sheet": ["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Idle_Talking_Loop"],
        "arms": {"Idle_Talking_Loop": {"fwd": 12, "out": 14, "open": 25}},
        "depth": "mid",
    },
    "soldier": {  # armoured soldier (Meshy): guards and patrols; stands guard, walks, runs, fights with a sword
        "height": 1.7, "prop": "sword",
        "take": [["Sword_Idle", "Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Hit_Chest", "Death01", "Idle_Talking_Loop"],
                 ["Sword_Regular_A", "Sword_Regular_A_Rec", "Sword_Regular_B", "Sword_Regular_B_Rec", "Sword_Regular_C",
                  "Sword_Block", "Yes"]],
        "lean": {"Idle_Loop": STRAIGHT, "Sword_Idle": STRAIGHT, "Idle_Talking_Loop": STRAIGHT,
                 "Walk_Loop": {"pelvis": -5, "spine_01": -10, "spine_02": -12, "spine_03": -12, "neck_01": -8, "Head": -3},
                 "Jog_Fwd_Loop": {"pelvis": -8, "spine_01": -16, "spine_02": -18, "spine_03": -20, "neck_01": -12, "Head": -5}},
        "hips_fwd": {"Walk_Loop": 0.04, "Jog_Fwd_Loop": 0.06},
        "hold": ("Sword_Idle", {"Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop"}),
        "sheet": ["Sword_Idle", "Walk_Loop", "Jog_Fwd_Loop", "Sword_Regular_A"],
        "depth": "mid",
    },
    "cultist": {  # hooded cultist (Meshy, D-029): dagger fighter or fire mage, same model; the robe reaches the feet
        "height": 1.65, "prop": "dagger",
        "take": [["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Hit_Chest", "Death01",
                  "Spell_Simple_Enter", "Spell_Simple_Idle_Loop", "Spell_Simple_Shoot", "Spell_Simple_Exit"],
                 ["Sword_Regular_A"]],
        "lean": {"Idle_Loop": STRAIGHT, "Spell_Simple_Idle_Loop": STRAIGHT,
                 "Walk_Loop": {"pelvis": -4, "spine_01": -8, "spine_02": -10, "spine_03": -10, "neck_01": -6, "Head": -2},
                 "Jog_Fwd_Loop": {"pelvis": -8, "spine_01": -14, "spine_02": -16, "spine_03": -18, "neck_01": -10, "Head": -4}},
        "hips_fwd": {"Walk_Loop": 0.03, "Jog_Fwd_Loop": 0.05},
        "hold": None,
        "sheet": ["Idle_Loop", "Jog_Fwd_Loop", "Sword_Regular_A", "Spell_Simple_Shoot"],
        "skirt": 0.85, "skirt_low": 0.1,
        "depth": "mid",
    },
    "goblin": {  # pack model (Sketchfab, CC BY) through prepose.py: keeps its own joints and skin weights
        "height": 1.25, "prop": "dagger",
        "take": [["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Hit_Chest", "Death01"],
                 ["Sword_Regular_A", "Zombie_Scratch"]],
        "lean": {"Idle_Loop": STRAIGHT,
                 "Walk_Loop": {"pelvis": -6, "spine_01": -12, "spine_02": -14, "spine_03": -14, "neck_01": -6, "Head": 4},
                 "Jog_Fwd_Loop": {"pelvis": -8, "spine_01": -16, "spine_02": -18, "spine_03": -18, "neck_01": -8, "Head": 6}},
        "hips_fwd": {"Walk_Loop": 0.04, "Jog_Fwd_Loop": 0.05},
        "hold": None,
        "sheet": ["Idle_Loop", "Jog_Fwd_Loop", "Sword_Regular_A", "Death01"],
    },
}
PR = PROFILES[PROFILE]
# heights of the joints as fractions of the height (measured on the chibi Meshy bodies); pack models
# with other proportions override them
MARKS = {"pelvis": 0.4, "waist": 0.469, "spine_02": 0.525, "spine_03": 0.581, "neck": 0.631, "neck_top": 0.6625,
         "clavicle": 0.622, "shoulder": 0.61, "wrist": 0.43, "hand": 0.35, "hip": 0.35, "knee": 0.18, "ankle": 0.06}
MARKS.update(PR.get("marks", {}))
F = MARKS
HEIGHT = PR["height"]
K = HEIGHT / 1.6  # the bone layout was measured on the 1.6 m hero
TRIS = 12000
FPS = 30

bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene
scn.render.fps = FPS
if src.endswith(".blend"):
    with bpy.data.libraries.load(src, link=False) as (fr, to):
        to.objects = fr.objects
    for o in to.objects:
        scn.collection.objects.link(o)
else:
    bpy.ops.import_scene.gltf(filepath=src)
ob = [o for o in scn.objects if o.type == "MESH"][0]
# a pack model brings its joints (prepose.py), so its skin weights fit the bones
J = {k: Vector(v) for k, v in ob["joints"].items()} if "joints" in ob else None
ob.name = PROFILE
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data
co = np.array([v.co[:] for v in me.vertices])
lo, hi = co.min(0), co.max(0)
s = HEIGHT / (hi[2] - lo[2])
for v in me.vertices:
    v.co = Vector(((v.co.x - (lo[0] + hi[0]) / 2) * s, (v.co.y - (lo[1] + hi[1]) / 2) * s, (v.co.z - lo[2]) * s))
if J:
    J = {k: Vector(((v.x - (lo[0] + hi[0]) / 2) * s, (v.y - (lo[1] + hi[1]) / 2) * s, (v.z - lo[2]) * s)) for k, v in J.items()}

# ---------------------------------------------------------------- landmarks from horizontal slices (full-detail mesh)
co = np.array([v.co[:] for v in me.vertices])


def runs_at(f):
    """x runs (min, max) of the vertices in a thin slice at height fraction f."""
    z = f * HEIGHT
    sl = co[np.abs(co[:, 2] - z) < HEIGHT * 0.008]
    xs = np.sort(sl[:, 0])
    out, st = [], xs[0]
    for a, b in zip(xs, xs[1:]):
        if b - a > HEIGHT * 0.012:
            out.append((st, a)); st = b
    out.append((st, xs[-1]))
    return out


def depth(x, z, r=0.04):
    """mean y of the vertices near (x, z): the middle of the limb front to back."""
    m = (np.abs(co[:, 0] - x) < r) & (np.abs(co[:, 2] - z) < r)
    if not m.any():
        return 0.0
    if PR.get("depth") == "mid":  # halfway between front and back: belts and aprons pull the mean forward
        return float((co[m, 1].min() + co[m, 1].max()) / 2)
    return float(co[m, 1].mean())


def P(x, f):
    z = f * HEIGHT
    return Vector((x, depth(x, z), z))


def leg_x(f):  # centre of the left (+x) leg
    rs = [r for r in runs_at(f) if r[0] > 0]
    if rs:
        return (rs[0][0] + rs[0][1]) / 2
    r = [r for r in runs_at(f) if r[0] <= 0 <= r[1]][0]  # a skirt or tunic joins the legs: half its width
    return r[1] / 2


def hand_x(f, wrist=None):  # centre of the left hand, the outermost run
    r = runs_at(f)[-1]
    if r[0] <= 0 and wrist is not None:  # the fist touches the clothes: keep under the wrist
        return wrist
    if r[0] <= 0:  # the arm rests on a wide dress: the hand hangs under the shoulder
        return torso_w * 0.95
    return (r[0] + r[1]) / 2


torso_w = runs_at(F["shoulder"] - 0.01)[-1][1]
L = {"hand": J["hand_l"], "hip": J["thigh_l"], "knee": J["calf_l"]} if J else {
    "hip": P(leg_x(F["hip"] - 0.05), F["hip"]),
    "knee": P(leg_x(F["knee"]), F["knee"]),
    "ankle": P(leg_x(F["ankle"]), F["ankle"]),
    "shoulder": P(torso_w * 0.88, F["shoulder"]),
    "wrist": P(hand_x(F["wrist"] - 0.01), F["wrist"]),
}
if not J:
    L["hand"] = P(hand_x(F["hand"] + 0.02, L["wrist"].x), F["hand"])
    L["elbow"] = (L["shoulder"] + L["wrist"]) / 2 + Vector((0.01, 0.015, 0))
for k, v in L.items():
    print("landmark", k, tuple(round(c, 3) for c in v))

dec = ob.modifiers.new("dec", "DECIMATE")
dec.ratio = min(1.0, TRIS / len(me.polygons))
bpy.ops.object.modifier_apply(modifier="dec")
for p in me.polygons:
    p.use_smooth = True
print("tris after decimate", len(me.polygons))

# ---------------------------------------------------------------- armature
arm_data = bpy.data.armatures.new("rig")
arm = bpy.data.objects.new("rig", arm_data)
scn.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.mode_set(mode="EDIT")
eb = arm_data.edit_bones


def bone(name, head, tail, parent=None):
    b = eb.new(name)
    b.head, b.tail = head, tail
    b.roll = 0
    if parent:
        b.parent = eb[parent]
        b.use_connect = False
    return b


def C(z):  # point on the body's centre line at height z
    return Vector((0, depth(0, z), z))


if J:  # the pack's own joints: head of each of our bones, the tail where the next one starts
    waist = J["pelvis"].lerp(J["spine_02"], 0.5)
    bone("pelvis", J["pelvis"], waist)
    bone("spine_01", waist, J["spine_02"], "pelvis")
    bone("spine_02", J["spine_02"], J["spine_03"], "spine_01")
    bone("spine_03", J["spine_03"], J["neck_01"], "spine_02")
    bone("neck_01", J["neck_01"], J["Head"], "spine_03")
    bone("Head", J["Head"], Vector((J["Head"].x, J["Head"].y, HEIGHT)), "neck_01")
    for sd in ("l", "r"):
        bone(f"clavicle_{sd}", J[f"clavicle_{sd}"], J[f"upperarm_{sd}"], "spine_03")
        bone(f"upperarm_{sd}", J[f"upperarm_{sd}"], J[f"lowerarm_{sd}"], f"clavicle_{sd}")
        bone(f"lowerarm_{sd}", J[f"lowerarm_{sd}"], J[f"hand_{sd}"], f"upperarm_{sd}")
        bone(f"hand_{sd}", J[f"hand_{sd}"], J[f"fingers_{sd}"], f"lowerarm_{sd}")
        bone(f"thigh_{sd}", J[f"thigh_{sd}"], J[f"calf_{sd}"], "pelvis")
        bone(f"calf_{sd}", J[f"calf_{sd}"], J[f"foot_{sd}"], f"thigh_{sd}")
        bone(f"foot_{sd}", J[f"foot_{sd}"], J[f"ball_{sd}"], f"calf_{sd}")
        bone(f"ball_{sd}", J[f"ball_{sd}"], J[f"toe_{sd}"], f"foot_{sd}")
    L["hand"] = J["fingers_l"]
if not J:
    pelvis, waist, neck_base, neck_top = C(F["pelvis"] * HEIGHT), C(F["waist"] * HEIGHT), C(F["neck"] * HEIGHT), C(F["neck_top"] * HEIGHT)
    bone("pelvis", pelvis, waist)
    bone("spine_01", waist, C(F["spine_02"] * HEIGHT), "pelvis")
    bone("spine_02", C(F["spine_02"] * HEIGHT), C(F["spine_03"] * HEIGHT), "spine_01")
    bone("spine_03", C(F["spine_03"] * HEIGHT), neck_base, "spine_02")
    bone("neck_01", neck_base, neck_top, "spine_03")
    bone("Head", neck_top, Vector((0, neck_top.y, HEIGHT)), "neck_01")
    L["ball"] = L["ankle"] + Vector((0.01, -0.09, -0.07)) * K
    L["toe"] = L["ball"] + Vector((0, -0.06, 0)) * K
for side, sx in () if J else (("l", 1), ("r", -1)):
    m = lambda v: Vector((v.x * sx, v.y, v.z))
    bone(f"clavicle_{side}", m(Vector((0.03, L["shoulder"].y, F["clavicle"] * HEIGHT))), m(L["shoulder"]), "spine_03")
    bone(f"upperarm_{side}", m(L["shoulder"]), m(L["elbow"]), f"clavicle_{side}")
    bone(f"lowerarm_{side}", m(L["elbow"]), m(L["wrist"]), f"upperarm_{side}")
    bone(f"hand_{side}", m(L["wrist"]), m(L["hand"]), f"lowerarm_{side}")
    bone(f"thigh_{side}", m(L["hip"]), m(L["knee"]), "pelvis")
    bone(f"calf_{side}", m(L["knee"]), m(L["ankle"]), f"thigh_{side}")
    bone(f"foot_{side}", m(L["ankle"]), m(L["ball"]), f"calf_{side}")
    bone(f"ball_{side}", m(L["ball"]), m(L["toe"]), f"foot_{side}")
bpy.ops.object.mode_set(mode="OBJECT")

# ---------------------------------------------------------------- weights
bpy.ops.object.select_all(action="DESELECT")
ob.select_set(True)
arm.select_set(True)
bpy.context.view_layer.objects.active = arm
bpy.ops.object.parent_set(type="ARMATURE_NAME" if J else "ARMATURE_AUTO")
if J:  # prepose.py already named the pack's skin weights after our bones: keep them
    for b in arm_data.bones:
        if b.name not in ob.vertex_groups:
            ob.vertex_groups.new(name=b.name)
    for g in list(ob.vertex_groups):
        if g.name not in arm_data.bones:
            ob.vertex_groups.remove(g)
unweighted = sum(1 for v in me.vertices if not any(g.weight > 0.01 for g in v.groups))
print("unweighted vertices", unweighted, "of", len(me.vertices))
if not J and (unweighted > len(me.vertices) * 0.01 or PROFILE != "hero"):
    # bone heat fails or tears layered clothes (mantles, hoods) apart: weight a closed voxel copy and
    # transfer its weights, so every layer follows the body under it
    print("falling back to a voxel proxy")
    # bone heat can fail on a whole proxy (thin shells, hair tufts): coarser voxels close them up
    for vs in (0.012, 0.02, 0.03, 0.045):
        proxy = ob.copy(); proxy.data = me.copy(); scn.collection.objects.link(proxy)
        proxy.parent = None
        proxy.vertex_groups.clear()
        proxy.modifiers.clear()
        rm = proxy.modifiers.new("rm", "REMESH"); rm.mode = "VOXEL"; rm.voxel_size = vs
        bpy.context.view_layer.objects.active = proxy
        bpy.ops.object.modifier_apply(modifier="rm")
        bpy.ops.object.select_all(action="DESELECT")
        proxy.select_set(True); arm.select_set(True)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.parent_set(type="ARMATURE_AUTO")
        pw = sum(1 for v in proxy.data.vertices if any(g.weight > 0.01 for g in v.groups))
        print("voxel proxy", vs, "weighted", pw, "of", len(proxy.data.vertices))
        if pw > len(proxy.data.vertices) * 0.9:
            break
        bpy.data.objects.remove(proxy)
    ob.vertex_groups.clear()
    for b in arm_data.bones:
        ob.vertex_groups.new(name=b.name)
    dt = ob.modifiers.new("dt", "DATA_TRANSFER")
    dt.object = proxy
    dt.use_vert_data = True
    dt.data_types_verts = {"VGROUP_WEIGHTS"}
    dt.vert_mapping = "POLYINTERP_NEAREST"
    dt.layers_vgroup_select_src = "ALL"
    dt.layers_vgroup_select_dst = "NAME"
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_move_to_index(modifier="dt", index=0)
    bpy.ops.object.modifier_apply(modifier="dt")
    bpy.data.objects.remove(proxy)

# thin loose bits (hair tips) can miss both bone heat and the voxel proxy: give every vertex left
# without weights the weights of the nearest weighted vertex, so nothing stays behind
from mathutils.kdtree import KDTree
wmap = {v.index: [(g.group, g.weight) for g in v.groups if g.weight > 0.01] for v in me.vertices}
done = [i for i, w in wmap.items() if w]
kd = KDTree(len(done))
for n, i in enumerate(done):
    kd.insert(me.vertices[i].co, i)
kd.balance()
empty = [i for i, w in wmap.items() if not w]
for i in empty:
    _, j, _ = kd.find(me.vertices[i].co)
    for gi, w in wmap[j]:
        ob.vertex_groups[gi].add([i], w, "REPLACE")
print("filled unweighted vertices", len(empty))

if PR.get("skirt"):
    # cloth hanging around the thighs (further from the thigh bone than the leg itself) hands most of
    # its thigh and calf weight to the pelvis
    gi = {g.name: g.index for g in ob.vertex_groups}
    R0, RAMP = 0.08 * K, 0.06 * K
    # a dress down to the ankles hangs from the hips from that height; a tunic only down to the knees
    LOW = PR["skirt_low"] * HEIGHT if "skirt_low" in PR else L["knee"].z + 0.04 * K
    moved = 0
    for v in me.vertices:
        if not (LOW < v.co.z < L["hip"].z + 0.05 * K):
            continue
        # fading out towards the hem, where boots and shoes must keep following the legs
        fade = min(1.0, (v.co.z - LOW) / (0.12 * K))
        sx = 1 if v.co.x > 0 else -1
        joints = [Vector((L[j].x * sx, L[j].y, L[j].z)) for j in ("hip", "knee", "ankle")]
        dist = 9.0
        for a, b in zip(joints, joints[1:]):  # nearest point on the thigh or the shin
            ab = b - a
            t = max(0.0, min(1.0, (v.co - a).dot(ab) / ab.length_squared))
            dist = min(dist, (v.co - (a + ab * t)).length)
        share = PR["skirt"] * fade * max(0.0, min(1.0, (dist - R0) / RAMP))
        if share <= 0:
            continue
        give = 0.0
        for g in v.groups:
            n = ob.vertex_groups[g.group].name
            if n.startswith(("thigh_", "calf_")) and (n.startswith("thigh_") or v.co.z > L["knee"].z or "skirt_low" in PR):
                w = g.weight * share
                give += w
                g.weight -= w
        if give > 0:
            ob.vertex_groups[gi["pelvis"]].add([v.index], give, "ADD")
            moved += 1
    print("skirt vertices handed to the pelvis", moved)


# ---------------------------------------------------------------- greatsword in the right fist
# grip along y through the fist, blade forward (-y) at rest; rigid, parented to the hand bone


def material(name, rgb, metal=0.0, rough=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*rgb, 1)
    b.inputs["Metallic"].default_value = metal
    b.inputs["Roughness"].default_value = rough
    return m


def piece(kind, size, loc, mat, **kw):
    if kind == "box":
        bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
    elif kind == "cyl":
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.5, depth=1, location=loc, rotation=(math.radians(90), 0, 0))
    elif kind == "tip":
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.5, radius2=0, depth=1, location=loc, rotation=(math.radians(90), math.radians(45), 0))
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    o.data.materials.append(mat)
    return o


H = J["fingers_r"] + Vector((0, 0, 0.02)) if J else Vector((-L["hand"].x, L["hand"].y, L["hand"].z + 0.02))
steel = material("steel", (0.5, 0.53, 0.58), 0.35, 0.35)
gold = material("gold", (0.8, 0.6, 0.22), 0.8, 0.4)
leather = material("leather", (0.3, 0.18, 0.1), 0.0, 0.8)
BLADE = 0.82
iron = material("iron", (0.28, 0.28, 0.3), 0.6, 0.45)
wood = material("wood", (0.45, 0.3, 0.16), 0.0, 0.8)
parts = [
    piece("cyl", (0.034, 0.034, 0.27), H + Vector((0, 0.06, 0)), leather),          # grip, room for two hands
    piece("box", (0.05, 0.05, 0.05), H + Vector((0, 0.205, 0)), gold),               # pommel
    piece("box", (0.26, 0.04, 0.045), H + Vector((0, -0.09, 0)), gold),              # guard
    piece("box", (0.085, BLADE, 0.018), H + Vector((0, -0.11 - BLADE / 2, 0)), steel),  # blade
    piece("tip", (0.085 * 1.42, 0.13, 0.018 * 1.42), H + Vector((0, -0.11 - BLADE - 0.065, 0)), steel),
] if PR["prop"] == "sword" else [  # short dagger, blade forward
    piece("cyl", (0.028, 0.028, 0.11), H + Vector((0, 0.01, 0)), leather),
    piece("box", (0.11, 0.03, 0.03), H + Vector((0, -0.055, 0)), iron),
    piece("box", (0.045, 0.24, 0.012), H + Vector((0, -0.19, 0)), steel),
    piece("tip", (0.045 * 1.42, 0.07, 0.012 * 1.42), H + Vector((0, -0.345, 0)), steel),
] if PR["prop"] == "dagger" else [  # smithing hammer: handle through the fist, iron head across its end
    piece("cyl", (0.032, 0.032, 0.46), H + Vector((0, -0.12, 0)), wood),
    piece("box", (0.07, 0.08, 0.2), H + Vector((0, -0.33, 0)), iron),
]
bpy.ops.object.select_all(action="DESELECT")
for p in parts:
    p.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
sword = bpy.context.object
sword.name = PR["prop"] or "prop"
bpy.ops.object.origin_set(type="ORIGIN_CURSOR")
mw = sword.matrix_world.copy()
sword.parent = arm
sword.parent_type = "BONE"
sword.parent_bone = "hand_r"
sword.matrix_world = mw
if not PR["prop"]:  # empty hands
    bpy.data.objects.remove(sword)
    sword = None

# ---------------------------------------------------------------- retarget the animation library
# Each source bone's rotation away from its rest (world space) is applied to our bone after turning
# our rest direction onto theirs, so their T-pose and our arms-down rest both work; joint positions
# stay ours (big head, short limbs) and the pelvis travel is scaled by the ratio of hip heights.
TAKE = {ual1: PR["take"][0], ual2: PR["take"][1]}
bones = arm_data.bones
order = [b.name for b in bones]  # parents come first in creation order
# The mannequin leans forward; with the big chibi head that reads as hunched and hides the face.
# Straighten these bones towards vertical by this share (turning left and right is kept): a lot when
# standing or moving, less in attacks so the body still puts weight into the swing.
CALM = set(PR["lean"])
UPRIGHT_CALM = {"pelvis": 1.0, "spine_01": 1.0, "spine_02": 1.0, "spine_03": 1.0, "neck_01": 1.0, "Head": 1.0}
UPRIGHT_ACTION = {"spine_01": 0.3, "spine_02": 0.3, "spine_03": 0.3, "neck_01": 0.6, "Head": 0.7}
UP = Vector((0, 0, 1))
# Walking and running also carry the hips (belly, lower back) this far forward of the feet: the
# whole body moves forward and each leg swings back about its hip so the foot keeps its place.
HIPS_FWD = PR["hips_fwd"]


def hips_forward(M, d):
    O = Matrix.Translation(Vector((0, -d, 0)))  # front is -Y
    for n in M:
        M[n] = O @ M[n]
    for side in ("l", "r"):
        hip = M[f"thigh_{side}"] @ bones[f"thigh_{side}"].head_local
        ankle = M[f"foot_{side}"] @ bones[f"foot_{side}"].head_local
        rot = (ankle - hip).rotation_difference(ankle - O.translation - hip).to_matrix().to_4x4()
        swing = Matrix.Translation(hip) @ rot @ Matrix.Translation(-hip)
        M[f"thigh_{side}"] = swing @ M[f"thigh_{side}"]
        M[f"calf_{side}"] = swing @ M[f"calf_{side}"]
        move = Matrix.Translation(swing @ ankle - ankle)  # the foot keeps its angle on the ground
        M[f"foot_{side}"] = move @ M[f"foot_{side}"]
        M[f"ball_{side}"] = move @ M[f"ball_{side}"]


ARMS = PR.get("arms", {})


def arms_out(M, a):
    """swing each arm forward (front is -Y) and away from the body about its shoulder"""
    for side, sx in (("l", 1), ("r", -1)):
        sh = M[f"upperarm_{side}"] @ bones[f"upperarm_{side}"].head_local
        R = Matrix.Rotation(-sx * math.radians(a["out"]), 4, "Y") @ Matrix.Rotation(-math.radians(a["fwd"]), 4, "X")
        X = Matrix.Translation(sh) @ R @ Matrix.Translation(-sh)
        for n in (f"upperarm_{side}", f"lowerarm_{side}", f"hand_{side}"):
            M[n] = X @ M[n]
        if a.get("open"):  # and the forearm turns forward and down about the elbow, away from the chest
            el = M[f"lowerarm_{side}"] @ bones[f"lowerarm_{side}"].head_local
            X = Matrix.Translation(el) @ Matrix.Rotation(math.radians(a["open"]), 4, "X") @ Matrix.Translation(-el)
            for n in (f"lowerarm_{side}", f"hand_{side}"):
                M[n] = X @ M[n]


# The mannequin's idle and walk pull the shoulders back and swing the arms behind the body, which on
# the chibi bodies reads as arms thrown back. In these animations each arm is turned, on average over
# the clip, back to the Meshy rest (arms hanging relaxed at the sides): the clavicle about the chest
# (yaw) and the arm about the shoulder. The arm swing of the clip is kept around that average.
RELAX = set(PR.get("relax", ["Idle_Loop", "Walk_Loop", "Jog_Fwd_Loop", "Spell_Simple_Idle_Loop"]))
RELAX_FWD = math.radians(PR.get("relax_fwd", 4))  # a little further forward than the rest pose


def relax_arms(frames, skip=()):
    for side, sx in (("l", 1), ("r", -1)):
        cl, ua, la, ha = (f"clavicle_{side}", f"upperarm_{side}", f"lowerarm_{side}", f"hand_{side}")
        if ua in skip:
            continue
        b_cl, b_ua = bones[cl], bones[ua]
        rest_back = b_ua.head_local.y - bones["spine_03"].head_local.y
        L = (b_cl.tail_local - b_cl.head_local).length
        back = sum((M[ua] @ b_ua.head_local).y - (M["spine_03"] @ bones["spine_03"].head_local).y for M in frames) / len(frames) - rest_back
        yaw = -sx * math.asin(max(-0.9, min(0.9, back / L)))
        for M in frames:
            c = M[cl] @ b_cl.head_local
            X = Matrix.Translation(c) @ Matrix.Rotation(yaw, 4, "Z") @ Matrix.Translation(-c)
            for n in (cl, ua, la, ha):
                M[n] = X @ M[n]
        rest_d = (b_ua.tail_local - b_ua.head_local).normalized()
        goal = Matrix.Rotation(-RELAX_FWD, 3, "X") @ rest_d  # forward is -Y: -X rotation tips the tail forward
        mean = Vector()
        for M in frames:
            mean += (M[ua].to_3x3() @ rest_d).normalized()
        R = mean.normalized().rotation_difference(goal).to_matrix().to_4x4()
        for M in frames:
            s_ = M[ua] @ b_ua.head_local
            X = Matrix.Translation(s_) @ R @ Matrix.Translation(-s_)
            for n in (ua, la, ha):
                M[n] = X @ M[n]


def up_lean(deg):
    return Vector((0, math.sin(math.radians(deg)), math.cos(math.radians(deg))))
# While standing and moving the sword arm keeps the Sword_Idle hold (sword low, pointing back)
# instead of pumping the fist, which drove the blade through the face.
SWORD_ARM = ["clavicle_r", "upperarm_r", "lowerarm_r", "hand_r"]
HOLD_FROM = PR["hold"] or ("", set())
# The blade must stay out of the head: a sphere around the skull and hair (rest space).
HEAD_C = Vector((0, 0, 1.33 * K))
HEAD_R = 0.31 * K
GUARD = H + Vector((0, -0.09, 0))
TIP = H + Vector((0, -0.11 - BLADE - 0.13, 0))


def clear_head(M):
    """turn the sword arm about the shoulder until the blade misses the head sphere"""
    turned = 0
    for _ in range(16):
        c = M["Head"] @ HEAD_C
        a, b = M["hand_r"] @ GUARD, M["hand_r"] @ TIP
        ab = b - a
        t = max(0.0, min(1.0, (c - a).dot(ab) / ab.length_squared))
        q = a + ab * t
        if (q - c).length >= HEAD_R:
            break
        away = (q - c) if (q - c).length > 1e-4 else Vector((-1, 0, 0))
        goal = c + away.normalized() * (HEAD_R + 0.03)
        sh = M["upperarm_r"] @ bones["upperarm_r"].head_local
        R = (q - sh).rotation_difference(goal - sh).to_matrix().to_4x4()
        X = Matrix.Translation(sh) @ R @ Matrix.Translation(-sh)
        for n in ("upperarm_r", "lowerarm_r", "hand_r"):
            M[n] = X @ M[n]
        turned += 1
    return turned


def apply_matrices(M):
    for n in order:
        b = bones[n]
        Mp = M[b.parent.name] if b.parent else Matrix.Identity(4)
        basis = b.matrix_local.inverted() @ Mp.inverted() @ M[n] @ b.matrix_local
        pb = arm.pose.bones[n]
        pb.rotation_mode = "QUATERNION"
        loc, rot, _ = basis.decompose()
        pb.location = loc
        pb.rotation_quaternion = rot


arm.animation_data_create()
ranges = {}
for path, names in TAKE.items():
    before = set(bpy.data.actions)
    old_objs = set(scn.objects)
    bpy.ops.import_scene.gltf(filepath=path)
    new_objs = [o for o in scn.objects if o not in old_objs]
    srcarm = [o for o in new_objs if o.type == "ARMATURE"][0]
    acts = {a.name.split(".")[0]: a for a in bpy.data.actions if a not in before}
    for a in acts.values():
        a.name = "src_" + a.name
    W = srcarm.matrix_world
    sb = srcarm.data.bones
    rest_q = {n: (W @ sb[n].matrix_local).to_3x3().normalized().to_quaternion() for n in order}
    align = {}
    for n in order:
        sd = (W.to_3x3() @ (sb[n].tail_local - sb[n].head_local)).normalized()
        td = (bones[n].tail_local - bones[n].head_local).normalized()
        align[n] = td.rotation_difference(sd)
    src_pelvis = W @ sb["pelvis"].head_local
    k = bones["pelvis"].head_local.z / src_pelvis.z
    srcarm.animation_data_create()

    def src_rot(n):
        return (W @ srcarm.pose.bones[n].matrix).to_3x3().normalized().to_quaternion() @ rest_q[n].inverted()

    hold = None
    if HOLD_FROM[0] and HOLD_FROM[0] in acts:  # sword-arm hold relative to the chest, from the first Sword_Idle frame
        srcarm.animation_data.action = acts[HOLD_FROM[0]]
        if hasattr(srcarm.animation_data, "action_slot") and len(acts[HOLD_FROM[0]].slots):
            srcarm.animation_data.action_slot = acts[HOLD_FROM[0]].slots[0]
        scn.frame_set(int(acts[HOLD_FROM[0]].frame_range[0]))
        chest = src_rot("spine_03")
        hold = {n: chest.inverted() @ src_rot(n) for n in SWORD_ARM}
    for name in names:
        act_s = acts[name]
        srcarm.animation_data.action = act_s
        if hasattr(srcarm.animation_data, "action_slot") and len(getattr(act_s, "slots", [])):
            srcarm.animation_data.action_slot = act_s.slots[0]
        f0, f1 = int(round(act_s.frame_range[0])), int(round(act_s.frame_range[1]))
        clashes = 0
        act = bpy.data.actions.new(name)
        arm.animation_data.action = act
        baked = []
        for f in range(f0, f1 + 1):
            scn.frame_set(f)
            M = {}
            upright = UPRIGHT_CALM if name in CALM else UPRIGHT_ACTION
            chest = src_rot("spine_03")
            for n in order:
                pb = srcarm.pose.bones[n]
                D = src_rot(n)
                if hold and name in HOLD_FROM[1] and n in hold:
                    D = chest @ hold[n]
                Q = D @ align[n]
                if n in upright:
                    cur = Q @ (bones[n].tail_local - bones[n].head_local).normalized()
                    Q = Quaternion().slerp(cur.rotation_difference(up_lean(PR["lean"][name][n]) if name in CALM else UP), upright[n]) @ Q
                R = Q.to_matrix().to_4x4()
                b = bones[n]
                h = b.head_local
                if b.parent:
                    p = M[b.parent.name] @ h
                else:
                    p = h + ((W @ pb.matrix).translation - src_pelvis) * k
                M[n] = Matrix.Translation(p) @ R @ Matrix.Translation(-h)
            baked.append(M)
        if name in RELAX:
            relax_arms(baked, SWORD_ARM if hold and name in HOLD_FROM[1] else ())
        for i, M in enumerate(baked):
            f = f0 + i
            if name in ARMS:
                arms_out(M, ARMS[name])
            if name in HIPS_FWD:
                hips_forward(M, HIPS_FWD[name])
            if PR["prop"] == "sword":
                clashes += clear_head(M) > 0
            apply_matrices(M)
            for pb in arm.pose.bones:
                pb.keyframe_insert("location", frame=1 + f - f0)
                pb.keyframe_insert("rotation_quaternion", frame=1 + f - f0)
        ranges[name] = (1, 1 + f1 - f0)
        print("baked", name, "frames", 1 + f1 - f0, "blade moved off the head in", clashes)
        trk = arm.animation_data.nla_tracks.new()
        trk.name = name
        trk.strips.new(name, 1, act)
        arm.animation_data.action = None
    for o in new_objs:
        bpy.data.objects.remove(o, do_unlink=True)
print("actions", ranges)

bpy.ops.object.select_all(action="DESELECT")
ob.select_set(True); arm.select_set(True)
if sword:
    sword.select_set(True)
bpy.ops.export_scene.gltf(filepath=out_glb, export_format="GLB", use_selection=True,
                          export_animations=True, export_animation_mode="NLA_TRACKS")
print("exported", out_glb)

# ---------------------------------------------------------------- contact sheet
for t in arm.animation_data.nla_tracks:
    t.mute = True
scn.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
CW, CH = 260, 340
scn.render.resolution_x, scn.render.resolution_y = CW, CH
scn.render.film_transparent = False
world = bpy.data.worlds.new("w"); world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.82, 0.86, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
scn.world = world
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy = 3.0
sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-30))
scn.collection.objects.link(sun)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"; cam.data.ortho_scale = 2.1 * K
scn.collection.objects.link(cam); scn.camera = cam
VIEWS = {"front": 0, "34": 40, "side": 90}
COLS = 6
SHEET = PR["sheet"]
tmp = os.path.join(os.path.dirname(out_sheet), "_cell.png")
rows = []  # (label, view, anim, frames)
for name in SHEET:
    f0, f1 = ranges[name]
    rows.append((name, "34", name, [round(f0 + (f1 - f0) * i / COLS) for i in range(COLS)]))
rows.insert(0, ("rest", "front", None, [1]))
rows.insert(1, ("rest", "side", None, [1]))
sheet = np.zeros((CH * len(rows), CW * COLS, 4), np.float32)
sheet[...] = (0.8, 0.82, 0.86, 1)
for ri, (_, view, anim, frames) in enumerate(rows):
    yaw = math.radians(VIEWS[view])
    d = Vector((math.sin(yaw), -math.cos(yaw), 0.55)).normalized()
    cam.location = Vector((0, 0, 0.8)) + d * 6
    cam.rotation_euler = (d * -1).to_track_quat("-Z", "Y").to_euler()
    arm.animation_data.action = bpy.data.actions[anim] if anim else None
    if not anim:
        for pb in arm.pose.bones:
            pb.location = (0, 0, 0); pb.rotation_quaternion = (1, 0, 0, 0)
    for ci, f in enumerate(frames):
        scn.frame_set(f)
        scn.render.filepath = tmp
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(tmp, check_existing=False)
        px = np.array(img.pixels[:], np.float32).reshape(CH, CW, 4)
        bpy.data.images.remove(img)
        y0 = CH * (len(rows) - 1 - ri)  # numpy rows run bottom-up like Blender pixels
        sheet[y0:y0 + CH, ci * CW:(ci + 1) * CW] = px
out = bpy.data.images.new("sheet", CW * COLS, CH * len(rows), alpha=True)
out.pixels = sheet.ravel().tolist()
out.filepath_raw = out_sheet
out.file_format = "PNG"
out.save()
os.remove(tmp)
print("sheet", out_sheet, [r[0] + "/" + r[1] for r in rows])
extra = [a for a in ARGS[5:] if not a.startswith("profile=")]
if extra:  # optional .blend for inspection
    bpy.ops.wm.save_as_mainfile(filepath=extra[0])
