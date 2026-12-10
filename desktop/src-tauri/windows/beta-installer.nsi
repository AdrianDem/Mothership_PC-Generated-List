Unicode true
ManifestDPIAware true
RequestExecutionLevel highest
SetCompressor /SOLID lzma

!include MUI2.nsh
!include FileFunc.nsh
!include "install-location.nsh"

!define PRODUCT "Flight Ledger"
!define APP "flight-ledger.exe"
!define PUBLISHER "LogovoChertil by Adrian_Demoner"
!define UNINSTALL_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${PRODUCT}"
!define INSTALL_KEY "Software\${PUBLISHER}\${PRODUCT}"

!ifndef DISPLAY_VERSION
!define DISPLAY_VERSION "${BETA_VERSION}"
!endif
Name "${PRODUCT} ${DISPLAY_VERSION}"
OutFile "${OUTPUT_FILE}"
InstallDir "${FLIGHT_LEDGER_INSTALL_DIR}"
VIProductVersion "${BETA_VERSION}"
VIAddVersionKey "ProductName" "${PRODUCT}"
VIAddVersionKey "FileDescription" "${PRODUCT} Setup"
VIAddVersionKey "ProductVersion" "${DISPLAY_VERSION}"
VIAddVersionKey "FileVersion" "${DISPLAY_VERSION}"
VIAddVersionKey "CompanyName" "${PUBLISHER}"
VIAddVersionKey "LegalCopyright" "Copyright (c) 2026 AdrianDem"

!define MUI_ABORTWARNING
!define MUI_ICON "..\icons\icon.ico"
!define MUI_UNICON "..\icons\icon.ico"
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchFlightLedger
!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_PAGE_CUSTOMFUNCTION_PRE SkipIfPassive
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "English"

Function LaunchFlightLedger
  ; Explorer opens the application in the desktop user's shell session.
  ExecShell "open" "$WINDIR\explorer.exe" '$\"$INSTDIR\${APP}$\"'
FunctionEnd

Var PassiveMode

Function .onInit
  ${GetOptions} $CMDLINE "/P" $0
  IfErrors +3 0
    StrCpy $PassiveMode 1
    SetAutoClose true
FunctionEnd

Function SkipIfPassive
  StrCmp $PassiveMode 1 0 +2
    Abort
FunctionEnd

Function .onInstSuccess
  StrCmp $PassiveMode 1 0 done
  ${GetOptions} $CMDLINE "/R" $0
  IfErrors done
  Call LaunchFlightLedger
  done:
FunctionEnd

Section
  SetShellVarContext current
  SetOutPath "$INSTDIR"
  SetOverwrite try
  ClearErrors
  File "/oname=${APP}" "${APP_FILE}"
  IfErrors 0 +2
    Abort
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateShortcut "$SMPROGRAMS\Flight Ledger.lnk" "$INSTDIR\${APP}"
  CreateShortcut "$DESKTOP\Flight Ledger.lnk" "$INSTDIR\${APP}"
  WriteRegStr HKCU "${INSTALL_KEY}" "" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayName" "${PRODUCT}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayVersion" "${BETA_SEMVER}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "DisplayIcon" "$INSTDIR\${APP}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "MainBinaryName" "${APP}"
  WriteRegStr HKCU "${UNINSTALL_KEY}" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINSTALL_KEY}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  SetShellVarContext current
  ClearErrors
  Delete "$INSTDIR\${APP}"
  IfErrors 0 +2
    Abort
  Delete "$SMPROGRAMS\Flight Ledger.lnk"
  Delete "$DESKTOP\Flight Ledger.lnk"
  DeleteRegKey HKCU "${UNINSTALL_KEY}"
  DeleteRegKey HKCU "${INSTALL_KEY}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
