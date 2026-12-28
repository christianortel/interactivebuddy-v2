@echo off
setlocal EnableExtensions DisableDelayedExpansion
set "folder=%USERPROFILE%\Saved Games\Interactive Buddy"
set "player=%folder%\Player\ruffle.exe"
if not exist "%player%" for %%R in (ruffle.exe) do set "player=%%~$PATH:R"
if not defined player (
    echo Install Ruffle Desktop on PATH or put ruffle.exe in "%folder%\Player".
    goto :failed
)

set "movie=%~dp0reference\private\interactive-buddy-v1.02.swf"
if not exist "%folder%\Player\Interactive Buddy.swf" if not exist "%movie%" (
    echo Put your original v1.02 SWF at "%movie%"
    echo or "%folder%\Player\Interactive Buddy.swf".
    goto :failed
)

rem Match the installed shortcut's working directory and relative save paths.
set "base=%folder%\"
if exist "%folder%\" (
    pushd "%folder%" || goto :failed
    set "base="
    if exist "Player\Interactive Buddy.swf" set "movie=Player\Interactive Buddy.swf"
)
"%player%" --no-gui --width 1100 --height 800 --letterbox on --storage disk ^
    --save-directory "%base%Saves" --config "%base%Player\Settings" --cache-directory "%base%Player\Cache" ^
    --tcp-connections deny --open-url-mode deny --filesystem-access-mode deny "%movie%"
set "result=%errorlevel%"
if not defined base popd
if "%result%"=="0" exit /b 0
echo Ruffle exited with code %result%. Check the game file and your Ruffle Desktop version.

:failed
pause
exit /b 1
