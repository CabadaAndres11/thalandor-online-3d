# Prepares the Meshy hero mesh: scale to 1.6 m with feet at z 0, decimate, and paint vertex colours
# by projecting the 4-view reference sheet (front, right side, back, left side). Dark outline pixels
# are skipped and the colour is taken from the nearest non-outline pixel.
# blender -b -P tools/blender/paint_hero.py -- <in.glb> <reference.webp> <out_dir>
import bpy, bmesh, sys, os, math
import numpy as np
from mathutils import Vector

src, ref, out = sys.argv[sys.argv.index("--") + 1:][:3]
HEIGHT = 1.6
TRIS = 40000

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
ob = [o for o in bpy.context.scene.objects if o.type == "MESH"][0]
bpy.context.view_layer.objects.active = ob
ob.select_set(True)
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
me = ob.data
co = np.array([v.co[:] for v in me.vertices])
lo, hi = co.min(0), co.max(0)
s = HEIGHT / (hi[2] - lo[2])
for v in me.vertices:
    v.co = Vector(((v.co.x - (lo[0] + hi[0]) / 2) * s, (v.co.y - (lo[1] + hi[1]) / 2) * s, (v.co.z - lo[2]) * s))
dec = ob.modifiers.new("dec", "DECIMATE")
dec.ratio = min(1.0, TRIS / len(me.polygons))
bpy.ops.object.modifier_apply(modifier="dec")
for p in me.polygons:
    p.use_smooth = True
print("tris after decimate", len(me.polygons))

# ---------------------------------------------------------------- reference sheet: 4 figures
img = bpy.data.images.load(ref)
W, H = img.size
px = np.array(img.pixels[:], dtype=np.float32).reshape(H, W, 4)[::-1]  # row 0 = top
alpha = px[:, :, 3] > 0.5
lum = px[:, :, :3].max(2)
outline = lum < 0.16
cols = np.where(alpha.any(0))[0]
runs, start = [], cols[0]
for a, b in zip(cols, cols[1:]):
    if b - a > 20:
        runs.append((start, a)); start = b
runs.append((start, cols[-1]))
assert len(runs) == 4, runs
figs = []
for x0, x1 in runs:
    rows = np.where(alpha[:, x0:x1 + 1].any(1))[0]
    figs.append((x0, rows[0], x1, rows[-1]))
print("figures", figs)
good = alpha & ~outline
# nearest good pixel for every pixel (iterative dilation of colours into outline/background)
colr = np.where(good[..., None], px[:, :, :3], 0)
mask = good.copy()
for _ in range(14):
    nb = np.zeros_like(colr); cnt = np.zeros(mask.shape, np.float32)
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        sm = np.roll(mask, (dy, dx), (0, 1)); sc = np.roll(colr, (dy, dx), (0, 1))
        nb += sc * sm[..., None]; cnt += sm
    grow = (~mask) & (cnt > 0)
    colr[grow] = nb[grow] / cnt[grow][:, None]
    mask |= grow

# ---------------------------------------------------------------- projection
co = np.array([v.co[:] for v in me.vertices])
nrm = np.array([v.normal[:] for v in me.vertices])
lo, hi = co.min(0), co.max(0)
# view: (figure index, screen-x axis in model space, sign, view direction towards the camera)
VIEWS = [
    (0, 0, 1, np.array([0, -1, 0])),   # front: camera at -y, screen right = +x
    (1, 1, -1, np.array([-1, 0, 0])),  # character's right side: camera at -x, screen right = -y
    (2, 0, -1, np.array([0, 1, 0])),   # back: camera at +y, screen right = -x
    (3, 1, 1, np.array([1, 0, 0])),    # left side: camera at +x, screen right = +y
]
depsgraph = bpy.context.evaluated_depsgraph_get()
scn = bpy.context.scene
acc = np.zeros((len(co), 3)); wsum = np.zeros(len(co))
for fi, axis, sign, vd in VIEWS:
    x0, y0, x1, y1 = figs[fi]
    a0, a1 = lo[axis], hi[axis]
    w = np.clip(nrm @ vd, 0, 1) ** 3
    for i in np.where(w > 0.01)[0]:
        p = Vector(co[i]) + Vector(nrm[i]) * 0.002
        hit, *_ = scn.ray_cast(depsgraph, p, Vector(vd))
        if hit:  # something between the vertex and this camera
            continue
        u = (co[i][axis] - a0) / (a1 - a0)
        if sign < 0:
            u = 1 - u
        v = (hi[2] - co[i][2]) / (hi[2] - lo[2])
        ix = int(np.clip(x0 + u * (x1 - x0), 0, W - 1)); iy = int(np.clip(y0 + v * (y1 - y0), 0, H - 1))
        acc[i] += colr[iy, ix] * w[i]; wsum[i] += w[i]
