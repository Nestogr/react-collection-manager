@echo off
setlocal EnableExtensions EnableDelayedExpansion
cd /d "%~dp0"

set "INTERACTIVE="
set "CMD=%~1"
set "ARG=%~2"
if "%CMD%"=="" set "INTERACTIVE=1"

:menu
if defined INTERACTIVE (
  echo.
  echo Collection Manager
  echo   1^) Start
  echo   2^) Stop
  echo   3^) Update
  echo   4^) Back up data
  echo   5^) Restore a backup
  echo   6^) Show logs
  echo   0^) Exit
  set "CHOICE="
  set /p "CHOICE=Choose an option: "
  set "CMD="
  set "ARG="
  if "!CHOICE!"=="1" set "CMD=start"
  if "!CHOICE!"=="2" set "CMD=stop"
  if "!CHOICE!"=="3" set "CMD=update"
  if "!CHOICE!"=="4" set "CMD=backup"
  if "!CHOICE!"=="5" (
    if exist backups dir /b backups
    set /p "ARG=Backup folder (e.g. backups\20260101-120000): "
    set "CMD=restore"
  )
  if "!CHOICE!"=="6" set "CMD=logs"
  if not defined CMD exit /b 0
)

call :check_docker
if errorlevel 1 goto :done

if "%CMD%"=="start" call :cmd_start
if "%CMD%"=="stop" call :cmd_stop
rem Keep "& goto :done" inside the parentheses: update rewrites this file while it runs.
if "%CMD%"=="update" (call :cmd_update & goto :done)
if "%CMD%"=="backup" call :cmd_backup
if "%CMD%"=="restore" call :cmd_restore "%ARG%"
if "%CMD%"=="logs" call :cmd_logs
if not "%CMD%"=="start" if not "%CMD%"=="stop" if not "%CMD%"=="update" if not "%CMD%"=="backup" if not "%CMD%"=="restore" if not "%CMD%"=="logs" (
  echo Unknown command "%CMD%". Use: start, stop, update, backup, restore ^<folder^>, logs
)

:done
if defined INTERACTIVE (
  echo.
  pause
  set "CMD="
  goto :menu
)
exit /b 0

:check_docker
docker compose version >nul 2>&1
if errorlevel 1 (
  echo ERROR: Docker is not installed or not running. Install Docker Desktop from https://www.docker.com/products/docker-desktop/ and start it.
  exit /b 1
)
docker info >nul 2>&1
if errorlevel 1 (
  echo ERROR: Docker Desktop is installed but not running. Start it and try again.
  exit /b 1
)
exit /b 0

:random
set "%~1="
for /f %%i in ('powershell -NoProfile -Command "[guid]::NewGuid()"') do set "%~1=%%i"
exit /b 0

:ensure_env
if exist .env exit /b 0
call :random P1
call :random P2
(
  echo DB_PASSWORD=!P1!
  echo DB_ROOT_PASSWORD=!P2!
) > .env
echo Created .env with random database passwords.
exit /b 0

:cmd_start
call :ensure_env
docker compose up -d --build --wait
if errorlevel 1 exit /b 1
set "HOSTPORT="
for /f "tokens=2 delims=:" %%p in ('docker compose port app 3000') do if not defined HOSTPORT set "HOSTPORT=%%p"
if not defined HOSTPORT set "HOSTPORT=8080"
echo.
echo Ready: open http://localhost:!HOSTPORT!
echo The first time, the app asks you to create the administrator account.
exit /b 0

:cmd_stop
docker compose down
echo Stopped. Your data is kept.
exit /b 0

:cmd_update
if not exist .git (
  echo ERROR: This folder is not a git clone, so it can't update itself.
  exit /b 1
)
call :cmd_backup
if errorlevel 1 exit /b 1
(
  rem This block runs from memory, so git pull can safely rewrite this file.
  git pull --ff-only
  if errorlevel 1 exit /b 1
  call "%~f0" start
  exit /b !errorlevel!
)

:cmd_backup
call :ensure_env
docker compose up -d --wait db
if errorlevel 1 exit /b 1
for /f %%i in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss"') do set "STAMP=%%i"
set "DIR=backups\!STAMP!"
set "TMPDIR=!DIR!.partial"
mkdir "!TMPDIR!"
rem Dump the database first: the uploads archive may then hold extra files, but the database never points to a missing one.
docker compose exec -T db sh -c "mysqldump -uroot -p$MYSQL_ROOT_PASSWORD --single-transaction --routines $MYSQL_DATABASE" > "!TMPDIR!\database.sql"
if errorlevel 1 goto :backup_failed
docker compose run --rm --no-deps -T app tar -C /app/apps/backend/uploads -cf - . > "!TMPDIR!\uploads.tar"
if errorlevel 1 goto :backup_failed
for %%f in ("!TMPDIR!\database.sql" "!TMPDIR!\uploads.tar") do if %%~zf==0 goto :backup_failed
ren "!TMPDIR!" "!STAMP!"
echo Backup saved in !DIR!
exit /b 0

:backup_failed
rmdir /s /q "!TMPDIR!"
echo ERROR: The backup failed, nothing was saved.
exit /b 1

:cmd_restore
set "DIR=%~1"
if "!DIR!"=="" (
  echo ERROR: Usage: app.bat restore backups\^<folder^>
  exit /b 1
)
for %%f in ("!DIR!\database.sql" "!DIR!\uploads.tar") do (
  if not exist "%%~f" goto :not_a_backup
  if %%~zf==0 goto :not_a_backup
)
set "ANSWER="
set /p "ANSWER=This REPLACES all current data with !DIR!. Type YES to continue: "
if not "!ANSWER!"=="YES" (
  echo Cancelled.
  exit /b 1
)
call :ensure_env
docker compose stop app
docker compose up -d --wait db
if errorlevel 1 exit /b 1
docker compose exec -T db sh -c "mysql -uroot -p$MYSQL_ROOT_PASSWORD $MYSQL_DATABASE" < "!DIR!\database.sql"
if errorlevel 1 exit /b 1
docker compose run --rm --no-deps -T app sh -c "find /app/apps/backend/uploads -mindepth 1 -delete && tar -C /app/apps/backend/uploads -xf -" < "!DIR!\uploads.tar"
if errorlevel 1 exit /b 1
docker compose up -d --wait
echo Restored from !DIR!
exit /b 0

:not_a_backup
echo ERROR: !DIR! is not a complete backup folder.
exit /b 1

:cmd_logs
docker compose logs -f --tail=100 app
exit /b 0
