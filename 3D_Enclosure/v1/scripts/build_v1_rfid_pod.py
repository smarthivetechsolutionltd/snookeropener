import bpy
import math
import os
import mathutils

BASE_DIR = "/Users/user/Documents/Projects/arduino/snookeropener/3D_Enclosure/v1"
OUT_DIR = os.path.join(BASE_DIR, "stl")
RENDER_DIR = os.path.join(BASE_DIR, "renders")
LOGO_PATH = os.path.join(BASE_DIR, "assets", "snooka-logo.png")
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(RENDER_DIR, exist_ok=True)

# Clean scene
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.scene.unit_settings.system = 'METRIC'
bpy.context.scene.unit_settings.length_unit = 'MILLIMETERS'
bpy.context.scene.unit_settings.scale_length = 0.001

def create_mat(name, color, roughness=0.35):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs['Base Color'].default_value = color
        bsdf.inputs['Roughness'].default_value = roughness
    return mat

mat_rfid_base = create_mat("Mat_RFID_Base", (0.06, 0.07, 0.09, 1.0), roughness=0.40)
mat_rfid_face = create_mat("Mat_RFID_Face", (0.05, 0.36, 0.40, 1.0), roughness=0.28)

def add_box(name, size, loc, mat=None):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    obj.location = (loc[0], loc[1], loc[2] + size[2] / 2.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if mat:
        obj.data.materials.append(mat)
    return obj

def add_cylinder(name, radius, depth, loc, mat=None, vertices=36):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=(0, 0, 0))
    obj = bpy.context.active_object
    obj.name = name
    obj.location = (loc[0], loc[1], loc[2] + depth / 2.0)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if mat:
        obj.data.materials.append(mat)
    return obj

def apply_boolean(target, tool, operation='DIFFERENCE'):
    mod = target.modifiers.new(name=f"Bool_{operation}", type='BOOLEAN')
    mod.operation = operation
    mod.object = tool
    mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = target
    bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(tool, do_unlink=True)

def add_text_mesh(name, text_str, size, extrude, loc, bold_offset=0.06):
    bpy.ops.object.text_add(location=(0, 0, 0))
    txt = bpy.context.active_object
    txt.name = name
    font_path = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
    if os.path.exists(font_path):
        txt.data.font = bpy.data.fonts.load(font_path)
    txt.data.body = text_str
    txt.data.size = size
    txt.data.extrude = extrude / 2.0
    txt.data.offset = bold_offset
    txt.data.align_x = 'CENTER'
    txt.data.align_y = 'CENTER'
    txt.location = loc
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return txt

# Vectorize official Snooka logo (2 flowing wave components)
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

def create_logo_mesh(name, target_height, loc, extrude=1.2):
    scale = target_height / logo_raw_h
    curve_data = bpy.data.curves.new(f"{name}_Curve", type='CURVE')
    curve_data.dimensions = '2D'
    curve_data.fill_mode = 'BOTH'
    curve_data.extrude = extrude / 2.0
    for pts in contours:
        spline = curve_data.splines.new('POLY')
        spline.points.add(len(pts) - 1)
        for i, (px, py) in enumerate(pts):
            spline.points[i].co = ((px - logo_cx) * scale, (py - logo_cy) * scale, 0.0, 1.0)
        spline.use_cyclic_u = True
    obj = bpy.data.objects.new(name, curve_data)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.select_all(action='DESELECT')
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return obj

# =============================================================
# V1 RFID POD (CLEAN PROTOTYPE DESIGN: NO SWITCH, NO TYPE-C PORT)
# =============================================================
POD_W = 56.0
POD_L = 100.0
POD_BASE_H = 14.0
FACE_H = 3.0

rfid_base = add_box("RFID_Pod_Base", (POD_W, POD_L, POD_BASE_H), (0.0, 0.0, 0.0), mat_rfid_base)

bev = rfid_base.modifiers.new("Bevel", 'BEVEL')
bev.width = 2.0
bev.segments = 6
bev.limit_method = 'ANGLE'
bev.angle_limit = math.radians(60)
bpy.context.view_layer.objects.active = rfid_base
bpy.ops.object.modifier_apply(modifier="Bevel")

# Main internal cavity (2.4mm lean walls, 1.6mm floor)
rfid_cavity = add_box("RFID_Cavity", (51.2, 95.2, 13.5), (0.0, 0.0, 1.6))
apply_boolean(rfid_base, rfid_cavity, 'DIFFERENCE')

# Weight-saving floor cutout windows
floor_cut_1 = add_box("RFID_Floor_Lighten_1", (24.0, 26.0, 5.0), (0.0, -18.0, -1.5))
apply_boolean(rfid_base, floor_cut_1, 'DIFFERENCE')
floor_cut_2 = add_box("RFID_Floor_Lighten_2", (26.0, 12.0, 5.0), (0.0, 37.0, -1.5))
apply_boolean(rfid_base, floor_cut_2, 'DIFFERENCE')

