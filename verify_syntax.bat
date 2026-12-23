@echo off
cd /d "C:\Users\YOSHMEL\Downloads\juego mi carrera basket"
node --check "js\core\state.js" > syntax_results.txt 2>&1
echo state.js: %ERRORLEVEL% >> syntax_results.txt
node --check "js\core\save.js" >> syntax_results.txt 2>&1
echo save.js: %ERRORLEVEL% >> syntax_results.txt
node --check "js\career\relations.js" >> syntax_results.txt 2>&1
echo relations.js: %ERRORLEVEL% >> syntax_results.txt
node --check "js\career\journal.js" >> syntax_results.txt 2>&1
echo journal.js: %ERRORLEVEL% >> syntax_results.txt
node --check "js\ui\components.js" >> syntax_results.txt 2>&1
echo components.js: %ERRORLEVEL% >> syntax_results.txt
node --check "js\ui\screens.js" >> syntax_results.txt 2>&1
echo screens.js: %ERRORLEVEL% >> syntax_results.txt
node --check "js\main.js" >> syntax_results.txt 2>&1
echo main.js: %ERRORLEVEL% >> syntax_results.txt
type syntax_results.txt