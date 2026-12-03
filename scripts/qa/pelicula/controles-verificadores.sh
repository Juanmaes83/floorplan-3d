#!/bin/sh
# Controles de los verificadores de «Pieza a pieza» sobre un ZIP real y su muestra: cada control daña UNA entrada en una
# copia (nunca el original) y registra código de salida, salida y diagnóstico JSON.
# uso: controles-verificadores.sh <zip-extraído> <app-al-exportar.json> <muestra-dir> <salida-dir> [verificar-zip antiguo]
# Esperado: 0 = pasa · 1 = una comprobación falla (diagnóstico conservado) · 2 = entrada ausente o dañada (JSON con «error»).
Z=$1; A=$2; M=$3; O=$4; VIEJO=${5:-}; Q=$(cd "$(dirname "$0")" && pwd); KIT="$Q/../../interop/blender-rodaje.py"
mkdir -p "$O"; T=$(mktemp -d); trap 'rm -r "$T"' EXIT
VZ() { python3 -I -X utf8 "$Q/verificar-zip.py" "$@"; }
ctl() {  # ctl <nombre> <esperado> <orden...>
  n=$1; e=$2; shift 2; "$@" > "$O/$n.out" 2> "$O/$n.err"; rc=$?
  r=$([ "$rc" = "$e" ] && echo OK || echo NO); echo "$r $n: código $rc (esperado $e)"; echo "$n $rc $e $r" >> "$O/resumen.txt"; }
: > "$O/resumen.txt"
cp -r "$Z" "$T/zip"; R="$M/rodaje-report.json"
ctl 00-correcto 0 VZ "$Z" "$A" "$O/00-correcto.json" --kit-esperado "$KIT" --rodaje "$R"
mv "$T/zip/scene.glb" "$T/scene.glb"
ctl 01-sin-scene-glb 2 VZ "$T/zip" "$A" "$O/01-sin-scene-glb.json"
head -c 4000 "$T/scene.glb" > "$T/zip/scene.glb"
ctl 02-scene-glb-truncado 2 VZ "$T/zip" "$A" "$O/02-scene-glb-truncado.json"
mv "$T/scene.glb" "$T/zip/scene.glb"; cp "$T/zip/manifest.json" "$T/manifest.json"; printf '{"format": ' > "$T/zip/manifest.json"
ctl 03-manifest-danado 2 VZ "$T/zip" "$A" "$O/03-manifest-danado.json"
cp "$T/manifest.json" "$T/zip/manifest.json"
ctl 04-informe-ausente 2 VZ "$Z" "$A" "$O/04-informe-ausente.json" --rodaje "$T/no-existe.json"
python3 -I -c "import json,sys;a=json.load(open(sys.argv[1]));a['updatedAt']='2026-10-01T00:00:00Z';json.dump(a,open(sys.argv[2],'w'))" "$A" "$T/app-otra.json"
ctl 05-app-otra-revision 1 VZ "$Z" "$T/app-otra.json" "$O/05-app-otra-revision.json"
python3 -I -c "import json,sys;r=json.load(open(sys.argv[1]));r['encaje'].pop('grupos');json.dump(r,open(sys.argv[2],'w'))" "$R" "$T/sin-grupos.json"
ctl 06-informe-sin-grupos 1 VZ "$Z" "$A" "$O/06-informe-sin-grupos.json" --rodaje "$T/sin-grupos.json"
python3 -I -c "
import json,sys;r=json.load(open(sys.argv[1]));g=[x for x in r['encaje']['grupos'] if x['grupo']=='openings'][0];c=g['ultimoEncaje']-1
g['primerFotogramaConfirmacion']=c;g['confirmacionDespuesDelEncaje']=False
for x in r['rotulosGrupo']:
  if x['grupo']=='openings' and x['tipo']=='encajados': x['on']=c
json.dump(r,open(sys.argv[2],'w'))" "$R" "$T/adelantada.json"
ctl 07-confirmacion-adelantada 1 VZ "$Z" "$A" "$O/07-confirmacion-adelantada.json" --rodaje "$T/adelantada.json"
mkdir -p "$T/m1" "$T/m2"; cp -r "$M/frames" "$R" "$T/m1/"; cp "$M/muestra.mp4" "$T/m2/"; cp -r "$M/frames" "$T/m2/"; printf '{"frames": ' > "$T/m2/rodaje-report.json"
ctl 08-muestra-sin-mp4 1 python3 -I -X utf8 "$Q/verificar-muestra.py" "$Z" "$T/m1" "$O/08-muestra-sin-mp4.json"
ctl 09-muestra-informe-danado 2 python3 -I -X utf8 "$Q/verificar-muestra.py" "$Z" "$T/m2" "$O/09-muestra-informe-danado.json"
# Consola Windows en CP1252 (emulada con PYTHONIOENCODING, que solo cuenta sin -I): el verificador actual no se cae y,
# con la orden documentada (-I -X utf8), la variable se ignora y la salida va en UTF-8.
ctl 10-cp1252-actual 0 env PYTHONIOENCODING=cp1252 python3 "$Q/verificar-zip.py" "$Z" "$A" "$O/10-cp1252-actual.json" --rodaje "$R"
ctl 11-cp1252-orden-documentada 0 env PYTHONIOENCODING=cp1252 python3 -I -X utf8 "$Q/verificar-zip.py" "$Z" "$A" "$O/11-cp1252-orden-documentada.json" --rodaje "$R"
[ -n "$VIEJO" ] && ctl 12-cp1252-verificador-0fbc5d37 1 env PYTHONIOENCODING=cp1252 python3 "$VIEJO" "$Z" "$A" "$O/12-cp1252-verificador-0fbc5d37.json" --rodaje "$R"
grep -c " NO$" "$O/resumen.txt" | { read f; [ "$f" = 0 ] && echo "CONTROLES: PASS" || { echo "CONTROLES: FAIL ($f)"; exit 1; }; }