# 4x Corner M2.5 Faceplate Screw Bosses (clean solid walls — NO switch or USB-C cutouts!)
rfid_lid_bosses = [(-22.0, -44.0), (22.0, -44.0), (-22.0, 44.0), (22.0, 44.0)]
for i, (bx, by) in enumerate(rfid_lid_bosses):
    c_boss = add_cylinder(f"RFID_CornerBoss_{i}", 3.2, POD_BASE_H - 1.6, (bx, by, 1.6), mat=mat_rfid_base)
    apply_boolean(rfid_base, c_boss, 'UNION')

# RC522 Standoffs with Pilot Holes (RC522 center at Y = -18.0mm)
rc522_hole_offsets = [
    (-12.775, -23.10),
    ( 12.325, -23.10),
    (-17.375,  14.20),
    ( 17.175,  14.30),
]
for i, (ox, oy) in enumerate(rc522_hole_offsets):
    s_col = add_cylinder(f"RFID_Standoff_{i}", 2.6, 3.4, (ox, -18.0 + oy, 1.6), mat=mat_rfid_base)
    apply_boolean(rfid_base, s_col, 'UNION')
    s_hole = add_cylinder(f"RFID_ScrewPilot_{i}", 1.15, 4.5, (ox, -18.0 + oy, 1.0))
    apply_boolean(rfid_base, s_hole, 'DIFFERENCE')

# Rectangular floor cable pass-through behind RC522 header (Y = +10.0mm)
floor_passthrough = add_box("RFID_Floor_PassThrough", (26.0, 14.0, 6.0), (0.0, 10.0, -2.0))
apply_boolean(rfid_base, floor_passthrough, 'DIFFERENCE')

# Open-top drop-in cable U-notch on left wall (Y = +15..+33mm)
left_dropin_notch = add_box("RFID_Left_DropIn_CableNotch", (8.0, 18.0, 9.0), (-POD_W / 2.0, 24.0, 6.5))
apply_boolean(rfid_base, left_dropin_notch, 'DIFFERENCE')

# HW-479 RGB LED Module mounting cradle (Y = +24.0mm)
hw479_l = add_box("HW479_Plat_L", (2.2, 15.5, 4.4), (-9.0, 24.0, 1.6), mat_rfid_base)
hw479_r = add_box("HW479_Plat_R", (2.2, 15.5, 4.4), ( 9.0, 24.0, 1.6), mat_rfid_base)
apply_boolean(rfid_base, hw479_l, 'UNION')
apply_boolean(rfid_base, hw479_r, 'UNION')

# 4x External table wood mounting ears
ear_protrude = 9.5
ear_len_y = 11.0
ear_thick_z = 3.2
ext_ear_coords = [
    (-POD_W / 2.0 - ear_protrude / 2.0 + 1.2, -32.0),
    ( POD_W / 2.0 + ear_protrude / 2.0 - 1.2, -32.0),
    (-POD_W / 2.0 - ear_protrude / 2.0 + 1.2,   6.0),
    ( POD_W / 2.0 + ear_protrude / 2.0 - 1.2,   6.0),
]
for i, (ex, ey) in enumerate(ext_ear_coords):
    ear_box = add_box(f"RFID_Ext_Ear_{i}", (ear_protrude + 2.4, ear_len_y, ear_thick_z), (ex, ey, 0.0), mat_rfid_base)
    apply_boolean(rfid_base, ear_box, 'UNION')
    hx = -POD_W / 2.0 - ear_protrude / 2.0 if ex < 0 else POD_W / 2.0 + ear_protrude / 2.0
    w_hole = add_cylinder(f"RFID_Ext_WoodHole_{i}", 1.9, ear_thick_z + 4.0, (hx, ey, -1.5))
    apply_boolean(rfid_base, w_hole, 'DIFFERENCE')
    w_csink = add_cylinder(f"RFID_Ext_WoodCsink_{i}", 3.5, 1.8, (hx, ey, ear_thick_z - 1.4))
    apply_boolean(rfid_base, w_csink, 'DIFFERENCE')

# Corner M2.5 pilot holes in base
for i, (bx, by) in enumerate(rfid_lid_bosses):
    boss_hole = add_cylinder(f"RFID_Face_BossHole_{i}", 1.15, 8.0, (bx, by, POD_BASE_H - 7.5))
    apply_boolean(rfid_base, boss_hole, 'DIFFERENCE')

# Export RFID_Pod_Base.stl (resting flat at Z=0)
bpy.ops.object.select_all(action='DESELECT')
rfid_base.select_set(True)
bpy.context.view_layer.objects.active = rfid_base
bpy.ops.wm.stl_export(filepath=os.path.join(OUT_DIR, "RFID_Pod_Base.stl"), export_selected_objects=True)
print("Exported v1/stl/RFID_Pod_Base.stl")

# =============================================================
# V1 RFID POD FACEPLATE (CLEAN — NO I/O SWITCH LABELS, SNOOKA BRANDING)
# =============================================================
rfid_face = add_box("RFID_Pod_Faceplate", (POD_W, POD_L, FACE_H), (0.0, 0.0, 0.0), mat_rfid_face)

