"""Reproducible band layout for rectangular, direction-locked pieces."""
from math import ceil

MODEL_ROLL = {
    "widthMm":2000,"purchaseStepMm":100,"repeatMm":200,"trimMm":25,
    "pieces":[
        {"id":"P1","name":"Estar, banda principal","widthMm":1050,"lengthMm":3100},
        {"id":"P2","name":"Estar, banda lateral","widthMm":650,"lengthMm":2500},
        {"id":"P3","name":"Distribuidor","widthMm":950,"lengthMm":2300},
        {"id":"P4","name":"Vestíbulo","widthMm":700,"lengthMm":1700},
    ],
}


def _positive(value, lower=1):
    return type(value) is int and lower <= value <= 1000000


def plan(model):
    width, step, repeat, trim = [model[k] for k in ("widthMm","purchaseStepMm","repeatMm","trimMm")]
    if not (_positive(width) and _positive(step) and _positive(repeat,0) and _positive(trim,0)):
        raise ValueError("Revisa ancho, escalón de compra, repetición y margen.")
    parts=[]
    ids=set()
    for row in model["pieces"]:
        w,l=row["widthMm"],row["lengthMm"]
        if not (_positive(w) and _positive(l)) or not row["id"] or row["id"] in ids:
            raise ValueError("Las piezas necesitan dimensiones positivas e identificadores únicos.")
        ids.add(row["id"])
        if w+2*trim>width:
            raise ValueError(f'{row["id"]} supera el rollo contando el margen. Requiere despiece autorizado.')
        parts.append({**row,"cutWidthMm":w+2*trim,"cutLengthMm":l+2*trim})
    bands=[]
    for part in sorted(parts,key=lambda p:(-p["cutLengthMm"],-p["cutWidthMm"],p["id"])):
        band=next((b for b in bands if b["usedWidthMm"]+part["cutWidthMm"]<=width),None)
        if band is None:
            band={"usedWidthMm":0,"maxLengthMm":part["cutLengthMm"],"pieces":[]}
            bands.append(band)
        band["pieces"].append({**part,"xMm":band["usedWidthMm"]})
        band["usedWidthMm"]+=part["cutWidthMm"]
    cursor=0
    for band in bands:
        start=ceil(cursor/repeat)*repeat if repeat else cursor
        band["alignmentOffcutMm"]=start-cursor
        band["yMm"]=start
        cursor=start+band["maxLengthMm"]
    purchase=ceil(cursor/step)*step
    net=sum(p["widthMm"]*p["lengthMm"] for p in parts)
    return {"widthMm":width,"stepMm":step,"repeatMm":repeat,"trimMm":trim,"bandLayout":bands,
            "cutLengthMm":cursor,"purchaseLengthMm":purchase,
            "netAreaM2":round(net/1e6,6),"purchaseAreaM2":round(purchase*width/1e6,6),
            "differenceAreaM2":round((purchase*width-net)/1e6,6),"direction":"locked","method":"first-fit-length"}
