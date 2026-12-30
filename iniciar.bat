@echo off
rem Abre o Cantinho no navegador. Deixe esta janela aberta enquanto usa.
rem Este arquivo nao instala nada.
cd /d "%~dp0"
if not exist node_modules (
  echo As dependencias do projeto nao estao instaladas.
  echo Abra um terminal nesta pasta e rode: npm install
  pause
  exit /b 1
)
call npm start -- --open
pause
