"""
Blender 4.x Headless High-Poly Modeling & GLB Export Pipeline
for "The Astral Whale City" (星海漂流城).

Generates three cinema-grade, Subdivision-Surfaced, beveled PBR .glb assets:
  1. public/models/whale.glb        (Organic sculpted astral humpback whale, +X forward)
  2. public/models/observatory.glb  (Detailed stone & brass starlight observatory + telescope)
  3. public/models/lighthouse.glb   (Beveled stone harbor lighthouse + Fresnel lens)
"""

import math
import os
import bpy
import bmesh
from mathutils import Vector, Matrix

OUT_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "public", "models"))
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, base_color, roughness=0.5, metallic=0.0, emission=None, emission_strength=0.0, coat=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = 0.08
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = 'BLEND'
    return mat


def set_smooth(obj):
    if obj.type != 'MESH':
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_subsurf(obj, levels=2):
    mod = obj.modifiers.new(name="Subsurf", type='SUBSURF')
    mod.levels = levels
    mod.render_levels = levels


def add_bevel(obj, width=0.02, segments=2):
    mod = obj.modifiers.new(name="Bevel", type='BEVEL')
    mod.width = width
    mod.segments = segments
    mod.limit_method = 'ANGLE'


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_materials='EXPORT',
        export_draco_mesh_compression_enable=False
    )
    print(f"✅ Exported {path}")


