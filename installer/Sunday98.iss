#ifndef AppVersion
  #define AppVersion "0.6.3"
#endif
#ifndef AppSource
  #define AppSource "..\..\Sunday98-Portable-v" + AppVersion
#endif

[Setup]
AppId={{D2A73728-7D2D-4E01-9BB0-613D890F5298}
AppName=Sunday98
AppVersion={#AppVersion}
AppPublisher=熊猫不是猫
AppPublisherURL=https://xhslink.cn/o/2pNNTwJOYjg
AppSupportURL=https://xhslink.cn/o/2pNNTwJOYjg
DefaultDirName={localappdata}\Programs\Sunday98
DefaultGroupName=Sunday98
DisableDirPage=no
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputDir=..\..
OutputBaseFilename=Sunday98-Setup-v{#AppVersion}-x64
SetupIconFile=..\src\renderer\assets\app.ico
UninstallDisplayIcon={app}\resources\app\src\renderer\assets\app.ico
UninstallDisplayName=Sunday98
LicenseFile=personal-use.txt
WizardStyle=modern light windows11 hidebevels
WizardBackColor=#f7f8f1
WizardImageFile=sidebar.png
WizardImageBackColor=#edf3e7
WizardSmallImageFile=..\src\renderer\assets\foxora-mark.png
WizardSmallImageBackColor=#f7f8f1
WizardSizePercent=120,120
WizardResizable=no
DisableWelcomePage=no
Compression=lzma2
SolidCompression=yes
LZMANumBlockThreads=2
CloseApplications=yes
RestartApplications=no
Uninstallable=yes
SetupLogging=yes
VersionInfoCompany=熊猫不是猫
VersionInfoDescription=Sunday98 安装程序
VersionInfoCopyright=AGPL-3.0 · 熊猫不是猫制作

[Languages]
Name: "chinesesimp"; MessagesFile: "ChineseSimplified.isl"

[Messages]
WelcomeLabel1=欢迎使用 Sunday98
WelcomeLabel2=为 FOXORA Sunday98 设置键位、快捷键与灯光。%n%n项目由熊猫不是猫制作。%n本项目以 AGPL-3.0 开源，可自由使用、修改和再分发。%n%n接下来可以选择安装位置。
SelectDirLabel3=选择 Sunday98 的安装位置。配置与备份会单独保存在当前用户的数据目录。
FinishedHeadingLabel=Sunday98 已准备好
FinishedLabel=安装完成。%n%n项目由熊猫不是猫制作，以 AGPL-3.0 开源。%n可在“设置 → 关于驱动”查看作者的小红书主页。
BeveledLabel=熊猫不是猫制作 · AGPL-3.0 开源

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; GroupDescription: "快捷方式："

[Files]
Source: "{#AppSource}\*"; DestDir: "{app}"; Excludes: "data\*,data,runtime\*"; Flags: ignoreversion recursesubdirs createallsubdirs
Source: "installed.json"; DestDir: "{app}"; Flags: ignoreversion

[Icons]
Name: "{autoprograms}\Sunday98"; Filename: "{app}\Sunday98.exe"; WorkingDir: "{app}"; IconFilename: "{app}\resources\app\src\renderer\assets\app.ico"
Name: "{autodesktop}\Sunday98"; Filename: "{app}\Sunday98.exe"; WorkingDir: "{app}"; IconFilename: "{app}\resources\app\src\renderer\assets\app.ico"; Tasks: desktopicon

[Run]
Filename: "{app}\Sunday98.exe"; Description: "打开 Sunday98"; Flags: nowait postinstall skipifsilent

[Code]
procedure InitializeWizard;
begin
  WizardForm.Font.Name := 'Microsoft YaHei UI';
  WizardForm.WelcomeLabel1.Font.Color := $00364334;
  WizardForm.WelcomeLabel1.Font.Size := 22;
  WizardForm.WelcomeLabel1.Font.Style := [fsBold];
  WizardForm.WelcomeLabel2.Font.Size := 10;
  WizardForm.FinishedHeadingLabel.Font.Color := $00364334;
  WizardForm.FinishedHeadingLabel.Font.Size := 20;
end;

procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
var StartupValue, ExePath: String;
begin
  if CurUninstallStep = usUninstall then begin
    ExePath := Uppercase(ExpandConstant('{app}\Sunday98.exe'));
    if RegQueryStringValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run', 'Sunday98', StartupValue) then
      if Pos(ExePath, Uppercase(StartupValue)) > 0 then
        RegDeleteValue(HKCU, 'Software\Microsoft\Windows\CurrentVersion\Run', 'Sunday98');
  end;
end;
