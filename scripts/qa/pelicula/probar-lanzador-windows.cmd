@echo off
rem Prueba del lanzador Windows de «Pieza a pieza» (C3.1), con Blender y FFmpeg reales. Ejecutar DENTRO del ZIP extraído:
rem   probar-lanzador-windows.cmd <muestra.mp4 publicada> <rodaje-report.json publicado>
rem Para no repetir 216 fotogramas de render, los PNG se extraen de la muestra publicada y el informe publicado los da por
rem hechos: el kit los salta (mismo criterio que al reanudar) y el lanzador recorre su camino real (perfil, preparación,
rem Blender, montaje). Comprueba:
rem   1. «muestra»: perfil leído del guion = revision, código 0, muestra.mp4 de 216 fotogramas;
rem   2. «pelicula»: perfil = revision sin «Perfil desconocido» (Blender apunta a una ruta inexistente: se detiene sin rodar);
rem   3. FFmpeg falla de verdad (la salida es una carpeta): código distinto de 0 y los PNG siguen intactos;
rem   4. reanudar: código 0 y MP4 montado de nuevo.
rem Requisitos: Blender 5.2.x (variable BLENDER o en el PATH), FFmpeg y ffprobe en el PATH. Resultado: PASS/FAIL y prueba-*.log.
setlocal EnableExtensions EnableDelayedExpansion
if "%~2"=="" ( echo uso: probar-lanzador-windows.cmd ^<muestra.mp4^> ^<rodaje-report.json^> & exit /b 2 )
if not exist RODAR-windows.bat ( echo Ejecutar dentro del ZIP extraido. & exit /b 2 )
set "FALLOS=0"
set "FR=resultados\muestra\frames"
if not exist "%FR%" mkdir "%FR%"
copy /y "%~f2" resultados\muestra\rodaje-report.json >nul || ( echo NO se pudo copiar el informe & exit /b 2 )
ffmpeg -loglevel error -y -i "%~f1" -start_number 168 "%FR%\f%%04d.png" || ( echo NO se pudieron extraer los fotogramas & exit /b 2 )
for /f %%N in ('dir /b "%FR%\f*.png" ^| find /c /v ""') do set "NPNG=%%N"
echo PNG preparados: !NPNG! ^(se esperan 216^)
if not "!NPNG!"=="216" set /a FALLOS+=1

echo == 1. RODAR-windows.bat muestra
call RODAR-windows.bat muestra < nul > prueba-1-muestra.log 2>&1
set "RC=!errorlevel!"
findstr /c:"script profile: revision" prueba-1-muestra.log >nul && ( echo OK perfil leido = revision ) || ( echo NO perfil & set /a FALLOS+=1 )
if "!RC!"=="0" ( echo OK codigo 0 ) else ( echo NO codigo !RC! & set /a FALLOS+=1 )
set "NF="
for /f %%F in ('ffprobe -v error -count_frames -select_streams v:0 -show_entries stream^=nb_read_frames -of csv^=p^=0 resultados\muestra\muestra.mp4') do set "NF=%%F"
if "!NF!"=="216" ( echo OK muestra.mp4 216 fotogramas ) else ( echo NO muestra.mp4 !NF! fotogramas & set /a FALLOS+=1 )
findstr /c:"{\"frame\": " prueba-1-muestra.log >nul && ( echo NO Blender renderizo fotogramas ^(debia saltarlos^) & set /a FALLOS+=1 ) || ( echo OK ningun fotograma renderizado de nuevo )

echo == 2. RODAR-windows.bat pelicula ^(solo el perfil: Blender inexistente, no se rueda nada^)
set "BLENDER_OK=%BLENDER%"
set "BLENDER=%CD%\no-existe\blender.exe"
call RODAR-windows.bat pelicula < nul > prueba-2-pelicula.log 2>&1
set "RC=!errorlevel!"
set "BLENDER=%BLENDER_OK%"
findstr /c:"script profile: revision" prueba-2-pelicula.log >nul && ( echo OK perfil leido = revision ) || ( echo NO perfil & set /a FALLOS+=1 )
findstr /c:"Perfil desconocido" prueba-2-pelicula.log >nul && ( echo NO perfil desconocido & set /a FALLOS+=1 )
if not "!RC!"=="0" ( echo OK se detiene con codigo !RC! ) else ( echo NO codigo 0 sin Blender & set /a FALLOS+=1 )

echo == 3. FFmpeg falla ^(la salida es una carpeta^): codigo distinto de 0 y PNG conservados
del resultados\muestra\muestra.mp4 2>nul
mkdir resultados\muestra\muestra.mp4
call RODAR-windows.bat muestra < nul > prueba-3-ffmpeg-falla.log 2>&1
set "RC=!errorlevel!"
rmdir resultados\muestra\muestra.mp4
if not "!RC!"=="0" ( echo OK codigo !RC! ) else ( echo NO el fallo quedo oculto ^(codigo 0^) & set /a FALLOS+=1 )
findstr /c:"El montaje del MP4 fallo" prueba-3-ffmpeg-falla.log >nul && ( echo OK mensaje de montaje fallido ) || ( echo NO mensaje & set /a FALLOS+=1 )
for /f %%N in ('dir /b "%FR%\f*.png" ^| find /c /v ""') do set "NPNG2=%%N"
if "!NPNG2!"=="!NPNG!" ( echo OK PNG conservados: !NPNG2! ) else ( echo NO PNG: !NPNG2! de !NPNG! & set /a FALLOS+=1 )

echo == 4. Reanudar con los mismos PNG
call RODAR-windows.bat muestra < nul > prueba-4-reanudar.log 2>&1
set "RC=!errorlevel!"
if "!RC!"=="0" ( echo OK codigo 0 ) else ( echo NO codigo !RC! & set /a FALLOS+=1 )
if exist resultados\muestra\muestra.mp4 ( echo OK muestra.mp4 montada de nuevo ) else ( echo NO sin muestra.mp4 & set /a FALLOS+=1 )

echo.
if "!FALLOS!"=="0" ( echo RESULTADO: PASS & exit /b 0 ) else ( echo RESULTADO: FAIL ^(!FALLOS!^) & exit /b 1 )
