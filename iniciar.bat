@echo off
rem Abre o Cantinho no navegador. Deixe esta janela aberta enquanto usa.
cd /d "%~dp0"
if not exist node_modules call npm install
call npm start -- --open
pause
