# «Desde el paisaje» · importa el entorno de una variante con el kit y escribe el informe de la senda (sin render).
# Uso: blender -b --factory-startup --python acceso-importa.py -- <banco con escena-preparada/ y rodaje-texturas/> <variante> [kit de entorno]
import bpy, sys, json, hashlib, importlib.util, time
from pathlib import Path
a = sys.argv[sys.argv.index("--") + 1:]; B, V = Path(a[0]), Path(a[1])
bpy.ops.wm.open_mainfile(filepath=str(B / "escena-preparada/scene.blend"))
sp = importlib.util.spec_from_file_location("EN", Path(a[2]) if len(a) > 2 else B / "rubik_blender_entorno.py"); EN = importlib.util.module_from_spec(sp); sp.loader.exec_module(EN)
tex = B / "rodaje-texturas"; man = json.loads((tex / "rodaje-recursos.json").read_text())
suelo = {"dir": str(tex), "assets": {x["use"]: x for x in man["assets"] if x["use"] in EN.SUELO_USOS}}
origin = json.loads((B / "manifest.json").read_text())["scene"]["frame"]["originPlanMm"]
t0 = time.monotonic(); info = EN.importar(V, origin, suelo=suelo); dt = time.monotonic() - t0
u = info["urban"]; s = u["senda"]
aceras = bpy.data.objects.get("RUBIK_aceras")
print("RESULTADO", json.dumps({"variante": V.name, "segundos": round(dt, 1), "objetos": u["objetos"], "muros": u["muros"], "senda": s,
      "rebaje_prop": aceras.get("rubik_rebaje_propuesto") if aceras else None, "suelo": u["suelo"][-420:]}, ensure_ascii=False))
