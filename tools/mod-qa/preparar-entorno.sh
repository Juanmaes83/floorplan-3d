#!/usr/bin/env bash
# Prepara una máquina Linux nueva para las pruebas de RUBIK y comprueba que funciona. Se puede repetir: no baja lo que ya está.
# Uso:  tools/mod-qa/preparar-entorno.sh [chromium | todo]     «todo» (por defecto) añade Firefox, WebKit, el lector IFC y el servidor MCP.
# Después, en cada orden nueva:  . ~/.cache/rubik-qa/env.sh
# No cambia el repositorio ni usa «playwright install». Destino: RUBIK_QA (~/.cache/rubik-qa).
set -u; cd "$(git rev-parse --show-toplevel)" || exit 1
D=${RUBIK_QA:-$HOME/.cache/rubik-qa}; B=$D/navegadores; MODO=${1:-todo}; mkdir -p "$B" "$D/log"
export NODE_PATH=${NODE_PATH:-/opt/node-tools/node_modules}
PWV=$(node -p "require('playwright/package.json').version" 2>/dev/null) || { echo "FALTA Playwright: indica NODE_PATH=<node_modules que lo tenga>"; exit 1; }
rev(){ node -p "require(require('path').join(require('path').dirname(require.resolve('playwright-core/package.json',{paths:[require('path').dirname(require.resolve('playwright/package.json'))]})),'browsers.json')).browsers.find(b=>b.name==='$1').revision"; }
for d in /opt/pw-browsers/*; do [ -e "$d" ] && ln -sfn "$d" "$B/$(basename "$d")"; done
CH=${CHROME:-$(ls -d /opt/pw-browsers/chromium-*/chrome-linux*/chrome 2>/dev/null | tail -1)}
cat > "$D/env.sh" <<X
export LC_ALL=C.UTF-8 NODE_PATH=$NODE_PATH CHROME=$CH PLAYWRIGHT_BROWSERS_PATH=$B WK=$B/webkit-$(rev webkit)/pw_run.sh IFC_PY=$D/ifc/bin/python
export THREE_LOCAL_DIR=$PWD/vendor/three RUBIK_ROOT=$PWD OUT=/tmp/bateria
X
baja(){ local n=$1 r; r=$(rev "$n"); [ -e "$B/$n-$r/INSTALLATION_COMPLETE" ] && return 0; . /etc/os-release
 local z=$D/$n.zip u=https://cdn.playwright.dev/builds/$n/$r/$n-ubuntu-$VERSION_ID.zip; mkdir -p "$B/$n-$r"
 curl -fsS --retry 2 -m 240 -o "$z" "$u" && unzip -q -o "$z" -d "$B/$n-$r" && touch "$B/$n-$r/INSTALLATION_COMPLETE"; local s=$?; rm -f "$z"; return $s; }
if [ "$MODO" = todo ]; then
 baja firefox >"$D/log/firefox" 2>&1 & baja webkit >"$D/log/webkit" 2>&1 &
 { [ -x "$D/ifc/bin/python" ] || python3 -m venv "$D/ifc"; "$D/ifc/bin/python" -c 'import ifcopenshell,ezdxf' 2>/dev/null || "$D/ifc/bin/pip" install -q ifcopenshell ezdxf numpy; } >"$D/log/ifc" 2>&1 &
 { [ -d tools/rubik-mcp/node_modules ] || (cd tools/rubik-mcp && npm ci --ignore-scripts --no-audit --no-fund); } >"$D/log/mcp" 2>&1 & wait
fi
. "$D/env.sh"; echo "Playwright $PWV · destino $D"
MODO=$MODO node -e "
const pw=require('playwright');(async()=>{let mal=0;for(const n of process.env.MODO==='todo'?['chromium','firefox','webkit']:['chromium'])try{const b=await pw[n].launch({timeout:30000}),p=await b.newPage();await p.setContent('<b>ok</b>');console.log('OK    '+n+' '+b.version());await b.close();}catch(e){mal=1;console.log('FALLA '+n+' · '+e.message.split('\n').slice(0,3).join(' ').slice(0,260));}process.exit(mal);})()"; R=$?
if [ "$MODO" = todo ]; then
 "$IFC_PY" -c 'import ifcopenshell;print("OK    lector IFC",ifcopenshell.version)' 2>/dev/null || { echo "FALLA lector IFC · $D/log/ifc"; R=1; }
 [ -d tools/rubik-mcp/node_modules ] && echo "OK    servidor MCP" || { echo "FALLA servidor MCP · $D/log/mcp"; R=1; }
 command -v Xvfb >/dev/null && echo "OK    pantalla virtual (Xvfb), para el 3D en Firefox" || echo "AVISO sin Xvfb: Firefox no abrirá el 3D"
 command -v ffmpeg >/dev/null && echo "OK    ffmpeg" || echo "AVISO sin ffmpeg: no se convierten vídeos"
fi
echo "Siguiente: . $D/env.sh"; exit $R
