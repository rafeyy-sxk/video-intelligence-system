@echo off
echo ============================================================
echo Video Intelligence System - Setup and Test
echo ============================================================
echo.

echo Step 1: Installing Python dependencies...
pip install -r requirements.txt
if errorlevel 1 (
    echo [ERROR] Failed to install dependencies
    pause
    exit /b 1
)

echo.
echo [OK] Dependencies installed
echo.

echo Step 2: Running system test...
python simple_test.py
if errorlevel 1 (
    echo [ERROR] Test failed
    pause
    exit /b 1
)

echo.
echo ============================================================
echo Setup complete! System is ready for testing.
echo ============================================================
pause