miss = wsum == 0
acc[~miss] /= wsum[~miss][:, None]
# vertices no camera sees: average of painted neighbours
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
for _ in range(30):
    if not miss.any():
        break
    new = miss.copy()
    for i in np.where(miss)[0]:
        nb = [e.other_vert(bm.verts[i]).index for e in bm.verts[i].link_edges]
        nb = [j for j in nb if not miss[j]]
        if nb:
            acc[i] = acc[nb].mean(0); new[i] = False
    miss = new
bm.free()
# ---------------------------------------------------------------- clean palette (toon look)
PAL = {  # name: (sRGB reference colour to match, sRGB colour to paint)
    "hair": ((0.85, 0.12, 0.12), (0.86, 0.16, 0.12)),
    "jacket": ((0.78, 0.1, 0.12), (0.78, 0.13, 0.13)),
    "skin": ((0.96, 0.75, 0.6), (0.98, 0.78, 0.64)),
    "white": ((0.95, 0.95, 0.95), (0.95, 0.94, 0.92)),
    "denim": ((0.25, 0.4, 0.68), (0.24, 0.38, 0.66)),
    "dark": ((0.3, 0.1, 0.1), (0.28, 0.1, 0.1)),
}
names = list(PAL)
ref_c = np.array([PAL[n][0] for n in names])
lab_proj = np.argmin(((acc[:, None, :] - ref_c[None]) ** 2).sum(2), 1)
hair_i, jacket_i, skin_i, white_i, denim_i, dark_i = range(6)
# zones by height (metres, model 1.6 m tall) and orientation, measured on the front render
x, y, z = co[:, 0], co[:, 1], co[:, 2]
ax = np.abs(x)
nfront = nrm[:, 1] < -0.25
lab = np.full(len(co), jacket_i)
lab[z < 0.16] = white_i                                    # sneakers
lab[(z >= 0.16) & (z < 0.585)] = denim_i                   # jeans
lab[(z >= 0.585) & (z < 0.615) & (ax < 0.16)] = white_i    # T-shirt hem under the jacket
lab[(z >= 0.5) & (z < 0.645) & (ax > 0.16)] = skin_i       # fists
shirt = (z >= 0.6) & (z < 0.97) & (ax < 0.055 + (0.97 - z) * 0.03) & (y < 0) & nfront
lab[shirt] = white_i
lab[(z >= 0.95) & (z < 1.06) & (ax < 0.075) & (y < 0.0)] = skin_i   # neck
head = z >= 1.0
face = head & (z < 1.22) & (ax < 0.125) & (y < 0.01) & (nrm[:, 1] < 0.1)
ears = head & (z > 1.06) & (z < 1.16) & (ax > 0.1) & (ax < 0.17) & (np.abs(y) < 0.05)
lab[head & (z >= 1.06)] = hair_i
lab[face | ears] = skin_i
eyes = face & (z > 1.085) & (z < 1.15) & (ax > 0.02) & (ax < 0.085) & (lab_proj == dark_i)
lab[eyes] = dark_i
# smooth the labels: neighbour majority vote
bm = bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
nbs = [[e.other_vert(v).index for e in v.link_edges] for v in bm.verts]
bm.free()
for _ in range(4):
    new = lab.copy()
    for i, nb in enumerate(nbs):
        if nb:
            cnt = np.bincount(lab[nb], minlength=len(names))
            if cnt.max() > len(nb) * 0.6:
                new[i] = cnt.argmax()
    lab = new
paint = np.array([PAL[n][1] for n in names]) ** 2.2  # sRGB -> linear for the colour attribute
ca = me.color_attributes.new("Col", "FLOAT_COLOR", "POINT")
for i, l in enumerate(lab):
    ca.data[i].color = (*paint[l], 1.0)
