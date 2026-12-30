import os
import FreeCAD  # type: ignore[import-not-found]
import Part  # type: ignore[import-not-found]
import MeshPart  # type: ignore[import-not-found]

OUT_DIR = "/Users/user/Documents/Projects/arduino/snookeropener/3D_Enclosure/Prototype/stl"
os.makedirs(OUT_DIR, exist_ok=True)


def build_mg996r_enclosure():
    """
    Compact, Low-Filament, Easy-Drop-In MG996R Servo + ESP32 Controller Enclosure.
    Redesigned with generous PETG clearance and full-height vertical cable relief
    channels on BOTH ends of the servo pocket so the MG996R + its protruding rubber
    cable boot drop straight in effortlessly with ZERO cable pinching or damage!

    Coordinate system (mounted upright against cabinet wall):
      X: Width  = 78 mm (0..78)   [MG996R pocket centered top, ESP32 DevKit below]
      Y: Depth  = 35 mm (0..35)   [Back wall at Y=0, Open front + slim lid at Y=35]
      Z: Height = 70 mm (0..70)   [Bottom at Z=0, Top deck with drop-in MG996R pocket at Z=70]

    Generous PETG MG996R Allowances (datasheet: body 40.0x20.2, flange 54.0, boot +5.5mm):
      - Body pocket:   42.2 x 21.8 mm  (+1.1mm/side X, +0.8mm/side Y -> effortless drop-in!)
      - Flange seat:   55.6 x 22.4 mm  (+0.8mm/side X, +1.1mm/side Y)
      - Pocket floor:  OPEN-BOTTOM sleeve (servo hangs cleanly by 4x M3 flange screws, zero cable crush)
      - Cable channel: Full-height 5.8mm W x 7.5mm D vertical drop-in slot on BOTH ends
                       widening to 12mm W below the M3 screw bosses!
    """
    W, D, H = 78.0, 35.0, 70.0
    WALL = 2.2
    BACK_WALL = 2.6

    # 1. Compact outer shell
    base = Part.makeBox(W, D, H, FreeCAD.Vector(0, 0, 0))

    # 2. Hollow electronics cavity (open toward +Y front face)
    cavity = Part.makeBox(
        W - 2 * WALL,
        D - BACK_WALL + 2.0,
        H - 2 * WALL,
        FreeCAD.Vector(WALL, BACK_WALL, WALL)
    )
    base = base.cut(cavity)

    # 3. Easy-Drop-In, Rib-Reinforced, Open-Bottom MG996R Servo Pocket
    sx, sy = W / 2.0, 15.8  # Centered at X=39.0, Y=15.8
    pocket_x = 42.2         # 40.0..40.5 body + generous PETG drop-in allowance
    pocket_y = 21.8         # 20.2 body + generous PETG drop-in allowance
    flange_x = 55.6         # 54.0 flange + 1.6mm total clearance
    flange_y = 22.4
    flange_seat_depth = 2.6
    sleeve_t = 2.6
    sleeve_h = 28.0         # Open-bottom sleeve (no bottom floor to crush cables!)

    # 3A. Thin-walled outer sleeve wrapping the MG996R body
    sleeve_w = pocket_x + 2 * sleeve_t   # 47.4 mm
    sleeve_d = pocket_y + 2 * sleeve_t   # 27.0 mm
    servo_sleeve = Part.makeBox(
        sleeve_w, sleeve_d, sleeve_h,
        FreeCAD.Vector(sx - sleeve_w / 2.0, sy - sleeve_d / 2.0, H - sleeve_h)
    )
    base = base.fuse(servo_sleeve)

    # 3B. Targeted M3 Flange Screw Bosses (12mm deep solid meat ONLY under the 2 servo mounting ears)
    boss_ear_w = 10.5
    boss_ear_d = flange_y + 2 * sleeve_t  # 27.6 mm
    boss_ear_h = 12.0
    for side in (-1, 1):
        bx = sx + side * (pocket_x / 2.0 + boss_ear_w / 2.0 - 0.5) - boss_ear_w / 2.0
        ear_boss = Part.makeBox(
            boss_ear_w, boss_ear_d, boss_ear_h,
            FreeCAD.Vector(bx, sy - boss_ear_d / 2.0, H - boss_ear_h)
        )
        base = base.fuse(ear_boss)

    # 3C. 2x Structural Load-Transfer Gusset Ribs tying the servo sleeve to the back wall
    for side in (-1, 1):
        gx = sx + side * (pocket_x / 2.0 + 3.2) - 1.3
        gusset = Part.makeBox(
            2.6, sy - pocket_y / 2.0 + 4.0, 16.0,
            FreeCAD.Vector(gx, BACK_WALL - 0.5, H - 26.0)
        )
        base = base.fuse(gusset)

    # 3D. Cut recessed mounting flange seat at top (Z = H - 2.6 .. H)
    flange_cut = Part.makeBox(
        flange_x, flange_y, flange_seat_depth + 2.0,
        FreeCAD.Vector(sx - flange_x / 2.0, sy - flange_y / 2.0, H - flange_seat_depth)
    )
    base = base.cut(flange_cut)

    # 3E. Cut OPEN-BOTTOM vertical MG996R body drop-in pocket (goes completely through sleeve!)
    body_cut = Part.makeBox(
        pocket_x, pocket_y, sleeve_h + 4.0,
        FreeCAD.Vector(sx - pocket_x / 2.0, sy - pocket_y / 2.0, H - sleeve_h - 2.0)
    )
    base = base.cut(body_cut)

    # 3F. FULL-HEIGHT VERTICAL CABLE RELIEF CHANNELS ON BOTH ENDS (-X and +X)!
    # Lets the MG996R's protruding bottom rubber cable boot (~5.0mm W x 5.5mm deep) drop straight
    # down from the top flange through the open bottom with ZERO bending or pinching!
    for side in (-1, 1):
        # Upper narrow slot (5.8mm W x 8.0mm deep) cleanly between the 2 M3 screw holes (spaced 10mm)
        slot_x = (sx + pocket_x / 2.0 - 1.0) if side == 1 else (sx - pocket_x / 2.0 - 7.0)
        upper_cable_ch = Part.makeBox(
            8.0, 5.8, sleeve_h + 4.0,
            FreeCAD.Vector(slot_x, sy - 2.9, H - sleeve_h - 2.0)
        )
        base = base.cut(upper_cable_ch)

        # Lower wide open-front relief below the M3 bosses (Z = H - sleeve_h - 2 .. H - 12.5)
        # Allows pre-soldered MG996R cable + connector to pass freely into the ESP32 bay!
        lower_cable_ch = Part.makeBox(
            10.0, D - (sy - 6.0) + 2.0, sleeve_h - 10.5,
            FreeCAD.Vector(slot_x - (1.0 if side == -1 else 0.0), sy - 6.0, H - sleeve_h - 2.0)
        )
        base = base.cut(lower_cable_ch)

    # 3G. Cut 4 x M3 Servo Mounting Screw Pilot Holes (48.5mm x 10.0mm spacing, 10mm deep)
    for dx in (-48.5 / 2.0, 48.5 / 2.0):
        for dy in (-10.0 / 2.0, 10.0 / 2.0):
            shole = Part.makeCylinder(
                1.5, 11.5,
                FreeCAD.Vector(sx + dx, sy + dy, H - flange_seat_depth - 9.5),
                FreeCAD.Vector(0, 0, 1)
            )
            base = base.cut(shole)

    # 4. 4 x Compact Front Lid Corner Bosses (M3 screws at Y = D)
    boss_r = 3.5
    lid_screw_coords = [
        (WALL + boss_r, WALL + boss_r),
        (W - WALL - boss_r, WALL + boss_r),
        (W - WALL - boss_r, H - WALL - boss_r),
        (WALL + boss_r, H - WALL - boss_r),
    ]
    for lx, lz in lid_screw_coords:
        b_cyl = Part.makeCylinder(
            boss_r, 10.0,
            FreeCAD.Vector(lx, D - 10.0, lz),
            FreeCAD.Vector(0, 1, 0)
        )
        base = base.fuse(b_cyl)
        b_hole = Part.makeCylinder(
            1.45, 9.0,
            FreeCAD.Vector(lx, D - 8.5, lz),
            FreeCAD.Vector(0, 1, 0)
        )
        base = base.cut(b_hole)

    # 5. 4 x Compact External Cabinet Mounting Ears (Top pair right beside MG996R load zone)
    ear_w = 11.0
    ear_h = 13.0
    ear_t = 4.0
    for ex in (-ear_w, W):
        for ez in (6.0, H - 5.0 - ear_h):
            ear = Part.makeBox(ear_w, ear_t, ear_h, FreeCAD.Vector(ex, 0, ez))
            base = base.fuse(ear)
            hx = ex + ear_w / 2.0
            hz = ez + ear_h / 2.0
            wh = Part.makeCylinder(2.1, ear_t + 4.0, FreeCAD.Vector(hx, -2.0, hz), FreeCAD.Vector(0, 1, 0))
            base = base.cut(wh)

    # 6. Open-Front Drop-In Cable U-Slots (no desoldering needed!)
    cable_exit_bottom = Part.makeBox(20.0, D - 10.0, 6.0, FreeCAD.Vector(44.0, 12.0, -1.0))
    base = base.cut(cable_exit_bottom)
    cable_exit_left = Part.makeBox(WALL + 4.0, D - 14.0, 16.0, FreeCAD.Vector(-2.0, 16.0, 22.0))
    base = base.cut(cable_exit_left)

    # 7. INTEGRATED ESP32 DEVKIT MOUNTING CRADLE (Lower Chamber: Z=4..36)
    esp_cx = 44.0       # Positioned so right edge USB aligns cleanly with right wall X=78
    esp_cz = 19.5       # Safely below MG996R open-bottom sleeve (which ends at Z=42.0)
    esp_standoff_h = 5.5
    esp_pcb_l = 55.6
    esp_pcb_w = 28.6

    # Back-wall weight-relief & cooling cutout centered behind ESP32
    back_vent = Part.makeBox(
        34.0, BACK_WALL + 4.0, 14.0,
        FreeCAD.Vector(esp_cx - 17.0, -2.0, esp_cz - 7.0)
    )
    base = base.cut(back_vent)

    # 4 x M2.5 Standoff Pillars (49.0 x 23.0 mm ESP32 hole pattern)
    for dx in (-49.0 / 2.0, 49.0 / 2.0):
        for dz in (-23.0 / 2.0, 23.0 / 2.0):
            pillar = Part.makeCylinder(
                2.8, esp_standoff_h,
                FreeCAD.Vector(esp_cx + dx, BACK_WALL, esp_cz + dz),
                FreeCAD.Vector(0, 1, 0)
            )
            base = base.fuse(pillar)
            phole = Part.makeCylinder(
                1.2, esp_standoff_h + 1.0,
                FreeCAD.Vector(esp_cx + dx, BACK_WALL + 0.5, esp_cz + dz),
                FreeCAD.Vector(0, 1, 0)
            )
            base = base.cut(phole)

    # Slim Top & Bottom Guide Rails along ESP32 PCB edges
    rail_len = 32.0
    rail_depth = esp_standoff_h + 3.0
    for dz_edge in (-(esp_pcb_w / 2.0 + 1.8), (esp_pcb_w / 2.0)):
        rail = Part.makeBox(
            rail_len, rail_depth, 1.8,
            FreeCAD.Vector(esp_cx - rail_len / 2.0, BACK_WALL, esp_cz + dz_edge)
        )
        base = base.fuse(rail)

    # Left End-Stop Rib
    end_stop = Part.makeBox(
        2.0, rail_depth, 14.0,
        FreeCAD.Vector(esp_cx - esp_pcb_l / 2.0 - 2.0, BACK_WALL, esp_cz - 7.0)
    )
    base = base.fuse(end_stop)

    # Right-Wall USB-C / Micro-USB Access Cutout
    usb_cut = Part.makeBox(
        WALL + 4.0, 10.5, 14.0,
        FreeCAD.Vector(W - WALL - 2.0, BACK_WALL + esp_standoff_h - 1.0, esp_cz - 7.0)
    )
    base = base.cut(usb_cut)

    # 8. Slim Ventilated Front Lid (2.2mm thick for crisp 0.85mm branding, exported flat on XY)
    lid_t = 2.2
    lid = Part.makeBox(W, H, lid_t, FreeCAD.Vector(0, 0, 0))
    lip = Part.makeBox(
        W - 2 * WALL - 0.7,
        H - 2 * WALL - 0.7,
        1.6,
        FreeCAD.Vector(WALL + 0.35, WALL + 0.35, lid_t)
    )
    lip_cut = Part.makeBox(
        W - 2 * WALL - 4.3,
        H - 2 * WALL - 4.3,
        2.6,
        FreeCAD.Vector(WALL + 2.15, WALL + 2.15, lid_t - 0.2)
    )
    lid = lid.fuse(lip).cut(lip_cut)

    # 4 x M3 Countersunk Lid Screw Holes
    for lx, lz in lid_screw_coords:
        lh = Part.makeCylinder(1.65, lid_t + 4.0, FreeCAD.Vector(lx, lz, -1.0))
        lid = lid.cut(lh)
        lcs = Part.makeCone(3.1, 1.65, 1.4, FreeCAD.Vector(lx, lz, 0.0))
        lid = lid.cut(lcs)

    # 4 x Ventilation Louver Slots over lower ESP32 chamber
    for i in range(4):
        slot = Part.makeBox(38.0, 2.4, lid_t + 4.0, FreeCAD.Vector((W - 38.0) / 2.0, 12.0 + i * 5.2, -1.0))
        lid = lid.cut(slot)

    return base, lid


def export_stl(shape, filename):
    out_path = os.path.join(OUT_DIR, filename)
    mesh = MeshPart.meshFromShape(Shape=shape, LinearDeflection=0.1, AngularDeflection=0.25, Relative=False)
    mesh.write(out_path)
    bb = shape.BoundBox
    vol_cm3 = shape.Volume / 1000.0
    print(f"Exported {filename}: {mesh.CountFacets} tris | Size: {bb.XLength:.1f} x {bb.YLength:.1f} x {bb.ZLength:.1f} mm | Vol: {vol_cm3:.2f} cm3 (~{vol_cm3*1.27:.1f}g solid PETG) | Solid: {shape.isValid()}")


base, lid = build_mg996r_enclosure()
export_stl(base, "Controller_Box_MG996R_Pocket_Base.stl")
export_stl(lid, "Controller_Box_MG996R_Pocket_Lid.stl")
