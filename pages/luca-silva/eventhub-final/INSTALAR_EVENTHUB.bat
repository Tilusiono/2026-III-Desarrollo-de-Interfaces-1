@echo off
setlocal
where.exe node.exe >nul 2>nul
if errorlevel 1 (
    echo Instala Node.js 24 o posterior y vuelve a ejecutar este archivo.
    set "estado=1"
) else (
    node "%~dp0eventhub-backend\scripts\instalar-eventhub.js"
    call set "estado=%%errorlevel%%"
)
if not "%EVENTHUB_SIN_PAUSA%"=="1" pause
exit /b %estado%