# =============================================================================
# 1. SCULPTED ORGANIC ASTRAL WHALE (whale.glb)
#    Coordinate convention in Blender (Z-up, +X forward):
#    When exported with export_yup=True, Blender (X, Y, Z) -> Three.js (X, Z, -Y)
# =============================================================================
def smoothstep(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def build_whale_glb():
    reset_scene()

    # Procedural starry deep-sapphire whale skin material (bakes cleanly into Principled BSDF)
    whale_skin = make_pbr_mat(
        "AstralWhaleSkin",
        base_color=(0.035, 0.085, 0.23),
        roughness=0.22,
        metallic=0.12,
        emission=(0.04, 0.16, 0.34),
        emission_strength=0.28,
        coat=0.85
    )
    fin_mat = make_pbr_mat(
        "AstralFinMat",
        base_color=(0.08, 0.24, 0.52),
        roughness=0.2,
        metallic=0.1,
        emission=(0.18, 0.62, 0.92),
        emission_strength=0.65,
        coat=0.75
    )
    belly_glow_mat = make_pbr_mat(
        "WhaleBellyPleats",
        base_color=(0.14, 0.42, 0.68),
        roughness=0.28,
        metallic=0.05,
        emission=(0.18, 0.64, 0.88),
        emission_strength=0.42,
        coat=0.5
    )
    eye_mat = make_pbr_mat(
        "WhaleEyeObsidian",
        base_color=(0.015, 0.025, 0.06),
        roughness=0.04,
        metallic=0.15,
        coat=1.0
    )
    star_vein_mat = make_pbr_mat(
        "WhaleStarVeins",
        base_color=(0.45, 0.92, 1.0),
        roughness=0.15,
        emission=(0.35, 0.88, 1.0),
        emission_strength=1.45
    )

    # Loft high-resolution sculpted whale torso using bmesh
    bm = bmesh.new()
    segs_u = 64
    segs_v = 36
    rings = []

    for i in range(segs_u + 1):
        u = i / segs_u  # 0 = tail peduncle (-13.2), 1 = snout tip (+11.8)
        x = -13.2 + u * 25.0

        # Width (Y in Blender)
        if u < 0.34:
            w = 0.42 + ((u / 0.34) ** 1.35) * 3.15
        elif u < 0.78:
            t = (u - 0.34) / 0.44
            w = 3.57 + math.sin(t * math.pi) * 0.68
        else:
            t = (u - 0.78) / 0.22
            w = 3.57 * (max(0.002, 1.0 - t * t) ** 0.5)

        # Height (Z in Blender -> Y in Three.js)
        if u < 0.34:
            t = u / 0.34
            tail_lift = (1.0 - t) * 1.4
            top_z = 0.48 + tail_lift + (t ** 1.4) * 2.45
            bot_z = -0.28 + tail_lift - (t ** 1.2) * 1.65
        elif u < 0.76:
            t = (u - 0.34) / 0.42
            top_z = 2.93 + math.sin(t * math.pi) * 0.4 - t * 0.36
            bot_z = -1.93 - math.sin(t * math.pi) * 0.52
        else:
            t = (u - 0.76) / 0.24
            rnd = max(0.002, 1.0 - t * t) ** 0.54
            top_z = 0.62 + (2.57 - 0.62) * rnd
            bot_z = 0.42 + (-1.93 - 0.42) * (max(0.002, 1.0 - t * t) ** 0.6)

        cz = (top_z + bot_z) * 0.5
        hz = (top_z - bot_z) * 0.5

        ring_verts = []
        for j in range(segs_v):
            a = (j / segs_v) * math.pi * 2.0
            cos_a = math.cos(a)  # +1 top, -1 bottom
            sin_a = math.sin(a)  # ±1 sides

            z_norm = cos_a
            if cos_a > 0 and 0.28 < u < 0.8:
                saddle = smoothstep(0.28, 0.42, u) * (1.0 - smoothstep(0.7, 0.82, u))
                z_norm = cos_a * (1.0 - saddle * 0.48) + (cos_a ** 0.72) * (saddle * 0.48)

            # Sculpted humpback ventral throat pleats
            pleat = 0.0
            if cos_a < -0.18 and 0.42 < u < 0.96:
                pm = smoothstep(-0.18, -0.52, cos_a) * smoothstep(0.42, 0.55, u) * (1.0 - smoothstep(0.9, 0.98, u))
                pleat = math.sin(sin_a * 26.0) * 0.11 * pm

            # Crisp sculpted smiling jaw/mouth crease
            mouth = 0.0
            if u > 0.70 and abs(cos_a + 0.06) < 0.16:
                mm = smoothstep(0.70, 0.82, u) * (1.0 - abs(cos_a + 0.06) / 0.16)
                mouth = -0.18 * mm * abs(sin_a)

            # Subtle dorsal humpback ridge behind city
            ridge = 0.0
            if cos_a > 0.85 and 0.12 < u < 0.3:
                rm = math.sin(((u - 0.12) / 0.18) * math.pi) * smoothstep(0.85, 0.99, cos_a)
                ridge = 0.45 * rm

            vy = sin_a * (w + mouth)
            vz = cz + z_norm * hz + pleat + ridge
            ring_verts.append(bm.verts.new((x, vy, vz)))
        rings.append(ring_verts)

    # Connect rings into quad faces
    for i in range(segs_u):
        r0 = rings[i]
        r1 = rings[i + 1]
        for j in range(segs_v):
            jn = (j + 1) % segs_v
            f = bm.faces.new((r0[j], r1[j], r1[jn], r0[jn]))
            # Assign ventral pleat glowing material on underside of front torso
            u_mid = (i + 0.5) / segs_u
            a_mid = ((j + 0.5) / segs_v) * math.pi * 2.0
            if math.cos(a_mid) < -0.35 and 0.44 < u_mid < 0.94:
                f.material_index = 1
            else:
                f.material_index = 0

    # Cap snout & tail cleanly
    snout_tip = bm.verts.new((11.95, 0.0, 0.54))
    tail_tip = bm.verts.new((-13.45, 0.0, 1.55))
    for j in range(segs_v):
        jn = (j + 1) % segs_v
        bm.faces.new((rings[-1][j], snout_tip, rings[-1][jn]))
        bm.faces.new((rings[0][jn], tail_tip, rings[0][j]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new("WhaleBodyMesh")
    bm.to_mesh(mesh)
    bm.free()

    whale_obj = bpy.data.objects.new("AstralWhaleBody", mesh)
    bpy.context.collection.objects.link(whale_obj)
    whale_obj.data.materials.append(whale_skin)
    whale_obj.data.materials.append(belly_glow_mat)
    set_smooth(whale_obj)
    add_subsurf(whale_obj, levels=2)

    # Sculpted Crescent Tail Flukes (Subdivision Surfaced)
    fluke_bm = bmesh.new()
    fluke_profile = [
        (0.6, 0.0, 0.35),
        (-0.2, 1.4, 0.28),
        (-1.4, 3.2, 0.18),
        (-3.2, 4.9, 0.08),
        (-3.5, 4.3, 0.08),
        (-2.3, 2.2, 0.15),
        (-1.8, 0.6, 0.22),
        (-2.1, 0.0, 0.16),
    ]
    # Build bilateral swept fluke sheet with thickness
    def make_wing_mesh(name, spine_pts, mat, loc, rot=(0, 0, 0)):
        bm_w = bmesh.new()
        w_rings = []
        for idx, (px, py, pz, chord, thick) in enumerate(spine_pts):
            # Airfoil-like 8-vertex cross-section around chord
            sec = []
            for k in range(8):
                ang = (k / 8.0) * math.pi * 2.0
                dx = math.cos(ang) * chord * 0.5
                dz = math.sin(ang) * thick * 0.5
                sec.append(bm_w.verts.new((px + dx, py, pz + dz)))
            w_rings.append(sec)
        for i in range(len(w_rings) - 1):
            for k in range(8):
                kn = (k + 1) % 8
                bm_w.faces.new((w_rings[i][k], w_rings[i + 1][k], w_rings[i + 1][kn], w_rings[i][kn]))
        # Cap ends
        bm_w.faces.new(list(reversed(w_rings[0])))
        bm_w.faces.new(w_rings[-1])
        bmesh.ops.recalc_face_normals(bm_w, faces=bm_w.faces)
        m = bpy.data.meshes.new(name + "Mesh")
        bm_w.to_mesh(m)
        bm_w.free()
        o = bpy.data.objects.new(name, m)
        o.location = loc
        o.rotation_euler = rot
        bpy.context.collection.objects.link(o)
        o.data.materials.append(mat)
        set_smooth(o)
        add_subsurf(o, levels=2)
        return o

    # Left & Right Tail Fluke lobes (swept gracefully back & slightly curled up at tips)
    for side in (-1, 1):
        fluke_pts = [
            (0.2, 0.0, 0.0, 1.9, 0.45),
            (-0.4, side * 1.2, 0.04, 2.25, 0.34),
            (-1.2, side * 2.6, 0.16, 1.95, 0.22),
            (-2.1, side * 4.0, 0.38, 1.35, 0.13),
            (-2.85, side * 5.0, 0.68, 0.55, 0.07),
        ]
        make_wing_mesh(f"TailFluke_{side}", fluke_pts, fin_mat, loc=(-13.0, 0.0, 1.55))

    # Left & Right Sculpted Long Humpback Pectoral Fins
    for side in (-1, 1):
        pec_pts = [
            (0.4, 0.0, 0.0, 2.0, 0.42),
            (-0.5, side * 1.4, -0.25, 1.85, 0.32),
            (-1.6, side * 3.0, -0.62, 1.55, 0.22),
            (-2.7, side * 4.5, -1.02, 1.1, 0.14),
            (-3.6, side * 5.6, -1.35, 0.45, 0.07),
        ]
        make_wing_mesh(f"PectoralFin_{side}", pec_pts, fin_mat, loc=(2.8, side * 3.1, -0.45))

    # Naturalistic Obsidian Almond Eyes (flush behind mouth corner)
    for side in (-1, 1):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=12, radius=0.16, location=(7.55, side * 3.24, 0.44))
        eye = bpy.context.active_object
        eye.name = f"WhaleEye_{side}"
        eye.scale = (1.25, 0.32, 0.72)
        eye.rotation_euler = (0.0, 0.08, -side * 0.34)
        eye.data.materials.append(eye_mat)
        set_smooth(eye)

    # Flowing bioluminescent star-vein ribbons sculpted along both flanks
    for side in (-1, 1):
        curve_data = bpy.data.curves.new(f"StarVein_{side}", type='CURVE')
        curve_data.dimensions = '3D'
        curve_data.bevel_depth = 0.045
        curve_data.bevel_resolution = 3
        spline = curve_data.splines.new('NURBS')
        pts = [
            (7.5, side * 3.25, 0.9),
            (3.5, side * 3.95, 0.65),
            (-1.0, side * 3.85, 0.95),
            (-5.5, side * 2.85, 1.15),
            (-10.0, side * 1.35, 1.35),
        ]
        spline.points.add(len(pts) - 1)
        for idx, (px, py, pz) in enumerate(pts):
            spline.points[idx].co = (px, py, pz, 1.0)
        spline.use_endpoint_u = True
        vein_obj = bpy.data.objects.new(f"StarVein_{side}", curve_data)
        bpy.context.collection.objects.link(vein_obj)
        vein_obj.data.materials.append(star_vein_mat)

    export_glb("whale.glb")


# =============================================================================
# 2. HIGH-DETAIL BEVELED BRASS & STONE OBSERVATORY (observatory.glb)
# =============================================================================
def build_observatory_glb():
    reset_scene()

    stone = make_pbr_mat("ObsStone", (0.58, 0.63, 0.72), roughness=0.78, metallic=0.05)
    brass = make_pbr_mat("ObsBrass", (0.86, 0.66, 0.28), roughness=0.24, metallic=0.92, coat=0.35)
    copper = make_pbr_mat("ObsCopperPatina", (0.28, 0.56, 0.56), roughness=0.42, metallic=0.58)
    warm_glass = make_pbr_mat(
        "ObsWarmGlass",
        base_color=(0.95, 0.72, 0.35),
        roughness=0.16,
        emission=(0.95, 0.58, 0.16),
        emission_strength=1.15
    )
    holo_cyan = make_pbr_mat(
        "ObsHoloCyan",
        base_color=(0.45, 0.95, 1.0),
        roughness=0.1,
        emission=(0.35, 0.9, 1.0),
        emission_strength=1.65
    )

    # Stepped octagonal carved stone base
    for idx, (rad, h, z) in enumerate([(2.15, 0.28, 0.14), (1.95, 0.36, 0.46), (1.78, 0.24, 0.76)]):
        bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=rad, depth=h, location=(0, 0, z))
        o = bpy.context.active_object
        o.data.materials.append(stone)
        add_bevel(o, 0.025, 2)
        set_smooth(o)

    # Ornate brass balustrade around terrace
    bpy.ops.mesh.primitive_torus_add(major_radius=1.9, minor_radius=0.045, major_segments=40, minor_segments=12, location=(0, 0, 1.04))
    rail = bpy.context.active_object
    rail.data.materials.append(brass)
    set_smooth(rail)

    for i in range(18):
        a = (i / 18.0) * math.pi * 2.0
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.026, depth=0.4, location=(math.cos(a) * 1.9, math.sin(a) * 1.9, 0.84))
        p = bpy.context.active_object
        p.data.materials.append(brass)
        set_smooth(p)

    # Warm glowing glass rotunda drum
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=1.38, depth=1.75, location=(0, 0, 1.75))
    core = bpy.context.active_object
    core.data.materials.append(warm_glass)
    set_smooth(core)

    # 12 Fluted brass columns with capitals & bases
    for i in range(12):
        a = (i / 12.0) * math.pi * 2.0
        cx, cy = math.cos(a) * 1.52, math.sin(a) * 1.52
        bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.075, depth=1.82, location=(cx, cy, 1.76))
        col = bpy.context.active_object
        col.data.materials.append(brass)
        add_bevel(col, 0.015, 2)
        set_smooth(col)

        for cz in (0.9, 2.62):
            bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.115, depth=0.12, location=(cx, cy, cz))
            cap = bpy.context.active_object
            cap.data.materials.append(brass)
            set_smooth(cap)

    # Cornice brass rings
    for rz in (0.88, 1.75, 2.66):
        bpy.ops.mesh.primitive_torus_add(major_radius=1.56, minor_radius=0.065 if rz != 1.75 else 0.035, major_segments=48, minor_segments=12, location=(0, 0, rz))
        r = bpy.context.active_object
        r.data.materials.append(brass)
        set_smooth(r)

    # Open arched ribbed brass dome + copper shell segments
    for i in range(8):
        a = (i / 8.0) * math.pi * 2.0
        bpy.ops.mesh.primitive_torus_add(
            major_radius=1.52,
            minor_radius=0.065,
            major_segments=36,
            minor_segments=10,
            location=(0, 0, 2.66),
            rotation=(math.pi * 0.5, 0, a)
        )
        rib = bpy.context.active_object
        rib.data.materials.append(brass)
        set_smooth(rib)

    # Crown ring at top of dome
    bpy.ops.mesh.primitive_torus_add(major_radius=0.42, minor_radius=0.06, major_segments=28, minor_segments=10, location=(0, 0, 4.18))
    crown = bpy.context.active_object
    crown.data.materials.append(brass)
    set_smooth(crown)

    # Detailed Brass Equatorial Telescope protruding upward through the dome
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.19, depth=2.5, location=(0.55, 0.0, 3.65), rotation=(0, 0.58, 0))
    tube = bpy.context.active_object
    tube.data.materials.append(brass)
    add_bevel(tube, 0.015, 2)
    set_smooth(tube)

    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.23, depth=0.22, location=(1.22, 0.0, 4.68), rotation=(0, 0.58, 0))
    lens_rim = bpy.context.active_object
    lens_rim.data.materials.append(copper)
    set_smooth(lens_rim)

    # Floating holographic cyan armillary rings crowning the observatory
    for rad, rot in [(1.55, (0.35, 0.2, 0)), (1.22, (-0.5, 0.6, 0.2)), (1.82, (0.15, -0.35, 0.4))]:
        bpy.ops.mesh.primitive_torus_add(major_radius=rad, minor_radius=0.024, major_segments=56, minor_segments=8, location=(0.15, 0, 4.45), rotation=rot)
        hr = bpy.context.active_object
        hr.data.materials.append(holo_cyan)
        set_smooth(hr)

    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.26, location=(0.15, 0, 4.45))
    core_star = bpy.context.active_object
    core_star.data.materials.append(holo_cyan)
    set_smooth(core_star)

    export_glb("observatory.glb")


