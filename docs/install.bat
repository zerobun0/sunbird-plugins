@echo off
title Discord Phoenix + Sunbird installer
echo Installs Discord Phoenix, Sunbird and the zerobun0/sunbird-plugins plugins.
echo Your normal Discord is not touched.
echo.
powershell -NoProfile -ExecutionPolicy Bypass -Command "irm https://zerobun0.github.io/sunbird-plugins/install.ps1 | iex"
echo.
pause
