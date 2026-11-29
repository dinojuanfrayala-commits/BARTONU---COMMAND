@echo off
setlocal

set "APP_URL=https://dinojuanfrayala-commits.github.io/BARTONU---COMMAND/BARTONU%%20Command/"

REM Prefer Edge/Chrome "app mode" — looks like a real desktop app (no tabs)
where msedge >nul 2>&1 && (
  start "" msedge --app="%APP_URL%" --new-window
  exit /b 0
)

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --new-window
  exit /b 0
)

if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" --app="%APP_URL%" --new-window
  exit /b 0
)

where chrome >nul 2>&1 && (
  start "" chrome --app="%APP_URL%" --new-window
  exit /b 0
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --new-window
  exit /b 0
)

if exist "%LocalAppData%\Google\Chrome\Application\chrome.exe" (
  start "" "%LocalAppData%\Google\Chrome\Application\chrome.exe" --app="%APP_URL%" --new-window
  exit /b 0
)

REM Fallback: default browser
start "" "%APP_URL%"
exit /b 0
