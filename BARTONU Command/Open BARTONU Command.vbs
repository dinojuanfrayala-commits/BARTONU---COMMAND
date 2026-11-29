Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")
folder = fso.GetParentFolderName(WScript.ScriptFullName)
page = "file:///" & Replace(folder & "\index.html", "\", "/")

Function TryRun(cmd)
  On Error Resume Next
  Err.Clear
  sh.Run cmd, 1, False
  TryRun = (Err.Number = 0)
  On Error GoTo 0
End Function

opened = False

If fso.FileExists("C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe") Then
  opened = TryRun("""" & "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" & """ --app=""" & page & """ --new-window --allow-file-access-from-files")
ElseIf fso.FileExists("C:\Program Files\Microsoft\Edge\Application\msedge.exe") Then
  opened = TryRun("""" & "C:\Program Files\Microsoft\Edge\Application\msedge.exe" & """ --app=""" & page & """ --new-window --allow-file-access-from-files")
End If

If Not opened Then
  chrome = sh.ExpandEnvironmentStrings("%LocalAppData%\Google\Chrome\Application\chrome.exe")
  If fso.FileExists(chrome) Then
    opened = TryRun("""" & chrome & """ --app=""" & page & """ --new-window --allow-file-access-from-files")
  ElseIf fso.FileExists("C:\Program Files\Google\Chrome\Application\chrome.exe") Then
    opened = TryRun("""" & "C:\Program Files\Google\Chrome\Application\chrome.exe" & """ --app=""" & page & """ --new-window --allow-file-access-from-files")
  End If
End If

If Not opened Then
  sh.Run page, 1, False
End If
