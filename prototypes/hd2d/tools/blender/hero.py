# Protagonist modelled in Blender by script (D-028 revision): skin-modifier body + subdivision,
# head, hair, clothes colours. Renders previews; later exports glTF with its armature.
# blender -b -P tools/blender/hero.py -- <out_dir>
import bpy, bmesh, math, sys, os
from mathutils import Vector

OUT = sys.argv[sys.argv.index("--") + 1] if "--" in sys.argv else "."
bpy.ops.wm.read_factory_settings(use_empty=True)
scn = bpy.context.scene

def mat(name, hexc, rough=0.7):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    c = [int(hexc[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    b.inputs["Base Color"].default_value = [x ** 2.2 for x in c] + [1]
    b.inputs["Roughness"].default_value = rough
    return m

M = {k: mat(k, v) for k, v in {
    "skin": "#f4c6a0", "jacket": "#c8302a", "jacket_d": "#8a1a18", "shirt": "#f6f3ec", "denim": "#4a6aa0",
    "shoe": "#f6f6f2", "sole": "#a4a4a0", "hair": "#d8481e", "eye": "#2a1c1a", "iris": "#6a3a22", "white": "#ffffff",
    "belt": "#5a3a22", "mouth": "#b05a4a", "brow": "#a02c12"}.items()}

def link(ob):
    scn.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    return ob

def apply_mods(ob):
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    for md in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=md.name)
    ob.select_set(False)

# ---------------------------------------------------------------- body: skin modifier "stick figure"
# Blender: z up, the character faces -y. (x, y, z, rx, ry)
V = {
    "hips": (0, 0.0, 0.72, 0.155, 0.11), "waist": (0, 0.0, 0.86, 0.14, 0.10), "chest": (0, 0.0, 1.0, 0.168, 0.11),
    "neck0": (0, 0.0, 1.12, 0.07, 0.065), "neck": (0, 0.0, 1.19, 0.055, 0.055),
}
for s, sx in (("L", 1), ("R", -1)):
    V.update({
        f"sh{s}": (sx * 0.18, 0.0, 1.095, 0.07, 0.07), f"el{s}": (sx * 0.25, 0.0, 0.88, 0.055, 0.055),
        f"wr{s}": (sx * 0.30, -0.01, 0.69, 0.042, 0.038), f"ha{s}": (sx * 0.315, -0.015, 0.615, 0.05, 0.03),
        f"hip{s}": (sx * 0.09, 0.0, 0.69, 0.095, 0.095), f"kn{s}": (sx * 0.10, -0.005, 0.39, 0.07, 0.07),
        f"an{s}": (sx * 0.10, 0.0, 0.1, 0.05, 0.05), f"to{s}": (sx * 0.10, -0.1, 0.06, 0.045, 0.035),
    })
E = [("hips", "waist"), ("waist", "chest"), ("chest", "neck0"), ("neck0", "neck")]
for s in "LR":
    E += [("chest", f"sh{s}"), (f"sh{s}", f"el{s}"), (f"el{s}", f"wr{s}"), (f"wr{s}", f"ha{s}"),
          ("hips", f"hip{s}"), (f"hip{s}", f"kn{s}"), (f"kn{s}", f"an{s}"), (f"an{s}", f"to{s}")]
names = list(V)
me = bpy.data.meshes.new("body")
me.from_pydata([V[n][:3] for n in names], [(names.index(a), names.index(b)) for a, b in E], [])
body = link(bpy.data.objects.new("body", me))
sk = body.modifiers.new("skin", "SKIN")
sk.use_smooth_shade = True
for i, n in enumerate(names):
    body.data.skin_vertices[0].data[i].radius = V[n][3:5]
body.data.skin_vertices[0].data[names.index("hips")].use_root = True
sub = body.modifiers.new("sub", "SUBSURF")
sub.levels = 3
apply_mods(body)

# ---------------------------------------------------------------- head, hair, face
def add(op, **kw):
    op(**kw)
    return bpy.context.active_object

head = add(bpy.ops.mesh.primitive_uv_sphere_add, segments=32, ring_count=20, location=(0, -0.01, 1.350))
head.scale = (0.17, 0.16, 0.18)
bpy.ops.object.transform_apply(scale=True)
# chin: pull the lower front a bit forward and down for a softer jaw
for v in head.data.vertices:
    if v.co.z < -0.06 and v.co.y < 0:
        v.co.y -= 0.015 * (-v.co.z - 0.06) / 0.12
        v.co.x *= 0.92
head.data.materials.append(M["skin"])
for p in head.data.polygons:
    p.use_smooth = True

hair_parts = []
cap = add(bpy.ops.mesh.primitive_uv_sphere_add, segments=24, ring_count=16, location=(0, 0.015, 1.415))
cap.scale = (0.185, 0.18, 0.15)
hair_parts.append(cap)
back = add(bpy.ops.mesh.primitive_uv_sphere_add, segments=24, ring_count=16, location=(0, 0.06, 1.330))
back.scale = (0.175, 0.13, 0.17)
hair_parts.append(back)
SPIKES = [  # direction (dx, dy, dz), base point on the cap, length
    ((0, -0.2, 1), (0, -0.02, 1.540), 0.2), ((-0.6, 0, 1), (-0.09, 0, 1.520), 0.19), ((0.6, 0, 1), (0.09, 0, 1.520), 0.19),
    ((-0.4, 0.6, 0.8), (-0.06, 0.08, 1.500), 0.2), ((0.4, 0.6, 0.8), (0.06, 0.08, 1.500), 0.2), ((0, 1, 0.3), (0, 0.15, 1.430), 0.2),
    ((-1, 0.3, 0.4), (-0.16, 0.05, 1.440), 0.16), ((1, 0.3, 0.4), (0.16, 0.05, 1.440), 0.16), ((-0.6, 1, -0.2), (-0.1, 0.14, 1.340), 0.15),
    ((0.6, 1, -0.2), (0.1, 0.14, 1.340), 0.15), ((-1, 0, -0.1), (-0.17, -0.02, 1.380), 0.12), ((1, 0, -0.1), (0.17, -0.02, 1.380), 0.12),
    ((-0.3, -1, -0.5), (-0.07, -0.14, 1.460), 0.12), ((0.1, -1, -0.6), (0.01, -0.15, 1.470), 0.13), ((0.5, -1, -0.4), (0.09, -0.13, 1.460), 0.11),
]
for d, base, l in SPIKES:
    dv = Vector(d).normalized()
    c = add(bpy.ops.mesh.primitive_cone_add, vertices=10, radius1=0.055, radius2=0.0, depth=l, location=Vector(base) + dv * l * 0.4)
    c.rotation_mode = "QUATERNION"
    c.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(dv)
    hair_parts.append(c)
for o in hair_parts:
    o.select_set(True)
bpy.context.view_layer.objects.active = hair_parts[0]
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
bpy.ops.object.join()
hair = bpy.context.active_object
hair.name = "hair"
# melt the hair pieces into one shape: voxel remesh + smooth
rm = hair.modifiers.new("remesh", "REMESH")
rm.mode = "VOXEL"
rm.voxel_size = 0.009
sm = hair.modifiers.new("smooth", "SMOOTH")
sm.iterations = 4
sm.factor = 0.6
apply_mods(hair)
hair.data.materials.append(M["hair"])
for p in hair.data.polygons:
    p.use_smooth = True
bpy.ops.object.select_all(action="DESELECT")

def blob(name, loc, scale, m, rot=(0, 0, 0)):
    o = add(bpy.ops.mesh.primitive_uv_sphere_add, segments=16, ring_count=10, location=loc, rotation=rot)
    o.scale = scale
    o.data.materials.append(M[m])
    for p in o.data.polygons:
        p.use_smooth = True
    o.name = name
    return o

for sx in (1, -1):
    blob("eye", (sx * 0.068, -0.148, 1.350), (0.034, 0.012, 0.047), "eye")
    blob("iris", (sx * 0.068, -0.156, 1.342), (0.022, 0.008, 0.03), "iris")
    blob("spec", (sx * 0.078, -0.162, 1.362), (0.01, 0.005, 0.01), "white")
    blob("brow", (sx * 0.07, -0.152, 1.405), (0.04, 0.008, 0.008), "brow", (0, sx * -0.12, 0))
    blob("ear", (sx * 0.168, 0.0, 1.340), (0.022, 0.035, 0.045), "skin")
blob("mouth", (0, -0.152, 1.270), (0.025, 0.006, 0.006), "mouth")
blob("nose", (0, -0.163, 1.310), (0.012, 0.01, 0.012), "skin")

# ---------------------------------------------------------------- clothes as separate layers
for m in ("skin", "denim", "shirt"):
    body.data.materials.append(M[m])
for p in body.data.polygons:
    z = p.center.z
    p.material_index = 0 if abs(p.center.x) > 0.2 else 1 if z < 0.74 else (2 if z < 1.15 and abs(p.center.x) < 0.2 else 0)
    p.use_smooth = True

def shell(name, keep, thick, m):
    """Copies the body faces where keep(center) is true and thickens them outwards: a garment with clean hems."""
    o = body.copy()
    o.data = body.data.copy()
    o.name = name
    scn.collection.objects.link(o)
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if not keep(f.calc_center_median())], context="FACES")
    bm.to_mesh(o.data)
    bm.free()
    o.data.materials.clear()
    o.data.materials.append(M[m])
    so = o.modifiers.new("solid", "SOLIDIFY")
    so.thickness = thick
    so.offset = 1.0
    sb = o.modifiers.new("sub", "SUBSURF")
    sb.levels = 1
    apply_mods(o)
    for p in o.data.polygons:
        p.use_smooth = True
    return o

