# «Desde el paisaje» · variantes del banco sintético para la continuidad calle → acera → puerta (§6d).
# Uso: python3 acceso-variantes.py <carpeta del ZIP sintético descomprimido> <salida>
# Crea valido/, sin-acera-junto-a-otra/ (calle elegida de clase service y otra calle residencial con acera a 14 m al oeste)
# y muro/ (muro de parcela de 1,8 m entre la vivienda y la calle elegida). Solo cambia rubik-entorno.json; el resto son enlaces.
import json, os, sys, shutil
B, OUT = sys.argv[1], sys.argv[2]
man = json.load(open(f'{B}/manifest.json')); o = man['scene']['frame']['originPlanMm']
plan = lambda x, y: [round(x * 1000 + o['x']), round(o['y'] - y * 1000)]
base = json.load(open(f'{B}/rubik-entorno.json'))
def variante(nombre, cambia):
    d = json.loads(json.dumps(base)); cambia(d); dst = f'{OUT}/{nombre}'; os.makedirs(dst, exist_ok=True)
    for f in os.listdir(B):
        if f in ('rubik-entorno.json',) or not os.path.isfile(f'{B}/{f}'): continue
        if not os.path.exists(f'{dst}/{f}'): os.symlink(f'{B}/{f}', f'{dst}/{f}')
    json.dump(d, open(f'{dst}/rubik-entorno.json', 'w'), ensure_ascii=False)
variante('valido', lambda d: None)
def sin_acera(d):
    for r in d['urban']['roads']:
        if r['id'] in ('w4', 'w5'): r['highway'] = 'service'
    d['urban']['roads'].append({'id': 'w900', 'highway': 'residential', 'widthM': 6.5, 'pathPlanMm': [plan(-14, -30), plan(-14, 22)]})
variante('sin-acera-junto-a-otra', sin_acera)
def muro(d):
    d['urban'].setdefault('barriers', []).append({'id': 'w901', 'kind': 'wall', 'heightM': 1.8, 'pathPlanMm': [plan(-40, 15), plan(30, 15)]})
variante('muro', muro)
print(o)
