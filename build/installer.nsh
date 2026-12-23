!include nsDialogs.nsh

!ifndef BUILD_UNINSTALLER
  Var DialogShortcuts
  Var ChkStartMenu
  Var ChkDesktop
  Var ChkTaskbar
  Var OptStartMenu
  Var OptDesktop
  Var OptTaskbar

  !macro customInit
    StrCpy $OptStartMenu ${BST_CHECKED}
    StrCpy $OptDesktop ${BST_CHECKED}
    StrCpy $OptTaskbar ${BST_UNCHECKED}
  !macroend

  !macro customPageAfterChangeDir
    Page custom ShortcutsPageCreate ShortcutsPageLeave

    Function ShortcutsPageCreate
      !insertmacro MUI_HEADER_TEXT "Atalhos" "Escolha onde deseja criar os ícones do RO Multi."
      nsDialogs::Create 1018
      Pop $DialogShortcuts
      ${If} $DialogShortcuts == error
        Abort
      ${EndIf}

      ${NSD_CreateLabel} 0 0 100% 16u "Selecione os atalhos que deseja criar:"
      Pop $0

      ${NSD_CreateCheckbox} 0 24u 100% 14u "Criar ícone no Menu Iniciar"
      Pop $ChkStartMenu
      ${NSD_SetState} $ChkStartMenu $OptStartMenu

      ${NSD_CreateCheckbox} 0 44u 100% 14u "Criar ícone na Área de Trabalho"
      Pop $ChkDesktop
      ${NSD_SetState} $ChkDesktop $OptDesktop

      ${NSD_CreateCheckbox} 0 64u 100% 14u "Fixar ícone na Barra de Tarefas"
      Pop $ChkTaskbar
      ${NSD_SetState} $ChkTaskbar $OptTaskbar

      nsDialogs::Show
    FunctionEnd

    Function ShortcutsPageLeave
      ${NSD_GetState} $ChkStartMenu $OptStartMenu
      ${NSD_GetState} $ChkDesktop $OptDesktop
      ${NSD_GetState} $ChkTaskbar $OptTaskbar
    FunctionEnd
  !macroend

  !macro customInstall
    ${If} $OptStartMenu == ${BST_CHECKED}
      CreateShortCut "$SMPROGRAMS\${SHORTCUT_NAME}.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0 "" "" "${APP_DESCRIPTION}"
      WinShell::SetLnkAUMI "$SMPROGRAMS\${SHORTCUT_NAME}.lnk" "${APP_ID}"
    ${EndIf}

    ${If} $OptDesktop == ${BST_CHECKED}
      CreateShortCut "$DESKTOP\${SHORTCUT_NAME}.lnk" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" "" "$INSTDIR\${APP_EXECUTABLE_FILENAME}" 0 "" "" "${APP_DESCRIPTION}"
      WinShell::SetLnkAUMI "$DESKTOP\${SHORTCUT_NAME}.lnk" "${APP_ID}"
    ${EndIf}

    ${If} $OptTaskbar == ${BST_CHECKED}
      ${StdUtils.InvokeShellVerb} $0 "$INSTDIR" "${APP_EXECUTABLE_FILENAME}" ${StdUtils.Const.ShellVerb.PinToTaskbar}
    ${EndIf}
  !macroend
!endif

!macro customUnInstall
  Delete "$SMPROGRAMS\${SHORTCUT_NAME}.lnk"
  Delete "$DESKTOP\${SHORTCUT_NAME}.lnk"
  ${StdUtils.InvokeShellVerb} $0 "$INSTDIR" "${APP_EXECUTABLE_FILENAME}" ${StdUtils.Const.ShellVerb.UnpinFromTaskbar}
!macroend
