@echo off
echo.
echo ========================================
echo   College Logos Admin - Setup
echo ========================================
echo.

REM Check Node.js
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not installed
    echo Install from: https://nodejs.org/
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i

echo [OK] Node.js %NODE_VERSION%
echo [OK] npm %NPM_VERSION%
echo.

REM Install
echo [1/3] Installing packages...
call npm install
if errorlevel 1 (
    echo [ERROR] Installation failed
    exit /b 1
)
echo [OK] Packages installed
echo.

REM Build Frontend
echo [2/3] Building frontend...
call npm run build:frontend
if errorlevel 1 (
    echo [ERROR] Build failed
    exit /b 1
)
echo [OK] Frontend built
echo.

REM Seed Database
echo [3/3] Seeding database...
call npm run seed
if errorlevel 1 (
    echo [ERROR] Seeding failed
    exit /b 1
)
echo.

REM Success
echo ========================================
echo   Setup Complete!
echo ========================================
echo.
echo Next Steps:
echo.
echo   1. Start: npm start
echo   2. Open: http://localhost:3000
echo   3. Login: admin / admin123
echo.
echo Project Structure:
echo   backend\  - API server ^& framework
echo   frontend\ - React admin UI
echo.
