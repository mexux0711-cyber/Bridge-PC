# Isolated per-user install, update, shortcut, preservation and removal checks.
[CmdletBinding()]
param([Parameter(Mandatory)][string]$SetupFile, [string]$PreviousSetup)
$ErrorActionPreference = 'Stop'
$setup = (Get-Item -LiteralPath $SetupFile).FullName
if ((Get-Item -LiteralPath $setup).VersionInfo.FileDescription -ne 'Superior Bridge Setup') {
    throw 'Expected a Superior Bridge setup executable.'
}
$prefix = [IO.Path]::GetFullPath([IO.Path]::GetTempPath()).TrimEnd('\')
$name = 'BridgePC-Setup-QA-' + [Guid]::NewGuid().ToString('N')
$root = Join-Path $prefix $name
$null = New-Item -ItemType Directory -Path $root

function Invoke-BridgeInstallerCheck {
    param([string]$Folder, [string]$Mode, [int]$Expected = 0)
    if ($Mode -notin '--test-install','--test-uninstall') { throw 'Only test mode is allowed.' }
    $destination = Join-Path $root $Folder
    $log = Join-Path $root 'errors.log'
    $process = Start-Process -FilePath $setup -ArgumentList @($Mode, ('"' + $destination + '"')) -WindowStyle Hidden -Wait -PassThru -RedirectStandardError $log
    if ($process.ExitCode -ne $Expected) {
        throw ("Unexpected exit code {0}, expected {1} in {2}. {3}" -f $process.ExitCode,$Expected,$Mode,[IO.File]::ReadAllText($log))
    }
}
function Assert-BridgeSetupCheck {
    param([bool]$Success, [string]$Message)
    if (!$Success) { throw $Message }
}

try {
    $case = 'Isolated user'
    $user = Join-Path $root $case
    $install = Join-Path $user 'BridgePC'
    $application = Join-Path $install 'BridgePC.exe'
    $uninstaller = Join-Path $install 'Uninstall.exe'
    $inventory = Join-Path $install 'BridgePC.inventory'
    $index = Join-Path $install 'assets\index.html'
    $start = Join-Path $user 'Programs\Superior Bridge.lnk'
    $desktop = Join-Path $user 'Desktop\Superior Bridge.lnk'
    $project = Join-Path $install 'saved.brproject'
    $profile = Join-Path $user 'WebView2\preferences'
    $null = [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($profile))
    [IO.File]::WriteAllText($profile, 'test profile')
    if ($PreviousSetup) {
        $candidate = $setup
        try {
            $setup = (Get-Item -LiteralPath $PreviousSetup).FullName
            Assert-BridgeSetupCheck ((Get-FileHash -LiteralPath $setup -Algorithm SHA256).Hash -eq 'e977e6b6f26f9393151864604768e6ccf27abbea5ae18c1e3f495eeff9542d46') 'Expected the public r16 setup'
            Invoke-BridgeInstallerCheck $case '--test-install'
            Assert-BridgeSetupCheck ((Get-Item -LiteralPath $application).VersionInfo.FileVersion -eq '0.1.0.16') 'Expected r16 before update'
            [IO.File]::WriteAllText($project, 'saved project')
        } finally {
            $setup = $candidate
        }
    }
    Invoke-BridgeInstallerCheck $case '--test-install'
    if ($PreviousSetup) {
        Assert-BridgeSetupCheck ([IO.File]::ReadAllText($project) -eq 'saved project') 'Project lost during r16 update'
        Assert-BridgeSetupCheck ([IO.File]::ReadAllText($profile) -eq 'test profile') 'Profile lost during r16 update'
        Write-Output 'Isolated r16 to r17 upgrade retained project and WebView2 profile.'
    }
    foreach ($path in @($application,$uninstaller,$inventory,$index,$start,$desktop)) {
        Assert-BridgeSetupCheck ([IO.File]::Exists($path)) "Missing $path"
    }
    $shell = New-Object -ComObject WScript.Shell
    foreach ($binary in @($setup,$application,$uninstaller)) {
        $version = (Get-Item -LiteralPath $binary).VersionInfo
        Assert-BridgeSetupCheck ($version.ProductName -eq 'Superior Bridge') 'Wrong product name'
        Assert-BridgeSetupCheck ($version.CompanyName -ceq 'IMe and hirxs') 'Wrong developer credits'
        Assert-BridgeSetupCheck ($version.FileVersion -eq '0.1.0.17') 'Wrong package revision'
        Assert-BridgeSetupCheck ($version.ProductVersion -eq '0.1.0-beta.1') 'Wrong product version'
    }
    foreach ($file in @('pack-integrity.js','ui-designer.js','ui-canvas.js','ui-canvas.css','ui-model.js','ui-json.js',
            'animation-editor.js','animation-editor.css','animation-keys.js','entity-clips.js','animation-timeline.js',
            'ui-forms.js','ui-forms-worker.js','ui-strings.js','ui-project.js','ui-inspector.js','ui-studio.js')) {
        $asset = Join-Path $install ('assets\' + $file)
        Assert-BridgeSetupCheck ([IO.File]::Exists($asset) -and (Get-Item -LiteralPath $asset).Length -gt 0) "Missing $file"
    }
    foreach ($link in @($start,$desktop)) {
        $shortcut = $shell.CreateShortcut($link)
        Assert-BridgeSetupCheck ($shortcut.TargetPath -eq $application) 'Unexpected shortcut target'
        Assert-BridgeSetupCheck ($shortcut.WorkingDirectory -eq $install) 'Unexpected working directory'
        Assert-BridgeSetupCheck ($shortcut.Description -eq 'Superior Bridge') 'Wrong shortcut name'
    }
    [IO.File]::WriteAllText($project, 'saved project')
    $check = (Get-FileHash -LiteralPath $index -Algorithm SHA256).Hash
    # Reproduce the previous inventory and link filenames inside this sandbox.
    $oldStart = Join-Path $user 'Programs\Bridge PC.lnk'
    $oldDesktop = Join-Path $user 'Desktop\Bridge PC.lnk'
    [IO.File]::Move($start, $oldStart)
    [IO.File]::Move($desktop, $oldDesktop)
    $previous = [IO.File]::ReadAllText($inventory).Replace("@superior-start","@start").Replace("@superior-desktop","@desktop")
    [IO.File]::WriteAllText($inventory, $previous)
    [IO.File]::WriteAllText((Join-Path $user 'registration.txt'), (Get-FileHash -LiteralPath $inventory -Algorithm SHA256).Hash)
    [IO.File]::WriteAllText($oldDesktop, 'customized old shortcut')
    [IO.File]::WriteAllText($start, 'another program')
    Invoke-BridgeInstallerCheck $case '--test-install' 1
    Assert-BridgeSetupCheck ([IO.File]::Exists($oldStart)) 'Lost previous shortcut during rollback'
    Assert-BridgeSetupCheck ([IO.File]::ReadAllText($start) -eq 'another program') 'Unrelated shortcut overwritten'
    [IO.File]::Delete($start)
    Invoke-BridgeInstallerCheck $case '--test-install'
    Assert-BridgeSetupCheck (![IO.File]::Exists($oldStart)) 'Old Start shortcut was not migrated'
    Assert-BridgeSetupCheck ([IO.File]::Exists($start) -and [IO.File]::Exists($desktop)) 'Missing new shortcuts'
    Assert-BridgeSetupCheck ([IO.File]::ReadAllText($oldDesktop) -eq 'customized old shortcut') 'Customized link lost'
    Invoke-BridgeInstallerCheck $case '--test-install'
    Assert-BridgeSetupCheck ((Get-FileHash -LiteralPath $index -Algorithm SHA256).Hash -eq $check) 'Payload changed on reinstall'
    $receipt = [IO.File]::ReadAllBytes($inventory)
    [IO.File]::AppendAllText($inventory, 'tampered')
    Invoke-BridgeInstallerCheck $case '--test-uninstall' 1
    Assert-BridgeSetupCheck ([IO.File]::Exists($application)) 'Invalid inventory accepted'
    [IO.File]::WriteAllBytes($inventory, $receipt)
    [IO.File]::WriteAllText($index, 'my edit')
    [IO.File]::WriteAllText($desktop, 'my shortcut')
    Invoke-BridgeInstallerCheck $case '--test-install' 1
    Assert-BridgeSetupCheck ([IO.File]::ReadAllText($index) -eq 'my edit') 'Modified asset overwritten'
    Invoke-BridgeInstallerCheck $case '--test-uninstall'
    foreach ($path in @($application,$uninstaller,$inventory,$start,(Join-Path $user 'registration.txt'))) {
        Assert-BridgeSetupCheck (![IO.File]::Exists($path)) "Unexpected leftover $path"
    }
    Assert-BridgeSetupCheck ([IO.File]::ReadAllText($profile) -eq 'test profile') 'Profile lost'
    Assert-BridgeSetupCheck ([IO.File]::ReadAllText($project) -eq 'saved project') 'Project lost'
    Assert-BridgeSetupCheck ([IO.File]::ReadAllText($index) -eq 'my edit') 'Modified asset lost'
    Assert-BridgeSetupCheck ([IO.File]::ReadAllText($desktop) -eq 'my shortcut') 'Modified shortcut lost'

    # A foreign Start shortcut causes a failure after all payload files have moved.
    $collision = Join-Path $root 'Collision\Programs\Superior Bridge.lnk'
    $null = [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($collision))
    [IO.File]::WriteAllText($collision, 'another program')
    Invoke-BridgeInstallerCheck 'Collision' '--test-install' 1
    Assert-BridgeSetupCheck ([IO.File]::ReadAllText($collision) -eq 'another program') 'Another shortcut changed'
    Assert-BridgeSetupCheck (!(Test-Path -LiteralPath (Join-Path $root 'Collision\BridgePC'))) 'Rollback failed'
    Assert-BridgeSetupCheck (!(Test-Path -LiteralPath (Join-Path $root 'Collision\registration.txt'))) 'Unexpected registration'
    Write-Output 'Isolated setup, update, shortcut targets, rollback, inventory checks and data preservation passed.'
} finally {
    # The test creates this unique directory. Never traverse links during cleanup.
    $resolved = (Resolve-Path -LiteralPath $root).ProviderPath
    if ($resolved -ne (Join-Path $prefix $name) -or [IO.Path]::GetDirectoryName($resolved) -ne $prefix) {
        throw 'Refusing cleanup outside the generated test directory.'
    }
    foreach ($entry in @((Get-Item -LiteralPath $root)) + @(Get-ChildItem -LiteralPath $root -Force -Recurse)) {
        if ($entry.Attributes -band [IO.FileAttributes]::ReparsePoint) { throw 'Unexpected link in the test directory.' }
    }
    Remove-Item -LiteralPath $resolved -Recurse -Force
}
