# hoja de contactos de todos los PDF de un directorio
cd "$1"; rm -f pg-*; for f in *.pdf; do pdftoppm -r 45 -png "$f" "pg-${f%.pdf}"; done; python3 ../../sheet.py contact.png ${2:-8} 372 pg-*.png; ls pg-* | wc -l