mat = bpy.data.materials.new("hero")
mat.use_nodes = True
nt = mat.node_tree
attr = nt.nodes.new("ShaderNodeVertexColor"); attr.layer_name = "Col"
nt.links.new(attr.outputs["Color"], nt.nodes["Principled BSDF"].inputs["Base Color"])
nt.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.75
me.materials.clear(); me.materials.append(mat)
# ---------------------------------------------------------------- eyes and brows as small meshes on the face
def flat_mat(name, srgb):
    m = bpy.data.materials.new(name); m.use_nodes = True
    m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = [c ** 2.2 for c in srgb] + [1]
    m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.4
    return m
EYE_M = {"white": flat_mat("eye_white", (0.97, 0.96, 0.94)), "iris": flat_mat("iris", (0.45, 0.08, 0.08)),
         "pupil": flat_mat("pupil", (0.08, 0.03, 0.03)), "spec": flat_mat("spec", (1, 1, 1)), "brow": flat_mat("brow", (0.5, 0.08, 0.06))}
bpy.context.view_layer.update()
depsgraph = bpy.context.evaluated_depsgraph_get()
features = []
def stick(name, x, z, scale, mat, lift, tilt=0.0):
    hit, loc, n, *_ = scn.ray_cast(depsgraph, Vector((x, -1.0, z)), Vector((0, 1, 0)))
    if not hit:
        print("miss", name); return
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, location=loc + n * lift)
    o = bpy.context.active_object
    o.scale = scale
    o.rotation_mode = "QUATERNION"
    o.rotation_quaternion = Vector((0, -1, 0)).rotation_difference(n) @ Vector((0, 0, 1)).rotation_difference(Vector((0, 0, 1)))
    o.rotation_euler = o.rotation_quaternion.to_euler()
    o.rotation_mode = "XYZ"; o.rotation_euler.y += tilt
    o.data.materials.append(EYE_M[mat])
    for p in o.data.polygons:
        p.use_smooth = True
    features.append(o)
for sx in (1, -1):
    ex = sx * 0.046
    stick("white", ex, 1.112, (0.042, 0.007, 0.034), "white", 0.002)
    stick("iris", ex - sx * 0.006, 1.108, (0.025, 0.006, 0.03), "iris", 0.007)
    stick("pupil", ex - sx * 0.006, 1.106, (0.012, 0.005, 0.016), "pupil", 0.011)
    stick("spec", ex - sx * 0.0, 1.12, (0.007, 0.004, 0.007), "spec", 0.014)
    stick("brow", sx * 0.05, 1.15, (0.042, 0.006, 0.008), "brow", 0.005, sx * -0.3)
for o in features:
    o.select_set(True)
ob.select_set(True)
bpy.context.view_layer.objects.active = ob
bpy.ops.object.join()
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, "hero_painted.blend"))

# ---------------------------------------------------------------- previews
scn.render.engine = "BLENDER_EEVEE_NEXT" if "BLENDER_EEVEE_NEXT" in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties["engine"].enum_items] else "BLENDER_EEVEE"
scn.render.resolution_x = scn.render.resolution_y = 900
wd = bpy.data.worlds.new("w"); wd.use_nodes = True
wd.node_tree.nodes["Background"].inputs[0].default_value = (.8, .82, .86, 1); scn.world = wd
sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN")); sun.data.energy = 3
sun.rotation_euler = (math.radians(50), 0, math.radians(30)); scn.collection.objects.link(sun)
cam = bpy.data.objects.new("c", bpy.data.cameras.new("c")); cam.data.type = "ORTHO"; cam.data.ortho_scale = 1.85
scn.collection.objects.link(cam); scn.camera = cam
for n, a in (("front", 0), ("tq", 35), ("side", 90), ("back", 180)):
    r = math.radians(a)
    cam.location = (math.sin(r) * 10, -math.cos(r) * 10, 0.8); cam.rotation_euler = (math.radians(90), 0, r)
    scn.render.filepath = os.path.join(out, f"hero_painted_{n}.png"); bpy.ops.render.render(write_still=True)
print("painted ok")
