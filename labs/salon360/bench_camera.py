"""Camera placement for the synthetic OP-10 room bench only. Blender metres."""
from mathutils import Vector

CLEARANCE = 0.4
EYE_HEIGHT = 1.52


def bounds(obj):
    points = [obj.matrix_world @ Vector(v) for v in obj.bound_box]
    return tuple((min(p[i] for p in points), max(p[i] for p in points)) for i in range(3))


def select_eye(scene, deps, floor_id):
    meshes = [obj for obj in scene.objects if obj.type == 'MESH']
    floors = [obj for obj in meshes if obj.get('rubik_role') == 'room'
              and obj.get('rubik_id') == floor_id]
    if len(floors) != 1:
        return None
    floor = floors[0]
    (left, right), (back, front), (_, z) = bounds(floor)
    margin = CLEARANCE + 1e-4  # Avoid tangent placements after float32 conversion.
    obstacles = []
    for obj in meshes:
        if obj == floor:
            continue
        (x0, x1), (y0, y1), (bottom, top) = bounds(obj)
        if top > z and bottom <= z + EYE_HEIGHT + CLEARANCE:
            obstacles.append((x0-margin, x1+margin, y0-margin, y1+margin))

    # Order by metric distance from centre, independent of object and material order.
    offsets = [(i*(right-left)/18, j*(front-back)/18)
               for i in range(-8,9) for j in range(-8,9)]
    for dx, dy in sorted(offsets, key=lambda p: (p[0]**2+p[1]**2, p)):
        x, y = (left+right)/2+dx, (back+front)/2+dy
        if any(x0 <= x <= x1 and y0 <= y <= y1 for x0,x1,y0,y1 in obstacles):
            continue
        eye = Vector((x,y,z+EYE_HEIGHT))
        # Sample support on the selected floor, including the corners of the footprint.
        for u,v in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
            origin = eye + Vector((u*CLEARANCE,v*CLEARANCE,0))
            hit, point, _, _, obj, _ = scene.ray_cast(deps,origin,Vector((0,0,-1)))
            if not hit or obj != floor or abs(point.z-z) > 1e-4:
                break
        else:
            return eye
    return None
