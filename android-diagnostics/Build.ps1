$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:windir 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
if (-not (Test-Path -LiteralPath $compiler)) {
    $compiler = Join-Path $env:windir 'Microsoft.NET\Framework\v4.0.30319\csc.exe'
}
$output = Join-Path (Split-Path -Parent $PSScriptRoot) 'build\android-diagnostics'
$fixture = Join-Path $output 'tests'
[void][IO.Directory]::CreateDirectory($fixture)
function Invoke-CheckCompiler {
    & $compiler /nologo /warnaserror /optimize+ /codepage:65001 @args
    if ($LASTEXITCODE -ne 0) { throw 'Compilation failed.' }
}

Push-Location -LiteralPath $PSScriptRoot
try {
    $name = 'SuperiorBridge-Android-Diagnostics'
    $badge = '/resource:..\app\assets\img\superior.png,superior.png'
    Invoke-CheckCompiler "/out:$output\AndroidCheck.exe" AndroidCheck.cs
    Invoke-CheckCompiler "/out:$output\$name.exe" /target:winexe /main:SuperiorBridge.Window $badge AndroidCheck.cs Window.cs
    Invoke-CheckCompiler "/out:$fixture\adb.exe" tests\FakeAdb.cs
    Invoke-CheckCompiler "/out:$fixture\Checks.exe" /main:SuperiorBridge.Checks $badge AndroidCheck.cs Window.cs tests\Checks.cs
    Push-Location -LiteralPath $fixture
    try {
        & .\Checks.exe
        if ($LASTEXITCODE -ne 0) { throw 'Fixture tests failed.' }
        $cli = & ..\AndroidCheck.exe --es --code INSTALL_FAILED_VERIFICATION_FAILURE
        if ($LASTEXITCODE -ne 0 -or $cli[0] -ne 'INSTALL_FAILED_VERIFICATION_FAILURE') { throw 'CLI smoke failed.' }
        $report = & ..\AndroidCheck.exe --adb "$fixture\adb.exe" --serial SENSITIVE-serial --owner-approved --recent
        if ($LASTEXITCODE -ne 0 -or "$report" -notmatch 'INSTALL_FAILED_UPDATE_INCOMPATIBLE' -or "$report" -match 'SENSITIVE') {
            throw 'CLI fixture smoke failed.'
        }
    }
    finally { Pop-Location }
    $files = @("$output\AndroidCheck.exe", "$output\$name.exe", "$PSScriptRoot\README.md")
    Compress-Archive -LiteralPath $files -DestinationPath "$output\$name.zip" -Force
    Get-FileHash -Algorithm SHA256 -LiteralPath "$output\$name.zip" | Format-List Path, Hash
}
finally { Pop-Location }
