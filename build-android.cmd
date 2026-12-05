@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"

rem --- JDK: portable C:\Android\jdk or installed Adoptium ---
if not defined JAVA_HOME (
  if exist "C:\Android\jdk\bin\java.exe" set "JAVA_HOME=C:\Android\jdk"
)
if not defined JAVA_HOME (
  for /d %%d in ("%ProgramFiles%\Eclipse Adoptium\jdk-17*") do if exist "%%d\bin\java.exe" set "JAVA_HOME=%%d"
)
if not defined JAVA_HOME (
  for /d %%d in ("%ProgramFiles%\Eclipse Adoptium\jdk-21*") do if exist "%%d\bin\java.exe" set "JAVA_HOME=%%d"
)
if not defined JAVA_HOME (
  echo ERROR: JDK not found. Set JAVA_HOME to a JDK 17 or newer.
  exit /b 1
)

rem --- Android SDK ---
if not defined ANDROID_HOME (
  if exist "C:\Android\sdk\platform-tools\adb.exe" set "ANDROID_HOME=C:\Android\sdk"
)
if not defined ANDROID_HOME (
  if exist "C:\Android\sdk\cmdline-tools\latest\bin\sdkmanager.bat" set "ANDROID_HOME=C:\Android\sdk"
)
if not defined ANDROID_HOME (
  echo ERROR: Android SDK not found. Set ANDROID_HOME to the Android SDK folder.
  exit /b 1
)

rem --- APK version is read from gradle ---
set "APKVER="
for /f "tokens=2 delims== " %%v in ('findstr /c:"versionName" android\app\build.gradle.kts') do set "APKVER=%%~v"
if not defined APKVER set "APKVER=dev"

echo [1/3] Building Android APK %APKVER%...
cd android
if not exist local.properties (
  echo sdk.dir=%ANDROID_HOME:\=\\%> local.properties
)
call gradlew.bat assembleDebug --no-daemon
if errorlevel 1 (
  echo BUILD FAILED: Android APK
  cd ..
  exit /b 1
)
cd ..

set "APK=dist\Chronica-Android-%APKVER%.apk"
echo [2/3] Copying APK...
if not exist dist mkdir dist
copy /y "android\app\build\outputs\apk\debug\app-debug.apk" "%APK%" >nul
if errorlevel 1 (
  echo ERROR: could not copy Android APK.
  exit /b 1
)

echo [3/3] Checking APK...
if not exist "%APK%" (
  echo ERROR: Android APK missing.
  exit /b 1
)
echo.
echo ANDROID BUILD OK: %APK%
exit /b 0
