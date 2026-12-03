#!/usr/bin/env python3
"""Pieza a pieza · ¿el ZIP de RUBIK (y, si se da, el rodaje hecho con él) corresponde al proyecto y la revisión abiertos al
exportar? Sin Blender ni red. Escribe SIEMPRE el JSON de diagnóstico y sale con: 0 si todas las comprobaciones pasan,
1 si alguna falla y 2 si una entrada falta o está dañada (el JSON dice cuál y conserva lo comprobado hasta ahí).
Windows: python -I -X utf8 verificar-zip.py … (sin -X utf8 tampoco se cae en una consola CP1252: sustituye lo que no cabe).

  python verificar-zip.py <zip-descomprimido> <app-al-exportar.json> <salida.json>
         [--kit-esperado <blender-rodaje.py de la candidata>] [--rodaje <rodaje-report.json>]

app-al-exportar.json lo escribe la sonda de exportación (exportar-zip.cjs): proyecto, entrada, fecha, huella canónica e IDs.
Ejecutar con `python -I` (el ZIP es un dato externo: nunca se importa nada desde su carpeta)."""
import argparse, collections, hashlib, json, struct, sys

def _main(ctx):
    ap = argparse.ArgumentParser(); ap.add_argument('zipdir'); ap.add_argument('app'); ap.add_argument('salida')
    ap.add_argument('--kit-esperado'); ap.add_argument('--rodaje'); ap.add_argument('--efecto', default='pieza-a-pieza'); a = ap.parse_args()
    EF = a.efecto
    try:
        app = json.load(open(a.app, encoding='utf-8'))
        P = lambda n: open(f"{a.zipdir}/{n}", 'rb').read()
        man = json.loads(P('manifest.json')); guion = json.loads(P('rubik-pelicula-guion.json'))
    except (OSError, ValueError):
        raise   # main() escribe el diagnóstico y sale con 2
    chk = ctx['chk']
    def ok(nombre, cond, detalle=None): chk.append({'comprobacion': nombre, 'ok': bool(cond), 'detalle': detalle})
    src = man.get('source', {}); film = man.get('film') or {}; rv = guion.get('revision') or {}
    ok('manifiesto: proyecto = el abierto al exportar', src.get('projectId') == app['projectId'], [src.get('projectId'), app['projectId']])
    ok('manifiesto: huella canónica del proyecto = la de la app', src.get('observedProjectSha256') == app['canonicalSha256'], [src.get('observedProjectSha256'), app['canonicalSha256']])
    ok(f'manifiesto: película declarada = {EF} · revision', film.get('effect') == EF and film.get('profile') == 'revision', film)
    ok('guion: efecto y perfil', guion.get('effect') == EF and guion.get('profile') == 'revision', [guion.get('effect'), guion.get('profile')])
    ok('guion: revisión (proyecto, entrada, fecha) = la abierta al exportar', rv.get('projectId') == app['projectId'] and rv.get('entryId') == app['entryId'] and rv.get('updatedAt') == app['updatedAt'],
       {'guion': {k: rv.get(k) for k in ('projectId', 'entryId', 'updatedAt')}, 'app': {k: app.get(k) for k in ('projectId', 'entryId', 'updatedAt')}})
    gsha = hashlib.sha256(P('rubik-pelicula-guion.json')).hexdigest()
    ok('manifiesto: huella del guion = el guion del ZIP', (man['files'].get('rubik-pelicula-guion.json') or {}).get('sha256') == gsha, gsha)
    bad = [n for n, f in man['files'].items() if f.get('sha256') and hashlib.sha256(P(n)).hexdigest() != f['sha256']]
    ok('cada fichero del ZIP = su huella en el manifiesto', not bad and len(man['files']) > 0, {'ficheros': len(man['files']), 'distintos': bad})
    kit = hashlib.sha256(P('rubik_blender_rodaje.py')).hexdigest()
    if a.kit_esperado:
        esp = hashlib.sha256(open(a.kit_esperado, 'rb').read()).hexdigest()
        ok('kit del ZIP = kit de la candidata (byte a byte)', kit == esp, {'zip': kit, 'candidata': esp})
    g = P('scene.glb'); L = struct.unpack('<I', g[12:16])[0]; gj = json.loads(g[20:20 + L]); by = collections.defaultdict(set)
    for n in gj.get('nodes', []):
        e = n.get('extras') or {}
        if e.get('rubik_role') and e.get('rubik_id'): by[e['rubik_role']].add(e['rubik_id'])
    K = app['openingKinds']; joinery = {i for i, k in K.items() if k != 'opening'}; free = sorted(i for i, k in K.items() if k == 'opening')
    ref = {'wall': set(app['ids']['walls']), 'room': set(app['ids']['rooms']), 'object': set(app['ids']['objects']), 'opening': joinery}
    for role, s in ref.items():
        x = by.get(role, set()); ok(f'glTF: piezas «{role}» = modelo', x == s, {'glTF': len(x), 'modelo': len(s), 'solo_glTF': sorted(x - s)[:8], 'solo_modelo': sorted(s - x)[:8]})
    ok('glTF: los huecos libres (sin carpintería) no tienen pieza propia', all(i not in by.get('opening', set()) for i in free), {'huecos_libres': free})
    leaf = by.get('opening-leaf', set()); ok('glTF: cada hoja pertenece a un hueco con carpintería del modelo', all(any(l == o or l.startswith(o) for o in joinery) for l in leaf), {'hojas': len(leaf)})
    res = {'zip': app.get('zip'), 'manifestSha256': hashlib.sha256(P('manifest.json')).hexdigest(), 'guionSha256': gsha, 'kitSha256': kit,
           'muestra': guion.get('sample'), 'rolesGlTF': {k: len(v) for k, v in by.items()}}
    if a.rodaje:
        r = json.load(open(a.rodaje, encoding='utf-8'))
        ok('rodaje: manifiesto = el del ZIP', r['package']['manifestSha256'] == res['manifestSha256'], r['package']['manifestSha256'])
        ok('rodaje: guion = el del ZIP', (r.get('guion') or {}).get('sha256') == gsha, (r.get('guion') or {}).get('sha256'))
        ok('rodaje: kit = el del ZIP', r['script']['sha256'] == kit, r['script']['sha256'])
        ok('rodaje: efecto y perfil', (r.get('guion') or {}).get('efecto') == EF and r.get('profile') == 'revision', [(r.get('guion') or {}).get('efecto'), r.get('profile')])
        if EF == 'pieza-a-pieza':   # piezas animadas, encaje y relevo de rótulos: propios de «Pieza a pieza»
            PA = r.get('piezasAnimadas') or {}
            for role, s in ref.items(): ok(f'rodaje: piezas animadas «{role}» = modelo', set(PA.get(role, [])) == s, {'animadas': len(PA.get(role, [])), 'modelo': len(s)})
            E = r.get('encaje') or {}
            ok('rodaje: cada pieza encaja en su posición y escala del modelo (≤ 0,5 mm, ≤ 1e-4)', E.get('piezas', 0) > 0 and E.get('posicionMaxErrorMm', 9e9) <= .5 and E.get('escalaMaxErrorRelativo', 9) <= 1e-4, E)
            ok('rodaje: cada volumen de destino está centrado en su pieza encajada (≤ 1 mm)', E.get('volumenesDestino', 0) > 0 and E.get('destinoMaxDesvioMm', 9e9) <= 1, E)
            G = {g['grupo']: g for g in (E.get('grupos') or [])}
            ok('rodaje: en cada grupo con llegadas (muros, huecos, mobiliario) «… encajados» aparece después del último encaje y de la retirada de su última guía (medido en Blender)',
               set(G) >= {'walls', 'openings', 'furniture'} and all(G[k].get('confirmacionDespuesDelEncaje') for k in ('walls', 'openings', 'furniture')),
               {k: {c: G.get(k, {}).get(c) for c in ('ultimoEncaje', 'retiroUltimaGuia', 'primerFotogramaConfirmacion')} for k in ('walls', 'openings', 'furniture')})
            RL = r.get('rotulosGrupo') or []; huecos = [y['on'] - x['off'] for x, y in zip(RL, RL[1:])]
            ok('rodaje: relevo de rótulos sin solapes (cada uno termina antes de que aparezca el siguiente)', RL and all(h >= 1 for h in huecos), {'huecos': huecos})
        RL = r.get('rotulosGrupo') or []; E = r.get('encaje') or {}
        res['rodaje'] = {'fotogramas': sorted(int(k) for k in r.get('frames', {})), 'encaje': E, 'rotulos': RL}
        res['rodaje']['fotogramas'] = [res['rodaje']['fotogramas'][0], res['rodaje']['fotogramas'][-1], len(res['rodaje']['fotogramas'])] if res['rodaje']['fotogramas'] else []
    res['comprobaciones'] = chk; res['todas'] = all(c['ok'] for c in chk)
    json.dump(res, open(a.salida, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for c in chk: print(('OK ' if c['ok'] else 'NO ') + c['comprobacion'] + ('' if c['ok'] else '  ' + json.dumps(c['detalle'], ensure_ascii=False)[:300]))
    print(f"{sum(c['ok'] for c in chk)}/{len(chk)} · diagnóstico: {a.salida}")
    return 0 if res['todas'] else 1

def main():
    # Consola de Windows en CP1252 (o salida redirigida): lo que no se pueda representar se sustituye, nunca se cae al
    # imprimir «≤» o «·» después de haber comprobado. Recomendado igualmente: python -I -X utf8.
    for st in (sys.stdout, sys.stderr):
        try: st.reconfigure(errors='replace')
        except Exception: pass
    ctx = {'salida': sys.argv[3] if len(sys.argv) > 3 else None, 'chk': []}
    try:
        return _main(ctx)
    except (OSError, ValueError, KeyError, IndexError, TypeError, struct.error) as e:
        # Entrada ausente o dañada: diagnóstico legible en el JSON (lo comprobado hasta ahí y el motivo) y código 2.
        motivo = f"{type(e).__name__}: {e}"
        diag = {'error': 'entrada ausente o dañada', 'motivo': motivo, 'comprobaciones': ctx['chk'], 'todas': False}
        if ctx['salida']:
            try: json.dump(diag, open(ctx['salida'], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            except OSError: pass
        print(f"ERROR entrada ausente o dañada · {motivo}" + (f" · diagnóstico: {ctx['salida']}" if ctx['salida'] else ''), file=sys.stderr)
        return 2

if __name__ == '__main__': sys.exit(main())