# =============================================================================
# 3. HIGH-DETAIL BEVELED HARBOR LIGHTHOUSE (lighthouse.glb)
# =============================================================================
def build_lighthouse_glb():
    reset_scene()

    stone = make_pbr_mat("LHStone", (0.62, 0.67, 0.76), roughness=0.78, metallic=0.05)
    trim_stone = make_pbr_mat("LHStoneDark", (0.42, 0.48, 0.58), roughness=0.82)
    brass = make_pbr_mat("LHBrass", (0.88, 0.68, 0.30), roughness=0.24, metallic=0.92, coat=0.35)
    copper = make_pbr_mat("LHCopper", (0.28, 0.58, 0.56), roughness=0.4, metallic=0.6)
    warm_lamp = make_pbr_mat(
        "LHLamp",
        base_color=(1.0, 0.82, 0.45),
        roughness=0.1,
        emission=(1.0, 0.68, 0.22),
        emission_strength=1.8
    )

    # Tapered stone lighthouse shaft with stone relief rings
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.86, radius2=0.52, depth=2.75, location=(0, 0, 1.375))
    tower = bpy.context.active_object
    tower.data.materials.append(stone)
    set_smooth(tower)

    for z, rad in [(0.15, 0.88), (1.05, 0.74), (1.95, 0.62), (2.68, 0.58)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=rad, minor_radius=0.055, major_segments=32, minor_segments=10, location=(0, 0, z))
        band = bpy.context.active_object
        band.data.materials.append(trim_stone if z < 2.5 else brass)
        set_smooth(band)

    # Corbeled stone & brass gallery deck
    bpy.ops.mesh.primitive_cone_add(vertices=24, radius1=0.56, radius2=0.76, depth=0.22, location=(0, 0, 2.82))
    gal = bpy.context.active_object
    gal.data.materials.append(brass)
    set_smooth(gal)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.74, minor_radius=0.028, major_segments=36, minor_segments=8, location=(0, 0, 3.16))
    rail = bpy.context.active_object
    rail.data.materials.append(brass)
    set_smooth(rail)

    for i in range(12):
        a = (i / 12.0) * math.pi * 2.0
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.018, depth=0.28, location=(math.cos(a) * 0.74, math.sin(a) * 0.74, 3.02))
        p = bpy.context.active_object
        p.data.materials.append(brass)

    # Glowing lantern room + vertical mullions
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.44, depth=0.72, location=(0, 0, 3.28))
    lamp = bpy.context.active_object
    lamp.data.materials.append(warm_lamp)
    set_smooth(lamp)

    for i in range(8):
        a = (i / 8.0) * math.pi * 2.0
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.022, depth=0.76, location=(math.cos(a) * 0.45, math.sin(a) * 0.45, 3.28))
        m = bpy.context.active_object
        m.data.materials.append(brass)

    # Copper-patina cupola dome + lightning spire
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.52, location=(0, 0, 3.64))
    dome = bpy.context.active_object
    dome.scale = (1.0, 1.0, 0.85)
    dome.data.materials.append(copper)
    set_smooth(dome)

    bpy.ops.mesh.primitive_cone_add(vertices=12, radius1=0.06, radius2=0.01, depth=0.58, location=(0, 0, 4.28))
    spire = bpy.context.active_object
    spire.data.materials.append(brass)
    set_smooth(spire)

    export_glb("lighthouse.glb")


if __name__ == "__main__":
    build_whale_glb()
    build_observatory_glb()
    build_lighthouse_glb()
    print("🎉 All Blender high-poly GLB assets generated successfully!")
