import bpy
import math
import os
import mathutils

BASE_DIR = "/Users/user/Documents/Projects/arduino/snookeropener/3D_Enclosure/v1"
LID_STL = os.path.join(BASE_DIR, "stl", "Controller_Box_MG996R_Pocket_Lid.stl")
BASE_STL = os.path.join(BASE_DIR, "stl", "Controller_Box_MG996R_Pocket_Base.stl")
LOGO_PATH = os.path.join(BASE_DIR, "assets", "snooka-logo.png")
RENDER_DIR = os.path.join(BASE_DIR, "renders")
os.makedirs(RENDER_DIR, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'
bpy.context.scene.unit_settings.length_unit = 'MILLIMETERS'
bpy.context.scene.unit_settings.scale_length = 0.001

# 1. Vectorize official Snooka logo
img = bpy.data.images.load(LOGO_PATH)
w, h = img.size[0], img.size[1]
raw_pixels = list(img.pixels)
logo_grid = [[0] * w for _ in range(h)]
for y in range(h):
    for x in range(w):
        if raw_pixels[(y * w + x) * 4 + 3] > 0.35:
            logo_grid[y][x] = -1

comp_counter = 1
for y in range(h):
    for x in range(w):
        if logo_grid[y][x] == -1:
            q = [(x, y)]
            logo_grid[y][x] = comp_counter
            while q:
                cx, cy = q.pop(0)
                for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]:
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < w and 0 <= ny < h and logo_grid[ny][nx] == -1:
                        logo_grid[ny][nx] = comp_counter
                        q.append((nx, ny))
            comp_counter += 1

dirs_8 = [(1, 0), (1, -1), (0, -1), (-1, -1), (-1, 0), (-1, 1), (0, 1), (1, 1)]
def trace_contour(target_id):
    start = None
    for y in range(h - 1, -1, -1):
        for x in range(w):
            if logo_grid[y][x] == target_id:
                start = (x, y)
                break
        if start:
            break
    if not start:
        return []
    loop = [start]
    curr = start
    search_dir = 7
    for _ in range(30000):
        found = False
        for i in range(8):
            d = (search_dir + i) % 8
            nx = curr[0] + dirs_8[d][0]
            ny = curr[1] + dirs_8[d][1]
            if 0 <= nx < w and 0 <= ny < h and logo_grid[ny][nx] == target_id:
                curr = (nx, ny)
                search_dir = (d + 5) % 8
                if curr == start:
                    return loop
                loop.append(curr)
                found = True
                break
        if not found:
            break
    return loop

contours = []
for cid in range(1, comp_counter):
    c = trace_contour(cid)
    if len(c) > 30:
        step = max(1, len(c) // 90)
        contours.append(c[::step])

all_pts = [p for c in contours for p in c]
logo_cx = (min(p[0] for p in all_pts) + max(p[0] for p in all_pts)) / 2.0
logo_cy = (min(p[1] for p in all_pts) + max(p[1] for p in all_pts)) / 2.0
logo_raw_h = max(p[1] for p in all_pts) - min(p[1] for p in all_pts)

# 2. Import FreeCAD lid STL
bpy.ops.wm.stl_import(filepath=LID_STL)
lid = bpy.context.active_object
lid.name = "Controller_Box_MG996R_Pocket_Lid"

def apply_bool(target, tool, op='DIFFERENCE'):
    mod = target.modifiers.new(name=f"Bool_{op}", type='BOOLEAN')
    mod.operation = op
    mod.object = tool
    mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)

# 3. Deboss 23mm Snooka Logo (1.0mm deep into Z=0 outer face)
scale = 23.0 / logo_raw_h
curve_data = bpy.data.curves.new("Logo_Curve", type='CURVE')
curve_data.dimensions = '2D'
curve_data.fill_mode = 'BOTH'
curve_data.extrude = 1.0
for pts in contours:
    spline = curve_data.splines.new('POLY')
    spline.points.add(len(pts) - 1)
    for i, (px, py) in enumerate(pts):
        spline.points[i].co = ((px - logo_cx) * scale, (py - logo_cy) * scale, 0.0, 1.0)
    spline.use_cyclic_u = True