bev_f = rfid_face.modifiers.new("Bevel", 'BEVEL')
bev_f.width = 1.4
bev_f.segments = 5
bev_f.limit_method = 'ANGLE'
bev_f.angle_limit = math.radians(60)
bpy.context.view_layer.objects.active = rfid_face
bpy.ops.object.modifier_apply(modifier="Bevel")

# Completely flat underside (no protruding rim so it seats flush over corner bosses & wiring)

# 4x Corner countersunk M2.5 fastener holes
for i, (bx, by) in enumerate(rfid_lid_bosses):
    lh = add_cylinder(f"RFID_Face_ScrewHole_{i}", 1.35, 6.0, (bx, by, -2.0))
    apply_boolean(rfid_face, lh, 'DIFFERENCE')
    lcs = add_cylinder(f"RFID_Face_Csink_{i}", 2.7, 1.6, (bx, by, FACE_H - 1.5))
    apply_boolean(rfid_face, lcs, 'DIFFERENCE')

# 5mm RGB LED aperture (Y = +24.0mm)
rgb_hole = add_cylinder("Faceplate_RGB_Hole", 2.6, 6.0, (0.0, 24.0, -1.0))
apply_boolean(rfid_face, rgb_hole, 'DIFFERENCE')
rgb_bevel = add_cylinder("Faceplate_RGB_Bevel", 3.2, 1.2, (0.0, 24.0, FACE_H - 1.0))
apply_boolean(rfid_face, rgb_bevel, 'DIFFERENCE')

# Raised Snooka Logo (+1.2mm proud, larger for bold 3D-printed visibility)
logo_rfid = create_logo_mesh("Logo_Snooka_Raised", target_height=19.5, loc=(0.0, 38.0, FACE_H + 0.4), extrude=1.6)
apply_boolean(rfid_face, logo_rfid, 'UNION')

# Raised "SNOOKA" branding text (bold, large 8.4mm Arial Bold, +1.2mm proud)
brand_text = add_text_mesh("RFID_Brand_Text", "SNOOKA", size=8.4, extrude=1.6, loc=(0.0, 11.5, FACE_H + 0.4), bold_offset=0.0)
apply_boolean(rfid_face, brand_text, 'UNION')

# Raised RFID tap target graphics (Y = -22.0mm)
r_ring1 = add_cylinder("RFID_Graphic_Ring1", 14.2, 1.0, (0.0, -22.0, FACE_H - 0.3))
r_ring1_c = add_cylinder("RFID_Graphic_Ring1_c", 12.2, 2.0, (0.0, -22.0, FACE_H - 0.8))
apply_boolean(r_ring1, r_ring1_c, 'DIFFERENCE')
apply_boolean(rfid_face, r_ring1, 'UNION')

r_ring2 = add_cylinder("RFID_Graphic_Ring2", 9.6, 1.0, (0.0, -22.0, FACE_H - 0.3))
r_ring2_c = add_cylinder("RFID_Graphic_Ring2_c", 7.8, 2.0, (0.0, -22.0, FACE_H - 0.8))
apply_boolean(r_ring2, r_ring2_c, 'DIFFERENCE')
apply_boolean(rfid_face, r_ring2, 'UNION')

r_dot = add_cylinder("RFID_Graphic_Dot", 2.5, 1.0, (0.0, -22.0, FACE_H - 0.3))
apply_boolean(rfid_face, r_dot, 'UNION')

card_box = add_box("RFID_Card_Outline", (20.0, 13.0, 0.5), (0.0, -22.0, FACE_H - 0.35))
card_box_c = add_box("RFID_Card_Outline_c", (18.2, 11.2, 1.2), (0.0, -22.0, FACE_H - 0.8))
apply_boolean(card_box, card_box_c, 'DIFFERENCE')
apply_boolean(rfid_face, card_box, 'DIFFERENCE')

# Faceplate bottom is already completely flat at Z=0 for export

bpy.ops.object.select_all(action='DESELECT')
rfid_face.select_set(True)
bpy.ops.wm.stl_export(filepath=os.path.join(OUT_DIR, "RFID_Pod_Faceplate.stl"), export_selected_objects=True)
print("Exported v1/stl/RFID_Pod_Faceplate.stl")

# Render verification preview (side-by-side base + faceplate)
rfid_base.location = (-38.0, 0.0, 0.0)
rfid_face.location = (38.0, 0.0, 0.0)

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
cam.location = (0.0, -110.0, 125.0)
direction = mathutils.Vector((0.0, 0.0, 6.0)) - cam.location
cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()

for loc, energy in [((110, -80, 140), 75000), ((-100, 90, 110), 40000)]:
    ld = bpy.data.lights.new("L", "AREA")
    ld.energy = energy
    ld.size = 80
    lo = bpy.data.objects.new("L", ld)
    lo.location = loc
    scene.collection.objects.link(lo)

scene.render.filepath = os.path.join(RENDER_DIR, "render_v1_rfid_pod.png")
bpy.ops.render.render(write_still=True)
print("Rendered v1/renders/render_v1_rfid_pod.png")
