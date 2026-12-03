#!/bin/sh
# Hojas de la muestra de «Pieza a pieza» (fotogramas a 1280×720 en <frames>), a partir del calendario MEDIDO del informe:
#  - por grupo: última pieza llegando → último encaje → guía retirada → hueco sin rótulo → confirmación visible (completos);
#  - recortes de la franja del rótulo alrededor de cada relevo: 1:1 a 1280×720; a otra resolución (validaciones), la misma
#    franja proporcional ampliada a 760 px de ancho sin interpolar («-ampliado» en el nombre).
# uso: hoja-relevos.sh <frames-dir> <rodaje-report.json> <salida-dir>
F=$1; R=$2; O=$3; mkdir -p "$O"
python3 -I - "$F" "$R" "$O" <<'PY'
import json, subprocess, sys
F, R, O = sys.argv[1:]; rep = json.load(open(R, encoding='utf-8')); fr = {int(k) for k in rep['frames']}
W, H = rep.get('resolution') or (1280, 720); NATIVA = (W, H) == (1280, 720)
FRANJA = f'{760 * W // 1280}:{80 * H // 720}:0:{610 * H // 720}' + ('' if NATIVA else ',scale=760:-1:flags=neighbor')
SUF = '1a1' if NATIVA else 'ampliado'
def png(f): return f"{F}/f{f:04d}.png"
def fila(nombre, marcos, crop=None):
    marcos = [(f, t) for f, t in marcos if f in fr]
    if not marcos: return None
    ins, fl = [], ''
    for i, (f, t) in enumerate(marcos):
        ins += ['-i', png(f)]; c = f'crop={crop},' if crop else 'scale=640:-1:flags=neighbor,'
        fl += f"[{i}]{c}drawtext=text='f{f} {t}':x=8:y=8:fontcolor=red:fontsize=22:box=1:boxcolor=white@0.7[c{i}];"
    fl += ''.join(f'[c{i}]' for i in range(len(marcos))) + (f'vstack={len(marcos)}' if crop else f'hstack={len(marcos)}')
    out = f'{O}/{nombre}.png'; subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', *ins, '-filter_complex', fl, out], check=True); return out
for g in rep['encaje']['grupos']:
    u, r, c = g['ultimoEncaje'], g.get('retiroUltimaGuia'), g['primerFotogramaConfirmacion']
    fin = r or u
    m = [(u - 6, 'llegando'), (u, 'ultimo encaje')] + ([(r, 'guia retirada')] if r else []) + [(fin + 1, 'sin rotulo'), (c, 'confirmacion'), (c + 8, 'legible')]
    print(fila(f"encaje-{g['grupo']}-f{u-6}-f{c+8}", m))
    print(fila(f"relevo-{g['grupo']}-rotulo-{SUF}", [(f, '') for f in range(fin - 4, c + 7)], crop=FRANJA))
rot = rep['rotulosGrupo']
for x, y in zip(rot, rot[1:]):
    if x['grupo'] != y['grupo']: print(fila(f"relevo-entre-{x['grupo']}-{y['grupo']}-{SUF}", [(f, '') for f in range(x['off'] - 3, y['on'] + 4)], crop=FRANJA))
PY
