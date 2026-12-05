"""
Blender 4.x 1:1 比例对齐与导出脚本 —— 《巡星纪：鲸背灯港》
用法：
1. 在 Blender 中打开 Scripting 工作区，新建脚本并粘贴运行本文件。
2. 脚本会创建精确对齐网页 Three.js 场景尺寸的参考占位框（巨鲸、天文台、灯塔、鲸背城范围）。
3. 在对应集合里雕刻/精修模型后，选中目标模型，导出为 glTF Binary (.glb)：
   - 勾选 Include -> Selected Objects
   - Transform -> 勾选 +Y Up（Blender 默认）
   - Geometry -> 勾选 Apply Modifiers、Compress (Draco)
4. 导出文件名对应如下，放入 astral-whale-city/public/models/ 或直接拖入浏览器窗口即可实时替换：
   - whale.glb        (巨鲸，朝向 +X，总长约 27.5m)
   - observatory.glb  (星仪天文台，直径约 4.0m，高约 5.2m)
   - lighthouse.glb   (鲸首领航灯塔，高约 4.5m)
   - city.glb         (整座鲸背城，长约 15.5m)
"""

import bpy


def clear_scene():
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)


def create_wire_guide(name, location, scale):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    obj.display_type = 'WIRE'
    return obj


def setup_astral_whale_reference():
    clear_scene()

    # 1. Sea level reference plane (Z = 0 in Blender -> Y = 0 in Three.js)
    bpy.ops.mesh.primitive_plane_add(size=60.0, location=(0, 0, 0))
    sea = bpy.context.active_object
    sea.name = "REF_Ocean_Level"
    sea.display_type = 'WIRE'

    # 2. Whale bounding reference (+X is head/forward, -X is tail fluke)
    create_wire_guide("GUIDE_Whale_27.5m", location=(-0.8, 0.0, 0.5), scale=(27.5, 9.2, 5.2))

    # 3. Observatory reference (rear-left crest)
    create_wire_guide("GUIDE_Observatory", location=(-4.3, 0.25, 6.8), scale=(4.2, 4.2, 5.2))

    # 4. Lighthouse reference (front prow)
    create_wire_guide("GUIDE_Lighthouse", location=(7.45, 0.0, 5.1), scale=(1.8, 1.8, 4.5))

    # 5. Full City envelope on whale's back
    create_wire_guide("GUIDE_Full_City", location=(0.4, 0.0, 5.4), scale=(15.5, 6.4, 5.5))

    print("✅ 星海漂流城 Blender 1:1 参考坐标系已生成！模型完成后请导出 .glb 并拖入浏览器预览。")


if __name__ == "__main__":
    setup_astral_whale_reference()
