#!/bin/sh
# Prueba corta del camino de cámara (Maqueta abierta / Desde el paisaje): hoja de contactos y métricas de continuidad.
# uso: hoja-camino.sh <frames-dir> <rubik-pelicula-guion.json> <salida-dir> [columnas]
#  - hoja-camino.jpg: todos los fotogramas presentes (en orden), con su número y el plano del guion al que pertenecen;
#  - continuidad.json: por fotograma, luminancia media (Y, 0-255) y diferencia media absoluta con el fotograma anterior
#    presente (0-255, sobre la imagen reducida a 160 px); por plano, media y máximo; y los mayores saltos. Un salto de luz
#    o de encuadre aparece como un pico aislado de diferencia con luminancia distinta a ambos lados.
F=$1; G=$2; O=$3; C=${4:-10}; mkdir -p "$O"
python3 -I - "$F" "$G" "$O" "$C" <<'PY'
import json, os, re, subprocess, sys
F, G, O, C = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
g = json.load(open(G, encoding='utf-8')); shots = [(s['id'], s['frames'][0], s['frames'][1]) for s in g['shots']]
plano = lambda f: next((i for i, a, b in shots if a <= f <= b), '?')
fr = sorted(int(m.group(1)) for n in os.listdir(F) if (m := re.fullmatch(r'f(\d{4})\.png', n)))
if not fr: sys.exit('sin fotogramas f####.png en ' + F)
W = 160
def gris(f):  # imagen reducida en gris (bytes), para luminancia y diferencias
    r = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{F}/f{f:04d}.png', '-vf', f'scale={W}:-2,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True)
    return r.stdout
fil, prev = [], None
for f in fr:
    y = gris(f); lum = sum(y) / len(y)
    dif = (sum(abs(a - b) for a, b in zip(y, prev)) / len(y)) if prev is not None and len(prev) == len(y) else None
    fil.append({'f': f, 'plano': plano(f), 'luminancia': round(lum, 2), 'difAnterior': None if dif is None else round(dif, 2)}); prev = y
por = {}
for x in fil:
    d = por.setdefault(x['plano'], {'fotogramas': 0, 'lum': [], 'dif': []}); d['fotogramas'] += 1; d['lum'].append(x['luminancia'])
    if x['difAnterior'] is not None: d['dif'].append(x['difAnterior'])
res = {k: {'fotogramas': v['fotogramas'], 'luminancia': [min(v['lum']), max(v['lum'])], 'difMedia': round(sum(v['dif']) / len(v['dif']), 2) if v['dif'] else None,
           'difMax': max(v['dif']) if v['dif'] else None} for k, v in por.items()}
saltos = sorted((x for x in fil if x['difAnterior'] is not None), key=lambda x: -x['difAnterior'])[:8]
paso = sorted({b - a for a, b in zip(fr, fr[1:])})
json.dump({'guion': {'efecto': g.get('effect'), 'planos': shots, 'revision': g.get('revision')}, 'fotogramas': len(fr), 'rango': [fr[0], fr[-1]],
           'pasoEntreFotogramas': paso, 'porPlano': res, 'mayoresSaltos': saltos, 'serie': fil}, open(f'{O}/continuidad.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
# Hoja de contactos: rejilla de C columnas, 256 px por celda, número de fotograma y plano.
ins, fl = [], ''
for i, f in enumerate(fr):
    ins += ['-i', f'{F}/f{f:04d}.png']
    fl += f"[{i}]scale=256:-2,drawtext=text='f{f} {plano(f)}':x=4:y=4:fontsize=14:fontcolor=white:box=1:boxcolor=black@0.6[c{i}];"
n = len(fr)
neg = n % C and C - n % C
for k in range(neg): fl += f"color=c=black:s=256x144:d=1[v{k}];"
celdas = ''.join(f'[c{i}]' for i in range(n)) + ''.join(f'[v{k}]' for k in range(neg))
fl += f"{celdas}xstack=inputs={n + neg}:layout=" + '|'.join(f'{(i % C) * 256}_{(i // C) * 144}' for i in range(n + neg)) + '[h]'
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', fl, '-map', '[h]', '-frames:v', '1', '-q:v', '3', f'{O}/hoja-camino.jpg'], check=True)
print(json.dumps({'fotogramas': n, 'porPlano': res, 'mayoresSaltos': [(x['f'], x['plano'], x['difAnterior']) for x in saltos[:5]]}, ensure_ascii=False))
PY