logo_obj = bpy.data.objects.new("MG996R_Lid_Logo", curve_data)
bpy.context.collection.objects.link(logo_obj)
logo_obj.location = (39.0, 53.5, 0.0)
logo_obj.rotation_euler = (0.0, math.pi, 0.0)
bpy.context.view_layer.objects.active = logo_obj
bpy.ops.object.select_all(action='DESELECT')
logo_obj.select_set(True)
bpy.ops.object.convert(target='MESH')
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
apply_bool(lid, logo_obj, 'DIFFERENCE')

# 4. Deboss bold "SNOOKA" text (9.2mm tall, 1.0mm deep)
bpy.ops.object.text_add(location=(39.0, 35.5, 0.0))
txt = bpy.context.active_object
txt.name = "MG996R_Lid_Text"
font_path = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
if os.path.exists(font_path):
    txt.data.font = bpy.data.fonts.load(font_path)
txt.data.body = "SNOOKA"
txt.data.size = 9.2
txt.data.extrude = 1.0
txt.data.align_x = 'CENTER'
txt.data.align_y = 'CENTER'
txt.rotation_euler = (0.0, math.pi, 0.0)
bpy.ops.object.convert(target='MESH')
bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
apply_bool(lid, txt, 'DIFFERENCE')

# 5. Export branded lid STL
bpy.ops.object.select_all(action='DESELECT')
lid.select_set(True)
bpy.context.view_layer.objects.active = lid
bpy.ops.wm.stl_export(filepath=LID_STL, export_selected_objects=True)
print("Exported branded v1/stl/Controller_Box_MG996R_Pocket_Lid.stl")

# 6. Render side-by-side preview of Servo Enclosure Base (tilted to show bottom USB-C port) + Branded Lid
bpy.ops.wm.stl_import(filepath=BASE_STL)
base_obj = bpy.context.active_object
base_obj.name = "Controller_Box_MG996R_Pocket_Base"

# Flip lid upright on the right, tilt base on the left to show bottom USB-C port + interior
lid.rotation_euler = (0.0, math.pi, 0.0)
lid.location = (92.0, -35.0, 2.2)

base_obj.rotation_euler = (math.radians(-65), 0.0, math.radians(20))
base_obj.location = (-55.0, 15.0, 28.0)

m_lid = bpy.data.materials.new("LidTeal")
m_lid.use_nodes = True
m_lid.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.05, 0.36, 0.40, 1.0)
m_lid.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.32
lid.data.materials.append(m_lid)

m_base = bpy.data.materials.new("BaseDark")
m_base.use_nodes = True
m_base.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (0.08, 0.10, 0.13, 1.0)
m_base.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.42
base_obj.data.materials.append(m_base)

scene = bpy.context.scene
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 1280
scene.render.resolution_y = 720
world = bpy.data.worlds.new("W")
scene.world = world
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.14, 0.16, 0.19, 1.0)

cam_d = bpy.data.cameras.new("Cam")
cam = bpy.data.objects.new("Cam", cam_d)
scene.collection.objects.link(cam)
scene.camera = cam
cam.location = (10.0, -140.0, 130.0)
direction = mathutils.Vector((10.0, 0.0, 12.0)) - cam.location
cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

for loc, energy in [((120, -90, 150), 80000), ((-110, 80, 120), 45000)]:
    ld = bpy.data.lights.new("L", "AREA")
    ld.energy = energy
    ld.size = 80
    lo = bpy.data.objects.new("L", ld)
    lo.location = loc
    scene.collection.objects.link(lo)

scene.render.filepath = os.path.join(RENDER_DIR, "render_v1_mg996r_enclosure.png")
bpy.ops.render.render(write_still=True)
print("Rendered v1/renders/render_v1_mg996r_enclosure.png")
