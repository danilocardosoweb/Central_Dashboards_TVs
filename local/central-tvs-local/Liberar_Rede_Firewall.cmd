@echo off
chcp 65001 >nul
rem Libera a porta da Central (TCP 8787) na rede interna para as TVs conseguirem acessar. Precisa de administrador.
net session >nul 2>&1
if errorlevel 1 (
  echo Pedindo permissao de administrador...
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
netsh advfirewall firewall delete rule name="Central de TVs (local)" >nul 2>&1
netsh advfirewall firewall add rule name="Central de TVs (local)" dir=in action=allow protocol=TCP localport=8787 profile=any remoteip=localsubnet
echo.
echo Pronto: a porta 8787 esta liberada somente para os aparelhos da sua rede local (TVs e PCs), em qualquer perfil de rede.
pause
