"""Builds the hill graves (art/nature/tomb_1.glb, tomb_2.glb): a weathered headstone and a stone
cross, each on a low grass-and-earth mound. Run: blender -b -P make_tombs.py -- <out_dir>"""
import bpy, sys, os, math, random

out = sys.argv[sys.argv.index("--") + 1]
random.seed(4)
for o in list(bpy.data.objects):
    bpy.data.objects.remove(o)


def material(name, rgb, rough=0.9):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*rgb, 1)
    p.inputs["Roughness"].default_value = rough
    return m


STONE = material("GraveStone", (0.42, 0.42, 0.40))
MOSS = material("Moss", (0.24, 0.36, 0.16))
EARTH = material("Earth", (0.30, 0.22, 0.14))


def finish(o, mat, bevel=0.03, seg=2):
    o.data.materials.append(mat)
    b = o.modifiers.new("bevel", "BEVEL")
    b.width, b.segments = bevel, seg
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_apply(modifier="bevel")
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
    return o


def cube(size, loc, mat, rot=(0, 0, 0), bevel=0.03):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    return finish(o, mat, bevel)


def mound(length):
    # low earth mound with a mossy cap, in front of the stone (front is -Y in Blender, +Z in Godot)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1, location=(0, -length / 2 - 0.12, 0))
    o = bpy.context.object
    o.scale = (0.42, length / 2, 0.14)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(EARTH)
    bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=1, location=(0, -length / 2 - 0.12, 0.03))
    c = bpy.context.object
    c.scale = (0.36, length / 2 - 0.08, 0.13)
    bpy.ops.object.transform_apply(scale=True)
    c.data.materials.append(MOSS)
    bpy.ops.object.shade_smooth()


def headstone():
    lean = math.radians(random.uniform(-4, 4))
    cube((0.62, 0.14, 0.12), (0, 0, 0.06), STONE)  # base slab
    cube((0.48, 0.1, 0.62), (0, 0, 0.43), STONE, rot=(lean, 0, 0))
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.24, depth=0.1, location=(0, 0, 0.74), rotation=(math.radians(90) + lean, 0, 0))
    finish(bpy.context.object, STONE, 0.02)
    cube((0.3, 0.012, 0.03), (0, -0.055, 0.62), MOSS, bevel=0.005)  # carved line, moss filled
    cube((0.22, 0.012, 0.03), (0, -0.055, 0.54), MOSS, bevel=0.005)
    mound(0.95)


def cross():
    cube((0.4, 0.2, 0.16), (0, 0, 0.08), STONE)
    cube((0.12, 0.1, 0.95), (0, 0, 0.62), STONE, bevel=0.02)
    cube((0.5, 0.1, 0.12), (0, 0, 0.82), STONE, bevel=0.02)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.14, minor_radius=0.025, location=(0, 0, 0.82), rotation=(math.radians(90), 0, 0))
    finish(bpy.context.object, STONE, 0.005, 1)
    mound(0.9)


for name, build in (("tomb_1", headstone), ("tomb_2", cross)):
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    build()
    bpy.ops.export_scene.gltf(filepath=os.path.join(out, name + ".glb"), export_format="GLB", export_apply=True)
    print("wrote", name)
