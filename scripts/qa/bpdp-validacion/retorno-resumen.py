#!/usr/bin/env python3
"""BD-R1 · Resume una traza de retorno-traza.cjs en Markdown: por intento, origen antes/después y los eventos clave
(toques, cierre del diálogo, repintado de tarjetas, foco y escrituras de desplazamiento con la función que las hizo).
  python3 -I scripts/qa/bpdp-validacion/retorno-resumen.py <traza.json> [título]"""
import json, re, sys
d = json.load(open(sys.argv[1], encoding='utf-8')); titulo = sys.argv[2] if len(sys.argv) > 2 else sys.argv[1]
def o(x): return f"`{x['focus']}` · {x['top']} px · Entregar {x['scroll'][1]}"
def quien(p):
    m = re.findall(r'at (?:Object\.|HTMLElement\.|HTMLDocument\.)?([\w$.<>]+) \(http[^)]*/([\w-]+\.js):(\d+)', p or '')
    return ' ← '.join(f'{f} ({a}:{l})' for f, a, l in m[:3]) or '—'
out = [f"### {titulo}", '', f"{d['modulo']} · {d['viewport']} · {d['modo']} · Chromium {d['chromium']} · errores de página: {len(d['errores'])}", '',
       '| # | Antes (foco · posición · desplazamiento) | Después | Tras 1,5 s | Resultado |', '|---|---|---|---|---|']
for it in d['intentos']:
    a, b, t = it['antes'], it['despues'], it.get('tarde', it['despues'])
    ok = a['focus'] == t['focus'] and abs(a['top'] - t['top']) <= 1 and a['scroll'] == t['scroll']
    out.append(f"| {it['i']} | {o(a)} | {o(b)} | {o(t)} | {'PASS' if ok else '**FAIL**'} |")
it = d['intentos'][0]; out += ['', f"Traza del intento 0 (ms desde el inicio de la traza):", '', '| t | Evento | Detalle |', '|---|---|---|']
for e in it['traza']:
    k = e['k']
    if k in ('pointerdown', 'pointerup', 'touchstart', 'mousedown', 'mouseup', 'scroll'): continue
    if k == 'call': det = f"{e['f']}({e['args']}) en {e['en']} · {quien(e.get('pila'))}"
    elif k == 'set': det = f"scrollTop {e['en']}: {e['antes']} → {e['v']} · {quien(e.get('pila'))}"
    elif k == 'card-rendered': det = f"{e['en']} · {quien(e.get('pila'))}"
    elif k in ('click', 'touchend'): det = f"{e['el']} en ({e['x']}, {e['y']})"
    else: det = e.get('el', '') or e.get('en', '')
    out.append(f"| {e['t']} | {k} | {det.replace('|', '/')} |")
print('\n'.join(out))
