@echo off
setlocal
where.exe npm.cmd >nul 2>nul
if errorlevel 1 (
    echo Instala Node.js 24 o posterior con npm.
    set "estado=1"
) else (
    call npm.cmd --prefix "%~dp0eventhub-backend" --silent run token:admin
    call set "estado=%%errorlevel%%"
)
if "%estado%"=="0" (
    echo Copia el valor anterior en el acceso administrativo.
) else (
    echo Ejecuta INSTALAR_EVENTHUB.bat o consulta las instrucciones del README.
)
if not "%EVENTHUB_SIN_PAUSA%"=="1" pause
exit /b %estado%
