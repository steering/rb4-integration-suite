[CmdletBinding(SupportsShouldProcess)]
param([string]$SuitePath)
$ErrorActionPreference='Stop'
$source=[IO.Path]::GetFullPath($PSScriptRoot)
$sourceManifest=Get-Content -LiteralPath (Join-Path $source 'manifest.json') -Raw | ConvertFrom-Json
$packageMetadata=Get-Content -LiteralPath (Join-Path $source 'package.json') -Raw | ConvertFrom-Json
if($sourceManifest.version -ne $packageMetadata.version -or $sourceManifest.name -ne 'RB4 Integration Suite (Third-party)' -or $packageMetadata.license -ne 'GPL-3.0-only'){throw 'Invalid source package metadata.'}
$sourceVersion=$sourceManifest.version
$supportedVersions=@('1.2.0','1.2.1','1.2.2','1.2.3','1.3.0','1.3.1','1.3.2','1.4.0','1.4.1','1.4.2','1.5.0','1.6.0','1.7.0','1.7.1')
if(-not $SuitePath){
    $base='E:\IScoutPresetClicker-main'
    $candidates=@(Get-ChildItem -LiteralPath $base -Directory -ErrorAction SilentlyContinue | Where-Object Name -NotMatch '(?i)backup' | Where-Object {
        $file=Join-Path $_.FullName 'manifest.json'
        if(Test-Path -LiteralPath $file -PathType Leaf){
            try{$m=Get-Content -LiteralPath $file -Raw|ConvertFrom-Json; $m.name -in @($sourceManifest.name,'Ragebot Pro Integration Suite (Experimental)') -and $m.version -in $supportedVersions}catch{$false}
        }
    })
    if($candidates.Count -ne 1){throw 'Could not select exactly one installed Suite. Run with -SuitePath and its existing folder.'}
    $SuitePath=$candidates[0].FullName
}
$target=(Resolve-Path -LiteralPath $SuitePath).Path.TrimEnd('\')
if($target -eq $source.TrimEnd('\')){throw 'Source and target are the same folder. Select the currently installed extension folder.'}
$targetManifest=Get-Content -LiteralPath (Join-Path $target 'manifest.json') -Raw | ConvertFrom-Json
if($targetManifest.name -notin @($sourceManifest.name,'Ragebot Pro Integration Suite (Experimental)') -or $targetManifest.version -notin $supportedVersions){throw 'Target is not a supported Integration Suite installation.'}
if(@(Get-Item -LiteralPath $target | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }).Count -or @(Get-ChildItem -LiteralPath $target -Recurse -Force | Where-Object { $_.Attributes -band [IO.FileAttributes]::ReparsePoint }).Count){throw 'Linked paths are not supported by this updater.'}
# Windows PowerShell 5.1 emits a JSON array as one pipeline object.
# Assign the array directly so foreach receives individual checksum entries.
$entries=ConvertFrom-Json -InputObject (Get-Content -LiteralPath (Join-Path $source 'checksums.json') -Raw)
if(-not $entries.Count){throw 'Package checksums are missing.'}
function Resolve-Child([string]$Base,[string]$Relative){
    if([IO.Path]::IsPathRooted($Relative)){throw 'An absolute payload path is not allowed.'}
    $full=[IO.Path]::GetFullPath((Join-Path $Base $Relative))
    if(-not $full.StartsWith($Base.TrimEnd('\')+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Payload path leaves the extension folder.'}
    return $full
}
# Hash directly: Windows PowerShell 5.1 Get-FileHash inherits -WhatIf and
# can suppress its own path resolution during an otherwise read-only preflight.
function Get-SuiteHash([string]$Path){
    $stream=[IO.File]::OpenRead($Path)
    try{
        $sha=[Security.Cryptography.SHA256]::Create()
        try{return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','').ToLowerInvariant()}
        finally{$sha.Dispose()}
    }finally{$stream.Dispose()}
}
foreach($entry in $entries){
    if($entry.path -isnot [string] -or [string]::IsNullOrWhiteSpace($entry.path) -or $entry.sha256 -notmatch '^[a-fA-F0-9]{64}$'){throw 'Invalid package checksum entry.'}
    $file=Resolve-Child $source $entry.path
    if((Get-SuiteHash $file) -ne $entry.sha256){throw "Package checksum failed: $($entry.path)"}
    $destination=Resolve-Child $target $entry.path
    if((Test-Path -LiteralPath $destination) -and -not (Test-Path -LiteralPath $destination -PathType Leaf)){throw "Target file path is a directory: $($entry.path)"}
}
Write-Host "Installed Suite: $target"
Write-Host "Update: $($targetManifest.version) -> $sourceVersion"
if(-not $PSCmdlet.ShouldProcess($target,'Back up the existing extension and apply verified Suite files')){return}
$backup=$target+'-backup-'+(Get-Date -Format 'yyyyMMdd-HHmmss-fff')
if(Test-Path -LiteralPath $backup){throw 'Backup destination already exists.'}
Copy-Item -LiteralPath $target -Destination $backup -Recurse
# Verify every file that will be overwritten before changing anything.
foreach($entry in $entries){
    $old=Resolve-Child $target $entry.path
    if(Test-Path -LiteralPath $old -PathType Leaf){
        $saved=Resolve-Child $backup $entry.path
        if((Get-SuiteHash $old) -ne (Get-SuiteHash $saved)){throw 'Backup validation failed; target files were not changed.'}
    }
}
$changed=[Collections.Generic.List[object]]::new()
try{
    foreach($entry in @($entries|Sort-Object @{Expression={if($_.path -eq 'manifest.json'){1}else{0}}},path)){
        $from=Resolve-Child $source $entry.path;$to=Resolve-Child $target $entry.path
        $changed.Add([pscustomobject]@{path=$entry.path;existed=(Test-Path -LiteralPath $to -PathType Leaf)})
        $null=New-Item -ItemType Directory -Path (Split-Path $to) -Force
        Copy-Item -LiteralPath $from -Destination $to -Force
        if((Get-SuiteHash $to) -ne $entry.sha256){throw "Installed checksum failed: $($entry.path)"}
    }
    $checksumTarget=Resolve-Child $target 'checksums.json'
    $changed.Add([pscustomobject]@{path='checksums.json';existed=(Test-Path -LiteralPath $checksumTarget -PathType Leaf)})
    Copy-Item -LiteralPath (Join-Path $source 'checksums.json') -Destination $checksumTarget -Force
    if((Get-SuiteHash $checksumTarget) -ne (Get-SuiteHash (Join-Path $source 'checksums.json'))){throw 'Installed checksum manifest differs from the source.'}
    Write-Host "[PASS] Suite $sourceVersion files installed." -ForegroundColor Green
    Write-Host "Backup: $backup"
    Write-Host 'Reload this same extension in chrome://extensions, then reload the scanner/iScope tabs.'
    Write-Host 'Do not remove the extension. Its existing Chrome settings are preserved.'
}catch{
    $originalFailure=$_
    foreach($item in $changed){
        $to=Resolve-Child $target $item.path
        if($item.existed){Copy-Item -LiteralPath (Resolve-Child $backup $item.path) -Destination $to -Force}
        elseif(Test-Path -LiteralPath $to -PathType Leaf){Remove-Item -LiteralPath $to -Force}
    }
    Write-Warning 'Original extension files restored. The verified backup was retained.'
    throw $originalFailure
}