def jacket_keep(c):
    ax = abs(c.x)
    if ax > 0.2:  # sleeves down to the wrist
        return c.z > 0.7
    if c.z < 0.74 or c.z > 1.16:
        return False
    opening = 0.05 + (c.z - 0.74) * 0.12
    return not (c.y < -0.03 and ax < opening)
shell("jacket", jacket_keep, 0.018, "jacket")
shell("cuffs", lambda c: abs(c.x) > 0.2 and 0.69 < c.z < 0.725, 0.022, "jacket_d")
belt = add(bpy.ops.mesh.primitive_torus_add, major_radius=0.15, minor_radius=0.018, major_segments=40, minor_segments=8, location=(0, 0, 0.745))
belt.scale = (1.03, 0.76, 1)
belt.data.materials.append(M["belt"])
for p in belt.data.polygons:
    p.use_smooth = True
blob("buckle", (0, -0.118, 0.745), (0.03, 0.01, 0.022), "jacket_d")
for sx in (1, -1):
    blob("shoe", (sx * 0.10, -0.035, 0.065), (0.068, 0.13, 0.065), "shoe")
    blob("sole", (sx * 0.10, -0.035, 0.02), (0.072, 0.135, 0.022), "sole")

# ---------------------------------------------------------------- preview renders
scn.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
scn.render.resolution_x, scn.render.resolution_y = 1000, 1000
world = bpy.data.worlds.new("w")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.8, 0.82, 0.86, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.9
scn.world = world
sun = bpy.data.objects.new("sun", bpy.data.lights.new("sun", "SUN"))
sun.data.energy = 3.5
sun.rotation_euler = (math.radians(50), 0, math.radians(30))
link(sun)
cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
cam.data.type = "ORTHO"
cam.data.ortho_scale = 1.9
link(cam)
scn.camera = cam
for name, ang in (("front", 0), ("three_quarter", 35), ("side", 90)):
    a = math.radians(ang)
    cam.location = (math.sin(a) * 5, -math.cos(a) * 5, 0.85)
    cam.rotation_euler = (math.radians(90), 0, a)
    scn.render.filepath = os.path.join(OUT, f"blender_hero_{name}.png")
    bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, "hero.blend"))
print("hero done")
