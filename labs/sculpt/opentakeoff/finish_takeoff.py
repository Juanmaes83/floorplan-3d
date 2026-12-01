"""Synthetic, metric acceptance case for skirting, transitions and material consumption."""
from decimal import Decimal, ROUND_CEILING

from shapely.geometry import LineString, Polygon
from shapely.ops import unary_union


MODEL = {
    "rooms": [
        {"id":"living","name":"Salón","material":"Madera","ring":[[0,0],[6,0],[6,4],[0,4]]},
        {"id":"kitchen","name":"Cocina","material":"Cerámica","ring":[[6,0],[10,0],[10,4],[6,4]]},
        {"id":"hall","name":"Distribuidor","material":"Madera","ring":[[0,4],[6,4],[6,6],[0,6]]},
        {"id":"bath","name":"Baño","material":"Cerámica","ring":[[6,4],[10,4],[10,6],[6,6]]},
    ],
    "interruptions": [
        {"id":"p1","kind":"door","rooms":["living","kitchen"],"line":[[6,1],[6,2.2]]},
        {"id":"p2","kind":"door","rooms":["living"],"line":[[0,.6],[0,1.5]]},
        {"id":"p3","kind":"passage","rooms":["living","hall"],"line":[[2,4],[3.5,4]]},
        {"id":"p3-duplicate","kind":"passage","rooms":["living","hall"],"line":[[2.6,4],[3,4]]},
        {"id":"j1","kind":"open-seam","rooms":["hall","bath"],"line":[[6,4],[6,6]]},
    ],
    "recipes": [
        {"material":"Cerámica","name":"Adhesivo","unit":"kg","rate":4.5,"waste":10,"package":25},
        {"material":"Madera","name":"Tarima en cajas","unit":"m²","rate":1,"waste":7,"package":2.2},
    ],
}


def takeoff(model):
    rooms = model["rooms"]
    areas = {r["id"]:Polygon(r["ring"]) for r in rooms}
    if len(areas) != len(rooms) or any(not p.is_valid or p.area <= 0 for p in areas.values()):
        raise ValueError("El modelo necesita recintos únicos y válidos.")
    if any(p.intersection(q).area>1e-8 for i,p in enumerate(areas.values()) for q in list(areas.values())[i+1:]):
        raise ValueError("Las estancias se solapan.")
    names = {r["id"]:r["name"] for r in rooms}
    materials = {r["id"]:r["material"] for r in rooms}
    gaps = {key:[] for key in areas}
    transitions = {}
    seen = set()
    for row in model["interruptions"]:
        keys = row["rooms"]
        if (row["id"] in seen or row["kind"] not in {"door","passage","open-seam"} or len(keys) not in {1,2}
                or len(set(keys)) != len(keys) or any(key not in areas for key in keys)
                or (row["kind"] == "open-seam" and len(keys) != 2)):
            raise ValueError("Referencia de hueco o junta incompleta.")
        seen.add(row["id"])
        line = LineString(row["line"])
        if not line.is_valid or line.length <= 1e-8 or any(not areas[key].boundary.covers(line) for key in keys):
            raise ValueError("El tramo debe coincidir con el borde de las estancias declaradas.")
        for key in keys:
            gaps[key].append((row["id"],line))
        if len(keys)==2 and materials[keys[0]] != materials[keys[1]]:
            transitions.setdefault(tuple(sorted(keys)),[]).append((row["id"],line))

    def segments(group):
        joint = unary_union([line for _,line in group])
        def lines(geometry):
            if geometry.is_empty:
                return []
            if geometry.geom_type == "LineString":
                return [list(geometry.coords)]
            return [line for part in geometry.geoms for line in lines(part)]
        return round(joint.length,6), lines(joint)

    summary, area_by_material = [], {}
    for key, polygon in areas.items():
        length, lines = segments(gaps[key])
        summary.append({"id":key,"name":names[key],"material":materials[key],"gross":round(polygon.length,6),
                        "deducted":length,"net":round(polygon.length-length,6),"segments":lines,
                        "evidence":[id for id,_ in gaps[key]]})
        name = materials[key]
        area_by_material[name] = area_by_material.get(name,0) + polygon.area
    joints = []
    for keys, group in transitions.items():
        length, lines = segments(group)
        joints.append({"rooms":[names[key] for key in keys],"materials":[materials[key] for key in keys],
                       "length":length,"segments":lines,"evidence":[id for id,_ in group]})
    recipes = []
    for recipe in model["recipes"]:
        unit = recipe["unit"]
        area = area_by_material.get(recipe["material"])
        if area is None:
            continue
        rate, waste, pack = [Decimal(str(recipe[key])) for key in ("rate","waste","package")]
        if not all(v.is_finite() for v in (rate,waste,pack)) or rate<=0 or pack<=0 or not 0<=waste<=100:
            raise ValueError("La receta requiere consumos positivos y una merma explícita.")
        required = Decimal(str(round(area,6))) * rate * (1+waste/100)
        packages = int((required/pack).to_integral_value(rounding=ROUND_CEILING))
        recipes.append({**recipe,"baseArea":round(area,6),"required":float(required),"packages":packages,
                        "purchased":float(pack*packages),"unit":unit})
    return {"rooms":summary,"joints":joints,"recipes":recipes,"geometry":rooms,
            "skirtingTotal":round(sum(row["net"] for row in summary),6),
            "jointTotal":round(sum(row["length"] for row in joints),6)}
