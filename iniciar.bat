@echo off
rem Abre o Cantinho no navegador. Deixe esta janela aberta enquanto usa.
rem Este arquivo nao instala nada.
cd /d "%~dp0"
call npm start -- --port 7300 --open
pause
