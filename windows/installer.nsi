; =====================================================================================================
; My Money для Windows — мастер установки (NSIS). Собирается скриптом make-installer.cjs: папка программы (dotnet publish) → MyMoney_Setup_vX.Y.Z.exe.
; Устанавливает для текущего пользователя (права администратора не нужны), по желанию в другую папку.
; Данные My Money лежат в папке пользователя (%LOCALAPPDATA%\My Money) и при удалении программы остаются.
; =====================================================================================================
Unicode true
!ifndef VERSION
  !define VERSION "0.0.0"
!endif
!ifndef SRC
  !define SRC "stage"
!endif
!define APPNAME "My Money"
!define EXE "MyMoney.exe"
!define REGKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\kz.drakkkkon.mymoneywin"

!include "MUI2.nsh"
!include "LogicLib.nsh"

Name "${APPNAME} ${VERSION}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\My Money"
InstallDirRegKey HKCU "Software\kz.drakkkkon.mymoneywin" "InstallDir"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64
BrandingText "My Money ${VERSION}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=1049 "ProductName" "My Money"
VIAddVersionKey /LANG=1049 "FileDescription" "Установка My Money"
VIAddVersionKey /LANG=1049 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=1049 "LegalCopyright" "Личное некоммерческое приложение"

!define MUI_ICON "build\icon.ico"
!define MUI_UNICON "build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Установка My Money ${VERSION}"
!define MUI_WELCOMEPAGE_TEXT "Мастер установит My Money на этот компьютер: программа занимает всего несколько мегабайт и использует Microsoft Edge WebView2, который уже есть в Windows 10 и 11.$\r$\n$\r$\nСам сайт My Money открывается из интернета; данные хранятся на этом компьютере и на вашем Google Диске.$\r$\n$\r$\nНажмите «Далее»."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Запустить My Money"
!define MUI_FINISHPAGE_TITLE "My Money установлен"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"

Section "My Money" SecMain
  SectionIn RO
  ; закрыть запущенный My Money, иначе файлы не заменятся
  nsExec::Exec 'taskkill /F /IM ${EXE}'
  Pop $0
  Sleep 400
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*.*"
  File "build\icon.ico"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\${APPNAME}"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\icon.ico"
  CreateShortcut "$SMPROGRAMS\${APPNAME}\Удалить ${APPNAME}.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "Software\kz.drakkkkon.mymoneywin" "InstallDir" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr HKCU "${REGKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${REGKEY}" "Publisher" "Drakkkkon"
  WriteRegStr HKCU "${REGKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${REGKEY}" "DisplayIcon" "$INSTDIR\icon.ico"
  WriteRegStr HKCU "${REGKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "${REGKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${REGKEY}" "NoRepair" 1
  ; нужен ли WebView2: в Windows 11 и свежей Windows 10 он есть; если нет — предложить скачать
  ReadRegStr $0 HKLM "SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ${If} $0 == ""
    ReadRegStr $0 HKCU "Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" "pv"
  ${EndIf}
  ${If} $0 == ""
    ${IfNot} ${Silent}
      MessageBox MB_YESNO|MB_ICONINFORMATION "Для My Money нужен бесплатный компонент Microsoft Edge WebView2, на этом компьютере его не нашли.$\r$\n$\r$\nОткрыть страницу загрузки?" IDNO +2
      ExecShell "open" "https://developer.microsoft.com/microsoft-edge/webview2/#download"
    ${EndIf}
  ${EndIf}
SectionEnd

Section "Uninstall"
  nsExec::Exec 'taskkill /F /IM ${EXE}'
  Pop $0
  Sleep 400
  Delete "$DESKTOP\${APPNAME}.lnk"
  RMDir /r "$SMPROGRAMS\${APPNAME}"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${REGKEY}"
  DeleteRegKey HKCU "Software\kz.drakkkkon.mymoneywin"
SectionEnd
