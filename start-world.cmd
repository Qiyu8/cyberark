@echo off
cd /d "%~dp0"
echo Open http://127.0.0.1:8036/world.html
echo Keep this window open while playing. Press Ctrl+C to stop.
python -m http.server 8036 --bind 127.0.0.1
if errorlevel 1 pause
