#!/usr/bin/env bash
# Instala el WebKit de Playwright (motor de Safari) para las pruebas de iPhone, aparte y sin tocar Chromium.
# Uso: tools/mod-qa/instalar-webkit.sh <carpeta>   → al final imprime la ruta que va en WK=
set -euo pipefail
D=$(mkdir -p "$1" && cd "$1" && pwd); PW=${PW:-/opt/node-tools/node_modules}
R=$(node -p "require('$PW/playwright-core/browsers.json').browsers.find(b=>b.name==='webkit').revision")
if [ ! -x "$D/webkit-$R/pw_run.sh" ]; then
 for u in "https://cdn.playwright.dev/dbazure/download/playwright/builds/webkit/$R/webkit-ubuntu-24.04.zip" "https://cdn.playwright.dev/builds/webkit/$R/webkit-ubuntu-24.04.zip"; do
  curl -fsS -m 300 -o "$D/wk.zip" "$u" && unzip -tq "$D/wk.zip" >/dev/null 2>&1 && break
 done
 unzip -q -o "$D/wk.zip" -d "$D/webkit-$R"; rm "$D/wk.zip"
fi
(apt-get update -qq; apt-get install -y -qq --no-install-recommends libavif16 libenchant-2-2 libevent-2.1-7t64 libgraphene-1.0-0 \
 libgstreamer-plugins-bad1.0-0 libgstreamer-gl1.0-0 libgtk-4-1 libmanette-0.2-0 libsecret-1-0 libwayland-server0 gstreamer1.0-plugins-base \
 gstreamer1.0-plugins-good gstreamer1.0-libav libgl1-mesa-dri libegl1 libflite1 libhyphen0) >"$D/apt.log" 2>&1 || { tail -5 "$D/apt.log"; exit 1; }
export WK="$D/webkit-$R/pw_run.sh" NODE_PATH=$PW
node -e "const {webkit,devices}=require('playwright');(async()=>{const b=await webkit.launch({executablePath:process.env.WK}),p=await (await b.newContext({...devices['iPhone 15']})).newPage();console.log('WebKit',b.version(),'· WebGL2:',await p.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')));await b.close();})().catch(e=>{console.error(e.message);process.exit(1)})"
echo "WK=$WK"
