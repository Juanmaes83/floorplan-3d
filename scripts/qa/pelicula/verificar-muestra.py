#!/usr/bin/env python3
"""Pieza a pieza · verifica el MP4 de la muestra contra el ZIP de RUBIK y el informe del rodaje (FFmpeg/ffprobe en el PATH).
Escribe SIEMPRE el JSON de diagnóstico y sale con 0 si todo pasa, 1 si algo falla, 2 si faltan entradas.

  python verificar-muestra.py <zip-descomprimido> <resultados/muestra> <salida.json>

Comprueba: tramo = guion.sample (fotogramas y segundos); 1280×720, 24 fps, duración y número de fotogramas exactos;
decodificación completa sin errores; cada fotograma del MP4 corresponde, en orden, al PNG del informe (huella del PNG =
la del informe; MP4 ↔ PNG con diferencia media pequeña); sin fotogramas negros ni congelados; manifiesto, guion y kit del
informe = los del ZIP."""
import hashlib, json, struct, subprocess, sys

def run(cmd): return subprocess.run(cmd, capture_output=True, text=True)

def _main(ctx):
    if len(sys.argv) != 4: print(__doc__, file=sys.stderr); return 2
    zipdir, res, salida = sys.argv[1:]
    try:
        guion = json.load(open(f'{zipdir}/rubik-pelicula-guion.json', encoding='utf-8')); rep = json.load(open(f'{res}/rodaje-report.json', encoding='utf-8'))
    except (OSError, ValueError):
        raise   # main() escribe el diagnóstico y sale con 2
    mp4 = f'{res}/muestra.mp4'; chk = ctx['chk']
    def ok(n, c, d=None): chk.append({'comprobacion': n, 'ok': bool(c), 'detalle': d})
    sha = lambda p: hashlib.sha256(open(p, 'rb').read()).hexdigest()
    import os
    if not os.path.isfile(mp4):   # sin MP4 no hay muestra: se dice, se guarda el diagnóstico y se sale con 1
        ok('MP4: existe resultados/muestra/muestra.mp4', False, mp4)
        json.dump({'comprobaciones': chk, 'todas': False}, open(salida, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
        print('NO MP4: existe resultados/muestra/muestra.mp4'); print(f'0/1 · diagnóstico: {salida}'); return 1
    smp = guion.get('sample') or {}; f0, f1 = smp.get('frames', [None, None]); n = (f1 - f0 + 1) if f0 is not None else 0
    TRAMO = {'pieza-a-pieza': ['walls', 'openings'], 'maqueta-abierta': ['furniture', 'enter'], 'desde-el-paisaje': ['access', 'door']}
    ok('guion: la muestra es la transición del propio guion para su efecto', smp.get('shots') == TRAMO.get(guion.get('effect')) and n > 0, {'efecto': guion.get('effect'), **smp})
    ok('informe: manifiesto, guion y kit = los del ZIP', rep['package']['manifestSha256'] == sha(f'{zipdir}/manifest.json') and (rep.get('guion') or {}).get('sha256') == sha(f'{zipdir}/rubik-pelicula-guion.json') and rep['script']['sha256'] == sha(f'{zipdir}/rubik_blender_rodaje.py'),
       {'manifiesto': rep['package']['manifestSha256'][:12], 'guion': (rep.get('guion') or {}).get('sha256', '')[:12], 'kit': rep['script']['sha256'][:12]})
    ok('informe: perfil revisión 1280×720', rep.get('profile') == 'revision' and rep.get('resolution') == [1280, 720], [rep.get('profile'), rep.get('resolution'), rep.get('samples')])
    frames = sorted(int(k) for k in rep.get('frames', {}))
    ok('informe: fotogramas del tramo completos y contiguos, una sola tanda', frames == list(range(f0, f1 + 1)), {'primero': frames[:1], 'ultimo': frames[-1:], 'n': len(frames), 'esperado': n})
    pngbad = [f for f in frames if sha(f'{res}/frames/f{f:04d}.png') != rep['frames'][str(f)]['sha256']]
    ok('cada PNG = su huella en el informe', not pngbad, pngbad[:5])
    pr = json.loads(run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=codec_name,width,height,r_frame_rate,avg_frame_rate,nb_read_frames,pix_fmt:format=duration', '-of', 'json', mp4]).stdout or '{}')
    st = (pr.get('streams') or [{}])[0]; dur = float((pr.get('format') or {}).get('duration', 0))
    ok('MP4: H.264, 1280×720, 24 fps', st.get('codec_name') == 'h264' and st.get('width') == 1280 and st.get('height') == 720 and st.get('r_frame_rate') == '24/1', st)
    ok(f'MP4: {n} fotogramas y {n/24:g} s', int(st.get('nb_read_frames', 0)) == n and abs(dur - n / 24) < .02, {'fotogramas': st.get('nb_read_frames'), 'duracion': dur})
    dec = run(['ffmpeg', '-v', 'error', '-xerror', '-i', mp4, '-f', 'null', '-'])
    ok('MP4: decodificación completa sin errores', dec.returncode == 0 and not dec.stderr.strip(), dec.stderr.strip()[:300])
    # Negros y congelados (en el MP4 decodificado entero).
    bl = run(['ffmpeg', '-v', 'info', '-i', mp4, '-vf', 'blackdetect=d=0.04:pix_th=0.10', '-an', '-f', 'null', '-']).stderr
    ok('MP4: sin fotogramas negros', 'black_start' not in bl, [l for l in bl.splitlines() if 'black_' in l][:3])
    fz = run(['ffmpeg', '-v', 'info', '-i', mp4, '-vf', 'freezedetect=n=0.0003:d=0.25', '-an', '-f', 'null', '-']).stderr
    ok('MP4: sin tramos congelados (≥ 0,25 s)', 'freeze_start' not in fz, [l for l in fz.splitlines() if 'freeze_' in l][:4])
    # Cada fotograma del MP4 corresponde al PNG del mismo índice (diferencia media en 8 bits, tras H.264).
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', 'scale=160:90', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    png = subprocess.run(['ffmpeg', '-v', 'error', '-framerate', '24', '-start_number', str(f0), '-i', f'{res}/frames/f%04d.png', '-vf', 'scale=160:90', '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], capture_output=True).stdout
    W = 160 * 90; m = min(len(raw), len(png)) // W; peor = 0; dif = []
    for i in range(m):
        a = raw[i * W:(i + 1) * W]; b = png[i * W:(i + 1) * W]; d = sum(abs(x - y) for x, y in zip(a, b)) / W; dif.append(round(d, 2)); peor = max(peor, d)
    ok('MP4 ↔ PNG del informe: mismo orden y contenido (diferencia media ≤ 3 de 255)', m == n and peor <= 3, {'comparados': m, 'peor': round(peor, 2)})
    # Continuidad: ningún salto brusco entre fotogramas consecutivos del MP4 (cambio medio ≤ 25 de 255).
    saltos = [round(sum(abs(x - y) for x, y in zip(raw[i * W:(i + 1) * W], raw[(i + 1) * W:(i + 2) * W])) / W, 2) for i in range(m - 1)]
    ok('MP4: continuo (sin saltos entre fotogramas consecutivos)', saltos and max(saltos) <= 25, {'maximo': max(saltos) if saltos else None, 'medio': round(sum(saltos) / len(saltos), 2) if saltos else None})
    out = {'mp4': {'sha256': sha(mp4), 'bytes': len(open(mp4, 'rb').read()), **st, 'duration': dur}, 'muestra': smp,
           'informe': {k: rep.get(k) for k in ('profile', 'resolution', 'samples', 'fps')}, 'cambioEntreFotogramas': saltos, 'comprobaciones': chk, 'todas': all(c['ok'] for c in chk)}
    json.dump(out, open(salida, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for c in chk: print(('OK ' if c['ok'] else 'NO ') + c['comprobacion'] + ('' if c['ok'] else '  ' + json.dumps(c['detalle'], ensure_ascii=False)[:300]))
    print(f"{sum(c['ok'] for c in chk)}/{len(chk)} · diagnóstico: {salida}"); return 0 if out['todas'] else 1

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
