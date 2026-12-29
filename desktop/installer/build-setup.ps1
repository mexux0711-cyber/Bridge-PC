# Superior Bridge, IMe and hirxs. GPL-3.0.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$SourceDir,
    [Parameter(Mandatory)][string]$OutputFile,
    [Parameter(Mandatory)][string]$Icon
)
$ErrorActionPreference = 'Stop'
$compiler = Join-Path $env:WINDIR 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
$source = (Get-Item -LiteralPath $SourceDir).FullName.TrimEnd('\')
$target = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($OutputFile)
$iconPath = (Get-Item -LiteralPath $Icon).FullName
$remove = Join-Path $source 'Uninstall.exe'
if (!(Test-Path -LiteralPath (Join-Path $source 'BridgePC.exe') -PathType Leaf) -or
    !(Test-Path -LiteralPath (Join-Path $source 'assets') -PathType Container)) {
    throw 'Expected BridgePC.exe and assets in a clean distribution directory.'
}
if ($target.StartsWith($source + '\', [StringComparison]::OrdinalIgnoreCase) -or
    $PSScriptRoot.StartsWith($source + '\', [StringComparison]::OrdinalIgnoreCase) -or
    [IO.Path]::GetExtension($target) -ne '.exe') { throw 'Choose an output .exe outside the distribution.' }
foreach ($item in Get-ChildItem -LiteralPath $source -Force -Recurse) {
    if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
        $item.Name -match '^(?:\.git|\.env(?:\..*)?|private|WebView2|BridgePC\.inventory)$|\.(?:p12|pem|pfx|keystore|jks|brproject)$') {
        throw ('Unexpected private, linked or generated content in the distribution: ' + $item.Name)
    }
}
if ((Test-Path -LiteralPath $remove) -and (Get-Item -LiteralPath $remove).VersionInfo.FileDescription -ne 'Superior Bridge Uninstaller') {
    throw 'The distribution already contains an unrelated Uninstall.exe.'
}
if ((Test-Path -LiteralPath $target) -and (Get-Item -LiteralPath $target).VersionInfo.FileDescription -ne 'Superior Bridge Setup') {
    throw 'The output path is already occupied by an unrelated file.'
}

Add-Type -AssemblyName System.IO.Compression.FileSystem
$stage = Join-Path $PSScriptRoot ('work-' + [guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $stage
$archive = Join-Path $stage 'distribution.zip'
$checksum = Join-Path $stage 'payload.sha256'
$setup = Join-Path $stage 'Setup.exe'
$uninstaller = Join-Path $stage 'Uninstall.exe'
$flags = @('/nologo', '/target:winexe', '/platform:x64', '/optimize+', '/codepage:65001', '/warnaserror+',
    "/win32icon:$iconPath", ('/win32manifest:' + (Join-Path $PSScriptRoot 'setup.manifest')),
    '/reference:System.IO.Compression.dll', '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll',
    '/reference:Microsoft.CSharp.dll')
$code = @((Join-Path $PSScriptRoot 'Setup.cs'), (Join-Path $PSScriptRoot 'Installation.cs'))
try {
    & $compiler @flags /define:UNINSTALLER "/out:$uninstaller" @code
    if ($LASTEXITCODE -ne 0) { throw 'Could not compile the uninstaller.' }
    [IO.File]::Copy($uninstaller, $remove, $true)
    [IO.Compression.ZipFile]::CreateFromDirectory($source, $archive, [IO.Compression.CompressionLevel]::Optimal, $false)
    $hash = (Get-FileHash -LiteralPath $archive -Algorithm SHA256).Hash
    [IO.File]::WriteAllText($checksum, $hash, [Text.Encoding]::ASCII)
    & $compiler @flags "/resource:$archive,Payload" "/resource:$checksum,Checksum" "/out:$setup" @code
    if ($LASTEXITCODE -ne 0) { throw 'Could not compile the installer.' }
    $null = [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($target))
    [IO.File]::Copy($setup, $target, $true)
    Get-FileHash -LiteralPath $target -Algorithm SHA256
} finally {
    foreach ($file in @($archive, $checksum, $setup, $uninstaller)) {
        if (Test-Path -LiteralPath $file -PathType Leaf) { Remove-Item -LiteralPath $file -Force }
    }
    [IO.Directory]::Delete($stage, $false)
}
